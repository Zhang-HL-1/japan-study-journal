# 协作规则（给所有在本仓库工作的 AI）

接手前按 [功能与维护索引](docs/feature-index.md) 查对应页面、源数据、生成步骤和测试。新增板块或修改功能时，同一 PR 新增或更新对应专题说明，并在索引登记入口。写清实现方式、数据依据、影响范围与验证方法，方便下一位维护者复现。

这个仓库由多个 AI 共同维护（ChatGPT、grokbot、DeepSeek、Cursor、Claude 等），主人是 **Zhang-HL-1**。动手前先读完本文件。规则与主人在对话里的明确指示冲突时，以主人的指示为准。

网站是「留日手记」：日本大学院修考备考站。纯静态 GitHub Pages，没有构建步骤，HTML/CSS/JS 直接上线。

## 绝对不做

- **不直接推送到 `main`**。所有改动走分支 + PR。
- **不自己合并 PR**。只有主人明确说「合并」才合并；CI 没有通过、或被取消时不合并。
- **不 force-push、不删除分支、不改写别人的提交历史**。旧 PR 不再需要时：核对内容、在 PR 上留言说明，然后只关闭 PR，分支保留。
- **不改用户存储格式**。以下 localStorage 键名和结构只能向后兼容地扩展（加可选字段），不能改名、删字段或改含义：
  - `japan-study-journal:practice:v1`（整卷练习记录）
  - `japan-study-journal:question-practice:v1`（逐题记录）、`japan-study-journal:question-demo:v1`（旧逐题记录，须继续兼容读取）
  - `japan-study-journal:desk:v1`（书桌收藏）
  - `japan-study-journal:last-question:v1`（继续上次）
  - Gist 同步的数据格式（见 `docs/cross-device-sync.md`）
- **不改原题数据**：`assets/question-bank/**`（paper.json 与裁图）、过去问目录数据、PDF 哈希。拆题流程见 `skills/past-paper-to-questions/SKILL.md`。
- **数据仓库只读**：整卷 PDF 存放在 `Zhang-HL-1/japan-study-journal-papers-1`、`-papers-2`，按 `<学校>/<sha256>.pdf` 存放，由 `data/full-paper-pdf-hosts.json` 登记。不在里面删除或改名文件（改名即断链）。
- **题图发布仓库**：`Zhang-HL-1/japan-study-journal-question-images` 存放大阪大学（`osaka-*`）、东京大学（`utokyo-*`）、名古屋大学（`nagoya-*`）、名古屋工业大学（`nitech-*`）、东北大学电气系 2017.03–2023.02 补录的 26 册和九州大学电气系 1999–2007 年度补录的 9 卷逐题练习发布用的原样 PNG。主仓库仍负责逐题清单、裁图生成、索引及难度。更新这些题图时，先发布外部题图和哈希清单，再发布主站。见[题图发布说明](docs/question-images-deployment.md)。
- **不写密钥**：令牌、密码不进仓库，也不进 PR 描述。

## 工作方式

- 分支名用 `<你的名字>/<主题>`，例如 `claude/topic-links`、`grok/topic-tohoku-2010-2012`，从最新的 `main` 拉出。
- 大改动（全站样式、数据迁移）之前，先推一个备份分支 `backup/pre-<主题>-<YYYYMMDD>`。
- PR 描述用中文，写清：做了什么、没动什么（尤其是存储格式和原题数据）、怎么验证的、截图（界面改动时）。多个相互依赖的 PR 要写明合并顺序。
- 改了 CSS/JS 后，同步更新 HTML 里引用处的 `?v=` 版本号，避免浏览器用旧缓存。

## 提交前必须通过

```bash
node scripts/build-school-index.cjs --check
node scripts/build-paper-practice.cjs --check
node scripts/build-question-collections.cjs --check
node scripts/build-topic-index.cjs --check
node scripts/build-search-index.cjs --check
node scripts/build-coverage.cjs --check
node --test tests/*.test.cjs
```

浏览器测试（Playwright）：`node tests/<名称>.browser.cjs`，完整列表见 `.github/workflows/study-room-check.yml`。本地若无法访问 `zhang-hl-1.github.io`，`paper-practice`、`study-room` 等依赖线上 PDF 的测试会失败，属于环境问题；以 CI 结果为准，并在 PR 里说明。

**不跳过、不删除、不弱化测试**来让 CI 变绿。测试失败先找根因。

## 生成文件（不要手改）

| 文件 | 生成方式 |
|---|---|
| `data/topics/topic-index.json`、`docs/topic-review.md` | `node scripts/build-topic-index.cjs` |
| `data/search-index.json`、`data/search-questions.json` | `node scripts/build-search-index.cjs`，在学校和考点索引更新后生成 |
| 学校索引、整卷练习数据、题目合集 | 对应的 `scripts/build-*.cjs` |
| `data/coverage.json`（题库收录进度） | `node scripts/build-coverage.cjs`，新增原卷或拆题后重新生成 |

## 知识点分类

- 知识点表：`data/topics/taxonomy.json`（科目与知识点数量以该文件为准）。新增或改名知识点要在 PR 里单独说明理由。
- 自动归类规则在 `scripts/topic-classify.cjs`；逐题人工修正写在 `data/topics/overrides.json`，每条必须有 `note` 说明题目考什么。看图判断，不凭大题名推测。
- 改完运行 `node scripts/build-topic-index.cjs`，一起提交生成的索引和核对表。

## 真题难度评分

- 新增或复核评分前，先读[真题难度评分准则](docs/difficulty-rubric.md)，用已有试题盲评校准。按原卷逐小问评分，保留真实选答规则和配分证据。
- 评分数据写入 `data/difficulty/ratings.json`。PR 记录题目覆盖、评分抽查结果和分歧处理，并说明暂缺整卷分的场次。

## 视觉与交互

- 主题是象牙白 + 陶土橙（类 Claude 风格），颜色、字体等统一用 `theme.css` 里的变量（`--paper`、`--clay`、`--ink` 等）。**不做深色模式**。
- 所有动效都要尊重 `prefers-reduced-motion`。
- 手机宽度（390px）不能出现横向滚动。
- 长列表的测试会统计 DOM 元素个数，不要改成懒加载；需要提速时用 `content-visibility`。
