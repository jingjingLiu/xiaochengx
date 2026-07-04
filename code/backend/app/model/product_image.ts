import { Application } from 'egg';

export default (app: Application) => {
  const { STRING, INTEGER, DATE } = app.Sequelize;
  return app.model.define('product_image', {
    id: { type: STRING(36), primaryKey: true, defaultValue: app.Sequelize.UUIDV4 },
    productId: { type: STRING(36), allowNull: false, field: 'product_id' },
    url: { type: STRING(500), allowNull: false },
    sortOrder: { type: INTEGER, allowNull: false, defaultValue: 0, field: 'sort_order' },
    createdAt: { type: DATE, field: 'created_at' },
    updatedAt: { type: DATE, field: 'updated_at' },
  });
};
