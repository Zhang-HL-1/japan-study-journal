# 院校资料汇总与分校报告

以学校为入口，把已收录的考试范围、历史原卷、校区资料放在同一页。页面沿用暖白色、衬线标题与卡片风格。

- `schools.html`：32 所学校的目录，支持中文别名与日文名称搜索、按地区筛选。
- `schools.html?school=waseda`：学校汇总、研究科资料入口、校区清单。链接保留实际研究科名称，不做历史名称推测映射。
- `q`、`region`：目录筛选写入网址；打开学校与返回目录保留筛选。快速切校支持浏览器返回。
- 考试范围、过去问、地图提供返回当前院校汇总的入口。

## 数据口径与维护

名古屋工业大学已从基础目录迁入[正式考试范围](exam-scope-data.md#名古屋工业大学nitech)，保留学校 ID 和院校搜索关键词。

### 仅收录院校资料的学校

字段、检索、书桌接入和升级到考试范围的步骤见[院校基础资料维护](school-profiles.md)。

[八校目录](../schools.html?q=招生入口)按修士或博士前期课程展示部分理工方向和官方招生页。地区按学校所在地筛选，不计入校区、考试范围或真题数量。整理完整考试范围时，从 `data/school-profiles.json` 移出该校，沿用学校 ID 以保留书桌目标。更新两个索引及页面统计。

2026-12-20 核对了各研究科招生入口。专攻与课程名称另参照以下校方资料。

- 九州工业大学按[工学府](https://www.kyutech.ac.jp/examination/e-master.html)、[情报工学府](https://www.kyutech.ac.jp/department/joho-kougakuhu.html)与[生命体工学研究科](https://www.lsse.kyutech.ac.jp/departments/features.html)分列，后者采用 [2026 年度改组](https://www.kyutech.ac.jp/department/seimeitai.html)后的专攻名。
- [广岛大学](https://www.hiroshima-u.ac.jp/adse/admission/m_admission)、[京都工艺纤维大学](https://www.kit.ac.jp/test_index/gs_news/graduate-m/)、[东京都立大学](https://www.sd.tmu.ac.jp/entrance/postgraduate.html)分别按项目、专攻和学域列出。都立大按[2027 年招生学域表](https://www.sd.tmu.ac.jp/extra/download.html?d=assets/files/download/nyushi/2027gaibueigo.pdf)采用「電気電子工学域」。
- 关西大学分别查阅[理工](https://www.kansai-u.ac.jp/stem/faculty/gr_sch_index.html)和[综合信息](https://www.kansai-u.ac.jp/Fc_inf/gs/)。关西学院大学见[理工学研究科要项](https://www.kwansei.ac.jp/academics/graduate/admissions/sci-tech/)，同志社大学见[专攻一览](https://www.doshisha.ac.jp/academics/graduate_list/index.html#college09)。
- 立命馆大学的[理工](https://www.ritsumei.ac.jp/gsse/introduce/course.html/)与[信息理工](https://www.ritsumei.ac.jp/gsise/introduce/course/)共用一般招生要项列表，按研究科分别下载。

`school-hub-data.js` 是从现有目录和基础资料生成的约 34 KB 索引，不包含考试原文或 PDF 内容。院校页不加载三个完整目录。
更新 `exam-scope-data.js`、`past-papers-data.js`、`campus-map-data.js` 或 `data/school-profiles.json` 后执行：

```sh
node scripts/build-school-index.cjs
node scripts/build-search-index.cjs
```

CI 通过 `--check` 检查索引与目录同步。一般入试与留学生相关数量可能重叠；原卷按组计数，PDF 按每校唯一 URL 去重。核对日期表示已收录考试条目的日期范围，不代表所有资料已重新核验。

空白覆盖会明确标注。名古屋大学三个研究科的校区对应缺口继续保留；历史原卷中独有的研究科名称不与当前名称自动合并。

## 备份与回滚

本阶段开始前的完整远程备份：`backup/pre-school-hub-20261021`。
提交：`ac1f83793b3bfcbf8c37b501bb962c5e6fa95854`，即第一阶段已发布版本。

不满意时，优先 Revert 第二阶段的合并提交，保留后续独立添加的资料；不要强制重置 main。
第一阶段之前的备份 `backup/pre-navigation-redesign-20261021` 仍保留。

## 关联功能

收藏、目标校与倒计时见[我的书桌](personal-study-desk.md)。逐题访问位置见[继续上次](search-navigation.md#继续上次)。跨校比较见[选考组合](targets-compare.md)。

## 院校修考分析报告

各校入口、样本统计和测试见[从原卷到报告](question-workflow.md)。

从院校详情或按知识点练入口打开 `report.html?school=utokyo`。报告从逐题索引读取学校、研究科、专攻和年份口径。卷号明确标记 general 或 intl 时分组选拔类型，同一组同年各场合计。新增试卷后运行 `node scripts/build-topic-index.cjs` 更新数据。

近 5 年与近 10 年以当前组最新收录年份为终点。出现频率的分母只包括区间内有逐题数据的年份。难度按已评分练习条目等权平均，不能直接与按选答和配分计算的整卷分比较。报告只读取本机逐题完成状态。

### 东北大学电气系三专攻共用卷

[修考报告](../report.html?school=tohoku) 按实施年月拆分。2024 年 2 月和 8 月属于不同制度，不能按年份截断。新旧合看时各时期分别统计。题号决定选答位置，跨科标签只用于考点统计。分科示例引用原有小问评分理由，年内多场合计时按题计数，考点覆盖按年去重。

| 实施年月 | 场次 | 册 | 大题 | 小问 | 工学研究科卷首 |
| --- | ---: | ---: | ---: | ---: | --- |
| 2024.08–2026.03 | 4 | 4 | 24 | 142 | 基础专门六选三，150 分钟 |
| 2021.03–2024.02 | 7 | 14 | 84 | 394 | 两册各六选二，各 60 分钟 |
| 2017–2020 | 8 | 16 | 96 | 514 | 每册六题，缺封面 |
| 2009–2016 | 16 | 32 | 208 | 968 | 缺封面 |
| 2005–2008 | 8 | 16 | 104 | 465 | 基础六选二、专门七选二，各 120 分钟，2005.02 时长未标 |
| 2003.09、2004.09 | 2 | 4 | 26 | 117 | 缺封面 |

[2017.03–2023.02 补录核对](tohoku-csee.md)。依据各场 paper.json 共用说明、题图和 ratings.json 的 selection，参见[近期拆卷核对](question-bank-batch-tohoku-ee-2023-2026.md)。[2027 年 4 月一般选拔要项第 15 页](https://www.eng.tohoku.ac.jp/media/files/pdf/admission/grad/1_m1_r0904.pdf#page=15)用于核对现行制度。新增场次时先核对工学研究科封面、实际题号及选答范围，再更新 report-tohoku.js 的时期边界、分析和 tests/report-tohoku.test.cjs。

### 神户大学电气电子工学专攻

[修考报告](../report.html?school=kobe) 按入学年度归档。2025 年度起，电磁气学只在电子物理方向必答。2021、2022、2024 的第一志望分野表与 2025、2026 的分流规则分别取自各年一般入试要项，来源和卷内选答见 ratings.json 对应场次的 selection。[2027 年一般入试要项](https://www.eng.kobe-u.ac.jp/wp-content/uploads/2026/05/master_eng_ippan_2027.pdf#page=14)第 14–15 页用于核对现行科目、配分、时间，不据此补历史规则。

| 入学年度 | 分册 | 大题 | 已评分小问 | 说明 |
| --- | ---: | ---: | ---: | --- |
| 2025、2026 | 18 | 41 | 220 | 电子物理全答、电子信息四选三。评分权重中的重复路线只展示一次 |
| 2021、2022、2024 | 27 | 72 | 272 | 分野限定三选二，共八组。2021 电磁第 2 题无评分，保留在知识点与题量统计中 |
| 2007–2009、2013–2015、2019、2020 | 52 | 122 | 611 | 工学研究科分册，缺跨科规则。[神户补科说明](kobe-csee.md) |
| 2002–2005 | 21 | 57 | 175 | 自然科学研究科分册。2004 电力·机器跨册选三，以原卷题号区分 |

report-kobe.js 的组合按评分数据中的科目 ID 判定，不能按知识点推算。历年表比较单科，分布统计大题下所有已评分小问（含回路 B 的备选设问）。新增年度需核对第一志望领域、卷内规则和各题评分，更新时期、组合与 tests/report-kobe.test.cjs 中的覆盖检查。

### 电气通信大学 · 基盤理工学専攻

`report.html?school=uec` 统计 2019–2025 实施年的七套专业卷。按原题编号分 I、II 组，`report-uec.js` 校验 `choice` 中的科目 ID。空选看全库，一至三科用于对比，四科须含 I 组。按评分数据中的原卷科目筛选后再统计跨科标签，四科等权，小问分布按实际问数。全库均分不等同于 315 种组合的平均分。最新配分见[2027 年 4 月一般选拔要项](https://www.uec.ac.jp/education/graduate/admission/pdf/ie-p-gene-itn_2027.pdf#page=16)，不倒推旧卷配分。

### 北海道大学 · 情報エレクトロニクスコース

`report.html?school=hokkaido` 按入学年度、分册和题号筛选。2019、2022、2023、2024 两册的选题结构与[2027 年 4 月一般选拔](https://www.ist.hokudai.ac.jp/examinfo/files/R09_Apr_master_Adm_Jp.pdf#page=10)一致。旧卷中 2012、2016 的第二册同为五选二，2016 缺第一册。2005 允许同一科选多题，按题号单列。参数 `period` 控制可见时期，`a` 至 `f` 分别记录六个分册区块的选题。跨制度对照只链接当前选中的原题，不汇总不同卷的分数。难题线为 6 分，2022 第二册数字回路有两问达到 6.5 分。[双册来源、题内选答和评分复核](hokkaido-csee.md)。

### 上智大学 · 理工学専攻

`report.html?school=sophia` 按出愿时选择的理工基础题群分开统计。电气电子七题全答卷只有 2016–2018 入学年度 9 月场，六题全答卷为 2025、2026 入学年度两场。缺卷期间不推定改制年份。信息学用 `period=info` 查看 2025 入学年度两个场次，`choice` 为逗号分隔的题号，最多五个。频率按入学年度和分卷分别去重。同一年度的 9 月场在前一年实施，2 月场在入学当年实施。两题群只比较共同收录的 2025 年度。出愿七选一与卷内七选五是两层规则，现行出愿科目见[2027 年一般入试要项第 4 页](https://adm.sophia.ac.jp/assets/uploads/sites/2/2026/04/9_rikougakukenkyuuka_2027.pdf#page=4)。

### 庆应义塾大学 · I 電気電子工学

`report.html?school=keio` 以 8 月实施年为准。`period=new` 对应 2022–2024 数学卷，`period=old` 对应 2021 小论文卷，默认 `all` 分组展示。I1–I4 都要答，仅 2021 I4 内部三选二。未选择时展示卷面三问、按合法组合均值计算大题分；`choice=12`、`13`、`23` 在内存副本中筛选小问和知识点，保留 I4 原题 ID。每个考点按大题计次，用一个代表小问链接到原题。旧卷字母 I 不沿用至[2026 年 8 月要项第 18–19 页](https://www.keio.ac.jp/files/eabf02ff6d7086df662f583a7517435fc1fa8511d4b8709b5b64da204ac26a09#page=18)的 H 電気情報工学。

### 名古屋大学 · 電気工学・電子工学・情報・通信工学専攻

`report.html?school=nagoya` 按入学年度统计三专攻共用卷，共 21 年、246 道大题。`report-core.js` 以 `combinedNagoya` 合并 `nagoya-ee-YYYY`，2012–2017 年度的电子信息系统专攻也归在一起。外国人留学生卷 `nagoya-ee-foreign-2025` 只有基础科目，不并入，报告内单独给出链接。

| 入学年度 | 基础 | 专业 | 选题规则 | 整卷分 |
| --- | ---: | ---: | --- | --- |
| 2026 | 未收录 | 6 | 专业六选三，問題1・3・5最多两题 | 不给 |
| 2014–2020、2022、2023、2025 | 5 | 6 | 基础五选三，专业六选三，問題2・3・5最多两题 | 有 |
| 2012、2013 | 6 | 6 | 两科各六选三，不限组合 | 有 |
| 2009–2011 | 6 | 6 | 原件无封面，未核实 | 不给 |
| 2004–2008 | 6 | 8 | 原件无封面，未核实 | 不给 |

受限的三题在各年都是电气回路、电子回路、逻辑回路，2026 年度只是题号调换。`report-nagoya.js` 的 `order` 逐年登记题位，2006、2012 年度的基础卷和 2026 年度的专业卷与相邻年份不同，不能按固定题号推断科目。`combinations` 给出基础 10 种、专业 19 种合法组合，`compare` 先算每年三题均分，再按年份等权平均，缺题的年份不计。

网址参数 `period` 取 `new`（2014 年度起）、`old`（2013 年度及以前）或 `all`。`new-basic`、`new-special`、`old-basic`、`old-special` 记录单科或逗号分隔的三题组合，`none` 表示隐藏该科目。现行规则见[专攻案内第 3 页](https://www.nuee.nagoya-u.ac.jp/g_admission/files/2027admission.pdf#page=3)。补入 2021、2024 年度时，先核对封面规则和每题科目，再更新 `periods`、`order`、分科说明、`choice-plans.js` 的年份白名单和 `tests/report-nagoya.test.cjs`。

### 多校横向对比

从书桌、院校资料或修考报告进入 `targets-compare.html`。只读书桌目标，按学校预选有逐题的招生记录，未设置时展示三校示例。每校选一条具体的招生记录。网址中的 `records` 为有序记录 ID，`span` 为各校独立的最近收录年数，`group` 为上智题群，`view`、`show`、`topic`、`todo`、`limit` 控制展示。网址不包含书桌备注、日期或个人练习记录。

- 招生表沿用考试范围分类；“列出”只表示原文命中。必答和选答标记按具体记录核对，不能从标签推断。往年科目单独标注。维护招生年度时同时复核 `targets-compare-core.js` 的规则与关联试卷。
- 仅明确关联的招生记录可进入真题交集。按题库 ID 区分理科大两研究科与入试类型、神户分流后的共同卷和分野卷。上智按出愿题群筛选，领域不绑定同名题群。资料未匹配、样本缺失时不缩小交集的学校数。
- 计算按知识点 ID 去重，覆盖率分母为本校样本中有题的不同年份。共同考点按各校最低覆盖率降序，再按各校等权平均覆盖率降序。默认样本可能包括选答题及旧制题。限定制度或计算实际组合时见[多校对比和选考实现](targets-compare.md)。出现记录不保证今后命题。
- 题单按考点、校际轮换，同一题按题目 ID 去重，完成状态只读原记录。未建新的存储键。

## 九州大学电气系旧卷

[1999–2007 年度逐题补录](kyushu-csee.md)记录两层选科、专攻差异、英文原题与勘误、评分抽查和报告筛选。与 2008 年度分开核算。
