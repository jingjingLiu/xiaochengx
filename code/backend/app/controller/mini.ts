import { Controller } from 'egg';

export default class MiniController extends Controller {
  async login() {
    const { code, nickname, avatarUrl, phone } = this.ctx.request.body;
    const openid = await this.resolveOpenid(code);
    let user = await this.ctx.model.WxUser.findOne({ where: { openid } });
    if (!user && phone) {
      user = await this.ctx.model.WxUser.findOne({ where: { phone: String(phone).trim() } });
    }
    if (!user) {
      user = await this.ctx.model.WxUser.create({ openid, nickname, avatarUrl, phone: phone || null });
    }
    await user.update({
      openid,
      nickname: nickname || user.get('nickname'),
      avatarUrl: avatarUrl || user.get('avatarUrl'),
      phone: phone || user.get('phone'),
    });
    const token = this.app.jwt.sign({ id: user.get('id'), openid }, this.app.config.jwt.secret, { expiresIn: '30d' });
    this.ctx.body = { token, user };
  }

  async me() {
    const user = await this.ctx.model.WxUser.findByPk(this.ctx.state.wxUser.id);
    const brand = user?.get('brandId') ? await this.ctx.model.Brand.findByPk(user.get('brandId')) : null;
    this.ctx.body = { user, brand, bound: Boolean(user?.get('brandId')) };
  }

  async updatePhone() {
    const phone = String(this.ctx.request.body.phone || '').trim();
    if (!/^1\d{10}$/.test(phone)) {
      this.ctx.problem({ code: 'INVALID_PHONE', message: '请输入正确的手机号', status: 400 });
    }
    this.ctx.body = await this.bindCurrentUserPhone(phone);
  }

  async updatePhoneByCode() {
    const phoneCode = String(this.ctx.request.body.code || '').trim();
    if (!phoneCode) {
      this.ctx.problem({ code: 'PHONE_CODE_REQUIRED', message: '手机号授权凭证不能为空', status: 400 });
    }
    const phone = await this.resolvePhoneNumber(phoneCode);
    this.ctx.body = await this.bindCurrentUserPhone(phone);
  }

  private async bindCurrentUserPhone(phone: string) {
    const currentUser = await this.ctx.model.WxUser.findByPk(this.ctx.state.wxUser.id);
    if (!currentUser) {
      this.ctx.problem({ code: 'NOT_FOUND', message: '用户不存在', status: 404 });
    }
    const preboundUser = await this.ctx.model.WxUser.findOne({ where: { phone } });
    const updateData: Record<string, unknown> = { phone };
    if (preboundUser && preboundUser.get('id') !== currentUser.get('id') && preboundUser.get('brandId')) {
      updateData.brandId = preboundUser.get('brandId');
      updateData.boundAt = new Date();
      await preboundUser.destroy();
    }
    await currentUser.update(updateData);
    const brand = currentUser.get('brandId') ? await this.ctx.model.Brand.findByPk(currentUser.get('brandId')) : null;
    return { user: currentUser, brand, bound: Boolean(currentUser.get('brandId')) };
  }

  async listCategories() {
    const brandId = await this.requireBoundBrandId();
    this.ctx.body = await this.ctx.model.Category.findAll({ where: { brandId }, order: [['sortOrder', 'ASC']] });
  }

  async listProducts() {
    const brandId = await this.requireBoundBrandId();
    const where: Record<string, unknown> = { brandId, status: 'on' };
    if (this.ctx.query.categoryId) where.categoryId = this.ctx.query.categoryId;
    this.ctx.body = await this.ctx.model.Product.findAll({ where, order: [['createdAt', 'DESC']] });
  }

  async getProduct() {
    const brandId = await this.requireBoundBrandId();
    const product = await this.ctx.model.Product.findOne({ where: { id: this.ctx.params.id, brandId, status: 'on' } });
    if (!product) this.ctx.problem({ code: 'NOT_FOUND', message: '产品不存在或已下架', status: 404 });
    this.ctx.body = await this.ctx.service.catalog.getProduct(this.ctx.params.id);
  }

  async createOrder() {
    this.ctx.body = await this.ctx.service.order.createOrder(this.ctx.state.wxUser.id, this.ctx.request.body);
  }

  async listOrders() {
    this.ctx.body = await this.ctx.model.Orders.findAll({
      where: { wxUserId: this.ctx.state.wxUser.id },
      order: [['createdAt', 'DESC']],
    });
  }

  async getOrder() {
    this.ctx.body = await this.ctx.service.order.getOrder(this.ctx.params.id, this.ctx.state.wxUser.id);
  }

  private async requireBoundBrandId() {
    const user = await this.ctx.model.WxUser.findByPk(this.ctx.state.wxUser.id);
    const brandId = user?.get('brandId');
    if (!brandId) {
      this.ctx.problem({ code: 'USER_NOT_BOUND', message: '您还未绑定品牌，请联系管理员', status: 403 });
    }
    return brandId;
  }

  private async resolveOpenid(code: string) {
    if (!code) {
      this.ctx.problem({ code: 'INVALID_WX_CODE', message: '微信登录凭证不能为空', status: 400 });
    }
    if (process.env.WX_APP_ID && process.env.WX_APP_SECRET) {
      const result = await this.ctx.curl('https://api.weixin.qq.com/sns/jscode2session', {
        dataType: 'json',
        data: {
          appid: process.env.WX_APP_ID,
          secret: process.env.WX_APP_SECRET,
          js_code: code,
          grant_type: 'authorization_code',
        },
      });
      if (!result.data?.openid) {
        this.ctx.problem({ code: 'WX_LOGIN_FAILED', message: '微信登录校验失败', details: result.data, status: 400 });
      }
      return result.data.openid;
    }
    return `dev-${code}`;
  }

  private async resolvePhoneNumber(code: string) {
    if (!process.env.WX_APP_ID || !process.env.WX_APP_SECRET) {
      this.ctx.problem({ code: 'WX_CONFIG_REQUIRED', message: '请先配置微信小程序 AppID 和 AppSecret', status: 500 });
    }
    const accessToken = await this.getWxAccessToken();
    const result = await this.ctx.curl(`https://api.weixin.qq.com/wxa/business/getuserphonenumber?access_token=${accessToken}`, {
      method: 'POST',
      contentType: 'json',
      dataType: 'json',
      data: { code },
    });
    if (result.data?.errcode !== 0 || !result.data?.phone_info?.phoneNumber) {
      this.ctx.problem({ code: 'WX_PHONE_FAILED', message: '微信手机号授权失败', details: result.data, status: 400 });
    }
    return result.data.phone_info.phoneNumber;
  }

  private async getWxAccessToken() {
    const cache = (this.app as any).wxAccessTokenCache;
    if (cache?.token && cache.expiresAt > Date.now()) {
      return cache.token;
    }
    const result = await this.ctx.curl('https://api.weixin.qq.com/cgi-bin/token', {
      dataType: 'json',
      data: {
        grant_type: 'client_credential',
        appid: process.env.WX_APP_ID,
        secret: process.env.WX_APP_SECRET,
      },
    });
    if (!result.data?.access_token) {
      this.ctx.problem({ code: 'WX_ACCESS_TOKEN_FAILED', message: '获取微信 access_token 失败', details: result.data, status: 500 });
    }
    (this.app as any).wxAccessTokenCache = {
      token: result.data.access_token,
      expiresAt: Date.now() + (Number(result.data.expires_in || 7200) - 300) * 1000,
    };
    return result.data.access_token;
  }
}
