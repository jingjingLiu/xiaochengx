import { Service } from 'egg';

interface ProductInput {
  id?: string;
  brandId: string;
  categoryId: string;
  name: string;
  mainImageUrl: string;
  description: string;
  status?: 'on' | 'off';
  images?: Array<{ url: string; sortOrder?: number }>;
  skus?: Array<{ specName: string; price: number; stock: number; imageUrl?: string }>;
}

export default class CatalogService extends Service {
  async createProduct(input: ProductInput) {
    return await this.ctx.model.transaction(async (transaction: unknown) => {
      const { id: _ignoredId, images = [], skus = [], ...productInput } = input;
      const product = await this.ctx.model.Product.create(productInput, { transaction });
      await this.replaceProductChildren(product.get('id'), input.images || [], input.skus || [], transaction);
      return this.getProduct(product.get('id'), transaction);
    });
  }

  async updateProduct(id: string, input: Partial<ProductInput>) {
    return await this.ctx.model.transaction(async (transaction: unknown) => {
      const product = await this.ctx.model.Product.findByPk(id, { transaction });
      if (!product) {
        this.ctx.problem({ code: 'NOT_FOUND', message: '产品不存在', status: 404 });
      }
      await product.update(input, { transaction });
      if (input.images || input.skus) {
        await this.replaceProductChildren(id, input.images || [], input.skus || [], transaction);
      }
      return this.getProduct(id, transaction);
    });
  }

  async getProduct(id: string, transaction?: unknown) {
    const queryOptions = transaction ? { transaction } : {};
    const product = await this.ctx.model.Product.findByPk(id, queryOptions);
    if (!product) {
      this.ctx.problem({ code: 'NOT_FOUND', message: '产品不存在', status: 404 });
    }
    const [images, skus] = await Promise.all([
      this.ctx.model.ProductImage.findAll({ where: { productId: id }, order: [['sortOrder', 'ASC']], ...queryOptions }),
      this.ctx.model.ProductSku.findAll({ where: { productId: id }, order: [['createdAt', 'ASC']], ...queryOptions }),
    ]);
    return { ...product.toJSON(), images, skus };
  }

  private async replaceProductChildren(productId: string, images: ProductInput['images'], skus: ProductInput['skus'], transaction: unknown) {
    await this.ctx.model.ProductImage.destroy({ where: { productId }, transaction });
    await this.ctx.model.ProductSku.destroy({ where: { productId }, force: true, transaction });
    if (images?.length) {
      await this.ctx.model.ProductImage.bulkCreate(images.map((item, index) => ({
        productId,
        url: item.url,
        sortOrder: item.sortOrder ?? index,
      })), { transaction });
    }
    if (skus?.length) {
      await this.ctx.model.ProductSku.bulkCreate(skus.map(item => ({
        productId,
        specName: item.specName,
        price: item.price,
        stock: item.stock,
        imageUrl: item.imageUrl || null,
      })), { transaction });
    }
  }
}
