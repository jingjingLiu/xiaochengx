import { Application } from 'egg';

export default (app: Application) => {
  const { STRING, TEXT, ENUM, DATE } = app.Sequelize;
  return app.model.define('product', {
    id: { type: STRING(36), primaryKey: true, defaultValue: app.Sequelize.UUIDV4 },
    brandId: { type: STRING(36), allowNull: false, field: 'brand_id' },
    categoryId: { type: STRING(36), allowNull: false, field: 'category_id' },
    name: { type: STRING(120), allowNull: false },
    mainImageUrl: { type: STRING(500), allowNull: false, field: 'main_image_url' },
    description: { type: TEXT, allowNull: false },
    status: { type: ENUM('on', 'off'), allowNull: false, defaultValue: 'off' },
    createdAt: { type: DATE, field: 'created_at' },
    updatedAt: { type: DATE, field: 'updated_at' },
    deletedAt: { type: DATE, field: 'deleted_at' },
  }, {
    paranoid: true,
  });
};
