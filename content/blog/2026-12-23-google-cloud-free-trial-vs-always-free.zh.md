---
title: "Google Cloud 免费试用 vs Always Free 免费层：哪些会扣钱"
seo_title: "Google Cloud 免费试用（300 美元）vs Always Free（2026）"
description: "对比 Google Cloud 300 美元免费试用和 Always Free 免费层：要不要绑卡、90 天后会怎样、2026 年免费额度，以及独立开发者最容易被扣费的地方。"
date: 2026-12-23
summary: "300 美元试用不会自动扣费；90 天后想继续用免费层要升级付费账号，“免费”虚拟机的公网 IP 和硬盘也可能收费。"
tags: [google-cloud, 免费档, 云额度]
---

Google Cloud 免费吗？部分免费。免费试用给新客户 300 美元，90 天内用完。Always Free（官方叫 Free Tier，免费层）是一组没有截止日期的每月免费用量。两者都要有结算账号，注册试用时必须提供信用卡或其他支付方式。

**Google Cloud 会自动扣我的卡吗？试用期间不会。** 只要你不点 Activate 升级成付费账号，额度花完或满 90 天后试用账号就关闭，资源停止运行。一旦升级，超出赠金和免费额度的部分就会从卡里扣。

*2026 年 12 月 23 日对照 Google 官方页面核实。*

## Google Cloud 免费试用 vs Always Free 对比

| | 300 美元免费试用 | Always Free 免费层 | Google for Startups Start 档 |
|---|---|---|---|
| 给什么 | 300 美元赠金 | 指定产品的每月免费用量 | 2000 美元云额度 |
| 期限 | 90 天 | 无截止日期；Google 可提前 30 天通知后调整 | 项目常见问题未写明 |
| 谁能用 | 从未为 Google Cloud、Maps、Firebase 付过费，也没开过试用 | 有状态正常的结算账号 | 成立 2 年内、有可用 MVP、商业模式清晰、打算近期找风投 |
| 绑卡 | 要（或其他支付方式） | 要有结算账号 | 要有结算账号 |
| 会不会自动扣费 | 不会 | 付费账号超额会扣 | 付费账号超出额度会扣 |

对应条目：[Google Cloud 免费试用](/zh/o/google-cloud-trial/)、[Google Cloud Always Free](/zh/o/google-cloud-always-free/)、[Google for Startups Cloud Program](/zh/o/google-for-startups/)。

## 300 美元赠金不能花在哪

打算拿赠金跑 AI？Google [免费计划页面](https://docs.cloud.google.com/free/docs/free-cloud-features)写明，300 美元不能支付：

- AI Studio 里的 Gemini API 费用
- Gemini 平台（原 Vertex AI），适用于 2026 年 11 月 16 日及之后注册试用或升级的账号
- 以托管 API 形式提供的合作伙伴模型
- Google Antigravity

试用账号还不能加 GPU、用 Cloud Marketplace、申请提高配额、创建 Windows Server 虚拟机。想免费调 Gemini，看 [Gemini API 免费档](/zh/o/gemini-api-free/)。

注册时 Google 会做一笔临时预授权，通常 0 到 1 美元，不是实际扣款。

## 90 天免费试用到期后会怎样

如果额度花完或到第 90 天时还没升级（[官方规则](https://docs.cloud.google.com/free/docs/free-cloud-features)）：

1. 试用结算账号关闭，项目的结算功能停用。
2. 试用期间建的资源全部停止。Compute Engine 里的数据会被标记删除，可能丢失。
3. 进入 30 天宽限期。期内升级，有可能找回资源。
4. 过期后试用资源永久删除。

如果在账号关闭前升级，资源会照常运行，没花完的赠金可以用到原来的 90 天到期为止。

**Always Free 的关键限制：** 它要求结算账号处于有效状态。试用账号到期就关了，所以想让免费虚拟机继续跑，必须升级成付费账号。之后不会自动停机，超额就扣钱。

## Google Cloud Always Free 免费额度（2026）

除特别注明外按月计算、按结算账号合并，用不完不结转。

| 产品 | 免费用量 | 注意 |
|---|---|---|
| Compute Engine | 1 台 e2-micro（当月总小时数）、30 GB 标准持久磁盘、北美出站 1 GB | 仅 us-west1、us-central1、us-east1；免费流量不含发往中国和澳大利亚 |
| Cloud Run（按请求计费） | 200 万次请求、18 万 vCPU 秒、36 万 GB 秒、北美出站 1 GB | 免费额按 [Tier 1 单价](https://cloud.google.com/run/pricing)折抵，贵的区域能抵的用量更少；最小实例空闲时也收费 |
| Cloud Run functions | 200 万次调用、40 万 GB 秒、20 万 GHz 秒、出站 5 GB | |
| Cloud Storage | 5 GB 月存储、5000 次 A 类和 5 万次 B 类操作、北美出站 100 GB | 仅 us-east1、us-west1、us-central1；出站不含中国和澳大利亚 |
| Firestore | 1 GiB 存储；每天 5 万次读、2 万次写、2 万次删；出站 10 GiB | 按项目算，[只限一个数据库](https://docs.cloud.google.com/firestore/quotas) |
| BigQuery | 1 TiB 查询、10 GiB 存储 | |
| Artifact Registry | 0.5 GB 存储 | 容器部署的镜像存在这里 |
| Secret Manager | 6 个有效密钥版本、1 万次访问 | |

完整列表：Google [免费计划页面](https://docs.cloud.google.com/free/docs/free-cloud-features)。

## 独立开发者最容易踩的扣费点

### “免费”虚拟机的公网 IP
免费层列出的是实例、标准磁盘和 1 GB 出站流量，没有公网 IPv4。Google [网络价格页](https://cloud.google.com/vpc/network-pricing)对标准虚拟机上使用中的 IP 收每小时 0.005 美元，每月只免 1 小时，按一个月 730 小时算约 3.65 美元。有帖子说它免费，别想当然，到账单报告里查 “External IP Charge on a Standard VM” 这个 SKU。预留了静态 IP 却没挂载，每小时 0.01 美元。

### 磁盘类型选错
只有**标准**持久磁盘免费。30 GB 均衡磁盘按[标价](https://cloud.google.com/compute/disks-image-pricing)每月约 3 美元。点创建之前看一眼启动盘类型。

### 区域选错
e2-micro 建在俄勒冈（us-west1）、爱荷华（us-central1）、南卡罗来纳（us-east1）以外，全额收费。

### 发往中国或澳大利亚的流量
虚拟机免费的 1 GB 不含这两个目的地。从爱荷华出发、走默认的 Premium 网络层级时，超出部分发往北美每 GiB 0.12 美元，发往中国大陆 0.23 美元，发往澳大利亚 0.19 美元。Standard 层级每月另有 200 GiB 免费，但要手动选择。

### 停机不等于停费
虚拟机关机后，磁盘、快照和预留的静态 IP 照样计费（临时 IP 会在关机时释放）。不用了就[删掉](https://docs.cloud.google.com/compute/docs/instances/suspend-stop-reset-instances-overview)。

### 预算提醒不会帮你止损
普通预算只[发提醒](https://docs.cloud.google.com/billing/docs/how-to/budgets)。[支出上限预算](https://docs.cloud.google.com/billing/docs/how-to/budgets-spend-caps)能暂停用量，但目前只支持 Gemini API、Agent Platform、Cloud Run、Cloud Run functions，一次只能针对一个项目的一个服务。这几项服务已于 2026 年 10 月[正式可用](https://docs.cloud.google.com/billing/docs/release-notes)。它管不到 Compute Engine，生效有延迟，超出部分照收。

## 怎么避免意外账单

1. 不急着升级；但想保留资源，要在第 90 天前升级。
2. 升级前删掉测试用的虚拟机、磁盘和静态 IP。
3. 虚拟机和存储桶放在免费区域，磁盘选标准型。
4. 设一个 1 美元的预算提醒；服务支持的话再加支出上限。
5. 部署几天后按 SKU 查一遍账单报告。
6. 项目不用了就停用它的结算功能。这会停掉项目里所有服务（包括免费的），资源可能被永久删除。

别家也有坑：[云服务踩坑汇总](/zh/blog/pitfalls-2026-12/)和[免费额度用完会怎样](/zh/blog/free-tier-limits-december-2026/)。

## 不用绑信用卡的免费档

- [Cloudflare Workers Free](/zh/o/cloudflare-workers/)：每天 10 万次请求，超限请求失败，不扣钱。
- [Netlify Free](/zh/o/netlify-free/)：每月 300 credits 硬上限，用完后名下站点全部暂停。
- [Firebase Spark](/zh/o/firebase-spark/)：不用支付方式就能用 Firestore，但没有 Cloud Functions 和 Cloud Storage。
- [Neon Free](/zh/o/neon-free/)：没有时间限制的 Postgres。
- [Supabase Free](/zh/o/supabase-free/)：两个 Postgres 项目，不活跃会被暂停。参见[免费 Postgres 数据库横向对比](/zh/blog/free-postgres-hosting-compared/)。

更多：[免绑卡的免费档](/zh/no-credit-card/)、[永远不会扣费的免费档](/zh/never-charges/)。

## 创业公司：2000 美元的 Start 档

如果你在做一家公司，[Start 档](https://cloud.google.com/startup/faq)面向成立 2 年内、有可用 MVP、商业模式清晰、打算近期找风投的创业公司。申请要填结算账号 ID，并用和官网域名一致的企业邮箱。个人博客、外包开发和咨询公司不收，是否通过由 Google 决定。参见[申请攻略](/zh/apply/google-for-startups/)。

## 常见问题

### Google Cloud 免费试用多长时间？

90 天，或 300 美元花完为止，以先到者为准。不能暂停，也不能延期。

### Cloud Storage 免费额度是多少？

us-east1、us-west1、us-central1 的区域存储每月 5 GB，操作次数和出站流量见上表。

### 不绑卡能用 Always Free 吗？

一般注册流程下不行：它需要结算账号，而开试用账号时必须提供支付方式。完全不想绑卡，就选上面那些替代品。

## 核实说明

2026 年 12 月 23 日查阅了上文链接的 Google 官方文档和价格页。免绑卡的替代方案来自 IndiePerks 数据集 [data.json](/data.json)，各条目页写有来源和上次核实日期。价格为美元标价，磁盘和公网流量价格按爱荷华区域；Google 可能随时调整，可关注[近期变动](/zh/changes/)。
