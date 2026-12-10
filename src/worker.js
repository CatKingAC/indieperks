// Cloudflare Worker. Static pages are served straight from assets; this script only adds a daily cron:
// 1. IndexNow: tell Bing, Yandex and other IndexNow engines about pages whose lastmod is in the last 2 days.
//    The key is public by design (it is served as /<key>.txt), so it lives in the build, not in a secret.
// 2. dev.to: cross-post blog posts listed in devto.json that are not on dev.to yet. canonical_url points
//    back to indieperks.dev, so SEO credit stays with the site. Needs the Worker secret DEVTO_API_KEY.
const SITE = 'https://indieperks.dev';

export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },

  async scheduled(_event, env) {
    const results = await Promise.allSettled([pingIndexNow(env), crosspostToDevto(env)]);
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
