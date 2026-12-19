// Hand-written search titles and descriptions for pages that get a lot of search impressions. Every other page
// uses the templates in build.mjs, which stay the fallback.
//
// Keyed by language-neutral path. Each language gets title(c) and desc(c); c holds values computed at build time,
// so nothing here goes stale on its own:
//   c.checked  date the entry was last checked (YYYY-MM-DD)   c.month  the same as "Dec 2026"
//   c.year     year of that check                              c.n      number of alternatives (alternatives pages)
//
// Rules: say nothing the entry's YAML doesn't say. English titles <= 65 characters and descriptions <= 160 (the
// build fails otherwise).
//
// basis: { offerId: last_verified } of every entry whose facts the copy repeats, as it was when the copy was
// written. When one of them is verified again (its last_verified changes), the page falls back to the template
// and the build prints a warning, so the copy is reread before it is used again.
// alts: on an alternatives page whose copy names the alternatives, the ids it names. If the list on the page
// changes, the page falls back the same way.
export const SEO = {
  '/o/google-cloud-trial/': {
    basis: { 'google-cloud-trial': '2026-12-08' },
    en: {
      title: (c) => `Google Cloud Free Trial: $300 Credit for 90 Days (${c.year})`,
      desc: (c) => `$300 for new Google Cloud users, valid 90 days; a personal account is enough. Upgrade to paid and unused credit stays until day 90. Checked ${c.month}.`,
    },
    zh: {
      title: () => 'Google Cloud 免费试用：新用户 300 美元，90 天有效',
      desc: (c) => `Google Cloud 新用户送 300 美元，90 天内有效，个人账号就能领。升级成付费账号后，没用完的额度保留到第 90 天。${c.checked} 核实。`,
    },
  },
  '/o/siliconflow-free/': {
    basis: { 'siliconflow-free': '2026-12-11' },
    en: {
      title: (c) => `SiliconFlow Free Models: Which APIs Are Free (${c.year})`,
      desc: () => 'Free SiliconFlow models incl. GLM-Z1-9B, Hunyuan-MT-7B, BGE and Kolors, billed at 0 with fixed rate limits. Needs real-name verification on siliconflow.cn.',
    },
    zh: {
      title: (c) => `硅基流动免费模型：哪些 API 能免费调用（${c.year}）`,
      desc: (c) => `硅基流动免费模型包括 GLM-Z1-9B、混元 MT-7B、BGE 向量模型和可图 Kolors，账单记 0 元，限流固定。国内站 siliconflow.cn 要先实名认证。${c.checked} 核实。`,
    },
  },
  '/o/google-cloud-always-free/': {
    basis: { 'google-cloud-always-free': '2026-12-08' },
    en: {
      title: () => 'Google Cloud Always Free Tier: e2-micro VM & Cloud Run',
      desc: () => 'Google Cloud Always Free: one e2-micro VM (Oregon, Iowa or South Carolina), 30 GB disk, 1 GB North America egress and 2M Cloud Run requests a month.',
    },
    zh: {
      title: () => 'Google Cloud 永久免费档：e2-micro 虚拟机和 Cloud Run',
      desc: (c) => `Google Cloud 永久免费档：一台 e2-micro 虚拟机（限俄勒冈、爱荷华、南卡罗来纳），30 GB 磁盘，每月 1 GB 北美出站流量和 200 万次 Cloud Run 请求。${c.checked} 核实。`,
    },
  },
  '/o/google-for-startups/': {
    basis: { 'google-for-startups': '2026-12-08' },
    en: {
      title: () => 'Google for Startups Cloud Program: Up to $350K Credits',
      desc: (c) => `Google for Startups Cloud: up to $350K over two years for funded startups; the $2,000 Start tier doesn't state a funding requirement. Checked ${c.month}.`,
    },
    zh: {
      title: () => 'Google for Startups 云计划：最高 35 万美元额度',
      desc: (c) => `Google for Startups 云计划：已融资的创业公司两年最高 35 万美元；另有 2000 美元的 Start 档，页面没写必须已融资。可以自己申请。${c.checked} 核实。`,
    },
  },
  '/o/github-pages/': {
    basis: { 'github-pages': '2026-12-08' },
    en: {
      title: () => 'Is GitHub Pages Free? Limits: 1 GB Sites, 100 GB/Month',
      desc: (c) => `Yes, GitHub Pages is free: static sites up to 1 GB each, 100 GB bandwidth a month (soft limit), no credit card, public repos on free accounts. Checked ${c.month}.`,
    },
    zh: {
      title: () => 'GitHub Pages 免费吗？限制：站点 1 GB、每月 100 GB 流量',
      desc: (c) => `GitHub Pages 免费：静态站最大 1 GB，每月 100 GB 流量（软限制），不用绑卡，免费账号只能用公开仓库；不能跑网店这类以交易为主的网站。${c.checked} 核实。`,
    },
  },
  '/o/tencent-edgeone-free/': {
    basis: { 'tencent-edgeone-free': '2026-12-11' },
    en: {
      title: () => 'Tencent EdgeOne Free Plan: Unmetered CDN (Limited Beta)',
      desc: () => 'EdgeOne Free: CDN and security acceleration, unmetered traffic and requests, no overage fees for basic use. Limited beta: share a speed test or redeem a code.',
    },
    zh: {
      title: () => '腾讯云 EdgeOne 免费版：流量不计量的 CDN（限量公测）',
      desc: (c) => `EdgeOne 免费版：CDN 和安全加速，流量和请求都不计量，基础用量不收超额费。目前还是限量公测，分享测速结果或用兑换码领取。${c.checked} 核实。`,
    },
  },
  '/o/oracle-always-free/': {
    basis: { 'oracle-always-free': '2026-12-08' },
    en: {
      title: () => 'Oracle Cloud Always Free: 2 OCPU Arm, 12 GB, 200 GB',
      desc: () => 'Oracle Always Free: Arm A1 instances totaling 2 OCPUs and 12 GB RAM, 200 GB block storage. Card required at sign-up. Idle instances may be reclaimed.',
    },
    zh: {
      title: () => 'Oracle Cloud 永久免费：Arm 2 OCPU、12 GB 内存、200 GB 存储',
      desc: (c) => `Oracle 永久免费档：Arm A1 实例合计 2 OCPU、12 GB 内存，块存储 200 GB。注册要绑卡，利用率太低的实例可能被回收。${c.checked} 核实。`,
    },
  },
  '/o/alibaba-model-studio-free/': {
    basis: { 'alibaba-model-studio-free': '2026-12-11' },
    en: {
      title: () => 'Alibaba Model Studio Free Quota: ~1M Tokens per Model, 90 Days',
      desc: (c) => `New users get about 1M free tokens per Qwen model, valid 90 days. Once it runs out, calls are billed unless you turn on "Free Quota Only". Checked ${c.month}.`,
    },
    zh: {
      title: () => '阿里云百炼免费额度：每模型约100万token，90天有效',
      desc: (c) => `新用户每个通义千问模型约100万免费token，90天有效。默认用完按量扣费，需开“免费额度用完即停”。国内站需实名认证。${c.checked}核实。`,
    },
  },
  '/alternatives/openrouter-free/': {
    alts: ['gemini-api-free', 'groq-free', 'workers-ai-free', 'cohere-trial', 'siliconflow-free', 'zhipu-glm-flash-free'],
    en: {
      title: (c) => `Best OpenRouter Alternatives: ${c.n} Free AI API Tiers (${c.year})`,
      desc: (c) => `Best free OpenRouter alternatives in ${c.year}: Groq, Gemini API, Cloudflare Workers AI, Zhipu GLM Flash, SiliconFlow and Cohere, compared on limits.`,
    },
    zh: {
      title: (c) => `OpenRouter 替代方案：${c.n} 个免费 AI API 对比（${c.year}）`,
      desc: (c) => `${c.year} 年 OpenRouter 的免费替代：Groq、Gemini API、Cloudflare Workers AI、智谱 GLM Flash、硅基流动和 Cohere，按额度、超额规则和地区限制逐项对比。`,
    },
  },
  '/alternatives/render-free/': {
    basis: { 'render-free': '2026-12-08' },
    en: {
      title: (c) => `Render Free Plan Limits & ${c.n} Free Alternatives (${c.year})`,
      desc: (c) => `Render free plan limits: 750 hours a month, sleeps after 15 idle minutes, free Postgres expires after 30 days. Compared side by side with ${c.n} free alternatives.`,
    },
    zh: {
      title: (c) => `Render 免费版限制和 ${c.n} 个免费替代方案（${c.year}）`,
      desc: (c) => `Render 免费版限制：每月 750 小时，15 分钟没流量就休眠，免费 Postgres 30 天过期。和 ${c.n} 个免费替代方案逐项对比，${c.checked} 核实。`,
    },
  },
};
