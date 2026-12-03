var F = require('./form.js');

Page({
  data: {
    presets: F.PRESETS.map(function (p, i) { return {i: i, n: p.n}; }),
    chip: 0,
    sections: [],
    res: null
  },

  onLoad: function () { this.load(F.PRESETS[0].v, 0); },

  load: function (v, chip) {
    this.st = F.create(v);
    this.render({chip: chip});
  },
  render: function (extra) {
    var v = F.view(this.st);
    this.summary = v.summary;
    this.setData(Object.assign({sections: v.sections, res: v.res}, extra || {}));
  },

  onPreset: function (e) {
    var i = +e.currentTarget.dataset.i;
    this.load(F.PRESETS[i].v, i);
  },
  onReset: function () { this.load({}, -1); },

  onPick: function (e) {
    var id = e.currentTarget.dataset.id;
    F.change(this.st, id, F.valueAt(this.st, id, e.detail.value));
    this.render({chip: -1});
  },
  onNoc: function (e) {
    var c = String(e.detail.value).replace(/\D/g, '').slice(0, 5);
    F.change(this.st, 'noc', c);
    this.render({chip: -1});
    return c;
  },

  goCard: function () { wx.pageScrollTo({selector: '#card', duration: 300}); },

  onShareAppMessage: function () {
    var r = this.data.res;
    return {title: r ? '我的 OINP Workforce Priority 预估 ' + r.tot + ' / ' + r.max + ' 分' : 'OINP 打分计算器', path: '/pages/calc/calc'};
  }
});
