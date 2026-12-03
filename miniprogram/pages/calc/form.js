/*
 * 打分页的表单状态和视图数据（纯函数，不调用 wx API，可在 Node 里测试）。
 * 规则、打分、资格判断都来自 core/，与网页版共用。
 */
var C = require('../../core/oinp-core.js');
var D = require('../../core/draws.js');

var PICK = [['', '请选择']];
var YN = PICK.concat([['1', '是'], ['0', '否']]);
var MON4 = PICK.concat([['25', '24 个月以上'], ['13', '13 – 24 个月'], ['6', '6 – 12 个月'], ['0', '不足 6 个月']]);
var CLB = [['9', 'CLB 9 或以上'], ['8', 'CLB 8'], ['7', 'CLB 7'], ['6', 'CLB 6'], ['5', 'CLB 5'], ['4', 'CLB 4（仅 TEER 4/5 职位够资格，不加分）'], ['0', '没有成绩']];

/* 题目：job = 仅 job offer 申请人；doc = 仅自雇医生 */
var SECTIONS = [
  {id: 'who', title: '你的身份', qs: [
    {id: 'type', label: '申请身份', opts: [['job', '持安省雇主 job offer 的外国工人'], ['doc', '自雇医生（无 job offer）']]},
    {id: 'status', label: '在加拿大的身份', opts: PICK.concat([['wp', '有效工签（含维持身份）'], ['sp', '有效学签'], ['vr', '访客身份'], ['out', '人在加拿大境外'], ['none', '在加拿大但无合法身份']])},
    {id: 'intent', job: true, label: '获得永居后在安省生活工作', opts: PICK.concat([['1', '是，计划留在安省'], ['0', '否']])}
  ]},
  {id: 'work', title: '工作', qs: [
    {id: 'noc', kind: 'noc', label: '职位 NOC 代码'},
    {id: 'teer', label: 'TEER 等级', opts: PICK.concat([0, 1, 2, 3, 4, 5].map(function (n) { return [String(n), 'TEER ' + n]; }))},
    {id: 'cat', label: 'NOC 大类', opts: PICK.concat([['0', '0 · 管理'], ['1', '1 · 商业、金融、行政'], ['2', '2 · 自然与应用科学'], ['3', '3 · 卫生'], ['4', '4 · 教育、法律、社会、政府'], ['5', '5 · 艺术、文化、体育'], ['6', '6 · 销售与服务'], ['7', '7 · 技工、运输、设备操作'], ['8', '8 · 自然资源、农业'], ['9', '9 · 制造与公用事业']])},
    {id: 'trade', job: true, label: '是否技工职业', opts: [['0', '否'], ['1', '是（技工职业清单内）']],
      hint: '清单：Major Group 72（726 除外）、73、82、83、93（932 除外）、Minor Group 6320、Unit Group 62200。技工职业的语言和学历门槛更低。'},
    {id: 'joft', job: true, label: 'Job offer 是安省全职、永久职位', opts: YN},
    {id: 'joemp', job: true, label: '雇主符合 OINP 要求', opts: PICK.concat([['1', '是'], ['0', '否 / 不确定']]),
      hint: '经营满 3 年、在安省有工作场所、无未结劳工或安全令、不是安省公务员体系（OPS），并已在雇主门户提交 job offer。'},
    {id: 'lic', job: true, label: '职位是否需要执照', opts: [['na', '不需要强制执照'], ['yes', '需要，我已持有有效执照'], ['no', '需要，但我还没有']]},
    {id: 'wage', job: true, label: 'Job offer 时薪', opts: PICK.concat([['40', '$40 及以上'], ['35', '$35 – 39.99'], ['30', '$30 – 34.99'], ['25', '$25 – 29.99'], ['20', '$20 – 24.99'], ['0', '低于 $20']])},
    {id: 'exp', job: true, kind: 'exp', label: '满足哪条工作经验要求'},
    {id: 'mpos', job: true, label: '在 job offer 职位已全职工作', opts: PICK.concat([['25', '24 个月以上'], ['13', '13 – 24 个月'], ['6', '6 – 12 个月'], ['3', '3 – 5 个月'], ['0', '不足 3 个月 / 还没在这个职位工作']])},
    {id: 'mon', job: true, label: '在安省全职工作总时长', opts: MON4, hint: '职位内不足 6 个月时，改按在安省的全部工作经验计分（兼职可折算）。'},
    {id: 'ohip', doc: true, label: '持有 OHIP 计费号码', opts: YN},
    {id: 'cpso', doc: true, label: 'CPSO 注册证书', opts: PICK.concat([['1', '独立执业 / 学术执业 / 临时注册，资格良好'], ['pg', '只有毕业后教育执照'], ['0', '没有']])},
    {id: 'mprac', doc: true, label: '在安省累计执业', opts: MON4},
    {id: 'earn', label: '加拿大年收入（近 5 年最高一年）', hint: '以 CRA 税单（Notice of Assessment）为准。',
      opts: PICK.concat([['80000', '$80,000 及以上'], ['70000', '$70,000 – 79,999'], ['50000', '$50,000 – 69,999'], ['30000', '$30,000 – 49,999'], ['0', '低于 $30,000 / 没有加拿大收入']])},
    {id: 'reg', label: '工作地点', hint: '按 job offer 的工作地点；医生按 OHIP 执业地址。各区包含哪些城市见「规则 → 地区划分」。',
      opts: PICK.concat(C.REG.map(function (r) { return [r[0], r[1]]; }))}
  ]},
  {id: 'edu', title: '学历', qs: [
    {id: 'edu', label: '最高学历', opts: PICK.concat(C.EDU.map(function (e) { return [e[0], e[1]]; }))},
    {id: 'where', label: '最高学历在哪里取得', opts: [['ca', '加拿大院校'], ['eca', '海外，有 5 年内的 ECA 认证'], ['noeca', '海外，没有 ECA']],
      hint: '海外学历须由 WES、ICAS、ICES、IQAS、多大 CES 等机构做 ECA，才能计分和满足学历要求。'},
    {id: 'cred', label: '加拿大专上学历数量', opts: PICK.concat([['2', '2 个或以上'], ['1', '1 个'], ['0', '没有']]),
      hint: '合格加拿大院校、至少 1 年全日制。见「规则 → 合格院校」。'},
    {id: 'rg', job: true, label: '近 3 年安省毕业生', opts: [['0', '否'], ['1', '是']],
      hint: '安省合格院校毕业，且为 ≥2 年全日制学位/文凭、OCGC、硕士或博士。可免语言考试，并可用 3 个月工作经验路径。'}
  ]},
  {id: 'lang', title: '语言', qs: [
    {id: 'en', label: '英语（四项中最低 CLB）', opts: CLB,
      hint: 'IELTS General、CELPIP General、PTE Core，考试须在递交前 2 年内。成绩较高的一门得“语言能力分 + 一门官方语言 5 分”。'},
    {id: 'fr', label: '法语（四项中最低 CLB）', opts: CLB, hint: 'TEF Canada 或 TCF Canada。英法两门都达到 CLB 6，第二门再加 5 分。'}
  ]}
];
var DOC_OPTS = C.DOCNOC.map(function (d) { return [d[0], d[0] + ' · ' + d[1]]; });

/* ---------- 状态 ---------- */
/* st = {f: 表单原始值, doc: 医生 NOC, locked: NOC 有效时锁定 TEER/大类/技工, nocMsg, expOpts, expHint} */
function blank() { var f = {}; C.FIELDS.forEach(function (k) { f[k] = ''; }); return f; }
function has(opts, v) { return opts.some(function (o) { return o[0] === v; }); }

function syncExp(st) {
  var x = C.expOptions(st.f.teer);
  st.expOpts = x.opts; st.expHint = x.hint;
  if (!has(x.opts, st.f.exp)) st.f.exp = '';
}
function syncNoc(st) {
  var f = st.f, c = String(f.noc).trim(), i = C.nocInfo(c);
  st.locked = !!i;
  if (i) { f.teer = String(i.teer); f.cat = String(i.cat); f.trade = i.trade ? '1' : '0'; }
  st.nocMsg = C.nocMessage(c, f.type);
  syncExp(st);
}
/* from: 'init' 载入模板 / 'type' 切换身份 / 'docnoc' 选医生类别 */
function syncType(st, from) {
  var f = st.f, cur = String(f.noc).trim();
  if (f.type === 'doc') { if (from !== 'docnoc' && C.isDocNoc(cur)) st.doc = cur; f.noc = st.doc; }
  else if (from === 'type' && C.isDocNoc(cur)) { f.noc = ''; f.teer = ''; f.cat = ''; }
  syncNoc(st);
}

/* 载入模板（{} = 空白表单） */
function create(v) {
  v = v || {};
  var f = blank(), src = Object.assign({}, C.DEF, v);
  Object.keys(src).forEach(function (k) { if (k !== 'exp' && k in f) f[k] = String(src[k]); });
  var st = {f: f, doc: C.DOCNOC[0][0]};
  syncType(st, 'init');
  f.exp = has(st.expOpts, v.exp || '') ? (v.exp || '') : '';
  return st;
}

/* 修改一题。id 为 FIELDS 之一，或 'docnoc' */
function change(st, id, value) {
  var f = st.f;
  if (id === 'docnoc') { st.doc = value; syncType(st, 'docnoc'); return st; }
  f[id] = value;
  if (id === 'noc') syncNoc(st);
  if (id === 'type') syncType(st, 'type');
  if (id === 'teer') syncExp(st);
  if (id === 'exp') f.mpos = C.mposForExp(f.exp, f.mpos);
  return st;
}

function optsFor(st, q) {
  if (q.kind === 'exp') return st.expOpts;
  if (q.kind === 'noc') return DOC_OPTS;
  return q.opts;
}
function findQ(id) {
  for (var i = 0; i < SECTIONS.length; i++) for (var j = 0; j < SECTIONS[i].qs.length; j++) if (SECTIONS[i].qs[j].id === id) return SECTIONS[i].qs[j];
  return null;
}
/* picker 下标 → 值（医生 NOC 的 picker 用 id 'docnoc'） */
function valueAt(st, id, idx) {
  var o = optsFor(st, findQ(id === 'docnoc' ? 'noc' : id))[+idx];
  return o ? o[0] : '';
}

/* ---------- 视图数据 ---------- */
function view(st) {
  var f = st.f, r = C.evaluate(f, D.DRAWS), s = r.s, sc = r.score, doc = s.type === 'doc', status = r.status;

  /* 每题得分徽章 */
  var B = {}, fail = {};
  var pb = function (id, fid) { var p = sc.fp[fid] || 0; B[id] = {t: '+' + p + '/' + C.factor(fid).max, c: p ? '' : 'zero'}; };
  pb('teer', 'teer'); pb('cat', 'cat'); pb('earn', 'earn'); pb('reg', 'reg'); pb('status', 'stat'); pb('edu', 'edu'); pb('cred', 'cred');
  if (!doc) { pb('wage', 'wage'); pb(s.mpos >= 6 || s.raw.mpos === '' ? 'mpos' : 'mon', 'onexp'); } else pb('mprac', 'prac');
  ['en', 'fr'].forEach(function (k) { var x = sc.lang[k]; B[k] = {t: '+' + x.pts + '/' + x.max, c: x.pts ? '' : 'zero'}; });
  /* 每题资格 */
  r.elig.forEach(function (e) {
    var ok = e[0], id = e[2];
    if (ok === false) fail[id] = true;
    if (!B[id]) { if (ok !== null) B[id] = {t: ok ? '✓ 符合' : '✕ 不符合', c: ok ? 'ok' : 'no'}; }
    else if (ok === false) B[id].c = 'no';
  });

  var hide = function (q) {
    if ((q.job && doc) || (q.doc && !doc)) return true;
    if (q.id === 'mon') return s.raw.mpos === '' || s.mpos >= 6;
    return false;
  };
  var sections = SECTIONS.map(function (sec) {
    var sub = sc.sections[sec.id];
    return {id: sec.id, title: sec.title, sub: sub.pts + ' / ' + sub.max + ' 分', qs: sec.qs.filter(function (q) { return !hide(q); }).map(function (q) {
      var isNoc = q.kind === 'noc', input = isNoc && !doc;
      var opts = input ? [] : optsFor(st, q), v = isNoc ? st.doc : f[q.id], idx = -1;
      for (var i = 0; i < opts.length; i++) if (opts[i][0] === v) idx = i;
      return {
        id: q.id, pid: isNoc ? 'docnoc' : q.id, label: q.label, input: input, value: f[q.id],
        labels: opts.map(function (o) { return o[1]; }), idx: idx < 0 ? 0 : idx,
        text: idx >= 0 && v !== '' ? opts[idx][1] : '请选择', empty: idx < 0 || v === '',
        hint: isNoc ? st.nocMsg : q.kind === 'exp' ? st.expHint : (q.hint || ''),
        disabled: st.locked && (q.id === 'teer' || q.id === 'cat' || q.id === 'trade'),
        fail: !!fail[q.id], badge: B[q.id] ? B[q.id].t : '', bc: B[q.id] ? B[q.id].c : ''
      };
    })};
  });

  var list = status === 'no' ? r.bad : status === 'pend' ? r.pend : [];
  var hits = r.drawHits;
  return {
    sections: sections,
    res: {
      tot: sc.tot, max: sc.max, pct: sc.max ? Math.round(sc.tot / sc.max * 100) : 0,
      status: status, statusText: C.STATUS_TEXT[status],
      vTitle: status === 'ok' ? '符合打分资格' : status === 'no' ? '抱歉，你目前不符合资格' : '资格待确认',
      vText: status === 'ok' ? '你满足 Workforce Priority 的各项申请条件，可以注册 EOI。'
        : status === 'no' ? '以下条件未满足，分数仅供参考：' : '还有 ' + r.pend.length + ' 项未回答：',
      vList: list.map(function (x) { return x[1]; }),
      groups: sc.groups.map(function (g) { return {id: g.id, name: g.name.split(' ')[0], pts: g.pts, max: g.max, pct: g.max ? Math.round(g.pts / g.max * 100) : 0}; }),
      rows: sc.rows.map(function (x) { return {id: x.id, name: x.name, pts: x.pts, max: x.max, pick: x.pick}; }),
      draw: {
        date: D.DRAW_DATE, ok: hits > 0,
        sum: hits ? '你满足其中 ' + hits + ' 场的邀请条件' : r.draws.some(function (x) { return x.res === null; }) ? '还不能确定，见下方待确认项' : '你不满足本轮任何一场的邀请条件',
        items: r.draws.map(function (x) {
          return {
            id: x.draw.id, name: x.draw.name, cut: x.tier ? '分数线 ' + x.tier.cut : '无 TEER 4–5',
            c: x.res === true ? 'y' : x.res === false ? 'n' : 'p', mark: x.res === true ? '✓ 满足' : x.res === false ? '✕ 不满足' : '? 待确认',
            conds: x.res === true ? [] : x.C.filter(function (c) { return c[0] !== true; }).map(function (c, i) { return {k: i, t: c[1], c: c[0] === false ? 'n' : 'p'}; })
          };
        })
      }
    },
    summary: C.summaryText(r)
  };
}

module.exports = {SECTIONS: SECTIONS, PRESETS: C.PRESETS, create: create, change: change, valueAt: valueAt, view: view};
