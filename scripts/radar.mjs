// 每周雷达：在 Hacker News 和同类清单的提交记录里找新出现的额度、免费档和价格变化，
// 写成 .watch/radar.md，由 GitHub Actions 开成一个 Issue 给维护者挑选。
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, loadOffers } from './lib.mjs';

const UA = 'IndiePerksBot/0.1 (+https://indieperks.dev/about/)';
const DAYS = 7;
const since = Math.floor(Date.now() / 1000) - DAYS * 86400;

const HN_QUERIES = ['free tier', 'startup credits', 'startup program', 'pricing change', 'free plan', 'hobby plan', 'credits for startups'];
// 同类清单：它们收录了新东西，我们也该看看
const FEEDS = [
  { name: 'free-for-dev', url: 'https://github.com/ripienaar/free-for-dev/commits/main.atom' },
  { name: 'awesome-startup-credits', url: 'https://github.com/avinash201199/awesome-startup-credits/commits/main.atom' },
];

async function get(url, as = 'json') {
  const res = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return as === 'json' ? res.json() : res.text();
}

async function main() {
  const { offers } = loadOffers();
  const known = [...new Set(offers.map((o) => o.provider.toLowerCase()))];
  const lines = [];
  const errors = [];

  const seen = new Set();
  const hits = [];
  for (const q of HN_QUERIES) {
    try {
      const url = `https://hn.algolia.com/api/v1/search_by_date?tags=story&query=${encodeURIComponent(q)}&numericFilters=created_at_i>${since},points>10`;
      for (const h of (await get(url)).hits) {
        if (seen.has(h.objectID)) continue;
        seen.add(h.objectID);
        hits.push(h);
      }
    } catch (e) { errors.push(`HN「${q}」：${e.message}`); }
  }
  hits.sort((a, b) => b.points - a.points);
  if (hits.length) {
    lines.push(`## Hacker News（最近 ${DAYS} 天）\n`);
    for (const h of hits.slice(0, 30)) {
      const title = h.title || '';
      const tag = known.find((p) => title.toLowerCase().includes(p)) ? '已收录的服务' : '可能是新的';
      lines.push(`- [ ] **${title}**（${h.points} 分，${tag}）${h.url ? ` [原文](${h.url})` : ''} [讨论](https://news.ycombinator.com/item?id=${h.objectID})`);
    }
  }

  for (const f of FEEDS) {
    try {
      const xml = await get(f.url, 'text');
      const entries = [...xml.matchAll(/<entry>[\s\S]*?<updated>([^<]+)<\/updated>[\s\S]*?<link[^>]*href="([^"]+)"[\s\S]*?<title>([\s\S]*?)<\/title>[\s\S]*?<\/entry>/g)]
        .map(([, updated, link, title]) => ({ updated, link, title: title.trim() }))
        .filter((e) => Date.parse(e.updated) / 1000 > since)
        .filter((e) => !/^merge (pull request|branch)/i.test(e.title));
      if (entries.length) {
        lines.push(`\n## ${f.name} 最近的提交\n`);
        for (const e of entries.slice(0, 30)) lines.push(`- [ ] ${e.title.replace(/\s+/g, ' ')} [查看](${e.link})`);
      }
    } catch (err) { errors.push(`${f.name}：${err.message}`); }
  }

  const body = lines.length
    ? `每周自动搜索到的候选。值得收录的，请新建数据文件或在下面回复；看完关闭这个 Issue 即可。\n\n${lines.join('\n')}`
    : '这周没有找到新的候选。';
  mkdirSync(join(ROOT, '.watch'), { recursive: true });
  writeFileSync(join(ROOT, '.watch', 'radar.md'), `${body}${errors.length ? `\n\n## 抓取出错\n\n${errors.map((e) => `- ${e}`).join('\n')}` : ''}\n\n---\n_由 IndiePerks 每周雷达自动生成_`);
  console.log(`✓ 雷达：HN ${hits.length} 条，出错 ${errors.length} 个`);
}

main();
