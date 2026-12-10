// Cloudflare Worker. Static pages are served straight from assets; this script only adds a daily cron:
// 1. IndexNow: tell Bing, Yandex and other IndexNow engines about pages whose lastmod is in the last 2 days.
//    The key is public by design (it is served as /<key>.txt), so it lives in the build, not in a secret.
// 2. dev.to: cross-post blog posts listed in devto.json that are not on dev.to yet. canonical_url points
//    back to indieperks.dev, so SEO credit stays with the site. Needs the Worker secret DEVTO_API_KEY.
// 3. Monthly email: posts listed in newsletter.json (front matter `newsletter: true`) become Kit broadcasts, one per
//    language, sent to the Kit segment "IndiePerks EN" or "IndiePerks ZH". Needs the Worker secret KIT_API_KEY.
const SITE = 'https://indieperks.dev';

export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },

  async scheduled(_event, env) {
    const results = await Promise.allSettled([pingIndexNow(env), crosspostToDevto(env), sendNewsletter(env)]);
    const failed = results.filter((r) => r.status === 'rejected').map((r) => r.reason);
    // Rethrow so the run shows as an error in Workers Observability and Issues
    if (failed.length) throw new AggregateError(failed, failed.map((e) => e?.message ?? String(e)).join('; '));
  },
};

async function pingIndexNow(env) {
  const res = await env.ASSETS.fetch(new Request(`${SITE}/indexnow.json`));
  if (!res.ok) return;
  const { key, urls } = await res.json();
  const since = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
  const urlList = urls.filter((u) => u.lastmod >= since).map((u) => u.url);
  if (!urlList.length) return console.log('IndexNow: nothing changed in the last 2 days');
  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}/${key}.txt`, urlList }),
  });
  console.log(`IndexNow: ${urlList.length} URLs, HTTP ${r.status}`);
}

async function crosspostToDevto(env) {
  if (!env.DEVTO_API_KEY) return;
  const asset = (path) => env.ASSETS.fetch(new Request(`${SITE}${path}`));
  const wanted = await (await asset('/devto.json')).json();
  if (!wanted.length) return;

  const headers = { 'api-key': env.DEVTO_API_KEY, 'content-type': 'application/json', accept: 'application/vnd.forem.api-v1+json' };
  const mine = await fetch('https://dev.to/api/articles/me/all?per_page=1000', { headers });
  if (!mine.ok) throw new Error(`dev.to: failed to list articles: HTTP ${mine.status}`);
  const existing = new Set((await mine.json()).map((a) => a.canonical_url));
  console.log(`dev.to: ${wanted.length} posts marked for cross-posting, ${wanted.filter((n) => existing.has(n.canonical_url)).length} already on dev.to`);

  for (const note of wanted) {
    if (existing.has(note.canonical_url)) continue;
    const markdown = await (await asset(note.markdown_path)).text();
    const res = await fetch('https://dev.to/api/articles', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        article: {
          title: note.title,
          body_markdown: `${markdown}\n\n---\n*Originally published on [IndiePerks](${note.canonical_url})*`,
          published: true,
          canonical_url: note.canonical_url,
          description: note.description,
          tags: note.tags.map((t) => String(t).toLowerCase().replace(/[^a-z0-9]/g, '')).filter(Boolean),
        },
      }),
    });
    if (!res.ok) throw new Error(`dev.to ${note.slug}: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
    console.log(`dev.to ${note.slug}: posted, HTTP ${res.status}`);
  }
}

const KIT = 'https://api.kit.com/v4';
const KIT_SEGMENTS = { en: 'IndiePerks EN', zh: 'IndiePerks ZH' };
// Only posts from the last 7 days are sent, so turning the key on later never mails out an old post.
const NEWSLETTER_MAX_AGE_DAYS = 7;

async function sendNewsletter(env) {
  if (!env.KIT_API_KEY) return;
  const res = await env.ASSETS.fetch(new Request(`${SITE}/newsletter.json`));
  if (!res.ok) return;
  const since = new Date(Date.now() - NEWSLETTER_MAX_AGE_DAYS * 86400000).toISOString().slice(0, 10);
  const wanted = (await res.json()).filter((n) => n.date >= since);
  if (!wanted.length) return console.log('Kit: no new newsletter posts');

  const kit = async (path, init = {}) => {
    const r = await fetch(`${KIT}${path}`, { ...init, headers: { 'X-Kit-Api-Key': env.KIT_API_KEY, 'content-type': 'application/json', accept: 'application/json' } });
    if (!r.ok) throw new Error(`Kit ${init.method || 'GET'} ${path.split('?')[0]}: HTTP ${r.status} ${(await r.text()).slice(0, 300)}`);
    return r.json();
  };
  // A broadcast's description holds the post key, so each post goes out once per language
  const { broadcasts } = await kit('/broadcasts?per_page=1000&slim=true');
  const sent = new Set(broadcasts.map((b) => b.description));
  const { segments } = await kit('/segments?per_page=1000');

  for (const n of wanted) {
    if (sent.has(n.key)) continue;
    const segment = segments.find((s) => s.name === KIT_SEGMENTS[n.lang]);
    // Never fall back to "all subscribers": a missing segment would send the wrong language to everyone
    if (!segment) throw new Error(`Kit: segment "${KIT_SEGMENTS[n.lang]}" not found, ${n.key} not sent`);
    const now = new Date().toISOString();
    const { broadcast } = await kit('/broadcasts', {
      method: 'POST',
      body: JSON.stringify({
        subject: n.subject,
        preview_text: n.preview,
        description: n.key,
        content: n.html,
        public: false,
        published_at: now,
        send_at: now,
        subscriber_filter: [{ all: [{ type: 'segment', ids: [segment.id] }], any: null, none: null }],
      }),
    });
    console.log(`Kit ${n.key}: broadcast ${broadcast.id} ${broadcast.status}`);
  }
}
