import { Application } from 'egg';

export default (app: Application) => {
  const { STRING, INTEGER, DATE } = app.Sequelize;
  return app.model.define('order_item', {
    id: { type: STRING(36), primaryKey: true, defaultValue: app.Sequelize.UUIDV4 },
    orderId: { type: STRING(36), allowNull: false, field: 'order_id' },
    productId: { type: STRING(36), allowNull: false, field: 'product_id' },
    skuId: { type: STRING(36), allowNull: false, field: 'sku_id' },
    skuName: { type: STRING(80), allowNull: false, field: 'sku_name' },
    price: { type: INTEGER, allowNull: false },
    quantity: { type: INTEGER, allowNull: false },
    createdAt: { type: DATE, field: 'created_at' },
    updatedAt: { type: DATE, field: 'updated_at' },
  });
};
