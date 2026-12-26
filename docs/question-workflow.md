# 从原卷到逐题、考点、对比与报告

[功能索引](feature-index.md) · [原卷导入](past-paper-imports.md) · [逐题格式](question-bank.md) · [评分准则](difficulty-rubric.md) · [题图发布](question-images-deployment.md)

## 先找正确的标识

| 对象 | 代码里的位置 | 常见误判 |
| --- | --- | --- |
| 原卷和文件 | [past-papers-data.js](../past-papers-data.js) 的原卷记录与 `files[].sha256` | 一组可能包含多个 PDF，一份 PDF 也可能覆盖多年。 |
| 逐题卷 | [question-bank-index.json](../question-bank-index.json) 的卷 ID、`data` 路径及对应的 `paper.json` | 旧名、分册与合卷不能只靠标题对应。检查 `source`、`yearBasis` 与来源文件。 |
| 考点行 | [topic-index.json](../data/topics/topic-index.json) 的 `questions`，`p` 指卷，`q` 指题目，`k` 是考点 ID 列表 | 一题多标签。各考点题数相加会重复计算综合题。 |
| 评分 | [ratings.json](../data/difficulty/ratings.json) 和 [question-difficulty.js](../question-difficulty.js) | 区分题目分、小问分、整卷分与未评分。先核对分册映射和选答条件。 |

## 收录进度与原卷完成状态

[收录进度生成器](../scripts/build-coverage.cjs) 从地图大学表取校名，原卷按 `paperYear` 计组。逐题按清单读取每份 `paper.json`，按 `source.schoolId` 归校，用「学校 + 来源哈希」核对该校目录已收录原卷，再按 `source.year` 计分册，累加清单的 `questionCount`。实施年和入学年度混用时页面显示混合口径。

东科大 1990–1998 年共用同一 PDF，不能从哈希反推单一年份。遇到数量不符，先查同一哈希是否在多条记录中出现。九州大学与上智大学 2025 年度目录也登记了同字节的 PDF，因此不能只凭哈希判断学校。来源文件不在 `schoolId` 对应学校的目录时，生成器会报错。不能手改 [coverage.json](../data/coverage.json) 或为修复统计改动原始文件哈希。

[过去问页面](../past-papers.js)通过 [paper-set-completion.js](../paper-set-completion.js) 与刷题页共享整卷 `completed` 状态。该状态写入 `japan-study-journal:practice:v1`。逐题完成由 [question-bank.js](../question-bank.js) 读取新旧逐题存储。整卷做完不自动勾选所有小题。题库收录进度是静态资料统计，个人打卡不改变收录进度。

## 知识点与历年真题对比

- [taxonomy.json](../data/topics/taxonomy.json) 定义科目和考点，[topic-classify.cjs](../scripts/topic-classify.cjs) 自动归类，[overrides.json](../data/topics/overrides.json) 保存有理由的人工修正。看原题核对，保留 `note`。执行 `node scripts/build-topic-index.cjs`，一起检查索引与 [topic-review.md](topic-review.md)，再重建搜索。
- [topics-core.js](../topics-core.js) 的 `queue` 按科目或考点、学校、排序建立队列。`list` 再用完成或收藏状态筛选。状态只影响列表，避免完成一题后下一题的位置随之变化。`practiceURL` 传递上下文，逐题页据此定位前后题。
- [topics.js](../topics.js) 将对比选择暂存于当前标签页的 `sessionStorage`，键为 `japan-study-journal:compare-pick`。[compare.js](../compare.js) 从 `compare.html?q=题目ID1,题目ID2` 读取题目，校验格式、去重、最多取三题，可带 `topic` 和 `school`。多校对比使用招生记录 ID，见[多校对比说明](targets-compare.md)。
- 图片缺失时先由卷 ID 找清单路径，核对题图、共通说明和外部题图地址。遇到 PDF 正常而 PNG 失败，按[题图发布流程](question-images-deployment.md)检查两个仓库的发布顺序。

## 修考报告的计算与分校入口

[report.html](../report.html) 载入公共核心、分校脚本和 [report.js](../report.js)。从 `school`、`major`、`choice`、`period`、`span` 定位当前视图。先查 `render` 是否进入分校分支，再跟踪 [report-core.js](../report-core.js) 的 `analyze` 和对应学校函数。不能假定所有学校共用同一套年份与选考逻辑。

| 学校 | 首先查看 |
| --- | --- |
| 东京科学大学、早稻田大学、东京理科大学 | [东科 EE](../report-ee.js)、[历史制度](../report-ee-history.js)、[早大 EPS](../report-eps.js)、[理科大](../report-tus.js) |
| 东京大学、大阪大学、九州大学 | [东大](../report-utokyo.js)、[大阪](../report-osaka.js)、[九州](../report-kyushu.js) |
| 东北大学、神户大学、电气通信大学 | [东北](../report-tohoku.js)、[神户](../report-kobe.js)、[电通](../report-uec.js) |
| 北海道大学、上智大学、庆应义塾大学 | [北海道](../report-hokkaido.js)、[上智](../report-sophia.js)、[庆应](../report-keio.js) |
| 名古屋工业大学 | [名工大电气电子](../report-nitech.js) · [六组统计口径](question-bank-batch-nitech-ee.md) |
| 名古屋大学 | [名大电气系](../report-nagoya.js) |

公共逻辑按研究科、专攻、方向和年份口径区分项目。常规近五年取最新年份向前的日历区间，缺考年不补零；东科合看和各校制度切换要查专用逻辑。多校对比的“最近五个收录年”有不同含义。公共 `stats` 只对有限数值的题目分求均值，年份去重，个人完成数另算。小问分布要追到各校的评分明细，不用大题均分补齐缺失小问。

新增年份时核对施考年月、分册、同年不同场次、选拔及改革边界。先查[分校资料与证据](school-hub.md)，再核对跨校 `routes`、选考规则及[时间线](timeline.md)。加入测试覆盖旧制、新制、缺分、选答和没有该组合的年份。切换条件后逐项核对年份、题目数、展开列表、难题实例、图例及跳转。个人进度变化只应影响相应进度统计。

## 局部验证

```sh
node --test tests/coverage.test.cjs tests/topics*.test.cjs tests/report*.test.cjs
node tests/coverage.browser.cjs
node tests/topics.browser.cjs
node tests/question-demo.browser.cjs
node tests/paper-practice.browser.cjs
```

生成器、整站检查和其他浏览器脚本见[功能索引](feature-index.md)。线上 PDF 访问失败时保留错误和目标 URL，区分网络失败、来源丢失与页面筛选问题。
