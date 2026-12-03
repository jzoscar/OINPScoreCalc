# OINPScoreCalc 微信小程序

网页版（仓库根目录）的小程序版本，打分规则与网页版共用 `core/`。

## 打开项目

1. 打开微信开发者工具 →「导入项目」→ 目录选这个文件夹（含 `project.config.json` 的那一层）。
2. AppID 填你在 mp.weixin.qq.com「开发管理 → 开发设置」里看到的 AppID；还没有的话先用「测试号」。
   也可以导入后在「详情 → 基本信息」里改，或直接改 `project.config.json` 的 `appid`。
3. 编译后左侧模拟器即可预览；点「预览」用手机扫码看真机效果。

## 目录

```
app.js / app.json / app.wxss   全局：页面列表、底部标签栏、公共样式
project.config.json            开发者工具项目配置（AppID 在这里）
sitemap.json                   允许微信搜索收录
core/                          打分规则和最新抽取数据（从仓库根目录 core/ 复制，不要直接改）
utils/content.js               规则页、关于页的文字
templates/blocks.wxml          文字内容的通用模板
pages/calc/                    打分（首页）：模板、四组题目、实时分数、资格判断、抽取比对
  form.js                      打分页的表单逻辑（纯函数，可在 Node 里测试）
pages/draws/                   最新抽取：分数线、共同条件、NOC 查询、职业清单
pages/rules/                   规则：申请条件 / 打分因素 / 地区划分 / 合格院校
pages/about/                   关于：数据说明、免责声明、官方网址
```

## 更新规则或抽取

只改仓库根目录的 `core/oinp-core.js`、`core/draws.js`，然后在仓库根目录运行：

```bash
sh scripts/sync-miniprogram.sh
node tests/core.test.js
node tests/miniprogram.test.js
```

## 隐私

不联网、不存储、不调用任何需要用户授权的接口（剪贴板、定位、头像等都没有用）。
后台填写「用户隐私保护指引」时，可声明不收集任何用户信息。

## 发布前检查

- 「详情 → 本地设置」里勾选「将 JS 编译成 ES5」（已在 project.config.json 中开启）。
- 服务类目选「工具 → 信息查询」或「工具 → 计算类」。
- 介绍里写明“非官方、仅供参考”。
