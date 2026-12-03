/*
 * 小程序测试：node tests/miniprogram.test.js
 * 模拟 Page / wx 跑页面逻辑，并检查 WXML 标签配对、事件函数和 core 副本是否与 core/ 一致。
 * 不能代替微信开发者工具的真机预览。
 */
const assert = require('assert'), fs = require('fs'), path = require('path');
const MP = path.join(__dirname, '..', 'miniprogram');
let pass = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { console.error('  ✕ ' + name + '\n    ' + e.message); process.exitCode = 1; } };

/* ---------- 模拟运行时 ---------- */
let cfg = null; global.Page = c => { cfg = c; }; global.App = () => {};
global.wx = {pageScrollTo: () => {}};
function setPath(obj, p, v) {
  const parts = p.replace(/\[(\d+)\]/g, '.$1').split('.'); let o = obj;
  for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
  o[parts[parts.length - 1]] = v;
}
const clone = x => JSON.parse(JSON.stringify(x));
function load(page) { const f = require.resolve(path.join(MP, page + '.js')); delete require.cache[f]; cfg = null; require(f); return cfg; }
function mount(page) {
  load(page);
  const p = Object.assign({}, cfg); p.data = clone(cfg.data);
  p.setData = function (o) { Object.keys(o).forEach(k => setPath(this.data, k, clone(o[k]))); };
  if (p.onLoad) p.onLoad({});
  return p;
}
const ev = (dataset, value) => ({currentTarget: {dataset: dataset}, detail: {value: value}});
const q = (p, id) => { for (const s of p.data.sections) for (const x of s.qs) if (x.id === id || x.pid === id) return x; return null; };
const pick = (p, id, value) => p.onPick(ev({id: q(p, id).pid}, labelsIndex(p, id, value)));
// 通过 form.valueAt 反查下标，避免依赖文字
const F = require(path.join(MP, 'pages/calc/form.js'));
function labelsIndex(p, id, value) { for (let i = 0; i < 50; i++) if (F.valueAt(p.st, id, i) === value) return i; throw new Error(id + ' 没有选项 ' + value); }

console.log('配置');
const app = JSON.parse(fs.readFileSync(path.join(MP, 'app.json'), 'utf8'));
t('app.json 每个页面都有 4 个文件', () => app.pages.forEach(pg => ['.js', '.json', '.wxml', '.wxss'].forEach(ext => assert.ok(fs.existsSync(path.join(MP, pg + ext)), pg + ext))));
t('tabBar 页面都在 pages 里', () => app.tabBar.list.forEach(x => assert.ok(app.pages.includes(x.pagePath))));
t('project.config.json / sitemap.json 是合法 JSON', () => { JSON.parse(fs.readFileSync(path.join(MP, 'project.config.json'))); JSON.parse(fs.readFileSync(path.join(MP, 'sitemap.json'))); });
t('miniprogram/core 与 core/ 一致（改了 core 请运行 sh scripts/sync-miniprogram.sh）', () => ['oinp-core.js', 'draws.js'].forEach(f =>
  assert.strictEqual(fs.readFileSync(path.join(MP, 'core', f), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'core', f), 'utf8'), f)));
t('不调用需要隐私授权的接口', () => {
  const walk = d => fs.readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  walk(MP).filter(f => f.endsWith('.js')).forEach(f => assert.ok(!/wx\.(setClipboardData|getClipboardData|getLocation|chooseImage|getUserProfile|setStorage|request)\b/.test(fs.readFileSync(f, 'utf8')), f));
});

console.log('WXML');
const VOID = new Set(['input', 'import', 'include']);
function checkWxml(file) {
  const src = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const open = (src.match(/\{\{/g) || []).length, close = (src.match(/\}\}/g) || []).length;
  assert.strictEqual(open, close, '{{ }} 不配对');
  const stack = [], re = /<(\/?)([a-z-]+)([^>]*?)(\/?)>/g; let m;
  while ((m = re.exec(src))) {
    const [, end, tag, , self] = m;
    if (self || VOID.has(tag)) continue;
    if (end) { const top = stack.pop(); assert.strictEqual(top, tag, '标签不配对：期望 </' + top + '>，遇到 </' + tag + '>'); }
    else stack.push(tag);
  }
  assert.deepStrictEqual(stack, [], '未闭合：' + stack.join(','));
  return src;
}
const handlers = src => Array.from(src.matchAll(/(?:bind|catch)[a-z]+="([A-Za-z_]+)"/g)).map(x => x[1]);
app.pages.forEach(pg => t(pg + '.wxml 结构和事件函数', () => {
  const src = checkWxml(path.join(MP, pg + '.wxml'));
  load(pg);
  const tpl = /<import src="\/templates\/blocks.wxml"/.test(src) ? fs.readFileSync(path.join(MP, 'templates/blocks.wxml'), 'utf8') : '';
  handlers(src + tpl).forEach(h => assert.strictEqual(typeof cfg[h], 'function', '缺少函数 ' + h));
}));
t('templates/blocks.wxml 结构', () => checkWxml(path.join(MP, 'templates/blocks.wxml')));

console.log('打分页');
const EXPECT = [73, 92, 70, 73, 81, 65, 102];
t('载入后默认第 1 个模板 73 / 132', () => { const p = mount('pages/calc/calc'); assert.deepStrictEqual([p.data.res.tot, p.data.res.max, p.data.chip], [73, 132, 0]); });
t('7 个模板分数与网页版一致', () => {
  const p = mount('pages/calc/calc');
  p.data.presets.forEach((x, i) => { p.onPreset(ev({i: i})); assert.strictEqual(p.data.res.tot, EXPECT[i], x.n); });
});
t('清空 → 15 分、资格待确认、不选中模板', () => { const p = mount('pages/calc/calc'); p.onReset(); assert.deepStrictEqual([p.data.res.tot, p.data.res.status, p.data.chip], [15, 'pend', -1]); });
t('输入 NOC 72106 → 自动 TEER 2、大类 7、技工，且锁定', () => {
  const p = mount('pages/calc/calc'); p.onReset(); p.onNoc(ev({}, '72106'));
  assert.deepStrictEqual([q(p, 'teer').text, q(p, 'cat').text.slice(0, 1), q(p, 'trade').text.slice(0, 1), q(p, 'teer').disabled], ['TEER 2', '7', '是', true]);
  assert.ok(/技工职业/.test(q(p, 'noc').hint));
});
t('NOC 输入只保留数字、最多 5 位', () => { const p = mount('pages/calc/calc'); assert.strictEqual(p.onNoc(ev({}, '21a2329')), '21232'); });
t('切到自雇医生 → NOC 变下拉、自动 31102、隐藏 job offer 题', () => {
  const p = mount('pages/calc/calc'); pick(p, 'type', 'doc');
  const nq = q(p, 'noc'); assert.strictEqual(nq.input, false); assert.ok(/^31102/.test(nq.text));
  assert.strictEqual(q(p, 'wage'), null); assert.ok(q(p, 'ohip')); assert.strictEqual(p.data.res.max, 117);
  pick(p, 'docnoc', '31101'); assert.ok(/^31101/.test(q(p, 'noc').text));
  pick(p, 'type', 'job'); assert.strictEqual(q(p, 'noc').input, true); assert.strictEqual(q(p, 'noc').value, '');
});
t('工作经验选“满 2 年” → 职位内 24 个月以上', () => { const p = mount('pages/calc/calc'); pick(p, 'exp', 'two'); assert.strictEqual(q(p, 'mpos').text, '24 个月以上'); });
t('职位内不足 6 个月才显示“在安省总时长”', () => {
  const p = mount('pages/calc/calc'); pick(p, 'mpos', '3'); assert.ok(q(p, 'mon')); pick(p, 'mpos', '13'); assert.strictEqual(q(p, 'mon'), null);
});
t('无合法身份 → 抱歉不符合资格', () => {
  const p = mount('pages/calc/calc'); p.onPreset(ev({i: 1})); pick(p, 'status', 'none');
  assert.strictEqual(p.data.res.status, 'no'); assert.ok(/抱歉/.test(p.data.res.vTitle)); assert.ok(q(p, 'status').fail);
});
t('英语 CLB 7、无法语 → 英语 +13/20，法语 +0/5', () => {
  const p = mount('pages/calc/calc'); pick(p, 'en', '7'); pick(p, 'fr', '0');
  assert.deepStrictEqual([q(p, 'en').badge, q(p, 'fr').badge], ['+13/20', '+0/5']);
});
t('手动改题后模板取消选中', () => { const p = mount('pages/calc/calc'); pick(p, 'reg', 'north'); assert.strictEqual(p.data.chip, -1); });
t('结果卡有 3 场抽取比对和分享文案', () => { const p = mount('pages/calc/calc'); assert.strictEqual(p.data.res.draw.items.length, 3); assert.ok(/73 \/ 132/.test(p.onShareAppMessage().title)); });

console.log('其他页面');
t('抽取页：33102 出现在 3 场', () => { const p = mount('pages/draws/draws'); p.onNoc(ev({}, '33102')); assert.ok(p.data.found); assert.strictEqual(p.data.out.split('、').length, 3); });
t('抽取页：清单可展开', () => { const p = mount('pages/draws/draws'); p.toggle(ev({i: 0})); assert.strictEqual(p.data.lists[0].open, true); assert.strictEqual(p.data.lists.length, 5); });
t('规则页：4 个分段都有内容', () => { const p = mount('pages/rules/rules'); assert.ok(p.data.rules.length > 10 && p.data.factors.length > 20 && p.data.regions.length === 6 && p.data.provs.length === 11); p.onTab(ev({i: 2})); assert.strictEqual(p.data.tab, 2); });
t('关于页有免责声明', () => { const p = mount('pages/about/about'); assert.ok(p.data.blocks.some(b => /非官方/.test(b.x))); });

console.log(`\n${pass} 项通过${process.exitCode ? '，有失败' : ''}`);
