// Cloudflare Worker：静态页面由 assets 直接提供，这里只处理定时任务。
// 定时任务：把 devto.json 里列出、但 dev.to 上还没有的笔记发到 dev.to（canonical_url 指回本站，不影响 SEO）。
// 需要在 Cloudflare 后台给这个 Worker 加一个 Secret：DEVTO_API_KEY。没设置就什么都不做。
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
  if (!mine.ok) { console.log(`dev.to 读取失败：${mine.status}`); return; }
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
          body_markdown: `${markdown}\n\n---\n*原文发表在 [IndiePerks](${note.canonical_url})*`,
          published: true,
          canonical_url: note.canonical_url,
          description: note.description,
          tags: note.tags.map((t) => String(t).toLowerCase().replace(/[^a-z0-9]/g, '')).filter(Boolean),
        },
      }),
    });
    console.log(`dev.to ${note.slug}：${res.status}`);
  }
}
