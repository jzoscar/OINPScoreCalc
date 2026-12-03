/*
 * 核心逻辑测试：node tests/core.test.js
 * 不依赖任何第三方包。改规则或模板后跑一遍，网页和小程序的结果都由这里保证。
 */
const assert = require('assert');
const C = require('../core/oinp-core.js');
const {DRAWS} = require('../core/draws.js');

let pass = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { console.error('  ✕ ' + name + '\n    ' + e.message); process.exitCode = 1; } };
const run = v => C.evaluate(Object.assign({}, C.DEF, v), DRAWS);
const preset = n => C.PRESETS.find(p => p.n === n).v;

console.log('模板分数');
const EXPECT = {'安省应届硕士': [73, 132, 'pend'], '工作 2 年（本科+工签）': [92, 132, 'ok'], '技工（焊工）': [70, 132, 'ok'],
  '海外工程师': [73, 132, 'ok'], '护理助理 PSW': [81, 132, 'ok'], '卡车司机': [65, 132, 'ok'], '自雇医生': [102, 117, 'ok']};
C.PRESETS.forEach(p => t(p.n, () => {
  const r = run(Object.assign({}, p.v, {teer: '', cat: '', trade: ''},
    (() => { const i = C.nocInfo(p.v.noc); return i ? {teer: String(i.teer), cat: String(i.cat), trade: i.trade ? '1' : '0'} : {}; })()));
  assert.deepStrictEqual([r.score.tot, r.score.max, r.status], EXPECT[p.n]);
}));

console.log('NOC 识别');
t('10010 → TEER 0 大类 1 非技工', () => assert.deepStrictEqual(C.nocInfo('10010'), {teer: 0, cat: 1, trade: false, truck: false}));
t('72106 焊工是技工', () => assert.strictEqual(C.nocInfo('72106').trade, true));
t('72600 飞行员（726）不是技工', () => assert.strictEqual(C.nocInfo('72600').trade, false));
t('73300 卡车司机标记', () => assert.strictEqual(C.nocInfo('73300').truck, true));
t('无效 NOC', () => { assert.strictEqual(C.nocInfo('12'), null); assert.strictEqual(C.nocInfo('16010'), null); });

console.log('语言');
const lang = (en, fr) => { const r = run({noc: '21232', teer: '1', cat: '2', en: en, fr: fr}); return [r.score.fp.lang + r.score.fp.two, r.score.lang.en.pts, r.score.lang.fr.pts]; };
t('英语 CLB 7、无法语 = 13，都记在英语', () => assert.deepStrictEqual(lang('7', '0'), [13, 13, 0]));
t('CLB 9 + 法语 6 = 25', () => assert.deepStrictEqual(lang('9', '6'), [25, 20, 5]));
t('CLB 8 + 法语 5 = 17（第二门不加分）', () => assert.deepStrictEqual(lang('8', '5'), [17, 17, 0]));
t('都没有成绩 = 0', () => assert.deepStrictEqual(lang('0', '0'), [0, 0, 0]));

console.log('资格');
t('无合法身份 → 不符合', () => assert.strictEqual(run(Object.assign({}, preset('工作 2 年（本科+工签）'), {teer: '0', cat: '1', status: 'none'})).status, 'no'));
t('3 个月路径非安省应届生 → 不符合', () => assert.strictEqual(run({noc: '21232', teer: '1', cat: '2', joft: '1', joemp: '1', exp: 'grad3', rg: '0', en: '9', edu: 'bach', status: 'wp', intent: '1'}).status, 'no'));
t('技工 CLB 5 + 高中 → 符合', () => assert.strictEqual(run({noc: '72106', teer: '2', cat: '7', trade: '1', joft: '1', joemp: '1', exp: 'two', en: '5', edu: 'hs', where: 'eca', status: 'wp', intent: '1'}).status, 'ok'));
t('非技工 CLB 5 → 不符合', () => assert.strictEqual(run({noc: '21232', teer: '1', cat: '2', joft: '1', joemp: '1', exp: 'two', en: '5', edu: 'bach', status: 'wp', intent: '1'}).status, 'no'));
t('海外学历无 ECA → 学历不计分', () => assert.strictEqual(run({noc: '21232', teer: '1', cat: '2', edu: 'master', where: 'noeca'}).score.fp.edu, 0));
t('自雇医生无时薪项、满分 117', () => { const r = run(preset('自雇医生')); assert.strictEqual(r.score.max, 117); assert.ok(!('wage' in r.score.fp)); });

console.log('工作经验联动');
t('满 2 年 → 24 个月以上', () => assert.strictEqual(C.mposForExp('two', ''), '25'));
t('满 6 个月 → 6–12 个月', () => assert.strictEqual(C.mposForExp('six', '3'), '6'));
t('已选更高的不降档', () => assert.strictEqual(C.mposForExp('six', '25'), '25'));
t('不满足 → 不改', () => assert.strictEqual(C.mposForExp('none', '13'), '13'));

console.log('12 月 1 日抽取');
const hc = DRAWS.find(d => d.id === 'hc');
t('PSW 81 分未达医疗场 89', () => { const r = run(Object.assign({}, preset('护理助理 PSW'), {teer: '3', cat: '3', mpos: '13'})); assert.strictEqual(r.draws.find(x => x.draw.id === 'hc').res, false); });
t('PSW 若 89 分且满 12 个月 → 满足医疗场', () => {
  const s = C.normalize(Object.assign({}, C.DEF, preset('护理助理 PSW'), {teer: '3', cat: '3', mpos: '13'}));
  assert.strictEqual(C.drawCheck(hc, s, 89, 'ok').res, true);
});
t('综合场没有 TEER 4–5', () => { const s = C.normalize({noc: '44101', teer: '4', cat: '4'}); assert.strictEqual(C.drawCheck(DRAWS.find(d => d.id === 'gen'), s, 120, 'ok').res, false); });
t('法语场要求法语 CLB 6', () => { const s = C.normalize(Object.assign({}, C.DEF, {noc: '21232', teer: '1', cat: '2', status: 'wp', mpos: '25', fr: '5'})); assert.strictEqual(C.drawCheck(DRAWS.find(d => d.id === 'fr'), s, 99, 'ok').res, false); });
t('33102 出现在 3 场', () => assert.strictEqual(C.drawsIncluding(DRAWS, '33102').length, 3));

console.log(`\n${pass} 项通过${process.exitCode ? '，有失败' : ''}`);
