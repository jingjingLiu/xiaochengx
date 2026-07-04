import { Application } from 'egg';

export default (app: Application) => {
  const { router, controller, middleware } = app;
  const adminAuth = middleware.adminAuth();
  const wxAuth = middleware.wxAuth();

  router.post('/api/admin/login', controller.admin.login);
  router.post('/api/admin/password', adminAuth, controller.admin.changePassword);
  router.post('/api/admin/upload', adminAuth, controller.admin.upload);

  router.get('/api/admin/brands', adminAuth, controller.admin.listBrands);
  router.post('/api/admin/brands', adminAuth, controller.admin.createBrand);
  router.put('/api/admin/brands/:id', adminAuth, controller.admin.updateBrand);
  router.delete('/api/admin/brands/:id', adminAuth, controller.admin.deleteBrand);

  router.get('/api/admin/categories', adminAuth, controller.admin.listCategories);
  router.post('/api/admin/categories', adminAuth, controller.admin.createCategory);
  router.put('/api/admin/categories/:id', adminAuth, controller.admin.updateCategory);
  router.delete('/api/admin/categories/:id', adminAuth, controller.admin.deleteCategory);

  router.get('/api/admin/products', adminAuth, controller.admin.listProducts);
  router.get('/api/admin/products/:id', adminAuth, controller.admin.getProduct);
  router.post('/api/admin/products', adminAuth, controller.admin.createProduct);
  router.put('/api/admin/products/:id', adminAuth, controller.admin.updateProduct);
  router.delete('/api/admin/products/:id', adminAuth, controller.admin.deleteProduct);

  router.get('/api/admin/wx-users', adminAuth, controller.admin.listWxUsers);
  router.post('/api/admin/wx-users/bind-phone', adminAuth, controller.admin.bindWxUserByPhone);
  router.post('/api/admin/wx-users/:id/bind', adminAuth, controller.admin.bindWxUser);
  router.post('/api/admin/wx-users/:id/unbind', adminAuth, controller.admin.unbindWxUser);

  router.get('/api/admin/orders', adminAuth, controller.admin.listOrders);
  router.get('/api/admin/orders/:id', adminAuth, controller.admin.getOrder);
  router.post('/api/admin/orders/:id/process', adminAuth, controller.admin.markOrderProcessed);

  router.post('/api/mini/login', controller.mini.login);
  router.get('/api/mini/me', wxAuth, controller.mini.me);
  router.post('/api/mini/phone', wxAuth, controller.mini.updatePhone);
  router.post('/api/mini/phone-code', wxAuth, controller.mini.updatePhoneByCode);
  router.get('/api/mini/categories', wxAuth, controller.mini.listCategories);
  router.get('/api/mini/products', wxAuth, controller.mini.listProducts);
  router.get('/api/mini/products/:id', wxAuth, controller.mini.getProduct);
  router.post('/api/mini/orders', wxAuth, controller.mini.createOrder);
  router.get('/api/mini/orders', wxAuth, controller.mini.listOrders);
  router.get('/api/mini/orders/:id', wxAuth, controller.mini.getOrder);
};
