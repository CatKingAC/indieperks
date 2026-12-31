---
title: "免费额度用完会怎样？37 个免费档的超额规则对比（2026 年 12 月）"
date: 2026-12-19
updated: 2026-12-31
description: 37 个免费档里，11 个到上限就停（如 Cloudflare Workers、Netlify），5 个可能暂停或回收（如 Supabase、Vercel），只有阿里云百炼默认按量扣费，另外 17 个官方页面没写。
summary: 截至 2026 年 12 月 19 日，我们核对了 IndiePerks 收录的 74 个云、AI 与开发者优惠：37 个长期免费档中 11 个到上限就停，5 个可能暂停或回收，1 个默认按量扣费，15 个在用免费档官方页没写超额规则。
tags: [免费档, 数据, 超额规则]
---

截至 2026 年 12 月 19 日，我们把 IndiePerks 收录的 74 条云、AI 和开发工具优惠逐条看了一遍，只问一个问题：免费额度用完，或者创业额度用完之后，会发生什么？

结论：37 个长期免费档里，**11 个到上限就停**，**5 个可能暂停项目或回收资源**，**1 个默认按量扣费**（除非你手动打开“用完即停”），**3 个要升级付费才能继续用**。另外 **17 个免费档**的官方页面没写超额怎么处理。在记录了这一项的 64 条里，**36 条官方页面没写**。

下文每条都链接到 IndiePerks 上的详情页，里面有官方来源和上次核实日期。

## 总体数字

| 超额后怎么处理 | 免费档（37） | 创业额度（20） | SaaS 优惠（7） | 合计（64） |
|---|---|---|---|---|
| 只停服务，不扣钱 | 9 | 0 | 0 | 9 |
| 没绑支付方式就直接停 | 2 | 0 | 0 | 2 |
| 可能被暂停或回收 | 5 | 0 | 0 | 5 |
| 用完或到期后转标准计费 | 1 | 2 | 3 | 6 |
| 超出后需要升级付费 | 3 | 1 | 2 | 6 |
| 官方页面没写 | 17 | 17 | 2 | 36 |

另外 10 条创业项目和服务（加速器、应用商店费率、银行账户、法律模板等）没有用量上限，不在这张表里。

17 个“官方页面没写”的免费档里，有 2 个已经不在正常提供：[GitHub Models](/zh/o/github-models/) 已于 2026 年 7 月 30 日停用，[Deno Deploy](/zh/o/deno-deploy/) 约 2027 年 4 月关闭。所以目前还在用、但官方没写超额规则的免费档是 15 个。

## 到上限就停，不会多扣钱

下面 11 个免费档在额度用完后会停止服务、拒绝请求或排队等待，都不会因为超额扣费。

| 免费档 | 条目里写的规则 |
|---|---|
| [Cloudflare Workers 免费档](/zh/o/cloudflare-workers/) | 每天 10 万次请求。当天额度用完后，多出的请求返回错误 1027，额度在 00:00 UTC 重置。不用绑卡。 |
| [Netlify Free](/zh/o/netlify-free/) | 每月 300 积分硬上限，官方说不会产生费用。一个项目超额，账号下所有项目都会暂停到下个计费周期。 |
| [PostHog 免费档](/zh/o/posthog-free/) | 每月 100 万事件、5000 条录屏；到上限就停，不会扣费。不用绑卡。 |
| [Sentry Developer](/zh/o/sentry-developer/) | 1 个用户，5000 个错误和 500 万个 span。免费档不能加购。 |
| [Brevo 免费档](/zh/o/brevo-free/) | 每天 300 封。超出每日上限的事务邮件进入最多 1000 封的重试队列，再多的就不投递。 |
| [腾讯云 EdgeOne 免费版](/zh/o/tencent-edgeone-free/) | 安全加速流量和请求不计量，基础用量没有超额费用。目前是限量公测，异常高频调用可能被限速，不支持视频和大文件分发。 |
| [硅基流动免费模型](/zh/o/siliconflow-free/) | 免费模型账单为 0，速率限制固定，不会因为花钱提高。国内站 siliconflow.cn 要实名认证后才能用。 |
| [火山方舟免费推理额度](/zh/o/volcengine-ark-free/) | 额度用完后调用直接失败。要继续用，需要实名认证并开通模型服务，之后按量计费。 |
| [智谱 GLM Flash 免费模型](/zh/o/zhipu-glm-flash-free/) | GLM-4.7-Flash 和 GLM-4.6V-Flash 免费调用，免费模型有各自的速率限制。 |
| [GitHub Actions 和 Codespaces 免费额度](/zh/o/github-actions-free/) | 没绑支付方式就直接停。没设置支付方式时，Codespaces 用完就停。 |
| [Render 免费档](/zh/o/render-free/) | 没绑支付方式就直接停。服务 15 分钟没有流量就休眠；免费 Postgres 创建 30 天后过期，再过 14 天宽限期删除。 |

“停”也不一定没影响。Netlify 一个项目超额会暂停账号下所有项目；Render 就算没超额，免费数据库到期也会过期。

## 可能被暂停或回收

下面 5 个不会因为超额扣费，但可能暂停你的项目或收回资源，有时原因和用量无关。

| 免费档 | 条目里写的规则 |
|---|---|
| [Supabase 免费档](/zh/o/supabase-free/) | 最多 2 个活跃项目。一周内数据库请求太少的项目会被暂停，暂停的项目一年内可以恢复。 |
| [Vercel Hobby](/zh/o/vercel-hobby/) | 超出额度时，Vercel 可以暂停 Hobby 团队，通常 30 天后才能再用超限的功能。Hobby 只限个人或非商业用途。 |
| [Oracle Cloud Always Free](/zh/o/oracle-always-free/) | CPU、网络和内存利用率连续 7 天都低于 20%，实例可能被回收；账号闲置 30 天以上可能被暂停或终止。注册要绑卡。 |
| [Aiven 免费档](/zh/o/aiven-free/) | 最初几小时没有用量、或之后一直没有活动的免费服务，通知后可能被关机。 |
| [AWS 免费计划](/zh/o/aws-free-plan/) | 最多 6 个月、最多 200 美元额度。AWS 说满 6 个月或额度用完，以先到者为准，账号会关闭。 |

## 会扣费，或要升级付费

37 个免费档里，只有 **1 个**被标为“用完后转标准计费”：[阿里云百炼新人免费额度](/zh/o/alibaba-model-studio-free/)。默认情况下，额度用完后会继续调用并按量扣费；在控制台对每个模型打开“免费额度用完即停”，用完就会停止（调用返回 HTTP 403）。每个模型通常有 100 万 token，90 天有效。部分模型已对新用户[取消免费额度](https://www.alibabacloud.com/help/en/model-studio/removed-free-quotas)，已发放的额度仍可用到用完或过期，新上线的模型仍会发放。国内站（aliyun.com）要完成实名认证才会发放额度，而且额度只在北京地域；国际站只在新加坡地域。

另有 3 个免费档，超出后要升级到付费档：

| 免费档 | 超额后 |
|---|---|
| [Cloudflare Workers AI 免费档](/zh/o/workers-ai-free/) | 每天免费 1 万 Neurons，超出要升级 Workers Paid。 |
| [Cloudflare Email Routing / Sending](/zh/o/cloudflare-email/) | 免费档只能发给账号里已验证的地址，发给别人要 Workers Paid。 |
| [Cohere 试用 API Key](/zh/o/cohere-trial/) | 试用 key 每月 1000 次调用，上线生产要换付费 key。 |

创业额度和 SaaS 优惠的情况不一样，它们大多是限时优惠：

- [Microsoft for Startups](/zh/o/microsoft-for-startups/)：额度用完后，服务会继续运行，按标准按量价格计费。
- [Akamai Cloud Rise](/zh/o/akamai-cloud-rise/)：超出每月额度的部分当月收费，需要有效信用卡。
- [ElevenLabs Startup Grants](/zh/o/elevenlabs-startup-grants/)：12 个月到期，或额度只剩 1 万时，如果没选付费计划，账号会自动降到免费档。
- [Miro for Startups](/zh/o/miro-startups/)、[Retool for Startups](/zh/o/retool-startups/)：需要支付方式，Miro 免费期结束后不取消就按原价续费。
- [Intercom Early Stage](/zh/o/intercom-early-stage/)：超出包含量的 Fin 处理量按原价收费。
- [Notion for Startups](/zh/o/notion-startups/)：官方页面没写免费月数结束后会怎样。

## 官方页面没写

*2026 年 12 月 31 日更新：Neon 的官方页面其实写了，免费档到上限会暂停计算或禁止写入，不收超额费用。本文的统计数字仍是 12 月 19 日的快照。详见[免费 Postgres 横向对比](/zh/blog/free-postgres-hosting-compared/)。*

下面 15 个仍在提供的免费档，官方页面没有写超额后会怎样：

[Cloudflare R2 / D1 / KV 免费档](/zh/o/cloudflare-storage/)、[Firebase Spark](/zh/o/firebase-spark/)、[Fly.io 免费计划](/zh/o/fly-free/)、[Gemini API 免费档](/zh/o/gemini-api-free/)、[GitHub Pages](/zh/o/github-pages/)、[Google Cloud Always Free](/zh/o/google-cloud-always-free/)、[Groq 免费档](/zh/o/groq-free/)、[MongoDB Atlas M0](/zh/o/mongodb-atlas-m0/)、[Neon 免费档](/zh/o/neon-free/)、[OpenRouter 免费模型](/zh/o/openrouter-free/)、[Railway Free](/zh/o/railway-free/)、[Resend 免费档](/zh/o/resend-free/)、[Turso 免费档](/zh/o/turso-free/)、[Upstash Redis 免费档](/zh/o/upstash-redis-free/)、[Wave 免费档](/zh/o/wave-starter/)。

“没写”不等于“安全”。其中一些条目的详情里有相关信息，比如 Cloudflare R2 条目列出了超出免费档后 R2 Standard 存储的单价，Fly.io 条目写明每月 5 美元免费用量要绑卡才有。站内的 [2026 年 12 月踩坑汇总](/zh/blog/pitfalls-2026-12/)整理了真实用户遇到的 R2 意外扣费案例。打算长期依赖某一个的话，最好去官方定价页确认，能设用量提醒的就设上。

## 要不要绑卡

74 条里，**18 条明确不用绑卡**，**6 条明确要绑卡**，其余没有记录这一项。

要绑卡的 6 条：[Oracle Cloud Always Free](/zh/o/oracle-always-free/)、[Fly.io 免费计划](/zh/o/fly-free/)、[Akamai Cloud Rise](/zh/o/akamai-cloud-rise/)、[PostHog for Startups](/zh/o/posthog-startups/)、[Miro for Startups](/zh/o/miro-startups/)、[Retool for Startups](/zh/o/retool-startups/)。

免费档里，16 个明确不用绑卡，2 个要绑卡。Fly.io 不绑卡只有 1 美元一次性额度，绑卡后每月 5 美元用量；Oracle 不接受 PIN 借记卡、虚拟卡和预付卡。

## 能不能自己申请

74 条里有 69 条写明可以自己申请，另外 5 条官方页没写申请条件：阿里云国际站创业扶持计划、OVHcloud 创业计划、腾讯云实时音视频创业计划、DigitalOcean Hatch（申请已暂停）和 GitHub Models（已停用）。从 2026 年 12 月 16 日起，IndiePerks 只收录可以自己申请的项目。

## 和国内开发者有关的几点

- 国内厂商的免费 AI 额度大多“用完就停”：硅基流动、火山方舟、智谱 GLM Flash，还有腾讯云 EdgeOne 免费版，都标为“只停服务，不扣钱”。例外是阿里云百炼，默认按量扣费，要手动开“免费额度用完即停”。
- 硅基流动国内站、火山方舟（继续使用时）、阿里云百炼国内站、腾讯云 × NVIDIA 初创加速计划，都要求实名认证（腾讯这项要求企业实名）。
- [Gemini API 免费档](/zh/o/gemini-api-free/)在中国大陆和香港不可用。
- [Google Cloud 免费试用](/zh/o/google-cloud-trial/)的详情页有一条用户反馈（标注为官方确认）：注册国家列表里没有中国大陆。这是用户反馈，不是 data.json 里的字段。

## 一套超额就停、不会扣费的免费组合

如果希望额度用完就停、不产生账单，可以参考：托管用 Cloudflare Workers，统计和报错用 PostHog 或 Sentry，邮件用 Brevo，免费模型调用用硅基流动、火山方舟或智谱 GLM Flash。数据库可以用 Neon，它写明免费档不收超额费用（见上文更新）；选别家的话，先自己确认超额规则。

## 数据和转载

完整数据在 [https://indieperks.dev/data.json](https://indieperks.dev/data.json)，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 协议。转载本文的表格和数字时，请注明 IndiePerks 并附链接。机器人每天会重新读取各条的官方页面，数字可能变化，每条详情页都写了上次核实日期。各项规则经常调整，使用前请以官方页面为准。

发现过时或错误的地方，可以在详情页点“报告变更或错误”，或者在 GitHub 提 issue。
