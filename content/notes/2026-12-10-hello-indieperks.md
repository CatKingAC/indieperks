---
title: 为什么做 IndiePerks
date: 2026-12-10
summary: 把各家给独立开发者的额度和免费档做成一个每天自动核对的开源网站。
tags: [公告]
# 设成 true，Worker 会在第二天把这篇转发到 dev.to（canonical 指回本站）
devto: false
devto_tags: [indiehackers, cloud, startup]
---

前几天我在 X 上写了一篇《2026 年 12 月独立开发者能拿的云额度和免费档》，把 Cloudflare、Google、AWS、Vercel、Supabase 和几家 AI 平台的政策挨个核对了一遍。反响比我预想的好，但问题也很明显：**这类信息改得太快了**，文章发出去第二天可能就过期。

所以我把它做成了这个网站：

- 每一条都写明**哪天核实的**、**能不能自己申请**、**超额以后会怎样**。
- 机器人每天去各家官方页面看一眼，页面变了就自动开 PR，我核对后合并。
- 整个项目开源在 [GitHub](https://github.com/CatKingAC/indieperks)，发现过期或者有新项目，直接开 PR 就行。

如果你在用哪家的免费档时踩过坑，欢迎来补充。
