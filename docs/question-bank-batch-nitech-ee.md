# 名古屋工业大学电气电子逐题与报告

[报告](../report.html?school=nitech) · [原卷来源](past-paper-imports.md) · [募集要项](exam-scope-data.md#名古屋工业大学nitech) · [题图发布](question-images-deployment.md)

名工大用 nitech，名大用 nagoya。37 份 PDF 合计 1,009 页，按目录年度及选拔建立 44 个入口。141 道练习题、1,187 个评分项按入口计，同题在两种选拔中各自定位、各自保存进度。填空及连续推导按原卷设问分组。合册仅选录可辨认的相关科目，不能把每张 PDF 都作为完整 EE 卷计算。

| 年度与卷型 | 大题 | 评分项 | 卷面依据与边界 |
|---|---:|---:|---|
| 2020–27 一般 | 32 | 263 | 控制、电路、电磁学、电子回路四题全答，按各年封面及题号定位 |
| 2021–27 私费留学生 | 14 | 152 | 电路、电磁学两题全答。可与一般卷同题，使用第二个封面和本卷页码 |
| 2017–19 合册 | 12 | 112 | 问题 14–17，电气与电子回路合题 |
| 2008–16 合册 | 53 | 424 | 问题 1、2、11–13、19，2015 缺数学。整卷入口可能指向中段电路页 |
| 2004–07 合册 | 17 | 153 | 问题 11–14 及 2004 年问题 22，保留 2004、2005 勘误 |
| 1991–2003 电气磁气学 | 13 | 83 | 单科扫描件按整张题面提供入口，部分年度仅有目录依据 |

## 生成和校验

- 从 assets/past-papers/nitech-ee-import-manifest.json 和 past-papers-data.js 核对原件、卷型及 PDF 页码。按 data/question-manifests/nitech-ee-*.json 生成 assets/question-bank 下的 paper.json 和 PNG。2018、2019 使用 remove_rotation 内存去旋转后取框，保持视觉方向和源文件哈希。将 papers-2 的 nitech 目录设为 QUESTION_PDF_CACHE，用题库技能的 build_question_assets.py 对每份清单执行 --check。
- data/topics/overrides.json 维护人工标签，data/difficulty/ratings.json 记录小问、半分档难度和理由。题内选答按[评分规则](difficulty-rubric.md)计算。仅 15 份能确定全答结构的卷有整卷估分。2027 时长和专业总分来自两份募集要项，不反推单题配分或往年时长。
- report-nitech.js 按卷 ID、年度划分六组，report.js 复用统计、详情及对比链接。全部分列仍独立计算，分组年份不作为正式改革年份。选答的分布包括所有备选小问。2026 私费电磁学问题 10 对应 PDF 第 22–24 页，可用于验证跨页。相邻年份通过 question-bank.js 限定卷型。
- 按 AGENTS.md 重建六项索引并执行检查。运行 node --test tests/nitech*.test.cjs，再跑全量测试。桌面与手机验证六组和全部分列、年份折叠、考点展开、进入逐题和跨年对比。发布依赖独立题图仓库，先核对 263 张图的清单及在线文件再发布主站。
