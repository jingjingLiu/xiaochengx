const { request } = require('../../utils/request');

Page({
  data: {
    product: null,
    images: [],
    skus: [],
    selectedSkuId: '',
    quantity: 1,
  },

  onLoad(options) {
    this.productId = options.id;
    this.loadProduct();
  },

  async loadProduct() {
    const product = await request(`/mini/products/${this.productId}`);
    const images = product.images && product.images.length ? product.images : [{ url: product.mainImageUrl }];
    this.setData({
      product,
      images,
      skus: product.skus || [],
      selectedSkuId: product.skus && product.skus[0] ? product.skus[0].id : '',
    });
  },

  selectSku(event) {
    this.setData({ selectedSkuId: event.currentTarget.dataset.id });
  },

  changeQuantity(event) {
    const quantity = Math.max(Number(event.detail.value || 1), 1);
    this.setData({ quantity });
  },

  goOrder() {
    if (!this.data.selectedSkuId) {
      wx.showToast({ title: '请选择规格', icon: 'none' });
      return;
    }
    wx.navigateTo({
      url: `/pages/order/order?productId=${this.productId}&skuId=${this.data.selectedSkuId}&quantity=${this.data.quantity}`,
    });
  },
});
