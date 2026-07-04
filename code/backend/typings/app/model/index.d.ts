// This file is created by egg-ts-helper@2.1.1
// Do not modify this file!!!!!!!!!
/* eslint-disable */

import 'egg';
import ExportAdminUser from '../../../app/model/admin_user';
import ExportBrand from '../../../app/model/brand';
import ExportCategory from '../../../app/model/category';
import ExportOrderAddress from '../../../app/model/order_address';
import ExportOrderItem from '../../../app/model/order_item';
import ExportOrders from '../../../app/model/orders';
import ExportProduct from '../../../app/model/product';
import ExportProductImage from '../../../app/model/product_image';
import ExportProductSku from '../../../app/model/product_sku';
import ExportWxUser from '../../../app/model/wx_user';

declare module 'egg' {
  interface IModel {
    AdminUser: ReturnType<typeof ExportAdminUser>;
    Brand: ReturnType<typeof ExportBrand>;
    Category: ReturnType<typeof ExportCategory>;
    OrderAddress: ReturnType<typeof ExportOrderAddress>;
    OrderItem: ReturnType<typeof ExportOrderItem>;
    Orders: ReturnType<typeof ExportOrders>;
    Product: ReturnType<typeof ExportProduct>;
    ProductImage: ReturnType<typeof ExportProductImage>;
    ProductSku: ReturnType<typeof ExportProductSku>;
    WxUser: ReturnType<typeof ExportWxUser>;
  }
}
