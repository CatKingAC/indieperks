// Build the static site from data/offers and content/blog into dist/. No framework.
// English is served at /, Simplified Chinese at /zh/, linked with hreflang.
import { mkdirSync, writeFileSync, rmSync, cpSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import YAML from 'yaml';
import { marked } from 'marked';
import { markSvg } from './brand.mjs';
import { renderOg } from './og.mjs';
import { renderEmail } from './email.mjs';
import { SEO } from './seo.mjs';
import { ROOT, loadOffers, loadShowcase, REPORT_TYPES, REPORT_CONFIDENCE, REPORT_STALE_DAYS, SHOWCASE_CATEGORIES, CATEGORIES, KINDS, OVER_LIMIT, COUNTRIES, HQ_GROUPS, REGION_LIMITS, daysSince, STALE_DAYS } from './lib.mjs';

export const SITE = 'https://indieperks.dev';
const REPO = 'https://github.com/CatKingAC/indieperks';
const X_HANDLE = 'CatKingAC';
// Showcase entries made by a maintainer get a visible disclosure tag (keep in sync with scripts/showcase-maker.mjs).
const MAINTAINERS = ['CatKingAC'];
const DIST = join(ROOT, 'dist');
const BLOG_DIR = join(ROOT, 'content', 'blog');
const CONTACT = 'support@indieperks.dev';
// Google "favorites" (formerly preferred sources): readers who add the site see it more often in Top Stories and AI answers
const GOOGLE_FAVORITE = 'https://www.google.com/preferences/favorites?q=indieperks.dev';
const ABOUT_UPDATED = '2026-12-23'; // bump when the About page text changes (sitemap lastmod)
const SUBSCRIBE_UPDATED = '2026-12-14'; // same for the Subscribe page
// Kit (kit.com) form ids for the monthly email, one form per language. They are public by design (Kit's own embed
// code shows them). While an id is null the email box is hidden and only the RSS feeds are offered.
const KIT_FORMS = { en: process.env.KIT_FORM_EN || '10315875', zh: process.env.KIT_FORM_ZH || '10315879' };
// Static files are cached for a day, so links carry a content hash: a changed file gets a new URL at once.
const asset = (file) => `/${file}?v=${createHash('sha256').update(readFileSync(join(ROOT, 'src', 'public', file))).digest('hex').slice(0, 10)}`;
const INDEXNOW_KEY = '5f0c3a9e2b7d4e81a6c94f2d7b3e1a08';
const LANGS = ['en', 'zh'];
const PREFIX = { en: '', zh: '/zh' };
const HTML_LANG = { en: 'en', zh: 'zh-CN' };

// ---------- UI strings ----------
// Category page titles, written around what people search for
const CAT_TITLES = {
  en: {
    hosting: 'Free hosting and cloud credits for side projects and startups',
    database: 'Free database hosting: Postgres, MongoDB and Redis free tiers',
    ai: 'Free AI API credits and LLM free tiers for developers',
    devtools: 'Free dev tools for startups: analytics, error tracking and CI',
    email: 'Free email API and email hosting for developers',
    payments: 'Lower app store fees and no-fee banking for indie developers',
    legal: 'Free legal templates, mentoring and accounting for founders',
    accelerator: 'Startup accelerators indie founders can apply to',
  },
  zh: {
    hosting: '免费服务器和云托管：独立开发者能用的云额度',
    database: '免费数据库：Postgres、MongoDB、Redis 免费额度',
    ai: '免费 AI API 和大模型额度：开发者能用的免费档',
    devtools: '免费开发工具：数据分析、错误监控和 CI',
    email: '免费邮件 API 和域名邮箱',
    payments: '应用商店降佣和免月费企业账户：独立开发者收款',
    legal: '免费法律模板、创业导师和记账工具',
    accelerator: '独立开发者可以申请的创业加速器',
  },
};

// Categories too small for a page of their own. Their entries are listed on a hub page (a SaaS group on /saas/,
// incorporation on /going-global/), and the old /c/<cat>/ URLs redirect there. A category page that repeats a
// hub's entries would compete with it in search.
const CAT_HUBS = { productivity: 'saas', customer: 'saas', analytics: 'saas', company: 'going-global' };
const PAGE_CATS = Object.keys(CATEGORIES).filter((c) => !CAT_HUBS[c]);
const catPath = (cat) => (CAT_HUBS[cat] ? `/${CAT_HUBS[cat]}/` : `/c/${cat}/`);
// Breadcrumb for an entry: its category page, or the hub that lists it
const catCrumb = (cat, lang) => {
  const hub = CAT_HUBS[cat];
  if (!hub) return { slug: cat, label: CATEGORIES[cat][lang], path: `${PREFIX[lang]}/c/${cat}/` };
  return { slug: hub, label: (GUIDES[hub] ?? LISTS[hub])[lang].h1, path: `${PREFIX[lang]}/${hub}/` };
};

// Ledes for categories that aren't about credits or free tiers (the default lede says "programs and free tiers")
const CAT_LEDES = {
  en: {
    payments: (n) => `${n} entries on getting paid: lower app store fees, business accounts and payment tools, each with who can use it and the date it was last checked against the official page.`,
    legal: (n) => `${n} free legal, mentoring and accounting resources, each with who can use it and the date it was last checked against the official page.`,
    accelerator: (n) => `${n} accelerators you can apply to directly, with what they invest or offer, where they run, and the date each was last checked against the official page.`,
  },
  zh: {
    payments: (n) => `共 ${n} 条和收款有关的资源：应用商店降佣、企业账户和收款工具，每条都写明适用对象和最近一次对照官方页面核实的日期。`,
    legal: (n) => `共 ${n} 条免费的法律、导师和记账资源，每条都写明适用对象和最近一次对照官方页面核实的日期。`,
    accelerator: (n) => `共 ${n} 个可以直接申请的加速器，写明投资条款或提供的支持、举办地点，以及最近一次对照官方页面核实的日期。`,
  },
};

// Category meta descriptions, written by hand per category (a template reads badly: "12 ai models credits")
const CAT_DESCS = {
  en: {
    hosting: (n) => `${n} free hosting plans and cloud credit programs for side projects and startups, with eligibility, over-limit behavior and verification dates.`,
    database: (n) => `${n} free database tiers and database startup credits (Postgres, MongoDB, Redis and more), with limits, over-limit behavior and verification dates.`,
    ai: (n) => `${n} free AI API tiers and AI startup credit programs for developers, with rate limits, eligibility and verification dates.`,
    devtools: (n) => `${n} free plans and startup programs for dev tools: analytics, error tracking and CI, with limits and verification dates.`,
    email: (n) => `${n} free email API and email hosting plans for developers, with sending limits, over-limit behavior and verification dates.`,
    payments: (n) => `${n} ways to keep more of what you earn: reduced App Store and Google Play fees and no-fee business accounts, with eligibility and verification dates.`,
    legal: (n) => `${n} free legal, mentoring and accounting resources for founders: SAFE templates, free mentors and free bookkeeping, with who can use them and verification dates.`,
    accelerator: (n) => `${n} startup accelerators you can apply to directly, with what they invest or offer, where they run and verification dates.`,
  },
  zh: {
    hosting: (n) => `${n} 条独立开发者能用的免费服务器、云托管和云额度，附申请门槛、超额规则和核实日期。`,
    database: (n) => `${n} 条免费数据库和数据库创业额度（Postgres、MongoDB、Redis 等），附额度限制、超额规则和核实日期。`,
    ai: (n) => `${n} 条开发者能用的免费 AI API 和大模型创业额度，附速率限制、申请门槛和核实日期。`,
    devtools: (n) => `${n} 条开发工具的免费档和创业优惠：数据分析、错误监控和 CI，附额度限制和核实日期。`,
    email: (n) => `${n} 条免费邮件 API 和域名邮箱方案，附发信限制、超额规则和核实日期。`,
    payments: (n) => `${n} 条帮独立开发者少交手续费的办法：App Store 和 Google Play 降佣、免月费企业账户，附申请条件和核实日期。`,
    legal: (n) => `${n} 条免费的法律、导师和记账资源：SAFE 融资模板、免费创业导师、免费记账工具，附适用对象和核实日期。`,
    accelerator: (n) => `${n} 个可以直接申请的创业加速器，附投资条款、举办地点和核实日期。`,
  },
};

const T = {
  en: {
    siteTitle: 'IndiePerks · Startup credits and free tiers for indie developers',
    switchLabel: '中文', heroCmd: 'indieperks --for indie-devs --verified',
    heroH1: 'Cloud <em>credits</em> and <em>free tiers</em><br>indie developers can actually get',
    heroLede: ({ total, core, saas }) => `Cloudflare, Google, AWS, Vercel, Supabase, the AI platforms, and providers from China and Europe. Every entry tells you <b>whether you can apply on your own</b>, <b>where the company is based and who it's open to</b>, <b>what happens when you go over</b>, and <b>when it was last verified</b>. ${total} entries (${core} startup credits, free tiers and programs, plus ${saas} SaaS deals), open source, and a bot checks the official pages every day.`,
    stats: ['offers', 'self-apply', 'changes / 90d', 'last check'],
    recent: 'Recent changes', allChanges: 'all changes →',
    search: 'Search Cloudflare, databases, AI…   press / to focus',
    all: 'All', chips: { self: 'self-apply', nocard: 'no card', safe: 'never charges', open: 'no region limit', showended: 'show retired' },
    hqAny: 'HQ anywhere', hqChip: (g) => `HQ ${g}`,
    resultAll: (n) => `// ${n} entries`, resultSome: (n, t) => `// showing ${n} of ${t}`, items: 'items',
    tags: { paused: 'paused', ending: 'shutting down', ended: 'retired', self: 'self-apply', vc: 'needs VC', foreign: 'open to founders abroad', nocard: 'no card', card: 'card required', noncommercial: 'non-commercial', over: 'over limit', hq: 'HQ', dealEnd: 'after the deal' },
    fresh: (date) => `checked ${date}`, official: 'official ↗', free: 'FREE',
    facts: { provider: 'provider', hq: 'hq', regions: 'regions', max: 'max', deal: 'deal', over: 'over_limit', dealEnd: 'after_deal', verified: 'last_checked', unchanged: 'unchanged_for', official: 'official' },
    details: 'Details', gotchas: 'Gotchas', notes: 'Hands-on notes', notePost: 'original post', changelog: 'Changelog', sources: 'Sources',
    reports: 'Reported pitfalls', reportsIntro: 'What people have described in public posts, retold in our words with a link to each post. These are reports, not official rules, and things may have changed since.',
    reportsMore: (n) => `${n} older reports`, reportsShare: 'Hit something like this? Share what happened', outdated: 'may be outdated', gone: 'post removed',
    manual: 'manual check', watched: 'watched daily',
    report: 'Report a change or mistake', edit: 'Edit on GitHub ↗',
    changesTitle: 'Recent changes', changesLede: 'Adjustments, shutdowns and new rules across credits and free tiers, newest first. Follow them by <a href="/changes.xml">RSS</a> or <a href="/subscribe/">email</a>.',
    changesDesc: 'Latest changes to cloud credits and free tiers for indie developers.',
    blogTitle: 'Blog', blogLede: 'Occasional write-ups for indie developers: monthly roundups, applying for credits, combining free tiers, lessons learned.', noPosts: '// no posts yet',
    blogDesc: 'The IndiePerks blog: monthly roundups of cloud credits and free tiers, how to apply, and lessons learned by indie developers.',
    share: 'share:', copy: 'copy link', copied: 'copied ✓', allPosts: '← all posts', enOnly: 'English',
    published: 'Published', lastUpdated: 'Last updated', relatedPosts: 'Related posts', latestPosts: 'Latest posts', morePosts: 'all posts →',
    aboutTitle: 'About & contributing',
    aboutDesc: 'How IndiePerks tracks cloud credits and free tiers for indie developers, how official pages are checked every day, and how to contribute.',
    offerTitle: (name, kind) => (kind === 'credits' ? fitTitle([`How to apply for ${name}: eligibility and credits`, `${name}: how to apply and who qualifies`, `${name}: how to apply`, `How to apply for ${shortName(name)}: eligibility and credits`, `${shortName(name)}: how to apply`]) : kind === 'saas' ? `${name}: the startup deal and who qualifies` : kind === 'support' ? `${name}: who can get it and how` : `${name}: free tier limits and rules`),
    offerDesc: (v, o) => {
      const base = `${/[.!?]$/.test(v.summary) ? v.summary : `${v.summary}.`} Checked ${lastChecked(o)}.`;
      const full = `${base} ${o.self_apply ? 'You can apply on your own.' : o.self_apply === false ? 'Needs a VC or accelerator referral.' : ''}`.trim();
      return full.length <= 160 ? full : base.length <= 160 ? base : clip(v.summary, 160); // search results cut descriptions at about 160 characters
    },
    catTitle: (c, cat) => CAT_TITLES.en[cat] ?? `${c}: credits and free tiers for indie developers`,
    catLede: (c, n, cat) => CAT_LEDES.en[cat]?.(n) ?? `${n} ${c.toLowerCase()} programs and free tiers, each with eligibility, limits and the date it was last checked against the official page.`,
    catDesc: (c, n, cat) => CAT_DESCS.en[cat]?.(n) ?? `${n} credits and free tiers in ${c.toLowerCase()} for indie developers, with eligibility, over-limit behavior and verification dates.`,
    related: 'More in this category', home: 'Home', categories: 'Browse by category',
    data: 'data', contact: 'contact',
    footer: 'Data comes from official pages, and every entry shows when it was verified. Programs change often, so confirm on the official page before applying.',
    homeDesc: ({ total, core, saas }) => `${total} perks for indie developers: ${core} startup credits, free tiers and programs, plus ${saas} SaaS deals. See who can apply without a VC and when each was checked.`,
    notFound: 'no such file or directory', backHome: 'Back to home',
    notFoundDesc: 'This page does not exist. Browse startup credits and free tiers for indie developers on the IndiePerks homepage.',
    rssChanges: 'IndiePerks changes', rssBlog: 'IndiePerks blog', rssAll: 'IndiePerks',
    subTitle: 'Subscribe', subDesc: 'Get IndiePerks updates by RSS or a monthly email: new posts, and every change to cloud credits and free tiers.',
    subLede: 'Two ways to keep up. Pick whatever fits how you read.',
    subBoxTitle: 'Stay in the loop',
    subBoxText: 'One email a month with the roundup of credits and free tiers. Or follow by RSS.',
    emailTitle: 'Monthly email', emailText: 'The monthly roundup in your inbox: new programs, cuts and rule changes, checked against the official pages. One email a month, no ads, unsubscribe any time.',
    emailLabel: 'Email address', emailPlaceholder: 'you@example.com', emailButton: 'subscribe',
    emailOk: 'Almost done. Check your inbox and click the confirmation link.', emailErr: 'That did not work. Check the address and try again.',
    rssTitle: 'RSS feeds', rssText: 'Paste a feed URL into any RSS reader (Feedly, Inoreader, NetNewsWire, Readwise…). Most people only need the first one.',
    feeds: {
      all: ['All updates', 'Blog posts and data changes in one feed. Recommended.'],
      blog: ['Blog only', 'Monthly roundups and longer posts.'],
      changes: ['Changes only', 'One item for every change to an entry: new programs, cuts, shutdowns.'],
    },
    copyFeed: 'copy URL', moreWays: 'all ways to subscribe →',
    favTitle: 'Favorite on Google', favText: 'Add IndiePerks to your favorite sources in Google Search, and Google shows our pages more often in Top Stories and AI answers when they match what you search for.',
    favButton: 'Add to Google favorites ↗', favFoot: 'favorite on Google',
    moreLists: 'More lists', badgeTitle: 'Badge for your README', badgeText: 'Using this in an open-source project? This badge shows its current status (the date we last checked it, or that it is paused, ending or retired) and links to its entry on IndiePerks.', badgeCopy: 'copy Markdown', altLink: (n) => `Free alternatives to ${n}, compared →`,
  },
  zh: {
    siteTitle: 'IndiePerks · 独立开发者创业优惠和云服务免费额度',
    switchLabel: 'English', heroCmd: 'indieperks --lang zh --verified',
    heroH1: '独立开发者能拿的<br><em>云额度</em>和<em>免费档</em>',
    heroLede: ({ total, core, saas }) => `Cloudflare、Google、AWS、Vercel、Supabase、各家 AI 平台，还有中国和欧洲的云厂商。每一条都写清楚<b>能不能自己申请</b>、<b>公司在哪、有没有地区限制</b>、<b>超额以后会怎样</b>，以及<b>哪天核实的</b>。共 ${total} 条（${core} 条创业额度、免费额度和创业项目，另有 ${saas} 个 SaaS 优惠），开源维护，机器人每天盯着官方页面。`,
    stats: ['offers', 'self-apply', 'changes / 90d', 'last check'],
    recent: '最近变化', allChanges: '全部变化 →',
    search: '搜索 Cloudflare、数据库、AI…   按 / 聚焦',
    all: '全部', chips: { self: '可自己申请', nocard: '不用绑卡', safe: '超额不扣钱', open: '无地区限制', showended: '显示已下线' },
    hqAny: '总部不限', hqChip: (g) => g,
    resultAll: (n) => `// 共 ${n} 条`, resultSome: (n, t) => `// 筛出 ${n} / ${t} 条`, items: '条',
    tags: { paused: '暂停申请', ending: '即将下线', ended: '已下线', self: '可自己申请', vc: '需风投背书', foreign: '海外创始人可用', nocard: '不用绑卡', card: '要绑卡', noncommercial: '不能商用', over: '超额', hq: '总部', dealEnd: '优惠结束后' },
    fresh: (date) => `${date} 核实`, official: '官方页面 ↗', free: 'FREE',
    facts: { provider: '提供方', hq: '公司总部', regions: '地区限制', max: '最高额度', deal: '优惠', over: '超额后', dealEnd: '优惠结束后', verified: '上次核实', unchanged: '多久没变', official: '官方页面' },
    details: '详情', gotchas: '要注意的坑', notes: '实测笔记', notePost: '原帖', changelog: '变更记录', sources: '数据来源',
    reports: '大家踩过的坑', reportsIntro: '这些是网友公开发布的经历，由我们转述并附上原帖链接。它们是个人报告，不是官方规则，之后情况也可能有变。',
    reportsMore: (n) => `更早的 ${n} 条`, reportsShare: '你也遇到过？说说你的经历', outdated: '可能已过时', gone: '原帖已删除',
    manual: '需手动核实', watched: '每日自动检测',
    report: '报告变化或错误', edit: '在 GitHub 上修改 ↗',
    changesTitle: '最近变化', changesLede: '各家额度和免费档的调整、下线和新规则，按时间倒序。可以用 <a href="/zh/changes.xml">RSS</a> 或<a href="/zh/subscribe/">邮件</a>订阅。',
    changesDesc: '独立开发者云额度、创业项目和免费档的最新调整、暂停和下线记录，按时间倒序，每条都附官方来源和核实日期。',
    blogTitle: '博客', blogLede: '给独立开发者的不定期文章：每月合集、额度怎么申请、免费档怎么搭、踩过的坑。', noPosts: '// 还没有文章',
    blogDesc: 'IndiePerks 博客：每月整理独立开发者能拿的云额度和免费档，以及申请方法和踩坑记录。',
    share: '分享：', copy: '复制链接', copied: '已复制 ✓', allPosts: '← 所有文章', enOnly: '英文',
    published: '发布', lastUpdated: '更新', relatedPosts: '相关文章', latestPosts: '最新文章', morePosts: '所有文章 →',
    aboutTitle: '关于和贡献',
    aboutDesc: 'IndiePerks 如何整理独立开发者的云额度和免费档、每天如何对照官方页面核实，以及如何参与贡献。',
    offerTitle: (name, kind) => (kind === 'credits' ? `${name} 怎么申请：申请条件和额度` : kind === 'saas' ? `${name} 创业优惠：折扣和申请条件` : kind === 'support' ? `${name}：申请条件和使用方法` : name.endsWith('额度') ? `${name}：限制和规则` : name.includes('免费') ? `${name}：额度限制和规则` : `${name} 免费额度：限制和规则`),
    offerDesc: (v, o) => `${v.summary}。${lastChecked(o)} 核实。${o.self_apply ? '可以自己申请。' : o.self_apply === false ? '需要风投或孵化器推荐。' : ''}`.replace('。。', '。'),
    catTitle: (c, cat) => CAT_TITLES.zh[cat] ?? `${c}：独立开发者能用的额度和免费档`,
    catLede: (c, n, cat) => CAT_LEDES.zh[cat]?.(n) ?? `共 ${n} 条${c}相关的额度和免费档，每条都写明申请门槛、额度限制和最近一次对照官方页面核实的日期。`,
    catDesc: (c, n, cat) => CAT_DESCS.zh[cat]?.(n) ?? `${n} 条独立开发者能用的额度和免费档（${c}），附申请门槛、超额规则和核实日期。`,
    related: '同类的其他项目', home: '首页', categories: '按类别浏览',
    data: '数据', contact: '联系',
    footer: '数据来自各家官方页面，每条都标了核实日期。额度和条件经常调整，申请前请点开官方链接确认。',
    homeDesc: ({ total, core, saas }) => `独立开发者优惠共 ${total} 条：${core} 条创业额度、免费额度和创业项目，另有 ${saas} 个 SaaS 优惠。写清能否自己申请、超额会怎样，每条标注核实日期。`,
    notFound: '没有这个页面', backHome: '回到首页',
    notFoundDesc: '没有这个页面。可以回到 IndiePerks 首页，查看独立开发者可用的创业额度和免费额度。',
    rssChanges: 'IndiePerks 变更', rssBlog: 'IndiePerks 博客', rssAll: 'IndiePerks 中文',
    subTitle: '订阅', subDesc: '用 RSS 或每月一封邮件订阅 IndiePerks：新文章，以及云额度和免费档的每一次变化。',
    subLede: '两种方式，按你的阅读习惯选一个就行。',
    subBoxTitle: '订阅更新',
    subBoxText: '每月一封邮件，整理当月的额度和免费档变化。也可以用 RSS 订阅。',
    emailTitle: '每月邮件', emailText: '每月合集直接发到邮箱：新项目、额度缩水、规则调整，都对照官方页面核实过。每月一封，没有广告，随时退订。',
    emailLabel: '邮箱地址', emailPlaceholder: 'you@example.com', emailButton: '订阅',
    emailOk: '还差一步：去邮箱点一下确认链接。', emailErr: '没成功，检查一下邮箱地址再试一次。',
    rssTitle: 'RSS 订阅源', rssText: '把订阅地址粘贴到任意 RSS 阅读器（Feedly、Inoreader、NetNewsWire、Folo 等）。大多数人订第一个就够了。',
    feeds: {
      all: ['全部更新', '博客文章和数据变更合在一起，推荐订这个。'],
      blog: ['只看博客', '每月合集和长文。'],
      changes: ['只看变更', '每条数据变化一条：新项目、额度缩水、下线。'],
    },
    copyFeed: '复制地址', moreWays: '所有订阅方式 →',
    favTitle: '在 Google 收藏', favText: '把 IndiePerks 加到 Google 搜索的收藏来源里，以后搜到相关内容时，Google 会在焦点新闻和 AI 回答里更多展示本站的页面。',
    favButton: '加入 Google 收藏 ↗', favFoot: '在 Google 收藏',
    moreLists: '更多清单', badgeTitle: '放进 README 的徽章', badgeText: '在开源项目里用到了它？这个徽章会显示它当前的状态（我们上次核实的日期，或者已暂停、即将结束、已下线），并链接到 IndiePerks 上的条目。', badgeCopy: '复制 Markdown', altLink: (n) => `${n} 的免费替代方案对比 →`,
  },
};

const { offers, errors } = loadOffers();
const showcase = loadShowcase();
errors.push(...showcase.errors);
if (errors.length) {
  console.error('Data has errors; run npm run validate first');
  process.exit(1);
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const linkify = (s) => esc(s).replace(/https?:\/\/[^\s）)，,]+/g, (u) => `<a href="${u}" rel="noopener">${u}</a>`);
const usd = (n) => (n == null ? '' : n >= 10000 ? `$${n / 1000}K` : `$${n.toLocaleString('en-US')}`);
const usdLong = (n, lang) => (n == null ? '' : lang === 'zh' ? (n >= 10000 ? `${n / 10000} 万美元` : `${n.toLocaleString('en-US')} 美元`) : `$${n.toLocaleString('en-US')}`);
const today = new Date().toISOString().slice(0, 10);

// When the daily watch last found each entry's official pages unchanged: snapshots/checked.json on the snapshots
// branch, written by watch.mjs. Read from a local snapshots/ checkout if there is one, else fetched. The site still
// builds without it and falls back to last_verified. The watch workflow triggers a rebuild after each run
// (DEPLOY_HOOK_URL secret), so the dates on the site follow it.
const CHECKED_URL = 'https://raw.githubusercontent.com/CatKingAC/indieperks/snapshots/checked.json';
const CHECKED = await (async () => {
  const local = join(ROOT, 'snapshots', 'checked.json');
  try {
    const raw = existsSync(local) ? JSON.parse(readFileSync(local, 'utf8')) : await fetch(CHECKED_URL, { signal: AbortSignal.timeout(10000) }).then((r) => (r.ok ? r.json() : {}));
    // The snapshots branch is unprotected, so keep only well-formed dates that aren't in the future
    const day = (d) => (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today ? d : undefined);
    return Object.fromEntries(Object.entries(raw ?? {}).map(([id, e]) => [id, { checked: day(e?.checked), since: day(e?.since), pending: day(e?.pending) }]));
  } catch {
    return {};
  }
})();
// An entry the bot re-reads every day (at least one watched source, not retired)
const autoChecked = (o) => o.status !== 'ended' && o.sources.some((s) => s.watch !== false);
// A page change the bot saw that nobody has reviewed yet (a data PR or the review issue is open). Merging the
// review sets last_verified, which clears it.
const pendingReview = (o) => autoChecked(o) && CHECKED[o.id]?.pending > o.last_verified;
// The later of the maintainer's last review and the bot's last clean check (not while a change awaits review)
const lastChecked = (o) => [o.last_verified, autoChecked(o) && !pendingReview(o) ? CHECKED[o.id]?.checked : null].filter(Boolean).sort().at(-1);

// Hand-written title and description for a page (scripts/seo.mjs), or null to use the template. Falls back when an
// entry the copy relies on was verified again since, or when the alternatives it names are no longer the ones listed.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SEO_USED = new Set();
const SEO_STALE = new Set();
function seoOverride(path, lang, { checked, n, altIds } = {}) {
  const s = SEO[path];
  if (!s) return null;
  SEO_USED.add(path);
  const changed = Object.entries(s.basis ?? {}).filter(([id, date]) => offers.find((o) => o.id === id)?.last_verified !== date).map(([id]) => id);
  if (s.alts && (!altIds || [...s.alts].sort().join() !== [...altIds].sort().join())) changed.push('list of alternatives');
  if (changed.length) {
    SEO_STALE.add(`${path}: ${changed.join(', ')} changed since the copy was written; using the template until scripts/seo.mjs is updated`);
    return null;
  }
  const c = { checked, n, year: checked.slice(0, 4), month: `${MONTHS[Number(checked.slice(5, 7)) - 1]} ${checked.slice(0, 4)}` };
  return { title: s[lang].title(c), description: s[lang].desc(c) };
}
// No change recorded since the latest entry in changes, or else since the bot started tracking the entry.
// Counted up to the last check, never past it: after that we don't know.
const unchangedSince = (o) => {
  if (o.status === 'ended' || pendingReview(o)) return null;
  const change = o.changes.map((c) => c.date).filter((d) => d <= today).sort().at(-1);
  const since = autoChecked(o) ? CHECKED[o.id]?.since : undefined;
  const from = change ?? since;
  if (!from || from > lastChecked(o)) return null;
  return { date: from, tracked: !change, days: Math.round((Date.parse(lastChecked(o)) - Date.parse(from)) / 864e5) };
};

// Localized view of an offer: Chinese falls back to English field by field.
function view(o, lang) {
  if (lang !== 'zh' || !o.zh) return { ...o, changes: o.changes.map((c) => ({ date: c.date, note: c.note })) };
  return {
    ...o,
    name: o.zh.name ?? o.name,
    summary: o.zh.summary ?? o.summary,
    details: o.zh.details ?? o.details,
    gotchas: o.zh.gotchas ?? o.gotchas,
    changes: o.changes.map((c) => ({ date: c.date, note: c.note_zh ?? c.note })),
  };
}

// ---------- blog ----------
// content/blog/YYYY-MM-DD-slug.md is English; an optional YYYY-MM-DD-slug.zh.md is the Chinese version.
// A post without a Chinese file is listed on /zh/blog/ but links to the English page (no duplicate /zh/ copy).
function parsePost(file) {
  const raw = readFileSync(join(BLOG_DIR, file), 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing front matter`);
  const meta = YAML.parse(m[1]);
  for (const k of ['title', 'date', 'summary']) if (!meta[k]) throw new Error(`${file}: missing ${k}`);
  const asDate = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : d ? String(d) : undefined);
  const date = asDate(meta.date);
  return { ...meta, date, updated: asDate(meta.updated) ?? date, tags: meta.tags ?? [], markdown: m[2], html: marked.parse(m[2]) };
}
function loadPosts() {
  if (!existsSync(BLOG_DIR)) return { en: [], zh: [] };
  const files = readdirSync(BLOG_DIR).filter((f) => f.endsWith('.md'));
  const out = { en: [], zh: [] };
  for (const file of files.filter((f) => !f.endsWith('.zh.md'))) {
    const slug = file.replace(/\.md$/, '').replace(/^\d{4}-\d{2}-\d{2}-/, '');
    const en = { ...parsePost(file), slug, file };
    if (en.draft && !process.env.DRAFTS) continue;
    const zhFile = file.replace(/\.md$/, '.zh.md');
    const hasZh = files.includes(zhFile);
    out.en.push({ ...en, hasZh });
    out.zh.push(hasZh ? { ...parsePost(zhFile), slug, file: zhFile, hasZh } : { ...en, hasZh });
  }
  for (const l of LANGS) out[l].sort((a, b) => b.date.localeCompare(a.date));
  return out;
}
const posts = loadPosts();

// ---------- application guides ----------
// content/apply/<offer-id>.md (English) and <offer-id>.zh.md: how to apply for one big program, and the pitfalls people
// reported in public (each with a link). Both languages are required, and the offer must exist.
const APPLY_DIR = join(ROOT, 'content', 'apply');
function loadApplyGuides() {
  if (!existsSync(APPLY_DIR)) return [];
  const files = readdirSync(APPLY_DIR).filter((f) => f.endsWith('.md') && !f.endsWith('.zh.md')).sort();
  return files.map((file) => {
    const slug = file.replace(/\.md$/, '');
    const zhFile = `${slug}.zh.md`;
    if (!existsSync(join(APPLY_DIR, zhFile))) throw new Error(`content/apply/${file}: missing ${zhFile}`);
    const read = (f) => {
      const raw = readFileSync(join(APPLY_DIR, f), 'utf8').replace(/\r\n/g, '\n');
      const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
      if (!m) throw new Error(`content/apply/${f}: missing front matter`);
      const meta = YAML.parse(m[1]);
      for (const k of ['title', 'summary', 'offer', 'updated']) if (!meta[k]) throw new Error(`content/apply/${f}: missing ${k}`);
      const asDate = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : d ? String(d) : undefined);
      const updated = asDate(meta.updated);
      // Search results cut titles at about 65 characters and descriptions at about 160
      if (meta.title.length > 65) throw new Error(`content/apply/${f}: title is ${meta.title.length} characters (max 65)`);
      if (meta.summary.length > 160) throw new Error(`content/apply/${f}: summary is ${meta.summary.length} characters (max 160)`);
      return { ...meta, updated, published: asDate(meta.published) ?? updated, html: marked.parse(m[2]) };
    };
    const g = { slug, en: read(file), zh: read(zhFile) };
    if (g.en.offer !== slug || g.zh.offer !== slug) throw new Error(`content/apply/${file}: offer must be ${slug} (the file name)`);
    if (!offers.some((o) => o.id === slug)) throw new Error(`content/apply/${file}: no offer with id ${slug}`);
    return g;
  });
}
const applyGuides = loadApplyGuides();
const applyGuideFor = (id) => applyGuides.find((g) => g.slug === id);
const postUrl = (n, lang) => `${lang === 'zh' && n.hasZh ? '/zh' : ''}/blog/${n.slug}/`;
// Posts that exist in this language (posts.zh also lists English-only posts, for the /zh/blog/ index)
const postsIn = (lang) => posts[lang].filter((n) => lang === 'en' || n.hasZh);
const postList = (list, lang) => `<ul class="related">${list.map((n) => `<li><a href="${postUrl(n, lang)}">${esc(n.title)}</a> <span class="muted">${esc(n.summary)}</span></li>`).join('')}</ul>`;
// Other posts in the same language: most shared tags first, then newest
const relatedPosts = (n, lang) => {
  const shared = (x) => x.tags.filter((g) => n.tags.includes(g)).length;
  return postsIn(lang).filter((x) => x.slug !== n.slug).sort((a, b) => shared(b) - shared(a) || b.date.localeCompare(a.date)).slice(0, 3);
};
// Posts whose text links to an offer's page
const postsAbout = (id, lang) => postsIn(lang).filter((n) => new RegExp(`href="(?:/zh)?/o/${id}/[#"]`).test(n.html));
// Give each h2 an id made from its text, so sections can be linked. Editing a heading changes its id.
function headingIds(html) {
  const seen = {};
  return html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner) => {
    const base = inner.replace(/<[^>]+>|&#?\w+;/g, ' ').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'section';
    seen[base] = (seen[base] ?? 0) + 1;
    return `<h2 id="${base}${seen[base] > 1 ? `-${seen[base]}` : ''}">${inner}</h2>`;
  });
}

// ---------- dates for sitemap lastmod ----------
const maxDate = (ds) => ds.filter(Boolean).sort().at(-1);
const offerUpdated = (o) => maxDate([o.last_verified, ...o.changes.map((c) => c.date), ...o.reports.map((r) => r.collected)]);
const allOffersUpdated = maxDate(offers.map(offerUpdated));

// ---------- components ----------
function freshness(o, t) {
  const date = lastChecked(o);
  const d = daysSince(date);
  return `<span class="fresh ${d > STALE_DAYS ? 'stale' : 'fresh'}"${autoChecked(o) ? ` data-checked="${o.id}"` : ''}><i></i>${t.fresh(`<time datetime="${date}">${date}</time>`)}</span>`;
}
const watchedText = (o, lang) => {
  const total = o.sources.length;
  const watched = o.sources.filter((s) => s.watch !== false).length;
  const pages = lang === 'zh'
    ? (watched === total ? '官方页面' : `${total} 个官方页面中的 ${watched} 个`)
    : (watched === total ? (total === 1 ? 'the official page' : 'the official pages') : `${watched} of the ${total} official pages`);
  return lang === 'zh' ? `机器人每天重读${pages}，没变化就记下当天日期；维护者上次人工核对是 ${o.last_verified}` : `a bot re-reads ${pages} every day and records the date when nothing changed; a maintainer last reviewed it on ${o.last_verified}`;
};
// "Unchanged for N days", from the last recorded change (or start of tracking) to the last check
function unchangedFor(o, lang) {
  const u = unchangedSince(o);
  if (!u) return '';
  const n = u.days;
  if (lang === 'zh') return `${n} 天${u.tracked ? `（从 ${u.date} 开始跟踪，到 ${lastChecked(o)} 核实时没有记录到变化）` : `（上次记录到变化在 ${u.date}，到 ${lastChecked(o)} 核实时没有新变化）`}`;
  return `${n} ${n === 1 ? 'day' : 'days'}${u.tracked ? ` (no change recorded from the start of tracking on ${u.date} to the last check on ${lastChecked(o)})` : ` (last recorded change on ${u.date}; none since, as of the last check on ${lastChecked(o)})`}`;
}

// What happens when a SaaS deal ends, worded for a subscription rather than for credits or a usage limit
const SAAS_END = {
  'bill-after': { en: 'renews at full price', zh: '按原价续费', sentence: { en: 'The plan carries on at the regular price unless you change or cancel it.', zh: '之后按原价继续计费，除非你换计划或取消。' } },
  'paid-upgrade': { en: 'pay to keep it', zh: '之后要付费', sentence: { en: 'To keep the plan you move to a paid plan (or down to a free one).', zh: '想继续用要转付费计划（或者降回免费计划）。' } },
  unknown: { en: 'not stated', zh: '页面没写', sentence: { en: 'The official page does not say. Set a reminder before the deal ends.', zh: '官方页面没有说明，优惠结束前记得设个提醒。' } },
};
const overLabel = (o, lang) => (o.kind === 'saas' ? SAAS_END[o.over_limit]?.[lang] : undefined) ?? OVER_LIMIT[o.over_limit][lang];

function tagList(o, lang) {
  const g = T[lang].tags;
  const t = [];
  if (o.status !== 'active') t.push(['warn', g[o.status]]);
  t.push(['', `${g.hq}${lang === 'zh' ? '：' : ': '}${COUNTRIES[o.hq][lang]}`]);
  if (o.region_limit) t.push(['warn', REGION_LIMITS[o.region_limit.kind][lang]]);
  if (o.self_apply === true) t.push(['good', g.self]);
  if (o.self_apply === false) t.push(['', g.vc]);
  if (o.needs_card === false) t.push(['good', g.nocard]);
  if (o.needs_card === true) t.push(['', g.card]);
  if (o.commercial_ok === false) t.push(['warn', g.noncommercial]);
  if (o.foreign_founders) t.push(['good', g.foreign]);
  if (o.over_limit && o.over_limit !== 'unknown') t.push([o.over_limit === 'stop-no-charge' ? 'good' : 'warn', `${o.kind === 'saas' ? g.dealEnd : g.over}${lang === 'zh' ? '：' : ': '}${overLabel(o, lang)}`]);
  return t.map(([c, l]) => `<span class="tag ${c}">#${esc(l)}</span>`).join('');
}

const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;
// The site as an Organization: logo and profiles for Google's knowledge panel. Referenced by @id elsewhere.
const ORG_ID = `${SITE}/#org`;
const SITE_ID = `${SITE}/#website`; // one WebSite node (the root home), referenced from both languages
const ORGANIZATION = {
  '@context': 'https://schema.org', '@type': 'Organization', '@id': ORG_ID, name: 'IndiePerks', url: `${SITE}/`,
  logo: { '@type': 'ImageObject', url: `${SITE}/icon-512.png`, width: 512, height: 512 },
  email: CONTACT, sameAs: [REPO, `https://x.com/${X_HANDLE}`],
};
// A list page (changes, blog index, subscribe): CollectionPage/WebPage plus its breadcrumb trail
const listPageLd = (lang, type, name, description, path, dateModified) => ld({
  '@context': 'https://schema.org', '@type': type, name, description, inLanguage: HTML_LANG[lang], url: `${SITE}${PREFIX[lang]}${path}`,
  ...(dateModified ? { dateModified } : {}), isPartOf: { '@type': 'WebSite', '@id': SITE_ID, name: 'IndiePerks', url: `${SITE}/` },
}) + breadcrumbs([[T[lang].home, `${PREFIX[lang]}/`], [name, `${PREFIX[lang]}${path}`]]);
const breadcrumbs = (items) => ld({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${url}` })),
});

// path is language-neutral, e.g. "/o/x/". alt=false: page exists in this language only (no hreflang).
// noindex: keep out of search (404). ogType: "website" or "article".
const LOGO_MARK = markSvg({ size: 26 }).replace('<svg ', '<svg class="mark" aria-hidden="true" ');

// OG images rendered after the pages are written; path is the URL path under the site root
const ogJobs = [];
function ogImage(path, spec) {
  ogJobs.push({ path, spec });
  return path;
}

function layout({ lang, title, description, path, body, active = '', head = '', alt = true, noindex = false, ogType = 'website', fullTitle, og }) {
  const t = T[lang];
  const p = PREFIX[lang];
  // Brand suffix only while the whole title stays short; Google shows the site name separately anyway.
  const full = fullTitle ?? (!title ? t.siteTitle : `${title} · IndiePerks`.length <= 65 ? `${title} · IndiePerks` : title);
  // Search results cut titles at about 65 characters and descriptions at about 160 (checked for English pages,
  // where characters map to width; the build fails on any overlong one so it gets fixed at the source)
  if (!noindex && lang === 'en' && full.length > 65) META_ISSUES.push(`${path}: title is ${full.length} characters (max 65)`);
  if (!noindex && lang === 'en' && description && description.length > 160) META_ISSUES.push(`${path}: description is ${description.length} characters (max 160)`);
  const other = lang === 'en' ? 'zh' : 'en';
  const nav = [['/', 'perks'], ['/showcase/', 'showcase'], ['/changes/', 'changes'], ['/blog/', 'blog'], ['/subscribe/', 'subscribe'], ['/about/', 'about']];
  const url = `${SITE}${p}${path}`;
  const hreflang = alt
    ? `<link rel="alternate" hreflang="en" href="${SITE}${path}">
<link rel="alternate" hreflang="zh-Hans" href="${SITE}/zh${path}">
<link rel="alternate" hreflang="x-default" href="${SITE}${path}">`
    : '';
  const ogImage = og ? `${SITE}${og}` : `${SITE}/og${lang === 'zh' ? '-zh' : ''}.png`;
  return `<!doctype html>
<html lang="${HTML_LANG[lang]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<meta name="robots" content="max-image-preview:large">
<link rel="canonical" href="${url}">`}
${hreflang}
<meta name="theme-color" content="#0a0b0d">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="alternate" type="application/rss+xml" title="${esc(t.rssAll)}" href="${SITE}${p}/feed.xml">
<link rel="alternate" type="application/rss+xml" title="${esc(t.rssBlog)}" href="${SITE}${p}/blog.xml">
<link rel="alternate" type="application/rss+xml" title="${esc(t.rssChanges)}" href="${SITE}${p}/changes.xml">
<link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt">
<meta property="og:site_name" content="IndiePerks">
<meta property="og:title" content="${esc(title || t.siteTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="${ogType}">
<meta property="og:locale" content="${lang === 'en' ? 'en_US' : 'zh_CN'}">
${alt ? `<meta property="og:locale:alternate" content="${lang === 'en' ? 'zh_CN' : 'en_US'}">` : ''}
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(og ? (title || t.siteTitle) : t.siteTitle)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title || t.siteTitle)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${ogImage}">
<meta name="twitter:site" content="@${X_HANDLE}">
<meta name="twitter:creator" content="@${X_HANDLE}">
<link rel="stylesheet" href="${asset('style.css')}">
${head}
</head>
<body data-lang="${lang}">
<a class="skip" href="#main">${lang === 'zh' ? '跳到正文' : 'Skip to content'}</a>
<div class="bg" aria-hidden="true"></div>
<header class="top"><div class="wrap">
  <a class="logo" href="${p}/" aria-label="IndiePerks home">${LOGO_MARK}<span>indie<span class="prompt">perks</span><span class="cursor" aria-hidden="true">_</span></span></a>
  <nav aria-label="${lang === 'zh' ? '主导航' : 'Main'}">${nav.map(([href, key]) => `<a href="${p}${href}"${active === key ? ' aria-current="page"' : ''}>${key}</a>`).join('')}<a href="${REPO}" class="gh">github ↗</a><a class="lang" href="${PREFIX[other]}${alt ? path : '/'}" hreflang="${other === 'zh' ? 'zh-Hans' : 'en'}" lang="${HTML_LANG[other]}">${t.switchLabel}</a></nav>
</div></header>
<main class="wrap" id="main">
${body}
</main>
<footer class="wrap foot">
  <nav class="cats mono" aria-label="${esc(t.categories)}">${[...Object.keys(GUIDES), ...Object.keys(LISTS), 'discontinued', 'alternatives', 'apply', 'showcase'].map((g) => `<a href="${p}/${g}/">#${g}</a>`).join('')}${PAGE_CATS.map((k) => `<a href="${p}/c/${k}/">#${esc(CATEGORIES[k][lang])}</a>`).join('')}</nav>
  <p>${esc(t.footer)}</p>
  <p class="mono">MIT (code) · CC BY 4.0 (data) · <a href="${REPO}">github</a> · <a href="${p}/about/">about</a> · <a href="${p}/submit/">submit</a> · <a href="${p}/showcase/">showcase</a> · <a href="${p}/subscribe/">subscribe</a> · <a href="${p}/feed.xml">rss</a> · <a href="${GOOGLE_FAVORITE}" rel="noopener">${t.favFoot}</a> · <a href="/data.json">data.json</a> · <a href="/llms.txt">llms.txt</a> · <a href="https://x.com/${X_HANDLE}">@${X_HANDLE}</a> · <a href="mailto:${CONTACT}">${CONTACT}</a></p>
</footer>
<script src="${asset('site.js')}" defer></script>
</body>
</html>`;
}

function card(o, i, lang, hl = 'h3') {
  const t = T[lang];
  const v = view(o, lang);
  const p = PREFIX[lang];
  const search = [o.name, v.name, o.provider, o.summary, v.summary, CATEGORIES[o.category].en, CATEGORIES[o.category].zh, COUNTRIES[o.hq].en, COUNTRIES[o.hq].zh, o.id].join(' ').toLowerCase();
  return `<article class="card reveal" style="view-transition-name:c-${o.id};--i:${i % 12}" data-kind="${o.kind}" data-cat="${o.category}" data-self="${o.self_apply}" data-card="${o.needs_card}" data-status="${o.status}" data-over="${o.over_limit ?? ''}" data-hq="${COUNTRIES[o.hq].group}" data-region="${o.region_limit?.kind ?? ''}" data-q="${esc(search)}">
  <div class="card-head">
    <a class="cat mono" href="${p}${catPath(o.category)}">${esc(o.category)}</a>
    ${o.deal ? `<span class="amount mono">${esc(lang === 'zh' ? o.zh.deal : o.deal)}</span>` : o.max_usd ? `<span class="amount mono">${usd(o.max_usd)}</span>` : o.kind === 'free-tier' ? `<span class="amount free mono">${t.free}</span>` : ''}
  </div>
  <${hl}><a href="${p}/o/${o.id}/" style="view-transition-name:t-${o.id}">${esc(v.name)}</a></${hl}>
  <p class="summary">${esc(v.summary)}</p>
  <div class="tags">${tagList(o, lang)}</div>
  <div class="meta mono">${freshness(o, t)}<a href="${esc(o.url)}" rel="noopener" aria-label="${esc(`${v.name}: ${t.official}`)}">${t.official}</a></div>
</article>`;
}

function allChanges(lang) {
  return offers.flatMap((o) => view(o, lang).changes.map((c) => ({ ...c, offer: view(o, lang) }))).sort((a, b) => b.date.localeCompare(a.date));
}

const statusOrder = (o) => ({ active: 0, paused: 1, ending: 2, ended: 3 })[o.status];
const sortOffers = (list) => [...list].sort((a, b) => statusOrder(a) - statusOrder(b) || (b.max_usd ?? 0) - (a.max_usd ?? 0) || a.name.localeCompare(b.name));

// ---------- pages ----------
function indexPage(lang) {
  const t = T[lang];
  const p = PREFIX[lang];
  // SaaS tool deals live on /saas/ only, so the home page stays about credits, free tiers and programs.
  const offers = homeOffers;
  const sorted = sortOffers(offers);
  let n = 0;
  // Sections in page order; the ItemList markup lists the same entries in the same order, minus retired ones
  // (hidden until "show retired" is on)
  const KIND_SECTIONS = ['credits', 'free-tier', 'support'];
  const homeList = KIND_SECTIONS.flatMap((kind) => sorted.filter((o) => o.kind === kind)).filter((o) => o.status !== 'ended');
  const section = (kind) => `<section class="kind" data-kind-section="${kind}">
  <h2 class="sec"><span class="mono" aria-hidden="true">// </span>${KINDS[kind][lang]}<span class="count mono" data-count-for="${kind}"></span></h2>
  <div class="grid">${sorted.filter((o) => o.kind === kind).map((o) => card(o, n++, lang)).join('\n')}</div>
  <button type="button" class="show-all mono" hidden></button>
</section>`;
  const selfApply = offers.filter((o) => o.self_apply && o.status === 'active').length;
  const recent90 = allChanges(lang).filter((c) => daysSince(c.date) <= 90).length;
  const recent = allChanges(lang).slice(0, 3);
  const latest = postsIn(lang).slice(0, 3);
  const chip = (id) => `<button type="button" class="chip" data-filter="${id}" aria-pressed="false">#${t.chips[id]}</button>`;
  const zh = lang === 'zh';
  // Six shortcuts in the hero; every other list page stays linked from the footer.
  const quick = [
    ['startup-credits', zh ? '创业额度' : 'startup credits'],
    ['free-tiers', zh ? '长期免费档' : 'free tiers'],
    ['no-credit-card', LISTS['no-credit-card'][lang].chip],
    ['going-global', LISTS['going-global'][lang].chip],
    ['china-providers', LISTS['china-providers'][lang].chip],
    ['apply', zh ? '申请攻略' : 'application guides'],
    ['saas', zh ? 'SaaS 工具优惠' : 'SaaS tool deals'],
  ];
  const s = SHOWCASE[lang];
  const shown = showcaseOrder(showcase.items).slice(0, 3);
  const band = showcase.items.length ? `<section class="showband" aria-labelledby="showband-h">
  <div class="showband-head">
    <div><h2 class="sec" id="showband-h"><span class="mono" aria-hidden="true">// </span>${s.short}<span class="count mono">${showcase.items.length}</span></h2>
    <p class="muted">${zh ? '独立开发者做给独立开发者的工具，每个都有免费档或独立开发者折扣。' : 'Tools made by indie developers, for indie developers. Each one has a free plan or an indie discount.'}</p></div>
    <p class="showband-cta mono"><a class="btn" href="${p}/showcase/">${zh ? '查看全部 →' : 'see all →'}</a><a class="chip add" href="${p}/submit/">+ ${zh ? '提交你的工具' : 'add your tool'}</a></p>
  </div>
  <ul class="showband-items">${shown.map((x) => `<li><a href="${esc(x.url)}" rel="${x.editor_pick ? 'noopener' : 'noopener ugc'}">${esc(x.name)}</a>${x.editor_pick ? ` <span class="tag good" title="${s.pickTitle}">${s.pick}</span>` : ''}${x.maker && MAINTAINERS.includes(x.maker) ? ` <span class="tag warn" title="${s.ownTitle}">${s.own}</span>` : ''}<span class="muted">${esc(zh ? x.summary_zh ?? x.summary : x.summary)}</span></li>`).join('')}</ul>
</section>` : '';
  const body = `
<section class="hero">
  <p class="term mono" aria-hidden="true"><span class="prompt">$</span> <span class="typed">${t.heroCmd}</span></p>
  <h1>${t.heroH1}</h1>
  <p class="lede">${t.heroLede(COUNTS)}</p>
  <nav class="quick mono" aria-label="${zh ? '常用清单' : 'Popular lists'}">${quick.map(([k, h]) => `<a href="${p}/${k}/">${esc(h)} <span aria-hidden="true">→</span></a>`).join('')}<a class="add" href="${p}/submit/">+ ${zh ? '提交优惠' : 'submit a perk'}</a></nav>
  <dl class="stats mono">
    <div><dt>${t.stats[0]}</dt><dd data-countup="${offers.length}">${offers.length}</dd></div>
    <div><dt>${t.stats[1]}</dt><dd data-countup="${selfApply}">${selfApply}</dd></div>
    <div><dt>${t.stats[2]}</dt><dd data-countup="${recent90}">${recent90}</dd></div>
    <div><dt>${t.stats[3]}</dt><dd>${esc(maxDate(offers.map(lastChecked)))}</dd></div>
  </dl>
</section>
${band}
<section class="filters" id="filters" aria-label="filters" data-result-all="${esc(t.resultAll('{n}'))}" data-result-some="${esc(t.resultSome('{n}', '{t}'))}" data-items="${esc(t.items)}" data-show-all="${esc(zh ? '显示全部 {n} 条 ↓' : 'show all {n} ↓')}">
  <div class="search"><span class="mono" aria-hidden="true">&gt;</span><input type="search" id="q" placeholder="${esc(t.search)}" aria-label="search" autocomplete="off"></div>
  <div class="chips scroll" role="group" aria-label="category">
    <button type="button" class="chip cat-chip" data-cat="" aria-pressed="true">#${t.all}</button>
    ${Object.entries(CATEGORIES).filter(([k]) => offers.some((o) => o.category === k)).map(([k, v]) => `<button type="button" class="chip cat-chip" data-cat="${k}" aria-pressed="false">#${v[lang]}</button>`).join('')}
  </div>
  <details class="more-filters">
    <summary class="mono">${zh ? '更多筛选' : 'more filters'}<span class="n"></span></summary>
    <div class="chips" role="group" aria-label="headquarters">
      <button type="button" class="chip hq-chip" data-hq="" aria-pressed="true">#${t.hqAny}</button>
      ${Object.entries(HQ_GROUPS).filter(([k]) => offers.some((o) => COUNTRIES[o.hq].group === k)).map(([k, v]) => `<button type="button" class="chip hq-chip" data-hq="${k}" aria-pressed="false">#${esc(t.hqChip(v[lang]))}</button>`).join('')}
    </div>
    <div class="chips" role="group" aria-label="conditions">${chip('self')}${chip('nocard')}${chip('safe')}${chip('open')}${chip('showended')}</div>
  </details>
  <p class="result mono" aria-live="polite"></p>
</section>
${KIND_SECTIONS.map(section).join('\n')}
${saasBand(lang)}
${recent.length ? `<section class="log reveal"><h2 class="sec"><span class="mono" aria-hidden="true">// </span>${t.recent}</h2><ul>${recent.map((c) => `<li><time class="mono" datetime="${c.date}">${c.date}</time><a href="${p}/o/${c.offer.id}/">${esc(c.offer.name)}</a><span>${esc(c.note)}</span></li>`).join('')}</ul><a class="more mono" href="${p}/changes/">${t.allChanges}</a></section>` : ''}
${latest.length ? `<section class="log reveal"><h2 class="sec"><span class="mono" aria-hidden="true">// </span>${t.latestPosts}</h2><ul>${latest.map((n) => `<li><time class="mono" datetime="${n.date}">${n.date}</time><a href="${postUrl(n, lang)}">${esc(n.title)}</a><span>${esc(n.summary)}</span></li>`).join('')}</ul><a class="more mono" href="${p}/blog/">${t.morePosts}</a></section>` : ''}
${subscribeBox(lang, 'home-email')}
${ld({ '@context': 'https://schema.org', '@type': 'WebSite', '@id': SITE_ID, name: 'IndiePerks', alternateName: ['Indie Perks', 'indieperks.dev'], url: `${SITE}/`, inLanguage: ['en', 'zh-CN'], publisher: { '@id': ORG_ID } })}
${ld(ORGANIZATION)}
${ld({ '@context': 'https://schema.org', '@type': 'ItemList', name: zh ? '独立开发者创业额度、免费额度和创业项目' : 'Startup credits, free tiers and programs for indie developers', url: `${SITE}${p}/`, numberOfItems: homeList.length, itemListElement: homeList.map((o, k) => ({ '@type': 'ListItem', position: k + 1, url: `${SITE}${p}/o/${o.id}/`, name: view(o, lang).name })) })}`;
  return layout({ lang, title: '', description: t.homeDesc(COUNTS), path: '/', body, active: 'perks' });
}

const homeOffers = offers.filter((o) => o.kind !== 'saas');
// One way to count entries everywhere (home page, llms.txt): everything in data.json, split into the credits, free
// tiers and programs shown on the home page and the SaaS deals that live on /saas/.
const COUNTS = { total: offers.length, core: homeOffers.length, saas: offers.length - homeOffers.length };

// One line on the home page pointing to the SaaS deals, which are kept off the home list
function saasBand(lang) {
  const list = sortOffers(offers.filter((o) => o.kind === 'saas' && o.status !== 'ended'));
  if (!list.length) return '';
  const zh = lang === 'zh';
  const p = PREFIX[lang];
  const names = list.slice(0, 6).map((o) => o.provider).join(zh ? '、' : ', ');
  return `<section class="kind saas-band reveal"><h2 class="sec"><span class="mono" aria-hidden="true">// </span>${KINDS.saas[lang]}<span class="count mono">${list.length}</span></h2>
  <p class="muted">${zh ? `${esc(names)} 等工具的创业折扣和免费月份，单独成一个系列，只收有官方创业项目页面的。` : `Startup discounts and free months on ${esc(names)} and more, kept as a separate series. Only programs with an official startup page are listed.`} <a class="mono" href="${p}/saas/">${zh ? '查看全部 →' : 'see all →'}</a></p>
</section>`;
}

// Landing pages for the two big search intents: startup credits, and free tiers
// Title and description helpers: drop a parenthetical program name, pick the first title that fits, clip on a word
const shortName = (name) => name.replace(/\s*[(（][^)）]*[)）]\s*/g, ' ').trim();
const fitTitle = (options) => options.find((x) => x.length <= 65) ?? options[options.length - 1];
const clip = (text, max) => (text.length <= max ? text : `${text.slice(0, max).replace(/[\s,;:]+\S*$/, '')}…`);
const META_ISSUES = [];

const GUIDES = {
  'startup-credits': {
    kind: 'credits',
    en: {
      title: 'Startup credits without a VC: what you can apply for and how',
      h1: 'Startup credits you can apply for without a VC',
      desc: (n) => `${n} cloud, database and AI startup credit programs you can apply for without a VC: how to apply, who qualifies, and what happens when the credits run out.`,
      lede: (n, u) => `Cloud providers hand out startup credits to win you early. ${n} of the programs below say on their official page that bootstrapped and indie founders can apply directly${u ? `. For the other ${u}, the official page doesn't say either way` : ''}. Programs that only take VC or accelerator referrals aren't listed. Every entry links to the official page and shows the date we last checked it.`,
      self: 'Apply on your own', vc: "Official page doesn't say who can apply",
      howH: 'How to apply for startup credits',
      how: [
        'Start with the self-apply programs below. They usually ask for a company website and an email on your company domain, and some ask for a registered company.',
        'Apply to the larger programs once you have a live product. Reviewers look for a real website and a clear description of what you build.',
        'Read what happens when the credits expire. Some programs move you to normal billing, so set a budget alert before you deploy anything big.',
        'Credits change often. Every entry here shows the date it was last checked against the official page.',
      ],
      other: 'Looking for things that stay free? See the',
      otherLink: 'long-term free tiers',
    },
    zh: {
      title: '独立开发者创业优惠：不靠风投也能申请的云额度和申请方法',
      h1: '不靠风投也能申请的创业额度',
      desc: (n) => `共 ${n} 个不需要风投背书、可以自己申请的云服务、数据库和 AI 创业扶持项目，附申请方法、申请条件和额度用完后的规则。`,
      lede: (n, u) => `各家云厂商都用创业额度来吸引早期团队。下面有 ${n} 个项目的官方页面写明自筹资金的独立开发者可以直接申请${u ? `，另外 ${u} 个官方页面没写清楚` : ''}。只接受风投或孵化器推荐的项目不收录。每一条都链接到官方页面，并写明最近一次核实的日期。`,
      self: '可以自己申请', vc: '官方页面没写能否自己申请',
      howH: '创业额度怎么申请',
      how: [
        '先申请下面“可以自己申请”的项目。通常需要公司官网和公司域名邮箱，有些还要求注册公司。',
        '产品上线后再申请额度更大的项目，审核会看有没有真实的网站和清楚的产品介绍。',
        '看清楚额度到期后会怎样。有些项目到期后直接转成正常计费，部署大东西之前先设好预算提醒。',
        '各家政策变化很快，每一条都标了最近一次对照官方页面核实的日期。',
      ],
      other: '想找长期免费、不会过期的？看看',
      otherLink: '云服务免费额度大全',
    },
  },
  'free-tiers': {
    kind: 'free-tier',
    en: {
      title: 'Free tiers for developers: hosting, databases and AI APIs',
      h1: 'The best long-term free tiers for side projects',
      desc: (n) => `${n} free tiers for hosting, databases, AI APIs, email and dev tools that don't expire: which need no card, which stop instead of charging, which allow paid use.`,
      lede: (n) => `${n} free tiers that don't expire, grouped by what you need. The column that matters most is what happens when you hit the limit: some services stop, some pause your project, and some start charging your card.`,
      self: '', vc: '',
      howH: 'How to pick a free tier',
      how: [
        'Prefer tiers that stop at the limit instead of charging. A traffic spike then costs you downtime, not money.',
        'Check whether a credit card is required. Tiers without one can never bill you by surprise.',
        'Check the commercial-use rules. Some hobby plans forbid paid products.',
        'Watch for projects that pause or get reclaimed when idle, which matters for demos and low-traffic apps.',
      ],
      other: 'Need more than a free tier? See the',
      otherLink: 'startup credits you can apply for without a VC',
    },
    zh: {
      title: '云服务免费额度大全：免费服务器、数据库和 AI API',
      h1: '适合独立开发者的长期免费档',
      desc: (n) => `共 ${n} 个不会过期的免费档，覆盖服务器托管、数据库、AI API、邮件和开发工具：哪些不用绑卡、哪些超额只停不扣钱、哪些不能商用。`,
      lede: (n) => `共 ${n} 个不会过期的免费档，按用途分类。最重要的一点是超额后会怎样：有的直接停，有的暂停项目，有的开始从你的卡里扣钱。`,
      self: '', vc: '',
      howH: '怎么选免费档',
      how: [
        '优先选“到上限就停”而不是“到上限就扣费”的，流量突然暴涨时损失的是服务，不是钱。',
        '看是否要绑信用卡。不绑卡的免费档永远不会突然扣费。',
        '看能不能商用。有些 Hobby 计划不允许拿来做收费产品。',
        '注意闲置会被暂停或回收的项目，对演示和低流量应用影响很大。',
      ],
      other: '免费档不够用？看看',
      otherLink: '不靠风投也能申请的创业额度',
    },
  },
  // A separate series: startup deals on SaaS tools. The bar is stricter than for credits (see KINDS.saas in lib.mjs).
  saas: {
    kind: 'saas',
    other: 'startup-credits',
    en: {
      title: 'SaaS startup deals: Notion, Intercom, Retool, Miro and more',
      h1: 'Startup deals on SaaS tools',
      desc: (n) => `${n} official startup programs for SaaS tools like Notion, Intercom, Retool, Miro and Mixpanel: the deal, who qualifies, and what you pay once it ends.`,
      lede: (n) => `${n} official startup programs that give free months or a discount on tools you would otherwise pay for. This list is kept apart from cloud credits and free tiers, and the bar is higher: each one has an official startup program page, the deal lasts at least 6 months or has a stated dollar value, and we link to the vendor's own page, never a referral link. A product's ordinary free plan doesn't count.`,
      self: '', vc: '',
      howH: 'Before you apply',
      how: [
        'Most of these are for new customers only. Applying before you pay is usually the only way in, so check the deal before you upgrade.',
        'Every program here takes applications directly. Some give a bigger deal through a partner such as an investor or accelerator; the entry says which deal you get on your own.',
        'Read what happens when the deal ends. Many plans renew at the full price on the card on file, so set a reminder a month before.',
        'Discounts that step down each year (such as Intercom) are counted by their full length; the first year is the cheap one.',
      ],
      other: 'Looking for cloud credits instead? See the',
      otherLink: 'startup credits you can apply for without a VC',
    },
    zh: {
      title: 'SaaS 工具创业优惠：Notion、Intercom、Retool、Miro 等',
      h1: 'SaaS 工具创业优惠',
      desc: (n) => `共 ${n} 个 SaaS 工具的官方创业项目，包括 Notion、Intercom、Retool、Miro、Mixpanel：优惠是什么、谁能申请、到期后付多少。`,
      lede: (n) => `共 ${n} 个官方创业项目，给本来要付费的工具送免费月份或打折。这个系列和云额度、免费档分开，门槛也更高：每一条都有官方的创业项目页面，优惠至少 6 个月或写明了金额，链接只指向厂商自己的页面，不放推荐链接。产品本身的普通免费计划不算。`,
      self: '', vc: '',
      howH: '申请前先看',
      how: [
        '大多数只限新客户。付费之后通常就申请不了了，所以升级之前先看有没有优惠。',
        '这里的项目都可以自己直接申请。有些通过投资机构或加速器等合作方能拿到更大的优惠，条目里会写明自己申请能拿到哪一档。',
        '看清楚优惠结束后会怎样。很多计划会按原价从绑定的卡自动续费，提前一个月设个提醒。',
        '逐年递减的折扣（比如 Intercom）按整个周期计算，便宜的是第一年。',
      ],
      other: '想找云额度？看看',
      otherLink: '不靠风投也能申请的创业额度',
    },
  },
};

function guidePage(slug, lang) {
  const g = GUIDES[slug];
  const c = g[lang];
  const p = PREFIX[lang];
  const t = T[lang];
  const list = sortOffers(offers.filter((o) => o.kind === g.kind));
  const other = g.other ?? Object.keys(GUIDES).find((k) => k !== slug && !GUIDES[k].other);
  let i = 0;
  const grid = (items, hl = 'h3') => `<div class="grid">${items.map((o) => card(o, i++, lang, hl)).join('\n')}</div>`;
  const sec = (h, inner, id) => `<h2 class="sec reveal"${id ? ` id="${id}"` : ''}><span class="mono" aria-hidden="true">// </span>${esc(h)}</h2>${inner}`;
  const groups = g.kind === 'credits'
    ? sec(c.self, grid(list.filter((o) => o.self_apply))) + (list.some((o) => o.self_apply == null) ? sec(c.vc, grid(list.filter((o) => o.self_apply == null))) : '')
    : Object.entries(CATEGORIES).map(([k, v]) => [k, v, list.filter((o) => o.category === k)]).filter(([, , l]) => l.length)
      .map(([k, v, l]) => sec(v[lang], grid(l), k) + (CAT_HUBS[k] ? '' : `<p class="mono small"><a href="${p}/c/${k}/">${esc(CAT_TITLES[lang][k])} →</a></p>`)).join('');
  // Counts match the cards shown below: self-apply entries, and entries whose official page doesn't say
  const nSelf = list.filter((o) => o.self_apply).length;
  const n = g.kind === 'credits' ? nSelf : list.length;
  const body = `<p class="crumbs mono"><a href="${p}/">~/perks</a> / <b>${slug}</b></p>
<h1 class="page-title">${esc(c.h1)}</h1>
<p class="lede">${esc(c.lede(n, g.kind === 'credits' ? list.filter((o) => o.self_apply == null).length : 0))}</p>
${sec(c.howH, `<ol class="bullets steps">${c.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`)}
${groups}
<p class="lede">${esc(c.other)} <a href="${p}/${other}/">${esc(c.otherLink)}</a>.</p>
${ld({ '@context': 'https://schema.org', '@type': 'ItemList', name: c.h1, itemListElement: list.map((o, k) => ({ '@type': 'ListItem', position: k + 1, url: `${SITE}${p}/o/${o.id}/`, name: view(o, lang).name })) })}
${breadcrumbs([[t.home, `${p}/`], [c.h1, `${p}/${slug}/`]])}`;
  return layout({ lang, title: c.title, description: c.desc(n), path: `/${slug}/`, body, active: 'perks' });
}

// ---------- filtered lists ----------
// A few landing pages for filters people search for. Each has a hand-written intro; the list and every number in
// the intro come from the data. Keep this short: a page belongs here only if the filter is a real question and
// has enough entries. The copy may not say more than the listed entries support.
const count = (list, f) => list.filter(f).length;
const LISTS = {
  'no-credit-card': {
    filter: (o) => o.kind === 'free-tier' && o.needs_card === false && o.status !== 'ended',
    en: {
      chip: 'no credit card',
      title: 'Free tiers with no credit card required',
      h1: 'Free tiers you can use without a credit card',
      desc: (l) => `${l.length} free tiers for hosting, databases, AI APIs and dev tools whose official pages say no credit card is needed, each with the date it was last checked.`,
      lede: (l) => `${l.length} free tiers where the official page says you can sign up without a payment method. No card on file is the simplest protection against a surprise bill. It is still worth knowing what happens at the limit: ${count(l, (o) => o.over_limit === 'stop-no-charge')} of these stop without charging, and for ${count(l, (o) => o.over_limit === 'unknown')} the official page does not say. The tag on each entry shows which.`,
      note: 'Only entries whose official page states that no card is needed are listed. A free tier that is missing here may simply not say.',
    },
    zh: {
      chip: '不用绑卡',
      title: '不用绑信用卡的免费档',
      h1: '不用绑信用卡就能用的免费档',
      desc: (l) => `${l.length} 个官方页面写明不用绑信用卡的免费档，覆盖托管、数据库、AI API 和开发工具，每条都标注核实日期。`,
      lede: (l) => `共 ${l.length} 个免费档，官方页面写明注册不需要绑支付方式。不绑卡是防止意外扣费最简单的办法，但最好也弄清楚到上限后会怎样：其中 ${count(l, (o) => o.over_limit === 'stop-no-charge')} 个只停服务不扣钱，有 ${count(l, (o) => o.over_limit === 'unknown')} 个官方页面没写。每条上的标签会标明。`,
      note: '只收录官方页面明确写了不用绑卡的条目。没出现在这里的免费档，可能只是官方没写。',
    },
  },
  'never-charges': {
    filter: (o) => o.kind === 'free-tier' && o.over_limit === 'stop-no-charge' && o.status !== 'ended',
    en: {
      chip: 'never charges',
      title: 'Free tiers that stop instead of charging you',
      h1: 'Free tiers that never charge when you go over',
      desc: (l) => `${l.length} free tiers whose official pages say going over the free allowance is not billed, so a traffic spike costs downtime, not money.`,
      lede: (l) => `${l.length} free tiers whose official pages say usage beyond the free allowance is not billed: the service stops or requests fail instead. A sudden spike in traffic or a runaway script then costs you downtime, not money. Check the regional tag on each entry, because ${count(l, (o) => o.region_limit)} of them have a regional restriction.`,
      note: 'Listed only when the official page says you are not charged beyond the free allowance. Where the page is silent, the entry is marked "not stated" and left out.',
    },
    zh: {
      chip: '超额不扣钱',
      title: '超额只停服务、不扣钱的免费档',
      h1: '超额也不会扣钱的免费档',
      desc: (l) => `${l.length} 个官方页面写明超出免费额度不会计费的免费档：流量突然暴涨时损失的是服务，不是钱。每条都标注核实日期。`,
      lede: (l) => `共 ${l.length} 个免费档，官方页面写明超出免费额度不会计费，而是停止服务或请求失败。流量突然暴涨或脚本跑飞时，损失的是可用性，不是钱。注意每条上的地区标签，其中 ${count(l, (o) => o.region_limit)} 个有地区限制。`,
      note: '只收录官方页面明确写了超额不计费的条目。官方没写的标为“页面没写”，不在这里。',
    },
  },
  'going-global': {
    filter: (o) => ['company', 'payments'].includes(o.category) && o.status !== 'ended',
    en: {
      chip: 'going global',
      title: 'Going global: incorporation, banking and app store fees',
      h1: 'Selling abroad: incorporation, banking and app store fees',
      desc: (l) => `${l.length} entries for indie developers selling outside their home country: forming a US company, business accounts, and reduced App Store and Google Play fees.`,
      lede: (l) => `What you need to sell to customers abroad: a company, an account to get paid into, and lower fees from the app stores. ${count(l, (o) => o.foreign_founders)} of these ${l.length} say on their official page that founders living outside the provider's country can use them; check the regional notes on each entry before you apply.`,
      note: '"Open to founders abroad" is shown only when the official page says so. Banking and payment providers also run their own checks, so being listed here does not mean your application will be approved.',
    },
    zh: {
      chip: '出海',
      title: '出海工具：海外注册公司、收款账户和应用商店降佣',
      h1: '出海工具：注册海外公司、开收款账户、应用商店降佣',
      desc: (l) => `${l.length} 条独立开发者出海用得上的资源：注册美国公司、海外企业账户、App Store 和 Google Play 降佣，附申请条件和核实日期。`,
      lede: (l) => `把产品卖给海外用户，一般需要三样东西：一家公司、一个能收钱的账户、应用商店更低的抽成。这 ${l.length} 条里有 ${count(l, (o) => o.foreign_founders)} 条在官方页面写明了海外创始人可以用；申请前请看每一条的地区说明。`,
      note: '只有官方页面写明了，才会标「海外创始人可用」。银行和收款服务还会做自己的审核，列在这里不代表一定能开通。',
    },
  },
  'china-providers': {
    filter: (o) => o.hq === 'CN' && o.kind !== 'support' && o.status !== 'ended',
    en: {
      chip: 'Chinese providers',
      title: 'Free tiers and startup credits from Chinese providers',
      h1: 'Free tiers and startup credits from Chinese cloud and AI providers',
      desc: (l) => `${l.length} free tiers and startup programs from Alibaba Cloud, Tencent Cloud, Volcengine, Zhipu and SiliconFlow, with regional restrictions and verification dates.`,
      lede: (l) => `${l.length} free tiers and startup programs from companies headquartered in China: Alibaba Cloud, Tencent Cloud, Volcengine, Zhipu and SiliconFlow. Some are offered on a company's China site and some on its international site, and the two are usually separate platforms with different offers, so check which site an entry is about. ${count(l, (o) => o.region_limit)} of the ${l.length} carry a regional tag, such as Chinese real-name verification.`,
      note: 'Grouped by where the company is headquartered. A regional tag is shown only when the official page states a restriction; read each entry for details.',
    },
    zh: {
      chip: '国内厂商',
      title: '国内云和大模型厂商的免费额度和创业扶持',
      h1: '国内云和大模型厂商的免费额度和创业扶持',
      desc: (l) => `${l.length} 个来自阿里云、腾讯云、火山引擎、智谱和硅基流动的免费档和创业扶持项目，标明地区限制和核实日期。`,
      lede: (l) => `共 ${l.length} 个总部在中国的公司提供的免费档和创业扶持项目：阿里云、腾讯云、火山引擎、智谱和硅基流动。有的在国内站，有的在国际站，两边通常是两套平台，优惠也不一样，要看清每条说的是哪个站。${l.length} 个里有 ${count(l, (o) => o.region_limit)} 个带地区标签，比如需要实名认证。`,
      note: '按公司总部所在地归类。只有官方页面写了限制才会有地区标签，细节请看每一条。',
    },
  },
};

function listPage(slug, lang) {
  const L = LISTS[slug];
  const c = L[lang];
  const p = PREFIX[lang];
  const t = T[lang];
  const list = sortOffers(offers.filter(L.filter));
  const body = `<p class="crumbs mono"><a href="${p}/">~/perks</a> / <b>${slug}</b></p>
<h1 class="page-title">${esc(c.h1)}</h1>
<p class="lede">${esc(c.lede(list))}</p>
<div class="grid">${list.map((o, i) => card(o, i, lang, 'h2')).join('\n')}</div>
<p class="muted">${esc(c.note)}</p>
<nav class="cats mono" aria-label="${esc(t.moreLists)}">${[...Object.keys(GUIDES).map((g) => [g, g]), ...Object.keys(LISTS).filter((k) => k !== slug).map((k) => [k, LISTS[k][lang].chip])].map(([k, h]) => `<a class="chip" href="${p}/${k}/">#${esc(h)}</a>`).join('')}</nav>
${ld({ '@context': 'https://schema.org', '@type': 'ItemList', name: c.h1, itemListElement: list.map((o, k) => ({ '@type': 'ListItem', position: k + 1, url: `${SITE}${p}/o/${o.id}/`, name: view(o, lang).name })) })}
${breadcrumbs([[t.home, `${p}/`], [c.h1, `${p}/${slug}/`]])}`;
  return layout({ lang, title: c.title, description: c.desc(list), path: `/${slug}/`, body, active: 'perks' });
}

// ---------- discontinued ----------
// Everything that is paused, shutting down or retired, in one place. The list is the data; nothing is inferred.
const DISCONTINUED = {
  en: {
    chip: 'discontinued',
    title: 'Discontinued free tiers and paused startup programs',
    h1: 'Free tiers and startup programs that were paused or shut down',
    desc: (n) => `${n} free tiers and startup credit programs that are paused, ending or retired, with the date and what the official page said.`,
    lede: (n) => `Free tiers get cut and startup programs close without much notice. These ${n} are the ones we track that are no longer simply open: paused for new applications, ending or shutting down, or retired. Each line shows the latest change we recorded from the official page. When there is none yet, it shows the entry's summary and the date we last verified it.`,
    groups: { ended: 'Retired', ending: 'Ending or shutting down', paused: 'Paused for new applications' },
    alt: 'free alternatives →', verified: 'verified', follow: 'New cuts and shutdowns show up in the change log first.',
  },
  zh: {
    chip: '已下线和暂停',
    title: '已下线的免费档和暂停申请的创业项目',
    h1: '已经暂停或下线的免费档和创业项目',
    desc: (n) => `${n} 个已经暂停、即将结束或已下线的免费档和创业额度项目，附日期和官方页面的说法。每日检测发现变化就更新。`,
    lede: (n) => `免费档说砍就砍，创业项目说停就停，往往没什么预告。这里是我们跟踪的条目里 ${n} 个已经不是“正常开放”的：暂停接受新申请、即将结束或下线，或者已经下线。每行是我们从官方页面记录到的最近一次变化；还没有记录的，显示条目摘要和我们上次核实的日期。`,
    groups: { ended: '已下线', ending: '即将结束或下线', paused: '暂停接受新申请' },
    alt: '免费替代方案 →', verified: '上次核实', follow: '新的缩水和下线会最先出现在变更记录里。',
  },
};
const discontinued = () => offers.filter((o) => o.status !== 'active');

function discontinuedPage(lang) {
  const c = DISCONTINUED[lang];
  const p = PREFIX[lang];
  const t = T[lang];
  const list = discontinued();
  const latest = (o) => [...o.changes].sort((a, b) => b.date.localeCompare(a.date))[0];
  const when = (o) => latest(o)?.date ?? o.last_verified;
  const line = (o) => {
    const v = view(o, lang);
    const last = [...v.changes].sort((a, b) => b.date.localeCompare(a.date))[0];
    return `<li class="reveal"><time class="mono" datetime="${when(o)}">${when(o)}${last ? '' : ` <span class="lbl muted">${c.verified}</span>`}</time><span><a href="${p}/o/${o.id}/">${esc(v.name)}</a>: ${esc(last?.note ?? v.summary)}${ALTERNATIVES[o.id] ? ` <a class="mono small" href="${p}/alternatives/${o.id}/">${c.alt}</a>` : ''}</span></li>`;
  };
  const groups = ['ended', 'ending', 'paused'].map((st) => [st, list.filter((o) => o.status === st).sort((a, b) => when(b).localeCompare(when(a)))]).filter(([, l]) => l.length)
    .map(([st, l]) => `<h2 class="sec"><span class="mono" aria-hidden="true">// </span>${c.groups[st]}</h2><ul class="timeline">${l.map(line).join('')}</ul>`).join('\n');
  const body = `<p class="crumbs mono"><a href="${p}/">~/perks</a> / <b>discontinued</b></p>
<h1 class="page-title">${esc(c.h1)}</h1>
<p class="lede">${esc(c.lede(list.length))}</p>
${groups}
<p class="muted">${esc(c.follow)} <a href="${p}/changes/">${t.allChanges}</a></p>
${subscribeBox(lang)}
${ld({ '@context': 'https://schema.org', '@type': 'ItemList', name: c.h1, itemListElement: list.map((o, k) => ({ '@type': 'ListItem', position: k + 1, url: `${SITE}${p}/o/${o.id}/`, name: view(o, lang).name })) })}
${breadcrumbs([[t.home, `${p}/`], [c.h1, `${p}/discontinued/`]])}`;
  return layout({ lang, title: c.title, description: c.desc(list.length), path: '/discontinued/', body, active: 'perks' });
}

// ---------- badges ----------
// /badge/<id>.svg: a small "IndiePerks | verified <date>" (or paused / ending / retired) badge a project can put in its README, linking back to
// the entry. Built with every deploy, so the date follows lastChecked(). Widths are estimated per character.
const badgeMarkdown = (o, lang) => `[![IndiePerks](${SITE}/badge/${o.id}.svg)](${SITE}${PREFIX[lang]}/o/${o.id}/)`;
// The badge never says "verified" for an entry that is not simply open: it names the status instead
const badgeLabel = (o) => ({ ended: 'retired', ending: 'ending', paused: 'paused' })[o.status] ?? `checked ${lastChecked(o)}`;
const badgeWidth = (o) => Number(badgeSvg(o).match(/width="(\d+)"/)[1]);
function badgeSvg(o) {
  const left = 'IndiePerks';
  const right = badgeLabel(o);
  const w = (x) => Math.round(x.length * 6.6 + 14);
  const lw = w(left);
  const rw = w(right);
  const color = o.status === 'ended' ? '#7d8696' : o.status !== 'active' || daysSince(lastChecked(o)) > STALE_DAYS ? '#b7791f' : '#17834f';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lw + rw}" height="20" role="img" aria-label="${left}: ${right}"><title>${left}: ${right}</title><clipPath id="r"><rect width="${lw + rw}" height="20" rx="4"/></clipPath><g clip-path="url(#r)"><rect width="${lw}" height="20" fill="#12151a"/><rect x="${lw}" width="${rw}" height="20" fill="${color}"/></g><g fill="#fff" text-anchor="middle" font-family="Verdana,DejaVu Sans,Geneva,sans-serif" font-size="11"><text x="${lw / 2}" y="14">${left}</text><text x="${lw + rw / 2}" y="14">${right}</text></g></svg>`;
}

// ---------- alternatives ----------
// "Free alternatives to X": free tiers that can stand in for X, side by side with X on the fields that decide
// whether a free tier is safe to build on. Subjects and their alternatives are picked by hand, because "same
// category" is not "alternative" (a VM is no substitute for a static host, nor Postgres for Redis).
// Do not generate one page per entry. [short name for titles, [ids of the alternatives]]
const ALTERNATIVES = {
  'vercel-hobby': ['Vercel', ['netlify-free', 'cloudflare-workers', 'github-pages', 'render-free', 'railway-free', 'fly-free']],
  'netlify-free': ['Netlify', ['vercel-hobby', 'cloudflare-workers', 'github-pages', 'render-free', 'railway-free']],
  'github-pages': ['GitHub Pages', ['cloudflare-workers', 'netlify-free', 'vercel-hobby', 'railway-free']],
  'cloudflare-workers': ['Cloudflare Workers', ['vercel-hobby', 'netlify-free', 'render-free', 'railway-free', 'fly-free']],
  'deno-deploy': ['Deno Deploy', ['cloudflare-workers', 'vercel-hobby', 'netlify-free', 'render-free', 'railway-free', 'fly-free']],
  'render-free': ['Render', ['railway-free', 'fly-free', 'cloudflare-workers', 'vercel-hobby', 'netlify-free', 'oracle-always-free', 'google-cloud-always-free']],
  'railway-free': ['Railway', ['render-free', 'fly-free', 'cloudflare-workers', 'vercel-hobby', 'netlify-free']],
  'fly-free': ['Fly.io', ['render-free', 'railway-free', 'cloudflare-workers', 'oracle-always-free', 'google-cloud-always-free']],
  'supabase-free': ['Supabase', ['neon-free', 'aiven-free', 'turso-free', 'firebase-spark']],
  'neon-free': ['Neon', ['supabase-free', 'aiven-free', 'turso-free']],
  'turso-free': ['Turso', ['cloudflare-storage', 'neon-free', 'supabase-free', 'aiven-free']],
  'firebase-spark': ['Firebase', ['supabase-free', 'mongodb-atlas-m0']],
  'gemini-api-free': ['Gemini API', ['groq-free', 'openrouter-free', 'workers-ai-free', 'cohere-trial', 'siliconflow-free', 'zhipu-glm-flash-free']],
  'groq-free': ['Groq', ['gemini-api-free', 'openrouter-free', 'workers-ai-free', 'cohere-trial', 'siliconflow-free', 'zhipu-glm-flash-free']],
  'openrouter-free': ['OpenRouter', ['gemini-api-free', 'groq-free', 'workers-ai-free', 'cohere-trial', 'siliconflow-free', 'zhipu-glm-flash-free']],
  'github-models': ['GitHub Models', ['gemini-api-free', 'groq-free', 'openrouter-free', 'workers-ai-free', 'cohere-trial']],
};
const byId = (id) => offers.find((o) => o.id === id);
for (const [id, [, alts]] of Object.entries(ALTERNATIVES)) for (const x of [id, ...alts]) if (!byId(x)) throw new Error(`ALTERNATIVES: unknown offer ${x}`);
// What the table can and cannot tell you per category, written by hand
const COMPARE_HINT = {
  en: {
    hosting: 'For hosting, start with two columns: whether the free tier stops or bills when traffic spikes, and whether commercial projects are allowed. Whether idle apps sleep or get reclaimed is under Gotchas on each entry\'s page.',
    database: 'For databases, the storage cap and what happens to an idle project matter most. Where the official page states them, they are on each entry\'s page. These services do not all use the same data model (Postgres, SQLite, document store), so check that before you switch. The table shows what the official pages say about going over the limit, which for several is nothing.',
    ai: 'For AI APIs, free tiers differ most in rate limits, in which models are actually free, and in where they are available. Model lineups change often, so check the verification date and open the entry for the current limits.',
  },
  zh: {
    hosting: '选托管类免费档，先看两列：流量暴涨时是停服务还是扣费，以及能不能用于商业项目。闲置的应用会不会休眠或被回收，写在每条详情页的“要注意的坑”里。',
    database: '选数据库免费档，最要紧的是存储上限和闲置项目会怎样，官方页面写了的，都在每条的详情页里。这些服务的数据模型并不都一样（Postgres、SQLite、文档数据库），换之前先确认。表里列的是官方页面对超额的说法，其中好几个什么都没写。',
    ai: 'AI API 的免费档差别主要在速率限制、哪些模型真的免费，以及哪些地区能用。模型阵容变化很快，注意看核实日期，具体限制点进详情页看。',
  },
};
// Retired offers drop out; entries with a regional restriction go last, then the ones that never charge first
const alternativesOf = (o) => ALTERNATIVES[o.id][1].map(byId).filter((x) => x.status !== 'ended')
  .map((x, i) => [x, i]).sort(([a, i], [b, k]) => (a.region_limit ? 1 : 0) - (b.region_limit ? 1 : 0) || (a.over_limit === 'stop-no-charge' ? 0 : 1) - (b.over_limit === 'stop-no-charge' ? 0 : 1) || i - k)
  .map(([x]) => x);

function alternativesPage(o, lang) {
  const zh = lang === 'zh';
  const t = T[lang];
  const p = PREFIX[lang];
  const v = view(o, lang);
  const label = ALTERNATIVES[o.id][0];
  const alts = alternativesOf(o);
  const rows = [o, ...alts];
  const catLabel = CATEGORIES[o.category][lang];
  const dash = '<span class="muted">—</span>';
  const yn = (b) => (b == null ? dash : b ? (zh ? '要' : 'Yes') : (zh ? '不用' : 'No'));
  const ok = (b) => (b == null ? dash : b ? (zh ? '可以' : 'Yes') : (zh ? '不行' : 'No'));
  // A column nobody has data for only shows dashes, so it is left out
  const showCard = rows.some((x) => x.needs_card != null);
  const showCommercial = rows.some((x) => x.commercial_ok != null);
  const row = (x, self) => {
    const xv = view(x, lang);
    return `<tr${self ? ' class="self"' : ''}>
  <th scope="row"><a href="${p}/o/${x.id}/">${esc(xv.name)}</a>${self ? ` <span class="tag">#${zh ? '本页对比对象' : 'compared here'}</span>` : ''}${x.status !== 'active' ? ` <span class="tag warn">#${esc(t.tags[x.status])}</span>` : ''}<span class="muted">${esc(xv.summary)}</span></th>
  ${showCard ? `<td>${yn(x.needs_card)}</td>` : ''}
  <td${x.over_limit === 'stop-no-charge' ? ' class="good-text"' : ''}>${esc(OVER_LIMIT[x.over_limit ?? 'unknown'][lang])}</td>
  ${showCommercial ? `<td>${ok(x.commercial_ok)}</td>` : ''}
  <td>${esc(COUNTRIES[x.hq][lang])}${x.region_limit ? `<span class="muted">${esc(REGION_LIMITS[x.region_limit.kind][lang])}</span>` : ''}</td>
  <td class="mono"><time datetime="${lastChecked(x)}">${lastChecked(x)}</time></td>
</tr>`;
  };
  const h1 = zh ? `${label} 的免费替代方案` : `Free alternatives to ${label}`;
  const seo = seoOverride(`/alternatives/${o.id}/`, lang, { checked: maxDate(rows.map(lastChecked)), n: alts.length, altIds: alts.map((x) => x.id) });
  const title = seo?.title ?? (zh ? `${label} 的免费替代方案：${alts.length} 个免费档对比` : `Free alternatives to ${label}: ${alts.length} free tiers compared`);
  const status = o.status === 'active' ? '' : (zh ? `${v.name} ${{ paused: '目前暂停接受新申请', ending: '即将结束', ended: '已经下线' }[o.status]}。` : `${v.name} ${{ paused: 'is paused for new sign-ups', ending: 'is ending', ended: 'has been retired' }[o.status]}. `);
  const lede = zh
    ? `${status}这里挑了 ${alts.length} 个可以替代 ${v.name} 的免费档，和它放在一张表里对比。${COMPARE_HINT.zh[o.category]}`
    : `${status}${alts.length} free tiers that can stand in for ${v.name}, side by side with it in one table. ${COMPARE_HINT.en[o.category]}`;
  const desc = seo?.description ?? (zh
    ? `${label} 的 ${alts.length} 个免费替代方案对比：要不要绑卡、超额后会怎样、公司总部在哪，每条都标注核实日期。`
    : `${alts.length} free alternatives to ${label} compared: card required or not, what happens at the limit, where the company is based, and when each was verified.`);
  const cols = [zh ? '免费档' : 'Free tier', showCard && (zh ? '要绑卡吗' : 'Card required'), zh ? '超额后' : 'Over the limit', showCommercial && (zh ? '能商用吗' : 'Commercial use'), zh ? '公司总部' : 'Based in', zh ? '核实日期' : 'Verified'].filter(Boolean);
  const body = `<p class="crumbs mono"><a href="${p}/">~/perks</a> / <a href="${p}/alternatives/">alternatives</a> / <b>${esc(o.id)}</b></p>
<h1 class="page-title">${esc(h1)}</h1>
<p class="lede">${esc(lede)}</p>
<div class="cmp-wrap" role="region" tabindex="0" aria-label="${esc(h1)}"><table class="cmp">
<caption class="sr">${esc(zh ? `${v.name} 和 ${alts.length} 个免费替代方案的对比` : `${v.name} compared with ${alts.length} free alternatives`)}</caption>
<thead><tr>${cols.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead>
<tbody>
${rows.map((x, i) => row(x, i === 0)).join('\n')}
</tbody></table></div>
<p class="muted">${zh ? '“—”表示我们这里还没有记录，“页面没写”表示官方页面没有说明。第一行是本页的对比对象；后面的顺序是：没有地区限制的在前，其中超额不扣钱的排最前。每个名字都链接到详情页，里面有具体额度、要注意的坑和官方来源。' : 'A dash means we have not recorded it here; "Not stated" means the official page is silent. The first row is the service this page is about. After it, entries without a regional restriction come first, and among those the ones that never charge. Each name links to its page with the exact limits, the gotchas and the official sources.'}</p>
<p class="actions"><a class="btn ghost" href="${p}/o/${o.id}/">${esc(zh ? `${v.name} 详情` : `${v.name} in detail`)}</a><a class="btn ghost" href="${catCrumb(o.category, lang).path}">${esc(CAT_HUBS[o.category] ? catCrumb(o.category, lang).label : t.catTitle(catLabel, o.category))}</a></p>
${ld({ '@context': 'https://schema.org', '@type': 'ItemList', name: h1, itemListElement: alts.map((x, k) => ({ '@type': 'ListItem', position: k + 1, url: `${SITE}${p}/o/${x.id}/`, name: view(x, lang).name })) })}
${breadcrumbs([[t.home, `${p}/`], [zh ? '免费替代方案对比' : 'Free alternatives, compared', `${p}/alternatives/`], [h1, `${p}/alternatives/${o.id}/`]])}`;
  return layout({ lang, title, description: desc, path: `/alternatives/${o.id}/`, body, active: 'perks' });
}

// /alternatives/: the index of every "free alternatives to X" page, grouped by category
function alternativesIndex(lang) {
  const zh = lang === 'zh';
  const t = T[lang];
  const p = PREFIX[lang];
  const subjects = Object.keys(ALTERNATIVES).map(byId);
  const h1 = zh ? '免费替代方案对比' : 'Free alternatives, compared';
  const title = zh ? '免费档的免费替代方案对比' : 'Free alternatives to free tiers, compared side by side';
  const desc = zh
    ? `${subjects.length} 个免费档各自的免费替代方案，每页一张对比表：要不要绑卡、超额后会怎样、公司总部在哪、核实日期。`
    : `Free alternatives to ${subjects.length} free tiers, each in one comparison table: card required, what happens at the limit, where the company is based, verified date.`;
  const lede = zh
    ? '想换掉某个免费档，或者它已经缩水、下线？每页把它和我们挑出的同一类别的免费档放进同一张表，方便并排对比。'
    : 'Thinking of moving off a free tier, or did it just get cut or retired? Each page puts it in one table with free tiers we picked from the same category, so you can compare them side by side.';
  const cats = [...new Set(subjects.map((o) => o.category))];
  const groups = cats.map((cat) => `<h2 class="sec"><span class="mono" aria-hidden="true">// </span>${esc(CATEGORIES[cat][lang])}</h2>
<ul class="bullets">${subjects.filter((o) => o.category === cat).map((o) => {
    const label = ALTERNATIVES[o.id][0];
    const n = alternativesOf(o).length;
    return `<li><a href="${p}/alternatives/${o.id}/">${esc(zh ? `${label} 的免费替代方案` : `Free alternatives to ${label}`)}</a> <span class="muted small">${zh ? `${n} 个替代方案` : `${n} alternatives`}</span>${o.status !== 'active' ? ` <span class="tag warn">#${esc(t.tags[o.status])}</span>` : ''}</li>`;
  }).join('')}</ul>`).join('\n');
  const body = `<p class="crumbs mono"><a href="${p}/">~/perks</a> / <b>alternatives</b></p>
<h1 class="page-title">${esc(h1)}</h1>
<p class="lede">${esc(lede)}</p>
${groups}
${ld({ '@context': 'https://schema.org', '@type': 'ItemList', name: h1, itemListElement: subjects.map((o, k) => ({ '@type': 'ListItem', position: k + 1, url: `${SITE}${p}/alternatives/${o.id}/`, name: zh ? `${ALTERNATIVES[o.id][0]} 的免费替代方案` : `Free alternatives to ${ALTERNATIVES[o.id][0]}` })) })}
${breadcrumbs([[t.home, `${p}/`], [h1, `${p}/alternatives/`]])}`;
  return layout({ lang, title, description: desc, path: '/alternatives/', body, active: 'perks' });
}

function categoryPage(cat, lang) {
  const t = T[lang];
  const p = PREFIX[lang];
  const label = CATEGORIES[cat][lang];
  const list = sortOffers(offers.filter((o) => o.category === cat));
  const body = `<p class="crumbs mono"><a href="${p}/">~/perks</a> / <b>${esc(cat)}</b></p>
<h1 class="page-title">${esc(t.catTitle(label, cat))}</h1>
<p class="lede">${esc(t.catLede(label, list.length, cat))}</p>
<div class="grid">${list.map((o, i) => card(o, i, lang, 'h2')).join('\n')}</div>
<nav class="cats mono" aria-label="${esc(t.categories)}">${PAGE_CATS.filter((k) => k !== cat).map((k) => `<a class="chip" href="${p}/c/${k}/">#${esc(CATEGORIES[k][lang])}</a>`).join('')}</nav>
${breadcrumbs([[t.home, `${p}/`], [label, `${p}/c/${cat}/`]])}`;
  return layout({ lang, title: t.catTitle(label, cat), description: t.catDesc(label, list.length, cat), path: `/c/${cat}/`, body, active: 'perks' });
}

// "How to apply" / "How to get started" steps, built only from the entry's own fields
function howTo(o, v, lang) {
  const zh = lang === 'zh';
  const credits = o.kind === 'credits';
  const support = o.kind === 'support' || o.kind === 'saas';
  const link = `<a href="${esc(o.url)}" rel="noopener">${zh ? '官方页面' : 'the official page'}</a>`;
  const steps = [];
  if (credits || support) {
    steps.push(o.self_apply
      ? (zh ? '确认条件：这个项目可以自己申请，不需要风投或孵化器推荐。下面的“详情”里列了具体门槛。' : 'Check that you qualify: you can apply on your own, no VC or accelerator referral needed. The exact requirements are under Details below.')
      : o.self_apply === false
        ? (zh ? '确认条件：这个项目需要风投、孵化器或合作方的推荐码或机构 ID，没有的话可以先看看能自己申请的项目。' : 'Check that you qualify: this program needs a referral code or organization ID from a VC, accelerator or partner. Without one, look at the programs you can apply for yourself.')
        : (zh ? '确认条件：官方没写清楚是否需要融资背景，申请前先看下面的“详情”。' : 'Check that you qualify: the official page doesn\'t say clearly whether funding is required, so read Details below first.'));
    if (credits) steps.push(zh ? '准备材料：大多数创业项目会看公司官网和公司域名邮箱，有些还要求注册公司。' : 'Get ready: most startup programs look at your company website and an email on your company domain, and some ask for a registered company.');
    steps.push(support ? (zh ? `在${link}申请或开通，具体步骤见下面的“详情”。` : `Apply or sign up on ${link}; the steps are under Details below.`) : zh ? `在${link}提交申请。` : `Apply on ${link}.`);
  } else {
    steps.push(zh ? `在${link}注册账号${o.needs_card === false ? '，不需要绑信用卡' : o.needs_card ? '，需要绑支付方式' : ''}。` : `Sign up on ${link}${o.needs_card === false ? '; no credit card needed' : o.needs_card ? '; a payment method is required' : ''}.`);
    if (o.commercial_ok === false) steps.push(zh ? '注意：免费档不允许商用，收费产品要换付费计划。' : 'Note: the free tier is not for commercial use, so a paid product needs a paid plan.');
  }
  if (o.over_limit) steps.push(o.over_limit === 'unknown' && o.kind !== 'saas'
    ? (zh ? '超额或到期后会怎样，官方页面没写，正式用之前最好先问清楚。' : 'The official page doesn\'t say what happens when you go over or the credits run out, so check before you rely on it.')
    : o.kind === 'saas' ? (zh ? `优惠结束后：${SAAS_END[o.over_limit]?.sentence.zh ?? `${OVER_LIMIT[o.over_limit].zh}。`}` : `When the deal ends: ${SAAS_END[o.over_limit]?.sentence.en ?? `${OVER_LIMIT[o.over_limit].en.toLowerCase()}.`}`)
      : (zh ? `超额或到期后：${OVER_LIMIT[o.over_limit].zh}。` : `When you go over or the credits run out: ${OVER_LIMIT[o.over_limit].en.toLowerCase()}.`));
  if (o.region_limit) steps.unshift(zh ? `先看地区限制：${o.region_limit.note_zh}。` : `Check the regional limit first: ${o.region_limit.note}.`);
  if (o.status !== 'active') steps.unshift(zh ? `目前状态：${{ paused: '暂停申请', ending: '即将结束', ended: '已结束' }[o.status]}。` : `Current status: ${o.status}.`);
  const h = credits || support ? (zh ? `${v.name} 怎么申请` : `How to get ${v.name}`) : (zh ? `怎么开始用 ${v.name}` : `How to get started with ${v.name}`);
  return `<h2 class="sec reveal"><span class="mono" aria-hidden="true">// </span>${esc(h)}</h2><ol class="bullets steps">${steps.map((x) => `<li>${x}</li>`).join('')}</ol>`;
}

// Plain questions people search for, answered only from the entry's own fields: nothing here may say more than
// the data does. Google retired FAQ rich results in 2026, so the FAQPage markup is not for Google's results; it gives
// other search and AI tools the same questions and answers in structured form, word for word as shown on the page.
const OVER_SENTENCE = {
  en: {
    'stop-no-charge': 'The service stops at the limit. It never charges you.',
    suspend: 'The project or account may be paused or reclaimed.',
    'stop-no-card': 'It stops if you have no payment method on file.',
    'bill-after': 'Standard billing applies afterwards.',
    'paid-upgrade': 'You need to upgrade to a paid plan to keep going.',
    unknown: 'The official page does not say. Check before you rely on it.',
  },
  zh: {
    'stop-no-charge': '到上限就停止服务，不会扣钱。',
    suspend: '项目或账号可能被暂停或回收。',
    'stop-no-card': '没绑支付方式的话，到上限就直接停。',
    'bill-after': '之后转为标准计费。',
    'paid-upgrade': '要升级到付费计划才能继续用。',
    unknown: '官方页面没有说明，正式依赖之前最好先确认。',
  },
};
const STATUS_SENTENCE = {
  en: { paused: 'Not right now. New applications are paused.', ending: 'Yes for now, but it is shutting down.', ended: 'No. It has been retired.' },
  zh: { paused: '暂时不行，目前暂停接受新申请。', ending: '目前还可以，但即将下线。', ended: '不行，已经下线。' },
};
// End a sentence taken from data with the language's full stop, unless it already ends in punctuation
const stop = (x, zh) => (/[.!?。！？]$/.test(x) ? x : `${x}${zh ? '。' : '.'}`);

function faq(o, v, lang) {
  const zh = lang === 'zh';
  const n = v.name;
  const q = (en, cn) => (zh ? `${n}：${cn}` : en);
  const qa = [];
  const last = [...v.changes].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (o.status !== 'active') {
    qa.push([q(`Is ${n} still available?`, '现在还能用吗？'), STATUS_SENTENCE[lang][o.status]]);
  }
  if (o.status !== 'ended') {
    if (o.kind === 'credits' || o.kind === 'saas') {
      qa.push([q(`Do I need VC funding to get ${n}?`, '需要风投背书吗？'),
        o.self_apply === true ? (zh ? '不需要。可以自己直接申请，不用风投或孵化器推荐，具体门槛见上面的“详情”。' : 'No. You can apply on your own, with no VC or accelerator referral. The exact requirements are listed under Details above.')
          : o.self_apply === false ? (zh ? '需要。要有风投、孵化器或合作方提供的推荐码或机构 ID。' : 'Yes. It needs a referral code or organization ID from a VC, an accelerator or a partner.')
            : (zh ? '官方页面没有写清楚是否需要融资背景，申请前先看上面的“详情”。' : 'The official page does not say clearly whether funding is required. Read Details above before you apply.')]);
      if (o.max_usd) qa.push([q(`How much can I get from ${n}?`, '最多能拿多少？'),
        zh ? `最高 ${usdLong(o.max_usd, lang)}，这是官方页面上列出的上限。` : `Up to ${usdLong(o.max_usd, lang)}, the maximum listed on the official page.`]);
    }
    if (o.needs_card != null) qa.push([q(`Does ${n} require a credit card?`, '要绑信用卡吗？'),
      o.needs_card ? (zh ? '要。需要先绑定支付方式。' : 'Yes. A payment method has to be on file.') : (zh ? '不用。注册和使用都不需要绑信用卡。' : 'No. You can sign up and use it without a credit card.')]);
    if (o.over_limit) qa.push([o.kind === 'saas' ? q(`What happens when the ${n} deal ends?`, '优惠结束后会怎样？') : o.kind === 'credits' ? q(`What happens after ${n} runs out or expires?`, '额度用完或到期后会怎样？') : q(`What happens when I go over the ${n} limits?`, '超额后会怎样？'), (o.kind === 'saas' ? SAAS_END[o.over_limit]?.sentence[lang] : undefined) ?? OVER_SENTENCE[lang][o.over_limit]]);
    if (o.commercial_ok != null) qa.push([q(`Can I use ${n} for a commercial product?`, '能用在商业项目上吗？'),
      o.commercial_ok ? (zh ? '可以，允许商用。' : 'Yes. Commercial use is allowed.') : (zh ? '不行。只限个人或非商业用途，收费产品要换付费计划。' : 'No. It is for personal or non-commercial use only, so a paid product needs a paid plan.')]);
    qa.push([q(`Does ${n} have regional restrictions?`, '有地区限制吗？'),
      o.region_limit ? `${zh ? '有。' : 'Yes. '}${stop(zh ? o.region_limit.note_zh : o.region_limit.note, zh)}`
        : (zh ? `官方页面没有写地区限制。${o.provider} 的总部在${COUNTRIES[o.hq].zh}。` : `The official page states none. ${o.provider} is based in ${/^United/.test(COUNTRIES[o.hq].en) ? 'the ' : ''}${COUNTRIES[o.hq].en}.`)]);
    if (o.foreign_founders) qa.push([q(`Can founders outside ${/^United/.test(COUNTRIES[o.hq].en) ? 'the ' : ''}${COUNTRIES[o.hq].en} use ${n}?`, `${COUNTRIES[o.hq].zh}以外的创始人能用吗？`),
      zh ? '可以，官方页面写明海外创始人也能用。地区限制和审核要求见上面的“详情”和“要注意的坑”。' : 'Yes. The official page says founders abroad can use it. Check Details and Gotchas above for regional limits and review requirements.']);
  }
  const pages = o.sources.length === 1 ? 'the official page' : 'the official pages';
  qa.push([zh ? '这些信息是最新的吗？' : 'Is this information up to date?',
    zh ? `上次对照官方页面核实是 ${lastChecked(o)}。${last ? `最近一次记录到的变化在 ${last.date}：${stop(last.note, zh)}` : '开始跟踪以来没有记录到规则变化。'}` : `It was last checked against ${pages} on ${lastChecked(o)}. ${last ? `The latest recorded change was on ${last.date}: ${stop(last.note, zh)}` : 'No rule change has been recorded since we started tracking it.'}`]);
  const h = zh ? `${n} 常见问题` : `Common questions about ${n}`;
  return `<h2 class="sec reveal"><span class="mono" aria-hidden="true">// </span>${esc(h)}</h2><div class="faq">${qa.map(([question, a]) => `<h3>${esc(question)}</h3><p>${esc(a)}</p>`).join('')}</div>
${ld({ '@context': 'https://schema.org', '@type': 'FAQPage', '@id': `${SITE}${PREFIX[lang]}/o/${o.id}/#webpage`, inLanguage: HTML_LANG[lang], url: `${SITE}${PREFIX[lang]}/o/${o.id}/`, mainEntity: qa.map(([question, a]) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: a } })) })}`;
}

// How the entry was verified, in a sentence: which pages, when, and what the daily bot does with them.
// The daily watch skips retired offers and sources marked watch: false (see scripts/watch.mjs).
function verifiedNote(o, lang) {
  const zh = lang === 'zh';
  const total = o.sources.length;
  const watched = o.status === 'ended' ? 0 : o.sources.filter((s) => s.watch !== false).length;
  if (zh) return `${o.last_verified} 对照下面 ${total} 个官方页面核实。${watched ? `机器人每天重新抓取${watched === total ? (total === 1 ? '这个页面' : '这些页面') : `其中 ${watched} 个`}，页面文字有变化就开一个 Pull Request，由维护者核对后才更新这里。` : (o.status === 'ended' ? '项目已下线，不再每天自动检测。' : `${total === 1 ? '这个页面' : '这些页面'}机器抓不到，由维护者手动核对。`)}`;
  const them = total === 1 ? 'it' : 'them';
  return `Checked against the ${total === 1 ? 'official page' : `${total} official pages`} below on ${o.last_verified}. ${watched ? `A bot fetches ${watched === total ? (total === 1 ? 'it' : 'all of them') : `${watched} of them`} again every day; when the text changes it opens a pull request, and a maintainer checks it before this page is updated.` : (o.status === 'ended' ? 'The offer is retired, so it is no longer checked every day.' : `A bot cannot read ${total === 1 ? 'this page' : 'these pages'}, so a maintainer checks ${them} by hand.`)}`;
}

// Community reports: newest first, five shown, the rest folded. Links to the posts are nofollow: we point to them as
// sources, we don't vouch for them.
function reportsSection(o, lang) {
  if (!o.reports.length) return '';
  const t = T[lang];
  const zh = lang === 'zh';
  const lastChange = maxDate(o.changes.map((c) => c.date));
  const item = (r) => {
    const outdated = daysSince(r.date.length === 7 ? `${r.date}-01` : r.date) > REPORT_STALE_DAYS || (lastChange && lastChange > r.collected);
    const tags = [
      ['', REPORT_TYPES[r.type][lang]],
      [r.confidence === 'single' ? '' : 'good', REPORT_CONFIDENCE[r.confidence][lang]],
      ...(outdated ? [['warn', t.outdated]] : []),
      ...(r.gone ? [['warn', t.gone]] : []),
    ].map(([c, l]) => `<span class="tag ${c}">#${esc(l)}</span>`).join(' ');
    const links = r.sources.map((s) => `<a href="${esc(s.url)}" rel="nofollow ugc noopener">${esc(s.site)} ↗</a>`).join(zh ? '、' : ', ');
    return `<li class="reveal"><time class="mono" datetime="${r.date}">${r.date.length === 7 ? (zh ? `${r.date} 前后` : `~${r.date}`) : r.date}</time><span>${esc(zh ? r.text_zh : r.text)} <span class="muted small">${zh ? `（${links}）` : `(${links})`}</span><span class="report-tags">${tags}</span></span></li>`;
  };
  const shown = o.reports.slice(0, 5);
  const rest = o.reports.slice(5);
  return `<h2 class="sec reveal" id="reports"><span class="mono" aria-hidden="true">// </span>${t.reports}</h2>
<p class="muted small">${esc(t.reportsIntro)}</p>
<ul class="timeline reports">${shown.map(item).join('')}</ul>
${rest.length ? `<details class="more-reports"><summary class="mono small">${t.reportsMore(rest.length)}</summary><ul class="timeline reports">${rest.map(item).join('')}</ul></details>` : ''}
<p class="small"><a href="${REPO}/issues/new?template=first-hand-note.yml&title=${encodeURIComponent(`[note] ${o.name}`)}" rel="noopener">${t.reportsShare} →</a></p>`;
}

function offerPage(o, lang) {
  const t = T[lang];
  const p = PREFIX[lang];
  const v = view(o, lang);
  const catLabel = CATEGORIES[o.category][lang];
  const crumb = catCrumb(o.category, lang);
  const list = (items) => `<ul class="bullets">${items.map((i) => `<li>${linkify(i)}</li>`).join('')}</ul>`;
  const editUrl = `${REPO}/edit/main/data/offers/${o.id}.yaml`;
  const issueUrl = `${REPO}/issues/new?template=report-change.yml&title=${encodeURIComponent(`[change] ${o.name}`)}`;
  const related = sortOffers(offers.filter((x) => x.category === o.category && x.id !== o.id)).slice(0, 6);
  const mentions = postsAbout(o.id, lang);
  const body = `
<p class="crumbs mono"><a href="${p}/">~/perks</a> / <a href="${crumb.path}">${esc(crumb.slug)}</a> / <b>${esc(o.id)}</b></p>
<h1 class="page-title" style="view-transition-name:t-${o.id}">${esc(v.name)}</h1>
<p class="lede">${esc(v.summary)}</p>
<div class="tags">${tagList(o, lang)}</div>
<dl class="facts mono reveal">
  <dt>${t.facts.provider}</dt><dd>${esc(o.provider)}</dd>
  <dt>${t.facts.hq}</dt><dd>${esc(COUNTRIES[o.hq][lang])}</dd>
  <dt>${t.facts.regions}</dt><dd>${o.region_limit ? `<span class="warn-text">${esc(REGION_LIMITS[o.region_limit.kind][lang])}</span>${lang === 'zh' ? '：' : ': '}${esc(lang === 'zh' ? o.region_limit.note_zh : o.region_limit.note)}` : esc(lang === 'zh' ? '官方页面没写地区限制' : 'None stated on the official page')}</dd>
  ${o.deal ? `<dt>${t.facts.deal}</dt><dd class="hl">${esc(lang === 'zh' ? o.zh.deal : o.deal)}</dd>` : ''}
  ${o.max_usd ? `<dt>${t.facts.max}</dt><dd class="hl">${usdLong(o.max_usd, lang)}</dd>` : ''}
  ${o.over_limit ? `<dt>${o.kind === 'saas' ? t.facts.dealEnd : t.facts.over}</dt><dd>${esc(overLabel(o, lang))}</dd>` : ''}
  <dt>${t.facts.verified}</dt><dd>${freshness(o, t)} <span class="muted small">${autoChecked(o)
    ? (pendingReview(o)
      ? (lang === 'zh' ? '机器人发现官方页面有变化，等维护者核对后再更新这里' : 'the bot saw a change on the official page; this entry is updated once a maintainer has checked it')
      : watchedText(o, lang))
    : (lang === 'zh' ? '由维护者人工核对' : 'checked by hand by a maintainer')}</span></dd>
  ${unchangedSince(o) ? `<dt>${t.facts.unchanged}</dt><dd>${unchangedFor(o, lang)}</dd>` : ''}
  <dt>${t.facts.official}</dt><dd><a href="${esc(o.url)}" rel="noopener">${esc(o.url)}</a></dd>
</dl>
${howTo(o, v, lang)}
${applyGuideFor(o.id) ? `<p class="guide-link"><a class="btn" href="${p}/apply/${o.id}/">${lang === 'zh' ? '申请攻略：步骤和大家踩过的坑 →' : 'Application guide: steps and reported pitfalls →'}</a></p>` : ''}
<h2 class="sec reveal"><span class="mono" aria-hidden="true">// </span>${t.details}</h2>
${list(v.details)}
${v.gotchas.length ? `<h2 class="sec reveal"><span class="mono" aria-hidden="true">// </span>${t.gotchas}</h2>${list(v.gotchas)}` : ''}
${reportsSection(o, lang)}
${v.changes.length ? `<h2 class="sec reveal"><span class="mono" aria-hidden="true">// </span>${t.changelog}</h2><ul class="timeline">${[...v.changes].sort((a, b) => b.date.localeCompare(a.date)).map((c) => `<li class="reveal"><time class="mono" datetime="${c.date}">${c.date}</time><span>${esc(c.note)}</span></li>`).join('')}</ul>` : ''}
${o.notes.length ? `<h2 class="sec reveal"><span class="mono" aria-hidden="true">// </span>${t.notes}</h2><ul class="timeline">${[...o.notes].sort((a, b) => b.date.localeCompare(a.date)).map((x) => `<li class="reveal"><time class="mono" datetime="${x.date}">${x.date}</time><span>${linkify(lang === 'zh' ? x.text_zh ?? x.text : x.text)}${x.by ? ` <a class="muted" href="https://github.com/${esc(x.by)}" rel="noopener">@${esc(x.by)}</a>` : ''}${x.url ? ` <a class="muted" href="${esc(x.url)}" rel="noopener">${t.notePost}</a>` : ''}</span></li>`).join('')}</ul>` : ''}
${faq(o, v, lang)}
<h2 class="sec reveal"><span class="mono" aria-hidden="true">// </span>${t.sources}</h2>
<p class="muted">${esc(verifiedNote(o, lang))}</p>
<ul class="bullets mono small">${o.sources.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.url)}</a>${s.note ? (lang === 'zh' ? `（${esc(s.note_zh)}）` : ` (${esc(s.note)})`) : ''} ${s.watch === false ? `<span class="tag warn">#${t.manual}</span>` : `<span class="tag good">#${t.watched}</span>`}</li>`).join('')}</ul>
<details class="embed"><summary class="mono small">${t.badgeTitle}</summary>
<p class="muted">${t.badgeText}</p>
<p><img src="/badge/${o.id}.svg" alt="IndiePerks: ${badgeLabel(o)}" width="${badgeWidth(o)}" height="20" loading="lazy"></p>
<code class="snippet">${esc(badgeMarkdown(o, lang))}</code>
<p><button type="button" class="chip" data-copy="${esc(badgeMarkdown(o, lang))}" data-copied="${esc(t.copied)}">#${t.badgeCopy}</button></p>
</details>
${mentions.length ? `<h2 class="sec reveal"><span class="mono" aria-hidden="true">// </span>${t.relatedPosts}</h2>${postList(mentions, lang)}` : ''}
${ALTERNATIVES[o.id] ? `<p class="mono small"><a href="${p}/alternatives/${o.id}/">${esc(t.altLink(ALTERNATIVES[o.id][0]))}</a></p>` : ''}
<p class="actions"><a class="btn" href="${issueUrl}">${t.report}</a><a class="btn ghost" href="${editUrl}">${t.edit}</a></p>
${related.length ? `<h2 class="sec reveal"><span class="mono" aria-hidden="true">// </span>${t.related}: <a href="${p}${catPath(o.category)}${CAT_HUBS[o.category] && GUIDES[CAT_HUBS[o.category]] ? `#${o.category}` : ''}">${esc(catLabel)}</a></h2><ul class="related">${related.map((r) => `<li><a href="${p}/o/${r.id}/">${esc(view(r, lang).name)}</a> <span class="muted">${esc(view(r, lang).summary)}</span></li>`).join('')}</ul>` : ''}
${ld({ '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${SITE}${p}/o/${o.id}/#webpage`, name: v.name, description: v.summary, inLanguage: HTML_LANG[lang], dateModified: offerUpdated(o), url: `${SITE}${p}/o/${o.id}/`, isPartOf: { '@type': 'WebSite', name: 'IndiePerks', url: `${SITE}/` } })}
${breadcrumbs([[t.home, `${p}/`], [crumb.label, crumb.path], [v.name, `${p}/o/${o.id}/`]])}`;
  const seo = seoOverride(`/o/${o.id}/`, lang, { checked: lastChecked(o) });
  const title = seo?.title ?? t.offerTitle(v.name, o.kind);
  const og = ogImage(`/og/${lang === 'zh' ? 'zh/' : ''}o/${o.id}.png`, {
    lang, title: v.name, sub: v.summary,
    kicker: lang === 'zh' ? ({ credits: '#创业额度', 'free-tier': '#免费档', support: '#创业项目和服务', saas: '#SaaS工具优惠' })[o.kind] : `#${o.kind}`,
    tags: [
      ...(o.self_apply ? [lang === 'zh' ? '#可自己申请' : '#self-apply'] : []),
      lang === 'zh' ? `#${CATEGORIES[o.category].zh.replace(/\s+/g, '')}` : `#${o.category}`,
      lang === 'zh' ? `核实于 ${lastChecked(o)}` : `checked ${lastChecked(o)}`,
    ],
  });
  return layout({ lang, title, description: seo?.description ?? t.offerDesc(v, o), path: `/o/${o.id}/`, body, active: 'perks', og });
}

function changesPage(lang) {
  const t = T[lang];
  const p = PREFIX[lang];
  const body = `<h1 class="page-title">${t.changesTitle}</h1>
<p class="lede">${t.changesLede}</p>
<ul class="timeline">${allChanges(lang).map((c) => `<li class="reveal"><time class="mono" datetime="${c.date}">${c.date}</time><span><a href="${p}/o/${c.offer.id}/">${esc(c.offer.name)}</a>: ${esc(c.note)}</span></li>`).join('')}</ul>
${subscribeBox(lang)}
${listPageLd(lang, 'CollectionPage', t.changesTitle, t.changesDesc, '/changes/', allChanges(lang)[0]?.date)}`;
  return layout({ lang, title: t.changesTitle, description: t.changesDesc, path: '/changes/', body, active: 'changes' });
}

function blogIndex(lang) {
  const t = T[lang];
  const p = PREFIX[lang];
  const body = `<h1 class="page-title">${t.blogTitle}</h1>
<p class="lede">${t.blogLede} <a href="${p}/blog.xml">RSS</a></p>
<div class="notes">${posts[lang].map((n) => `<a class="note-card reveal" href="${postUrl(n, lang)}"${lang === 'zh' && !n.hasZh ? ' hreflang="en"' : ''}>
  <time class="mono" datetime="${n.date}">${n.date}</time>${lang === 'zh' && !n.hasZh ? ` <span class="tag">#${t.enOnly}</span>` : ''}
  <h2 style="view-transition-name:n-${n.slug}">${esc(n.title)}</h2>
  <p>${esc(n.summary)}</p>
  <div class="tags">${n.tags.map((g) => `<span class="tag">#${esc(g)}</span>`).join('')}</div>
</a>`).join('') || `<p class="mono">${t.noPosts}</p>`}</div>
${subscribeBox(lang)}
${listPageLd(lang, 'CollectionPage', t.blogTitle, t.blogDesc, '/blog/', maxDate(posts[lang].map((n) => n.updated)))}`;
  return layout({ lang, title: t.blogTitle, description: t.blogDesc, path: '/blog/', body, active: 'blog' });
}

// A prominent "share to X" button under every article (blog posts and application guides). Opens X's
// compose window prefilled with the title and link; nothing is ever posted automatically.
const xShareUrl = (url, title) => `https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}&via=${X_HANDLE}`;
const xShareButton = (url, title, lang) => `<a class="btn x-share" href="${xShareUrl(url, title)}" target="_blank" rel="noopener"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>${lang === 'zh' ? '分享到 X' : 'Share on X'}</a>`;

// The share row under blog posts and showcase products: X first, then the other sites and a copy-link button.
function shareRow(url, title, lang) {
  const t = T[lang];
  const u = encodeURIComponent(url);
  const ti = encodeURIComponent(title);
  const shares = [
    ['Hacker News', `https://news.ycombinator.com/submitlink?u=${u}&t=${ti}`],
    ['Reddit', `https://www.reddit.com/submit?url=${u}&title=${ti}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ['Weibo', `https://service.weibo.com/share/share.php?url=${u}&title=${ti}`],
    ['Telegram', `https://t.me/share/url?url=${u}&text=${ti}`],
  ];
  return `<div class="share" aria-label="share">
  ${xShareButton(url, title, lang)}
  <span class="mono muted">${t.share}</span>
  ${shares.map(([name, href]) => `<a class="chip" href="${href}" target="_blank" rel="noopener">#${name}</a>`).join('')}
  <button type="button" class="chip" data-copy="${url}" data-copied="${esc(t.copied)}">#${t.copy}</button>
</div>`;
}

function postPage(n, lang) {
  const t = T[lang];
  const p = PREFIX[lang];
  const url = `${SITE}${p}/blog/${n.slug}/`;
  const author = { '@type': 'Person', name: X_HANDLE, url: `${SITE}${p}/about/#maintainer`, sameAs: [`https://x.com/${X_HANDLE}`, `https://github.com/${X_HANDLE}`] };
  const related = relatedPosts(n, lang);
  const og = ogImage(`/og/${lang === 'zh' ? 'zh/' : ''}blog/${n.slug}.png`, {
    lang, title: n.title, sub: n.summary, kicker: lang === 'zh' ? '#博客' : '#blog',
    tags: [...n.tags.slice(0, 2).map((g) => `#${g}`), n.date],
  });
  const body = `<p class="crumbs mono"><a href="${p}/blog/">~/blog</a> / <b>${esc(n.slug)}</b></p>
<article class="prose">
  <h1 class="page-title" style="view-transition-name:n-${n.slug}">${esc(n.title)}</h1>
  <p class="mono muted">${t.published} <time datetime="${n.date}">${n.date}</time>${n.updated !== n.date ? ` · ${t.lastUpdated} <time datetime="${n.updated}">${n.updated}</time>` : ''} · <a href="${p}/about/#maintainer" rel="author">@${X_HANDLE}</a>${n.tags.length ? ` · ${n.tags.map((g) => `#${esc(g)}`).join(' ')}` : ''}</p>
  ${headingIds(n.html)}
</article>
${shareRow(url, n.title, lang)}
${related.length ? `<section><h2 class="sec"><span class="mono" aria-hidden="true">// </span>${t.relatedPosts}</h2>${postList(related, lang)}</section>` : ''}
${subscribeBox(lang)}
<p class="actions"><a class="btn ghost" href="${p}/blog/">${t.allPosts}</a></p>
${ld({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: n.title, description: n.summary, inLanguage: HTML_LANG[lang], datePublished: `${n.date}T00:00:00Z`, dateModified: `${n.updated}T00:00:00Z`, author: [author], publisher: { '@type': 'Organization', name: 'IndiePerks', url: `${SITE}/`, logo: { '@type': 'ImageObject', url: `${SITE}/apple-touch-icon.png` } }, image: [`${SITE}${og}`], mainEntityOfPage: url })}
${breadcrumbs([[t.home, `${p}/`], [t.blogTitle, `${p}/blog/`], [n.title, `${p}/blog/${n.slug}/`]])}`;
  return layout({
    lang, title: n.seo_title ?? n.title, description: n.description ?? n.summary, path: `/blog/${n.slug}/`, body, active: 'blog', alt: n.hasZh, ogType: 'article', og,
    head: `<meta property="article:published_time" content="${n.date}T00:00:00Z">\n<meta property="article:modified_time" content="${n.updated}T00:00:00Z">\n<meta property="article:author" content="https://x.com/${X_HANDLE}">`,
  });
}

const ABOUT = {
  en: () => `<p>IndiePerks collects the credits, startup programs and long-term free tiers that cloud platforms, databases, AI providers and dev tools offer indie developers. Unlike other lists, every entry states:</p>
<ul>
  <li><strong>When it was last checked</strong>: the last day a bot re-read the official page and found no change, or a maintainer reviewed it by hand, and how long the rules have gone unchanged. Anything not checked for ${STALE_DAYS} days is flagged.</li>
  <li><strong>Who can apply</strong>: whether the official page says you can apply on your own. Programs that only take VC or accelerator referrals are not listed.</li>
  <li><strong>What happens when you go over</strong>: the service stops, gets paused, or starts charging.</li>
  <li><strong>What changed</strong>: recent adjustments and shutdowns.</li>
</ul>
<h2>How it stays fresh</h2>
<p>A bot fetches the official page of every entry daily and compares it with the last snapshot. When a page changes, an LLM drafts the update and must quote the official text as evidence; a pull request is opened, and a maintainer reviews it before it's merged. Every week it also scans Hacker News and similar lists for new programs.</p>
<h2 id="maintainer">Who maintains it</h2>
<p>IndiePerks is run by <a href="https://github.com/${X_HANDLE}" rel="me">@${X_HANDLE}</a> on GitHub (<a href="https://x.com/${X_HANDLE}" rel="me">@${X_HANDLE}</a> on X), who started it in December 2026 after a post on X listing credits and free tiers showed how fast this information changes. <a href="/blog/hello-indieperks/">Why I built IndiePerks</a> has the story.</p>
<p>How the data is checked:</p>
<ul>
  <li>Limits and conditions come from the provider's own pages, linked under each entry's sources. When those pages don't say what happens over the limit, the entry says "not stated".</li>
  <li>Changes the bot finds are compared with the official text before they are merged. Pages the bot can't read are marked for manual checks.</li>
  <li>Hands-on notes and problems reported by users are kept apart from the official terms and link to the original post when there is one.</li>
  <li>Blog posts take their numbers from the entries. When a post is corrected, its "Last updated" date changes.</li>
</ul>
<h2>How to contribute</h2>
<ul>
  <li>Found something outdated or wrong: click "Report a change or mistake" on the entry, or <a href="${REPO}/issues/new/choose">open an issue</a>.</li>
  <li>Edit directly: every entry is one YAML file in <code>data/offers/</code>. Edit it and open a PR with the official link and a quote.</li>
  <li>Suggest a new service: <a href="${REPO}/issues/new?template=new-offer.yml">submit it here</a>.</li>
  <li>Applied for something or hit a limit? <a href="${REPO}/issues/new?template=first-hand-note.yml">Share your experience</a>.</li>
  <li>Built a tool for indie developers? Add it to the <a href="/showcase/">community showcase</a>.</li>
</ul>
<p>All the ways to help are on the <a href="/submit/">submit page</a> and in <a href="${REPO}/blob/main/CONTRIBUTING.md">CONTRIBUTING.md</a>.</p>
<h2>Open data</h2>
<p>The full dataset is available as <a href="/data.json">data.json</a> (${offers.length} entries, updated with every change) under the CC BY 4.0 license. Code is MIT licensed. Please credit IndiePerks with a link when you reuse it.</p>
<h2>Contact</h2>
<p>Email <a href="mailto:${CONTACT}">${CONTACT}</a>, or reach out on X at <a href="https://x.com/${X_HANDLE}">@${X_HANDLE}</a>.</p>
<h2>Disclaimer</h2>
<p>Content is summarized from public official pages and is for reference only; the official page always wins. Sponsorships, if any, will be clearly labeled and never affect the data or the ordering.</p>`,
  zh: () => `<p>IndiePerks 收集各家云平台、数据库、AI 平台和开发工具给独立开发者的额度、创业项目和长期免费档。和别的清单不同的是，每一条都写明：</p>
<ul>
  <li><strong>核实日期</strong>：机器人最近一次重读官方页面且没发现变化的日期，或维护者人工核对的日期，以及规则已经多少天没变。超过 ${STALE_DAYS} 天没核实的会标黄。</li>
  <li><strong>申请门槛</strong>：官方页面是否写明可以自己申请。只接受风投或孵化器推荐的项目不收录。</li>
  <li><strong>超额后会怎样</strong>：只停服务、会被暂停，还是会开始扣钱。</li>
  <li><strong>变更记录</strong>：最近改了什么、什么时候下线。</li>
</ul>
<h2>怎么保持更新</h2>
<p>机器人每天抓取每一条的官方页面，和上次的快照比对。页面有变化时，用大模型整理出改动，并附上官方原文作为证据，自动开一个 Pull Request，由维护者人工核对后合并。每周还会扫一遍 Hacker News 和同类清单，把可能的新项目列出来。</p>
<h2 id="maintainer">谁在维护</h2>
<p>IndiePerks 由 GitHub 上的 <a href="https://github.com/${X_HANDLE}" rel="me">@${X_HANDLE}</a>（X 上同名：<a href="https://x.com/${X_HANDLE}" rel="me">@${X_HANDLE}</a>）维护。2026 年 12 月在 X 上发了一篇额度和免费档的整理后，发现这类信息改得太快，于是做成了这个网站，经过见<a href="/zh/blog/hello-indieperks/">《为什么做 IndiePerks》</a>。</p>
<p>数据怎么核对：</p>
<ul>
  <li>额度和条件来自服务商自己的页面，链接列在每个条目的来源里。页面没写超额后会怎样的，条目会注明“页面没写”。</li>
  <li>机器人发现的变化，先对照官方原文，再合并。机器人读不到的页面会标为人工核对。</li>
  <li>实测笔记和用户反馈的坑与官方条款分开放，有原帖的附上链接。</li>
  <li>博客文章的数字取自条目。文章更正后，“更新”日期会跟着改。</li>
</ul>
<h2>怎么贡献</h2>
<ul>
  <li>发现过期或错误：在对应页面点「报告变化或错误」，或者<a href="${REPO}/issues/new/choose">开一个 Issue</a>。</li>
  <li>直接修改：每条数据是 <code>data/offers/</code> 下的一个 YAML 文件，改完开 PR 即可，请附上官方链接和原文。</li>
  <li>推荐新服务：<a href="${REPO}/issues/new?template=new-offer.yml">提交新服务</a>。</li>
  <li>申请过或遇到过限制：<a href="${REPO}/issues/new?template=first-hand-note.yml">分享你的经历</a>。</li>
  <li>做了帮助独立开发者的工具：放进<a href="/zh/showcase/">社区作品</a>。</li>
</ul>
<p>所有参与方式都在<a href="/zh/submit/">提交页面</a>和 <a href="${REPO}/blob/main/CONTRIBUTING.md">CONTRIBUTING.md</a>（英文）里。</p>
<h2>开放数据</h2>
<p>完整数据可以直接下载 <a href="/data.json">data.json</a>（共 ${offers.length} 条，每次变更都会更新），使用 CC BY 4.0 许可证。代码使用 MIT 许可证。引用请注明来自 IndiePerks 并附链接。</p>
<h2>联系</h2>
<p>邮件 <a href="mailto:${CONTACT}">${CONTACT}</a>，或者在 X 上找 <a href="https://x.com/${X_HANDLE}">@${X_HANDLE}</a>。</p>
<h2>声明</h2>
<p>本站内容整理自官方公开页面，仅供参考，以官方页面为准。赞助（如有）不会影响数据内容和排序，并会明确标注。</p>`,
};

function aboutPage(lang) {
  const t = T[lang];
  const p = PREFIX[lang];
  const dataset = ld({
    '@context': 'https://schema.org', '@type': 'Dataset',
    name: lang === 'zh' ? 'IndiePerks：独立开发者云额度和免费档数据集' : 'IndiePerks: cloud credits and free tiers for indie developers',
    description: lang === 'zh'
      ? `独立开发者能申请的云额度、创业项目和长期免费档，共 ${offers.length} 条。每条包含提供方、最高额度、是否能自己申请、是否需要绑卡、超额后的处理方式、官方链接、核实日期和变更记录，每天对照官方页面自动检测。`
      : `Cloud credits, startup programs and long-term free tiers available to indie developers, ${offers.length} entries. Each entry lists the provider, maximum value, whether you can apply on your own, whether a card is required, what happens when you exceed the limit, the official link, the verification date and a changelog. Official pages are checked automatically every day.`,
    url: `${SITE}${p}/about/`,
    license: 'https://creativecommons.org/licenses/by/4.0/',
    isAccessibleForFree: true,
    dateModified: allOffersUpdated,
    creator: { '@type': 'Organization', name: 'IndiePerks', url: `${SITE}/` },
    distribution: [{ '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${SITE}/data.json` }],
  });
  const body = `<h1 class="page-title">${t.aboutTitle}</h1><div class="prose">${ABOUT[lang]()}</div>\n${dataset}`;
  return layout({ lang, title: t.aboutTitle, description: t.aboutDesc, path: '/about/', body, active: 'about' });
}

// ---------- subscribe ----------
const feedUrl = (lang, kind) => `${SITE}${PREFIX[lang]}/${{ all: 'feed', blog: 'blog', changes: 'changes' }[kind]}.xml`;

function emailForm(lang, id) {
  const t = T[lang];
  const form = KIT_FORMS[lang];
  if (!form) return '';
  // Posts straight to Kit's public form endpoint. Works without JS (Kit shows its own confirmation page);
  // site.js upgrades it to an inline message. Kit sends the double opt-in email.
  return `<form class="signup" action="https://app.kit.com/forms/${esc(form)}/subscriptions" method="post" data-kit data-ok="${esc(t.emailOk)}" data-err="${esc(t.emailErr)}">
  <label class="sr" for="${id}">${t.emailLabel}</label>
  <div class="search"><span class="mono" aria-hidden="true">@</span><input id="${id}" type="email" name="email_address" required autocomplete="email" inputmode="email" placeholder="${esc(t.emailPlaceholder)}"></div>
  <button class="btn" type="submit">${t.emailButton}</button>
  <p class="signup-msg mono" role="status" aria-live="polite"></p>
</form>`;
}

function subscribeBox(lang, id = 'sub-email') {
  const t = T[lang];
  const p = PREFIX[lang];
  return `<aside class="subbox reveal" aria-labelledby="${id}-h">
  <h2 class="sec" id="${id}-h"><span class="mono" aria-hidden="true">// </span>${t.subBoxTitle}</h2>
  <p class="muted">${KIT_FORMS[lang] ? t.subBoxText : t.rssText}</p>
  ${emailForm(lang, id)}
  <p class="mono subbox-links"><a href="${feedUrl(lang, 'all')}">rss</a> · <a href="${p}/subscribe/">${t.moreWays}</a></p>
</aside>`;
}

function subscribePage(lang) {
  const t = T[lang];
  const email = KIT_FORMS[lang] ? `<section class="subsec reveal">
  <h2 class="sec"><span class="mono" aria-hidden="true">01 </span>${t.emailTitle}</h2>
  <p class="muted">${t.emailText}</p>
  ${emailForm(lang, 'page-email')}
</section>` : '';
  const feeds = ['all', 'blog', 'changes'].map((k) => `<li>
    <div><b>${t.feeds[k][0]}</b><span class="muted">${t.feeds[k][1]}</span></div>
    <code>${feedUrl(lang, k)}</code>
    <span class="feed-actions"><button type="button" class="chip" data-copy="${feedUrl(lang, k)}" data-copied="${esc(t.copied)}">#${t.copyFeed}</button><a class="chip" href="${feedUrl(lang, k)}">#rss</a></span>
  </li>`).join('');
  const body = `<h1 class="page-title">${t.subTitle}</h1>
<p class="lede">${t.subLede}</p>
${email}
<section class="subsec reveal">
  <h2 class="sec"><span class="mono" aria-hidden="true">${email ? '02' : '01'} </span>${t.rssTitle}</h2>
  <p class="muted">${t.rssText}</p>
  <ul class="feeds">${feeds}</ul>
</section>
<section class="subsec reveal">
  <h2 class="sec"><span class="mono" aria-hidden="true">${email ? '03' : '02'} </span>${t.favTitle}</h2>
  <p class="muted">${t.favText}</p>
  <p><a class="btn ghost" href="${GOOGLE_FAVORITE}" rel="noopener">${t.favButton}</a></p>
</section>
${listPageLd(lang, 'WebPage', t.subTitle, t.subDesc, '/subscribe/')}`;
  return layout({ lang, title: t.subTitle, description: t.subDesc, path: '/subscribe/', body, active: 'subscribe' });
}

// ---------- application guide pages ----------
const APPLY = {
  en: {
    title: 'Application guides for startup credit programs', short: 'Application guides',
    desc: 'How to apply for AWS Activate, Google for Startups and Microsoft for Startups: official requirements, steps, and rejection reasons founders reported.',
    lede: 'Step-by-step guides for the big credit programs. Each one separates what the official page requires from the pitfalls founders have reported in public, with a link to every report.',
    note: 'Requirements come from the official pages. Pitfalls are community reports, linked to where they were posted: patterns to check, not official rules.',
    back: '← all application guides', entry: 'Entry with current terms', updated: 'updated', share: 'Applied recently? Share what happened →',
  },
  zh: {
    title: '创业额度申请攻略', short: '申请攻略',
    desc: 'AWS Activate、Google for Startups、微软创业计划怎么申请：官方条件、申请步骤，以及创始人公开反馈过的被拒原因和坑。',
    lede: '大额度创业项目的一步步申请攻略。每篇都把官方页面写的条件，和创始人公开反馈过的坑分开写，每条反馈都附原帖链接。',
    note: '条件来自官方页面。踩坑部分是社区反馈，附原帖链接：可以拿来对照检查，但不是官方规则。',
    back: '← 所有申请攻略', entry: '查看条目和最新条款', updated: '更新于', share: '最近申请过？分享你的经历 →',
  },
};

function applyPage(g, lang) {
  const a = APPLY[lang];
  const p = PREFIX[lang];
  const d = g[lang];
  const o = byId(g.slug);
  const t = T[lang];
  const url = `${SITE}${p}/apply/${g.slug}/`;
  const og = ogImage(`/og/${lang === 'zh' ? 'zh/' : ''}apply/${g.slug}.png`, {
    lang, title: d.title, sub: d.summary, kicker: lang === 'zh' ? '#申请攻略' : '#apply-guide', tags: [`#${o.provider}`, d.updated],
  });
  const body = `<p class="crumbs mono"><a href="${p}/apply/">~/apply</a> / <b>${esc(g.slug)}</b></p>
<article class="prose">
  <h1 class="page-title">${esc(d.title)}</h1>
  <p class="mono muted">${a.updated} <time datetime="${d.updated}">${d.updated}</time> · <a href="${p}/o/${o.id}/">${esc(a.entry)}</a></p>
  ${d.html}
</article>
<div class="share" aria-label="share">${xShareButton(url, d.title, lang)}</div>
<p class="actions"><a class="btn ghost" href="${p}/o/${o.id}/">${esc(view(o, lang).name)} →</a><a class="btn ghost" href="${p}/apply/">${a.back}</a></p>
${ld({ '@context': 'https://schema.org', '@type': 'Article', headline: d.title, description: d.summary, inLanguage: HTML_LANG[lang], datePublished: `${d.published}T00:00:00Z`, dateModified: `${d.updated}T00:00:00Z`, author: [{ '@type': 'Organization', name: 'IndiePerks', url: `${SITE}/` }], publisher: { '@type': 'Organization', name: 'IndiePerks', url: `${SITE}/`, logo: { '@type': 'ImageObject', url: `${SITE}/apple-touch-icon.png` } }, image: [`${SITE}${og}`], mainEntityOfPage: url })}
${breadcrumbs([[t.home, `${p}/`], [a.short, `${p}/apply/`], [d.title, `${p}/apply/${g.slug}/`]])}`;
  return layout({ lang, title: d.title, description: d.summary, path: `/apply/${g.slug}/`, body, active: 'perks', ogType: 'article', og });
}

function applyIndex(lang) {
  const a = APPLY[lang];
  const p = PREFIX[lang];
  const body = `<h1 class="page-title">${a.title}</h1>
<p class="lede">${a.lede}</p>
<ul class="related">${applyGuides.map((g) => `<li><a href="${p}/apply/${g.slug}/">${esc(g[lang].title)}</a><span class="muted">${esc(g[lang].summary)}</span></li>`).join('')}</ul>
<p class="muted">${a.note}</p>
<p><a class="btn ghost" href="${REPO}/issues/new?template=first-hand-note.yml" rel="noopener">${a.share}</a></p>
${listPageLd(lang, 'CollectionPage', a.short, a.desc, '/apply/')}`;
  return layout({ lang, title: a.title, description: a.desc, path: '/apply/', body, active: 'perks' });
}

// ---------- submit ----------
// How to send a new perk, a correction, a first-hand note or a showcase entry. Everything goes through the public repo.
const SUBMIT_UPDATED = '2026-12-27'; // bump when the submit or showcase page text changes (sitemap lastmod)
const issueForm = (template) => `${REPO}/issues/new?template=${template}.yml`;
const CONTRIB = `${REPO}/blob/main/CONTRIBUTING.md`;
const SUBMIT = {
  en: {
    title: 'Submit a perk', desc: 'Suggest a startup credit, free tier or other help for indie developers, report an outdated entry, or share what happened when you applied.',
    lede: 'IndiePerks is open source and the data lives in a public GitHub repository. Anyone can suggest an entry or a fix; a maintainer checks it against the official page before it goes live.',
    ways: [
      ['new-offer', 'Suggest a new perk', 'Startup credits, a long-term free tier, or non-cash help such as an accelerator, free legal or accounting help, incorporation or payments. Fill in a short form with the official link.'],
      ['report-change', 'Report a change or mistake', 'An amount changed, a program ended, a link broke, or something on a page is wrong. Every entry also has this button at the bottom.'],
      ['first-hand-note', 'Share your experience', 'You applied or used it. Approved, rejected, asked for something unexpected, hit a surprise limit: accepted notes appear on the entry under "Hands-on notes".'],
    ],
    formBtn: (h) => `${h.toLowerCase()} ↗`,
    prTitle: 'Edit the data yourself', prText: 'Each entry is one YAML file in <code>data/offers/</code>. Fork the repo, edit or add a file, and open a pull request. CI validates the format; <a href="' + CONTRIB + '">CONTRIBUTING.md</a> explains every field.',
    showTitle: 'Built something for indie developers?', showText: 'List it in the <a href="/showcase/">community showcase</a>: open a pull request with one small YAML file. It needs a free plan or a discount for indie developers.',
    rulesTitle: 'What we accept',
    rules: ['Amounts, eligibility and limits come from the provider\'s official page, linked and quoted. Blog posts and AI answers are not a source.', 'First-hand notes are your own experience, never copied or generated.', 'No referral or affiliate links.', 'Issues and pull requests are public: leave out account IDs, invoices and anything private.'],
    noGh: 'No GitHub account? Email',
  },
  zh: {
    title: '提交优惠', desc: '推荐独立开发者能用的创业额度、免费档或非现金帮助，报告过期条目，或者分享你的申请经历。所有提交都在 GitHub 上公开。',
    lede: 'IndiePerks 是开源项目，数据都放在公开的 GitHub 仓库里。任何人都可以推荐条目或提交修正，维护者对照官方页面核实后才会上线。',
    ways: [
      ['new-offer', '推荐新优惠', '创业额度、长期免费档，或者非现金帮助，比如加速器、免费法律和财税咨询、公司注册、收款。填一个简单的表单，附上官方链接。'],
      ['report-change', '报告变化或错误', '额度变了、项目下线了、链接失效了，或者页面上有写错的地方。每个条目页面底部也有这个按钮。'],
      ['first-hand-note', '分享你的经历', '你申请过或用过。通过了、被拒了、被要求补材料、遇到意料之外的限制：采纳后会显示在条目的「实测笔记」里。'],
    ],
    formBtn: (h) => `${h} ↗`,
    prTitle: '自己改数据', prText: '每个条目是 <code>data/offers/</code> 下的一个 YAML 文件。Fork 仓库，修改或新增文件，然后开 Pull Request。CI 会自动校验格式，每个字段的含义见 <a href="' + CONTRIB + '">CONTRIBUTING.md</a>（英文）。',
    showTitle: '你做了帮助独立开发者的产品？', showText: '可以放进<a href="/zh/showcase/">社区作品</a>：开一个 Pull Request，加一个很短的 YAML 文件就行。要求有免费档，或者给独立开发者的折扣。',
    rulesTitle: '提交规则',
    rules: ['额度、申请条件和限制必须来自官方页面，附链接和原文。博客文章和 AI 回答不算来源。', '实测笔记必须是你自己的经历，不能转抄或生成。', '不接受推荐链接和返佣链接。', 'Issue 和 Pull Request 都是公开的，不要贴账号 ID、发票等隐私信息。'],
    noGh: '没有 GitHub 账号？发邮件到',
  },
};

function submitPage(lang) {
  const s = SUBMIT[lang];
  const sec = (n, title, inner) => `<section class="subsec reveal"><h2 class="sec"><span class="mono" aria-hidden="true">${n} </span>${title}</h2>${inner}</section>`;
  const body = `<h1 class="page-title">${s.title}</h1>
<p class="lede">${s.lede}</p>
${s.ways.map(([tpl, h, text], i) => sec(`0${i + 1}`, h, `<p class="muted">${text}</p><p><a class="btn${i ? ' ghost' : ''}" href="${issueForm(tpl)}" rel="noopener">${s.formBtn(h)}</a></p>`)).join('\n')}
${sec('04', s.prTitle, `<p class="muted">${s.prText}</p>`)}
${sec('05', s.showTitle, `<p class="muted">${s.showText}</p>`)}
${sec('//', s.rulesTitle, `<ul class="rules">${s.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul><p class="muted">${s.noGh} <a href="mailto:${CONTACT}">${CONTACT}</a>${lang === 'zh' ? '。' : '.'}</p>`)}
${listPageLd(lang, 'WebPage', s.title, s.desc, '/submit/')}`;
  return layout({ lang, title: s.title, description: s.desc, path: '/submit/', body, active: 'submit' });
}

// ---------- community showcase ----------
// Editor picks always come first (home band and /showcase/), then newest, then by name.
const showcaseOrder = (items) => [...items].sort((a, b) => Number(b.editor_pick) - Number(a.editor_pick) || b.added.localeCompare(a.added) || a.name.localeCompare(b.name));
const SHOWCASE = {
  en: {
    title: 'Tools made by indie developers, for indie developers', short: 'Community showcase',
    desc: 'Tools made by indie developers for indie developers, each with a free plan or an indie discount. Submitted by their makers or curated from public pages.',
    lede: 'Products that indie developers built to help other indie developers. Every entry has a free plan or a discount for indie developers.',
    curatedNote: 'Some entries are submitted by their makers; others are added by the maintainer from the maker’s public pages and marked #curated. Makers can claim, edit or remove their listing anytime.',
    notice: '<b>Community-submitted and curated.</b> These are not perks we verify: descriptions come from the makers or, for #curated entries, from the makers’ public pages, and we do not verify their claims. A bot checks daily that each product is still online and whether its public pages changed. We do not vouch for the products either, except those marked #editor-pick, which a maintainer has used. Products made by the maintainer’s own company are marked #maintainer-made. They are kept separate from the perks lists and data.json.',
    curated: '#curated', curatedTitle: 'Added by the maintainer from the maker’s public pages. The maker can claim, edit or remove it.', anchor: (n) => `Link to ${n} on this page`,
    claimTitle: 'Claim, edit or remove a listing', claim: 'Is your product marked #curated? Open an issue or email <a href="mailto:' + CONTACT + '">' + CONTACT + '</a> and we will add your GitHub handle, so you can edit the entry yourself, or take it down. If the entry already shows your handle, edit its file in <code>data/showcase/</code> with a pull request. <a href="' + CONTRIB + '#claim-edit-or-remove-a-listing">Details →</a>',
    badgeTitle: 'Badge for your site or README', badgeText: 'Listed here? Link back to your product’s page with this badge. Replace <code>your-id</code> with your entry’s id: click “share →” on your card, and it is the last part of that page’s address.', badgeMd: 'copy Markdown', badgeHtml: 'copy HTML', copied: 'copied ✓',
    free: 'free plan', offer: 'indie offer', pick: '#editor-pick', pickTitle: 'A maintainer has used this tool and vouches for it', own: '#maintainer-made', ownTitle: "Disclosure: this product is made by the IndiePerks maintainer's company", os: 'open source', by: 'by', code: 'code ↗', share: 'share', shareLabel: (n) => `Share page for ${n}`,
    visit: (n) => `Visit ${n} ↗`, all: '← all showcase products', maker: 'maker', source: 'source code', added: 'added', category: 'category', image: 'share image', imageAlt: (n) => `Share image for ${n}`, download: 'download image',
    empty: '// no entries yet. Built something that helps indie developers? Be the first.',
    addTitle: 'Add your tool', add: 'Open a pull request that adds one file to <code>data/showcase/</code>. A maintainer reviews it against the rules below. <a href="' + CONTRIB + '#community-showcase">How to submit →</a>',
    rules: ['It helps indie developers build, launch, sell or run a product.', 'It is live and usable today, not a waitlist or a landing page.', 'It has a free plan, or a clear discount for indie developers.', 'You are the maker, and you submit it yourself. Several products are fine, one pull request each. (Only the maintainer adds #curated entries.)', 'Plain description, no superlatives, no referral or tracking links.'],
    rulesTitle: 'What gets in',
  },
  zh: {
    title: '独立开发者做给独立开发者的工具', short: '社区作品',
    desc: '独立开发者做的、能帮其他独立开发者开发、上线和运营产品的工具。每个都有免费档或独立开发者折扣，由作者提交或维护者根据公开页面收录。',
    lede: '独立开发者做的、帮助其他独立开发者的产品。每一条都有免费档，或者给独立开发者的折扣。',
    curatedNote: '部分条目由作者本人提交，也有一些由维护者根据作者公开页面代为收录，标为 #编辑收录。作者可随时认领、修改或要求移除。',
    notice: '<b>社区提交和编辑收录。</b>这些不是我们核实的优惠：介绍由作者提供，标 #编辑收录 的条目来自作者的公开页面，我们不核实其中的说法，只是每天由程序检查产品是否还在线、公开页面有没有变化。我们也不为产品背书，标了 #编辑推荐 的除外，那些是维护者用过的。维护者自己公司的产品会标 #维护者自家产品。它们和优惠清单、data.json 分开存放。',
    curated: '#编辑收录', curatedTitle: '由维护者根据作者公开页面收录。作者可以认领、修改或要求移除。', anchor: (n) => `本页 ${n} 的链接`,
    claimTitle: '认领、修改或移除条目', claim: '你的产品标了 #编辑收录？开一个 Issue 或发邮件到 <a href="mailto:' + CONTACT + '">' + CONTACT + '</a>，我们会加上你的 GitHub 账号，之后你可以自己修改条目，也可以要求下架。条目上已经显示你的账号的话，直接开 Pull Request 修改 <code>data/showcase/</code> 下对应的文件。<a href="' + CONTRIB + '#claim-edit-or-remove-a-listing">详细说明（英文）→</a>',
    badgeTitle: '放在网站或 README 里的徽章', badgeText: '已经收录在这里？可以用这个徽章链接回你的产品页。把 <code>your-id</code> 换成你的条目 id：点卡片上的“分享 →”，打开的网址里最后一段就是。', badgeMd: '复制 Markdown', badgeHtml: '复制 HTML', copied: '已复制 ✓',
    free: '免费档', offer: '独立开发者优惠', pick: '#编辑推荐', pickTitle: '维护者用过并认可这个工具', own: '#维护者自家产品', ownTitle: '声明：这是 IndiePerks 维护者公司的产品', os: '开源', by: '作者', code: '源码 ↗', share: '分享', shareLabel: (n) => `${n} 的分享页`,
    visit: (n) => `访问 ${n} ↗`, all: '← 所有社区作品', maker: '作者', source: '源码', added: '收录于', category: '分类', image: '分享图', imageAlt: (n) => `${n} 的分享图`, download: '下载图片',
    empty: '// 还没有作品。做了帮助独立开发者的工具？欢迎成为第一个。',
    addTitle: '提交你的工具', add: '开一个 Pull Request，在 <code>data/showcase/</code> 下加一个文件。维护者会按下面的规则审核。<a href="' + CONTRIB + '#community-showcase">提交方法（英文）→</a>',
    rules: ['能帮独立开发者开发、上线、收款或运营产品。', '现在就能用，不是等候名单或只有落地页。', '有免费档，或者明确的独立开发者折扣。', '你是作者本人并亲自提交。可以提交多个产品，每个产品单独开一个 Pull Request。（#编辑收录 条目只由维护者添加。）', '介绍平实，不用夸张形容词，不带推荐链接或跟踪参数。'],
    rulesTitle: '收录标准',
  },
};

// What an indie developer gets, as [label, text] pairs: the free plan first, then the indie offer.
const showcasePerks = (x, lang) => {
  const s = SHOWCASE[lang];
  const zh = lang === 'zh';
  return [x.free_plan && [s.free, zh ? x.free_plan_zh ?? x.free_plan : x.free_plan], x.indie_offer && [s.offer, zh ? x.indie_offer_zh ?? x.indie_offer : x.indie_offer]].filter(Boolean);
};
const showcaseSummary = (x, lang) => (lang === 'zh' ? x.summary_zh ?? x.summary : x.summary);
const showcaseTags = (x, s) => `${x.editor_pick ? `<span class="tag good" title="${s.pickTitle}">${s.pick}</span>` : ''}${x.maker && MAINTAINERS.includes(x.maker) ? `<span class="tag warn" title="${s.ownTitle}">${s.own}</span>` : ''}${x.curated ? `<span class="tag mono" title="${s.curatedTitle}">${s.curated}</span>` : '<span class="tag mono">#community</span>'}`;

function showcaseCard(x, i, lang) {
  const s = SHOWCASE[lang];
  const perk = showcasePerks(x, lang);
  // id="<entry id>" so /showcase/#<id> lands on the card (linked from outreach emails and badges copied before product pages existed)
  return `<article class="card show reveal" id="${esc(x.id)}" style="--i:${i % 12}">
  <div class="card-head"><span class="cat mono">${esc(SHOWCASE_CATEGORIES[x.category][lang])}</span><span class="tags">${showcaseTags(x, s)}</span></div>
  <h2><a href="${esc(x.url)}" rel="${x.editor_pick ? 'noopener' : 'noopener ugc'}">${esc(x.name)}</a> <a class="anchor mono" href="#${esc(x.id)}" aria-label="${esc(s.anchor(x.name))}" title="${esc(s.anchor(x.name))}">#</a></h2>
  <p class="summary">${esc(showcaseSummary(x, lang))}</p>
  <ul class="perks">${perk.map(([k, v]) => `<li><span class="mono good-text">${k}</span> ${esc(v)}</li>`).join('')}</ul>
  <div class="meta mono">${x.maker ? `<a class="by" href="https://github.com/${esc(x.maker)}" rel="noopener ugc">${s.by} @${esc(x.maker)}</a>` : ''}${x.open_source ? `<a href="${esc(x.repo)}" rel="noopener ugc">${s.os} · ${s.code}</a>` : ''}<a class="to-share" href="${PREFIX[lang]}/showcase/${esc(x.id)}/" aria-label="${esc(s.shareLabel(x.name))}">${s.share} →</a></div>
</article>`;
}

// One page per product, so that a shared link shows that product's own image (an #id on /showcase/ can't have one).
// It repeats the card and little else, so it is noindex and left out of the sitemap: /showcase/ is the page to rank.
function showcaseProductPage(x, lang) {
  const s = SHOWCASE[lang];
  const p = PREFIX[lang];
  const path = `/showcase/${x.id}/`;
  const summary = showcaseSummary(x, lang);
  const perks = showcasePerks(x, lang);
  const own = x.maker && MAINTAINERS.includes(x.maker);
  const og = ogImage(`/og/${lang === 'zh' ? 'zh/' : ''}showcase/${x.id}.png`, {
    lang, title: x.name, sub: summary, tile: true, perk: perks[0],
    kicker: `${lang === 'zh' ? '#社区作品' : '#showcase'}${x.curated ? ` ${s.curated}` : ''}`,
    // GitHub handles go up to 39 characters; the bottom row has room for about 20
    tags: [`#${SHOWCASE_CATEGORIES[x.category][lang]}`, ...(own ? [s.own] : x.maker ? [`${s.by} @${x.maker.length > 20 ? `${x.maker.slice(0, 19)}…` : x.maker}`] : [])],
  });
  const rel = x.editor_pick ? 'noopener' : 'noopener ugc';
  const body = `<p class="crumbs mono"><a href="${p}/showcase/">~/showcase</a> / <b>${esc(x.id)}</b></p>
<h1 class="page-title">${esc(x.name)}</h1>
<p class="lede">${esc(summary)}</p>
<div class="tags">${showcaseTags(x, s)}</div>
<dl class="facts mono product">
  ${perks.map(([k, v]) => `<dt>${k}</dt><dd class="hl">${esc(v)}</dd>`).join('')}
  <dt>${s.category}</dt><dd>${esc(SHOWCASE_CATEGORIES[x.category][lang])}</dd>
  ${x.maker ? `<dt>${s.maker}</dt><dd><a href="https://github.com/${esc(x.maker)}" rel="noopener ugc">@${esc(x.maker)}</a></dd>` : ''}
  ${x.repo ? `<dt>${s.source}</dt><dd><a href="${esc(x.repo)}" rel="noopener ugc">${esc(x.repo)}</a></dd>` : ''}
  <dt>${s.added}</dt><dd><time datetime="${x.added}">${x.added}</time></dd>
</dl>
<p class="actions"><a class="btn" href="${esc(x.url)}" rel="${rel}">${esc(s.visit(x.name))}</a><a class="btn ghost" href="${p}/showcase/">${s.all}</a></p>
${shareRow(`${SITE}${p}${path}`, `${x.name}: ${summary}`, lang)}
<figure class="share-image"><img src="${og}" alt="${esc(s.imageAlt(x.name))}" width="1200" height="630" loading="lazy"><figcaption class="mono small"><span class="muted">${s.image}</span> <a href="${og}" download="${esc(x.id)}-indieperks.png">${s.download} ↓</a></figcaption></figure>
<p class="notice">${s.notice}</p>`;
  return layout({ lang, title: x.name, description: summary, path, body, active: 'showcase', noindex: true, og });
}

// "Listed on IndiePerks" badge (src/public/badge/listed-on-indieperks.svg) with copy-ready snippets. The link
// carries a your-id placeholder for the maker to replace with their entry id, so the badge opens the product's own page.
const LISTED_BADGE = '/badge/listed-on-indieperks.svg';
const LISTED_BADGE_SIZE = (() => { const svg = readFileSync(join(ROOT, 'src', 'public', LISTED_BADGE)); return { w: Number(String(svg).match(/width="(\d+)"/)[1]), h: Number(String(svg).match(/height="(\d+)"/)[1]) }; })();
function showcaseBadge(lang) {
  const s = SHOWCASE[lang];
  const href = `${SITE}${PREFIX[lang]}/showcase/your-id/`;
  const md = `[![Listed on IndiePerks](${SITE}${LISTED_BADGE})](${href})`;
  const html = `<a href="${href}"><img src="${SITE}${LISTED_BADGE}" alt="Listed on IndiePerks" width="${LISTED_BADGE_SIZE.w}" height="${LISTED_BADGE_SIZE.h}"></a>`;
  return `<details class="embed" id="badge"><summary class="mono small">${s.badgeTitle}</summary>
<p class="muted">${s.badgeText}</p>
<p><img src="${LISTED_BADGE}" alt="Listed on IndiePerks" width="${LISTED_BADGE_SIZE.w}" height="${LISTED_BADGE_SIZE.h}" loading="lazy"></p>
<code class="snippet">${esc(md)}</code>
<p><button type="button" class="chip" data-copy="${esc(md)}" data-copied="${esc(s.copied)}">#${s.badgeMd}</button></p>
<code class="snippet">${esc(html)}</code>
<p><button type="button" class="chip" data-copy="${esc(html)}" data-copied="${esc(s.copied)}">#${s.badgeHtml}</button></p>
</details>`;
}

function showcasePage(lang) {
  const s = SHOWCASE[lang];
  const items = showcaseOrder(showcase.items);
  const body = `<h1 class="page-title">${s.title}</h1>
<p class="lede">${s.lede}</p>
<p class="lede">${s.curatedNote}</p>
<p class="notice">${s.notice}</p>
${items.length ? `<div class="grid">${items.map((x, i) => showcaseCard(x, i, lang)).join('\n')}</div>` : `<p class="muted mono">${s.empty}</p>`}
<section class="subsec reveal"><h2 class="sec"><span class="mono" aria-hidden="true">// </span>${s.addTitle}</h2><p class="muted">${s.add}</p>
<h3>${s.rulesTitle}</h3><ul class="rules">${s.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
<h3 id="claim">${s.claimTitle}</h3><p class="muted">${s.claim}</p>
${showcaseBadge(lang)}</section>
${items.length ? listPageLd(lang, 'CollectionPage', s.short, s.desc, '/showcase/') : ''}`;
  // An empty page has nothing worth indexing; it starts being indexed with the first entry.
  return layout({ lang, title: s.short, description: s.desc, path: '/showcase/', body, active: 'showcase', noindex: !items.length });
}

// Feeds carry a CSS stylesheet plus a few XHTML elements (namespace h:) so that opening one in a browser shows a
// readable "this is a feed, here's how to subscribe" page instead of a raw XML tree. Chrome removed XSLT in 2026,
// so CSS is the way that works in every browser. Feed readers ignore the h: elements.
const FEED_INTRO = {
  en: {
    kicker: 'rss feed', what: 'This is an RSS feed. Paste its address into a feed reader and new items show up there automatically. Nothing to install on this page, and you can unsubscribe any time.',
    address: 'Feed address', open: 'Subscribe in', all: 'All ways to subscribe (incl. monthly email)', site: 'Back to IndiePerks', read: 'read', latest: 'Latest items',
  },
  zh: {
    kicker: 'rss 订阅源', what: '这是一个 RSS 订阅源。把下面的地址粘贴到 RSS 阅读器里，有新内容会自动推送给你。这个页面不用装任何东西，随时可以取消订阅。',
    address: '订阅地址', open: '一键订阅：', all: '所有订阅方式（包括每月邮件）', site: '返回 IndiePerks', read: '阅读', latest: '最新内容',
  },
};

function rss({ title, link, self, description, lang, items }) {
  const f = FEED_INTRO[lang];
  const u = encodeURIComponent(self);
  return `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/css" href="${asset('rss.css')}"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:h="http://www.w3.org/1999/xhtml"><channel>
<h:div class="intro" lang="${HTML_LANG[lang]}">
  <h:p class="kicker">$ ${f.kicker}</h:p>
  <h:p class="what">${esc(f.what)}</h:p>
  <h:p class="label">${f.address}</h:p>
  <h:p class="url">${self}</h:p>
  <h:p class="actions">${f.open} <h:a href="https://feedly.com/i/subscription/feed/${u}">Feedly</h:a> <h:a href="https://www.inoreader.com/?add_feed=${u}">Inoreader</h:a></h:p>
  <h:p class="links"><h:a href="${SITE}${PREFIX[lang]}/subscribe/">${f.all} →</h:a> <h:a href="${SITE}${PREFIX[lang]}/">${f.site}</h:a></h:p>
  <h:p class="latest">// ${f.latest}</h:p>
</h:div>
<title>${esc(title)}</title>
<link>${link}</link>
<atom:link href="${self}" rel="self" type="application/rss+xml"/>
<description>${esc(description)}</description>
<language>${HTML_LANG[lang]}</language>
${items.map((i) => `<item>
  <title>${esc(i.title)}</title>
  <link>${i.link}</link>
  <guid isPermaLink="${i.guid ? 'false' : 'true'}">${esc(i.guid || i.link)}</guid>
  <pubDate>${new Date(`${i.date}T00:00:00Z`).toUTCString()}</pubDate>${i.category ? `\n  <category>${esc(i.category)}</category>` : ''}
  <description>${esc(i.description)}</description>
  <h:p class="meta">${i.date}${i.category ? ` · #${esc(i.category)}` : ''} · <h:a href="${i.link}">${f.read} →</h:a></h:p>
</item>`).join('\n')}
</channel></rss>`;
}

function write(path, content) {
  const file = join(DIST, path);
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, content);
}

// ---------- build ----------
rmSync(DIST, { recursive: true, force: true });
if (existsSync(join(ROOT, 'src', 'public'))) cpSync(join(ROOT, 'src', 'public'), DIST, { recursive: true });

// Every indexable page: path, the languages it exists in, and its lastmod date.
const pages = [
  { path: '/', langs: LANGS, lastmod: allOffersUpdated },
  { path: '/changes/', langs: LANGS, lastmod: allOffersUpdated },
  { path: '/subscribe/', langs: LANGS, lastmod: SUBSCRIBE_UPDATED },
  { path: '/submit/', langs: LANGS, lastmod: SUBMIT_UPDATED },
  ...(applyGuides.length ? [{ path: '/apply/', langs: LANGS, lastmod: maxDate(applyGuides.flatMap((g) => [g.en.updated, g.zh.updated])) }] : []),
  ...applyGuides.map((g) => ({ path: `/apply/${g.slug}/`, langs: LANGS, lastmod: maxDate([g.en.updated, g.zh.updated]) })),
  ...(showcase.items.length ? [{ path: '/showcase/', langs: LANGS, lastmod: maxDate([SUBMIT_UPDATED, ...showcase.items.map((x) => x.added)]) }] : []),
  { path: '/about/', langs: LANGS, lastmod: maxDate([ABOUT_UPDATED, allOffersUpdated]) },
  { path: '/blog/', langs: LANGS, lastmod: maxDate([...posts.en, ...posts.zh].map((n) => n.updated)) },
  ...posts.en.map((n) => ({ path: `/blog/${n.slug}/`, langs: n.hasZh ? LANGS : ['en'], lastmod: maxDate([n.updated, posts.zh.find((z) => z.slug === n.slug)?.updated]) })),
  ...Object.keys(GUIDES).map((g) => ({ path: `/${g}/`, langs: LANGS, lastmod: maxDate(offers.filter((o) => o.kind === GUIDES[g].kind).map(offerUpdated)) })),
  { path: '/discontinued/', langs: LANGS, lastmod: maxDate(discontinued().map(offerUpdated)) ?? allOffersUpdated },
  ...Object.keys(LISTS).map((k) => ({ path: `/${k}/`, langs: LANGS, lastmod: maxDate(offers.filter(LISTS[k].filter).map(offerUpdated)) })),
  { path: '/alternatives/', langs: LANGS, lastmod: maxDate(Object.keys(ALTERNATIVES).map(byId).flatMap((o) => [o, ...alternativesOf(o)]).map(offerUpdated)) },
  ...Object.keys(ALTERNATIVES).map(byId).map((o) => ({ path: `/alternatives/${o.id}/`, langs: LANGS, lastmod: maxDate([o, ...alternativesOf(o)].map(offerUpdated)) })),
  ...PAGE_CATS.map((c) => ({ path: `/c/${c}/`, langs: LANGS, lastmod: maxDate(offers.filter((o) => o.category === c).map(offerUpdated)) })),
  ...offers.map((o) => ({ path: `/o/${o.id}/`, langs: LANGS, lastmod: offerUpdated(o) })),
];

for (const lang of LANGS) {
  const p = PREFIX[lang].slice(1);
  const at = (rel) => (p ? `${p}/${rel}` : rel);
  write(at('index.html'), indexPage(lang));
  write(at('changes/index.html'), changesPage(lang));
  write(at('about/index.html'), aboutPage(lang));
  write(at('blog/index.html'), blogIndex(lang));
  for (const n of posts[lang]) if (lang === 'en' || n.hasZh) write(at(`blog/${n.slug}/index.html`), postPage(n, lang));
  for (const c of PAGE_CATS) write(at(`c/${c}/index.html`), categoryPage(c, lang));
  for (const g of Object.keys(GUIDES)) write(at(`${g}/index.html`), guidePage(g, lang));
  for (const k of Object.keys(LISTS)) write(at(`${k}/index.html`), listPage(k, lang));
  write(at('discontinued/index.html'), discontinuedPage(lang));
  write(at('alternatives/index.html'), alternativesIndex(lang));
  for (const id of Object.keys(ALTERNATIVES)) write(at(`alternatives/${id}/index.html`), alternativesPage(byId(id), lang));
  for (const o of offers) write(at(`o/${o.id}/index.html`), offerPage(o, lang));
  write(at('subscribe/index.html'), subscribePage(lang));
  write(at('submit/index.html'), submitPage(lang));
  if (applyGuides.length) write(at('apply/index.html'), applyIndex(lang));
  for (const g of applyGuides) write(at(`apply/${g.slug}/index.html`), applyPage(g, lang));
  write(at('showcase/index.html'), showcasePage(lang));
  for (const x of showcase.items) write(at(`showcase/${x.id}/index.html`), showcaseProductPage(x, lang));
  // RSS: changes (one item per data change), blog, and both together (the one we promote)
  const changeItems = allChanges(lang).slice(0, 50).map((c) => ({ title: `${c.offer.name}: ${c.note}`, link: `${SITE}${PREFIX[lang]}/o/${c.offer.id}/`, guid: `${lang}-${c.offer.id}-${c.date}-${c.note.slice(0, 20)}`, date: c.date, description: c.note, category: lang === 'zh' ? '变更' : 'change' }));
  const postItems = posts[lang].map((n) => ({ title: n.title, link: `${SITE}${postUrl(n, lang)}`, date: n.date, description: n.summary, category: lang === 'zh' ? '博客' : 'blog' }));
  write(at('changes.xml'), rss({
    title: T[lang].rssChanges, link: `${SITE}${PREFIX[lang]}/changes/`, self: feedUrl(lang, 'changes'), description: T[lang].changesDesc, lang, items: changeItems,
  }));
  write(at('blog.xml'), rss({
    title: T[lang].rssBlog, link: `${SITE}${PREFIX[lang]}/blog/`, self: feedUrl(lang, 'blog'), description: T[lang].blogDesc, lang, items: postItems,
  }));
  write(at('feed.xml'), rss({
    title: T[lang].rssAll, link: `${SITE}${PREFIX[lang]}/`, self: feedUrl(lang, 'all'), description: T[lang].subDesc, lang,
    items: [...postItems, ...changeItems].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60),
  }));
  write(at('404.html'), layout({ lang, title: '404', description: T[lang].notFoundDesc, path: '/404', alt: false, noindex: true, body: `<section class="hero"><p class="term mono"><span class="prompt">$</span> cd this-page</p><h1>404<br><em>${T[lang].notFound}</em></h1><p><a class="btn" href="${PREFIX[lang]}/">${T[lang].backHome}</a></p></section>` }));
}

// Raw Markdown (absolute links) and the dev.to manifest, for the Worker's cross-posting job
for (const n of posts.en) write(`blog/${n.slug}/index.md`, n.markdown.replace(/\]\((\/[^)]*)\)/g, `](${SITE}$1)`));
write('devto.json', JSON.stringify(posts.en.filter((n) => n.devto).map((n) => ({
  slug: n.slug, title: n.title, description: n.summary || '', tags: (n.devto_tags || []).slice(0, 4),
  canonical_url: `${SITE}/blog/${n.slug}/`, markdown_path: `/blog/${n.slug}/index.md`,
})), null, 2));

// Monthly email: posts with `newsletter: true` become Kit broadcasts, sent by the Worker cron (one per language,
// to the subscribers of that language's form). The HTML is a full email in the site's style (scripts/email.mjs)
// with the post and the data changes from the month before it. Links are absolute so they work in an inbox.
const absLinks = (html) => html.replace(/(href|src)="\/(?!\/)/g, `$1="${SITE}/`);
function emailFor(n, lang) {
  const since = new Date(Date.parse(`${n.date}T00:00:00Z`) - 31 * 86400000).toISOString().slice(0, 10);
  const changes = allChanges(lang).filter((c) => c.date >= since && c.date <= n.date).slice(0, 8)
    .map((c) => ({ date: c.date, name: c.offer.name, note: c.note, url: `${SITE}${PREFIX[lang]}/o/${c.offer.id}/` }));
  const url = `${SITE}${postUrl(n, lang)}`;
  return { url, html: renderEmail({ lang, title: n.title, preview: n.summary, date: n.date, html: absLinks(n.html), url, site: SITE, tags: n.tags.slice(0, 3), changes }) };
}
write('newsletter.json', JSON.stringify(LANGS.flatMap((lang) => posts[lang].filter((n) => n.newsletter && (lang === 'en' || n.hasZh)).map((n) => {
  const { url, html } = emailFor(n, lang);
  return { key: `indieperks:${lang}:${n.slug}`, lang, slug: n.slug, date: n.date, subject: n.title, preview: n.summary, url, html };
})), null, 2));
// Local previews of every post as an email (not deployed): .email-preview/<lang>-<slug>.html
rmSync(join(ROOT, '.email-preview'), { recursive: true, force: true });
mkdirSync(join(ROOT, '.email-preview'), { recursive: true });
for (const lang of LANGS) for (const n of posts[lang]) if (lang === 'en' || n.hasZh) writeFileSync(join(ROOT, '.email-preview', `${lang}-${n.slug}.html`), emailFor(n, lang).html);

for (const o of offers) write(`badge/${o.id}.svg`, badgeSvg(o));
write('data.json', JSON.stringify({ generated: today, license: 'CC BY 4.0', source: SITE, offers: offers.map((o) => ({ ...o, last_checked: lastChecked(o), unchanged_since: unchangedSince(o)?.date ?? null, sources: o.sources.map(({ watch_note, ...s }) => s) })) }, null, 2));

// Sitemap: canonical URLs only, real lastmod dates, hreflang alternates when both languages exist.
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.flatMap((pg) => pg.langs.map((lang) => `<url><loc>${SITE}${PREFIX[lang]}${pg.path}</loc><lastmod>${pg.lastmod}</lastmod>${pg.langs.length > 1 ? `
  <xhtml:link rel="alternate" hreflang="en" href="${SITE}${pg.path}"/>
  <xhtml:link rel="alternate" hreflang="zh-Hans" href="${SITE}/zh${pg.path}"/>
  <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${pg.path}"/>` : ''}
</url>`)).join('\n')}
</urlset>`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

// Entries taken off the site (2026-12-16: only programs you can apply to yourself are listed; VC- and
// referral-only ones were removed). Credit programs redirect permanently to /startup-credits/, the closest match for
// someone looking for that program's credits; SaaS deals go to their category page.
const REMOVED = {
  'anthropic-startups': 'ai',
  'atlassian-startups': 'productivity',
  'auth0-startups': 'devtools',
  'fly-startups': 'hosting',
  'github-startups': 'devtools',
  'grok-startups': 'ai',
  'hubspot-startups': 'customer',
  'launchdarkly-startups': 'devtools',
  'linear-startups': 'productivity',
  'openai-startups': 'ai',
  'render-startups': 'hosting',
  'supabase-aws-credits': 'database',
  'vercel-startups': 'hosting',
  'zendesk-startups': 'customer',
};
const REMOVED_CREDITS = new Set(['anthropic-startups', 'fly-startups', 'github-startups', 'grok-startups', 'openai-startups', 'render-startups', 'supabase-aws-credits', 'vercel-startups']);
for (const id of [...Object.keys(REMOVED), ...REMOVED_CREDITS]) {
  if (offers.some((o) => o.id === id)) throw new Error(`${id} is listed in REMOVED but is back in data/offers; take it out of REMOVED`);
  if (!REMOVED[id]) throw new Error(`REMOVED_CREDITS: ${id} is not in REMOVED`);
}
// Every entry in a hubbed category must be listed on its hub, or its breadcrumb would point at a page without it
for (const o of offers) {
  const hub = CAT_HUBS[o.category];
  if (hub && !(GUIDES[hub] ? o.kind === GUIDES[hub].kind : LISTS[hub].filter(o))) {
    throw new Error(`${o.id}: category ${o.category} sends readers to /${hub}/, which doesn't list this entry (move it to another category, or give the category its own page again)`);
  }
}
const removedRedirects = [
  ...Object.entries(REMOVED).flatMap(([id, cat]) => {
    const to = REMOVED_CREDITS.has(id) ? '/startup-credits/' : catPath(cat);
    return [`/o/${id}/ ${to} 301`, `/zh/o/${id}/ /zh${to} 301`];
  }),
  // With and without the trailing slash: the page is gone, so the assets layer no longer adds the slash itself
  ...Object.keys(CAT_HUBS).flatMap((cat) => [`/c/${cat}/`, `/c/${cat}`].flatMap((from) => [`${from} ${catPath(cat)} 301`, `/zh${from} /zh${catPath(cat)} 301`])),
].join('\n');

// Old /notes/ URLs (the blog's first name) redirect permanently to /blog/.
write('_redirects', `${removedRedirects}
/notes/ /blog/ 301
/notes/* /blog/:splat 301
/zh/notes/ /zh/blog/ 301
/notes /blog/ 301
/zh/notes /zh/blog/ 301
/zh/notes/* /zh/blog/:splat 301
/notes.xml /blog.xml 301
/zh/notes.xml /zh/blog.xml 301
`);

// IndexNow key file (public by design) and the list of URLs changed per day, read by the Worker's cron.
write(`${INDEXNOW_KEY}.txt`, INDEXNOW_KEY);
write('indexnow.json', JSON.stringify({ key: INDEXNOW_KEY, urls: pages.flatMap((pg) => pg.langs.map((lang) => ({ url: `${SITE}${PREFIX[lang]}${pg.path}`, lastmod: pg.lastmod }))) }));

// llms.txt (https://llmstxt.org/): a plain map of the site for AI tools. Google doesn't use it; others may.
write('llms.txt', `# IndiePerks

> Cloud credits, startup programs and long-term free tiers for indie developers. ${COUNTS.total} entries (${COUNTS.core} startup credits, free tiers and programs, plus ${COUNTS.saas} SaaS deals), each with eligibility (whether you can apply on your own), whether a card is required, what happens when you exceed the limit, the official link and the date it was last checked. Official pages are checked automatically every day. Data is CC BY 4.0.

Base URL: ${SITE}/

## Data

- [data.json](/data.json): every entry as JSON, the source of truth for this site
- [llms-full.txt](/llms-full.txt): every entry in plain text with its rules, links and check date
- [Recent changes](/changes/): adjustments and shutdowns, newest first

## Categories

${PAGE_CATS.map((k) => `- [${CATEGORIES[k].en}](/c/${k}/): ${offers.filter((o) => o.category === k).length} entries`).join('\n')}

## Entries

${sortOffers(offers).map((o) => `- [${o.name}](/o/${o.id}/): ${o.summary} (HQ ${COUNTRIES[o.hq].en}${o.region_limit ? `; ${REGION_LIMITS[o.region_limit.kind].en}` : ''}; checked ${lastChecked(o)})`).join('\n')}

## Free alternatives

${Object.entries(ALTERNATIVES).map(([id, [label]]) => `- [Free alternatives to ${label}](/alternatives/${id}/): ${alternativesOf(byId(id)).length} free tiers compared side by side`).join('\n')}

## Optional

- [About](/about/): how the data is collected and verified, and how to contribute
- [Blog](/blog/): roundups and guides
- [中文版](/zh/): Simplified Chinese edition
`);

// llms-full.txt: every entry in plain text, generated from the same data as data.json. Only what the YAML records;
// a field the official page doesn't state is written as "not stated".
const yesNo = (b) => (b == null ? 'not stated' : b ? 'yes' : 'no');
write('llms-full.txt', `# IndiePerks: full data

> Every entry on ${SITE}/ in plain text: ${COUNTS.total} entries (${COUNTS.core} startup credits, free tiers and programs, plus ${COUNTS.saas} SaaS deals). Generated from data.json at every build. Data is CC BY 4.0; please credit IndiePerks with a link. Rules change often, so confirm on the official page before applying.

${sortOffers(offers).map((o) => {
  const zhv = view(o, 'zh');
  return [
    `## ${o.name}`,
    '',
    `- Provider: ${o.provider} (HQ ${COUNTRIES[o.hq].en})`,
    `- Type: ${KINDS[o.kind].en}`,
    ...(o.status !== 'active' ? [`- Status: ${o.status}`] : []),
    `- Summary: ${o.summary}`,
    ...(o.deal ? [`- Deal: ${o.deal}${o.deal_months ? ` (up to ${o.deal_months} months)` : ''}`] : []),
    ...(o.max_usd ? [`- Maximum value: ${usdLong(o.max_usd, 'en')}`] : []),
    `- Can apply on your own: ${yesNo(o.self_apply)}`,
    `- Credit card required: ${yesNo(o.needs_card)}`,
    ...(o.commercial_ok != null ? [`- Commercial use allowed: ${yesNo(o.commercial_ok)}`] : []),
    // Support entries have no limit to go over, so the field is left out for them
    ...(o.over_limit ? [`- ${o.kind === 'saas' ? 'After the deal ends' : 'Over the limit'}: ${overLabel(o, 'en')}`] : []),
    `- Regional limit: ${o.region_limit ? `${REGION_LIMITS[o.region_limit.kind].en}: ${o.region_limit.note}` : 'none stated'}`,
    ...(o.details.length ? ['- Details:', ...o.details.map((d) => `  - ${d}`)] : []),
    ...(o.gotchas.length ? ['- Gotchas:', ...o.gotchas.map((d) => `  - ${d}`)] : []),
    `- Official page: ${o.url}`,
    `- Last checked: ${lastChecked(o)}`,
    `- English page: ${SITE}/o/${o.id}/`,
    `- Chinese page (${zhv.name}): ${SITE}/zh/o/${o.id}/`,
  ].join('\n');
}).join('\n\n')}
`);

const htmlCount = pages.reduce((n, pg) => n + pg.langs.length, 0);
for (const path of Object.keys(SEO)) if (!SEO_USED.has(path)) throw new Error(`scripts/seo.mjs: no page at ${path}`);
// Shown as a warning annotation on the pull request when the build runs in GitHub Actions
for (const w of SEO_STALE) console.warn(process.env.GITHUB_ACTIONS ? `::warning title=SEO copy fell back to the template::${w}` : `⚠ seo: ${w}`);
if (META_ISSUES.length) throw new Error(`Overlong titles or descriptions:\n  ${META_ISSUES.join('\n  ')}`);
for (const { path, spec } of ogJobs) {
  const file = join(DIST, ...path.split('/').filter(Boolean));
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, await renderOg(spec));
}
console.log(`✓ rendered ${ogJobs.length} OG images`);

// Paths without the trailing slash: the assets layer would answer them with a 307 to the slashed URL, so every page
// gets an explicit 301 instead (_redirects runs before asset matching). Removed entries go straight to their target.
function pageDirs(dir, rel = '') {
  return readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap((d) => {
    const r = `${rel}/${d.name}`;
    return [...(existsSync(join(dir, d.name, 'index.html')) ? [r] : []), ...pageDirs(join(dir, d.name), r)];
  });
}
{
  const lines = readFileSync(join(DIST, '_redirects'), 'utf8').split('\n').filter(Boolean);
  const removedSlashless = lines.filter((l) => /^\/(zh\/)?o\/[^/ ]+\/ /.test(l)).map((l) => l.replace(/\/ /, ' '));
  const slashless = pageDirs(DIST).map((d) => `${d} ${d}/ 301`);
  const dynamic = lines.filter((l) => l.split(' ')[0].includes('*') || l.split(' ')[0].includes('/:'));
  const stat = [...lines.filter((l) => !dynamic.includes(l)), ...removedSlashless, ...slashless];
  const sources = [...stat, ...dynamic].map((l) => l.split(' ')[0]);
  const dupes = sources.filter((x, i) => sources.indexOf(x) !== i);
  if (dupes.length) throw new Error(`_redirects: more than one rule for ${[...new Set(dupes)].join(', ')}`);
  if (stat.length > 2000 || dynamic.length > 100) throw new Error(`_redirects: ${stat.length} static (max 2000) and ${dynamic.length} dynamic (max 100) rules; move some to Cloudflare Bulk Redirects`);
  // Static rules first, as Cloudflare asks
  write('_redirects', `${[...stat, ...dynamic].join('\n')}\n`);
  console.log(`✓ _redirects: ${stat.length} static rules (${slashless.length} slashless page paths), ${dynamic.length} dynamic`);
}
console.log(`✓ built ${htmlCount} indexable pages into dist/ (${offers.length} offers, ${PAGE_CATS.length} category pages, ${posts.en.length} posts, ${LANGS.length} languages)`);
