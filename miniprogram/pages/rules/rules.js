var T = require('../../utils/content.js');

Page({
  data: {
    tabs: ['申请条件', '打分因素', '地区划分', '合格院校'],
    tab: 0,
    rules: T.RULES,
    factors: T.FACTORS,
    regions: T.REGIONS,
    schools: T.ON_SCHOOLS,
    provs: T.PROVS.map(function (p) { return Object.assign({open: false}, p); })
  },
  onTab: function (e) { this.setData({tab: +e.currentTarget.dataset.i}); wx.pageScrollTo({scrollTop: 0, duration: 0}); },
  toggle: function (e) {
    var i = +e.currentTarget.dataset.i, o = {};
    o['provs[' + i + '].open'] = !this.data.provs[i].open;
    this.setData(o);
  },
  onShareAppMessage: function () { return {title: 'OINP Workforce Priority 申请规则', path: '/pages/rules/rules'}; }
});
