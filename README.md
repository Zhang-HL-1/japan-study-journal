# 留日手记

日本理工科大学院修考备考网站。查阅募集要项和历年真题，按院校或知识点练习，记录自己的备考进度。

**[进入网站](https://zhang-hl-1.github.io/japan-study-journal/)** · [院校资料](https://zhang-hl-1.github.io/japan-study-journal/schools.html) · [修考分析报告](https://zhang-hl-1.github.io/japan-study-journal/report.html) · [练习室](https://zhang-hl-1.github.io/japan-study-journal/practice.html) · [我的书桌](https://zhang-hl-1.github.io/japan-study-journal/desk.html)

## 从哪里开始

| 我想做什么 | 入口 | 可以查到什么 |
| --- | --- | --- |
| 确定报考方向 | [大学院地图](https://zhang-hl-1.github.io/japan-study-journal/campus-map.html) | 按地区、学校和研究科找校区及研究基地 |
| 比较目标校 | [多校横向对比](https://zhang-hl-1.github.io/japan-study-journal/targets-compare.html) | 选择 2–4 校的专攻和选拔，核对考试要求，按真题年份覆盖率生成共同考点题单，比较[选考组合](https://zhang-hl-1.github.io/japan-study-journal/targets-compare.html?view=plans) |
| 查询高才加分校 | [高才加分校名单](https://zhang-hl-1.github.io/japan-study-journal/hsp.html) | 日本境内参考名单，按中日文校名、简称、地区和办学类型筛选 |
| 确认考哪些科目 | [考试科目与范围](https://zhang-hl-1.github.io/japan-study-journal/exam-scope.html) | 选拔方式、适用年度、官方日文原文及 PDF 出处 |
| 看收录到哪一年 | [题库收录进度](https://zhang-hl-1.github.io/japan-study-journal/coverage.html) | 各校每年是已拆题、仅有原卷还是未收录 |
| 找一份历年试卷 | [过去问题库](https://zhang-hl-1.github.io/japan-study-journal/past-papers.html) | 按院校、专攻和年份查看或下载原卷 |
| 了解出题倾向 | [修考分析报告](https://zhang-hl-1.github.io/japan-study-journal/report.html) | 查看考点出现频率、历年难度和已练题数，展开考点可对比跨年真题 |
| 开始做题 | [整卷与逐题练习](https://zhang-hl-1.github.io/japan-study-journal/drill.html) · [按知识点练](https://zhang-hl-1.github.io/japan-study-journal/topics.html) | 练一套卷，或把不同学校、不同年份的同类题放在一起练 |
| 核对练习册答案 | [答案书架](https://zhang-hl-1.github.io/japan-study-journal/answers.html) | 按书名和题号定位答案页 |

**试一试**　打开[东京科学大学电气电子系报告](https://zhang-hl-1.github.io/japan-study-journal/report.html?school=science-tokyo)，选择「电气回路」，展开一个高频考点，点击题目进入逐题练习。

其他报告直达　[东京大学](https://zhang-hl-1.github.io/japan-study-journal/report.html?school=utokyo) · [早稻田大学](https://zhang-hl-1.github.io/japan-study-journal/report.html?school=waseda) · [东京理科大学](https://zhang-hl-1.github.io/japan-study-journal/report.html?school=tus)

## 收录范围

截至 2026 年 12 月 20 日，按仓库中的资料和题库索引统计。

| 内容 | 覆盖范围 |
| --- | --- |
| 院校与考试资料 | 32 所大学，其中 24 所有考试范围（1,082 条），另 8 所提供专业与官方招生入口。校区地图收录 56 处地点 |
| 整卷练习 | 14 所大学，1,002 组原卷练习 |
| 逐题练习 | 12 所大学，401 份逐题卷，2,491 个练习条目 |
| 知识点 | 13 个科目，65 个知识点 |

同一场考试可能同时提供整卷和逐题练习，两类数量不能相加。修考报告只统计已拆题的资料。考点频率按实际有题的年份计算，难度为[本站估算](docs/difficulty-rubric.md)。

> 报考前请核对目标入学年度及选拔方式，以大学最新发布的募集要项为准。真题年份可能是考试实施年或入学年度，具体口径见各校报告。

数据检查结果见[题库与链接审计](docs/bank-audit.md)。

## 保存进度

[我的书桌](https://zhang-hl-1.github.io/japan-study-journal/desk.html)可以收藏资料、设置目标学校和考试倒计时。整卷与逐题的完成状态分开记录，默认保存在当前浏览器。

换设备或清理浏览器数据前，请先备份。可选的 [GitHub Gist 同步](docs/cross-device-sync.md)覆盖书桌收藏和整卷练习记录，逐题笔记与完成状态仍保存在本机。

## 本地运行与维护

**[功能与维护索引](docs/feature-index.md)** 按页面查实现、源数据、生成命令和测试。常用专题包括[院校基础资料](docs/school-profiles.md)、[修考时间线](docs/timeline.md)、[横向对比与选考组合](docs/targets-compare.md)、[搜索与导航](docs/search-navigation.md)和[题库与报告](docs/question-workflow.md)。

网站使用原生 HTML、CSS 和 JavaScript。在仓库根目录启动静态服务器即可预览，无需构建。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

打开 [http://127.0.0.1:8000/](http://127.0.0.1:8000/)。部分原卷 PDF 和题图由独立仓库托管。

<details>
<summary>维护文档与提交前检查</summary>

| 任务 | 文档 |
| --- | --- |
| 协作与发布 | [仓库协作规则](AGENTS.md) · [GitHub Pages 发布流程](.github/workflows/pages.yml) |
| 更新院校资料 | [考试范围](docs/exam-scope-data.md) · [校区地图](docs/campus-map-data.md) · [院校汇总与报告](docs/school-hub.md) |
| 整理真题 | [原卷导入](docs/past-paper-imports.md) · [逐题题库规范](docs/question-bank.md) · [拆题流程](skills/past-paper-to-questions/SKILL.md) · [题图发布](docs/question-images-deployment.md) |
| 维护练习与分析 | [练习题录入与判题](docs/practice-authoring.md) · [知识点核对表](docs/topic-review.md) · [难度评分准则](docs/difficulty-rubric.md) |
| 学习记录 | [个人书桌](docs/personal-study-desk.md) · [跨设备同步](docs/cross-device-sync.md) |
| 查阅历史 | [分校收录记录](docs/collection-history.md) · [导航与回滚](docs/navigation-and-rollback.md) · [视觉版本与备份](docs/visual-redesign.md) |

使用 Node.js 22 运行索引检查和单元测试。

```sh
node scripts/build-school-index.cjs --check
node scripts/build-paper-practice.cjs --check
node scripts/build-question-collections.cjs --check
node scripts/build-topic-index.cjs --check
node scripts/build-search-index.cjs --check
node scripts/build-coverage.cjs --check
node --test tests/*.test.cjs
```

浏览器测试使用 Playwright，安装步骤和测试清单见 [Study room checks](.github/workflows/study-room-check.yml)。合并到 `main` 后，GitHub Actions 自动部署到 GitHub Pages。

</details>
