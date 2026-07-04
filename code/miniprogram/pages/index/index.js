const { request } = require('../../utils/request');

Page({
  data: {
    bound: false,
    categories: [],
    products: [],
    currentCategoryId: '',
  },

  onShow() {
    this.setTabBarSelected();
    this.ensureLogin();
  },

  setTabBarSelected() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 });
    }
  },

  async ensureLogin() {
    if (!wx.getStorageSync('token')) {
      await this.login();
      return;
    }
    await this.loadMe();
  },

  async login() {
    const loginRes = await wx.login();
    const data = await request('/mini/login', {
      method: 'POST',
      data: { code: loginRes.code, nickname: '微信用户' },
    });
    wx.setStorageSync('token', data.token);
    await this.loadMe();
  },

  async loadMe() {
    try {
      const data = await request('/mini/me');
      this.setData({ bound: data.bound });
      if (data.bound) {
        await Promise.all([this.loadCategories(), this.loadProducts()]);
      }
    } catch {
      wx.removeStorageSync('token');
      await this.login();
    }
  },

  async loadCategories() {
    const categories = await request('/mini/categories');
    this.setData({ categories });
  },

  async loadProducts() {
    const query = this.data.currentCategoryId ? `?categoryId=${this.data.currentCategoryId}` : '';
    const products = await request(`/mini/products${query}`);
    this.setData({ products });
  },

  selectCategory(event) {
    this.setData({ currentCategoryId: event.currentTarget.dataset.id || '' });
    this.loadProducts();
  },

  goProfile() {
    wx.switchTab({ url: '/pages/profile/profile' });
  },

  openDetail(event) {
    wx.navigateTo({ url: `/pages/detail/detail?id=${event.currentTarget.dataset.id}` });
  },
});
