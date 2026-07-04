Component({
  data: {
    selected: 0,
    list: [
      {
        pagePath: '/pages/index/index',
        text: '产品',
        iconClass: 'icon-product',
      },
      {
        pagePath: '/pages/orders/orders',
        text: '订单',
        iconClass: 'icon-order',
      },
      {
        pagePath: '/pages/profile/profile',
        text: '我的',
        iconClass: 'icon-profile',
      },
    ],
  },

  methods: {
    switchTab(event) {
      const { path } = event.currentTarget.dataset;
      wx.switchTab({ url: path });
    },
  },
});
