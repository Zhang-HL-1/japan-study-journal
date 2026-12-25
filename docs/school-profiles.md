# 院校基础资料与官方招生入口

[功能索引](feature-index.md) · [院校汇总与基础校官方依据](school-hub.md#仅收录院校资料的学校) · [首次实现 PR #198](https://github.com/Zhang-HL-1/japan-study-journal/pull/198)

## 先判断要改哪份数据

| 要做的事 | 从这里开始 |
| --- | --- |
| 仅列院校、理工科专攻和招生官网 | [data/school-profiles.json](../data/school-profiles.json) |
| 已核实入学年度、选拔、科目与原文出处 | [考试范围维护](exam-scope-data.md)，检查下文的迁移步骤 |
| 补校区坐标、时间线、原卷、逐题或报告 | 查[对应功能](feature-index.md)，这些内容分别维护 |

#198 合并时，院校目录共 32 校。23 校有考试范围，另 9 校有基础资料，共 13 个研究科或学府条目。立命馆两个研究科共用招生页，不能按网址去重统计研究科。每校只列选定的修士或博士前期课程。某方向出现在院校介绍中，不能据此推断当期招生、留学生资格或考试科目。

## 用九州工业大学追踪一条记录

打开 [九工大详情](../schools.html?school=kyutech)，对照源文件中 `id` 为 `kyutech` 的对象。不要和九州大学 `kyushu` 混用，九工大的地区编码也恰好是 `kyushu`。

| 字段 | 用途与核验方法 |
| --- | --- |
| `id`、`name`、`aliases` | 稳定的学校 ID、日文校名、中文名和简称。先在两个院校来源中查重。关关同立四校共享组合别名。 |
| `region`、`location`、`kind` | 地区筛选编码、所在地、国立／公立／私立。地区取自地图地区表及学校索引补充项，例如广岛所在的 `chugoku`。学校所在地不会创建地图标记。 |
| `graduates[].name`、`url` | 正式研究科或学府名及对应的学校官方 HTTPS 招生页。检查页面标题、修士层级、年度和改组公告，避免链接落到博士后期或错误页。 |
| `graduates[].programs` | 每个字符串在详情中显示一段。保持专攻、课程和分野的上下级关系。九工大生命体工学研究科沿用 2026 年改组后的名称。 |
| `graduates[].keywords` | 中文专业关键词，用于检索。例如“机器人”能匹配日文的「ロボット」。不会作为考试科目显示。 |

选取信息、软件、网络、人工智能、电气电子、通信、控制、机器人、机械、航空航天等方向。混合研究科逐个核对培养方向。沿用既有筛选约定，跳过医学、化学、药学、土木、建筑、社会学、纯数学、纯物理、环境学、教育学、人文学、船舶和天文学。应用物理、材料和信息数理按实际培养目标判断。维护时在[来源记录](school-hub.md#仅收录院校资料的学校)补核对日期和依据。

## 从源文件到页面

1. [学校索引生成器](../scripts/build-school-index.cjs)先按考试范围学校归并原卷和校区，再追加基础资料。遇到重复 ID 或未知地区会报错。它为基础资料生成 `profileOnly: true`，把研究科、专业、地点、关键词及“招生入口”合成 `search`。考试和原卷数量为零，校区列表为空。不要在 JSON 手填这些派生字段。
2. [院校页](../school-hub.js)读取生成的 `school-hub-data.js`。目录按地区过滤，搜索词按空格拆分且须全部命中。详情走 `renderProfile`，直接显示官网链接，避免生成空的考试、原卷和地图入口。[首页](../index.html)与[考试范围页](../exam-scope.html)通过 [q=招生入口](../schools.html?q=招生入口) 找到这一批资料。改这个词时要同步核查两处链接。
3. [搜索生成器](../scripts/build-search-index.cjs)把基础资料写成 `data/search-index.json` 的学校结果。逐题搜索另读 `data/search-questions.json`，生成时排除基础资料对旧校简称的影响。例如增加九工大后，原有“九州”题目检索仍指向九州大学。
4. [书桌](../targets.js)从同一个学校索引填充目标校。基础资料卡保留日期、备注和招生入口，隐藏练习进度与题库链接。目标记录由 [targets-core.js](../targets-core.js) 按学校 ID 持久化到 `japan-study-journal:targets:v1`。横向对比另从考试记录中选校，仅有基础资料的目标会被过滤。

## 增补、迁移与验收

- 加校或删校后核对首页、考试范围提示、README、院校文档的数字和校名。同步调整测试中的学校总数、官网域名和研究科数量，保留原有断言。仅改专业时无需改校数。
- 升级到正式考试范围时，在同一提交中从基础资料移出该校，并在考试数据里沿用原 ID、名称和必要别名。根据官方资料补齐来源域名与记录。标准详情从考试记录、原卷和地图计算，原来的 `programs`、`keywords`、地区和直链不会自动继承。检查尚未覆盖的方向、检索别名、地区筛选与已有书桌目标，避免迁移时丢失可用信息。
- 按顺序生成，第二步依赖第一步。检查生成差异。修改 JS 后更新 HTML 的缓存参数，尤其是 `schools.html` 与 `desk.html` 中的 `school-hub-data.js`。

```sh
node scripts/build-school-index.cjs
node scripts/build-search-index.cjs
node scripts/build-school-index.cjs --check
node scripts/build-search-index.cjs --check
node --test tests/school-hub.test.cjs tests/search.test.cjs tests/targets.test.cjs
node tests/school-hub.browser.cjs
node tests/search.browser.cjs
node tests/targets.browser.cjs
```

以上用于定位问题，提交前仍按 [AGENTS.md](../AGENTS.md) 与 [CI](../.github/workflows/study-room-check.yml) 执行完整检查。

用 [关关同立](../schools.html?q=关关同立) 检查四校，用 [中国地方](../schools.html?region=chugoku) 检查广岛大学。搜索“九工大 机器人”应能进入九工大并看到三个官方入口。在书桌新增目标、刷新、进入详情、返回目录，确认筛选与记录正常。检查 390px 手机端和桌面布局。参考[桌面目录截图](screenshots/new-schools.png)与[手机详情截图](screenshots/kyutech-mobile.png)。
