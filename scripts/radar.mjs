// Weekly radar: look for new credits, free tiers and pricing changes on Hacker News
// and in the commit history of similar lists. Writes .watch/radar.md, which the
// GitHub Actions workflow opens as an issue for maintainers to triage.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, loadOffers } from './lib.mjs';

const UA = 'IndiePerksBot/0.1 (+https://indieperks.dev/about/)';
const DAYS = 7;
const since = Math.floor(Date.now() / 1000) - DAYS * 86400;

const HN_QUERIES = ['"free tier"', '"startup credits"', '"startup program"', '"for startups"', '"free plan"', '"hobby plan"', 'pricing', 'credits', 'sunset', 'deprecating', 'shutting down'];
// A story is only kept if its title is about money or limits...
const TOPIC = /(free[- ](tier|plan|credits?|usage|quota)|hobby (plan|tier)|startup(s)? (credits?|program|perks)|for startups|credits?\b|pricing|price (change|increase|cut|update)|new limits?|rate limits?|sunset|deprecat|shut(ting)? down|discontinu|end of life|no longer free)/i;
// ...and it mentions a provider we track or a developer-infrastructure product.
const DEV = /(cloud|api|hosting|host|database|postgres|sqlite|redis|serverless|edge|workers?|gpu|llm|model|inference|ci\b|actions|email|storage|cdn|deploy|saas|developer|dev tools?)/i;
// Similar lists: if they add something, we should take a look too
const FEEDS = [
  { name: 'free-for-dev', url: 'https://github.com/ripienaar/free-for-dev/commits.atom' },
  { name: 'awesome-startup-credits', url: 'https://github.com/avinash201199/awesome-startup-credits/commits.atom' },
];

async function get(url, as = 'json') {
  const headers = { 'user-agent': UA };
  if (url.startsWith('https://api.github.com/') && process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return as === 'json' ? res.json() : res.text();
}

// Added Markdown list items in a GitHub commit (from its /commit/<sha> link), cut to one line each
async function addedListLines(link) {
  const m = link.match(/github\.com\/([^/]+\/[^/]+)\/commit\/([0-9a-f]{7,40})/);
  if (!m) return [];
  try {
    const c = await get(`https://api.github.com/repos/${m[1]}/commits/${m[2]}`);
    return (c.files || [])
      .flatMap((f) => (f.patch || '').split('\n'))
      .filter((l) => /^\+\s*[-*]\s/.test(l))
      .map((l) => l.replace(/^\+\s*[-*]\s*/, '').replace(/\s+/g, ' ').slice(0, 280))
      .slice(0, 3);
  } catch { return []; }
}

async function main() {
  const { offers } = loadOffers();
  const known = [...new Set(offers.flatMap((o) => [o.provider.toLowerCase(), new URL(o.url).hostname.replace(/^www\./, '').split('.').slice(-2, -1)[0]]))].filter((k) => k.length > 2);
  const lines = [];
  const errors = [];

  const seen = new Set();
  const hits = [];
  for (const q of HN_QUERIES) {
    try {
      const url = `https://hn.algolia.com/api/v1/search_by_date?tags=story&query=${encodeURIComponent(q)}&advancedSyntax=true&restrictSearchableAttributes=title&numericFilters=created_at_i>${since},points>10`;
      for (const h of (await get(url)).hits) {
        if (seen.has(h.objectID)) continue;
        const hay = `${h.title || ''} ${h.url || ''}`.toLowerCase();
        const knownHit = known.some((p) => hay.includes(p));
        if (!TOPIC.test(h.title || '') || !(knownHit || DEV.test(h.title || ''))) continue;
        seen.add(h.objectID);
        hits.push(h);
      }
    } catch (e) { errors.push(`HN "${q}": ${e.message}`); }
  }
  hits.sort((a, b) => b.points - a.points);
  if (hits.length) {
    lines.push(`## Hacker News (last ${DAYS} days)\n`);
    for (const h of hits.slice(0, 30)) {
      const title = h.title || '';
      const hay = `${title} ${h.url || ''}`.toLowerCase();
      const tag = known.find((p) => hay.includes(p)) ? 'provider we track' : 'possibly new';
      lines.push(`- [ ] **${title}** (${h.points} points, ${tag})${h.url ? ` [link](${h.url})` : ''} [discussion](https://news.ycombinator.com/item?id=${h.objectID})`);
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
        lines.push(`\n## Recent commits to ${f.name}\n`);
        for (const e of entries.slice(0, 30)) {
          lines.push(`- [ ] ${e.title.replace(/\s+/g, ' ')} [view](${e.link})`);
          // Show the list lines the commit added, so the entry can be judged without opening it
          for (const added of await addedListLines(e.link)) lines.push(`  > ${added}`);
        }
      }
    } catch (err) { errors.push(`${f.name}: ${err.message}`); }
  }

  const body = lines.length
    ? `Candidates found by this week's automated search. Add a data file for anything worth listing, or reply below. Close this issue when you're done.\n\n${lines.join('\n')}`
    : 'No new candidates this week.';
  mkdirSync(join(ROOT, '.watch'), { recursive: true });
  writeFileSync(join(ROOT, '.watch', 'radar.md'), `${body}${errors.length ? `\n\n## Fetch errors\n\n${errors.map((e) => `- ${e}`).join('\n')}` : ''}\n\n---\n_Generated by the IndiePerks weekly radar_`);
  console.log(`✓ radar: ${hits.length} HN stories, ${errors.length} errors`);
}

main();
