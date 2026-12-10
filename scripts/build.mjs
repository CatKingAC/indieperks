// 把 data/offers 和 content/notes 生成静态网站到 dist/。不依赖任何前端框架。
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

const { offers, errors } = loadOffers();
if (errors.length) {
  console.error('数据有错误，请先运行 npm run validate');
  process.exit(1);
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const linkify = (s) => esc(s).replace(/https?:\/\/[^\s）)，,]+/g, (u) => `<a href="${u}" rel="nofollow noopener">${u}</a>`);
const usd = (n) => (n == null ? '' : n >= 10000 ? `$${n / 1000}K` : `$${n.toLocaleString('en-US')}`);
const usdLong = (n) => (n == null ? '' : n >= 10000 ? `${n / 10000} 万美元` : `${n.toLocaleString('en-US')} 美元`);
const STATUS = { active: '', paused: '暂停申请', ending: '即将下线', ended: '已下线' };
const today = new Date().toISOString().slice(0, 10);

// ---------- 博客（笔记） ----------
export function loadNotes() {
  if (!existsSync(NOTES_DIR)) return [];
  return readdirSync(NOTES_DIR)
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const raw = readFileSync(join(NOTES_DIR, file), 'utf8');
      const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
      if (!m) throw new Error(`${file} 缺少开头的 --- 元数据块`);
      const meta = YAML.parse(m[1]);
      for (const k of ['title', 'date']) if (!meta[k]) throw new Error(`${file} 缺少 ${k}`);
      const date = meta.date instanceof Date ? meta.date.toISOString().slice(0, 10) : String(meta.date);
      const slug = file.replace(/\.md$/, '').replace(/^\d{4}-\d{2}-\d{2}-/, '');
      return { ...meta, date, slug, file, tags: meta.tags ?? [], markdown: m[2], html: marked.parse(m[2]) };
    })
    .filter((n) => !n.draft)
    .sort((a, b) => b.date.localeCompare(a.date));
}
const notes = loadNotes();

// ---------- 小组件 ----------
function freshness(o) {
  const d = daysSince(o.last_verified);
  const cls = d > STALE_DAYS ? 'stale' : 'fresh';
  const label = d <= 0 ? 'verified today' : `verified ${d}d ago`;
  return `<span class="fresh ${cls}" title="上次核实：${o.last_verified}"><i></i>${label}</span>`;
}

function tagList(o) {
  const t = [];
  if (STATUS[o.status]) t.push(['warn', STATUS[o.status]]);
  if (o.self_apply === true) t.push(['good', '可自己申请']);
  if (o.self_apply === false) t.push(['', '需风投背书']);
  if (o.needs_card === false) t.push(['good', '不用绑卡']);
  if (o.needs_card === true) t.push(['', '要绑卡']);
  if (o.commercial_ok === false) t.push(['warn', '不能商用']);
  if (o.over_limit !== 'unknown') t.push([o.over_limit === 'stop-no-charge' ? 'good' : 'warn', `超额：${OVER_LIMIT[o.over_limit]}`]);
  return t.map(([c, l]) => `<span class="tag ${c}">#${esc(l)}</span>`).join('');
}

function layout({ title, description, path, body, active = '', head = '' }) {
  const full = title ? `${title} · IndiePerks` : 'IndiePerks · 独立开发者能拿的云额度和免费档';
  const nav = [['/', 'perks', 'perks'], ['/changes/', 'changes', 'changes'], ['/notes/', 'notes', 'notes'], ['/about/', 'about', 'about']];
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#0a0b0d">
<link rel="canonical" href="${SITE}${path}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="IndiePerks 变更" href="${SITE}/changes.xml">
<link rel="alternate" type="application/rss+xml" title="IndiePerks 笔记" href="${SITE}/notes.xml">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary">
<meta name="twitter:creator" content="@${X_HANDLE}">
<link rel="stylesheet" href="/style.css">
${head}
</head>
<body>
<div class="bg" aria-hidden="true"></div>
<header class="top"><div class="wrap">
  <a class="logo" href="/"><span class="prompt">~/</span>indieperks<span class="cursor">_</span></a>
  <nav>${nav.map(([href, key, label]) => `<a href="${href}"${active === key ? ' aria-current="page"' : ''}>${label}</a>`).join('')}<a href="${REPO}" class="gh">github ↗</a></nav>
</div></header>
<main class="wrap">
${body}
</main>
<footer class="wrap foot">
  <p>数据来自各家官方页面，每条都标了核实日期。额度和条件经常调整，申请前请点开官方链接确认。</p>
  <p class="mono">MIT (code) · CC BY 4.0 (data) · <a href="${REPO}">github</a> · <a href="/changes.xml">rss</a> · <a href="/data.json">data.json</a> · <a href="https://x.com/${X_HANDLE}">@${X_HANDLE}</a></p>
</footer>
<script src="/site.js" defer></script>
</body>
</html>`;
}

function card(o, i) {
  const search = [o.name, o.provider, o.summary, CATEGORIES[o.category], o.id].join(' ').toLowerCase();
  return `<article class="card reveal" style="view-transition-name:c-${o.id};--i:${i % 12}" data-kind="${o.kind}" data-cat="${o.category}" data-self="${o.self_apply}" data-card="${o.needs_card}" data-status="${o.status}" data-over="${o.over_limit}" data-q="${esc(search)}">
  <div class="card-head">
    <span class="cat mono">${esc(o.category)}</span>
    ${o.max_usd ? `<span class="amount mono">${usd(o.max_usd)}</span>` : o.kind === 'free-tier' ? '<span class="amount free mono">FREE</span>' : ''}
  </div>
  <h3><a href="/o/${o.id}/" style="view-transition-name:t-${o.id}">${esc(o.name)}</a></h3>
  <p class="summary">${esc(o.summary)}</p>
  <div class="tags">${tagList(o)}</div>
  <div class="meta mono">${freshness(o)}<a href="${esc(o.url)}" rel="nofollow noopener">official ↗</a></div>
</article>`;
}

function allChanges() {
  return offers.flatMap((o) => o.changes.map((c) => ({ ...c, offer: o }))).sort((a, b) => b.date.localeCompare(a.date));
}

// ---------- 页面 ----------
function indexPage() {
  const order = (o) => ({ active: 0, paused: 1, ending: 2, ended: 3 })[o.status];
  const sorted = [...offers].sort((a, b) => order(a) - order(b) || (b.max_usd ?? 0) - (a.max_usd ?? 0) || a.name.localeCompare(b.name));
  let n = 0;
  const section = (kind) => `<section class="kind" data-kind-section="${kind}">
  <h2 class="sec"><span class="mono">// </span>${KINDS[kind]}<span class="count mono" data-count-for="${kind}"></span></h2>
  <div class="grid">${sorted.filter((o) => o.kind === kind).map((o) => card(o, n++)).join('\n')}</div>
</section>`;
  const selfApplyCount = offers.filter((o) => o.self_apply && o.status === 'active').length;
  const recent30 = allChanges().filter((c) => daysSince(c.date) <= 90).length;
  const recent = allChanges().slice(0, 5);
  const chip = (id, label) => `<button type="button" class="chip" data-filter="${id}" aria-pressed="false">#${label}</button>`;
  const body = `
<section class="hero">
  <p class="term mono"><span class="prompt">$</span> <span class="typed">indieperks --for indie-devs --verified</span></p>
  <h1>独立开发者能拿的<br><em>云额度</em>和<em>免费档</em></h1>
  <p class="lede">Cloudflare、Google、AWS、Vercel、Supabase、各家 AI 平台。每一条都写清楚<b>能不能自己申请</b>、<b>超额以后会怎样</b>，以及<b>哪天核实的</b>。开源，社区维护，机器人每天盯着官方页面。</p>
  <dl class="stats mono">
    <div><dt>offers</dt><dd data-countup="${offers.length}">${offers.length}</dd></div>
    <div><dt>self-apply</dt><dd data-countup="${selfApplyCount}">${selfApplyCount}</dd></div>
    <div><dt>changes / 90d</dt><dd data-countup="${recent30}">${recent30}</dd></div>
    <div><dt>last check</dt><dd>${esc(offers.map((o) => o.last_verified).sort().at(-1))}</dd></div>
  </dl>
</section>
${recent.length ? `<section class="log reveal"><h2 class="sec"><span class="mono">// </span>最近变化</h2><ul>${recent.map((c) => `<li><time class="mono">${c.date}</time><a href="/o/${c.offer.id}/">${esc(c.offer.name)}</a><span>${esc(c.note)}</span></li>`).join('')}</ul><a class="more mono" href="/changes/">all changes →</a></section>` : ''}
<section class="filters" id="filters" aria-label="筛选">
  <div class="search"><span class="mono">&gt;</span><input type="search" id="q" placeholder="搜索 Cloudflare、数据库、AI…   按 / 聚焦" aria-label="搜索" autocomplete="off"></div>
  <div class="chips" role="group" aria-label="类别">
    <button type="button" class="chip cat-chip" data-cat="" aria-pressed="true">#全部</button>
    ${Object.entries(CATEGORIES).map(([k, v]) => `<button type="button" class="chip cat-chip" data-cat="${k}" aria-pressed="false">#${v}</button>`).join('')}
  </div>
  <div class="chips" role="group" aria-label="条件">
    ${chip('self', '可自己申请')}${chip('nocard', '不用绑卡')}${chip('safe', '超额不扣钱')}${chip('showended', '显示已下线')}
  </div>
  <p class="result mono" aria-live="polite"></p>
</section>
${section('credits')}
${section('free-tier')}`;
  return layout({ title: '', description: `独立开发者能拿的云额度、创业项目和长期免费档，共 ${offers.length} 条，每条标注核实日期、申请门槛和超额后果。`, path: '/', body, active: 'perks' });
}

function offerPage(o) {
  const list = (items) => `<ul class="bullets">${items.map((i) => `<li>${linkify(i)}</li>`).join('')}</ul>`;
  const editUrl = `${REPO}/edit/main/data/offers/${o.id}.yaml`;
  const issueUrl = `${REPO}/issues/new?template=report-change.yml&title=${encodeURIComponent(`[变更] ${o.name}`)}`;
  const body = `
<p class="crumbs mono"><a href="/">~/perks</a> / ${esc(o.kind)} / ${esc(o.category)} / <b>${esc(o.id)}</b></p>
<h1 class="page-title" style="view-transition-name:t-${o.id}">${esc(o.name)}</h1>
<p class="lede">${esc(o.summary)}</p>
<div class="tags">${tagList(o)}</div>
<dl class="facts mono reveal">
  <dt>provider</dt><dd>${esc(o.provider)}</dd>
  ${o.max_usd ? `<dt>max</dt><dd class="hl">${usdLong(o.max_usd)}</dd>` : ''}
  <dt>over_limit</dt><dd>${esc(OVER_LIMIT[o.over_limit])}</dd>
  <dt>last_verified</dt><dd>${o.last_verified} ${freshness(o)}</dd>
  <dt>official</dt><dd><a href="${esc(o.url)}" rel="nofollow noopener">${esc(o.url)}</a></dd>
</dl>
<h2 class="sec reveal"><span class="mono">// </span>详情</h2>
${list(o.details)}
${o.gotchas.length ? `<h2 class="sec reveal"><span class="mono">// </span>要注意的坑</h2>${list(o.gotchas)}` : ''}
${o.changes.length ? `<h2 class="sec reveal"><span class="mono">// </span>变更记录</h2><ul class="timeline">${[...o.changes].sort((a, b) => b.date.localeCompare(a.date)).map((c) => `<li class="reveal"><time class="mono">${c.date}</time><span>${esc(c.note)}</span></li>`).join('')}</ul>` : ''}
<h2 class="sec reveal"><span class="mono">// </span>数据来源</h2>
<ul class="bullets mono small">${o.sources.map((s) => `<li><a href="${esc(s.url)}" rel="nofollow noopener">${esc(s.url)}</a>${s.note ? `（${esc(s.note)}）` : ''}${s.watch === false ? ' <span class="tag warn">#需手动核实</span>' : ' <span class="tag good">#每日自动检测</span>'}</li>`).join('')}</ul>
<p class="actions"><a class="btn" href="${issueUrl}">报告变化或错误</a><a class="btn ghost" href="${editUrl}">在 GitHub 上修改 ↗</a></p>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: o.name, description: o.summary, dateModified: o.last_verified, url: `${SITE}/o/${o.id}/` })}</script>`;
  return layout({ title: o.name, description: `${o.name}：${o.summary}（${o.last_verified} 核实）`, path: `/o/${o.id}/`, body, active: 'perks' });
}

function changesPage() {
  const body = `<h1 class="page-title">最近变化</h1>
<p class="lede">各家额度和免费档的调整、下线和新规则，按时间倒序。可以用 <a href="/changes.xml">RSS</a> 订阅。</p>
<ul class="timeline">${allChanges().map((c) => `<li class="reveal"><time class="mono">${c.date}</time><span><a href="/o/${c.offer.id}/">${esc(c.offer.name)}</a>：${esc(c.note)}</span></li>`).join('')}</ul>`;
  return layout({ title: '最近变化', description: '独立开发者云额度、免费档的最新调整和下线记录。', path: '/changes/', body, active: 'changes' });
}

function notesIndex() {
  const body = `<h1 class="page-title">笔记</h1>
<p class="lede">偶尔写写：额度怎么申请、免费档怎么搭、踩过的坑。<a href="/notes.xml">RSS</a></p>
<div class="notes">${notes.map((n) => `<a class="note-card reveal" href="/notes/${n.slug}/">
  <time class="mono">${n.date}</time>
  <h3 style="view-transition-name:n-${n.slug}">${esc(n.title)}</h3>
  ${n.summary ? `<p>${esc(n.summary)}</p>` : ''}
  <div class="tags">${n.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join('')}</div>
</a>`).join('') || '<p class="mono">// 还没有文章</p>'}</div>`;
  return layout({ title: '笔记', description: 'IndiePerks 笔记：独立开发者的额度申请、免费档组合和踩坑记录。', path: '/notes/', body, active: 'notes' });
}

function notePage(n) {
  const url = `${SITE}/notes/${n.slug}/`;
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(n.title);
  const shares = [
    ['X', `https://x.com/intent/post?text=${t}&url=${u}&via=${X_HANDLE}`],
    ['Hacker News', `https://news.ycombinator.com/submitlink?u=${u}&t=${t}`],
    ['Reddit', `https://www.reddit.com/submit?url=${u}&title=${t}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ['微博', `https://service.weibo.com/share/share.php?url=${u}&title=${t}`],
    ['Telegram', `https://t.me/share/url?url=${u}&text=${t}`],
  ];
  const shareBar = `<div class="share" aria-label="分享">
  <span class="mono muted">share:</span>
  ${shares.map(([name, href]) => `<a class="chip" href="${href}" target="_blank" rel="noopener">#${name}</a>`).join('')}
  <button type="button" class="chip" data-copy="${url}">#复制链接</button>
</div>`;
  const body = `<p class="crumbs mono"><a href="/notes/">~/notes</a> / <b>${esc(n.slug)}</b></p>
<article class="prose">
  <h1 class="page-title" style="view-transition-name:n-${n.slug}">${esc(n.title)}</h1>
  <p class="mono muted">${n.date}${n.tags.length ? ` · ${n.tags.map((t) => `#${esc(t)}`).join(' ')}` : ''}</p>
  ${n.html}
</article>
${shareBar}
<p class="actions"><a class="btn ghost" href="/notes/">← 所有笔记</a></p>`;
  return layout({ title: n.title, description: n.summary || n.title, path: `/notes/${n.slug}/`, body, active: 'notes', head: `<meta property="article:published_time" content="${n.date}">` });
}

function aboutPage() {
  const body = `<h1 class="page-title">关于和贡献</h1>
<div class="prose">
<p>IndiePerks 收集各家云平台、数据库、AI 平台和开发工具给独立开发者的额度、创业项目和长期免费档。和别的清单不同的是，每一条都写明：</p>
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
<p>代码使用 MIT 许可证，数据使用 CC BY 4.0，引用请注明来自 IndiePerks 并附链接。</p>
</div>`;
  return layout({ title: '关于和贡献', description: 'IndiePerks 是开源的独立开发者额度追踪站，介绍数据来源、更新方式和贡献方法。', path: '/about/', body, active: 'about' });
}

function rss({ title, link, description, items }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>${esc(title)}</title>
<link>${link}</link>
<description>${esc(description)}</description>
<language>zh-CN</language>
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

rmSync(DIST, { recursive: true, force: true });
if (existsSync(join(ROOT, 'src', 'public'))) cpSync(join(ROOT, 'src', 'public'), DIST, { recursive: true });
write('index.html', indexPage());
write('changes/index.html', changesPage());
write('about/index.html', aboutPage());
write('notes/index.html', notesIndex());
for (const n of notes) {
  write(`notes/${n.slug}/index.html`, notePage(n));
  // 原始 Markdown（相对链接改成绝对链接），给 dev.to 转发用
  write(`notes/${n.slug}/index.md`, n.markdown.replace(/\]\((\/[^)]*)\)/g, `](${SITE}$1)`));
}
// 标了 devto: true 的笔记，由 Worker 的定时任务转发到 dev.to（canonical 指回本站）
write('devto.json', JSON.stringify(notes.filter((n) => n.devto).map((n) => ({
  slug: n.slug, title: n.title, description: n.summary || '', tags: (n.devto_tags || []).slice(0, 4),
  canonical_url: `${SITE}/notes/${n.slug}/`, markdown_path: `/notes/${n.slug}/index.md`,
})), null, 2));
for (const o of offers) write(`o/${o.id}/index.html`, offerPage(o));
write('changes.xml', rss({
  title: 'IndiePerks 变更', link: `${SITE}/changes/`, description: '独立开发者云额度和免费档的最新变化',
  items: allChanges().slice(0, 50).map((c) => ({ title: `${c.offer.name}：${c.note}`, link: `${SITE}/o/${c.offer.id}/`, guid: `${c.offer.id}-${c.date}-${c.note.slice(0, 20)}`, date: c.date, description: c.note })),
}));
write('notes.xml', rss({
  title: 'IndiePerks 笔记', link: `${SITE}/notes/`, description: 'IndiePerks 笔记',
  items: notes.map((n) => ({ title: n.title, link: `${SITE}/notes/${n.slug}/`, date: n.date, description: n.summary || n.title })),
}));
write('data.json', JSON.stringify({ generated: today, license: 'CC BY 4.0', source: SITE, offers }, null, 2));
const urls = ['/', '/changes/', '/about/', '/notes/', ...notes.map((n) => `/notes/${n.slug}/`), ...offers.map((o) => `/o/${o.id}/`)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}
</urlset>`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
write('404.html', layout({ title: '找不到页面', description: '页面不存在', path: '/404', body: '<section class="hero"><p class="term mono"><span class="prompt">$</span> cd this-page</p><h1>404<br><em>no such file or directory</em></h1><p><a class="btn" href="/">回到首页</a></p></section>' }));
console.log(`✓ 生成 ${urls.length} 个页面到 dist/（${offers.length} 条数据，${notes.length} 篇笔记）`);
