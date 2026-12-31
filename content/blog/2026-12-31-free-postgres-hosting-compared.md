---
title: "Free Postgres Hosting Compared: What Happens When You Hit the Limit"
seo_title: "Free Postgres Hosting 2026: 6 Free Tiers and Their Limits"
description: "Neon, Supabase, Aiven, Render, Prisma and Railway free PostgreSQL compared: storage, idle rules, and whether hitting the limit stops, pauses or bills you."
date: 2026-12-31
summary: "Six free Postgres options side by side. Most stop or block writes instead of billing you, but one deletes the database after 30 days plus a grace period."
tags: [postgres, free-tier, overage]
devto: true
devto_tags: [postgres, database, webdev, startup]
---

Most lists of free Postgres hosting rank providers by gigabytes. For a side project, the more useful question is what happens on the day you run out: does the database stop, get paused, or start costing money? This post compares six free PostgreSQL tiers on exactly that.

**The short answer:** without a card on file, none of the six options below describes an automatic overage charge. They fail in different ways:

- **Neon** blocks writes when storage is full, and suspends compute when compute hours or egress run out.
- **Supabase** gives you a grace period, then restricts the organization. It also pauses projects that sit idle.
- **Aiven** switches a nearly full database to read-only, and can power off unused ones.
- **Render** expires the free database 30 days after creation, however little you use it.
- **Prisma Postgres** stops accepting queries once the monthly operations are used up.
- **Railway** stops your services when the monthly $5 credit is gone.

*Checked against each provider's official pages on December 30, 2026. Where a page doesn't say, this post says so.*

## Free Postgres limits side by side

| Provider | Free storage | Other main limits | Card needed |
|---|---|---|---|
| [Neon](/o/neon-free/) | 1 GB per project, 20 GB in total | 100 projects; 100 CU-hours and 5 GB egress a month per project | No |
| [Supabase](/o/supabase-free/) | 500 MB database | 2 active projects; 5 GB egress plus 5 GB cached egress a month | No |
| [Aiven](/o/aiven-free/) | 1 GB | 1 free PostgreSQL service per organization; 1 GB RAM; 20 connections | No |
| [Render](/o/render-free/) | 1 GB | 1 active free database per workspace; lasts 30 days | Not stated |
| [Prisma Postgres](https://www.prisma.io/postgres/free) | 2 GB per workspace | 200,000 operations a month (one SQL statement is one operation); up to 50 databases | No |
| [Railway](/o/railway-free/) | 0.5 GB volume | $5 of usage a month, shared by everything you run there | No |

## What happens when you hit the limit, or stop using it

| Provider | Storage full | Monthly usage gone | Database sits idle |
|---|---|---|---|
| Neon | Writes that need more space fail | That project's compute is suspended until the next billing period | Scales to zero after 5 minutes |
| Supabase | Read-only at 95% of the 2 GB disk; over the 500 MB quota, see below | Grace period, then restrictions | Paused after about a week of low activity |
| Aiven | Read-only | No monthly quota listed | Can be powered off after a notice |
| Render | Free plan page doesn't say | No monthly database quota listed | Expires after 30 days either way |
| Prisma Postgres | Not stated | Queries stop until the 1st of next month | Not paused |
| Railway | Free plan page doesn't say | Services stop until the next billing cycle | Sleeps, wakes on the next connection |

## Which free Postgres should you pick?

- **You never want a surprise bill:** Neon. It is the only one of the six where we found both "no overage billing" and "no data deleted" in writing.
- **You also want auth, file storage and an API:** Supabase, if the project gets some traffic every week.
- **A small, steady app with few connections:** Aiven, or Prisma Postgres if your query count is low.
- **A demo or a weekend project:** Render, as long as losing the data is fine.
- **Your app already runs on Railway:** Railway, while app and database together fit in $5.

## Neon free tier: stops, and says it won't bill you

Neon has the clearest rules of the six. Its [free plan FAQ](https://neon.com/faqs/free-plan-limits-and-quotas) says "Neon does not bill overages on the Free plan" and "None of these limits delete your data."

There are two separate failure modes, described in the [plan docs](https://neon.com/docs/introduction/plans):

- **Storage:** at 1 GB in a project, or 20 GB across all projects, writes that need more space fail. You can still read, delete rows and run `pg_dump`.
- **Compute or egress:** at 100 CU-hours or 5 GB of egress, that project's compute is suspended until the next billing period or an upgrade. Your other projects keep running.

100 CU-hours is enough to run the smallest 0.25 CU compute for 400 hours. A month has about 730, so an app that queries the database around the clock will run out before the month ends. `pg_dump` counts toward egress too, so don't leave your export to the last minute.

## Supabase free tier: a grace period, then restrictions

Two different limits get mixed up here:

- **The 500 MB quota** is a billing quota. Going over it does not by itself make the database read-only.
- **The 2 GB disk** is the physical limit. At 95% disk usage, Supabase puts the database into [read-only mode](https://supabase.com/docs/guides/platform/database-size).

Go over a quota and you get a notice and a grace period. If you stay over, [the Fair Use Policy applies](https://supabase.com/docs/guides/platform/billing-faq): Supabase can pause projects, make databases read-only or answer API requests with a 402 error. Restrictions caused by usage limits lift when the quota refills at the next billing cycle. You don't get a second grace period.

Supabase's own docs disagree on how the 500 MB is counted. The [database size page](https://supabase.com/docs/guides/platform/database-size) says it is summed across all projects in the organization, while the [billing page](https://supabase.com/docs/guides/platform/org-based-billing) lists 500 MB per project. If you run two projects, plan for the stricter reading.

The limit a small project is likely to meet first is inactivity. Low activity over 7 days gets a free project [paused](https://supabase.com/docs/guides/platform/project-pausing), with a warning email about a week before. You can restore it for up to a year.

Watch cached egress as well. I used up that separate 5 GB with public images in Supabase Storage. Images that get a lot of traffic are better kept on [Cloudflare R2](/o/cloudflare-storage/), which doesn't charge for egress.

## Aiven free PostgreSQL: read-only when the disk fills up

Aiven's free PostgreSQL has [no time limit](https://aiven.io/free-postgresql-database) and needs no card. When the disk is almost full, Aiven [turns on read-only mode](https://aiven.io/docs/products/postgresql/howto/prevent-full-disk) to protect the database. You can turn writes back on for a session, delete data, and carry on.

The trade-offs are in the [free tier docs](https://aiven.io/docs/products/postgresql/concepts/pg-free-tier): 20 connections, no connection pooling, and a cloud and region that Aiven may change. A service with no use in its first few hours, or no ongoing activity, can be powered off. You can power it back on.

Older posts may still say 5 GB. Aiven [cut free storage to 1 GB](https://aiven.io/changelog/6ad6c429-6c1c-4418-abfb-2ca82f927414) in May 2025.

## Render free Postgres: expires after 30 days

[Render's free database](https://render.com/docs/free) expires 30 days after you create it. You then have 14 days to upgrade before Render deletes it with all its data. Render emails you before both dates. There are no backups on the free plan.

The free plan page doesn't say what happens at 1 GB. Render's [general Postgres docs](https://render.com/docs/postgresql-creating-connecting) say a database that exceeds its storage is suspended.

If you host the app on Render too, a card changes the answer. With a payment method on the workspace, extra outbound bandwidth from web services is billed. Without one, Render suspends all your free services for the rest of the month.

Use it for demos, not for data you want to keep.

## Prisma Postgres free plan: watch the query count

[Prisma Postgres](https://www.prisma.io/postgres/free) counts operations, not hours. The free 200,000 a month works out to about 6,600 SQL statements a day. When they're gone, the databases stop accepting queries until the 1st of the next month. Once per workspace, you can restore access for 24 hours to export your data.

An idle database isn't paused and has no cold start. The catch is chatty code: a page that runs 20 queries uses the monthly allowance in 10,000 views. Prisma's own page says the storage-limit behavior is ["Not stated"](https://www.prisma.io/postgres/free-database-out-of-storage), and that the free plan has no usage billing.

## Railway free plan: one $5 credit for everything

On Railway, Postgres spends the same $5 as your app. [When it runs out](https://docs.railway.com/pricing/free-plan), your services stop until the next billing cycle or an upgrade, and volumes are kept.

The trial is different. Railway deletes volumes created by trial accounts 30 days after the trial credit expires, so check which plan you're on before you store anything important.

## Free, but it can bill you: CockroachDB

CockroachDB speaks the Postgres protocol but is a different database, so it isn't in the tables. It is a useful contrast, though. CockroachDB Cloud's Basic plan includes [$15 of usage a month](https://docs.cockroachlabs.com/docs/cockroachcloud/free-trial), about 50M request units and 10 GiB of storage.

You need a payment method on file to get it, and usage above $15 is charged. [Set resource limits](https://docs.cockroachlabs.com/docs/cockroachcloud/plan-your-cluster-basic) if you want it to stop instead. If you start on trial credits and never add a payment method, your clusters are deleted 30 days after the credits end.

## Backups on free Postgres plans

Whichever you choose, export a copy on a schedule. What the free plans include:

- **Supabase and Render:** no backups.
- **Neon:** restore to a point in the last 6 hours, up to 1 GB of changes, plus one manual snapshot.
- **Prisma Postgres:** restore to a point in the last 12 hours; no daily backups.
- **Aiven:** backups are included, but the free tier page doesn't say how many.
- **Railway:** the pricing and free plan pages don't mention backups.

## Common questions

### Is there a free PostgreSQL database with no time limit?
Yes. Neon, Aiven and Prisma all say their free plans have no time limit. Render's free database lasts 30 days.

### Which free Postgres has the most storage?
Neon allows up to 20 GB in total, but only 1 GB in any one project. For a single database, Prisma's 2 GB per workspace is the largest of the six.

### Do free Postgres databases go to sleep?
Some do. Neon scales to zero after 5 idle minutes and Railway databases sleep when idle; both wake on the next connection. Supabase is different: a paused project stays down until you resume it from the dashboard. Prisma says its idle databases don't cold start.

### Which free Postgres doesn't need a credit card?
Neon, Supabase, Aiven, Prisma Postgres and Railway. Render's free plan page doesn't say.

### Will my data be deleted if I go over?
Neon says no. On Render, the 30-day expiry leads to deletion if you don't upgrade within 14 days. For the others, we found no page saying that going over a free limit deletes data right away, which is not the same as a promise.

More: [free tiers that never charge](/never-charges/), [free alternatives to Supabase](/alternatives/supabase-free/), [free alternatives to Neon](/alternatives/neon-free/), and [what happens at the limit across 37 free tiers](/blog/free-tier-limits-december-2026/).

Free plans change often, so confirm on the official page before you rely on one. If something here is out of date, open an [issue on GitHub](https://github.com/CatKingAC/indieperks/issues).
