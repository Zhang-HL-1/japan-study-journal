# 逐题题图发布

完整 PDF 继续由 `japan-study-journal-papers-1`、`japan-study-journal-papers-2` 托管，并在 `data/full-paper-pdf-hosts.json` 登记。主仓库保留逐题裁图的制作源、PNG、题库清单、索引和难度评分，便于本地生成与测试。

[japan-study-journal-question-images](https://github.com/Zhang-HL-1/japan-study-journal-question-images) 托管大阪大学（卷 ID 以 `osaka-` 开头）、东京大学（`utokyo-`）、名古屋大学（`nagoya-`）、名古屋工业大学（`nitech-*`）、东北大学电气系 2017.03–2023.02 补录的 26 册和九州大学电气系 1999–2007 年度补录的 9 卷的发布用 PNG。题图字节、文件名及 `assets/question-bank/<卷 ID>/<题图>.png` 路径与主仓库一致。仓库根目录的 `asset-sha256.json` 列出每张已发布图片的 SHA-256。初始数据与主仓库 `cd96e12` 对应，共 1,107 张。2026-12-22 加入名古屋大学电气系两批共 279 张，合计 1,386 张。名古屋工业大学新增 263 张后共 1,649 张，主站发布目录因此保持在 900 MB 以内。托管范围由 `scripts/stage-pages.cjs` 的 `hostedPath` 决定，新增学校时同时改这里、`tests/stage-pages.test.cjs` 和本页。其他学校的题图随主站发布。

[主站发布工作流](../.github/workflows/pages.yml) 从当前 Git 提交生成独立的发布目录。它仅在副本中把对应的题图地址换成独立题图站点的地址，并移出这批 PNG。逐题页面、题号、资源哈希及浏览器记录键保持原值。主站上传前校验题图哈希清单，超过 900 MB 时中止。

发布副本还移除 `docs/screenshots/` 直接目录中的 PNG。这些是 PR 和开发说明截图，仅保留在 Git 中。文档和 PR 应使用仓库链接。原题图、网站插图及 PDF 不受此规则影响。

## 首次启用

1. 在[题图仓库的 Pages 设置](https://github.com/Zhang-HL-1/japan-study-journal-question-images/settings/pages) 选 **Deploy from a branch**、`main`、`/ (root)`。
2. 确认[公开的题图哈希清单](https://zhang-hl-1.github.io/japan-study-journal-question-images/asset-sha256.json)与至少一张题图可直接访问。
3. 发布工作流合并到主仓库后，在[主仓库的 Pages 设置](https://github.com/Zhang-HL-1/japan-study-journal/settings/pages)将 Source 改为 **GitHub Actions**。在 Actions 运行 **Publish website to Pages** 的 `main` 版本。
4. 打开主站的逐题深链，确认大阪大学、东京大学、名古屋大学、名古屋工业大学题图可加载，并检查部署目标提交包含电通基盘的最新更新。

## 后续添加或重建题图

1. 在主仓库按原 PDF 制作和校对，沿用现有题目 ID。
2. 属于外部托管范围的 PNG 按同一路径同步到题图仓库，更新 `asset-sha256.json` 的对应条目。保留已发布路径，避免之前的站点版本失去题图。
3. 等题图仓库 Pages 发布后，再发布主仓库。只有清单上的哈希与主仓库中的原样 PNG 一致，主站才会继续部署。
