---
title: "Free Tiers: What Happens When You Hit the Limit (Dec 2026)"
date: 2026-12-19
updated: 2026-12-31
description: "Of 37 free tiers, 11 stop at the limit (Cloudflare Workers, Netlify), 5 may pause you (Supabase, Vercel), 1 bills by default (Alibaba) and 17 don't say."
summary: We checked 74 cloud, AI and dev-tool perks. 11 free tiers stop at the limit, 5 may pause you, 1 bills by default, and 36 entries don't say.
tags: [free-tier, data, overage]
---

We checked all 74 cloud, AI and dev-tool perks on IndiePerks as of December 19, 2026, and looked at one question: what happens when you hit the free limit or the credits run out?

The short answer: of the 37 long-term free tiers, **11 stop when you reach the limit**, **5 may pause or reclaim your resources**, **1 bills you by default** unless you turn on a hard stop, and **3 stop until you upgrade to a paid plan**. For the other **17 free tiers**, the official page doesn't say. Across all 64 entries that record this field, **36 don't say**.

Every entry below links to its page on IndiePerks, which shows the official source and the date it was last checked.

## The numbers

| What happens at the limit | Free tiers (37) | Credits (20) | SaaS deals (7) | Total (64) |
|---|---|---|---|---|
| Stops, never charges | 9 | 0 | 0 | 9 |
| Stops if no card on file | 2 | 0 | 0 | 2 |
| May be paused or reclaimed | 5 | 0 | 0 | 5 |
| Standard billing afterwards | 1 | 2 | 3 | 6 |
| Needs a paid upgrade | 3 | 1 | 2 | 6 |
| Not stated on the official page | 17 | 17 | 2 | 36 |

The 10 programs and services entries (accelerators, payment fee programs, banking, legal templates) don't have a usage limit, so they aren't in this table.

Two of the 17 "not stated" free tiers are no longer current: [GitHub Models](/o/github-models/) was retired on July 30, 2026, and [Deno Deploy](/o/deno-deploy/) is shutting down around April 2027. That leaves 15 active free tiers where the official page doesn't say.

## Stops at the limit, no surprise bill

These 11 free tiers stop, reject requests or queue them when you run out. None of them charges you for going over.

| Free tier | What the entry says |
|---|---|
| [Cloudflare Workers Free](/o/cloudflare-workers/) | 100K requests a day. Once the daily quota is used up, extra requests return error 1027; the quota resets at 00:00 UTC. No card needed. |
| [Netlify Free](/o/netlify-free/) | 300 credits a month as a hard cap; Netlify says you will never be charged. If one project goes over, every project on the account pauses until the next billing cycle. |
| [PostHog Free](/o/posthog-free/) | 1M events and 5,000 session recordings a month; it stops at the limit instead of charging. No card required. |
| [Sentry Developer](/o/sentry-developer/) | 1 user, 5,000 errors and 5M spans. You can't buy extra volume on the free plan. |
| [Brevo Free Plan](/o/brevo-free/) | 300 emails a day. Transactional sends over the daily limit wait in a retry queue of up to 1,000; anything past that is not delivered. |
| [Tencent EdgeOne Free Plan](/o/tencent-edgeone-free/) | Unmetered security acceleration traffic and requests, no overage charges for basic usage. Still a limited beta; abnormal high-frequency calls can be throttled, and video or large-file delivery isn't supported. |
| [SiliconFlow Free Models](/o/siliconflow-free/) | Free models cost 0 on the bill and have fixed rate limits that don't rise with spending. On siliconflow.cn they unlock after real-name verification. |
| [Volcengine Ark Free Inference Quota](/o/volcengine-ark-free/) | Once the quota is used up, calls fail. To keep going you verify your identity and activate the model service, which is then billed. |
| [Zhipu GLM Flash Models (free)](/o/zhipu-glm-flash-free/) | GLM-4.7-Flash and GLM-4.6V-Flash are free to call; free models have their own rate limits. |
| [GitHub Actions & Codespaces Free](/o/github-actions-free/) | Stops if no card on file. Codespaces stops when you run out if no payment method is set. |
| [Render Free](/o/render-free/) | Stops if no card on file. Services sleep after 15 minutes without traffic; free Postgres expires 30 days after creation and is deleted after a 14-day grace period. |

"Stops" is not always painless. On Netlify, one project going over pauses every project on the account. On Render, the free database expires even if you stay under the limits.

## May be paused or reclaimed

These 5 don't bill you for going over, but the service can pause your project or take resources back, sometimes for reasons other than usage.

| Free tier | What the entry says |
|---|---|
| [Supabase Free](/o/supabase-free/) | Up to 2 active projects. Projects with too few database requests in a week are paused; paused projects can be restored within a year. |
| [Vercel Hobby](/o/vercel-hobby/) | If you exceed the limits, Vercel can pause your Hobby team, usually for 30 days. Hobby is limited to personal or non-commercial use. |
| [Oracle Cloud Always Free](/o/oracle-always-free/) | If CPU, network and memory utilization all stay under 20% for 7 days, instances may be reclaimed. Accounts idle for 30+ days may be suspended or terminated. Card required at sign-up. |
| [Aiven Free Plans](/o/aiven-free/) | Free services with no usage in the first hours, or no ongoing activity, can be powered off after a notice. |
| [AWS Free Plan](/o/aws-free-plan/) | Up to 6 months and up to $200 in credit. AWS says the account closes after 6 months or when credits run out, whichever comes first. |

## Bills you, or needs a paid plan

Only **1 of the 37 free tiers** is marked as switching to standard billing: [Alibaba Cloud Model Studio Free Quota](/o/alibaba-model-studio-free/). By default, usage continues and is billed pay-as-you-go once the quota runs out. You can enable "Free Quota Only" per model in the console to stop instead (calls then return HTTP 403). The quota is usually 1M tokens per model, valid for 90 days. Alibaba Cloud has [removed the free quota for some models](https://www.alibabacloud.com/help/en/model-studio/removed-free-quotas) for new users; quotas already granted stay usable until they run out or expire, and new models still get one.

Three free tiers stop until you move to a paid plan:

| Free tier | What happens |
|---|---|
| [Cloudflare Workers AI Free](/o/workers-ai-free/) | 10K Neurons free a day; beyond that you need Workers Paid. |
| [Cloudflare Email Routing / Sending](/o/cloudflare-email/) | On the free plan you can only send to verified addresses on your account; sending to others needs Workers Paid. |
| [Cohere Trial API Key](/o/cohere-trial/) | Trial keys are limited to 1,000 API calls a month; production needs a paid key. |

Startup credits and SaaS deals are different, because most of them are time-limited discounts rather than free tiers:

- [Microsoft for Startups](/o/microsoft-for-startups/): once the credits are used up, workloads keep running on standard pay-as-you-go pricing.
- [Akamai Cloud Rise](/o/akamai-cloud-rise/): if you go over the monthly credit limit, the extra usage is charged that month. A valid credit card is required.
- [ElevenLabs Startup Grants](/o/elevenlabs-startup-grants/): when the 12 months end, or once you're down to 10,000 credits, the account automatically drops to the Free plan unless you chose a paid plan.
- [Miro for Startups](/o/miro-startups/) and [Retool for Startups](/o/retool-startups/): a payment method is needed, and Miro renews at the regular price unless you cancel.
- [Intercom Early Stage](/o/intercom-early-stage/): Fin outcomes beyond the included amount are charged at list price.
- [Notion for Startups](/o/notion-startups/): the official page doesn't say what happens when the free months end.

## The official page doesn't say

*Update, December 31, 2026: Neon's official pages do state it. The Free plan suspends compute or blocks writes at the limit and doesn't bill overages. The counts in this post are the December 19 snapshot. Details: [free Postgres compared](/blog/free-postgres-hosting-compared/).*

For 15 active free tiers, the official page doesn't state what happens when you go over:

[Cloudflare R2 / D1 / KV Free](/o/cloudflare-storage/), [Firebase Spark](/o/firebase-spark/), [Fly.io Free Plan](/o/fly-free/), [Gemini API Free Tier](/o/gemini-api-free/), [GitHub Pages](/o/github-pages/), [Google Cloud Always Free](/o/google-cloud-always-free/), [Groq Free Tier](/o/groq-free/), [MongoDB Atlas M0](/o/mongodb-atlas-m0/), [Neon Free](/o/neon-free/), [OpenRouter Free Models](/o/openrouter-free/), [Railway Free](/o/railway-free/), [Resend Free](/o/resend-free/), [Turso Free](/o/turso-free/), [Upstash Redis Free](/o/upstash-redis-free/), [Wave Starter](/o/wave-starter/).

"Not stated" doesn't mean "safe". Some of these entries list related facts in their details. For example, the Cloudflare R2 entry lists the price of R2 Standard storage past the free tier, and the Fly.io entry says the monthly $5 of free usage needs a card. Our [December 2026 pitfalls roundup](/blog/pitfalls-2026-12/) collects real cases of users who were charged unexpectedly for R2. If you plan to rely on one of these, check the official pricing page and set a usage alert where the provider offers one.

## Credit card at sign-up

Of the 74 entries, **18 say no credit card is needed**, **6 say a card is required**, and the rest don't record it.

Card required: [Oracle Cloud Always Free](/o/oracle-always-free/), [Fly.io Free Plan](/o/fly-free/), [Akamai Cloud Rise](/o/akamai-cloud-rise/), [PostHog for Startups](/o/posthog-startups/), [Miro for Startups](/o/miro-startups/), [Retool for Startups](/o/retool-startups/).

Among free tiers, 16 say no card is needed and 2 require one. Fly.io gives a one-time $1 credit without a card, and $5 of usage a month with a card. Oracle rejects PIN debit, virtual and prepaid cards.

## Can you apply yourself?

69 of the 74 entries say you can apply on your own. The other 5 don't state it on the official page: Alibaba Cloud Startup Program, OVHcloud Startup Program, Tencent RTC Startups, DigitalOcean Hatch (applications paused) and GitHub Models (retired). Since December 16, 2026, IndiePerks only lists programs you can apply to yourself.

## A $0 setup that stops instead of billing

If you want a stack that stops at the limit rather than charging you, the entries above point to: Cloudflare Workers for hosting, PostHog or Sentry for analytics and errors, Brevo for email, and SiliconFlow, Volcengine Ark or Zhipu GLM Flash for free model calls. Pair them with a database whose limits you have checked yourself, or use Neon, which says it doesn't bill overages on the Free plan (see the update above).

## Data and reuse

The full dataset is at [https://indieperks.dev/data.json](https://indieperks.dev/data.json), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). You can reuse the tables and numbers in this post if you credit IndiePerks with a link. A bot re-reads each official page every day, so the numbers can change; each entry shows its last checked date. Programs change often, so confirm on the official page before you rely on one.

Spotted something out of date? Use "Report a change or mistake" on the entry, or open an issue on GitHub.
