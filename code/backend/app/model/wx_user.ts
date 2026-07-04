import { Application } from 'egg';

export default (app: Application) => {
  const { STRING, DATE } = app.Sequelize;
  return app.model.define('wx_user', {
    id: { type: STRING(36), primaryKey: true, defaultValue: app.Sequelize.UUIDV4 },
    openid: { type: STRING(128), allowNull: false, unique: true },
    nickname: { type: STRING(80), allowNull: true },
    avatarUrl: { type: STRING(500), allowNull: true, field: 'avatar_url' },
    phone: { type: STRING(32), allowNull: true },
    brandId: { type: STRING(36), allowNull: true, field: 'brand_id' },
    boundAt: { type: DATE, allowNull: true, field: 'bound_at' },
    createdAt: { type: DATE, field: 'created_at' },
    updatedAt: { type: DATE, field: 'updated_at' },
  });
};
