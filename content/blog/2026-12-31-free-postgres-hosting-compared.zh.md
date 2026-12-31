---
title: "免费 Postgres 数据库横向对比：用超了会停、会暂停，还是会扣费？"
seo_title: "免费 PostgreSQL 数据库对比（2026）：6 家额度和超额规则"
description: "横向对比 Neon、Supabase、Aiven、Render、Prisma、Railway 的免费 PostgreSQL 数据库：存储多大、闲置会怎样，用超了是停服务、暂停还是扣费，要不要绑卡。"
date: 2026-12-31
summary: "6 家免费 Postgres 放在一起比：用超了大多是停服务或禁止写入，不会直接扣费；但有一家 30 天就到期，过了宽限期会删库。"
tags: [postgres, 免费档, 超额规则]
---

免费 Postgres 数据库的对比文章，大多在比谁给的 GB 多。对个人项目来说，更该问的是：额度用完那天会发生什么？是停掉、被暂停，还是开始扣钱？这篇就按这个问题，对比 6 家的免费 PostgreSQL。

**先说结论：** 没绑卡的情况下，下面 6 家的官方页面都没有写会自动收超额费用。但各家“停”的方式不一样：

- **Neon**：存储满了不能再写入；计算时长或出站流量用完，计算会暂停。
- **Supabase**：先给宽限期，之后限制整个组织；项目闲置也会被暂停。
- **Aiven**：磁盘快满时转为只读；长期不用可能被关机。
- **Render**：不管用多少，免费数据库建好 30 天就到期。
- **Prisma Postgres**：每月操作次数用完，就不再接受查询。
- **Railway**：每月 5 美元额度用完，服务就停。

*2026 年 12 月 30 日对照各家官方页面核实。官方没写的，文中会直接说明。*

## 免费 Postgres 额度对比

| 服务 | 免费存储 | 其他主要限制 | 要绑卡吗 |
|---|---|---|---|
| [Neon](/zh/o/neon-free/) | 每个项目 1 GB，总共 20 GB | 100 个项目；每个项目每月 100 CU 小时、5 GB 出站流量 | 不用 |
| [Supabase](/zh/o/supabase-free/) | 500 MB 数据库 | 2 个活跃项目；每月 5 GB 出站流量，另有 5 GB 缓存出站流量 | 不用 |
| [Aiven](/zh/o/aiven-free/) | 1 GB | 每个组织 1 个免费 PostgreSQL；1 GB 内存；20 个连接 | 不用 |
| [Render](/zh/o/render-free/) | 1 GB | 每个工作区 1 个免费数据库；只能用 30 天 | 页面没写 |
| [Prisma Postgres](https://www.prisma.io/postgres/free) | 每个工作区 2 GB | 每月 20 万次操作（一条 SQL 算一次）；最多 50 个数据库 | 不用 |
| [Railway](/zh/o/railway-free/) | 0.5 GB 卷存储 | 每月 5 美元用量，所有服务共用 | 不用 |

## 用超了，或者放着不用，会怎样

| 服务 | 存储满了 | 当月用量用完 | 闲置 |
|---|---|---|---|
| Neon | 需要更多空间的写入会失败 | 该项目的计算暂停，到下个计费周期恢复 | 5 分钟后缩到零 |
| Supabase | 2 GB 磁盘用到 95% 转只读；超过 500 MB 配额见下文 | 先有宽限期，之后被限制 | 活跃度低约一周后暂停 |
| Aiven | 转为只读 | 没有列出每月用量上限 | 通知后可能被关机 |
| Render | 免费档页面没写 | 没有列出数据库的每月用量上限 | 用不用都是 30 天到期 |
| Prisma Postgres | 官方没写 | 停止查询，到下月 1 日恢复 | 不会暂停 |
| Railway | 免费档页面没写 | 服务停止，到下个计费周期恢复 | 会休眠，下次连接时唤醒 |

## 免费 Postgres 该选哪个

- **最怕意外账单**：选 Neon。6 家里，我们只在它的页面上同时找到“不收超额费”和“不删数据”这两条。
- **还想要登录、文件存储和 API**：选 Supabase，前提是项目每周都有一些访问。
- **访问平稳、连接不多的小应用**：选 Aiven；查询次数少的话，也可以选 Prisma Postgres。
- **演示或周末项目**：选 Render，前提是数据丢了也没关系。
- **应用已经在 Railway 上**：直接用 Railway，只要应用和数据库加起来不超过 5 美元。

## Neon 免费档：会停，并且写明不收超额费

6 家里 Neon 的规则写得最清楚。它的[免费档 FAQ](https://neon.com/faqs/free-plan-limits-and-quotas) 写明：免费档不收超额费用，超出任何一项限制都不会删数据。

具体有两种情况，见[套餐文档](https://neon.com/docs/introduction/plans)：

- **存储用完**：单个项目到 1 GB，或所有项目合计到 20 GB，需要更多空间的写入会失败。仍然可以读取、删除数据，也可以跑 `pg_dump`。
- **计算或流量用完**：用满 100 CU 小时或 5 GB 出站流量，该项目的计算会暂停，到下个计费周期或升级后恢复。其他项目不受影响。

100 CU 小时够最小的 0.25 CU 跑 400 小时，而一个月大约有 730 小时。如果应用全天不停地查数据库，不到月底就会用完。另外，`pg_dump` 也算出站流量，别等到最后才想起导出。

## Supabase 免费档：先宽限，再限制

这里有两个容易混淆的限制：

- **500 MB 是计费配额**，超过它本身不会让数据库变成只读。
- **2 GB 是磁盘的实际大小**，用到 95% 时，Supabase 会把数据库转为[只读模式](https://supabase.com/docs/guides/platform/database-size)。

超过配额后，你会收到通知，并有一段宽限期。之后还是超，就会[适用公平使用政策](https://supabase.com/docs/guides/platform/billing-faq)：可能暂停项目、把数据库设为只读，或者让 API 请求返回 402。因用量触发的限制，会在下个计费周期配额刷新后解除。宽限期只有一次。

500 MB 到底怎么算，Supabase 自己的文档说法不一：[数据库大小页面](https://supabase.com/docs/guides/platform/database-size)说是组织内所有项目加起来算，[计费页面](https://supabase.com/docs/guides/platform/org-based-billing)写的是每个项目 500 MB。如果你有两个项目，建议按更严的那种来规划。

小项目更可能先遇到的是闲置暂停。7 天内活跃度太低，免费项目会被[暂停](https://supabase.com/docs/guides/platform/project-pausing)，大约提前一周有邮件提醒，暂停后一年内可以恢复。

缓存出站流量也要留意。我自己就因为在 Supabase Storage 放公开图片，把单独计算的那 5 GB 用光了。访问量大的图片最好放到 [Cloudflare R2](/zh/o/cloudflare-storage/)，它不收出站流量费。

## Aiven 免费 PostgreSQL：磁盘快满时转只读

Aiven 的免费 PostgreSQL [没有时间限制](https://aiven.io/free-postgresql-database)，也不用绑卡。磁盘快满时，Aiven 会[打开只读模式](https://aiven.io/docs/products/postgresql/howto/prevent-full-disk)来保护数据库。你可以在单个会话里恢复写入，删掉一些数据后继续用。

代价写在[免费档文档](https://aiven.io/docs/products/postgresql/concepts/pg-free-tier)里：只有 20 个连接，没有连接池，云厂商和地域也可能被 Aiven 调整。服务刚建好几小时内没人用，或者长期没有活动，可能会被关机，之后可以自己重新开机。

有些旧文章可能还写着 5 GB。Aiven 在 2025 年 5 月已经把[免费存储降到 1 GB](https://aiven.io/changelog/6ad6c429-6c1c-4418-abfb-2ca82f927414)。

## Render 免费 Postgres：30 天到期

[Render 的免费数据库](https://render.com/docs/free)建好 30 天后到期，之后有 14 天可以升级，再不升级就会连同数据一起删除。两个时间点之前都会发邮件提醒。免费档没有备份。

免费档页面没写存满 1 GB 会怎样。Render 的[通用 Postgres 文档](https://render.com/docs/postgresql-creating-connecting)说，超出存储的数据库会被停用。

如果应用也放在 Render，绑不绑卡结果不同：工作区绑了支付方式，web 服务超出的出站流量会收费；没绑，所有免费服务会停到月底。

它适合做演示，不适合放你想长期保留的数据。

## Prisma Postgres 免费档：留意查询次数

[Prisma Postgres](https://www.prisma.io/postgres/free) 按操作次数算，不按时长算。每月免费 20 万次，平均每天约 6600 条 SQL。用完后数据库停止接受查询，到下月 1 日恢复。每个工作区有一次机会，可以临时恢复 24 小时来导出数据。

闲置的数据库不会被暂停，也没有冷启动。要小心的是查询太碎的代码：一个页面跑 20 条查询，1 万次访问就用完一个月的额度。存储满了会怎样，Prisma 自己的页面写的是[“Not stated”（未说明）](https://www.prisma.io/postgres/free-database-out-of-storage)，同时说明免费档不按用量计费。

## Railway 免费档：所有服务共用 5 美元

在 Railway 上，Postgres 和你的应用花的是同一份 5 美元。[用完之后](https://docs.railway.com/pricing/free-plan)，服务会停到下个计费周期或你升级为止，卷里的数据会保留。

试用期的规则不同：试用账号创建的卷，会在试用额度到期 30 天后删除。存重要数据之前，先确认自己在哪个套餐。

## 有免费额度，但会扣费：CockroachDB

CockroachDB 兼容 Postgres 协议，但它是另一种数据库，所以没放进表格，这里只作对照。CockroachDB Cloud 的 Basic 套餐[每月有 15 美元免费用量](https://docs.cockroachlabs.com/docs/cockroachcloud/free-trial)，约等于 5000 万请求单元加 10 GiB 存储。

要拿到这份额度，必须绑支付方式，超过 15 美元的部分会收费。想让它到上限就停，要自己[设置资源上限](https://docs.cockroachlabs.com/docs/cockroachcloud/plan-your-cluster-basic)。如果一直用试用额度、没有绑支付方式，额度结束 30 天后集群会被删除。

## 免费档有没有备份

不管选哪家，都建议定期自己导出一份。各家免费档的备份情况：

- **Supabase 和 Render**：没有备份。
- **Neon**：可以恢复到最近 6 小时内的任意时间点，变更历史上限 1 GB，另有 1 个手动快照。
- **Prisma Postgres**：可以恢复到最近 12 小时内的时间点，没有每日备份。
- **Aiven**：包含备份，但免费档页面没写保留几份。
- **Railway**：定价页和免费档页面都没提备份。

## 常见问题

### 有没有不限时间的免费 PostgreSQL 数据库？
有。Neon、Aiven、Prisma 都写明免费档没有时间限制。Render 的免费数据库只有 30 天。

### 哪家的免费存储最大？
Neon 总共可以用到 20 GB，但单个项目只有 1 GB。只算单个数据库的话，6 家里最大的是 Prisma，每个工作区 2 GB。

### 免费 Postgres 会休眠吗？
有的会。Neon 空闲 5 分钟后缩到零，Railway 的数据库闲置也会休眠，两家都会在下次连接时唤醒。Supabase 不一样：项目被暂停后，要自己去控制台恢复。Prisma 说闲置的数据库没有冷启动。

### 哪些免费 Postgres 不用绑卡？
Neon、Supabase、Aiven、Prisma Postgres 和 Railway。Render 的免费档页面没写。

### 用超了会删我的数据吗？
Neon 明确说不会。Render 是 30 天到期后，14 天内不升级就删除。其他几家，我们没有找到“超出免费额度就立刻删数据”的说法，但这不等于官方保证不删。

延伸阅读：[永远不会扣费的免费档](/zh/never-charges/)、[Supabase 的免费替代](/zh/alternatives/supabase-free/)、[Neon 的免费替代](/zh/alternatives/neon-free/)、[37 个免费档用超了会怎样](/zh/blog/free-tier-limits-december-2026/)。

免费档经常调整，正式使用前请以官方页面为准。发现内容过时，欢迎在 [GitHub 提 issue](https://github.com/CatKingAC/indieperks/issues)。
