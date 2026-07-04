import { EggAppConfig, EggAppInfo, PowerPartial } from 'egg';
import dotenv from 'dotenv';
import path from 'path';

export default (appInfo: EggAppInfo) => {
  dotenv.config({ path: path.join(appInfo.baseDir, '.env') });

  const config = {} as PowerPartial<EggAppConfig>;

  config.keys = appInfo.name + '_miniproduct_order_secret';

  config.security = {
    csrf: {
      enable: false,
    },
  };

  config.middleware = [
    'errorHandler',
  ];

  config.cors = {
    origin: '*',
    allowMethods: 'GET,HEAD,PUT,POST,DELETE,PATCH,OPTIONS',
  };

  config.jwt = {
    secret: process.env.JWT_SECRET || 'dev-only-change-me',
  };

  config.sequelize = {
    dialect: 'mysql',
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3307),
    database: process.env.DB_NAME || 'miniproduct_order',
    username: process.env.DB_USER || 'app',
    password: process.env.DB_PASSWORD || 'app',
    timezone: '+00:00',
    define: {
      underscored: true,
      freezeTableName: true,
    },
  };

  config.multipart = {
    mode: 'file',
  };

  return config;
};
