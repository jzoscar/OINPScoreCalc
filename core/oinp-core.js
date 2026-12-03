/*
 * OINPScoreCalc 核心逻辑（与平台无关）
 * ------------------------------------------------------------
 * 规则数据、打分、资格判断、抽取比对都在这里，不碰 DOM / wx API。
 * 网页（<script> 全局 OINP）和微信小程序（require）共用同一份。
 *
 * 写法约束（兼容小程序老基础库）：不用 ?. ?? 对象展开 flatMap。
 *
 * 用法：
 *   const r = OINP.evaluate(raw, OINPDraws.DRAWS);
 *   raw = 表单原始值（全部字符串，未作答为 ''），键名见 FIELDS。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OINP = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  /* ---------- 数据 ---------- */
  // [值, 名称, 分数, 学历等级(0 高中以下 / 1 高中 / 2 专上 / 3 学士 / 4 硕士 / 5 博士)]
  var EDU = [
    ['phd', '博士，或医学/牙医/兽医/验光学位', 10, 5],
    ['master', '硕士', 8, 4],
    ['bach', '学士，或学士以上的大学证书/文凭', 6, 3],
    ['dip', '大专/学院文凭、OCGC、学士以下大学证书、学徒或技工证书', 5, 2],
    ['hs', '高中', 0, 1],
    ['lt', '高中以下', 0, 0]
  ];
  // [值, 名称, 分数, 包含的普查区, 配色]
  var REG = [
    ['north', '北安省 Northern Ontario', 15, 'Muskoka、Haliburton、Nipissing、Parry Sound、Manitoulin、Sudbury、Greater Sudbury、Timiskaming、Cochrane、Algoma、Thunder Bay、Rainy River、Kenora', '#0d7a5f'],
    ['east', '东安省 Eastern Ontario', 10, 'Frontenac、Hastings、Kawartha Lakes、Lanark、Leeds and Grenville、Lennox and Addington、Northumberland、Ottawa、Peterborough、Prescott and Russell、Prince Edward、Renfrew、Stormont, Dundas and Glengarry', '#1f4fbf'],
    ['central', '中安省（GTA 以外）Central Ontario', 10, 'Dufferin、Grey、Simcoe、Waterloo、Wellington', '#6b3fb8'],
    ['sw', '西南安省 Southwestern Ontario', 10, 'Brant、Bruce、Chatham-Kent、Elgin、Essex、Haldimand-Norfolk、Hamilton、Huron、Lambton、Middlesex、Niagara、Oxford、Perth', '#b5651d'],
    ['gta', 'GTA（多伦多市以外）', 5, 'Durham、Halton、Peel、York 四个区域市', '#8a8f9c'],
    ['to', '多伦多市 Toronto', 0, 'City of Toronto', '#e0115f']
  ];
  var GROUPS = [['emp', '就业 / 劳动力市场'], ['edu', '教育'], ['lang', '语言'], ['reg', '地区']];

  /* 打分因素：opts = [键, 说明, 分数]，pick(s) 返回命中的键 */
  var F = [
    {id: 'teer', g: 'emp', name: 'NOC TEER 等级', max: 9, note: '由 job offer NOC 第 2 位决定。',
      opts: [['01', 'TEER 0 或 1', 9], ['23', 'TEER 2 或 3', 6], ['4', 'TEER 4', 0], ['5', 'TEER 5', 0]],
      pick: function (s) { return s.teer === '' ? null : s.teer <= 1 ? '01' : s.teer <= 3 ? '23' : String(s.teer); }},
    {id: 'cat', g: 'emp', name: 'NOC 大类', max: 10, note: '由 NOC 第 1 位决定。',
      opts: [['3', '大类 3 · 卫生', 10], ['7', '大类 7 · 技工、运输、设备操作', 8], ['2', '大类 2 · 自然与应用科学', 6], ['04', '大类 0、1、4、8、9', 4], ['56', '大类 5、6 · 艺术文化、销售服务', 2]],
      pick: function (s) { return s.cat === '' ? null : s.cat === 3 ? '3' : s.cat === 7 ? '7' : s.cat === 2 ? '2' : (s.cat === 5 || s.cat === 6) ? '56' : '04'; }},
    {id: 'wage', g: 'emp', name: '时薪', max: 15, note: 'Job offer 中的时薪。自雇医生不适用。',
      opts: [['40', '$40 及以上', 15], ['35', '$35 – 39.99', 12], ['30', '$30 – 34.99', 10], ['25', '$25 – 29.99', 8], ['20', '$20 – 24.99', 5], ['0', '低于 $20', 0]],
      pick: function (s) { var w = s.wage; return w >= 40 ? '40' : w >= 35 ? '35' : w >= 30 ? '30' : w >= 25 ? '25' : w >= 20 ? '20' : '0'; }},
    {id: 'onexp', g: 'emp', name: '安省工作经验', max: 18, note: '职位内不足 6 个月时，改按安省总经验计分。',
      opts: [['p24', '职位内 24 个月以上', 18], ['p13', '职位内 13–24 个月', 15], ['p6', '职位内 6–12 个月', 12], ['o24', '职位内不足 6 个月：安省 24 个月以上', 12], ['o13', '职位内不足 6 个月：安省 13–24 个月', 9], ['o6', '职位内不足 6 个月：安省 6–12 个月', 6], ['0', '以上都不满足', 0]],
      pick: function (s) { var p = s.mpos, o = s.mon; return p > 24 ? 'p24' : p >= 13 ? 'p13' : p >= 6 ? 'p6' : o > 24 ? 'o24' : o >= 13 ? 'o13' : o >= 6 ? 'o6' : '0'; }},
    {id: 'prac', g: 'emp', name: '安省执业经验（自雇医生）', max: 18, note: '仅自雇医生适用，代替安省工作经验。',
      opts: [['d24', '24 个月以上', 18], ['d13', '13–24 个月', 15], ['d6', '6–12 个月', 12], ['d0', '不足 6 个月', 0]],
      pick: function (s) { var m = s.mprac; return m > 24 ? 'd24' : m >= 13 ? 'd13' : m >= 6 ? 'd6' : 'd0'; }},
    {id: 'earn', g: 'emp', name: '加拿大收入记录', max: 10, note: '近 5 年单年最高收入，以 CRA 税单（NOA）为准。',
      opts: [['80', '$80,000 及以上', 10], ['70', '$70,000 – 79,999', 8], ['50', '$50,000 – 69,999', 6], ['30', '$30,000 – 49,999', 4], ['0', '低于 $30,000', 0]],
      pick: function (s) { var e = s.earn; return e >= 80000 ? '80' : e >= 70000 ? '70' : e >= 50000 ? '50' : e >= 30000 ? '30' : '0'; }},
    {id: 'stat', g: 'emp', name: '在加合法身份', max: 10, note: '工签或学签须赋予合法身份。',
      opts: [['wp', '有效工签', 10], ['sp', '有效学签', 5], ['no', '无有效工签或学签', 0]],
      pick: function (s) { return s.status === 'wp' ? 'wp' : s.status === 'sp' ? 'sp' : 'no'; }},
    {id: 'edu', g: 'edu', name: '最高学历', max: 10, note: '须为加拿大学历或有 ECA。',
      opts: EDU.filter(function (e) { return e[0] !== 'hs'; }).map(function (e) { return e[0] === 'lt' ? ['lt', '低于大专或技工证书', 0] : [e[0], e[1], e[2]]; }),
      pick: function (s) { return (s.where === 'noeca' || s.edu === 'hs') ? 'lt' : s.edu; }},
    {id: 'cred', g: 'edu', name: '加拿大学历数量', max: 10, note: '合格加拿大院校、至少 1 年全日制的专上学历。',
      opts: [['2', '多于 1 个', 10], ['1', '1 个', 5], ['0', '没有', 0]],
      pick: function (s) { return s.cred; }},
    {id: 'lang', g: 'lang', name: '官方语言能力', max: 15, note: '按四项中最低 CLB；英法都考取较高者。',
      opts: [['9', 'CLB 9 及以上', 15], ['8', 'CLB 8', 12], ['7', 'CLB 7', 8], ['6', 'CLB 6', 4], ['5', 'CLB 5 或以下 / 无成绩', 0]],
      pick: function (s) { var b = Math.max(s.en, s.fr); return b >= 9 ? '9' : b >= 6 ? String(b) : '5'; }},
    {id: 'two', g: 'lang', name: '官方语言数量', max: 10, note: '英法两门都需四项 CLB 6 以上才算 2 门。',
      opts: [['2', '两种官方语言', 10], ['1', '一种官方语言', 5], ['0', '无语言成绩', 0]],
      pick: function (s) { return (s.en >= 6 && s.fr >= 6) ? '2' : (s.en || s.fr) ? '1' : '0'; }},
    {id: 'reg', g: 'reg', name: '工作地点所在地区', max: 15, note: '按 job offer 的工作地点；医生按 OHIP 执业地址。',
      opts: REG.map(function (r) { return [r[0], r[1], r[2]]; }),
      pick: function (s) { return s.reg; }}
  ];
  function factor(id) { for (var i = 0; i < F.length; i++) if (F[i].id === id) return F[i]; return null; }

  /* 每个打分因素需要哪些题已作答 */
  var NEED = {teer: ['teer'], cat: ['cat'], wage: ['wage'], onexp: ['mpos'], prac: ['mprac'], earn: ['earn'], stat: ['status'], edu: ['edu'], cred: ['cred'], reg: ['reg']};
  /* 表单分区 → 包含的打分因素（用于分区小计） */
  var SEC = {who: ['stat'], work: ['teer', 'cat', 'wage', 'onexp', 'prac', 'earn', 'reg'], edu: ['edu', 'cred'], lang: ['lang', 'two']};

  /* 表单字段（raw 的键） */
  var FIELDS = ['type', 'noc', 'teer', 'cat', 'trade', 'joft', 'joemp', 'lic', 'wage', 'exp', 'mpos', 'mon', 'ohip', 'cpso', 'mprac', 'earn', 'reg', 'edu', 'where', 'cred', 'rg', 'en', 'fr', 'status', 'intent'];
  /* 空白表单的默认值 */
  var DEF = {type: 'job', lic: 'na', trade: '0', where: 'ca', rg: '0', en: '0', fr: '0', reg: 'to', wage: '40'};

  var PRESETS = [
    {n: '安省应届硕士', v: {type: 'job', noc: '', joft: '1', joemp: '1', lic: 'na', rg: '1', exp: 'grad3', en: '9', fr: '0', edu: 'master', where: 'ca', status: 'wp', intent: '1', wage: '40', mpos: '3', mon: '6', earn: '30000', cred: '1', reg: 'gta'}},
    {n: '工作 2 年（本科+工签）', v: {type: 'job', noc: '10010', joft: '1', joemp: '1', lic: 'na', rg: '0', exp: 'two', en: '9', fr: '0', edu: 'bach', where: 'eca', status: 'wp', intent: '1', wage: '40', mpos: '25', mon: '25', earn: '80000', cred: '0', reg: 'to'}},
    {n: '技工（焊工）', v: {type: 'job', noc: '72106', joft: '1', joemp: '1', lic: 'na', rg: '0', exp: 'two', en: '5', fr: '0', edu: 'hs', where: 'eca', status: 'wp', intent: '1', wage: '30', mpos: '13', mon: '13', earn: '50000', cred: '0', reg: 'sw'}},
    {n: '海外工程师', v: {type: 'job', noc: '21300', joft: '1', joemp: '1', lic: 'na', rg: '0', exp: 'two', en: '9', fr: '6', edu: 'master', where: 'eca', status: 'out', intent: '1', wage: '40', mpos: '0', mon: '0', earn: '0', cred: '0', reg: 'east'}},
    {n: '护理助理 PSW', v: {type: 'job', noc: '33102', joft: '1', joemp: '1', lic: 'na', rg: '0', exp: 'six', en: '6', fr: '0', edu: 'dip', where: 'ca', status: 'wp', intent: '1', wage: '20', mpos: '6', mon: '13', earn: '30000', cred: '1', reg: 'north'}},
    {n: '卡车司机', v: {type: 'job', noc: '73300', joft: '1', joemp: '1', lic: 'yes', rg: '0', exp: 'six', en: '5', fr: '0', edu: 'hs', where: 'eca', status: 'wp', intent: '1', wage: '25', mpos: '6', mon: '6', earn: '50000', cred: '0', reg: 'central'}},
    {n: '自雇医生', v: {type: 'doc', noc: '31102', ohip: '1', cpso: '1', en: '9', fr: '0', edu: 'phd', where: 'eca', status: 'wp', mprac: '25', earn: '80000', cred: '0', reg: 'north'}}
  ];

  var PROV = [
    ['Alberta', '学院：Bow Valley College、Keyano College、Lakeland College、Lethbridge College、Medicine Hat College、NAIT、NorQuest College、Northern Lakes College、Olds College、Portage College、Red Deer College、SAIT。大学：Athabasca University、MacEwen University、Mount Royal University、University of Alberta、University of Calgary、University of Lethbridge。'],
    ['British Columbia', '学院：BCIT、Camosun College、College of New Caledonia、College of the Rockies、Douglas College、Justice Institute of BC、Langara College、Nicola Valley Institute of Technology、North Island College、Northern Lights College、Okanagan College、Selkirk College、Vancouver Community College。大学：Capilano University、Emily Carr、Kwantlen Polytechnic University、Royal Roads University、Simon Fraser University、Thompson Rivers University、UBC、UNBC、University of the Fraser Valley、University of Victoria、Vancouver Island University。'],
    ['Manitoba', '学院：Assiniboine Community College、Red River Polytechnic、Manitoba Institute of Trades and Technology。大学：Brandon University、University of Winnipeg、Université de Saint-Boniface、University College of the North、University of Manitoba。'],
    ['New Brunswick', '学院：CCNB、Maritime College of Forest Technology、New Brunswick College of Craft and Design、New Brunswick Community College。大学：Mount Allison University、St. Thomas University、Université de Moncton、University of New Brunswick。'],
    ['Newfoundland and Labrador', '学院：Centre for Nursing Studies、College of the North Atlantic、Western Regional School of Nursing。大学：Memorial University of Newfoundland。'],
    ['Northwest Territories', '学院：Aurora College。'],
    ['Nova Scotia', '学院：Nova Scotia Community College。大学：Acadia、Atlantic School of Theology、Cape Breton、Dalhousie、Mount Saint Vincent、NSCAD、Saint Mary’s、St. Francis Xavier、Université Sainte-Anne、University of King’s College。'],
    ['Prince Edward Island', '学院：Collège de l’île、Holland College。大学：University of Prince Edward Island。'],
    ['Quebec', '学院：魁省各 CEGEP（如 Cégep André-Laurendeau、Cégep de Sainte-Foy、Cégep du Vieux Montréal、Cégep Limoilou、Cégep Marie-Victorin、Cégep Montmorency、Collège Dawson、Collège Vanier、Collège régional Champlain、Collège Héritage 等，完整名单见官网）。大学：Bishop’s、Concordia、ÉTS、ENAP、Polytechnique Montréal、HEC Montréal、INRS、McGill、TÉLUQ、Université de Montréal、Université de Sherbrooke、Université du Québec、Université Laval。'],
    ['Saskatchewan', '学院：Great Plains College、North West Regional College、Saskatchewan Polytechnic、Southeast College。大学：Campion College、First Nations University of Canada、Luther College、St. Thomas More College、University of Regina、University of Saskatchewan。'],
    ['Yukon', 'Yukon University。']
  ];

  /* ---------- NOC ---------- */
  var DOCNOC = [['31102', '全科医生 / 家庭医生'], ['31100', '临床与实验室医学专科医生'], ['31101', '外科专科医生']];
  function isDocNoc(c) { for (var i = 0; i < DOCNOC.length; i++) if (DOCNOC[i][0] === c) return true; return false; }

  function nocInfo(c) {
    if (!/^\d{5}$/.test(c)) return null;
    var t = +c[1]; if (t > 5) return null;
    var mg = c.slice(0, 2), sm = c.slice(0, 3), mi = c.slice(0, 4);
    var trade = (mg === '72' && sm !== '726') || mg === '73' || mg === '82' || mg === '83' || (mg === '93' && sm !== '932') || mi === '6320' || c === '62200';
    return {teer: t, cat: +c[0], trade: trade, truck: c === '73300' || c === '73301'};
  }
  function nocMessage(c, type) {
    if (type === 'doc') return '自雇医生已自动填好 NOC：TEER 1 · 大类 3（卫生），三种医生分数相同';
    var i = nocInfo(c);
    if (i) return '已识别：TEER ' + i.teer + ' · 大类 ' + i.cat + ' · ' + (i.trade ? '技工职业' : '非技工职业') + (i.truck ? ' · 卡车/巴士司机须满足职位内 6 个月经验' : '');
    return c ? '请输入有效的 5 位 NOC（第 2 位为 0–5），或在下面手动选择 TEER 和大类' : '填了会自动带出 TEER、大类和是否技工职业';
  }

  /* ---------- 工作经验路径 ---------- */
  function expOptions(teer) {
    var low = teer !== '' && +teer >= 4;
    return {
      low: low,
      hint: low ? 'TEER 4、5 职位只有这一条路径。' : '职位需要强制执照且你已持有，可免工作经验（卡车/巴士司机除外）。',
      opts: low
        ? [['', '请选择'], ['nine', '递交前 2 年内，职位内累计全职 ≥9 个月'], ['none', '不满足']]
        : [['', '请选择'], ['two', '递交前 5 年内，同 NOC 累计全职 ≥2 年'], ['six', '递交前 12 个月内，职位内连续全职 ≥6 个月'], ['grad3', '安省应届生：职位内连续全职 ≥3 个月'], ['none', '以上都不满足']]
    };
  }
  /* 选了经验路径后“在 job offer 职位已全职工作”应至少到哪一档；已选更高的不改 */
  var EXP_MPOS = {two: 25, six: 6, nine: 6, grad3: 3};
  function mposForExp(exp, mpos) {
    var need = EXP_MPOS[exp];
    if (need === undefined) return mpos;
    return (mpos === '' || +mpos < need) ? String(need) : mpos;
  }

  /* ---------- 原始值 → 计算用状态 ---------- */
  function normalize(raw) {
    var r = {};
    FIELDS.forEach(function (k) { r[k] = raw[k] == null ? '' : String(raw[k]).trim(); });
    var i = nocInfo(r.noc), n = function (x) { return +x || 0; };
    return {raw: r, type: r.type || 'job',
      teer: r.teer === '' ? '' : +r.teer, cat: r.cat === '' ? '' : +r.cat, trade: r.trade === '1', truck: !!(i && i.truck),
      joft: r.joft, joemp: r.joemp, lic: r.lic, rg: r.rg === '1', exp: r.exp, ohip: r.ohip, cpso: r.cpso,
      en: n(r.en), fr: n(r.fr), edu: r.edu, where: r.where, status: r.status, intent: r.intent,
      wage: n(r.wage), mpos: n(r.mpos), mon: n(r.mon), mprac: n(r.mprac), earn: n(r.earn),
      cred: r.cred || null, reg: r.reg || null};
  }

  /* ---------- 资格：[结果 true/false/null(待定), 说明, 对应字段] ---------- */
  function yn(v) { return v === '' ? null : v === '1'; }
  function eduRank(v) { for (var i = 0; i < EDU.length; i++) if (EDU[i][0] === v) return EDU[i][3]; return 0; }
  function elig(s) {
    var L = []; var add = function (ok, t, f) { L.push([ok, t, f]); };
    if (s.type === 'doc') {
      add(yn(s.ohip), '持有 OHIP 计费号码', 'ohip');
      add(s.cpso === '' ? null : s.cpso === '1', s.cpso === 'pg' ? '只持毕业后教育执照，不能以自雇医生申请（可凭雇主 job offer 申请）' : '持有 CPSO 独立执业 / 学术执业 / 临时注册证书', 'cpso');
      return L;
    }
    add(yn(s.joft), 'Job offer 为安省全职、永久职位', 'joft');
    add(yn(s.joemp), '雇主符合 OINP 要求', 'joemp');
    if (s.teer === '') { add(null, '填写 NOC 或选择 TEER 后，才能判断经验、语言和学历要求', 'teer'); }
    else {
      var hi = s.teer <= 3, lic = s.lic === 'yes', ok, t;
      if (s.exp === '') { ok = lic && hi && !s.truck ? true : null; t = ok ? '工作经验：持有强制执照，豁免' : '请选择满足哪条工作经验要求'; }
      else if (!hi) { ok = s.exp === 'nine'; t = '工作经验：TEER 4/5 须职位内 2 年内累计全职 ≥9 个月'; }
      else if (s.truck) { ok = s.exp === 'six'; t = '工作经验：卡车/巴士司机必须职位内连续全职 ≥6 个月'; }
      else if (s.exp === 'grad3' && !s.rg) { ok = lic; t = lic ? '工作经验：持有强制执照，豁免' : '工作经验：3 个月路径仅限近 3 年安省毕业生'; }
      else if (s.exp === 'none') { ok = lic; t = lic ? '工作经验：持有强制执照，豁免' : '工作经验：未满足任何一条路径'; }
      else { ok = true; t = '工作经验：满足'; }
      add(ok, t, 'exp');
      if (s.lic === 'no') add(false, '职位需要强制执照，但你尚未持有', 'lic');
      var best = Math.max(s.en, s.fr), need = hi ? (s.trade ? 5 : 6) : 4, lok = best >= need || (hi && s.rg);
      add(lok, '语言：四项最低 CLB ' + need + (hi && s.trade ? '（技工职业）' : '') + (!hi ? '（TEER 4/5）' : '') +
        (hi && s.rg && best < need ? '，安省应届生免考' : '') + (lok ? '' : '，你目前是 ' + (best ? 'CLB ' + best : '无成绩')), 'en');
      if (s.edu === '') { add(null, '请选择最高学历', 'edu'); }
      else {
        var rank = eduRank(s.edu), valid = s.where !== 'noeca';
        var hs = rank >= 1 && valid, ps = rank >= 2 && valid, lx = lic && hi && !s.truck;
        var dok = hi && !s.trade ? (ps || lx) : (hs || lx);
        var t2 = hi && !s.trade ? '学历：须至少 1 年全日制专上学历' : '学历：须高中或同等学历';
        if (!dok && !valid && rank >= 1) t2 += '（海外学历须有 ECA）';
        add(dok, t2, !dok && !valid ? 'where' : 'edu');
      }
    }
    add(s.status === '' ? null : s.status !== 'none', s.status === 'none' ? '在加拿大境内必须有合法身份' : '在加拿大的身份', 'status');
    add(yn(s.intent), '有意在安省生活和工作', 'intent');
    return L;
  }
  function eligStatus(L) {
    if (L.some(function (x) { return x[0] === false; })) return 'no';
    if (L.some(function (x) { return x[0] === null; })) return 'pend';
    return 'ok';
  }

  /* ---------- 打分 ---------- */
  function score(s) {
    var doc = s.type === 'doc', tot = 0, max = 0, gs = {}, rows = [], fp = {};
    F.forEach(function (f) {
      var na = (doc && (f.id === 'wage' || f.id === 'onexp')) || (!doc && f.id === 'prac');
      if (na) return;
      var blank = (NEED[f.id] || []).some(function (id) { return s.raw[id] === ''; });
      var k = blank ? null : f.pick(s), o = null;
      for (var i = 0; i < f.opts.length; i++) if (f.opts[i][0] === k) o = f.opts[i];
      var p = o ? o[2] : 0;
      fp[f.id] = p; tot += p; max += f.max;
      gs[f.g] = gs[f.g] || [0, 0]; gs[f.g][0] += p; gs[f.g][1] += f.max;
      rows.push({id: f.id, name: f.name, pts: p, max: f.max, pick: o ? o[1] : '未选择'});
    });
    var groups = GROUPS.map(function (g) { var x = gs[g[0]] || [0, 0]; return {id: g[0], name: g[1], pts: x[0], max: x[1]}; });
    var sections = {};
    Object.keys(SEC).forEach(function (k) {
      var ids = SEC[k].filter(function (i) { return i in fp; });
      sections[k] = {pts: ids.reduce(function (a, i) { return a + fp[i]; }, 0), max: ids.reduce(function (a, i) { return a + factor(i).max; }, 0)};
    });
    /* 语言分摊到两门：成绩较高那门 = 能力分 + 一门语言 5 分；另一门只有英法都 ≥CLB 6 才 +5 */
    var main = s.fr > s.en ? 'fr' : 'en', any = s.en || s.fr, both = s.en >= 6 && s.fr >= 6;
    var lang = {};
    lang[main] = {pts: fp.lang + (any ? 5 : 0), max: 20};
    lang[main === 'en' ? 'fr' : 'en'] = {pts: both ? 5 : 0, max: 5};
    return {tot: tot, max: max, fp: fp, rows: rows, groups: groups, sections: sections, lang: lang};
  }

  /* ---------- 抽取比对 ---------- */
  function drawCheck(d, s, tot, st) {
    var C = []; var add = function (ok, t) { C.push([ok, t]); };
    var noc = s.raw.noc;
    if (!/^\d{5}$/.test(noc) || s.teer === '') return {res: null, C: [[null, '请先填写 NOC']], tier: d.hi};
    var tier = s.teer <= 3 ? d.hi : d.lo;
    if (!tier) return {res: false, C: [[false, '本场只邀请 TEER 0–3 职业']], tier: null};
    var inList = tier.list.indexOf(noc) >= 0;
    add(inList, 'NOC ' + noc + ' ' + (inList ? '在' : '不在') + '本场清单内');
    add(tot >= tier.cut, '分数 ' + tot + '，分数线 ' + tier.cut);
    add(s.status === '' ? null : (s.status === 'wp' || s.status === 'sp'), '在加拿大境内持有效工签或学签');
    if (s.type === 'doc') add(null, '须在 job offer 雇主处满 12 个月；自雇医生是否适用以官方为准');
    else add(s.raw.mpos === '' ? null : s.mpos >= 13 ? true : s.mpos >= 6 ? null : false,
      s.mpos >= 6 && s.mpos < 13 ? '在雇主处 6–12 个月：须刚好满 12 个月' : '在 job offer 雇主处满 12 个月');
    if (d.french) add(s.fr >= 6, '法语四项 CLB 6 以上');
    add(st === 'ok' ? true : st === 'no' ? false : null, '满足申请资格');
    var res = C.some(function (c) { return c[0] === false; }) ? false : C.some(function (c) { return c[0] === null; }) ? null : true;
    return {res: res, C: C, tier: tier};
  }
  function drawsIncluding(draws, noc) {
    var out = [];
    draws.forEach(function (d) { ['hi', 'lo'].forEach(function (k) { if (d[k] && d[k].list.indexOf(noc) >= 0) out.push({draw: d, tier: k, cut: d[k].cut}); }); });
    return out;
  }

  /* ---------- 一次算完 ---------- */
  function evaluate(raw, draws) {
    var s = normalize(raw), sc = score(s), L = elig(s), st = eligStatus(L);
    var R = (draws || []).map(function (d) { var c = drawCheck(d, s, sc.tot, st); c.draw = d; return c; });
    return {
      s: s, score: sc, elig: L, status: st,
      bad: L.filter(function (x) { return x[0] === false; }),
      pend: L.filter(function (x) { return x[0] === null; }),
      draws: R, drawHits: R.filter(function (r) { return r.res === true; }).length
    };
  }
  var STATUS_TEXT = {ok: '符合资格', no: '不符合资格', pend: '资格待确认'};
  function summaryText(r) {
    return 'OINP Workforce Priority EOI 预估：' + r.score.tot + ' / ' + r.score.max + ' 分（' + (r.status === 'no' ? '不符合资格，仅供参考' : STATUS_TEXT[r.status]) + '）\n' +
      r.score.rows.map(function (x) { return '- ' + x.name + '：' + x.pts + '（' + x.pick + '）'; }).join('\n') +
      (r.bad.length ? '\n未满足：\n' + r.bad.map(function (x) { return '- ' + x[1]; }).join('\n') : '') +
      '\n来自 OINPScoreCalc，非官方，仅供参考。';
  }

  return {
    EDU: EDU, REG: REG, GROUPS: GROUPS, F: F, PRESETS: PRESETS, PROV: PROV, FIELDS: FIELDS, DEF: DEF, DOCNOC: DOCNOC, STATUS_TEXT: STATUS_TEXT,
    factor: factor, isDocNoc: isDocNoc, nocInfo: nocInfo, nocMessage: nocMessage, expOptions: expOptions, mposForExp: mposForExp,
    normalize: normalize, elig: elig, eligStatus: eligStatus, score: score, drawCheck: drawCheck, drawsIncluding: drawsIncluding,
    evaluate: evaluate, summaryText: summaryText
  };
});
