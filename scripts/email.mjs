// HTML email for the monthly newsletter, in the site's look: dark, terminal-style, #tags.
// Email clients ignore <style> blocks and most modern CSS, so everything is tables and inline styles.
// No images: many clients block them, so the logo is drawn with text.

const C = {
  bg: '#0a0b0d', card: '#12151a', card2: '#101216', line: '#1f242c', line2: '#2a313b',
  fg: '#e6e9ee', text: '#cfd4db', muted: '#9aa3b0', dim: '#7d8696', accent: '#3ef0a0', blue: '#5cc8ff', ink: '#04120b',
};
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI','Inter','PingFang SC','Hiragino Sans GB','Microsoft YaHei',Helvetica,Arial,sans-serif";
const MONO = "ui-monospace,'SF Mono','JetBrains Mono',Menlo,Consolas,'Courier New',monospace";

const L = {
  en: {
    kicker: (m) => `$ indieperks --monthly ${m}`, edition: 'monthly', changes: 'Changes this month', read: 'Read on the web',
    browse: 'Browse all perks', why: 'You get this email because you subscribed at indieperks.dev. One email a month, no ads.',
    verify: 'Programs change often. Check the official page before you apply.', more: 'all changes →',
  },
  zh: {
    kicker: (m) => `$ indieperks --monthly ${m}`, edition: '月报', changes: '本月变化', read: '在网页上阅读',
    browse: '查看全部优惠', why: '你收到这封邮件，是因为你在 indieperks.dev 订阅了每月邮件。每月一封，没有广告。',
    verify: '额度和条件经常调整，申请前请以官方页面为准。', more: '全部变化 →',
  },
};

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Inline styles for the tags that Markdown produces
const TAG_STYLE = {
  p: `margin:0 0 16px;font-family:${SANS};font-size:16px;line-height:1.7;color:${C.text};`,
  h2: `margin:34px 0 12px;font-family:${SANS};font-size:20px;line-height:1.35;font-weight:700;color:${C.fg};`,
  h3: `margin:26px 0 10px;font-family:${SANS};font-size:17px;line-height:1.4;font-weight:700;color:${C.fg};`,
  ul: 'margin:0 0 18px;padding:0 0 0 20px;',
  ol: 'margin:0 0 18px;padding:0 0 0 22px;',
  li: `margin:0 0 8px;font-family:${SANS};font-size:16px;line-height:1.65;color:${C.text};`,
  strong: `color:${C.fg};font-weight:700;`,
  a: `color:${C.accent};text-decoration:underline;`,
  code: `font-family:${MONO};font-size:14px;color:${C.blue};background:${C.card};padding:1px 5px;border-radius:4px;`,
  blockquote: `margin:0 0 18px;padding:4px 0 4px 16px;border-left:3px solid ${C.accent};color:${C.muted};`,
  table: `width:100%;border-collapse:collapse;margin:4px 0 22px;font-family:${SANS};font-size:14px;line-height:1.5;`,
  th: `text-align:left;padding:9px 10px;border-bottom:1px solid ${C.line2};color:${C.dim};font-family:${MONO};font-size:12px;font-weight:400;`,
  td: `padding:9px 10px;border-bottom:1px dashed ${C.line};color:${C.text};vertical-align:top;`,
  hr: `border:0;border-top:1px dashed ${C.line};margin:26px 0;`,
};

export function inlineStyles(html) {
  return html.replace(/<(p|h2|h3|ul|ol|li|strong|a|code|blockquote|table|th|td|hr)(\s[^>]*)?>/g, (_, tag, attrs = '') => {
    const clean = attrs.replace(/\sstyle="[^"]*"/, '').replace(/\salign="[^"]*"/, '');
    return `<${tag}${clean} style="${TAG_STYLE[tag]}">`;
  });
}

const chip = (t) => `<span style="display:inline-block;margin:0 6px 6px 0;padding:3px 10px;border:1px solid ${C.line2};border-radius:999px;font-family:${MONO};font-size:12px;line-height:1.4;color:${C.muted};">#${esc(t)}</span>`;

// Bulletproof buttons: the colour sits on a table cell (bgcolor + background-color), not on the link.
// Gmail drops `background` on <a>, which left dark text on the dark page.
function button(href, label, primary) {
  const bg = primary ? C.accent : C.bg;
  const fg = primary ? C.ink : C.fg;
  const border = primary ? C.accent : C.line2;
  return `<td bgcolor="${bg}" style="background-color:${bg};border:1px solid ${border};border-radius:9px;mso-padding-alt:11px 18px;">
  <a href="${esc(href)}" style="display:inline-block;padding:11px 18px;font-family:${MONO};font-size:14px;font-weight:700;line-height:1;color:${fg};text-decoration:none;border-radius:9px;"><span style="color:${fg};">${esc(label)}</span></a>
</td>`;
}
const buttons = (...cells) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${cells.join('<td width="10" style="width:10px;font-size:0;line-height:0;">&nbsp;</td>')}</tr></table>`;

/**
 * @param {object} o
 * @param {'en'|'zh'} o.lang
 * @param {string} o.title, o.preview, o.date (YYYY-MM-DD), o.html (post body), o.url (post URL), o.site (https://indieperks.dev)
 * @param {string[]} [o.tags]
 * @param {{date:string,name:string,note:string,url:string}[]} [o.changes]
 */
export function renderEmail({ lang, title, preview, date, html, url, site, tags = [], changes = [] }) {
  const t = L[lang];
  const prefix = lang === 'zh' ? '/zh' : '';
  const month = date.slice(0, 7);
  const changeRows = changes.map((c) => `<tr>
  <td style="padding:10px 12px 10px 0;border-top:1px dashed ${C.line};font-family:${MONO};font-size:12px;line-height:1.6;color:${C.dim};white-space:nowrap;vertical-align:top;">${esc(c.date.slice(5))}</td>
  <td style="padding:10px 0;border-top:1px dashed ${C.line};font-family:${SANS};font-size:14px;line-height:1.6;color:${C.muted};vertical-align:top;"><a href="${esc(c.url)}" style="color:${C.fg};font-weight:700;text-decoration:none;">${esc(c.name)}</a><br>${esc(c.note)}</td>
</tr>`).join('');

  return `<!DOCTYPE html>
<html lang="${lang === 'zh' ? 'zh-CN' : 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${esc(title)}</title>
</head>
<body style="margin:0;padding:0;background:${C.bg};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.bg};font-size:1px;line-height:1px;">${esc(preview)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.bg}" style="background:${C.bg};">
<tr><td align="center" style="padding:28px 14px 40px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">

<!-- header -->
<tr><td style="padding:0 4px 18px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td style="vertical-align:middle;">
      <a href="${site}${prefix}/" style="text-decoration:none;">
        <span style="display:inline-block;width:30px;height:30px;line-height:30px;text-align:center;background:${C.bg};border:1px solid ${C.line2};border-radius:8px;font-family:${MONO};font-size:15px;font-weight:700;color:${C.accent};vertical-align:middle;">&gt;_</span>
        <span style="font-family:${MONO};font-size:16px;font-weight:700;color:${C.fg};vertical-align:middle;padding-left:8px;">indie<span style="color:${C.accent};">perks</span></span>
      </a>
    </td>
    <td align="right" style="vertical-align:middle;font-family:${MONO};font-size:12px;color:${C.dim};">${t.edition} · ${month}</td>
  </tr></table>
</td></tr>

<!-- hero -->
<tr><td style="background:${C.card};border:1px solid ${C.line};border-left:3px solid ${C.accent};border-radius:14px;padding:24px 26px 18px;">
  <p style="margin:0 0 12px;font-family:${MONO};font-size:13px;color:${C.accent};">${esc(t.kicker(month))}</p>
  <h1 style="margin:0 0 12px;font-family:${SANS};font-size:26px;line-height:1.3;font-weight:800;color:${C.fg};">${esc(title)}</h1>
  <p style="margin:0 0 16px;font-family:${SANS};font-size:16px;line-height:1.65;color:${C.muted};">${esc(preview)}</p>
  <div>${tags.map(chip).join('')}${chip(date)}</div>
</td></tr>

<!-- body -->
<tr><td style="padding:28px 4px 6px;">
${inlineStyles(html)}
</td></tr>

${changes.length ? `<!-- changes -->
<tr><td style="background:${C.card2};border:1px solid ${C.line};border-radius:14px;padding:18px 22px 8px;">
  <p style="margin:0 0 8px;font-family:${SANS};font-size:16px;font-weight:700;color:${C.fg};"><span style="font-family:${MONO};color:${C.accent};font-weight:400;">// </span>${esc(t.changes)}</p>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${changeRows}</table>
  <p style="margin:10px 0 8px;font-family:${MONO};font-size:13px;"><a href="${site}${prefix}/changes/" style="color:${C.accent};text-decoration:none;">${esc(t.more)}</a></p>
</td></tr>` : ''}

<!-- actions -->
<tr><td style="padding:26px 4px 8px;">
  ${buttons(button(url, `${t.read} →`, true), button(`${site}${prefix}/`, t.browse, false))}
</td></tr>

<!-- footer -->
<tr><td style="padding:22px 4px 0;border-top:1px dashed ${C.line};">
  <p style="margin:0 0 8px;font-family:${SANS};font-size:13px;line-height:1.6;color:${C.dim};">${esc(t.verify)}</p>
  <p style="margin:0 0 12px;font-family:${SANS};font-size:13px;line-height:1.6;color:${C.dim};">${esc(t.why)}</p>
  <p style="margin:0;font-family:${MONO};font-size:12px;line-height:1.8;color:${C.dim};">
    <a href="${site}${prefix}/" style="color:${C.muted};text-decoration:none;">indieperks.dev</a> ·
    <a href="${site}${prefix}/feed.xml" style="color:${C.muted};text-decoration:none;">rss</a> ·
    <a href="https://github.com/CatKingAC/indieperks" style="color:${C.muted};text-decoration:none;">github</a> ·
    <a href="https://x.com/CatKingAC" style="color:${C.muted};text-decoration:none;">@CatKingAC</a>
  </p>
</td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;
}
