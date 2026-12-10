// 共享的数据加载和格式定义。所有脚本都从这里读数据。
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { z } from 'zod';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const OFFERS_DIR = join(ROOT, 'data', 'offers');

export const CATEGORIES = {
  hosting: '托管和计算',
  database: '数据库',
  ai: 'AI 模型',
  devtools: '开发工具',
  email: '邮件',
  company: '公司注册',
};

export const KINDS = {
  credits: '创业额度（要申请）',
  'free-tier': '长期免费档',
};

// 超额或到期以后会怎样：这是本站最重要的字段之一
export const OVER_LIMIT = {
  'stop-no-charge': '只停服务，不扣钱',
  suspend: '可能被暂停或回收',
  'stop-no-card': '没绑支付方式就直接停',
  'bill-after': '用完或到期后转标准计费',
  'paid-upgrade': '超出后需要升级付费',
  unknown: '页面没写',
};

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '日期格式应为 YYYY-MM-DD');

export const OfferSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/, 'id 只能用小写字母、数字和连字符'),
  name: z.string().min(2),
  provider: z.string().min(1),
  kind: z.enum(Object.keys(KINDS)),
  category: z.enum(Object.keys(CATEGORIES)),
  status: z.enum(['active', 'paused', 'ending', 'ended']).default('active'),
  summary: z.string().min(4),
  max_usd: z.number().nonnegative().nullable().optional(),
  self_apply: z.boolean().nullable().describe('能否自己直接申请（不需要风投或孵化器背书）'),
  needs_card: z.boolean().nullable().optional(),
  commercial_ok: z.boolean().nullable().optional(),
  over_limit: z.enum(Object.keys(OVER_LIMIT)),
  details: z.array(z.string()).min(1),
  gotchas: z.array(z.string()).default([]),
  url: z.url(),
  sources: z.array(z.strictObject({
    url: z.url(),
    watch: z.boolean().default(true),
    note: z.string().optional(),
  })).min(1),
  last_verified: isoDate,
  changes: z.array(z.strictObject({ date: isoDate, note: z.string() })).default([]),
});

export function loadOffers() {
  const files = readdirSync(OFFERS_DIR).filter((f) => f.endsWith('.yaml')).sort();
  const offers = [];
  const errors = [];
  for (const file of files) {
    const raw = YAML.parse(readFileSync(join(OFFERS_DIR, file), 'utf8'));
    const parsed = OfferSchema.safeParse(raw);
    if (!parsed.success) {
      errors.push({ file, issues: parsed.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`) });
      continue;
    }
    if (`${parsed.data.id}.yaml` !== file) {
      errors.push({ file, issues: [`文件名应为 ${parsed.data.id}.yaml`] });
      continue;
    }
    offers.push(parsed.data);
  }
  return { offers, errors };
}

export function daysSince(date, now = new Date()) {
  return Math.floor((now - new Date(`${date}T00:00:00Z`)) / 86400000);
}

export const STALE_DAYS = 60;
