---
title: "Indie dev credits and free tiers: December 2026 roundup"
date: 2026-12-10
updated: 2026-12-23
seo_title: "Bootstrapped Startup Credits and Free Tiers (December 2026)"
description: Apply without a VC for $10K from Cloudflare, $2K from Google and up to $150K from Microsoft, plus the best free hosting, database, AI and email tiers.
newsletter: true
summary: Startup credits you can get without a VC, plus the best free tiers for hosting, databases, AI and email, checked against official pages.
tags: [roundup, credits, free-tier]
devto: true
devto_tags: [indiehackers, cloud, startup, webdev]
---

This is the December 2026 snapshot of what an indie developer can actually get for free. Every item links to its entry on IndiePerks, which shows the official page, the eligibility rules, what happens when you go over the limit and the date it was last checked. The numbers were first verified against the official pages on December 8, 2026, and every linked entry was rechecked against the current IndiePerks data on December 23, 2026.

**The short version:** without a VC you can still apply for up to about $163K in credits from Cloudflare ($10K), Google ($2K), AWS ($1K) and Microsoft (up to $150K, unlocked in stages), plus database and dev-tool credits on top. And a free stack of Cloudflare Workers, Neon or Turso, Resend and PostHog can run a real product for $0 a month.

## What changed this month

- **Cloudflare for Startups** raised its entry tier from $5K to $10K and the top tier to $350K. New teams' credits no longer cover Workers AI. [Details](/o/cloudflare-startups/)
- **Claude for Startups** (Anthropic) closed its current cohort; new applications are paused.
- **DigitalOcean Hatch** paused applications ahead of a new version in early 2027. [Details](/o/digitalocean-startups/)
- **Gemini API** swapped its free model lineup. [Details](/o/gemini-api-free/)
- **Deno Deploy** is shutting down around April 2027 after the Deno team joined Cloudflare. [Details](/o/deno-deploy/)

## Credits you can apply for yourself

No VC, no accelerator, no referral code.

| Program | Up to | Notes |
| --- | --- | --- |
| [Cloudflare for Startups](/o/cloudflare-startups/) | $10K self-apply ($350K top tier) | Bootstrapped and under $1M raised; company email required |
| [Google for Startups Cloud](/o/google-for-startups/) | $2K Start tier ($350K top tier) | The Start tier is in the FAQ and doesn't say funding is required |
| [AWS Activate Founders](/o/aws-activate/) | $1K ($200K Portfolio tier) | Founders tier is self-apply; up to $5K for some teams |
| [Microsoft for Startups](/o/microsoft-for-startups/) | $150K Azure | Business verification unlocks the first $5K |
| [Google Cloud free trial](/o/google-cloud-trial/) | $300 | 90 days, a personal account is enough |
| [Neon for Startups](/o/neon-startups/) | $1K self-apply ($200K VC tier) | Bootstrapped and under $1M raised |
| [MongoDB for Startups](/o/mongodb-startups/) | $15K Atlas | Has a tier for bootstrapped teams; the page doesn't state its amount |
| [PostHog for Startups](/o/posthog-startups/) | $50K for 12 months | Can't be used on AI tools since September |
| [Sentry for Startups](/o/sentry-startups/) | $5K for 12 months | Self-apply |
| [Stripe Atlas](/o/stripe-atlas/) | $2.5K Stripe credit | $500 to incorporate in the US, plus partner perks |

## Credits that need a VC or partner

_Update, December 16: IndiePerks now lists only programs you can apply to yourself, so the programs below are no longer on the site._

Worth knowing if you're raising, otherwise skip: Vercel (up to $30K), Render (needs $25K+ seed), Fly.io (up to $15K), GitHub for Startups ($10K), OpenAI (referral code only) and Supabase ($300, through AWS Activate).

## The best long-term free tiers

These don't expire. The column that matters most is what happens when you hit the limit.

**Hosting**

- [Cloudflare Workers](/o/cloudflare-workers/): 100K requests a day and unlimited static asset requests. Over the limit requests fail; you are never charged.
- [Netlify Free](/o/netlify-free/): a hard cap of 300 credits a month with no charges; sites pause until the next cycle.
- [GitHub Pages](/o/github-pages/): free static hosting, but not for sites built around commercial transactions.
- [Vercel Hobby](/o/vercel-hobby/): personal and non-commercial use only. Don't launch a paid product on it.
- [Railway](/o/railway-free/) ($5 a month, no card), [Render](/o/render-free/) (sleeps after 15 minutes, free Postgres expires in 30 days), [Oracle Always Free](/o/oracle-always-free/) (generous Arm VMs, but idle ones can be reclaimed).

**Databases**

- [Neon](/o/neon-free/): 100 projects with 1 GB each, no card.
- [Turso](/o/turso-free/): 100 databases and 5 GB, no card.
- [Cloudflare R2, D1 and KV](/o/cloudflare-storage/): 10 GB of R2 a month with free egress.
- [Supabase](/o/supabase-free/): 2 active projects, but quiet projects get paused after a week.
- Also: [MongoDB Atlas M0](/o/mongodb-atlas-m0/), [Firebase Spark](/o/firebase-spark/), [Upstash Redis](/o/upstash-redis-free/).

**AI**

- [Gemini API](/o/gemini-api-free/): a set of models is free, but free-tier data is used to improve Google products.
- [Groq](/o/groq-free/): gpt-oss models at 100 requests a day each, cut from 1,000 in December.
- [Workers AI](/o/workers-ai-free/): 10K Neurons a day.
- [OpenRouter](/o/openrouter-free/): 50 free requests a day, 1,000 after a one-time purchase of 10 credits.
- Gone: [GitHub Models](/o/github-models/) was retired on July 30, 2026.

**Email and dev tools**

- [Resend](/o/resend-free/): 3,000 emails a month. [Cloudflare Email Routing](/o/cloudflare-email/) forwards inbound mail for free.
- [PostHog](/o/posthog-free/) (1M events a month) and [Sentry Developer](/o/sentry-developer/) (5K errors) both stop at the limit instead of charging.
- [GitHub Actions and Codespaces](/o/github-actions-free/): about 2,000 minutes a month for private repos, free on public repos.

## A $0 stack that won't surprise you with a bill

If you're launching something small, pick tiers that stop instead of charging: Cloudflare Workers for hosting, Neon or Turso for the database, R2 for files, Resend for email, PostHog for analytics and Sentry for errors. Of these, Workers, PostHog and Sentry are the ones recorded as stopping without a charge. The official pages for Neon, Turso and Resend don't say what happens over the limit, and R2 storage past the free tier is billed, so keep an eye on usage there. Then apply for Cloudflare's $10K and Google's Start tier the day you have a company email.

Spotted something out of date? Every entry has a "Report a change" button, or you can [edit the data on GitHub](https://github.com/CatKingAC/indieperks). Programs change often, so always confirm on the official page before you apply.
