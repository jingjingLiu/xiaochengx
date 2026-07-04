// This file is created by egg-ts-helper@2.1.1
// Do not modify this file!!!!!!!!!
/* eslint-disable */

import 'egg';
import ExportAdmin from '../../../app/controller/admin';
import ExportMini from '../../../app/controller/mini';

declare module 'egg' {
  interface IController {
    admin: ExportAdmin;
    mini: ExportMini;
  }
}
