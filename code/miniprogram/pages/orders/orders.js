const { request } = require('../../utils/request');

Page({
  data: {
    orders: [],
    selectedOrder: null,
  },

  onLoad(options) {
    this.initialOrderId = options.id || '';
  },

  onShow() {
    this.setTabBarSelected();
    this.loadOrders();
  },

  setTabBarSelected() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 });
    }
  },

  async loadOrders() {
    const orders = await request('/mini/orders');
    this.setData({ orders });
    if (this.initialOrderId) {
      await this.openOrderById(this.initialOrderId);
      this.initialOrderId = '';
    }
  },

  openOrder(event) {
    this.openOrderById(event.currentTarget.dataset.id);
  },

  async openOrderById(id) {
    const selectedOrder = await request(`/mini/orders/${id}`);
    this.setData({ selectedOrder });
  },
});
