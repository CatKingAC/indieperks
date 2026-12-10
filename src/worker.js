// Cloudflare Worker. Static pages are served straight from assets; this script only adds a cron job.
// Cron: cross-post notes listed in devto.json that are not on dev.to yet. canonical_url points back
// to indieperks.dev, so SEO credit stays with the site.
// Requires the Worker secret DEVTO_API_KEY. Without it the job does nothing.
const SITE = 'https://indieperks.dev';

export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },

  async scheduled(_event, env, ctx) {
    ctx.waitUntil(crosspostToDevto(env));
  },
};

async function crosspostToDevto(env) {
  if (!env.DEVTO_API_KEY) return;
  const asset = (path) => env.ASSETS.fetch(new Request(`${SITE}${path}`));
  const wanted = await (await asset('/devto.json')).json();
  if (!wanted.length) return;

  const headers = { 'api-key': env.DEVTO_API_KEY, 'content-type': 'application/json', accept: 'application/vnd.forem.api-v1+json' };
  const mine = await fetch('https://dev.to/api/articles/me/all?per_page=1000', { headers });
  if (!mine.ok) { console.log(`dev.to: failed to list articles: ${mine.status}`); return; }
  const existing = new Set((await mine.json()).map((a) => a.canonical_url));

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
    console.log(`dev.to ${note.slug}: ${res.status}`);
  }
}
