import { Application } from 'egg';

export default (app: Application) => {
  const { STRING, DATE } = app.Sequelize;
  return app.model.define('admin_user', {
    id: { type: STRING(36), primaryKey: true, defaultValue: app.Sequelize.UUIDV4 },
    username: { type: STRING(64), allowNull: false, unique: true },
    passwordHash: { type: STRING(128), allowNull: false, field: 'password_hash' },
    createdAt: { type: DATE, field: 'created_at' },
    updatedAt: { type: DATE, field: 'updated_at' },
  });
};
