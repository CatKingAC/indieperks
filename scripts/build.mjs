// Build the static site from data/offers and content/notes into dist/. No framework.
// English is served at /, Simplified Chinese at /zh/, linked with hreflang.
import { mkdirSync, writeFileSync, rmSync, cpSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import YAML from 'yaml';
import { marked } from 'marked';
import { ROOT, loadOffers, CATEGORIES, KINDS, OVER_LIMIT, daysSince, STALE_DAYS } from './lib.mjs';

export const SITE = 'https://indieperks.dev';
const REPO = 'https://github.com/CatKingAC/indieperks';
const X_HANDLE = 'CatKingAC';
const DIST = join(ROOT, 'dist');
const NOTES_DIR = join(ROOT, 'content', 'notes');
const LANGS = ['en', 'zh'];
const PREFIX = { en: '', zh: '/zh' };
const HTML_LANG = { en: 'en', zh: 'zh-CN' };

// ---------- UI strings ----------
const T = {
  en: {
    siteTitle: 'IndiePerks · Cloud credits and free tiers for indie developers',
    switchLabel: '中文', heroCmd: 'indieperks --for indie-devs --verified',
    heroH1: 'Cloud <em>credits</em> and <em>free tiers</em><br>indie developers can actually get',
    heroLede: (n) => `Cloudflare, Google, AWS, Vercel, Supabase and the AI platforms. Every entry tells you <b>whether you can apply on your own</b>, <b>what happens when you go over</b>, and <b>when it was last verified</b>. ${n} entries, open source, and a bot checks the official pages every day.`,
    stats: ['offers', 'self-apply', 'changes / 90d', 'last check'],
    recent: 'Recent changes', allChanges: 'all changes →',
    search: 'Search Cloudflare, databases, AI…   press / to focus',
    all: 'All', chips: { self: 'self-apply', nocard: 'no card', safe: 'never charges', showended: 'show retired' },
    resultAll: (n) => `// ${n} entries`, resultSome: (n, t) => `// showing ${n} of ${t}`, items: 'items',
    tags: { paused: 'paused', ending: 'shutting down', ended: 'retired', self: 'self-apply', vc: 'needs VC', nocard: 'no card', card: 'card required', noncommercial: 'non-commercial', over: 'over limit' },
    fresh: (d) => (d <= 0 ? 'verified today' : `verified ${d}d ago`), official: 'official ↗', free: 'FREE',
    facts: { provider: 'provider', max: 'max', over: 'over_limit', verified: 'last_verified', official: 'official' },
    details: 'Details', gotchas: 'Gotchas', changelog: 'Changelog', sources: 'Sources',
    manual: 'manual check', watched: 'watched daily',
    report: 'Report a change or mistake', edit: 'Edit on GitHub ↗',
    changesTitle: 'Recent changes', changesLede: 'Adjustments, shutdowns and new rules across credits and free tiers, newest first. Subscribe via <a href="/changes.xml">RSS</a>.',
    changesDesc: 'Latest changes to cloud credits and free tiers for indie developers.',
    notesTitle: 'Notes', notesLede: 'Occasional write-ups: applying for credits, combining free tiers, lessons learned.', noNotes: '// no posts yet',
    notesDesc: 'IndiePerks notes: applying for credits, combining free tiers, and lessons learned.',
    share: 'share:', copy: 'copy link', copied: 'copied ✓', allNotes: '← all notes',
    aboutTitle: 'About & contributing',
    footer: 'Data comes from official pages, and every entry shows when it was verified. Programs change often, so confirm on the official page before applying.',
    homeDesc: (n) => `Cloud credits, startup programs and long-term free tiers for indie developers. ${n} entries, each with verification date, eligibility and what happens when you exceed the limit.`,
    notFound: 'no such file or directory', backHome: 'Back to home',
    rssChanges: 'IndiePerks changes', rssNotes: 'IndiePerks notes',
  },
  zh: {
    siteTitle: 'IndiePerks · 独立开发者能拿的云额度和免费档',
    switchLabel: 'English', heroCmd: 'indieperks --lang zh --verified',
    heroH1: '独立开发者能拿的<br><em>云额度</em>和<em>免费档</em>',
    heroLede: (n) => `Cloudflare、Google、AWS、Vercel、Supabase、各家 AI 平台。每一条都写清楚<b>能不能自己申请</b>、<b>超额以后会怎样</b>，以及<b>哪天核实的</b>。共 ${n} 条，开源维护，机器人每天盯着官方页面。`,
    stats: ['offers', 'self-apply', 'changes / 90d', 'last check'],
    recent: '最近变化', allChanges: '全部变化 →',
    search: '搜索 Cloudflare、数据库、AI…   按 / 聚焦',
    all: '全部', chips: { self: '可自己申请', nocard: '不用绑卡', safe: '超额不扣钱', showended: '显示已下线' },
    resultAll: (n) => `// 共 ${n} 条`, resultSome: (n, t) => `// 筛出 ${n} / ${t} 条`, items: '条',
    tags: { paused: '暂停申请', ending: '即将下线', ended: '已下线', self: '可自己申请', vc: '需风投背书', nocard: '不用绑卡', card: '要绑卡', noncommercial: '不能商用', over: '超额' },
    fresh: (d) => (d <= 0 ? '今天核实' : `${d} 天前核实`), official: '官方页面 ↗', free: 'FREE',
    facts: { provider: '提供方', max: '最高额度', over: '超额后', verified: '上次核实', official: '官方页面' },
    details: '详情', gotchas: '要注意的坑', changelog: '变更记录', sources: '数据来源',
    manual: '需手动核实', watched: '每日自动检测',
    report: '报告变化或错误', edit: '在 GitHub 上修改 ↗',
    changesTitle: '最近变化', changesLede: '各家额度和免费档的调整、下线和新规则，按时间倒序。可以用 <a href="/zh/changes.xml">RSS</a> 订阅。',
    changesDesc: '独立开发者云额度、免费档的最新调整和下线记录。',
    notesTitle: '笔记', notesLede: '偶尔写写：额度怎么申请、免费档怎么搭、踩过的坑。', noNotes: '// 还没有文章',
    notesDesc: 'IndiePerks 笔记：独立开发者的额度申请、免费档组合和踩坑记录。',
    share: '分享：', copy: '复制链接', copied: '已复制 ✓', allNotes: '← 所有笔记',
    aboutTitle: '关于和贡献',
    footer: '数据来自各家官方页面，每条都标了核实日期。额度和条件经常调整，申请前请点开官方链接确认。',
    homeDesc: (n) => `独立开发者能拿的云额度、创业项目和长期免费档，共 ${n} 条，每条标注核实日期、申请门槛和超额后果。`,
    notFound: '没有这个页面', backHome: '回到首页',
    rssChanges: 'IndiePerks 变更', rssNotes: 'IndiePerks 笔记',
  },
};

const { offers, errors } = loadOffers();
if (errors.length) {
  console.error('Data has errors; run npm run validate first');
  process.exit(1);
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const linkify = (s) => esc(s).replace(/https?:\/\/[^\s）)，,]+/g, (u) => `<a href="${u}" rel="nofollow noopener">${u}</a>`);
const usd = (n) => (n == null ? '' : n >= 10000 ? `$${n / 1000}K` : `$${n.toLocaleString('en-US')}`);
const usdLong = (n, lang) => (n == null ? '' : lang === 'zh' ? (n >= 10000 ? `${n / 10000} 万美元` : `${n.toLocaleString('en-US')} 美元`) : `$${n.toLocaleString('en-US')}`);
const today = new Date().toISOString().slice(0, 10);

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

// ---------- notes (blog) ----------
// content/notes/YYYY-MM-DD-slug.md is English; an optional YYYY-MM-DD-slug.zh.md is the Chinese version.
function parseNote(file) {
  const raw = readFileSync(join(NOTES_DIR, file), 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing front matter`);
  const meta = YAML.parse(m[1]);
  for (const k of ['title', 'date']) if (!meta[k]) throw new Error(`${file}: missing ${k}`);
  const date = meta.date instanceof Date ? meta.date.toISOString().slice(0, 10) : String(meta.date);
  return { ...meta, date, tags: meta.tags ?? [], markdown: m[2], html: marked.parse(m[2]) };
}
function loadNotes() {
  if (!existsSync(NOTES_DIR)) return { en: [], zh: [] };
  const files = readdirSync(NOTES_DIR).filter((f) => f.endsWith('.md'));
  const out = { en: [], zh: [] };
  for (const file of files.filter((f) => !f.endsWith('.zh.md'))) {
    const slug = file.replace(/\.md$/, '').replace(/^\d{4}-\d{2}-\d{2}-/, '');
    const en = { ...parseNote(file), slug, file };
    if (en.draft) continue;
    const zhFile = file.replace(/\.md$/, '.zh.md');
    const zh = files.includes(zhFile) ? { ...parseNote(zhFile), slug, file: zhFile, hasZh: true } : { ...en, hasZh: false };
    out.en.push({ ...en, hasZh: zh.hasZh });
    out.zh.push(zh);
  }
  for (const l of LANGS) out[l].sort((a, b) => b.date.localeCompare(a.date));
  return out;
}
const notes = loadNotes();

// ---------- components ----------
function freshness(o, t) {
  const d = daysSince(o.last_verified);
  return `<span class="fresh ${d > STALE_DAYS ? 'stale' : 'fresh'}" title="${o.last_verified}"><i></i>${t.fresh(d)}</span>`;
}

function tagList(o, lang) {
  const g = T[lang].tags;
  const t = [];
  if (o.status !== 'active') t.push(['warn', g[o.status]]);
  if (o.self_apply === true) t.push(['good', g.self]);
  if (o.self_apply === false) t.push(['', g.vc]);
  if (o.needs_card === false) t.push(['good', g.nocard]);
  if (o.needs_card === true) t.push(['', g.card]);
  if (o.commercial_ok === false) t.push(['warn', g.noncommercial]);
  if (o.over_limit !== 'unknown') t.push([o.over_limit === 'stop-no-charge' ? 'good' : 'warn', `${g.over}: ${OVER_LIMIT[o.over_limit][lang]}`]);
  return t.map(([c, l]) => `<span class="tag ${c}">#${esc(l)}</span>`).join('');
}

// path is language-neutral, e.g. "/o/x/"; alternates are generated from it.
function layout({ lang, title, description, path, body, active = '', head = '', alt = true }) {
  const t = T[lang];
  const p = PREFIX[lang];
  const full = title ? `${title} · IndiePerks` : t.siteTitle;
  const other = lang === 'en' ? 'zh' : 'en';
  const nav = [['/', 'perks'], ['/changes/', 'changes'], ['/notes/', 'notes'], ['/about/', 'about']];
  const hreflang = alt
    ? `<link rel="alternate" hreflang="en" href="${SITE}${path}">
<link rel="alternate" hreflang="zh-Hans" href="${SITE}/zh${path}">
<link rel="alternate" hreflang="x-default" href="${SITE}${path}">`
    : '';
  return `<!doctype html>
<html lang="${HTML_LANG[lang]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#0a0b0d">
<link rel="canonical" href="${SITE}${p}${path}">
${hreflang}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="${esc(t.rssChanges)}" href="${SITE}${p}/changes.xml">
<link rel="alternate" type="application/rss+xml" title="${esc(t.rssNotes)}" href="${SITE}${p}/notes.xml">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${p}${path}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${lang === 'en' ? 'en_US' : 'zh_CN'}">
<meta name="twitter:card" content="summary">
<meta name="twitter:creator" content="@${X_HANDLE}">
<link rel="stylesheet" href="/style.css">
${head}
</head>
<body data-lang="${lang}">
<div class="bg" aria-hidden="true"></div>
<header class="top"><div class="wrap">
  <a class="logo" href="${p}/"><span class="prompt">~/</span>indieperks<span class="cursor">_</span></a>
  <nav>${nav.map(([href, key]) => `<a href="${p}${href}"${active === key ? ' aria-current="page"' : ''}>${key}</a>`).join('')}<a href="${REPO}" class="gh">github ↗</a><a class="lang" href="${PREFIX[other]}${alt ? path : '/'}" hreflang="${other === 'zh' ? 'zh-Hans' : 'en'}" lang="${HTML_LANG[other]}">${t.switchLabel}</a></nav>
</div></header>
<main class="wrap">
${body}
</main>
<footer class="wrap foot">
  <p>${esc(t.footer)}</p>
  <p class="mono">MIT (code) · CC BY 4.0 (data) · <a href="${REPO}">github</a> · <a href="${p}/changes.xml">rss</a> · <a href="/data.json">data.json</a> · <a href="https://x.com/${X_HANDLE}">@${X_HANDLE}</a></p>
</footer>
<script src="/site.js" defer></script>
</body>
</html>`;
}

function card(o, i, lang) {
  const t = T[lang];
  const v = view(o, lang);
  const p = PREFIX[lang];
  const search = [o.name, v.name, o.provider, o.summary, v.summary, CATEGORIES[o.category].en, CATEGORIES[o.category].zh, o.id].join(' ').toLowerCase();
  return `<article class="card reveal" style="view-transition-name:c-${o.id};--i:${i % 12}" data-kind="${o.kind}" data-cat="${o.category}" data-self="${o.self_apply}" data-card="${o.needs_card}" data-status="${o.status}" data-over="${o.over_limit}" data-q="${esc(search)}">
  <div class="card-head">
    <span class="cat mono">${esc(o.category)}</span>
    ${o.max_usd ? `<span class="amount mono">${usd(o.max_usd)}</span>` : o.kind === 'free-tier' ? `<span class="amount free mono">${t.free}</span>` : ''}
  </div>
  <h3><a href="${p}/o/${o.id}/" style="view-transition-name:t-${o.id}">${esc(v.name)}</a></h3>
  <p class="summary">${esc(v.summary)}</p>
  <div class="tags">${tagList(o, lang)}</div>
  <div class="meta mono">${freshness(o, t)}<a href="${esc(o.url)}" rel="nofollow noopener">${t.official}</a></div>
</article>`;
}

function allChanges(lang) {
  return offers.flatMap((o) => view(o, lang).changes.map((c) => ({ ...c, offer: view(o, lang) }))).sort((a, b) => b.date.localeCompare(a.date));
}

// ---------- pages ----------
function indexPage(lang) {
  const t = T[lang];
  const p = PREFIX[lang];
  const order = (o) => ({ active: 0, paused: 1, ending: 2, ended: 3 })[o.status];
  const sorted = [...offers].sort((a, b) => order(a) - order(b) || (b.max_usd ?? 0) - (a.max_usd ?? 0) || a.name.localeCompare(b.name));
  let n = 0;
  const section = (kind) => `<section class="kind" data-kind-section="${kind}">
  <h2 class="sec"><span class="mono">// </span>${KINDS[kind][lang]}<span class="count mono" data-count-for="${kind}"></span></h2>
  <div class="grid">${sorted.filter((o) => o.kind === kind).map((o) => card(o, n++, lang)).join('\n')}</div>
</section>`;
  const selfApply = offers.filter((o) => o.self_apply && o.status === 'active').length;
  const recent90 = allChanges(lang).filter((c) => daysSince(c.date) <= 90).length;
  const recent = allChanges(lang).slice(0, 5);
  const chip = (id) => `<button type="button" class="chip" data-filter="${id}" aria-pressed="false">#${t.chips[id]}</button>`;
  const body = `
<section class="hero">
  <p class="term mono"><span class="prompt">$</span> <span class="typed">${t.heroCmd}</span></p>
  <h1>${t.heroH1}</h1>
  <p class="lede">${t.heroLede(offers.length)}</p>
  <dl class="stats mono">
    <div><dt>${t.stats[0]}</dt><dd data-countup="${offers.length}">${offers.length}</dd></div>
    <div><dt>${t.stats[1]}</dt><dd data-countup="${selfApply}">${selfApply}</dd></div>
    <div><dt>${t.stats[2]}</dt><dd data-countup="${recent90}">${recent90}</dd></div>
    <div><dt>${t.stats[3]}</dt><dd>${esc(offers.map((o) => o.last_verified).sort().at(-1))}</dd></div>
  </dl>
</section>
${recent.length ? `<section class="log reveal"><h2 class="sec"><span class="mono">// </span>${t.recent}</h2><ul>${recent.map((c) => `<li><time class="mono">${c.date}</time><a href="${p}/o/${c.offer.id}/">${esc(c.offer.name)}</a><span>${esc(c.note)}</span></li>`).join('')}</ul><a class="more mono" href="${p}/changes/">${t.allChanges}</a></section>` : ''}
<section class="filters" id="filters" aria-label="filters" data-result-all="${esc(t.resultAll('{n}'))}" data-result-some="${esc(t.resultSome('{n}', '{t}'))}" data-items="${esc(t.items)}">
  <div class="search"><span class="mono">&gt;</span><input type="search" id="q" placeholder="${esc(t.search)}" aria-label="search" autocomplete="off"></div>
  <div class="chips" role="group" aria-label="category">
    <button type="button" class="chip cat-chip" data-cat="" aria-pressed="true">#${t.all}</button>
    ${Object.entries(CATEGORIES).map(([k, v]) => `<button type="button" class="chip cat-chip" data-cat="${k}" aria-pressed="false">#${v[lang]}</button>`).join('')}
  </div>
  <div class="chips" role="group" aria-label="conditions">${chip('self')}${chip('nocard')}${chip('safe')}${chip('showended')}</div>
  <p class="result mono" aria-live="polite"></p>
</section>
${section('credits')}
${section('free-tier')}`;
  return layout({ lang, title: '', description: t.homeDesc(offers.length), path: '/', body, active: 'perks' });
}

function offerPage(o, lang) {
  const t = T[lang];
  const p = PREFIX[lang];
  const v = view(o, lang);
  const list = (items) => `<ul class="bullets">${items.map((i) => `<li>${linkify(i)}</li>`).join('')}</ul>`;
  const editUrl = `${REPO}/edit/main/data/offers/${o.id}.yaml`;
  const issueUrl = `${REPO}/issues/new?template=report-change.yml&title=${encodeURIComponent(`[change] ${o.name}`)}`;
  const body = `
<p class="crumbs mono"><a href="${p}/">~/perks</a> / ${esc(o.kind)} / ${esc(o.category)} / <b>${esc(o.id)}</b></p>
<h1 class="page-title" style="view-transition-name:t-${o.id}">${esc(v.name)}</h1>
<p class="lede">${esc(v.summary)}</p>
<div class="tags">${tagList(o, lang)}</div>
<dl class="facts mono reveal">
  <dt>${t.facts.provider}</dt><dd>${esc(o.provider)}</dd>
  ${o.max_usd ? `<dt>${t.facts.max}</dt><dd class="hl">${usdLong(o.max_usd, lang)}</dd>` : ''}
  <dt>${t.facts.over}</dt><dd>${esc(OVER_LIMIT[o.over_limit][lang])}</dd>
  <dt>${t.facts.verified}</dt><dd>${o.last_verified} ${freshness(o, t)}</dd>
  <dt>${t.facts.official}</dt><dd><a href="${esc(o.url)}" rel="nofollow noopener">${esc(o.url)}</a></dd>
</dl>
<h2 class="sec reveal"><span class="mono">// </span>${t.details}</h2>
${list(v.details)}
${v.gotchas.length ? `<h2 class="sec reveal"><span class="mono">// </span>${t.gotchas}</h2>${list(v.gotchas)}` : ''}
${v.changes.length ? `<h2 class="sec reveal"><span class="mono">// </span>${t.changelog}</h2><ul class="timeline">${[...v.changes].sort((a, b) => b.date.localeCompare(a.date)).map((c) => `<li class="reveal"><time class="mono">${c.date}</time><span>${esc(c.note)}</span></li>`).join('')}</ul>` : ''}
<h2 class="sec reveal"><span class="mono">// </span>${t.sources}</h2>
<ul class="bullets mono small">${o.sources.map((s) => `<li><a href="${esc(s.url)}" rel="nofollow noopener">${esc(s.url)}</a>${s.note ? ` (${esc(s.note)})` : ''} ${s.watch === false ? `<span class="tag warn">#${t.manual}</span>` : `<span class="tag good">#${t.watched}</span>`}</li>`).join('')}</ul>
<p class="actions"><a class="btn" href="${issueUrl}">${t.report}</a><a class="btn ghost" href="${editUrl}">${t.edit}</a></p>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: v.name, description: v.summary, inLanguage: HTML_LANG[lang], dateModified: o.last_verified, url: `${SITE}${p}/o/${o.id}/` })}</script>`;
  return layout({ lang, title: v.name, description: `${v.name}: ${v.summary} (${o.last_verified})`, path: `/o/${o.id}/`, body, active: 'perks' });
}

function changesPage(lang) {
  const t = T[lang];
  const p = PREFIX[lang];
  const body = `<h1 class="page-title">${t.changesTitle}</h1>
<p class="lede">${t.changesLede}</p>
<ul class="timeline">${allChanges(lang).map((c) => `<li class="reveal"><time class="mono">${c.date}</time><span><a href="${p}/o/${c.offer.id}/">${esc(c.offer.name)}</a>: ${esc(c.note)}</span></li>`).join('')}</ul>`;
  return layout({ lang, title: t.changesTitle, description: t.changesDesc, path: '/changes/', body, active: 'changes' });
}

function notesIndex(lang) {
  const t = T[lang];
  const p = PREFIX[lang];
  const body = `<h1 class="page-title">${t.notesTitle}</h1>
<p class="lede">${t.notesLede} <a href="${p}/notes.xml">RSS</a></p>
<div class="notes">${notes[lang].map((n) => `<a class="note-card reveal" href="${p}/notes/${n.slug}/">
  <time class="mono">${n.date}</time>
  <h3 style="view-transition-name:n-${n.slug}">${esc(n.title)}</h3>
  ${n.summary ? `<p>${esc(n.summary)}</p>` : ''}
  <div class="tags">${n.tags.map((g) => `<span class="tag">#${esc(g)}</span>`).join('')}</div>
</a>`).join('') || `<p class="mono">${t.noNotes}</p>`}</div>`;
  return layout({ lang, title: t.notesTitle, description: t.notesDesc, path: '/notes/', body, active: 'notes' });
}

function notePage(n, lang) {
  const t = T[lang];
  const p = PREFIX[lang];
  const url = `${SITE}${p}/notes/${n.slug}/`;
  const u = encodeURIComponent(url);
  const ti = encodeURIComponent(n.title);
  const shares = [
    ['X', `https://x.com/intent/post?text=${ti}&url=${u}&via=${X_HANDLE}`],
    ['Hacker News', `https://news.ycombinator.com/submitlink?u=${u}&t=${ti}`],
    ['Reddit', `https://www.reddit.com/submit?url=${u}&title=${ti}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ['Weibo', `https://service.weibo.com/share/share.php?url=${u}&title=${ti}`],
    ['Telegram', `https://t.me/share/url?url=${u}&text=${ti}`],
  ];
  const body = `<p class="crumbs mono"><a href="${p}/notes/">~/notes</a> / <b>${esc(n.slug)}</b></p>
<article class="prose" lang="${lang === 'zh' && !n.hasZh ? 'en' : HTML_LANG[lang]}">
  <h1 class="page-title" style="view-transition-name:n-${n.slug}">${esc(n.title)}</h1>
  <p class="mono muted">${n.date}${n.tags.length ? ` · ${n.tags.map((g) => `#${esc(g)}`).join(' ')}` : ''}</p>
  ${n.html}
</article>
<div class="share" aria-label="share">
  <span class="mono muted">${t.share}</span>
  ${shares.map(([name, href]) => `<a class="chip" href="${href}" target="_blank" rel="noopener">#${name}</a>`).join('')}
  <button type="button" class="chip" data-copy="${url}" data-copied="${esc(t.copied)}">#${t.copy}</button>
</div>
<p class="actions"><a class="btn ghost" href="${p}/notes/">${t.allNotes}</a></p>`;
  return layout({ lang, title: n.title, description: n.summary || n.title, path: `/notes/${n.slug}/`, body, active: 'notes', head: `<meta property="article:published_time" content="${n.date}">` });
}

const ABOUT = {
  en: () => `<p>IndiePerks collects the credits, startup programs and long-term free tiers that cloud platforms, databases, AI providers and dev tools offer indie developers. Unlike other lists, every entry states:</p>
<ul>
  <li><strong>When it was verified</strong>: the date someone read the official page. Anything older than ${STALE_DAYS} days is flagged.</li>
  <li><strong>Who can apply</strong>: whether you can apply on your own, or need a VC or accelerator referral.</li>
  <li><strong>What happens when you go over</strong>: the service stops, gets paused, or starts charging.</li>
  <li><strong>What changed</strong>: recent adjustments and shutdowns.</li>
</ul>
<h2>How it stays fresh</h2>
<p>A bot fetches the official page of every entry daily and compares it with the last snapshot. When a page changes, an LLM drafts the update and must quote the official text as evidence; a pull request is opened, and a maintainer reviews it before it's merged. Every week it also scans Hacker News and similar lists for new programs.</p>
<h2>How to contribute</h2>
<ul>
  <li>Found something outdated or wrong: click "Report a change or mistake" on the entry, or <a href="${REPO}/issues/new/choose">open an issue</a>.</li>
  <li>Edit directly: every entry is one YAML file in <code>data/offers/</code>. Edit it and open a PR with the official link and a quote.</li>
  <li>Suggest a new service: <a href="${REPO}/issues/new?template=new-offer.yml">submit it here</a>.</li>
</ul>
<h2>Disclaimer</h2>
<p>Content is summarized from public official pages and is for reference only; the official page always wins. Sponsorships, if any, will be clearly labeled and never affect the data or the ordering.</p>
<p>Code is MIT licensed; data is CC BY 4.0. Please credit IndiePerks with a link when you reuse it.</p>`,
  zh: () => `<p>IndiePerks 收集各家云平台、数据库、AI 平台和开发工具给独立开发者的额度、创业项目和长期免费档。和别的清单不同的是，每一条都写明：</p>
<ul>
  <li><strong>核实日期</strong>：哪天读过官方页面。超过 ${STALE_DAYS} 天没核实的会标黄。</li>
  <li><strong>申请门槛</strong>：能不能自己申请，还是需要风投或孵化器背书。</li>
  <li><strong>超额后会怎样</strong>：只停服务、会被暂停，还是会开始扣钱。</li>
  <li><strong>变更记录</strong>：最近改了什么、什么时候下线。</li>
</ul>
<h2>怎么保持更新</h2>
<p>机器人每天抓取每一条的官方页面，和上次的快照比对。页面有变化时，用大模型整理出改动，并附上官方原文作为证据，自动开一个 Pull Request，由维护者人工核对后合并。每周还会扫一遍 Hacker News 和同类清单，把可能的新项目列出来。</p>
<h2>怎么贡献</h2>
<ul>
  <li>发现过期或错误：在对应页面点「报告变化或错误」，或者<a href="${REPO}/issues/new/choose">开一个 Issue</a>。</li>
  <li>直接修改：每条数据是 <code>data/offers/</code> 下的一个 YAML 文件，改完开 PR 即可，请附上官方链接和原文。</li>
  <li>推荐新服务：<a href="${REPO}/issues/new?template=new-offer.yml">提交新服务</a>。</li>
</ul>
<h2>声明</h2>
<p>本站内容整理自官方公开页面，仅供参考，以官方页面为准。赞助（如有）不会影响数据内容和排序，并会明确标注。</p>
<p>代码使用 MIT 许可证，数据使用 CC BY 4.0，引用请注明来自 IndiePerks 并附链接。</p>`,
};

function aboutPage(lang) {
  const t = T[lang];
  const body = `<h1 class="page-title">${t.aboutTitle}</h1><div class="prose">${ABOUT[lang]()}</div>`;
  return layout({ lang, title: t.aboutTitle, description: t.notesDesc, path: '/about/', body, active: 'about' });
}

function rss({ title, link, description, lang, items }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>${esc(title)}</title>
<link>${link}</link>
<description>${esc(description)}</description>
<language>${HTML_LANG[lang]}</language>
${items.map((i) => `<item>
  <title>${esc(i.title)}</title>
  <link>${i.link}</link>
  <guid isPermaLink="${i.guid ? 'false' : 'true'}">${esc(i.guid || i.link)}</guid>
  <pubDate>${new Date(`${i.date}T00:00:00Z`).toUTCString()}</pubDate>
  <description>${esc(i.description)}</description>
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

const paths = ['/', '/changes/', '/about/', '/notes/', ...notes.en.map((n) => `/notes/${n.slug}/`), ...offers.map((o) => `/o/${o.id}/`)];
for (const lang of LANGS) {
  const p = PREFIX[lang].slice(1);
  const at = (rel) => (p ? `${p}/${rel}` : rel);
  write(at('index.html'), indexPage(lang));
  write(at('changes/index.html'), changesPage(lang));
  write(at('about/index.html'), aboutPage(lang));
  write(at('notes/index.html'), notesIndex(lang));
  for (const n of notes[lang]) write(at(`notes/${n.slug}/index.html`), notePage(n, lang));
  for (const o of offers) write(at(`o/${o.id}/index.html`), offerPage(o, lang));
  write(at('changes.xml'), rss({
    title: T[lang].rssChanges, link: `${SITE}${PREFIX[lang]}/changes/`, description: T[lang].changesDesc, lang,
    items: allChanges(lang).slice(0, 50).map((c) => ({ title: `${c.offer.name}: ${c.note}`, link: `${SITE}${PREFIX[lang]}/o/${c.offer.id}/`, guid: `${lang}-${c.offer.id}-${c.date}-${c.note.slice(0, 20)}`, date: c.date, description: c.note })),
  }));
  write(at('notes.xml'), rss({
    title: T[lang].rssNotes, link: `${SITE}${PREFIX[lang]}/notes/`, description: T[lang].notesDesc, lang,
    items: notes[lang].map((n) => ({ title: n.title, link: `${SITE}${PREFIX[lang]}/notes/${n.slug}/`, date: n.date, description: n.summary || n.title })),
  }));
  write(at('404.html'), layout({ lang, title: '404', description: '404', path: '/404', alt: false, body: `<section class="hero"><p class="term mono"><span class="prompt">$</span> cd this-page</p><h1>404<br><em>${T[lang].notFound}</em></h1><p><a class="btn" href="${PREFIX[lang]}/">${T[lang].backHome}</a></p></section>` }));
}

// Raw Markdown (absolute links) and the dev.to manifest, for the Worker's cross-posting job
for (const n of notes.en) write(`notes/${n.slug}/index.md`, n.markdown.replace(/\]\((\/[^)]*)\)/g, `](${SITE}$1)`));
write('devto.json', JSON.stringify(notes.en.filter((n) => n.devto).map((n) => ({
  slug: n.slug, title: n.title, description: n.summary || '', tags: (n.devto_tags || []).slice(0, 4),
  canonical_url: `${SITE}/notes/${n.slug}/`, markdown_path: `/notes/${n.slug}/index.md`,
})), null, 2));

write('data.json', JSON.stringify({ generated: today, license: 'CC BY 4.0', source: SITE, offers }, null, 2));
// Sitemap with hreflang alternates for every page
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${paths.flatMap((u) => LANGS.map((lang) => `<url><loc>${SITE}${PREFIX[lang]}${u}</loc>
  <xhtml:link rel="alternate" hreflang="en" href="${SITE}${u}"/>
  <xhtml:link rel="alternate" hreflang="zh-Hans" href="${SITE}/zh${u}"/>
  <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${u}"/>
</url>`)).join('\n')}
</urlset>`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`✓ built ${paths.length * LANGS.length} pages into dist/ (${offers.length} offers, ${notes.en.length} notes, ${LANGS.length} languages)`);
