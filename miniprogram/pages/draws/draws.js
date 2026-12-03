var C = require('../../core/oinp-core.js');
var D = require('../../core/draws.js');

var HINT = '输入 NOC 后显示它是否出现在本轮各场次的清单里。';

Page({
  data: {
    date: D.DRAW_DATE,
    common: D.DRAW_COMMON,
    draws: D.DRAWS.map(function (d) {
      return {id: d.id, name: d.name, n: String(d.n).replace(/\B(?=(\d{3})+(?!\d))/g, ','),
        hi: d.hi.cut, lo: d.lo ? d.lo.cut : '—', extra: d.french ? '法语 CLB 6+' : '—'};
    }),
    lists: D.DRAWS.reduce(function (a, d) {
      ['hi', 'lo'].forEach(function (k) {
        if (d[k]) a.push({k: d.id + k, title: d.name + ' · TEER ' + (k === 'hi' ? '0–3' : '4–5'), sub: '分数线 ' + d[k].cut + ' · ' + d[k].list.length + ' 个 NOC', nocs: d[k].list.join('　'), open: false});
      });
      return a;
    }, []),
    noc: '',
    out: HINT,
    found: false
  },

  onNoc: function (e) {
    var c = String(e.detail.value).replace(/\D/g, '').slice(0, 5), out = HINT, found = false;
    if (/^\d{5}$/.test(c)) {
      var f = C.drawsIncluding(D.DRAWS, c).map(function (x) { return x.draw.name + '（分数线 ' + x.cut + '）'; });
      found = f.length > 0;
      out = found ? 'NOC ' + c + ' 出现在：' + f.join('、') : 'NOC ' + c + ' 不在本轮任何一场的清单里。';
    }
    this.setData({noc: c, out: out, found: found});
    return c;
  },

  toggle: function (e) {
    var i = +e.currentTarget.dataset.i, o = {};
    o['lists[' + i + '].open'] = !this.data.lists[i].open;
    this.setData(o);
  },

  onShareAppMessage: function () { return {title: D.DRAW_DATE + ' OINP 抽取分数线', path: '/pages/draws/draws'}; }
});
