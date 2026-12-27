// Shared data loading and schema. Every script reads data through this module.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { z } from 'zod';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const OFFERS_DIR = join(ROOT, 'data', 'offers');
export const REPORTS_DIR = join(ROOT, 'data', 'reports');

// Display labels, per language. Data files use the keys.
export const CATEGORIES = {
  hosting: { en: 'Hosting & compute', zh: '托管和计算' },
  database: { en: 'Databases', zh: '数据库' },
  ai: { en: 'AI models', zh: 'AI 模型' },
  devtools: { en: 'Dev tools', zh: '开发工具' },
  email: { en: 'Email', zh: '邮件' },
  company: { en: 'Incorporation', zh: '公司注册' },
  payments: { en: 'Payments & app stores', zh: '收款和应用商店' },
  legal: { en: 'Legal, tax & accounting', zh: '法律和财税' },
  accelerator: { en: 'Accelerators', zh: '加速器' },
  // Used by SaaS tool deals (kind: saas) only; the build fails if another kind uses them (they link to /saas/)
  productivity: { en: 'Docs & whiteboards', zh: '文档和白板' },
  customer: { en: 'Customer support', zh: '客服' },
  analytics: { en: 'Product analytics', zh: '产品分析' },
};

export const KINDS = {
  credits: { en: 'Startup credits (apply)', zh: '创业额度（要申请）' },
  'free-tier': { en: 'Long-term free tiers', zh: '长期免费档' },
  // Help that isn't cloud credit or a free tier: accelerators, lower store fees, free legal templates, mentoring,
  // no-fee banking. These have no usage limit, so over_limit does not apply to them.
  support: { en: 'Programs & services', zh: '创业项目和服务' },
  // Startup deals on SaaS tools (Notion, HubSpot, Intercom…): a discount or free months on a paid plan, not cloud
  // credit. Listed on /saas/ only, not on the home page. Stricter bar than other kinds, enforced in OfferSchema:
  // an official startup-program page, a deal of at least SAAS_MIN_MONTHS months or a stated dollar amount, and no
  // referral or tracking links. A SaaS product's ordinary free plan does not qualify.
  saas: { en: 'SaaS tool deals', zh: 'SaaS 工具优惠' },
};
export const SAAS_MIN_MONTHS = 6;

// What happens when you exceed the limit or the credits expire. One of the most important fields.
export const OVER_LIMIT = {
  'stop-no-charge': { en: 'Stops, never charges', zh: '只停服务，不扣钱' },
  suspend: { en: 'May be paused or reclaimed', zh: '可能被暂停或回收' },
  'stop-no-card': { en: 'Stops if no card on file', zh: '没绑支付方式就直接停' },
  'bill-after': { en: 'Standard billing afterwards', zh: '用完或到期后转标准计费' },
  'paid-upgrade': { en: 'Needs a paid upgrade', zh: '超出后需要升级付费' },
  unknown: { en: 'Not stated', zh: '页面没写' },
};

// Where the provider is headquartered (ISO 3166-1 alpha-2). `group` drives the home page filter.
export const COUNTRIES = {
  US: { en: 'United States', zh: '美国', group: 'us' },
  CN: { en: 'China', zh: '中国', group: 'cn' },
  FR: { en: 'France', zh: '法国', group: 'eu' },
  FI: { en: 'Finland', zh: '芬兰', group: 'eu' },
  DE: { en: 'Germany', zh: '德国', group: 'eu' },
  GB: { en: 'United Kingdom', zh: '英国', group: 'eu' },
  AU: { en: 'Australia', zh: '澳大利亚', group: 'other' },
  CA: { en: 'Canada', zh: '加拿大', group: 'other' },
  JP: { en: 'Japan', zh: '日本', group: 'other' },
  KR: { en: 'South Korea', zh: '韩国', group: 'other' },
  IN: { en: 'India', zh: '印度', group: 'other' },
  SG: { en: 'Singapore', zh: '新加坡', group: 'other' },
};

export const HQ_GROUPS = {
  us: { en: 'US', zh: '美国公司' },
  cn: { en: 'China', zh: '中国公司' },
  eu: { en: 'Europe', zh: '欧洲公司' },
  other: { en: 'Elsewhere', zh: '其他地区' },
};

// Who can't use the offer because of where they or their company are. Only set this when the official page
// says so; leaving it out means the provider states no regional restriction.
export const REGION_LIMITS = {
  'no-cn': { en: 'Not available in mainland China or Hong Kong', zh: '中国大陆和香港不可用' },
  'cn-id': { en: 'Needs Chinese real-name verification', zh: '需要中国实名认证' },
  partial: { en: 'Some regions restricted', zh: '部分地区受限' },
};

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD')
  .refine((d) => !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().startsWith(d), { message: 'not a real date' });

export const OfferSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/, 'id may only contain lowercase letters, digits and hyphens'),
  name: z.string().min(2),
  provider: z.string().min(1),
  kind: z.enum(Object.keys(KINDS)),
  category: z.enum(Object.keys(CATEGORIES)),
  status: z.enum(['active', 'paused', 'ending', 'ended']).default('active'),
  summary: z.string().min(4),
  max_usd: z.number().nonnegative().nullable().optional(),
  // SaaS tool deals only: the deal in a few words ("93% off year 1", "12 months free"), shown on the card, and the
  // longest period the official page gives it (free or discounted months, counting every discounted year).
  deal: z.string().min(4).max(32).optional(),
  deal_months: z.number().int().positive().optional(),
  hq: z.enum(Object.keys(COUNTRIES)).describe('Country where the provider is headquartered'),
  region_limit: z.strictObject({
    kind: z.enum(Object.keys(REGION_LIMITS)),
    note: z.string().min(4),
    note_zh: z.string().min(2),
  }).optional(),
  self_apply: z.boolean().nullable().describe('Can an indie developer apply directly, without VC or accelerator backing?'),
  needs_card: z.boolean().nullable().optional(),
  commercial_ok: z.boolean().nullable().optional(),
  over_limit: z.enum(Object.keys(OVER_LIMIT)).optional(),
  // The official page says founders who live outside the provider's country can use it (for example a US bank
  // account open to founders abroad). Only set it when the page says so.
  foreign_founders: z.boolean().optional(),
  details: z.array(z.string()).min(1),
  gotchas: z.array(z.string()).default([]),
  url: z.url(),
  sources: z.array(z.strictObject({
    url: z.url(),
    // Optional machine-readable copy of the same page (for example a .md.txt export) that the daily watch fetches instead
    fetch: z.url().optional(),
    watch: z.boolean().default(true),
    // Shown next to the link on the offer page; a public note needs its Chinese version too
    note: z.string().optional(),
    note_zh: z.string().optional(),
    // For maintainers only (why the page is not watched, how to check it); not rendered on pages and left out of data.json
    watch_note: z.string().optional(),
  }).refine((s) => !s.note === !s.note_zh, { message: 'a source note needs both note and note_zh' })).min(1),
  last_verified: isoDate,
  changes: z.array(z.strictObject({
    date: isoDate,
    note: z.string(),
    note_zh: z.string().optional(),
  })).default([]),
  // First-hand notes from someone who actually used the offer (what applying was like, how a limit behaved).
  // Never copy these from a provider page or generate them: they are the part of the entry nobody else has.
  notes: z.array(z.strictObject({
    date: isoDate,
    text: z.string().min(8),
    text_zh: z.string().min(4).optional(),
    by: z.string().regex(/^[A-Za-z0-9-]{1,39}$/, 'by must be a GitHub handle without @').optional(),
    // Optional link to where the author first wrote this up (their own post), shown as "original post".
    url: z.url({ protocol: /^https$/ }).refine((u) => !hasTracking(u), { message: 'remove referral, affiliate and tracking parameters from the link' }).optional(),
  })).default([]),
  // Simplified Chinese translation for the /zh/ site. English is the source of truth.
  zh: z.strictObject({
    name: z.string().optional(),
    summary: z.string(),
    deal: z.string().min(2).max(20).optional(),
    details: z.array(z.string()).optional(),
    gotchas: z.array(z.string()).optional(),
  }).optional(),
}).refine((o) => o.self_apply !== false, { message: 'IndiePerks only lists programs you can apply to yourself; leave out programs that need a VC, accelerator or partner referral', path: ['self_apply'] })
  .refine((o) => (o.kind === 'support') === (o.over_limit === undefined), { message: 'over_limit is required for credits, free tiers and SaaS deals, and left out for kind: support', path: ['over_limit'] })
  .refine((o) => o.kind !== 'saas' || o.self_apply === true, { message: 'SaaS deals are listed only when the official page says you can apply on your own (the /saas/ page says so)', path: ['self_apply'] })
  .refine((o) => (o.kind === 'saas') === (o.deal !== undefined && o.zh?.deal !== undefined), { message: 'deal and zh.deal are required for kind: saas, and only used there', path: ['deal'] })
  .refine((o) => o.kind !== 'saas' || (o.deal_months ?? 0) >= SAAS_MIN_MONTHS || (o.max_usd ?? 0) > 0, { message: `a SaaS deal needs deal_months of at least ${SAAS_MIN_MONTHS} or a stated max_usd`, path: ['deal_months'] })
  .refine((o) => o.kind === 'saas' || o.deal_months === undefined, { message: 'deal_months is only used for kind: saas', path: ['deal_months'] })
  .refine((o) => o.kind !== 'saas' || ![o.url, ...o.sources.map((s) => s.url)].some((u) => new URL(u).search !== '' || hasTracking(u)), { message: 'SaaS deals link to the official page only: no query string (referral, partner or tracking parameters)', path: ['url'] });

// ---------- community reports ----------
// Pitfalls that people described in public (forums, Hacker News, GitHub issues, Reddit, X, V2EX), collected by a
// maintainer once a month and retold in our own words with a link to the original post. Unlike `notes`, nobody sent
// these to us, so they never name the poster and are labelled as reports, not facts. One file per offer:
// data/reports/<offer-id>.yaml, a list of reports.
export const REPORT_TYPES = {
  rejected: { en: 'rejected', zh: '申请被拒' },
  'surprise-bill': { en: 'surprise bill', zh: '意外账单' },
  'limit-change': { en: 'rules changed', zh: '额度或规则变了' },
  suspended: { en: 'account paused', zh: '封号或暂停' },
  region: { en: 'region or payment', zh: '地区和支付限制' },
  support: { en: 'support and process', zh: '客服和流程' },
  other: { en: 'other', zh: '其他' },
};
export const REPORT_CONFIDENCE = {
  single: { en: 'single report', zh: '单条报告' },
  multiple: { en: 'several reports', zh: '多人反映' },
  official: { en: 'confirmed officially', zh: '官方已确认' },
};
// A report is shown as possibly outdated once the post is this old, or when the offer changed after we collected it
// (collecting includes checking that the report still matches the current terms).
export const REPORT_STALE_DAYS = 548;
// Collection rule: at most this many new reports per offer in one monthly pull request.
export const REPORTS_PER_OFFER_PER_MONTH = 3;
// ...and at most this many new reports in one month across all offers.
export const REPORTS_PER_MONTH = 20;
// The December 2026 pilot predates the caps (cloudflare-storage got 5); they apply from this month on.
export const REPORT_CAPS_FROM = '2027-01';

export const ReportSchema = z.strictObject({
  // When the original post was published (YYYY-MM when the site only shows a relative date such as "5 months ago"),
  // and when we added it.
  date: z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/, 'date must be YYYY-MM-DD, or YYYY-MM when only the month is known'),
  collected: isoDate,
  type: z.enum(Object.keys(REPORT_TYPES)),
  confidence: z.enum(Object.keys(REPORT_CONFIDENCE)),
  // Our own retelling, never the poster's words (a short quote in quotation marks at most). No names or account IDs.
  text: z.string().min(20).max(280),
  text_zh: z.string().min(8).max(160),
  sources: z.array(z.strictObject({
    url: z.url({ protocol: /^https$/ }).refine((u) => !hasTracking(u), { message: 'remove referral, affiliate and tracking parameters from the link' }),
    // Where it was posted, as shown on the page: "Hacker News", "Reddit r/aws", "Cloudflare Community"…
    site: z.string().min(1).max(40),
  })).min(1),
  // Set when the original post can no longer be opened; the report is removed a month later.
  gone: isoDate.optional(),
}).refine((r) => r.collected >= r.date, { message: 'collected must be on or after date', path: ['collected'] });

function loadReports(ids, errors) {
  const byOffer = new Map();
  if (!existsSync(REPORTS_DIR)) return byOffer;
  for (const file of readdirSync(REPORTS_DIR).filter((f) => f.endsWith('.yaml')).sort()) {
    const id = file.slice(0, -5);
    const at = `reports/${file}`;
    if (!ids.has(id)) { errors.push({ file: at, issues: [`no offer with id ${id}`] }); continue; }
    let raw;
    try {
      raw = YAML.parse(readFileSync(join(REPORTS_DIR, file), 'utf8'));
    } catch (e) {
      errors.push({ file: at, issues: [`YAML syntax error: ${e.message.split('\n')[0]}`] });
      continue;
    }
    const parsed = z.array(ReportSchema).min(1).safeParse(raw);
    if (!parsed.success) {
      errors.push({ file: at, issues: parsed.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`) });
      continue;
    }
    const urls = parsed.data.flatMap((r) => r.sources.map((s) => s.url));
    const dup = urls.find((u, i) => urls.indexOf(u) !== i);
    if (dup) { errors.push({ file: at, issues: [`the same post is used twice: ${dup}`] }); continue; }
    byOffer.set(id, [...parsed.data].sort((a, b) => b.date.localeCompare(a.date)));
  }
  return byOffer;
}

export function loadOffers() {
  const files = readdirSync(OFFERS_DIR).filter((f) => f.endsWith('.yaml')).sort();
  const offers = [];
  const errors = [];
  for (const file of files) {
    let raw;
    try {
      raw = YAML.parse(readFileSync(join(OFFERS_DIR, file), 'utf8'));
    } catch (e) {
      errors.push({ file, issues: [`YAML syntax error: ${e.message.split('\n')[0]}`] });
      continue;
    }
    const parsed = OfferSchema.safeParse(raw);
    if (!parsed.success) {
      errors.push({ file, issues: parsed.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`) });
      continue;
    }
    if (`${parsed.data.id}.yaml` !== file) {
      errors.push({ file, issues: [`file name must be ${parsed.data.id}.yaml`] });
      continue;
    }
    offers.push(parsed.data);
  }
  const reports = loadReports(new Set(offers.map((o) => o.id)), errors);
  for (const o of offers) o.reports = reports.get(o.id) ?? [];
  return { offers, errors };
}

export function daysSince(date, now = new Date()) {
  return Math.floor((now - new Date(`${date}T00:00:00Z`)) / 86400000);
}

export const STALE_DAYS = 60;

// ---------- community showcase ----------
// Tools that indie developers built for other indie developers, submitted by their makers through a pull request
// or added by a maintainer from the maker's public pages (curated: true).
// Kept apart from the offers: these are not verified by IndiePerks and never appear in the perks lists or data.json offers.
export const SHOWCASE_DIR = join(ROOT, 'data', 'showcase');

export const SHOWCASE_CATEGORIES = {
  build: { en: 'Build', zh: '开发' },
  launch: { en: 'Launch & marketing', zh: '上线和推广' },
  analytics: { en: 'Analytics & monitoring', zh: '统计和监控' },
  payments: { en: 'Payments & billing', zh: '收款和计费' },
  design: { en: 'Design & content', zh: '设计和内容' },
  ops: { en: 'Admin & operations', zh: '运营和管理' },
};

// Referral and tracking parameters are not allowed in showcase links.
const TRACKING = /^(ref|ref_|ref_id|referrer|referral|via|aff|aff_id|affiliate|affiliate_id|fpr|rfsn|ps_partner_key|coupon|promo|gclid|fbclid|mc_cid|mc_eid|_ga|utm_[a-z]+)$/i;
const hasTracking = (u) => {
  const url = new URL(u);
  const keys = [...url.searchParams.keys(), ...new URLSearchParams(url.hash.slice(1)).keys()];
  return keys.some((k) => TRACKING.test(k));
};
const cleanUrl = z.url({ protocol: /^https$/ }).refine((u) => !hasTracking(u), { message: 'remove referral, affiliate and tracking parameters (ref, aff, utm_*, …) from the link' });

export const ShowcaseSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/, 'id may only contain lowercase letters, digits and hyphens'),
  name: z.string().min(2).max(40),
  url: cleanUrl,
  repo: cleanUrl.optional(),
  // GitHub handle of the maker who opened the pull request. Makers submit their own products only.
  // A curated entry (added by a maintainer) carries the maker's handle only when it is certain, e.g. the repo
  // lives under their personal account; that handle can then claim and edit the entry.
  maker: z.string().regex(/^[A-Za-z0-9-]{1,39}$/, 'maker must be a GitHub handle without @').optional(),
  category: z.enum(Object.keys(SHOWCASE_CATEGORIES)),
  // One plain sentence on what it does for an indie developer. No superlatives; 140 characters at most.
  summary: z.string().min(10).max(140),
  summary_zh: z.string().min(4).max(80).optional(),
  // What an indie developer gets without paying, or the discount they get. At least one is required.
  free_plan: z.string().min(4).max(140).optional(),
  free_plan_zh: z.string().min(2).max(80).optional(),
  indie_offer: z.string().min(4).max(140).optional(),
  indie_offer_zh: z.string().min(2).max(80).optional(),
  open_source: z.boolean().default(false),
  // Pages the daily watch compares with the entry besides the product page: pricing, FAQ, docs. Not shown on the site.
  check: z.array(cleanUrl).max(3).optional(),
  // Maintainer only (CI rejects it in anyone else's pull request): a tool the maintainer has used and vouches for.
  // Its product link is a normal followed link; every other showcase link is rel="ugc".
  editor_pick: z.boolean().default(false),
  // Maintainer only: added by a maintainer from the maker's public pages, not submitted by the maker. Shown as
  // #curated. The maker can claim, edit or remove it; a claimed entry drops this flag.
  curated: z.boolean().default(false),
  added: isoDate,
}).refine((s) => s.free_plan || s.indie_offer, { message: 'needs free_plan or indie_offer: the showcase only lists tools indie developers can use for free or at a discount' })
  .refine((s) => s.maker || s.curated, { message: 'maker is required (your GitHub handle); only curated entries may leave it out', path: ['maker'] })
  .refine((s) => !s.open_source || s.repo, { message: 'open_source: true needs a repo link' });

export function loadShowcase() {
  if (!existsSync(SHOWCASE_DIR)) return { items: [], errors: [] };
  const items = [];
  const errors = [];
  for (const file of readdirSync(SHOWCASE_DIR).filter((f) => f.endsWith('.yaml')).sort()) {
    let raw;
    try {
      raw = YAML.parse(readFileSync(join(SHOWCASE_DIR, file), 'utf8'));
    } catch (e) {
      errors.push({ file: `showcase/${file}`, issues: [`YAML syntax error: ${e.message.split('\n')[0]}`] });
      continue;
    }
    const parsed = ShowcaseSchema.safeParse(raw);
    if (!parsed.success) {
      errors.push({ file: `showcase/${file}`, issues: parsed.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`) });
      continue;
    }
    if (`${parsed.data.id}.yaml` !== file) {
      errors.push({ file: `showcase/${file}`, issues: [`file name must be ${parsed.data.id}.yaml`] });
      continue;
    }
    items.push(parsed.data);
  }
  return { items, errors };
}
