/*
 * 网页界面层：只负责读写 DOM、渲染和路由。
 * 规则、打分、资格、抽取比对都在 core/oinp-core.js（OINP）和 core/draws.js（OINPDraws），
 * 将来的微信小程序直接 require 这两个文件，不用改。
 */
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C = window.OINP, D = window.OINPDraws;
const opt = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;

/* ---------- 静态内容 ---------- */
$('edu').innerHTML = opt('', '请选择') + C.EDU.map(e => opt(e[0], e[1])).join('');
$('reg').insertAdjacentHTML('beforeend', C.REG.map(r => opt(r[0], r[1])).join(''));
$('docnoc').innerHTML = C.DOCNOC.map(d => opt(d[0], d[0] + ' · ' + d[1])).join('');
$('presets').insertAdjacentHTML('beforeend', C.PRESETS.map((p, i) => `<button type="button" class="chip" data-i="${i}">${esc(p.n)}</button>`).join(''));
$('factorTables').innerHTML = C.GROUPS.map(([g, gn]) => `<h2>${gn}</h2>` + C.F.filter(f => f.g === g).map(f =>
  `<h3>${f.name} <small>（最高 ${f.max} 分）</small></h3><p>${f.note}</p><div class="scroll"><table class="t"><thead><tr><th>条件</th><th>分数</th></tr></thead><tbody>${f.opts.map(o => `<tr><td>${o[1]}</td><td class="p">${o[2]}</td></tr>`).join('')}</tbody></table></div>`).join('')).join('')
  + '<p class="note">如同时考了英语和法语，按 CLB 较高的考试计分；不接受学术类或单项重考成绩。</p>';
$('regionCards').innerHTML = C.REG.map(r => `<div style="--c:${r[4]}"><h3>${r[1]}<b>${r[2]} 分</b></h3><p>${r[3]}</p></div>`).join('');
$('provs').innerHTML = C.PROV.map(p => `<details><summary>${p[0]}</summary><p>${p[1]}</p></details>`).join('');

/* ---------- 表单联动 ---------- */
/* from: 'init' 载入模板 / 'type' 切换身份 / 'docnoc' 选医生类别 */
function syncType(from) {
  const doc = $('type').value === 'doc', noc = $('noc'), cur = noc.value.trim();
  noc.hidden = doc; $('docnoc').hidden = !doc; $('row-trade').hidden = doc;
  if (doc) { if (from !== 'docnoc' && C.isDocNoc(cur)) $('docnoc').value = cur; noc.value = $('docnoc').value; }
  else if (from === 'type' && C.isDocNoc(cur)) { noc.value = ''; $('teer').value = ''; $('cat').value = ''; }
  syncNoc();
}
function syncNoc() {
  const c = $('noc').value.trim(), i = C.nocInfo(c);
  ['teer', 'cat', 'trade'].forEach(id => $(id).disabled = !!i);
  if (i) { $('teer').value = i.teer; $('cat').value = i.cat; $('trade').value = i.trade ? '1' : '0'; }
  $('nocMsg').textContent = C.nocMessage(c, $('type').value);
  syncExp();
}
function syncExp() {
  const el = $('exp'), cur = el.value, x = C.expOptions($('teer').value);
  el.innerHTML = x.opts.map(o => opt(o[0], o[1])).join('');
  el.value = x.opts.some(o => o[0] === cur) ? cur : '';
  $('expHint').textContent = x.hint;
}
const read = () => { const r = {}; C.FIELDS.forEach(k => r[k] = $(k).value); return r; };

/* ---------- 渲染 ---------- */
let last = null;
function badge(id, html, cls) { const b = $('pts-' + id); if (b) { b.innerHTML = html; b.className = 'pts ' + (cls || ''); } }
function update() {
  const r = C.evaluate(read(), D.DRAWS), s = r.s, sc = r.score, doc = s.type === 'doc', st = r.status;
  $('jobQ').hidden = doc; $('docQ').hidden = !doc; $('row-intent').hidden = doc; $('row-rg').hidden = doc;
  $('row-mon').hidden = doc || s.raw.mpos === '' || s.mpos >= 6;
  document.querySelectorAll('.pts').forEach(b => { b.textContent = ''; b.className = 'pts'; });
  document.querySelectorAll('.q.fail').forEach(q => q.classList.remove('fail'));

  /* 每题得分 */
  const pb = (id, f) => badge(id, `+${sc.fp[f] || 0}<small>/${C.factor(f).max}</small>`, sc.fp[f] ? '' : 'zero');
  pb('teer', 'teer'); pb('cat', 'cat'); pb('earn', 'earn'); pb('reg', 'reg'); pb('status', 'stat'); pb('edu', 'edu'); pb('cred', 'cred');
  if (!doc) { pb('wage', 'wage'); pb(s.mpos >= 6 || s.raw.mpos === '' ? 'mpos' : 'mon', 'onexp'); } else pb('mprac', 'prac');
  ['en', 'fr'].forEach(k => badge(k, `+${sc.lang[k].pts}<small>/${sc.lang[k].max}</small>`, sc.lang[k].pts ? '' : 'zero'));
  Object.keys(sc.sections).forEach(k => $('sub-' + k).textContent = `${sc.sections[k].pts} / ${sc.sections[k].max} 分`);

  /* 每题资格 */
  r.elig.forEach(([ok, t, f]) => {
    const b = $('pts-' + f);
    if (ok === false) { const q = $(f).closest('.q'); if (q) q.classList.add('fail'); }
    if (b && !b.innerHTML) badge(f, ok === true ? '✓ 符合' : ok === false ? '✕ 不符合' : '', ok === true ? 'ok' : ok === false ? 'no' : '');
    else if (b && ok === false) b.classList.add('no');
  });
  const v = $('verdict'); v.className = 'verdict ' + (st === 'ok' ? 'ok' : st === 'no' ? 'no' : '');
  v.innerHTML = st === 'ok' ? '<h3>符合打分资格</h3><p>你满足 Workforce Priority 的各项申请条件，可以注册 EOI。</p>'
    : st === 'no' ? `<h3>抱歉，你目前不符合资格</h3><p>以下条件未满足，分数仅供参考：</p><ul class="checks">${r.bad.map(x => `<li class="n">${esc(x[1])}</li>`).join('')}</ul>`
    : `<h3>资格待确认</h3><p>还有 ${r.pend.length} 项未回答：</p><ul class="checks">${r.pend.map(x => `<li class="p">${esc(x[1])}</li>`).join('')}</ul>`;

  /* 分数卡 */
  $('tot').textContent = sc.tot; $('max').textContent = sc.max;
  $('meterBar').style.width = (sc.max ? sc.tot / sc.max * 100 : 0) + '%';
  const pill = $('pill'); pill.className = 'pill ' + (st === 'ok' ? 'ok' : st === 'no' ? 'no' : ''); pill.textContent = C.STATUS_TEXT[st];
  $('bars').innerHTML = sc.groups.map(g => `<div class="bar"><span>${g.name.split(' ')[0]}</span><span class="tr"><i style="width:${g.max ? g.pts / g.max * 100 : 0}%"></i></span><b>${g.pts} / ${g.max}</b></div>`).join('');
  $('lines').innerHTML = sc.rows.map(x => `<tr><td class="${x.pts ? '' : 'z'}">${x.name}</td><td class="${x.pts ? '' : 'z'}">${x.pts} / ${x.max}</td></tr>`).join('');
  $('miniTot').textContent = sc.tot; $('miniMax').textContent = '/ ' + sc.max; $('miniSt').textContent = C.STATUS_TEXT[st];
  renderDraw(r);
  last = r;
}

function renderDraw(r) {
  const hit = r.drawHits;
  $('draw').innerHTML = `<h3>对比最近一次抽取 <small>${D.DRAW_DATE}</small></h3>
    <p class="dsum ${hit ? 'ok' : ''}">${hit ? `你满足其中 ${hit} 场的邀请条件` : r.draws.some(x => x.res === null) ? '还不能确定，见下方待确认项' : '你不满足本轮任何一场的邀请条件'}</p>
    <ul class="drows">${r.draws.map(x => {
      const show = x.res === true ? [] : x.C.filter(c => c[0] !== true);
      return `<li class="${x.res === true ? 'y' : x.res === false ? 'n' : 'p'}"><div><b>${x.draw.name}</b><span>${x.tier ? '分数线 ' + x.tier.cut : '无 TEER 4–5'}</span><em>${x.res === true ? '✓ 满足' : x.res === false ? '✕ 不满足' : '? 待确认'}</em></div>${show.length ? `<ul>${show.map(c => `<li class="${c[0] === false ? 'n' : 'p'}">${esc(c[1])}</li>`).join('')}</ul>` : ''}</li>`;
    }).join('')}</ul>
    <p class="priv">只按本轮公布的条件比对，下一轮的职业清单和分数线可能不同。详见 <a href="#draws">最新抽取</a>。</p>`;
}

function apply(v) {
  C.FIELDS.forEach(id => { $(id).disabled = false; $(id).value = ''; });
  Object.entries(Object.assign({}, C.DEF, v)).forEach(([k, x]) => { if (k !== 'exp' && $(k)) $(k).value = x; });
  syncType('init'); $('exp').value = v.exp || '';
  update();
}

/* ---------- 最新抽取子页面 ---------- */
$('drawTitle').textContent = D.DRAW_DATE + ' 抽取';
$('drawCommon').textContent = D.DRAW_COMMON;
$('drawTable').tBodies[0].innerHTML = D.DRAWS.map(d => `<tr><td>${d.name}</td><td class="p">${d.n.toLocaleString('en-US')}</td><td class="p">${d.hi.cut}</td><td class="p">${d.lo ? d.lo.cut : '—'}</td><td>${d.french ? '法语 CLB 6+' : '—'}</td></tr>`).join('');
$('drawLists').innerHTML = D.DRAWS.map(d => ['hi', 'lo'].filter(k => d[k]).map(k => `<details><summary>${d.name} · TEER ${k === 'hi' ? '0–3' : '4–5'} · 分数线 ${d[k].cut} · ${d[k].list.length} 个 NOC</summary><p class="nocs">${d[k].list.join('　')}</p></details>`).join('')).join('');
$('nocFind').addEventListener('input', e => {
  const c = e.target.value.trim(), o = $('nocFindOut');
  if (!/^\d{5}$/.test(c)) { o.textContent = '输入 NOC 后显示它是否出现在本轮各场次的清单里。'; return; }
  const f = C.drawsIncluding(D.DRAWS, c).map(x => `${x.draw.name}（分数线 ${x.cut}）`);
  o.textContent = f.length ? `NOC ${c} 出现在：${f.join('、')}` : `NOC ${c} 不在本轮任何一场的清单里。`;
});

/* ---------- 事件 ---------- */
const clearChips = () => document.querySelectorAll('.chip.on').forEach(c => c.classList.remove('on'));
$('f').addEventListener('input', e => {
  const id = e.target.id;
  if (id === 'noc') syncNoc();
  if (id === 'type') syncType('type');
  if (id === 'docnoc') syncType('docnoc');
  if (id === 'teer') syncExp();
  if (id === 'exp') $('mpos').value = C.mposForExp($('exp').value, $('mpos').value);
  clearChips();
  update();
});
$('f').addEventListener('change', update);
$('presets').addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return;
  apply(C.PRESETS[+b.dataset.i].v);
  document.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b));
});
$('reset').addEventListener('click', () => { apply({}); clearChips(); });
$('copy').addEventListener('click', async () => {
  const b = $('copy');
  try { await navigator.clipboard.writeText(C.summaryText(last)); b.textContent = '已复制'; } catch (err) { b.textContent = '复制失败'; }
  setTimeout(() => b.textContent = '复制结果', 1600);
});
$('miniGo').addEventListener('click', e => { e.preventDefault(); $('card').scrollIntoView({behavior: 'smooth'}); });

/* ---------- 子页面路由 ---------- */
const VIEWS = ['calc', 'rules', 'factors', 'regions', 'draws', 'schools', 'about'];
function route() {
  const h = location.hash.slice(1), v = VIEWS.includes(h) ? h : 'calc';
  VIEWS.forEach(x => $('v-' + x).hidden = x !== v);
  document.querySelectorAll('nav a').forEach(n => { if (n.getAttribute('href') === '#' + v) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current'); });
  $('mini').hidden = v !== 'calc';
  if (VIEWS.includes(h)) window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
route();
apply(C.PRESETS[0].v);
document.querySelector('.chip').classList.add('on');
}
