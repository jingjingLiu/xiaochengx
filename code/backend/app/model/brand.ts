import { Application } from 'egg';

export default (app: Application) => {
  const { STRING, TEXT, ENUM, DATE } = app.Sequelize;
  return app.model.define('brand', {
    id: { type: STRING(36), primaryKey: true, defaultValue: app.Sequelize.UUIDV4 },
    name: { type: STRING(80), allowNull: false },
    logoUrl: { type: STRING(500), allowNull: false, defaultValue: '', field: 'logo_url' },
    description: { type: TEXT, allowNull: false },
    status: { type: ENUM('enabled', 'disabled'), allowNull: false, defaultValue: 'enabled' },
    createdAt: { type: DATE, field: 'created_at' },
    updatedAt: { type: DATE, field: 'updated_at' },
    deletedAt: { type: DATE, field: 'deleted_at' },
  }, {
    paranoid: true,
  });
};
