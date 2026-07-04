const { request } = require('../../utils/request');

Page({
  data: {
    user: null,
    brand: null,
    bound: false,
    phone: wx.getStorageSync('phone') || '',
  },

  onShow() {
    this.setTabBarSelected();
    this.refresh();
  },

  setTabBarSelected() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 });
    }
  },

  async refresh() {
    const data = await request('/mini/me');
    this.setData({ user: data.user, brand: data.brand || null, bound: data.bound, phone: data.user?.phone || this.data.phone });
  },

  async loginWithPhone(event) {
    if (!event.detail.code) {
      wx.showToast({ title: '需要授权手机号后才能登录', icon: 'none' });
      return;
    }
    await this.ensureLogin();
    const data = await request('/mini/phone-code', {
      method: 'POST',
      data: { code: event.detail.code },
    });
    const phone = data.user?.phone || '';
    if (phone) wx.setStorageSync('phone', phone);
    this.setData({ user: data.user, brand: data.brand || null, bound: data.bound, phone: data.user?.phone || phone });
    wx.showToast({ title: data.bound ? '登录成功' : '手机号已保存', icon: 'success' });
  },

  async ensureLogin() {
    if (wx.getStorageSync('token')) return;
    const loginRes = await wx.login();
    const data = await request('/mini/login', {
      method: 'POST',
      data: { code: loginRes.code, nickname: '微信用户' },
    });
    wx.setStorageSync('token', data.token);
  },
});
