# IndiePerks

**独立开发者能拿的云额度和免费档，每天自动核对。** → [indieperks.dev](https://indieperks.dev)

Cloudflare、Google、AWS、Vercel、Supabase、各家 AI 平台……每一条都写清楚：

- **能不能自己申请**，还是需要风投或孵化器背书
- **超额以后会怎样**：只停服务、会被暂停，还是开始扣钱
- **哪天核实的**：超过 60 天没核实的会在网站上标黄
- **最近改了什么**：每条都有变更记录，全站有 [RSS](https://indieperks.dev/changes.xml)

## 怎么贡献

发现过期、写错或者有新项目：

1. **最简单**：[开一个 Issue](../../issues/new/choose)，贴上官方链接和原文。
2. **直接改**：每条数据是 [`data/offers/`](data/offers) 下的一个 YAML 文件。改完开 PR，CI 会自动校验格式。

规则只有一条：**只依据官方页面**。第三方博客、印象、AI 回答都不算。

新增一条数据，复制一个现有文件改就行。字段说明见 [`scripts/lib.mjs`](scripts/lib.mjs) 里的 `OfferSchema`。

## 数据怎么保持新鲜

| 任务 | 频率 | 做什么 |
| --- | --- | --- |
| [每日检测](.github/workflows/watch.yml) | 每天 | 抓取每条数据的官方页面，和 [`snapshots/`](snapshots) 里的上次快照比对。有变化时让大模型按原文起草修改（证据必须能在页面里逐字找到，否则丢弃），自动开 PR 等人工合并 |
| [每周雷达](.github/workflows/radar.yml) | 每周一 | 搜 Hacker News 和同类清单的新提交，列出可能的新项目，并汇总超过 60 天没核实的条目，开成 Issue |
| [校验](.github/workflows/ci.yml) | 每个 PR | 检查 YAML 格式、构建网站 |

## 本地运行

```bash
npm install
npm run validate   # 校验数据
npm run build      # 生成网站到 dist/
npx serve dist     # 本地预览
```

## 写笔记（博客）

在 [`content/notes/`](content/notes) 下新建 `YYYY-MM-DD-slug.md`，开头写元数据：

```yaml
---
title: 标题
date: 2026-12-10
summary: 一句话摘要
tags: [标签]
devto: true                         # 可选：第二天自动转发到 dev.to
devto_tags: [indiehackers, cloud]   # dev.to 的标签，最多 4 个，只能英文
---
```

每篇笔记底部有分享到 X、Hacker News、Reddit、LinkedIn、Facebook、微博、Telegram 的按钮。

## 部署（Cloudflare Workers）

1. Cloudflare 后台 → Workers & Pages → Create → Import a repository，选这个仓库。
2. Build command：`npm run build`，Deploy command：`npx wrangler deploy`。
3. Worker → Settings → Domains & Routes 绑定 `indieperks.dev`。
4. 可选：Worker → Settings → Variables and Secrets 添加 `DEVTO_API_KEY`，开启 dev.to 自动转发。

## 仓库设置（维护者）

- Settings → Actions → General → 勾选 **Allow GitHub Actions to create and approve pull requests**（每日检测要开 PR）。
- Settings → Secrets and variables → Actions：
  - Secret `LLM_API_KEY`：任何 OpenAI 兼容接口的 key（比如 Gemini 或 Groq 的免费档）
  - Variable `LLM_MODEL`：模型名
  - Variable `LLM_BASE_URL`：可选，默认是 Gemini 的 OpenAI 兼容地址
  - 不配也能跑，只是 PR 里只有原文变化，需要人工改数据。

## 许可

代码：[MIT](LICENSE)。数据和笔记（`data/`、`content/`）：[CC BY 4.0](data/LICENSE)，引用请注明来自 IndiePerks 并附链接。
