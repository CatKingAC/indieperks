---
title: Why I built IndiePerks
date: 2026-12-10
summary: An open-source site that tracks the credits and free tiers indie developers can get, checked against official pages every day.
tags: [announcement]
# Set to true and the Worker cross-posts this note to dev.to the next day (canonical points back here)
devto: false
devto_tags: [indiehackers, cloud, startup]
---

A few days ago I wrote a post on X listing the cloud credits and free tiers indie developers can get as of December 2026. I went through Cloudflare, Google, AWS, Vercel, Supabase and several AI platforms one by one. It got far more attention than I expected, but it also showed the problem: **this stuff changes fast**. A post like that can be out of date the day after it goes out.

So I turned it into this site:

- Every entry says **when it was last verified**, **whether you can apply on your own**, and **what happens when you go over the limit**.
- A bot checks each official page every day. When a page changes, it opens a pull request, and I review and merge it.
- The whole project is open source on [GitHub](https://github.com/CatKingAC/indieperks). If something is stale or missing, open a PR.

If a free tier has ever bitten you, I'd love to hear about it.
