# 全站搜索、导航与继续上次

[功能索引](feature-index.md) · [搜索逻辑](../site-search.js) · [索引生成](../scripts/build-search-index.cjs) · [搜索测试](../tests/search.test.cjs)

## 为什么能搜到学校，却搜不到题

普通搜索和逐题组合检索使用两份数据。前者可以包含没有真题的学校，后者只收录逐题索引里实际存在的卷。

| 入口 | 生成过程 | 浏览器行为 |
| --- | --- | --- |
| 普通搜索 | `build` 汇总手工登记的页面、院校、考试范围、原卷、逐题卷与知识点，写入 `data/search-index.json`。每项保存类型、标题、副标题、地址、附加关键词。 | 首次打开时加载。经 [text-normalize.js](../text-normalize.js) 归一化，`prepare` 和 `search` 完成匹配与排序。 |
| 组合检索 | `buildQuestions` 从知识点索引、评分和学校别名生成 `data/search-questions.json`。多分册通过评分的 `paperIds` 关联。题目分数保留一位小数，缺分为 null。 | `wantsQuestions` 检测多词、数字、难度或近年表达后按需加载。`parseFilters` 解析学校、知识点、年份、近年与难度，`filterQuestions` 过滤题目。 |

- “名工大”应命中院校页。“东大 2024 电磁学”应命中逐题。组合查询要求没有剩余无法解释的词，并满足至少两类条件或明确指定难度。单个年份、只含校名的查询不会直接变成逐题筛选。
- “近 N 年”按每校去重后的最近 N 个有题年份计算。难度筛选使用题目分，不使用小问峰值，缺分题不会通过分数条件。
- 添加学校别名时注意简称冲突。逐题简称生成排除基础资料校，并过滤可能成为其他学校名称开头的短词。改动后对比原有学校的搜索结果。

## 新页面与缓存

1. 站点是静态 HTML。各页面维护自己的桌面与移动导航，分组菜单和移动底栏交互见 [site-nav.js](../site-nav.js)。检查新页的当前栏目、相对路径、键盘焦点和手机底栏留白。视觉变量见 [theme.css](../theme.css)。旧版设计背景见[视觉变更记录](visual-redesign.md)。
2. 要让普通搜索找到新页面，在生成器的 `pages` 列表登记网址、标题、说明和别名。新增 HTML 不会自动进入这个列表。检查脚本加载顺序及每个引用处的版本号。
3. 院校变化先生成学校索引，知识点变化先生成考点索引，随后运行 `node scripts/build-search-index.cjs` 和带 `--check` 的同一命令。评分变化也可能影响逐题搜索。检查 `site-search.js` 内的索引路径和版本参数。
4. 用 Ctrl/Cmd + K、斜杠、上下键、回车和 Esc 验证搜索，检查输入框内快捷键与关闭后的焦点。运行 `node --test tests/search.test.cjs`、`node tests/search.browser.cjs`、`node tests/site-nav.browser.cjs` 和 `node tests/navigation.browser.cjs`。

## 继续上次

[resume.js](../resume.js)读写 `japan-study-journal:last-question:v1`。[逐题页](../question-practice.js)保存位置，[首页](../index.html)与[练习室](../practice.html)挂载入口。只在记录时间距当前不超过 24 小时且未被关闭时显示。关闭会记录 `dismissedAt`，之后有更新的访问才会再次显示。

恢复地址包含 `paper` 和 `q`，有考点上下文时还可带 `topic` 和 `school`。它不代表做题完成，也不会替代书桌收藏。排查时分别验证新访问、手动关闭、过期、损坏存储及无效题号。运行 `node --test tests/resume.test.cjs` 与 `node tests/resume.browser.cjs`。
