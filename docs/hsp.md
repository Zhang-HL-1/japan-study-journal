# 高才加分校名单

[名单页面](../hsp.html)收录日本境内的高度人才积分制指定大学特别加算参考校。桌面端从「院校 → 高才加分校」进入，手机端从菜单或院校资料页进入。全站搜索可搜「高才」「永驻」「SGU」。页面只做学校检索，不计算个人积分或判定在留资格。

## 资料范围

2026 年 10 月重建版沿用站方提供的 124 校清单，国立 59 所、公立 14 所、私立及其他 51 所。站方按 1 月版、[10 月变动记录](https://fh-watch.com/changes/1834/)及 SGU 合并去重。录入环境请求下列官方资料及变动记录时网络代理返回 403，未能直接逐校核实。学校类型、代表地区与检索别名供定位，不代表入管厅确认个案资格。旧校名用于检索，不能直接据此判断合并前取得的学位。没有依据时不标记单校入选途径。

- [出入国在留管理厅的大学名单](https://www.moj.go.jp/isa/content/001335478.pdf)
- [文部科学省 SGU 资料](https://www.mext.go.jp/a_menu/koutou/kaikaku/sekaitenkai/1360288.htm)
- [高度人才积分表](https://www.moj.go.jp/isa/content/001447348.pdf#page=3)
- [永住许可指南](https://www.moj.go.jp/isa/10_00279)

## 实现与更新

- 数据源为 [data/hsp.json](../data/hsp.json)，字段依次为中文名 name、日文名 ja、办学类型 type、代表都道府县 pref，另有可选 school 与 aliases。school 必须匹配 school-hub-data.js 的站内学校 ID 和日文名。没有院校资料的学校可正常检索，无需创建空资料页。该清单独立于募集要项、时间线与题库。
- hsp.js 从数据计算分组总数。地区为检索分区，三重归关西。地区、类型、搜索词及有院校资料的限制取交集，写入 URL 的 region、type、q、profiles 参数。仅使用地址栏保存筛选，不写个人记录。示例为 [关东的私立及其他学校](../hsp.html?type=私立及其他&region=关东)。
- 更新时先用当期官方名单及指定条件核对范围、改名和合并，按日文名去重。同步版本说明、数量测试及 hsp.js 中的数据缓存版本，JS、CSS 改动同步 hsp.html 的版本。全站入口在各页导航、schools.html 与 scripts/build-search-index.cjs。调整搜索条目后重建索引并更新 site-search.js 引用版本。
- 按 [AGENTS.md](../AGENTS.md) 运行检查。tests/hsp.test.cjs 核对去重、数量和院校链接，tests/search.test.cjs 核对搜索，tests/site-nav.browser.cjs 验证桌面和手机上的分组、组合筛选、日文和简称、刷新、空结果与清空。
