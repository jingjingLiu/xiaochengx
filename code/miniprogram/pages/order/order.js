const { request } = require('../../utils/request');

Page({
  data: {
    productId: '',
    skuId: '',
    quantity: 1,
    submitting: false,
    address: {
      receiverName: '',
      receiverPhone: '',
      province: '',
      city: '',
      district: '',
      detailAddress: '',
      remark: '',
    },
  },

  onLoad(options) {
    this.setData({
      productId: options.productId,
      skuId: options.skuId,
      quantity: Number(options.quantity || 1),
    });
  },

  changeAddress(event) {
    const key = event.currentTarget.dataset.key;
    this.setData({ [`address.${key}`]: event.detail.value });
  },

  async submit() {
    const required = ['receiverName', 'receiverPhone', 'province', 'city', 'district', 'detailAddress'];
    const missing = required.some(key => !this.data.address[key]);
    if (missing) {
      wx.showToast({ title: '请填写完整收货信息', icon: 'none' });
      return;
    }
    this.setData({ submitting: true });
    try {
      await request('/mini/orders', {
        method: 'POST',
        data: {
          productId: this.data.productId,
          skuId: this.data.skuId,
          quantity: this.data.quantity,
          address: this.data.address,
        },
      });
      wx.showToast({ title: '下单成功', icon: 'success' });
      setTimeout(() => wx.switchTab({ url: '/pages/orders/orders' }), 800);
    } finally {
      this.setData({ submitting: false });
    }
  },
});
