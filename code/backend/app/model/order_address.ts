import { Application } from 'egg';

export default (app: Application) => {
  const { STRING, TEXT, DATE } = app.Sequelize;
  return app.model.define('order_address', {
    id: { type: STRING(36), primaryKey: true, defaultValue: app.Sequelize.UUIDV4 },
    orderId: { type: STRING(36), allowNull: false, unique: true, field: 'order_id' },
    receiverName: { type: STRING(80), allowNull: false, field: 'receiver_name' },
    receiverPhone: { type: STRING(32), allowNull: false, field: 'receiver_phone' },
    province: { type: STRING(80), allowNull: false },
    city: { type: STRING(80), allowNull: false },
    district: { type: STRING(80), allowNull: false },
    detailAddress: { type: STRING(255), allowNull: false, field: 'detail_address' },
    remark: { type: TEXT, allowNull: true },
    createdAt: { type: DATE, field: 'created_at' },
    updatedAt: { type: DATE, field: 'updated_at' },
  });
};
