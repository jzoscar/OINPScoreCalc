var T = require('../../utils/content.js');

Page({
  data: {blocks: T.ABOUT},
  onShareAppMessage: function () { return {title: 'OINP 打分计算器', path: '/pages/calc/calc'}; }
});
