---
title: "Google Cloud Free Trial vs Always Free Tier: What Gets Billed"
seo_title: "Google Cloud Free Trial ($300) vs Always Free Tier (2026)"
description: "Google Cloud $300 free trial vs Always Free tier: card rules, what happens after 90 days, 2026 limits and the charges that catch indie developers."
date: 2026-12-23
summary: "The $300 trial never auto-charges. Always Free after day 90 needs a paid account, and a 'free' VM can still bill you for its IP and disk."
tags: [google-cloud, free-tier, credits]
devto: true
devto_tags: [googlecloud, cloud, webdev, startup]
---

Is Google Cloud free? Partly. The free trial gives new customers $300 to spend over 90 days. The Always Free tier (Google calls it the Free Tier) is a set of monthly limits with no end date. Both need a billing account, and signing up for the trial needs a credit card or another payment method.

**Will Google Cloud charge my card automatically? Not during the free trial.** If you don't click Activate to upgrade to a paid account, the trial closes when the money or the 90 days run out and your resources stop. Once you upgrade, anything beyond your credit and the free limits is charged to your card.

*Checked against Google's official pages on December 23, 2026.*

## Google Cloud free trial vs Always Free tier

| | $300 Free Trial | Always Free tier | Google for Startups, Start tier |
|---|---|---|---|
| What you get | $300 credit | Monthly limits on select products | $2,000 in cloud credits |
| How long | 90 days | No end date; Google can change it with 30 days' notice | Not stated in the program FAQ |
| Who | Never paid for Google Cloud, Maps or Firebase, no earlier trial | Anyone with a billing account in good standing | Founded in the past 2 years, working MVP, clear business model, plans to raise VC soon |
| Card | Required (or other payment method) | Billing account required | Billing account required |
| Automatic charges | No | Yes, past the limits on a paid account | On a paid account, past your credits |

Entries: [Google Cloud Free Trial](/o/google-cloud-trial/), [Google Cloud Always Free](/o/google-cloud-always-free/), [Google for Startups Cloud Program](/o/google-for-startups/).

## What the $300 free trial won't pay for

Planning to spend it on AI? Google's [free program page](https://docs.cloud.google.com/free/docs/free-cloud-features) says the $300 cannot pay for:

- Gemini API usage in AI Studio
- The Gemini platform (formerly Vertex AI), if you sign up or upgrade on or after November 16, 2026
- Partner models offered as a managed API
- Google Antigravity

While you are still on the trial account you also can't add GPUs, use Cloud Marketplace, request quota increases or create Windows Server VMs. For free Gemini calls, look at the [Gemini API free tier](/o/gemini-api-free/) instead.

At signup Google places a temporary authorization hold, usually $0.00 to $1.00. It is not a charge.

## What happens after the 90-day free trial ends

If you have not upgraded when the $300 is used up or day 90 arrives ([official rules](https://docs.cloud.google.com/free/docs/free-cloud-features)):

1. The trial billing account closes and billing is disabled on your project.
2. All resources created during the trial are stopped. Compute Engine data is marked for deletion and might be lost.
3. A 30-day grace period starts. Upgrade within it and you might be able to recover your resources.
4. After that, trial resources are permanently deleted.

If you upgrade before the account closes, your resources keep running. Unused credit stays usable until the original 90 days are over.

**The catch with Always Free:** it needs an active billing account. Your trial account is closed after day 90, so to keep a free-tier VM running you have to upgrade to a paid account. From then on there is no automatic stop: every overage is billed.

## Google Cloud Always Free tier limits (2026)

Limits are monthly unless stated, apply per billing account unless stated, and don't roll over.

| Product | Free amount | Watch out for |
|---|---|---|
| Compute Engine | 1 e2-micro VM (hours in the month), 30 GB standard persistent disk, 1 GB egress from North America | Only us-west1, us-central1, us-east1. China and Australia excluded from free egress |
| Cloud Run (request-based) | 2M requests, 180,000 vCPU-seconds, 360,000 GB-seconds, 1 GB egress from North America | Allowance is priced at [Tier 1 rates](https://cloud.google.com/run/pricing), so it goes less far in pricier regions; idle minimum instances are billed |
| Cloud Run functions | 2M invocations, 400,000 GB-seconds, 200,000 GHz-seconds, 5 GB egress | |
| Cloud Storage | 5 GB-months, 5,000 Class A and 50,000 Class B operations, 100 GB egress from North America | Only us-east1, us-west1, us-central1; egress to China and Australia excluded |
| Firestore | 1 GiB storage; 50,000 reads, 20,000 writes, 20,000 deletes per day; 10 GiB egress | Per project, [one database only](https://docs.cloud.google.com/firestore/quotas) |
| BigQuery | 1 TiB of queries, 10 GiB storage | |
| Artifact Registry | 0.5 GB storage | Container deploys store images here |
| Secret Manager | 6 active secret versions, 10,000 access operations | |

Full list: Google's [free program page](https://docs.cloud.google.com/free/docs/free-cloud-features).

## Where indie developers get billed by accident

### The external IP on your "free" VM
The free tier covers the instance, a standard disk and 1 GB of egress. A public IPv4 address isn't on the list. Google's [network pricing page](https://cloud.google.com/vpc/network-pricing) charges $0.005 an hour for an IP in use on a standard VM, with one free hour a month. That is about $3.65 for a 730-hour month. Some posts say it's free. Don't assume: check your billing report for the SKU "External IP Charge on a Standard VM". A reserved static IP that isn't attached costs $0.01 an hour.

### The wrong disk type
Only **standard** persistent disk is free. A 30 GB balanced disk costs about $3 a month at the [listed price](https://cloud.google.com/compute/disks-image-pricing). Check the boot disk type before you click Create.

### The wrong region
An e2-micro outside Oregon (us-west1), Iowa (us-central1) or South Carolina (us-east1) is billed in full.

### Traffic to China or Australia
The VM's free 1 GB excludes both. From Iowa on the default Premium Tier, internet transfer beyond the free allowance is $0.12 per GiB to North America, $0.23 to mainland China and $0.19 to Australia. Standard Tier has its own 200 GiB monthly free allowance, but you must select it.

### Stopped VMs
Stopping a VM does not stop charges for its disks, snapshots or reserved static IPs (an ephemeral IP is released when the VM stops). [Delete them](https://docs.cloud.google.com/compute/docs/instances/suspend-stop-reset-instances-overview) if you're done.

### Budget alerts that don't cap anything
A normal budget only [sends alerts](https://docs.cloud.google.com/billing/docs/how-to/budgets). [Spend cap budgets](https://docs.cloud.google.com/billing/docs/how-to/budgets-spend-caps) can pause usage, but only for the Gemini API, Agent Platform, Cloud Run and Cloud Run functions, one project and one service at a time. They [became generally available](https://docs.cloud.google.com/billing/docs/release-notes) for these services in October 2026. They don't cover Compute Engine, enforcement isn't instant, and overage is billed.

## How to avoid a surprise Google Cloud bill

1. Don't upgrade until you need to (but do it before day 90 if you want to keep anything).
2. Before upgrading, delete test VMs, disks and static IPs.
3. Keep VMs and buckets in the free regions, on standard disks.
4. Set a budget alert at $1, and add spend caps where your service supports them.
5. Check the billing report by SKU a few days after deploying.
6. Done with a project? Disable billing on it. This stops all its services, free ones included, and resources might be deleted for good.

Other providers have their own traps: see [cloud pitfalls](/blog/pitfalls-2026-12/) and [what happens when free tiers hit the limit](/blog/free-tier-limits-december-2026/).

## Free tiers that don't ask for a credit card

- [Cloudflare Workers Free](/o/cloudflare-workers/): 100K requests a day; over the limit requests fail, no charge.
- [Netlify Free](/o/netlify-free/): 300 credits a month as a hard cap; all your sites pause if you run out.
- [Firebase Spark](/o/firebase-spark/): Firestore without a payment method, but no Cloud Functions or Cloud Storage.
- [Neon Free](/o/neon-free/): Postgres with no time limit.
- [Supabase Free](/o/supabase-free/): two Postgres projects; inactive ones get paused. See [free Postgres hosting compared](/blog/free-postgres-hosting-compared/).

More: [free tiers with no credit card](/no-credit-card/) and [free tiers that never charge](/never-charges/).

## Startup credits: the $2,000 Start tier

If you're building a company, the [Start tier](https://cloud.google.com/startup/faq) is for startups founded in the past 2 years with a working MVP, a clear business model and plans to raise venture funding soon. You need your billing account ID and a business email that matches your website domain. Google doesn't accept personal blogs, dev shops or consultancies, and acceptance is at its discretion. See the [application guide](/apply/google-for-startups/).

## FAQ

### How long is the Google Cloud free trial?

90 days, or until you spend the $300, whichever comes first. It can't be paused or extended.

### What is the Cloud Storage free limit?

5 GB-months of regional storage in us-east1, us-west1 or us-central1, plus the operation and egress allowances in the table above.

### Can I use the Always Free tier without a card?

Not with a normal signup: it needs a billing account, and opening a trial account requires a payment method. If you want no card at all, use one of the options above.

## How we checked

We read Google's live documentation and pricing pages (linked above) on December 23, 2026. The no-card alternatives come from the IndiePerks dataset, [data.json](/data.json), and each entry page shows its source and last check date. Prices are USD list prices; disk and internet transfer prices are for Iowa. Google can change any of them, so watch [recent changes](/changes/).
