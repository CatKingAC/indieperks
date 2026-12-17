// Daily change detection: fetch every official page listed in an offer's `sources`
// (unless `watch: false`), extract the main text, diff it against the previous
// snapshot in snapshots/, and write the result to .watch/report.json.
// It also keeps snapshots/checked.json, which the site reads to show when each entry was last checked:
//   { "<offer id>": { "checked": "YYYY-MM-DD", "since": "YYYY-MM-DD" } }
//   checked: the last day every watched source was fetched and its text had not changed
//   since:   the first day the bot took a snapshot of the entry
//   pending: the last day a watched page's text changed; the site ignores `checked` until a maintainer's review
//            (last_verified) catches up, or propose.mjs finds the change immaterial and clears it
//
// Usage: node scripts/watch.mjs [--only id1,id2] [--base-url http://localhost:8080]
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, loadOffers } from './lib.mjs';

const UA = 'IndiePerksBot/0.1 (+https://indieperks.dev/about/)';
const SNAP_DIR = join(ROOT, 'snapshots');
const OUT_DIR = join(ROOT, '.watch');
const args = process.argv.slice(2);
const only = args.includes('--only') ? new Set(args[args.indexOf('--only') + 1].split(',')) : null;
// For tests: redirect every request to a local fixture server
const baseOverride = args.includes('--base-url') ? args[args.indexOf('--base-url') + 1] : null;

export function slugForUrl(url) {
  const u = new URL(url);
  return `${u.hostname}${u.pathname}`.replace(/\/+$/, '').replace(/[^a-zA-Z0-9.-]+/g, '_');
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', middot: '·', times: '×', copy: '©', reg: '®', trade: '™' };

// Turn HTML into stable plain text: drop scripts, nav, header and footer; one line per block element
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
    // Drop common noise: copyright lines, bare numbers, cookie banners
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

// robots.txt per RFC 9309: groups of consecutive user-agent lines, our own group wins over "*",
// Allow/Disallow with "*" and "$" wildcards, the longest matching rule wins, Allow wins a tie.
export function parseRobots(text, agent = 'indieperksbot') {
  const groups = [];
  let current = null;
  let lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.split('#')[0].trim();
    const i = line.indexOf(':');
    if (i < 0) continue;
    const k = line.slice(0, i).trim().toLowerCase();
    const v = line.slice(i + 1).trim();
    if (k === 'user-agent') {
      if (!lastWasAgent) groups.push((current = { agents: [], rules: [] }));
      current.agents.push(v.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (current && (k === 'allow' || k === 'disallow')) current.rules.push({ allow: k === 'allow', path: v });
    }
  }
  const mine = groups.filter((g) => g.agents.some((a) => a !== '*' && agent.includes(a)));
  const chosen = mine.length ? mine : groups.filter((g) => g.agents.includes('*'));
  return chosen.flatMap((g) => g.rules).filter((r) => r.path);
}
export function robotsAllows(rules, pathAndQuery) {
  let best = null;
  for (const r of rules) {
    const re = new RegExp(`^${r.path.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$|\$$/, '$')}`);
    if (!re.test(pathAndQuery)) continue;
    if (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow)) best = r;
  }
  return !best || best.allow;
}

const robotsCache = new Map();
async function allowedByRobots(url) {
  const u = new URL(url);
  if (!robotsCache.has(u.origin)) {
    let rules = [];
    try {
      const res = await fetch(`${u.origin}/robots.txt`, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(15000) });
      if (res.ok) rules = parseRobots(await res.text());
    } catch { /* if robots.txt can't be fetched, treat it as allowed */ }
    robotsCache.set(u.origin, rules);
  }
  return robotsAllows(robotsCache.get(u.origin), u.pathname + u.search);
}

async function fetchText(url, fetchUrl = url) {
  const target = baseOverride ? `${baseOverride}/${slugForUrl(url)}.html` : fetchUrl;
  if (!baseOverride && !(await allowedByRobots(fetchUrl))) return { error: 'disallowed by robots.txt' };
  try {
    const res = await fetch(target, {
      headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' },
      redirect: 'follow',
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) return { error: `HTTP ${res.status}` };
    const finalUrl = new URL(res.url || target);
    if (!baseOverride && /(signin|login|auth)/i.test(finalUrl.pathname + finalUrl.hostname)) return { error: `redirected to a login page: ${finalUrl.href}` };
    const text = extractText(await res.text());
    if (text.length < 200) return { error: `page text too short (${text.length} chars); it may need JS rendering` };
    return { text };
  } catch (e) {
    return { error: e.name === 'TimeoutError' ? 'timed out' : e.message };
  }
}

// The first day an entry's snapshots were committed, from the snapshots branch history (needs a full clone)
function firstSnapshotDay(id) {
  try {
    const out = execFileSync('git', ['-C', SNAP_DIR, 'log', '--reverse', '--format=%cs', '--', id], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return out.split('\n')[0] || null;
  } catch {
    return null;
  }
}

async function main() {
  const { offers } = loadOffers();
  const report = { date: new Date().toISOString(), changed: [], failed: [], unchanged: 0, created: 0 };
  mkdirSync(OUT_DIR, { recursive: true });
  const day = report.date.slice(0, 10);
  const checkedFile = join(SNAP_DIR, 'checked.json');
  let checked = {};
  try {
    if (existsSync(checkedFile)) checked = JSON.parse(readFileSync(checkedFile, 'utf8'));
  } catch (e) {
    console.log(`! snapshots/checked.json is unreadable (${e.message}); starting a new one`);
  }
  // Drop entries that are no longer in the data (full runs only)
  if (!only) for (const id of Object.keys(checked)) if (!offers.some((o) => o.id === id)) delete checked[id];

  for (const o of offers) {
    if (only && !only.has(o.id)) continue;
    if (o.status === 'ended') continue;
    const watched = o.sources.filter((src) => src.watch !== false);
    let clean = watched.length > 0; // every watched source fetched, and none changed or was new
    for (const src of watched) {
      const file = join(SNAP_DIR, o.id, `${slugForUrl(src.url)}.txt`);
      const result = await fetchText(src.url, src.fetch);
      if (result.error) {
        report.failed.push({ id: o.id, url: src.url, error: result.error });
        console.log(`✗ ${o.id} ${src.url}：${result.error}`);
        clean = false;
        continue;
      }
      mkdirSync(join(SNAP_DIR, o.id), { recursive: true });
      if (!existsSync(file)) {
        writeFileSync(file, result.text);
        report.created += 1;
        clean = false;
        console.log(`+ ${o.id} ${src.url}: first snapshot`);
        continue;
      }
      const old = readFileSync(file, 'utf8');
      if (old === result.text) {
        report.unchanged += 1;
        continue;
      }
      const diff = lineDiff(old, result.text);
      if (!diff.added.length && !diff.removed.length) {
        writeFileSync(file, result.text); // only the line order changed
        continue;
      }
      writeFileSync(file, result.text);
      clean = false;
      (checked[o.id] ??= {}).pending = day;
      report.changed.push({ id: o.id, url: src.url, snapshot: file.replace(`${ROOT}/`, ''), ...diff });
      console.log(`~ ${o.id} ${src.url}: +${diff.added.length} -${diff.removed.length} lines`);
    }
    if (watched.length) {
      const entry = (checked[o.id] ??= {});
      entry.since ??= firstSnapshotDay(o.id) ?? day;
      if (clean) entry.checked = day;
    }
    await new Promise((r) => setTimeout(r, 500)); // be polite to providers' servers
  }
  writeFileSync(checkedFile, `${JSON.stringify(Object.fromEntries(Object.entries(checked).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);

  writeFileSync(join(OUT_DIR, 'report.json'), JSON.stringify(report, null, 2));
  console.log(`\nchanged ${report.changed.length}, failed ${report.failed.length}, unchanged ${report.unchanged}, new snapshots ${report.created}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
