import { Controller } from 'egg';
import OSS from 'ali-oss';
import { copyFile, mkdir, readFile, unlink } from 'fs/promises';
import path from 'path';

export default class AdminController extends Controller {
  async login() {
    const { username, password } = this.ctx.request.body;
    this.ctx.body = await this.ctx.service.adminAuth.login(username, password);
  }

  async changePassword() {
    const { oldPassword, newPassword } = this.ctx.request.body;
    await this.ctx.service.adminAuth.changePassword(this.ctx.state.admin.id, oldPassword, newPassword);
    this.ctx.body = { ok: true };
  }

  async upload() {
    const file = this.ctx.request.files?.[0];
    if (!file) {
      this.ctx.problem({ code: 'UPLOAD_FILE_REQUIRED', message: '请选择要上传的图片', status: 400 });
    }
    const ext = path.extname(file.filename || '').toLowerCase();
    const allowedExts = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
    if (!allowedExts.has(ext)) {
      await unlink(file.filepath).catch(() => undefined);
      this.ctx.problem({ code: 'INVALID_IMAGE_TYPE', message: '仅支持 jpg、png、webp、gif 图片', status: 400 });
    }

    const filename = `${Date.now()}-${Math.random().toString(16).slice(2)}${ext}`;
    const objectName = `products/${new Date().toISOString().slice(0, 10)}/${filename}`;

    const ossClient = this.createOssClient();
    if (ossClient) {
      const content = await readFile(file.filepath);
      await ossClient.put(objectName, content, {
        headers: {
          'Content-Type': file.mime,
        },
      });
      await unlink(file.filepath).catch(() => undefined);
      const publicBaseUrl = (process.env.OSS_PUBLIC_BASE_URL || `https://${process.env.OSS_BUCKET}.${process.env.OSS_REGION}.aliyuncs.com`).replace(/\/$/, '');
      this.ctx.body = { url: `${publicBaseUrl}/${objectName}`, filename: objectName };
      return;
    }

    const uploadDir = path.join(this.app.baseDir, 'app/public/uploads');
    await mkdir(uploadDir, { recursive: true });
    const targetPath = path.join(uploadDir, filename);
    await copyFile(file.filepath, targetPath);
    await unlink(file.filepath).catch(() => undefined);

    const url = `${this.ctx.protocol}://${this.ctx.host}/public/uploads/${filename}`;
    this.ctx.body = { url, filename };
  }

  private createOssClient() {
    const { OSS_REGION, OSS_BUCKET, OSS_ACCESS_KEY_ID, OSS_ACCESS_KEY_SECRET, OSS_ENDPOINT } = process.env;
    if (!OSS_REGION || !OSS_BUCKET || !OSS_ACCESS_KEY_ID || !OSS_ACCESS_KEY_SECRET) {
      return null;
    }
    return new OSS({
      region: OSS_REGION,
      bucket: OSS_BUCKET,
      endpoint: OSS_ENDPOINT,
      accessKeyId: OSS_ACCESS_KEY_ID,
      accessKeySecret: OSS_ACCESS_KEY_SECRET,
      secure: true,
    });
  }

  async listBrands() {
    this.ctx.body = await this.ctx.model.Brand.findAll({ order: [['createdAt', 'DESC']] });
  }

  async createBrand() {
    this.ctx.body = await this.ctx.model.Brand.create({
      logoUrl: '',
      ...this.ctx.request.body,
    });
  }

  async updateBrand() {
    const brand = await this.ctx.model.Brand.findByPk(this.ctx.params.id);
    if (!brand) this.ctx.problem({ code: 'NOT_FOUND', message: '品牌不存在', status: 404 });
    await brand.update(this.ctx.request.body);
    this.ctx.body = brand;
  }

  async deleteBrand() {
    const brand = await this.ctx.model.Brand.findByPk(this.ctx.params.id);
    if (!brand) this.ctx.problem({ code: 'NOT_FOUND', message: '品牌不存在', status: 404 });
    await brand.destroy();
    this.ctx.body = { ok: true };
  }

  async listCategories() {
    const where = this.ctx.query.brandId ? { brandId: this.ctx.query.brandId } : {};
    this.ctx.body = await this.ctx.model.Category.findAll({ where, order: [['sortOrder', 'ASC']] });
  }

  async createCategory() {
    this.ctx.body = await this.ctx.model.Category.create(this.ctx.request.body);
  }

  async updateCategory() {
    const category = await this.ctx.model.Category.findByPk(this.ctx.params.id);
    if (!category) this.ctx.problem({ code: 'NOT_FOUND', message: '分类不存在', status: 404 });
    await category.update(this.ctx.request.body);
    this.ctx.body = category;
  }

  async deleteCategory() {
    const category = await this.ctx.model.Category.findByPk(this.ctx.params.id);
    if (!category) this.ctx.problem({ code: 'NOT_FOUND', message: '分类不存在', status: 404 });
    await category.destroy();
    this.ctx.body = { ok: true };
  }

  async listProducts() {
    const where: Record<string, unknown> = {};
    if (this.ctx.query.brandId) where.brandId = this.ctx.query.brandId;
    if (this.ctx.query.status) where.status = this.ctx.query.status;
    const products = await this.ctx.model.Product.findAll({ where, order: [['createdAt', 'DESC']] });
    const productRows = await Promise.all(products.map(async (product: any) => {
      const skus = await this.ctx.model.ProductSku.findAll({
        where: { productId: product.get('id') },
        order: [['createdAt', 'ASC']],
      });
      return { ...product.toJSON(), skus };
    }));
    this.ctx.body = productRows;
  }

  async getProduct() {
    this.ctx.body = await this.ctx.service.catalog.getProduct(this.ctx.params.id);
  }

  async createProduct() {
    this.ctx.body = await this.ctx.service.catalog.createProduct(this.ctx.request.body);
  }

  async updateProduct() {
    this.ctx.body = await this.ctx.service.catalog.updateProduct(this.ctx.params.id, this.ctx.request.body);
  }

  async deleteProduct() {
    const product = await this.ctx.model.Product.findByPk(this.ctx.params.id);
    if (!product) this.ctx.problem({ code: 'NOT_FOUND', message: '产品不存在', status: 404 });
    await product.destroy();
    this.ctx.body = { ok: true };
  }

  async listWxUsers() {
    const where = this.ctx.query.brandId ? { brandId: this.ctx.query.brandId } : {};
    this.ctx.body = await this.ctx.model.WxUser.findAll({ where, order: [['createdAt', 'DESC']] });
  }

  async bindWxUser() {
    const user = await this.ctx.model.WxUser.findByPk(this.ctx.params.id);
    if (!user) this.ctx.problem({ code: 'NOT_FOUND', message: '用户不存在', status: 404 });
    await user.update({ brandId: this.ctx.request.body.brandId, boundAt: new Date() });
    this.ctx.body = user;
  }

  async bindWxUserByPhone() {
    const { phone, brandId } = this.ctx.request.body;
    if (!phone || !brandId) {
      this.ctx.problem({ code: 'INVALID_BINDING_INPUT', message: '请填写手机号并选择品牌', status: 400 });
    }
    const normalizedPhone = String(phone).trim();
    let user = await this.ctx.model.WxUser.findOne({ where: { phone: normalizedPhone } });
    if (!user) {
      user = await this.ctx.model.WxUser.create({
        openid: `manual-${normalizedPhone}`,
        nickname: '手机号预绑定用户',
        phone: normalizedPhone,
        brandId,
        boundAt: new Date(),
      });
    } else {
      await user.update({ phone: normalizedPhone, brandId, boundAt: new Date() });
    }
    this.ctx.body = user;
  }

  async unbindWxUser() {
    const user = await this.ctx.model.WxUser.findByPk(this.ctx.params.id);
    if (!user) this.ctx.problem({ code: 'NOT_FOUND', message: '用户不存在', status: 404 });
    await user.update({ brandId: null, boundAt: null });
    this.ctx.body = user;
  }

  async listOrders() {
    const where: Record<string, unknown> = {};
    if (this.ctx.query.brandId) where.brandId = this.ctx.query.brandId;
    if (this.ctx.query.status) where.status = this.ctx.query.status;
    this.ctx.body = await this.ctx.model.Orders.findAll({ where, order: [['createdAt', 'DESC']] });
  }

  async getOrder() {
    this.ctx.body = await this.ctx.service.order.getOrder(this.ctx.params.id);
  }

  async markOrderProcessed() {
    this.ctx.body = await this.ctx.service.order.markProcessed(this.ctx.params.id);
  }
}
