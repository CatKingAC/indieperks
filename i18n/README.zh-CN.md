<div align="center">

<a href="https://indieperks.dev"><img src="../.github/assets/logo.svg" alt="IndiePerks" width="560"></a>

### 独立开发者真正拿得到的云额度、创业项目和免费档。每天对照官方页面核实。

[English](../README.md) · **简体中文** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md)

[![Website](https://img.shields.io/badge/website-indieperks.dev-3ef0a0?style=flat-square&labelColor=0a0b0d)](https://indieperks.dev)
[![Daily watch](https://img.shields.io/github/actions/workflow/status/CatKingAC/indieperks/watch.yml?label=daily%20watch&style=flat-square&labelColor=0a0b0d)](https://github.com/CatKingAC/indieperks/actions/workflows/watch.yml)
[![Offers](https://img.shields.io/badge/offers-46-5cc8ff?style=flat-square&labelColor=0a0b0d)](../data/offers)
[![Code: MIT](https://img.shields.io/badge/code-MIT-8a93a1?style=flat-square&labelColor=0a0b0d)](../LICENSE)
[![Data: CC BY 4.0](https://img.shields.io/badge/data-CC%20BY%204.0-8a93a1?style=flat-square&labelColor=0a0b0d)](../data/LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-3ef0a0?style=flat-square&labelColor=0a0b0d)](#contributing)

[**打开网站 →**](https://indieperks.dev) &nbsp;·&nbsp; [提交你的工具](../CONTRIBUTING.md#community-showcase) &nbsp;·&nbsp; [最近变化](https://indieperks.dev/changes/) &nbsp;·&nbsp; [RSS](https://indieperks.dev/changes.xml) &nbsp;·&nbsp; [JSON API](https://indieperks.dev/data.json) &nbsp;·&nbsp; [报告变化](https://github.com/CatKingAC/indieperks/issues/new/choose)

</div>

> [!NOTE]
> 这是中文翻译，以 [英文版](../README.md) 为准。

---

## 🤔 为什么还要再做一个清单？

网上已经有不少很好的免费档清单。问题是**这类信息几周就会过期**，而且很少告诉你独立开发者真正关心的事。IndiePerks 给每一条回答四个问题：

| | 问题 | 为什么重要 |
|:-:|---|---|
| 🙋 | **我能自己申请吗？** | 很多「最高 10 万美元」的项目需要风投或孵化器推荐。我们只收录自筹团队能自己申请的项目。 |
| 💸 | **超额以后会怎样？** | 请求失败、项目被暂停，还是开始扣钱。这比额度大小更重要。 |
| 📅 | **上次核实是哪天？** | 每条都写明有人读过官方页面的日期，超过 60 天的会标黄。 |
| 🔄 | **最近改了什么？** | 每条都有变更记录，全站有政策变化的 RSS。 |

## ✨ 收录了什么

- **创业额度**：Cloudflare、Google Cloud、AWS Activate、Microsoft、Vercel、Render、Fly.io、Neon、MongoDB、PostHog、Sentry、GitHub、Stripe Atlas、OpenAI、Anthropic 等。
- **长期免费档**：Workers、R2、D1、Vercel Hobby、Netlify、Neon、Supabase、Turso、Firebase、Gemini API、Groq、OpenRouter 等。
- **坑**：商用限制、闲置回收、要不要绑卡、到期规则。
- **已下线**：暂停或关闭的项目，省得你白花一下午去申请。

## 📣 做了给独立开发者用的工具？来这里展示

[社区作品](https://indieperks.dev/zh/showcase/)专门展示独立开发者做给独立开发者用的工具。你也做了一个的话，可以自己提交，免费。

- **谁能提交：** 产品已经上线、能帮独立开发者开发、发布、销售或运营产品的作者。产品要有免费档，或者给独立开发者的折扣。
- **怎么提交：** 开一个 PR，在 [`data/showcase/`](../data/showcase) 下加一个很短的 YAML 文件。有多个产品的话，每个产品单独开一个 PR。
- 每一条都由维护者审核，没有付费展位。

[**提交你的工具（英文说明） →**](../CONTRIBUTING.md#community-showcase) &nbsp;·&nbsp; [看看社区作品](https://indieperks.dev/zh/showcase/)

## ⚙️ 怎么保持新鲜

没人能每周手动重看几十个定价页面。所以枯燥的部分交给机器人，判断交给人。

```mermaid
flowchart LR
    A["⏰ 每日定时<br/>GitHub Actions"] --> B["抓取每个<br/>官方页面"]
    B --> C{"和上次快照<br/>相比有变化？"}
    C -- 否 --> D["✓ 无需处理"]
    C -- 是 --> E["🤖 大模型起草<br/>数据修改"]
    E --> F{"证据原文能在<br/>页面里找到？"}
    F -- 否 --> G["丢弃草稿，<br/>只列原文差异"]
    F -- 是 --> H["应用修改"]
    G --> I["📬 Pull request"]
    H --> I
    I --> J["👀 人工审核<br/>并合并"]
    J --> K["🚀 网站重新部署"]
```

| 任务 | 频率 | 做什么 |
|---|---|---|
| [**每日检测**](../.github/workflows/watch.yml) | 每天 | 把每个官方页面的正文存到 [`snapshots/`](../snapshots)。文字有变化时，大模型起草 YAML 修改，**并且必须引用它依据的原句**。原句在页面里找不到，草稿直接丢弃。无论哪种情况都会开 PR，没有人工审核不会合并。 |
| [**每周雷达**](../.github/workflows/radar.yml) | 每周一 | 扫描 Hacker News 和同类清单的提交记录找新项目，列出 60 天没核实的条目，开成一个 Issue。 |
| [**CI**](../.github/workflows/ci.yml) | 每个 PR | 按格式校验每个 YAML 文件并构建网站。 |

<a id="contributing"></a>
## 🤝 参与贡献

发现过期、写错或者漏掉的？不用写代码。

1. **最简单**：[开一个 Issue](https://github.com/CatKingAC/indieperks/issues/new/choose)，附上官方链接和相关原文。
2. **直接修改**：每条数据是 [`data/offers/`](../data/offers) 里的一个 YAML 文件。复制一个现有文件改好，开 PR 就行，CI 会帮你检查格式。
3. **做了给独立开发者用的工具？** 开 PR 把它加进[社区作品](https://indieperks.dev/zh/showcase/)，要求有免费档或独立开发者折扣。

> [!IMPORTANT]
> **只有一条规则：只认官方来源。** 博客、Reddit 帖子、印象和 AI 的回答都不算。请链接服务商自己的页面并引用原文。

<details>
<summary><b>数据文件长什么样</b></summary>

```yaml
id: cloudflare-startups
name: Cloudflare for Startups
provider: Cloudflare
hq: US                        # ISO country code of the provider's headquarters
# region_limit:               # only when the official page restricts by region
#   kind: no-cn               # no-cn | cn-id | partial
#   note: ...                 # English, plus note_zh in Chinese
kind: credits                 # credits | free-tier
category: hosting             # hosting | database | ai | devtools | email | company
summary: Three tiers ($10K / $100K / $350K); bootstrapped teams can apply for $10K
max_usd: 350000
self_apply: true              # no VC or accelerator referral needed
over_limit: unknown           # stop-no-charge | suspend | stop-no-card | bill-after | paid-upgrade | unknown
details:
  - "$10K tier: bootstrapped, raised under $1M, no minimum funding required"
gotchas:
  - Company email must match the company domain
url: https://www.cloudflare.com/startups/
sources:
  - url: https://www.cloudflare.com/startups/   # the daily watch checks this page
last_verified: 2026-12-08
changes:
  - date: 2026-12-08
    note: Entry tier raised from $5K to $10K; top tier raised to $350K
    note_zh: 入门档从 $5K 提到 $10K，最高档提到 $350K   # optional Chinese for /zh/
# notes:                        # optional first-hand notes from someone who used it; never copied or generated
#   - date: 2026-12-08
#     text: Approved in two days; they asked for a live website
#     by: your-github-handle
zh:                             # optional Simplified Chinese for the /zh/ site
  summary: 三档（$10K / $100K / $350K），没融资也能申请 $10K
```

完整的字段定义在 [`scripts/lib.mjs`](../scripts/lib.mjs)。数据以英文为准，中文翻译放在 `zh` 字段里。
</details>

## 🛠️ 本地运行

```bash
git clone https://github.com/CatKingAC/indieperks && cd indieperks
npm install
npm run validate     # 检查数据
npm run build        # 生成网站到 dist/
npx serve dist       # 在 http://localhost:3000 预览
```

没有框架，也没有数据库：一个几百行的 Node 脚本把 YAML 变成静态 HTML。整个项目跑在免费档上（GitHub Actions + Cloudflare Workers），也算应景。

<details>
<summary><b>目录结构</b></summary>

```
data/offers/        one YAML file per offer
content/blog/       blog posts (Markdown)
snapshots/          text snapshots of official pages, written by the bot
scripts/
  build.mjs         YAML + Markdown → static site
  validate.mjs      schema check (runs in CI)
  watch.mjs         daily page diffing
  propose.mjs       LLM drafts updates, with evidence checks
  radar.mjs         weekly discovery
src/public/         CSS, JS, favicon
src/worker.js       Cloudflare Worker (serves the site, IndexNow pings, cross-posts blog posts to dev.to)
```
</details>

<details>
<summary><b>维护者配置</b></summary>

**部署（Cloudflare Workers）**
1. Cloudflare 后台 → Workers & Pages → Create → Import a repository → 选这个仓库。
2. Build command 填 `npm run build`，Deploy command 填 `npx wrangler deploy`。
3. Worker → Settings → Domains & Routes → 添加 `indieperks.dev`。
4. 可选：添加 Secret `DEVTO_API_KEY`，把标了 `devto: true` 的笔记转发到 dev.to。
5. 可选：用 [Kit](https://kit.com) 发每月邮件。添加 Secret `KIT_API_KEY`，把两个 Kit 表单 id 填进 `scripts/build.mjs` 的 `KIT_FORMS`，再建两个分组（segment），名字叫 `IndiePerks EN` 和 `IndiePerks ZH`。标了 `newsletter: true` 的文章会由每日定时任务按语言各发一次。

**GitHub**
- Settings → Actions → General → 勾选 *Allow GitHub Actions to create and approve pull requests*。
- Settings → Secrets and variables → Actions：
  - Secret `ANTHROPIC_API_KEY`：用 Claude（默认模型 `claude-opus-5-5`，可用变量 `LLM_MODEL` 改）。或者改用：
  - Secret `LLM_API_KEY`：任何 OpenAI 兼容接口（Gemini 和 Groq 都有免费档）
  - Variable `LLM_MODEL`：模型名
  - Variable `LLM_BASE_URL`：可选，默认是 Gemini 的 OpenAI 兼容地址
- 不配大模型也能跑，PR 里只列出原文差异，由人来改数据。
</details>

## ⚠️ 声明

IndiePerks 整理的是官方页面上的公开信息。这些项目经常调整，申请前请务必在官方页面确认。如有赞助会明确标注，且不会影响数据内容和排序。

## 📄 许可

- **代码**：[MIT](../LICENSE)
- **数据和笔记**（`data/`、`content/`）：[CC BY 4.0](../data/LICENSE)，随便用，注明来自 **IndiePerks** 并附链接即可。

<div align="center">

---

由 [@CatKingAC](https://x.com/CatKingAC) 和[贡献者们](https://github.com/CatKingAC/indieperks/graphs/contributors)维护。
如果它帮你省了一个下午，点个 ⭐ 能让更多独立开发者看到。

[![Star History Chart](https://api.star-history.com/svg?repos=CatKingAC/indieperks&type=Date&theme=dark)](https://star-history.com/#CatKingAC/indieperks&Date)

</div>
