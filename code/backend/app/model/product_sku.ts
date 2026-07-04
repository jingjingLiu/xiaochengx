import { Application } from 'egg';

export default (app: Application) => {
  const { STRING, INTEGER, DATE } = app.Sequelize;
  return app.model.define('product_sku', {
    id: { type: STRING(36), primaryKey: true, defaultValue: app.Sequelize.UUIDV4 },
    productId: { type: STRING(36), allowNull: false, field: 'product_id' },
    specName: { type: STRING(80), allowNull: false, field: 'spec_name' },
    price: { type: INTEGER, allowNull: false },
    stock: { type: INTEGER, allowNull: false, defaultValue: 0 },
    imageUrl: { type: STRING(500), allowNull: true, field: 'image_url' },
    createdAt: { type: DATE, field: 'created_at' },
    updatedAt: { type: DATE, field: 'updated_at' },
    deletedAt: { type: DATE, field: 'deleted_at' },
  }, {
    paranoid: true,
  });
};
