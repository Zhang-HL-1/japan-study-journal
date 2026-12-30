# 留日手记功能与维护索引

接手一项修改时，先读 [AGENTS.md](../AGENTS.md)，再从下表按页面查源文件、实现说明和测试。网站直接发布静态文件。生成索引只用于整合数据，不能从生成结果反向修改原始资料。

## 按页面定位

测试列给出 `tests/` 下的文件名前缀。单元测试后缀为 `.test.cjs`，浏览器测试为 `.browser.cjs`。多个页面可以共用一个测试脚本。

| 页面或功能 | 维护说明与主要入口 | 测试前缀 |
| --- | --- | --- |
| [首页](../index.html)、公共导航和搜索 | [搜索与导航](search-navigation.md)、[样式与交互](visual-redesign.md)、[网址参数与回滚历史](navigation-and-rollback.md) | navigation、site-nav、search、resume |
| [院校资料](../schools.html) | [基础资料与招生入口](school-profiles.md)、[汇总索引与分校记录](school-hub.md) | school-hub |
| [高才加分校名单](../hsp.html) | [名单来源、筛选与更新](hsp.md) | hsp、site-nav、search |
| [大学院地图](../campus-map.html) | [校区数据与坐标依据](campus-map-data.md)、[地图计算](../campus-map-core.js) | campus-map |
| [考试科目与范围](../exam-scope.html) | [记录维护](exam-scope-data.md)、[名工大选拔与试卷分组](exam-scope-data.md#名古屋工业大学nitech)、[科目分类](../exam-scope-subjects.js)、[官方来源与筛选](../exam-scope-core.js) | exam-scope、exam-scope-ui、exam-scope-subjects |
| [修考时间线](../timeline.html) | [日程、来源页与高亮](timeline.md) | timeline |
| [多校横向对比](../targets-compare.html)和[智能选考组合](../targets-compare.html?view=plans) | [招生记录映射、共同考点和组合排序](targets-compare.md) | targets-compare、targets |
| [题库收录进度](../coverage.html) | [统计与年份](question-workflow.md)、[数据审计](bank-audit.md) | coverage |
| [练习室](../practice.html) | [资料入口](study-room.md)、[继续上次](search-navigation.md) | study-room、resume |
| [过去问题库](../past-papers.html) | [导入与原卷来源](past-paper-imports.md)、[CSEE 五校补录](past-paper-imports.md#csee-五校电气系补录)、[筛选布局](past-paper-filter-layout.md)、[原卷完成](question-workflow.md) | csee-past-papers、nitech-past-papers、study-room、navigation、paper-practice |
| [刷题练习](../drill.html) | [练习题录入与判题](practice-authoring.md)、[整卷与逐题区分](question-bank.md) | practice、practice-ui、question-bank-drill、paper-practice |
| [旧刷题入口](../question-hub.html) | 仅重定向到 drill.html，保留已有书签，实际逻辑在 [practice.js](../practice.js)。 | question-demo |
| [逐题练习](../question-practice.html) | [逐题格式](question-bank.md)、[神户补科与五校核验](kobe-csee.md)、[北大双册补录](hokkaido-csee.md)、[东大分科卷补录](utokyo-csee.md)、[九大旧卷补录](kyushu-csee.md)、[东北大双册补录](tohoku-csee.md)、[题图外部发布](question-images-deployment.md)、[评分准则](difficulty-rubric.md)、[名大电气系全量复评](question-bank-batch-nagoya-ee-2004-2026.md#全量复评) | question-demo、question-year-nav、reader |
| [按知识点练](../topics.html)与[同类真题对比](../compare.html) | [标签、队列与多题并排](question-workflow.md)、[分类核对表](topic-review.md) | topics、topics-core |
| [修考报告](../report.html) | [公共统计与十四校实现](question-workflow.md)、[名工大逐题与报告](question-bank-batch-nitech-ee.md)、[分校依据](school-hub.md) | report、report-*、topics |
| [答案书架](../answers.html) | [书目、题号与 PDF 页码](study-room.md#练习册答案)、[查找逻辑](../answers-core.js) | answers、study-room |
| [我的书桌](../desk.html)、目标校与倒计时 | [收藏与目标校](personal-study-desk.md)、[同步协议](cross-device-sync.md) | study-desk、targets、github-sync |

## 数据变化后重建什么

按依赖关系从上往下执行涉及的步骤。全部命令在仓库根目录运行。生成后检查差异，不要提交无关的旧数据重排。

| 变更 | 生成命令 | 核对结果 |
| --- | --- | --- |
| 考试资料、院校基础资料、校区、原卷目录 | `node scripts/build-school-index.cjs` | `school-hub-data.js`，区分基础资料校、原卷组、唯一 PDF 与校区数量 |
| 原卷目录 | `node scripts/build-paper-practice.cjs` | `paper-practice-data.js` 中组 ID、来源和年份 |
| `data/question-collections/` 合集配置或分册变更 | `node scripts/build-question-collections.cjs` | 仅按配置生成合集的 `assets/question-bank/<合集ID>/paper.json`。核对组成分册和图像哈希，不手改原始分册 |
| 逐题数据、分类规则或人工覆盖 | `node scripts/build-topic-index.cjs` | `data/topics/topic-index.json`、`docs/topic-review.md` |
| 院校、考试范围、原卷、逐题、考点、评分或搜索入口 | `node scripts/build-search-index.cjs` | `data/search-index.json`、`data/search-questions.json` |
| 原卷、学校名称、逐题来源或分册变化 | `node scripts/build-coverage.cjs` | `data/coverage.json`，核对年份和哈希归属 |

时间线、逐校命题分析和选考规则需要人工核实，运行生成命令不会自动更新。新增学校时先确定目标是招生入口、正式考试资料还是逐题练习。不同页面按可用数据列校，数量不要求一致。

## 常见问题从哪里查

- **学校在目录里但地图和考试范围中找不到**。检查 `profileOnly`、正式招生记录、校区来源和学校 ID。只有基础资料的学校可以设为书桌目标。
- **招生原文换版**。查相关选拔、来源页、考试范围分类和时间线事件。若考试制度有变，还要查分校报告及选考映射，不要覆盖历史卷制度。
- **能查到卷但没有进报告**。依次查原卷文件、逐题清单、考点索引、年份口径、专攻与卷型过滤。逐题完成状态和整卷状态独立。
- **本地正确但线上没有更新**。先查 PR 是否合并、Pages 是否成功发布，再查 HTML 引用版本、索引生成差异和外部 PDF／题图仓库。测试工作流与 [Pages 部署](../.github/workflows/pages.yml) 分开运行。

## 文档怎么接续

新增功能时在这里补入口。功能行为变化时更新对应专题，包含用户入口、源数据、计算或筛选规则、URL 与持久化影响、缺失数据、生成步骤和验证用例。涉及招生结论时记录学校官方依据。旧的批次记录与截图保留为历史参考，当前数量以重新生成的索引为准。提交前检查见 [README](../README.md#本地运行与维护) 和 [CI 脚本](../.github/workflows/study-room-check.yml)。
