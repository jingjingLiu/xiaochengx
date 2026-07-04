import { Application } from 'egg';

export default (app: Application) => {
  const { STRING, INTEGER, DATE } = app.Sequelize;
  return app.model.define('category', {
    id: { type: STRING(36), primaryKey: true, defaultValue: app.Sequelize.UUIDV4 },
    brandId: { type: STRING(36), allowNull: false, field: 'brand_id' },
    name: { type: STRING(80), allowNull: false },
    sortOrder: { type: INTEGER, allowNull: false, defaultValue: 0, field: 'sort_order' },
    createdAt: { type: DATE, field: 'created_at' },
    updatedAt: { type: DATE, field: 'updated_at' },
    deletedAt: { type: DATE, field: 'deleted_at' },
  }, {
    paranoid: true,
  });
};
