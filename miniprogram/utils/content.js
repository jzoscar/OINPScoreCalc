/*
 * 规则页、关于页的文字内容（来自网页版 index.html）。
 * 打分因素、地区、其他省份院校直接由 core/oinp-core.js 生成，不在这里重复。
 */
var C = require('../core/oinp-core.js');

/* 写法：['h2', 文字] ['p', 文字] ['note', 文字] ['ul', [..]] ['table', 表头[], 行[[..]], 末列是否数字] ['url', 名称, 网址] */
function mk(list) {
  var cells = function (a) { return a.map(function (x, k) { return {k: k, x: String(x)}; }); };
  return list.map(function (b, k) {
    if (b[0] === 'ul') return {k: k, t: 'ul', x: cells(b[1])};
    if (b[0] === 'table') return {k: k, t: 'table', head: cells(b[1]), rows: b[2].map(function (r, i) { return {k: i, c: cells(r)}; }), num: !!b[3]};
    if (b[0] === 'url') return {k: k, t: 'url', x: b[1], url: b[2]};
    return {k: k, t: b[0], x: b[1]};
  });
}

var RULES = mk([
  ['h2', '申请人需同时满足'],
  ['ul', ['雇主已注册项目，并为你的职位提交职位批准申请（且必须获批）。', '收到邀请（ITA）并在截止日期前递交申请。', '为 EOI 中声称的打分因素提供证明文件。', '满足工作经验（或强制执照）、执照、语言、学历、合法身份（如在加）和在安省定居意向等要求。']],
  ['note', 'TEER 等级 = 5 位 NOC 代码的第 2 位。例如 13102 薪资管理员是 TEER 3。'],
  ['h2', '工作经验'],
  ['h3', 'TEER 0、1、2、3（满足其一）'],
  ['table', ['路径', '要求'], [
    ['职位内 6 个月', '递交前 12 个月内，在 job offer 职位（同雇主、同 NOC、同地点）连续全职带薪工作至少 6 个月。'],
    ['安省应届生 3 个月', '近 3 年安省合格院校毕业（≥2 年学位/文凭、OCGC、硕士、博士），递交前 12 个月内在 job offer 职位连续全职 ≥3 个月。'],
    ['同 NOC 2 年', '递交前 5 年内，在同一 NOC 累计全职带薪 2 年（或同等兼职）。223 可用 213 经验；33103 可用 31120；33102 可用 32101 或 31301。'],
    ['强制执照', '职位按安省或联邦法律要求执照，且你持有有效执照，则无需证明工作经验。']
  ]],
  ['p', '全职 = 每周至少 30 小时带薪工作；两年至少 3,120 小时。兼职等同：一份工每周 ≥15 小时、4 年内累计 3,120 小时；或多份工合计每周 ≥30 小时、2 年内 3,120 小时。'],
  ['note', '卡车司机（73300）与巴士/地铁司机（73301）：无论是否持照或是应届生，都必须满足“职位内连续 6 个月”。'],
  ['h3', 'TEER 4、5'],
  ['p', '递交前 2 年内，在 job offer 职位累计全职带薪至少 9 个月。'],
  ['p', '说明：只算递交时已完成的经验；累计经验允许中断；正常休假、病假不算中断，长期休假算中断。注册 EOI 时就必须满足全部条件。'],
  ['h2', '执照或授权'],
  ['p', '如职位依法需要执照/授权，递交时及整个提名期间都必须持有安省或加拿大相应监管机构的有效执照。'],
  ['h2', '语言'],
  ['table', ['职位', '最低要求（四项均达到）'], [
    ['TEER 0–3，非技工职业', 'CLB 6'], ['TEER 0–3，技工职业', 'CLB 5'],
    ['TEER 0–3，近 3 年安省毕业生', '免语言考试（≥2 年学位/文凭、OCGC、硕士、博士）'], ['TEER 4–5', 'CLB 4']
  ]],
  ['p', '考试须在递交前 2 年内。英语：IELTS General Training（不接受 Academic 和 One Skill Retake）、CELPIP General（需选择 IRCC purposes）、PTE Core（不接受 PTE Academic）。法语：TEF Canada、TCF Canada。'],
  ['h3', '技工职业清单'],
  ['ul', ['Major Group 72 技术行业及运输管理（不含 Sub-Major Group 726）', 'Major Group 73 一般行业', 'Major Group 82 自然资源、农业及相关生产主管', 'Major Group 83 自然资源及相关生产职业', 'Major Group 93 中央控制和过程操作员、飞机装配（不含 Sub-Major Group 932）', 'Minor Group 6320 厨师、屠夫、面包师', 'Unit Group 62200 主厨（Chefs）']],
  ['h2', '学历'],
  ['table', ['职位', '要求（满足其一）'], [
    ['TEER 0–3，非技工', '至少 1 年全日制的专上学位或文凭（加拿大合格院校或海外同等学历）'],
    ['TEER 0–3，技工', '加拿大高中文凭或海外同等学历'],
    ['NOC 33102 护理助理', '安省学院至少 1 年全日制的证书'],
    ['需要强制执照的职位', '持有该执照即可（73300、73301 除外）'],
    ['TEER 4–5', '加拿大高中文凭或海外同等学历']
  ]],
  ['p', '1 年全日制 = 每周至少 15 小时授课、两个学期（含课程内实习）。海外学历需要递交时不满 5 年的 ECA 报告，机构包括 WES、ICAS、ICES、IQAS、多伦多大学 CES、MCC（医生）、PEBC（药剂师）。'],
  ['h2', '合法身份与定居意向'],
  ['p', '在加拿大境内申请须有合法身份：访客记录、学签或工签。维持身份（已在到期前申请续签）可以申请。须有在安省生活和工作的意向，例如在安省工作、求职、学习、做义工、租房或买房、人脉和家庭联系等。'],
  ['h2', '雇主与 job offer 要求'],
  ['ul', ['雇主经营满 3 年，你的工作地点在安省；无《就业标准法》或《职业健康与安全法》未结命令。', '按工作地点满足营业额和加拿大公民/永居全职员工人数要求。', '如你在境外或在安省以外工作，雇主须证明已努力招聘本地人。', '安省公务员体系（OPS）及其机构不参与；其他不由 OPS 员工组成的政府雇主可能符合。', 'Job offer 须为安省全职、永久职位，对业务确有急需，不影响劳资纠纷，并达到所在地区的工资水平。', '自雇或合同服务关系不符合资格（自雇医生除外）。']],
  ['h2', '自雇医生'],
  ['p', '持 OHIP 计费号码，并持有 CPSO 独立执业、学术执业或临时注册证书且会员资格良好，即无需满足其他申请人要求，也不涉及雇主要求。只持毕业后教育执照者不能以自雇医生申请，但可凭安省雇主 job offer 申请。时薪因素不适用。'],
  ['h2', '时间线'],
  ['table', ['节点', '期限'], [
    ['雇主提交 job offer 后注册 EOI', '30 个日历日内'], ['雇主递交职位批准申请', 'ITA 后 14 个日历日内'],
    ['申请人递交并付费', 'ITA 后 17 个日历日内，且须在雇主递交之后'], ['获提名后向 IRCC 递交永居', '6 个月内'],
    ['Express Entry 提名接受/拒绝', '30 个日历日内；接受后加 600 分，获邀后 60 天内递交']
  ]],
  ['p', 'TEER 0–3（含自雇医生）可选择通过 Express Entry 提名，须满足联邦 EE 条件并保持档案有效。提名附带条件，期间离职或条件不满足可能被取消。']
]);

/* 打分因素：由 core 的 F 生成 */
var FACTORS = (function () {
  var L = [['note', '注册 EOI 后按以下 11 项打分，满分 132（自雇医生无时薪项，满分 117）。获邀后须为每项得分提供证明。']];
  C.GROUPS.forEach(function (g) {
    L.push(['h2', g[1]]);
    C.F.filter(function (f) { return f.g === g[0]; }).forEach(function (f) {
      L.push(['h3', f.name + '（最高 ' + f.max + ' 分）'], ['p', f.note], ['table', ['条件', '分数'], f.opts.map(function (o) { return [o[1], o[2]]; }), true]);
    });
  });
  L.push(['note', '如同时考了英语和法语，按 CLB 较高的考试计分；不接受学术类或单项重考成绩。']);
  return mk(L);
})();

/* 地区划分：由 core 的 REG 生成 */
var REGIONS = C.REG.map(function (r) { return {k: r[0], name: r[1], pts: r[2], cds: r[3], color: r[4]}; });

var ON_SCHOOLS = mk([
  ['note', '“加拿大学历数量”只计合格院校、至少 1 年全日制的专上学历。“安省毕业生”相关豁免只认安省合格院校。'],
  ['h2', '安省合格院校'],
  ['h3', '学院'],
  ['ul', ['Algonquin College', 'Cambrian College', 'Canadore College', 'Centennial College', 'Collège Boréal', 'Conestoga College', 'Confederation College', 'Durham College', 'Fanshawe College', 'Fleming College', 'George Brown Polytechnic', 'Georgian College', 'Humber Polytechnic', 'La Cité collégiale', 'Lambton College', 'Loyalist College', 'Michener Institute of Education at UHN', 'Mohawk College', 'Niagara College', 'Northern College', 'Royal Military College of Canada', 'Sault College', 'Seneca Polytechnic', 'Sheridan College', 'St. Clair College', 'St. Lawrence College']],
  ['h3', '大学'],
  ['ul', ['Algoma University', 'Brock University', 'Carleton University', 'Lakehead University', 'Laurentian University', 'McMaster University', 'Nipissing University', 'OCAD University', 'Queen’s University', 'Toronto Metropolitan University', 'Trent University', 'Université de l’Ontario français', 'University of Guelph', 'Université de Hearst', 'Ontario Tech University (UOIT)', 'University of Ottawa', 'University of Sudbury', 'University of Toronto', 'University of Waterloo', 'University of Windsor', 'Western University', 'Wilfrid Laurier University', 'York University']],
  ['h3', '原住民学院'],
  ['ul', ['Six Nations Polytechnic']],
  ['h2', '其他省份合格院校']
]);
var PROVS = C.PROV.map(function (p) { return {k: p[0], name: p[0], text: p[1]}; });

var ABOUT = mk([
  ['h2', '不保存任何数据'],
  ['p', '所有计算都在你的手机上完成。本小程序不联网上传、不写入本地存储、不收集任何个人信息，也不调用需要授权的接口。退出后数据即消失。'],
  ['h2', '免责声明'],
  ['p', '本工具为非官方工具，与安省政府、OINP 或 IRCC 无任何关联。结果仅供参考，不构成移民或法律建议。规则依据安省政府官网 Ontario Workforce Priority stream 页面（2026 年 11 月 18 日更新）整理，如有出入以《Ontario Immigration Act, 2015》及其条例（O. Reg. 422/17）和官网为准。'],
  ['h2', '官方信息'],
  ['p', '以下网址可长按复制，在浏览器中打开。'],
  ['url', 'Ontario Workforce Priority stream 官方页面', 'https://www.ontario.ca/page/ontario-workforce-priority-stream'],
  ['url', 'OINP 文件清单', 'https://www.ontario.ca/document/oinp-document-checklists'],
  ['url', '雇主指南', 'https://www.ontario.ca/page/oinp-employer-job-offer-streams-employer-guide'],
  ['url', '查询 NOC 代码', 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/find-national-occupation-code.html'],
  ['p', 'OINP 咨询电话（周一至周五 9:00–17:00）：416-327-0374，北美免费 1-866-214-6820。']
]);

module.exports = {mk: mk, RULES: RULES, FACTORS: FACTORS, REGIONS: REGIONS, ON_SCHOOLS: ON_SCHOOLS, PROVS: PROVS, ABOUT: ABOUT};
