// 每日变化检测：抓取每条数据 sources 里 watch 不为 false 的官方页面，
// 提取正文后和 snapshots/ 下的上一次快照比对，结果写到 .watch/report.json。
//
// 用法：node scripts/watch.mjs [--only id1,id2] [--base-url http://localhost:8080]
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, loadOffers } from './lib.mjs';

const UA = 'IndiePerksBot/0.1 (+https://indieperks.dev/about/)';
const SNAP_DIR = join(ROOT, 'snapshots');
const OUT_DIR = join(ROOT, '.watch');
const args = process.argv.slice(2);
const only = args.includes('--only') ? new Set(args[args.indexOf('--only') + 1].split(',')) : null;
// 测试用：把所有请求改发到本地服务器
const baseOverride = args.includes('--base-url') ? args[args.indexOf('--base-url') + 1] : null;

export function slugForUrl(url) {
  const u = new URL(url);
  return `${u.hostname}${u.pathname}`.replace(/\/+$/, '').replace(/[^a-zA-Z0-9.-]+/g, '_');
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', middot: '·', times: '×', copy: '©', reg: '®', trade: '™' };

// 把 HTML 变成稳定的纯文本：去掉脚本、导航、页眉页脚，每个块元素一行
export function extractText(html) {
  let s = html;
  const m = s.match(/<main[\s\S]*?<\/main>/i);
  if (m && m[0].length > 2000) s = m[0];
  s = s
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|template|iframe|nav|header|footer|form|button)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/td|\/th|\/dt|\/dd|\/section|\/article|\/table)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (all, n) => ENTITIES[n.toLowerCase()] ?? all);
  return s
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 1)
    // 去掉常见的噪音行：版权年份、纯数字、cookie 提示
    .filter((l) => !/^(©|copyright)\s/i.test(l) && !/^\d+$/.test(l) && !/cookie/i.test(l))
    .join('\n');
}

export function lineDiff(oldText, newText) {
  const a = new Set(oldText.split('\n'));
  const b = new Set(newText.split('\n'));
  return {
    removed: [...a].filter((l) => !b.has(l)),
    added: [...b].filter((l) => !a.has(l)),
  };
}

const robotsCache = new Map();
async function allowedByRobots(url) {
  const u = new URL(url);
  if (!robotsCache.has(u.origin)) {
    let rules = [];
    try {
      const res = await fetch(`${u.origin}/robots.txt`, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(15000) });
      if (res.ok) {
        let applies = false;
        for (const raw of (await res.text()).split('\n')) {
          const line = raw.split('#')[0].trim();
          const [k, ...rest] = line.split(':');
          const v = rest.join(':').trim();
          if (/^user-agent$/i.test(k)) applies = v === '*' || /indieperks/i.test(v);
          else if (applies && /^disallow$/i.test(k) && v) rules.push(v);
        }
      }
    } catch { /* robots.txt 打不开就按允许处理 */ }
    robotsCache.set(u.origin, rules);
  }
  return !robotsCache.get(u.origin).some((p) => u.pathname.startsWith(p.replace(/\*.*$/, '')));
}

async function fetchText(url) {
  const target = baseOverride ? `${baseOverride}/${slugForUrl(url)}.html` : url;
  if (!baseOverride && !(await allowedByRobots(url))) return { error: 'robots.txt 不允许抓取' };
  try {
    const res = await fetch(target, {
      headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' },
      redirect: 'follow',
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) return { error: `HTTP ${res.status}` };
    const finalUrl = new URL(res.url || target);
    if (!baseOverride && /(signin|login|auth)/i.test(finalUrl.pathname + finalUrl.hostname)) return { error: `跳转到了登录页 ${finalUrl.href}` };
    const text = extractText(await res.text());
    if (text.length < 200) return { error: `正文太短（${text.length} 字符），可能需要 JS 渲染` };
    return { text };
  } catch (e) {
    return { error: e.name === 'TimeoutError' ? '超时' : e.message };
  }
}

async function main() {
  const { offers } = loadOffers();
  const report = { date: new Date().toISOString(), changed: [], failed: [], unchanged: 0, created: 0 };
  mkdirSync(OUT_DIR, { recursive: true });

  for (const o of offers) {
    if (only && !only.has(o.id)) continue;
    if (o.status === 'ended') continue;
    for (const src of o.sources) {
      if (src.watch === false) continue;
      const file = join(SNAP_DIR, o.id, `${slugForUrl(src.url)}.txt`);
      const result = await fetchText(src.url);
      if (result.error) {
        report.failed.push({ id: o.id, url: src.url, error: result.error });
        console.log(`✗ ${o.id} ${src.url}：${result.error}`);
        continue;
      }
      mkdirSync(join(SNAP_DIR, o.id), { recursive: true });
      if (!existsSync(file)) {
        writeFileSync(file, result.text);
        report.created += 1;
        console.log(`+ ${o.id} ${src.url}：首次快照`);
        continue;
      }
      const old = readFileSync(file, 'utf8');
      if (old === result.text) {
        report.unchanged += 1;
        continue;
      }
      const diff = lineDiff(old, result.text);
      if (!diff.added.length && !diff.removed.length) {
        writeFileSync(file, result.text); // 只是行的顺序变了
        continue;
      }
      writeFileSync(file, result.text);
      report.changed.push({ id: o.id, url: src.url, snapshot: file.replace(`${ROOT}/`, ''), ...diff });
      console.log(`~ ${o.id} ${src.url}：+${diff.added.length} -${diff.removed.length} 行`);
    }
    await new Promise((r) => setTimeout(r, 500)); // 对各家网站友好一点
  }

  writeFileSync(join(OUT_DIR, 'report.json'), JSON.stringify(report, null, 2));
  console.log(`\n变化 ${report.changed.length}，失败 ${report.failed.length}，未变 ${report.unchanged}，新快照 ${report.created}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
