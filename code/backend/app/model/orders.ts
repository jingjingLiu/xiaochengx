import { Application } from 'egg';

export default (app: Application) => {
  const { STRING, INTEGER, ENUM, DATE } = app.Sequelize;
  return app.model.define('orders', {
    id: { type: STRING(36), primaryKey: true, defaultValue: app.Sequelize.UUIDV4 },
    orderNo: { type: STRING(32), allowNull: false, unique: true, field: 'order_no' },
    wxUserId: { type: STRING(36), allowNull: false, field: 'wx_user_id' },
    brandId: { type: STRING(36), allowNull: false, field: 'brand_id' },
    totalAmount: { type: INTEGER, allowNull: false, field: 'total_amount' },
    status: { type: ENUM('pending', 'processed'), allowNull: false, defaultValue: 'pending' },
    processedAt: { type: DATE, allowNull: true, field: 'processed_at' },
    createdAt: { type: DATE, field: 'created_at' },
    updatedAt: { type: DATE, field: 'updated_at' },
    deletedAt: { type: DATE, field: 'deleted_at' },
  }, {
    paranoid: true,
  });
};
