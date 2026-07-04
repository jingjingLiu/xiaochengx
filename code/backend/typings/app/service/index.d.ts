// This file is created by egg-ts-helper@2.1.1
// Do not modify this file!!!!!!!!!
/* eslint-disable */

import 'egg';
type AnyClass = new (...args: any[]) => any;
type AnyFunc<T = any> = (...args: any[]) => T;
type CanExportFunc = AnyFunc<Promise<any>> | AnyFunc<IterableIterator<any>>;
type AutoInstanceType<T, U = T extends CanExportFunc ? T : T extends AnyFunc ? ReturnType<T> : T> = U extends AnyClass ? InstanceType<U> : U;
import ExportAdminAuth from '../../../app/service/admin_auth';
import ExportCatalog from '../../../app/service/catalog';
import ExportOrder from '../../../app/service/order';

declare module 'egg' {
  interface IService {
    adminAuth: AutoInstanceType<typeof ExportAdminAuth>;
    catalog: AutoInstanceType<typeof ExportCatalog>;
    order: AutoInstanceType<typeof ExportOrder>;
  }
}
