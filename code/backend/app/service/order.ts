import { Service } from 'egg';

interface CreateOrderInput {
  productId: string;
  skuId: string;
  quantity: number;
  address: {
    receiverName: string;
    receiverPhone: string;
    province: string;
    city: string;
    district: string;
    detailAddress: string;
    remark?: string;
  };
}

export default class OrderService extends Service {
  async createOrder(wxUserId: string, input: CreateOrderInput) {
    if (input.quantity < 1) {
      this.ctx.problem({ code: 'INVALID_QUANTITY', message: '下单数量必须大于 0', status: 400 });
    }

    return await this.ctx.model.transaction(async (transaction: unknown) => {
      const user = await this.ctx.model.WxUser.findByPk(wxUserId, { transaction });
      if (!user?.get('brandId')) {
        this.ctx.problem({ code: 'USER_NOT_BOUND', message: '您还未绑定品牌，请联系管理员', status: 403 });
      }

      const product = await this.ctx.model.Product.findOne({
        where: { id: input.productId, brandId: user.get('brandId'), status: 'on' },
        transaction,
      });
      if (!product) {
        this.ctx.problem({ code: 'PRODUCT_NOT_FOUND', message: '产品不存在或已下架', status: 404 });
      }

      const sku = await this.ctx.model.ProductSku.findOne({
        where: { id: input.skuId, productId: input.productId },
        lock: (transaction as any).LOCK.UPDATE,
        transaction,
      });
      if (!sku) {
        this.ctx.problem({ code: 'SKU_NOT_FOUND', message: '规格不存在', status: 404 });
      }
      if (sku.get('stock') < input.quantity) {
        this.ctx.problem({ code: 'INSUFFICIENT_STOCK', message: '库存不足', status: 409 });
      }

      await sku.update({ stock: sku.get('stock') - input.quantity }, { transaction });
      const totalAmount = sku.get('price') * input.quantity;
      const order = await this.ctx.model.Orders.create({
        orderNo: this.createOrderNo(),
        wxUserId,
        brandId: user.get('brandId'),
        totalAmount,
        status: 'pending',
      }, { transaction });

      await this.ctx.model.OrderItem.create({
        orderId: order.get('id'),
        productId: product.get('id'),
        skuId: sku.get('id'),
        skuName: sku.get('specName'),
        price: sku.get('price'),
        quantity: input.quantity,
      }, { transaction });

      await this.ctx.model.OrderAddress.create({
        orderId: order.get('id'),
        ...input.address,
      }, { transaction });

      return this.getOrder(order.get('id'), wxUserId);
    });
  }

  async getOrder(id: string, wxUserId?: string) {
    const where = wxUserId ? { id, wxUserId } : { id };
    const order = await this.ctx.model.Orders.findOne({ where });
    if (!order) {
      this.ctx.problem({ code: 'NOT_FOUND', message: '订单不存在', status: 404 });
    }
    const [items, address, user] = await Promise.all([
      this.ctx.model.OrderItem.findAll({ where: { orderId: id } }),
      this.ctx.model.OrderAddress.findOne({ where: { orderId: id } }),
      this.ctx.model.WxUser.findByPk(order.get('wxUserId')),
    ]);
    return { ...order.toJSON(), items, address, user };
  }

  async markProcessed(id: string) {
    const order = await this.ctx.model.Orders.findByPk(id);
    if (!order) {
      this.ctx.problem({ code: 'NOT_FOUND', message: '订单不存在', status: 404 });
    }
    await order.update({ status: 'processed', processedAt: new Date() });
    return this.getOrder(id);
  }

  private createOrderNo() {
    const now = new Date();
    const date = now.toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
    return `${date}${Math.random().toString().slice(2, 8)}`;
  }
}
