// This file is created by egg-ts-helper@2.1.1
// Do not modify this file!!!!!!!!!
/* eslint-disable */

import 'egg';
import ExportAdminAuth from '../../../app/middleware/admin_auth';
import ExportErrorHandler from '../../../app/middleware/error_handler';
import ExportWxAuth from '../../../app/middleware/wx_auth';

declare module 'egg' {
  interface IMiddleware {
    adminAuth: typeof ExportAdminAuth;
    errorHandler: typeof ExportErrorHandler;
    wxAuth: typeof ExportWxAuth;
  }
}
