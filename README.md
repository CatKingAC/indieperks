<div align="center">

<a href="https://indieperks.dev"><img src=".github/assets/logo.svg" alt="IndiePerks" width="560"></a>

### Every cloud credit, startup program and free tier an indie developer can actually get — verified against the official page, every day.

**English** · [简体中文](i18n/README.zh-CN.md) · [日本語](i18n/README.ja.md) · [한국어](i18n/README.ko.md) · [Español](i18n/README.es.md) · [Français](i18n/README.fr.md) · [Deutsch](i18n/README.de.md)

[![Website](https://img.shields.io/badge/website-indieperks.dev-3ef0a0?style=flat-square&labelColor=0a0b0d)](https://indieperks.dev)
[![Daily watch](https://img.shields.io/github/actions/workflow/status/CatKingAC/indieperks/watch.yml?label=daily%20watch&style=flat-square&labelColor=0a0b0d)](https://github.com/CatKingAC/indieperks/actions/workflows/watch.yml)
[![Offers](https://img.shields.io/badge/offers-46-5cc8ff?style=flat-square&labelColor=0a0b0d)](data/offers)
[![Code: MIT](https://img.shields.io/badge/code-MIT-8a93a1?style=flat-square&labelColor=0a0b0d)](LICENSE)
[![Data: CC BY 4.0](https://img.shields.io/badge/data-CC%20BY%204.0-8a93a1?style=flat-square&labelColor=0a0b0d)](data/LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-3ef0a0?style=flat-square&labelColor=0a0b0d)](#-contributing)

[**Browse the site →**](https://indieperks.dev) &nbsp;·&nbsp; [Add your tool](CONTRIBUTING.md#community-showcase) &nbsp;·&nbsp; [Recent changes](https://indieperks.dev/changes/) &nbsp;·&nbsp; [RSS](https://indieperks.dev/changes.xml) &nbsp;·&nbsp; [JSON API](https://indieperks.dev/data.json) &nbsp;·&nbsp; [Report a change](https://github.com/CatKingAC/indieperks/issues/new/choose)

</div>

---

## 🤔 Why another list?

There are great lists of free tiers out there. The problem is that **this kind of information goes stale in weeks**, and the lists rarely tell you the things that actually matter to a solo developer. IndiePerks answers four questions for every entry:

| | Question | Why it matters |
|:-:|---|---|
| 🙋 | **Can I apply on my own?** | Many "up to $100K" programs require a VC or accelerator referral. We only list programs a bootstrapper can apply to on their own. |
| 💸 | **What happens when I go over?** | Requests fail, the project gets paused, or the bill starts running. That matters more than the size of the quota. |
| 📅 | **When was this last verified?** | Every entry shows the date someone read the official page. Anything older than 60 days is flagged. |
| 🔄 | **What changed recently?** | Each entry keeps a changelog, and the whole site has an RSS feed of policy changes. |

## ✨ What's inside

- **Startup credits** — Cloudflare, Google Cloud, AWS Activate, Microsoft, Vercel, Render, Fly.io, Neon, MongoDB, PostHog, Sentry, GitHub, Stripe Atlas, OpenAI, Anthropic and more.
- **Long-term free tiers** — Workers, R2, D1, Vercel Hobby, Netlify, Neon, Supabase, Turso, Firebase, Gemini API, Groq, OpenRouter and more.
- **Gotchas** — commercial-use restrictions, idle reclamation, card requirements, expiry rules.
- **Sunsets** — programs that were paused or shut down, so you don't waste an afternoon applying.

## 📣 Built something for indie developers? Get it listed

The [community showcase](https://indieperks.dev/showcase/) features tools that indie developers built for other indie developers. If you made one, you can add it yourself, for free.

- **Who can submit:** makers of a live product that helps indie developers build, launch, sell or run theirs. It needs a free plan or a discount for indie developers.
- **How:** open a pull request that adds one short YAML file to [`data/showcase/`](data/showcase). Listing several products? Open one pull request for each.
- A maintainer reviews every entry. There are no paid placements.

[**Add your tool →**](CONTRIBUTING.md#community-showcase) &nbsp;·&nbsp; [Browse the showcase](https://indieperks.dev/showcase/)

## ⚙️ How it stays fresh

Nobody can manually re-check dozens of pricing pages every week. So a bot does the boring part, and humans do the judging.

```mermaid
flowchart LR
    A[⏰ Daily cron<br/>GitHub Actions] --> B[Fetch every<br/>official page]
    B --> C{Text changed<br/>since last snapshot?}
    C -- no --> D[✓ Nothing to do]
    C -- yes --> E[🤖 LLM drafts the<br/>data update]
    E --> F{Evidence quote<br/>found on the page?}
    F -- no --> G[Discard the draft,<br/>show raw diff]
    F -- yes --> H[Apply update]
    G --> I[📬 Pull request]
    H --> I
    I --> J[👀 Human review<br/>& merge]
    J --> K[🚀 Site redeploys]
```

| Job | When | What it does |
|---|---|---|
| [**Daily watch**](.github/workflows/watch.yml) | every day | Snapshots each official page into [`snapshots/`](snapshots). When the text changes, an LLM drafts the YAML update **and must quote the exact sentence it relied on**. If the quote can't be found on the page, the draft is thrown away. A pull request is opened either way, and nothing is merged without a human. |
| [**Showcase check**](.github/workflows/watch.yml) | every day | Part of the daily watch: makes sure each [showcase](https://indieperks.dev/showcase/) product and repo is still there and its public pages still match the entry. |
| [**Weekly radar**](.github/workflows/radar.yml) | Mondays | Scans Hacker News and the commit history of similar lists for new programs, lists entries that haven't been verified in 60 days, and opens an issue. |
| [**CI**](.github/workflows/ci.yml) | every PR | Validates every YAML file against the schema and builds the site. |

## 🤝 Contributing

Found something outdated, wrong or missing? You don't need to write code.

1. **Easiest:** [open an issue](https://github.com/CatKingAC/indieperks/issues/new/choose) with the official link and the relevant quote.
2. **Edit directly:** each offer is one YAML file in [`data/offers/`](data/offers). Copy an existing one, edit it, and open a PR. CI checks the format for you.
3. **Built a tool for indie developers?** Add it to the [community showcase](https://indieperks.dev/showcase/) with a PR. It needs a free plan or an indie discount.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the rules and every way to help, or the [submit page](https://indieperks.dev/submit/) on the site.

> [!IMPORTANT]
> **One rule: official sources only.** Blog posts, Reddit threads, memory and AI answers don't count. Link the provider's own page and quote it.

<details>
<summary><b>What a data file looks like</b></summary>

```yaml
id: cloudflare-startups
name: Cloudflare for Startups
provider: Cloudflare
hq: US                        # ISO country code of the provider's headquarters
# region_limit:               # only when the official page restricts by region
#   kind: no-cn               # no-cn | cn-id | partial
#   note: ...                 # English, plus note_zh in Chinese
kind: credits                 # credits | free-tier | support (programs & services)
category: hosting             # hosting | database | ai | devtools | email | company | payments | legal | accelerator
summary: Three tiers ($10K / $100K / $350K); bootstrapped teams can apply for $10K
max_usd: 350000
self_apply: true              # no VC or accelerator referral needed
over_limit: unknown           # stop-no-charge | suspend | stop-no-card | bill-after | paid-upgrade | unknown (leave out for support)
# foreign_founders: true       # only when the official page says founders abroad can use it
details:
  - "$10K tier: bootstrapped, raised under $1M, no minimum funding required"
gotchas:
  - Company email must match the company domain
url: https://www.cloudflare.com/startups/
sources:
  - url: https://www.cloudflare.com/startups/   # the daily watch checks this page
    # optional: note + note_zh (shown next to the link, both required together),
    # watch: false (check by hand), watch_note (for maintainers only, not rendered)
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

The full schema lives in [`scripts/lib.mjs`](scripts/lib.mjs).
</details>

## 🛠️ Run it locally

```bash
git clone https://github.com/CatKingAC/indieperks && cd indieperks
npm install
npm run validate     # check the data
npm run build        # generate the site into dist/
npx serve dist       # preview at http://localhost:3000
```

No framework, no database: a ~300-line Node script turns YAML into static HTML. The whole thing runs on free tiers (GitHub Actions + Cloudflare Workers), which feels appropriate.

<details>
<summary><b>Project layout</b></summary>

```
data/offers/        one YAML file per offer  ← most contributions go here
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
<summary><b>Maintainer setup</b></summary>

**Deploy (Cloudflare Workers)**
1. Cloudflare dashboard → Workers & Pages → Create → Import a repository → pick this repo.
2. Build command `npm run build`, deploy command `npx wrangler deploy`.
3. Worker → Settings → Domains & Routes → add `indieperks.dev`.
4. Optional: add the secret `DEVTO_API_KEY` to cross-post blog posts marked `devto: true` to dev.to.
5. Optional: monthly email via [Kit](https://kit.com). Add the secret `KIT_API_KEY`, put your two Kit form ids in `KIT_FORMS` in `scripts/build.mjs`, and create segments named `IndiePerks EN` and `IndiePerks ZH`. Posts marked `newsletter: true` are emailed once per language by the daily cron.

**GitHub**
- Settings → Actions → General → enable *Allow GitHub Actions to create and approve pull requests*.
- Settings → Secrets and variables → Actions:
  - secret `ANTHROPIC_API_KEY` — use Claude (default model `claude-opus-5-5`; set variable `LLM_MODEL` to change it). Or instead:
  - secret `LLM_API_KEY` — any OpenAI-compatible API (Gemini and Groq both have free tiers)
  - variable `LLM_MODEL` — the model name
  - variable `LLM_BASE_URL` — optional, defaults to Gemini's OpenAI-compatible endpoint
- Without an LLM key everything still runs; the PR just shows the raw diff for a human to apply.
</details>

## ⚠️ Disclaimer

IndiePerks summarizes public information from official pages. Programs change often, so always confirm on the official page before applying. Sponsorships, if any, will be clearly labeled and never affect the data or the ordering.

## 📄 License

- **Code:** [MIT](LICENSE)
- **Data and notes** (`data/`, `content/`): [CC BY 4.0](data/LICENSE) — use it anywhere, just credit **IndiePerks** with a link.

<div align="center">

---

Made by [@CatKingAC](https://x.com/CatKingAC) and [contributors](https://github.com/CatKingAC/indieperks/graphs/contributors).
If this saved you an afternoon, a ⭐ helps other indie devs find it.

[![Star History Chart](https://api.star-history.com/svg?repos=CatKingAC/indieperks&type=Date&theme=dark)](https://star-history.com/#CatKingAC/indieperks&Date)

</div>
