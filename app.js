{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- 数据 ---------- */
const EDU = [
  ['phd','博士，或医学/牙医/兽医/验光学位',10,5],
  ['master','硕士',8,4],
  ['uabove','学士以上的大学证书或文凭',6,3],
  ['bach','学士或同等学历',6,3],
  ['ocgc','安省学院研究生证书（OCGC）',5,2],
  ['ubelow','学士以下的大学证书或文凭',5,2],
  ['college','大专/CEGEP/非大学证书或文凭（非 OCGC）',5,2],
  ['trade','学徒或技工证书/文凭',5,2],
  ['hs','高中',0,1],
  ['lt','高中以下',0,0]
];
const REG = [
  ['north','北安省 Northern Ontario',15,'Muskoka、Haliburton、Nipissing、Parry Sound、Manitoulin、Sudbury、Greater Sudbury、Timiskaming、Cochrane、Algoma、Thunder Bay、Rainy River、Kenora','#0d7a5f'],
  ['east','东安省 Eastern Ontario',10,'Frontenac、Hastings、Kawartha Lakes、Lanark、Leeds and Grenville、Lennox and Addington、Northumberland、Ottawa、Peterborough、Prescott and Russell、Prince Edward、Renfrew、Stormont, Dundas and Glengarry','#1f4fbf'],
  ['central','中安省（GTA 以外）Central Ontario',10,'Dufferin、Grey、Simcoe、Waterloo、Wellington','#6b3fb8'],
  ['sw','西南安省 Southwestern Ontario',10,'Brant、Bruce、Chatham-Kent、Elgin、Essex、Haldimand-Norfolk、Hamilton、Huron、Lambton、Middlesex、Niagara、Oxford、Perth','#b5651d'],
  ['gta','GTA（多伦多市以外）',5,'Durham、Halton、Peel、York 四个区域市','#8a8f9c'],
  ['to','多伦多市 Toronto',0,'City of Toronto','#e0115f']
];
const GROUPS = [['emp','就业 / 劳动力市场'],['edu','教育'],['lang','语言'],['reg','地区']];

const F = [
  {id:'teer',g:'emp',name:'NOC TEER 等级',max:9,auto:true,note:'由 job offer NOC 第 2 位决定。',
   opts:[['01','TEER 0 或 1',9],['23','TEER 2 或 3',6],['4','TEER 4',0],['5','TEER 5',0]],
   pick:s=>s.teer===''?null:s.teer<=1?'01':s.teer<=3?'23':String(s.teer)},
  {id:'cat',g:'emp',name:'NOC 大类',max:10,auto:true,note:'由 NOC 第 1 位决定。',
   opts:[['3','大类 3 · 卫生',10],['7','大类 7 · 技工、运输、设备操作',8],['2','大类 2 · 自然与应用科学',6],['04','大类 0、1、4、8、9',4],['56','大类 5、6 · 艺术文化、销售服务',2]],
   pick:s=>s.cat===''?null:s.cat===3?'3':s.cat===7?'7':s.cat===2?'2':(s.cat===5||s.cat===6)?'56':'04'},
  {id:'wage',g:'emp',name:'时薪',max:15,input:['wage','时薪（加元/小时）'],note:'Job offer 中的时薪。自雇医生不适用。',
   opts:[['40','$40 及以上',15],['35','$35 – 39.99',12],['30','$30 – 34.99',10],['25','$25 – 29.99',8],['20','$20 – 24.99',5],['0','低于 $20',0]],
   pick:s=>{const w=s.wage;return w>=40?'40':w>=35?'35':w>=30?'30':w>=25?'25':w>=20?'20':'0'}},
  {id:'onexp',g:'emp',name:'安省工作经验',max:18,input:['mpos','在 job offer 职位全职月数'],input2:['mon','在安省全职（或兼职等同）总月数'],note:'职位内不足 6 个月时，改按安省总经验计分。',
   opts:[['p24','职位内 24 个月以上',18],['p13','职位内 13–24 个月',15],['p6','职位内 6–12 个月',12],['o24','职位内不足 6 个月：安省 24 个月以上',12],['o13','职位内不足 6 个月：安省 13–24 个月',9],['o6','职位内不足 6 个月：安省 6–12 个月',6],['0','以上都不满足',0]],
   pick:s=>{const p=s.mpos,o=s.mon;return p>24?'p24':p>=13?'p13':p>=6?'p6':o>24?'o24':o>=13?'o13':o>=6?'o6':'0'}},
  {id:'prac',g:'emp',name:'安省执业经验（自雇医生）',max:18,input:['mprac','在安省累计执业月数'],note:'仅自雇医生适用，代替安省工作经验。',
   opts:[['d24','24 个月以上',18],['d13','13–24 个月',15],['d6','6–12 个月',12],['d0','不足 6 个月',0]],
   pick:s=>{const m=s.mprac;return m>24?'d24':m>=13?'d13':m>=6?'d6':'d0'}},
  {id:'earn',g:'emp',name:'加拿大收入记录',max:10,input:['earn','近 5 年内单年最高收入（加元，以 CRA 税单 NOA 为准）'],note:'没有加拿大收入填 0。',
   opts:[['80','$80,000 及以上',10],['70','$70,000 – 79,999',8],['50','$50,000 – 69,999',6],['30','$30,000 – 49,999',4],['0','低于 $30,000',0]],
   pick:s=>{const e=s.earn;return e>=80000?'80':e>=70000?'70':e>=50000?'50':e>=30000?'30':'0'}},
  {id:'stat',g:'emp',name:'在加合法身份',max:10,auto:true,note:'工签或学签须赋予合法身份。',
   opts:[['wp','有效工签',10],['sp','有效学签',5],['no','无有效工签或学签',0]],
   pick:s=>s.status==='wp'?'wp':s.status==='sp'?'sp':'no'},
  {id:'edu',g:'edu',name:'最高学历',max:10,auto:true,note:'须为加拿大学历或有 ECA。',
   opts:EDU.filter(e=>e[0]!=='hs').map(e=>e[0]==='lt'?['lt','低于大专或技工证书',0]:[e[0],e[1],e[2]]),
   pick:s=>(s.where==='noeca'||s.edu==='hs')?'lt':s.edu},
  {id:'cred',g:'edu',name:'加拿大学历数量',max:10,radio:true,note:'合格加拿大院校、至少 1 年全日制的专上学历。',
   opts:[['2','多于 1 个',10],['1','1 个',5],['0','没有',0]],pick:s=>s.cred},
  {id:'lang',g:'lang',name:'官方语言能力',max:15,auto:true,note:'按四项中最低 CLB；英法都考取较高者。',
   opts:[['9','CLB 9 及以上',15],['8','CLB 8',12],['7','CLB 7',8],['6','CLB 6',4],['5','CLB 5 或以下 / 无成绩',0]],
   pick:s=>{const b=Math.max(s.en,s.fr);return b>=9?'9':b>=6?String(b):'5'}},
  {id:'two',g:'lang',name:'官方语言数量',max:10,auto:true,note:'英法两门都需四项 CLB 6 以上才算 2 门。',
   opts:[['2','两种官方语言',10],['1','一种官方语言',5],['0','无语言成绩',0]],
   pick:s=>(s.en>=6&&s.fr>=6)?'2':(s.en||s.fr)?'1':'0'},
  {id:'reg',g:'reg',name:'工作地点所在地区',max:15,radio:true,note:'按 job offer 的工作地点；医生按 OHIP 执业地址。',
   opts:REG.map(r=>[r[0],r[1],r[2]]),pick:s=>s.reg}
];

const PRESETS = [
  {n:'安省应届硕士',v:{type:'job',noc:'21232',joft:1,joemp:1,lic:'na',rg:1,exp:'grad3',en:7,fr:0,edu:'master',where:'ca',status:'wp',intent:1,wage:35,mpos:4,mon:8,earn:32000,cred:'1',reg:'gta'}},
  {n:'工作 2 年（大专+工签）',v:{type:'job',noc:'13100',joft:1,joemp:1,lic:'na',rg:1,exp:'six',en:7,fr:0,edu:'college',where:'ca',status:'wp',intent:1,wage:27,mpos:26,mon:30,earn:55000,cred:'1',reg:'to'}},
  {n:'技工（焊工）',v:{type:'job',noc:'72106',joft:1,joemp:1,lic:'na',rg:0,exp:'two',en:5,fr:0,edu:'hs',where:'eca',status:'wp',intent:1,wage:30,mpos:14,mon:24,earn:60000,cred:'0',reg:'sw'}},
  {n:'海外工程师',v:{type:'job',noc:'21300',joft:1,joemp:1,lic:'na',rg:0,exp:'two',en:9,fr:6,edu:'master',where:'eca',status:'out',intent:1,wage:42,mpos:0,mon:0,earn:0,cred:'0',reg:'east'}},
  {n:'护理助理 PSW',v:{type:'job',noc:'33102',joft:1,joemp:1,lic:'na',rg:0,exp:'six',en:6,fr:0,edu:'college',where:'ca',status:'wp',intent:1,wage:23,mpos:10,mon:18,earn:40000,cred:'1',reg:'north'}},
  {n:'卡车司机',v:{type:'job',noc:'73300',joft:1,joemp:1,lic:'yes',rg:0,exp:'six',en:5,fr:0,edu:'hs',where:'eca',status:'wp',intent:1,wage:28,mpos:8,mon:12,earn:52000,cred:'0',reg:'central'}},
  {n:'自雇医生',v:{type:'doc',noc:'31102',ohip:1,cpso:1,pg:0,en:9,fr:0,edu:'phd',where:'eca',status:'wp',mprac:30,earn:250000,cred:'0',reg:'north'}}
];

/* ---------- 构建 ---------- */
$('edu').innerHTML = EDU.map(e=>`<option value="${e[0]}">${e[1]}</option>`).join('');
$('presets').insertAdjacentHTML('beforeend', PRESETS.map((p,i)=>`<button type="button" class="chip" data-i="${i}">${p.n}</button>`).join(''));

const optList = f => f.opts.map(o=>`<li data-k="${o[0]}">${f.radio?`<label><input type="radio" name="${f.id}" id="${f.id}-${o[0]}" value="${o[0]}">${o[1]}</label>`:`<span>${o[1]}</span>`}<b>${o[2]}</b></li>`).join('');
const numIn = a => a?`<label class="fn" for="${a[0]}">${a[1]}</label><input type="number" id="${a[0]}" min="0" step="any" inputmode="decimal">`:'';
$('groups').innerHTML = GROUPS.map(([g,gn])=>{
  const fs = F.filter(f=>f.g===g);
  return `<div class="grp"><h3>${gn}<span>满分 ${fs.filter(f=>f.id!=='prac').reduce((a,f)=>a+f.max,0)}</span></h3><div class="facs">${fs.map(f=>`
    <div class="fac" id="fac-${f.id}"><div class="fh"><h4>${f.name}</h4><span class="got" id="got-${f.id}">0</span></div>
    <p class="fn">${f.auto?'<b>自动</b> · ':''}${f.note}</p>${numIn(f.input)}${numIn(f.input2)}<ul class="opts">${optList(f)}</ul></div>`).join('')}</div></div>`;
}).join('');

$('factorTables').innerHTML = GROUPS.map(([g,gn])=>`<h2>${gn}</h2>`+F.filter(f=>f.g===g).map(f=>`<h3>${f.name} <small>（最高 ${f.max} 分）</small></h3><p>${f.note}</p><div class="scroll"><table class="t"><thead><tr><th>条件</th><th>分数</th></tr></thead><tbody>${f.opts.map(o=>`<tr><td>${o[1]}</td><td class="p">${o[2]}</td></tr>`).join('')}</tbody></table></div>`).join('')).join('')
  + '<p class="note">如同时考了英语和法语，按 CLB 较高的考试计分；不接受学术类或单项重考成绩。</p>';

$('regionCards').innerHTML = REG.map(r=>`<div style="--c:${r[4]}"><h3>${r[1]}<b>${r[2]} 分</b></h3><p>${r[3]}</p></div>`).join('');

const PROV = [
  ['Alberta','学院：Bow Valley College、Keyano College、Lakeland College、Lethbridge College、Medicine Hat College、NAIT、NorQuest College、Northern Lakes College、Olds College、Portage College、Red Deer College、SAIT。大学：Athabasca University、MacEwen University、Mount Royal University、University of Alberta、University of Calgary、University of Lethbridge。'],
  ['British Columbia','学院：BCIT、Camosun College、College of New Caledonia、College of the Rockies、Douglas College、Justice Institute of BC、Langara College、Nicola Valley Institute of Technology、North Island College、Northern Lights College、Okanagan College、Selkirk College、Vancouver Community College。大学：Capilano University、Emily Carr、Kwantlen Polytechnic University、Royal Roads University、Simon Fraser University、Thompson Rivers University、UBC、UNBC、University of the Fraser Valley、University of Victoria、Vancouver Island University。'],
  ['Manitoba','学院：Assiniboine Community College、Red River Polytechnic、Manitoba Institute of Trades and Technology。大学：Brandon University、University of Winnipeg、Université de Saint-Boniface、University College of the North、University of Manitoba。'],
  ['New Brunswick','学院：CCNB、Maritime College of Forest Technology、New Brunswick College of Craft and Design、New Brunswick Community College。大学：Mount Allison University、St. Thomas University、Université de Moncton、University of New Brunswick。'],
  ['Newfoundland and Labrador','学院：Centre for Nursing Studies、College of the North Atlantic、Western Regional School of Nursing。大学：Memorial University of Newfoundland。'],
  ['Northwest Territories','学院：Aurora College。'],
  ['Nova Scotia','学院：Nova Scotia Community College。大学：Acadia、Atlantic School of Theology、Cape Breton、Dalhousie、Mount Saint Vincent、NSCAD、Saint Mary’s、St. Francis Xavier、Université Sainte-Anne、University of King’s College。'],
  ['Prince Edward Island','学院：Collège de l’île、Holland College。大学：University of Prince Edward Island。'],
  ['Quebec','学院：魁省各 CEGEP（如 Cégep André-Laurendeau、Cégep de Sainte-Foy、Cégep du Vieux Montréal、Cégep Limoilou、Cégep Marie-Victorin、Cégep Montmorency、Collège Dawson、Collège Vanier、Collège régional Champlain、Collège Héritage 等，完整名单见官网）。大学：Bishop’s、Concordia、ÉTS、ENAP、Polytechnique Montréal、HEC Montréal、INRS、McGill、TÉLUQ、Université de Montréal、Université de Sherbrooke、Université du Québec、Université Laval。'],
  ['Saskatchewan','学院：Great Plains College、North West Regional College、Saskatchewan Polytechnic、Southeast College。大学：Campion College、First Nations University of Canada、Luther College、St. Thomas More College、University of Regina、University of Saskatchewan。'],
  ['Yukon','Yukon University。']
];
$('provs').innerHTML = PROV.map(p=>`<details><summary>${p[0]}</summary><p>${p[1]}</p></details>`).join('');

/* ---------- NOC ---------- */
function nocInfo(c){
  if(!/^\d{5}$/.test(c)) return null;
  const t=+c[1]; if(t>5) return null;
  const mg=c.slice(0,2), sm=c.slice(0,3), mi=c.slice(0,4);
  const trade=(mg==='72'&&sm!=='726')||mg==='73'||mg==='82'||mg==='83'||(mg==='93'&&sm!=='932')||mi==='6320'||c==='62200';
  return {teer:t,cat:+c[0],trade,truck:c==='73300'||c==='73301'};
}
function syncNoc(){
  const c=$('noc').value.trim(), i=nocInfo(c);
  ['teer','cat','trade'].forEach(id=>$(id).disabled=!!i);
  if(i){$('teer').value=i.teer;$('cat').value=i.cat;$('trade').checked=i.trade;
    $('nocMsg').textContent=`TEER ${i.teer} · 大类 ${i.cat} · ${i.trade?'技工职业':'非技工职业'}${i.truck?' · 卡车/巴士司机特殊规则':''}`;}
  else $('nocMsg').textContent = c? '请输入有效的 5 位 NOC（第 2 位为 0–5），或手动选择下方 TEER 和大类' : '输入后自动判断 TEER、大类和是否技工职业';
  syncExp();
}
function syncExp(){
  const t=$('teer').value, el=$('exp'), cur=el.value;
  const o = t!=='' && +t>=4
    ? [['nine','递交前 2 年内，在 job offer 职位累计全职 ≥9 个月'],['none','不满足']]
    : [['six','递交前 12 个月内，在 job offer 职位连续全职 ≥6 个月'],['grad3','安省应届生：职位内连续全职 ≥3 个月'],['two','递交前 5 年内，同 NOC 累计全职 ≥2 年'],['none','以上都不满足']];
  el.innerHTML=o.map(x=>`<option value="${x[0]}">${x[1]}</option>`).join('');
  el.value = o.some(x=>x[0]===cur)?cur:o[0][0];
  $('expHint').textContent = t!==''&&+t>=4 ? 'TEER 4、5 职位只有这一条路径。' : '如职位需要强制执照且你已持有，可免工作经验（卡车/巴士司机除外）。';
}

/* ---------- 读取 ---------- */
const num = id => Math.max(0, parseFloat($(id).value)||0);
function read(){
  const c=$('noc').value.trim(), i=nocInfo(c);
  return {
    type:document.querySelector('input[name=type]:checked').value,
    teer:$('teer').value===''?'':+$('teer').value, cat:$('cat').value===''?'':+$('cat').value,
    trade:$('trade').checked, truck:!!(i&&i.truck),
    joft:$('joft').checked, joemp:$('joemp').checked, lic:$('lic').value, rg:$('rg').checked, exp:$('exp').value,
    ohip:$('ohip').checked, cpso:$('cpso').checked, pg:$('pg').checked,
    en:+$('en').value, fr:+$('fr').value, edu:$('edu').value, where:$('where').value, status:$('status').value, intent:$('intent').checked,
    wage:num('wage'), mpos:num('mpos'), mon:num('mon'), mprac:num('mprac'), earn:num('earn'),
    cred:(document.querySelector('input[name=cred]:checked')||{}).value||null,
    reg:(document.querySelector('input[name=reg]:checked')||{}).value||null
  };
}

/* ---------- 资格 ---------- */
function elig(s){
  const L=[]; const add=(ok,t)=>L.push([ok,t]);
  if(s.type==='doc'){
    add(s.ohip,'持有 OHIP 计费号码');
    add(s.cpso,'持有 CPSO 独立执业 / 学术执业 / 临时注册证书，会员资格良好');
    add(!s.pg,s.pg?'只持有毕业后教育执照，不能以自雇医生申请（可凭雇主 job offer 申请）':'不是仅持毕业后教育执照');
    return L;
  }
  add(s.joft,'Job offer 为安省全职、永久职位');
  add(s.joemp,'雇主满足经营年限、安省工作场所等要求，且非 OPS');
  if(s.teer===''){add(null,'请填写 NOC 或选择 TEER，才能判断经验、语言和学历要求');}
  else{
    const hi=s.teer<=3, licOK=s.lic==='yes';
    let eok, et;
    if(!hi){eok=s.exp==='nine';et='工作经验：TEER 4/5 需职位内 2 年内累计全职 ≥9 个月';}
    else if(s.truck){eok=s.exp==='six';et='工作经验：卡车/巴士司机必须在职位内连续全职 ≥6 个月';}
    else if(s.exp==='grad3'&&!s.rg){eok=licOK;et='工作经验：“3 个月”路径仅限近 3 年安省毕业生'+(licOK?'（但你持有强制执照，可豁免）':'');}
    else{eok=s.exp!=='none'||licOK;et='工作经验'+(s.exp==='none'&&licOK?'：持有强制执照，豁免':'：满足所选路径');}
    if(!eok&&!et.includes('需')&&!et.includes('必须')&&!et.includes('仅限')) et='工作经验：未满足任何一条路径';
    add(eok,et);
    if(s.lic==='no') add(false,'职位需要强制执照，但你尚未持有');
    const best=Math.max(s.en,s.fr), need=hi?(s.trade?5:6):4, lok=best>=need||(hi&&s.rg);
    add(lok,`语言：四项最低 CLB ${need}${hi?(s.trade?'（技工职业）':''):'（TEER 4/5）'}${hi&&s.rg?'，安省应届生免考':''}${lok?'':`，你目前是 ${best?('CLB '+best):'无成绩'}`}`);
    const rank=(EDU.find(e=>e[0]===s.edu)||[0,0,0,0])[3], valid=s.where!=='noeca';
    const hs=rank>=1&&valid, ps=rank>=2&&valid;
    let dok, dt;
    if(hi&&!s.trade){dok=ps||(licOK&&!s.truck);dt='学历：需至少 1 年全日制专上学历';}
    else{dok=hs||(hi&&licOK&&!s.truck);dt='学历：需高中或同等学历';}
    if(!dok&&!valid&&rank>=1) dt+='（海外学历须有 ECA）';
    if(dok&&licOK&&!(hi&&!s.trade?ps:hs)) dt+='，持强制执照可满足';
    add(dok,dt);
  }
  add(s.status!=='none',s.status==='none'?'在加拿大境内必须有合法身份':'合法身份：符合');
  add(s.intent,'有意在安省生活和工作');
  return L;
}

/* ---------- 渲染 ---------- */
let last={};
function update(){
  const s=read(), doc=s.type==='doc';
  $('jobQ').hidden=doc; $('docQ').hidden=!doc; $('intentRow').hidden=doc;
  const L=elig(s);
  const bad=L.filter(x=>x[0]===false), pend=L.filter(x=>x[0]===null);
  const st = bad.length?'no':pend.length?'pend':'ok';
  const v=$('verdict'); v.className='verdict '+(st==='ok'?'ok':st==='no'?'no':'');
  v.innerHTML = `<h3>${st==='ok'?'符合打分资格，请继续第二步':st==='no'?'抱歉，你目前不符合资格':'请完成上面的问题'}</h3>`
    + (st==='no'?'<p style="margin:0">以下条件未满足：</p>':'')
    + `<ul class="checks">${(st==='no'?bad:L).map(x=>`<li class="${x[0]===true?'y':x[0]===false?'n':'p'}">${esc(x[1])}</li>`).join('')}</ul>`;
  $('secB').classList.toggle('dim',st==='no');

  let tot=0,max=0; const gs={}, rows=[];
  F.forEach(f=>{
    const na=(doc&&(f.id==='wage'||f.id==='onexp'))||(!doc&&f.id==='prac');
    const card=$('fac-'+f.id);
    card.hidden = (doc&&f.id==='onexp')||(!doc&&f.id==='prac');
    card.classList.toggle('na',na);
    const k=na?null:f.pick(s), o=f.opts.find(x=>x[0]===k), p=o?o[2]:0;
    card.querySelectorAll('li').forEach(li=>{const on=li.dataset.k===k;li.classList.toggle('on',on);const r=li.querySelector('input');if(r){r.checked=on;}});
    $('got-'+f.id).innerHTML = na?'<small>不适用</small>':`${p}<small> / ${f.max}</small>`;
    if(!na){tot+=p;max+=f.max;gs[f.g]=gs[f.g]||[0,0];gs[f.g][0]+=p;gs[f.g][1]+=f.max;rows.push([f.name,p,f.max,o?o[1]:'未选择']);}
  });
  $('tot').textContent=tot; $('max').textContent=max; $('maxB').textContent=max;
  $('meterBar').style.width=(max?tot/max*100:0)+'%';
  const pill=$('pill'); pill.className='pill '+(st==='ok'?'ok':st==='no'?'no':'');
  pill.textContent = st==='ok'?'符合资格':st==='no'?'不符合资格 · 分数仅供参考':'资格待确认';
  $('bars').innerHTML=GROUPS.map(([g,gn])=>{const x=gs[g]||[0,0];return `<div class="bar"><span>${gn.split(' ')[0]}</span><span class="tr"><i style="width:${x[1]?x[0]/x[1]*100:0}%"></i></span><b>${x[0]} / ${x[1]}</b></div>`}).join('');
  $('lines').innerHTML=rows.map(r=>`<tr><td class="${r[1]?'':'z'}">${r[0]}</td><td class="${r[1]?'':'z'}">${r[1]} / ${r[2]}</td></tr>`).join('');
  $('miniTot').textContent=tot; $('miniMax').textContent='/ '+max; $('miniSt').textContent=pill.textContent.split(' ·')[0];
  last={s,tot,max,st,rows,bad};
}

function apply(v){
  $('f').reset();
  $('type-'+(v.type||'job')).checked=true;
  $('noc').value=v.noc||'';
  ['teer','cat'].forEach(id=>{$(id).disabled=false;$(id).value=''});
  syncNoc();
  ['joft','joemp','rg','ohip','cpso','pg','intent'].forEach(id=>$(id).checked=!!v[id]);
  ['lic','en','fr','edu','where','status'].forEach(id=>{if(v[id]!==undefined)$(id).value=v[id]});
  syncExp(); if(v.exp) $('exp').value=v.exp;
  ['wage','mpos','mon','mprac','earn'].forEach(id=>$(id).value=v[id]??'');
  if(v.cred) $('cred-'+v.cred).checked=true;
  if(v.reg) $('reg-'+v.reg).checked=true;
  update();
}

/* ---------- 事件 ---------- */
$('f').addEventListener('input',e=>{
  if(e.target.id==='noc') syncNoc();
  if(e.target.id==='teer') syncExp();
  document.querySelectorAll('.chip.on').forEach(c=>c.classList.remove('on'));
  update();
});
$('f').addEventListener('change',update);
$('presets').addEventListener('click',e=>{
  const b=e.target.closest('.chip'); if(!b) return;
  apply(PRESETS[+b.dataset.i].v);
  document.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c===b));
});
$('reset').addEventListener('click',()=>{apply({});document.querySelectorAll('.chip.on').forEach(c=>c.classList.remove('on'));});
$('copy').addEventListener('click',async()=>{
  const b=$('copy');
  const t=`OINP Workforce Priority EOI 预估：${last.tot} / ${last.max} 分（${last.st==='ok'?'符合资格':last.st==='no'?'不符合资格，仅供参考':'资格待确认'}）\n`
    + last.rows.map(r=>`- ${r[0]}：${r[1]}（${r[3]}）`).join('\n')
    + (last.bad.length?'\n未满足：\n'+last.bad.map(x=>'- '+x[1]).join('\n'):'')
    + '\n来自 OINPScoreCalc，非官方，仅供参考。';
  try{await navigator.clipboard.writeText(t);b.textContent='已复制';}catch(err){b.textContent='复制失败';}
  setTimeout(()=>b.textContent='复制结果',1600);
});
$('miniGo').addEventListener('click',e=>{e.preventDefault();$('card').scrollIntoView({behavior:'smooth'});});

/* ---------- 子页面路由 ---------- */
const VIEWS=['calc','rules','factors','regions','schools','about'];
function route(){
  const h=location.hash.slice(1), v=VIEWS.includes(h)?h:'calc';
  VIEWS.forEach(x=>$('v-'+x).hidden=x!==v);
  document.querySelectorAll('nav a').forEach(n=>{if(n.getAttribute('href')==='#'+v)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current');});
  $('mini').hidden=v!=='calc';
  if(VIEWS.includes(h)) window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
route();
apply(PRESETS[0].v);
document.querySelector('.chip').classList.add('on');
}
