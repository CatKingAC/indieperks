// Helpers for the monthly community-report collection (see docs/monthly-pitfalls.md).
//
//   node scripts/reports.mjs status [YYYY-MM]   what this month's pull request may still add, and where coverage is thin
//   node scripts/reports.mjs urls               every source URL already used, so the collector can skip known posts
//   node scripts/reports.mjs roundup YYYY-MM    write the bilingual "pitfalls of the month" blog post for that month
//
// Collection itself is done by a person (or Claude, browsing) reading public posts; nothing here scrapes anything.
import { writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadOffers, ROOT, REPORT_TYPES, REPORTS_PER_OFFER_PER_MONTH, REPORTS_PER_MONTH } from './lib.mjs';

const [cmd = 'status', arg] = process.argv.slice(2);
const { offers, errors } = loadOffers();
if (errors.length) {
  console.error('Fix the data first: npm run validate');
  process.exit(1);
}
const thisMonth = new Date().toISOString().slice(0, 7);
const month = arg ?? thisMonth;
if (!/^\d{4}-\d{2}$/.test(month)) {
  console.error('month must look like 2027-01');
  process.exit(1);
}
const inMonth = (r) => r.collected.startsWith(month);

if (cmd === 'status') {
  const added = offers.flatMap((o) => o.reports.filter(inMonth).map((r) => ({ o, r })));
  console.log(`${month}: ${added.length} of ${REPORTS_PER_MONTH} new reports used`);
  for (const o of offers) {
    const n = o.reports.filter(inMonth).length;
    if (n) console.log(`  ${o.id}: ${n} of ${REPORTS_PER_OFFER_PER_MONTH}`);
  }
  const none = offers.filter((o) => !o.reports.length);
  console.log(`\n${none.length} offers have no reports yet (credits first, they get the most rejections):`);
  const order = { credits: 0, 'free-tier': 1, support: 2 };
  for (const o of [...none].sort((a, b) => (order[a.kind] ?? 9) - (order[b.kind] ?? 9) || a.id.localeCompare(b.id))) {
    console.log(`  ${o.id}  (${o.kind})`);
  }
  const old = offers.flatMap((o) => o.reports.filter((r) => r.gone).map((r) => `${o.id} ${r.date}`));
  if (old.length) console.log(`\nPosts marked gone (remove after 31 days):\n  ${old.join('\n  ')}`);
} else if (cmd === 'urls') {
  for (const o of offers) for (const r of o.reports) for (const s of r.sources) console.log(`${s.url}\t${o.id}`);
} else if (cmd === 'roundup') {
  writeRoundup();
} else {
  console.error(`unknown command ${cmd}`);
  process.exit(1);
}

function writeRoundup() {
  const groups = offers
    .map((o) => ({ o, list: o.reports.filter(inMonth) }))
    .filter((g) => g.list.length)
    .sort((a, b) => b.list.length - a.list.length || a.o.name.localeCompare(b.o.name));
  const total = groups.reduce((n, g) => n + g.list.length, 0);
  if (!total) {
    console.error(`no reports collected in ${month}; nothing to write`);
    process.exit(1);
  }
  const [y, m] = month.split('-').map(Number);
  const enMonth = new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' });
  const date = new Date().toISOString().slice(0, 10);
  const slug = `pitfalls-${month}`;
  const types = (lang) => {
    const c = {};
    for (const g of groups) for (const r of g.list) c[r.type] = (c[r.type] ?? 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${REPORT_TYPES[k][lang]} ${n}`).join(lang === 'zh' ? '，' : ', ');
  };
  const src = (r, lang) => r.sources.map((s) => `[${s.site}](${s.url})`).join(lang === 'zh' ? '、' : ', ');
  const body = (lang) => groups.map(({ o, list }) => {
    const name = lang === 'zh' ? o.zh?.name ?? o.name : o.name;
    const link = `${lang === 'zh' ? '/zh' : ''}/o/${o.id}/#reports`;
    const items = list.map((r) => (lang === 'zh' ? `- ${r.text_zh}（${src(r, lang)}）` : `- ${r.text} (${src(r, lang)})`)).join('\n');
    return `## ${name}\n\n${items}\n\n${lang === 'zh' ? `[查看${name}的全部踩坑和最新条款](${link})` : `[All reports and current terms for ${name}](${link})`}`;
  }).join('\n\n');

  const en = `---
title: "Pitfalls indie developers hit in ${enMonth} ${y}"
date: ${date}
summary: ${total} free-tier and startup-credit problems we collected from public posts this month, from paused accounts to surprise bills, each linked to the original post.
tags: [pitfalls, free-tier, credits]
---

Every month we read public forums, GitHub issues, Hacker News and X for problems people ran into with the offers on IndiePerks, and retell the useful ones in our own words with a link to the original post. These are reports from individual users, not official rules: check the linked post and the current terms before you act on one.

Collected this month: **${total} new reports** across ${groups.length} offers (${types('en')}).

${body('en')}

Hit something similar? [Share what happened](https://github.com/CatKingAC/indieperks/issues/new?template=first-hand-note.yml). First-hand notes appear on the entry under "Hands-on notes".
`;
  const zh = `---
title: "${y} 年 ${m} 月独立开发者踩坑汇总"
date: ${date}
summary: 这个月我们从公开帖子里整理出的 ${total} 个免费档和创业额度的坑（${types('zh')}），每条都附原帖链接。
tags: [踩坑, 免费档, 额度]
---

我们每个月翻一遍公开论坛、GitHub issues、Hacker News 和 X，找大家在 IndiePerks 收录的项目上踩过的坑，用自己的话重写有用的部分，并附上原帖链接。这些是个人用户的反馈，不是官方规则：照着做之前，请先看原帖和最新条款。

本月收录：**${total} 条新反馈**，涉及 ${groups.length} 个项目（${types('zh')}）。

${body('zh')}

你也遇到过？[分享你的经历](https://github.com/CatKingAC/indieperks/issues/new?template=first-hand-note.yml)，亲身经历会以「实测笔记」显示在条目页上。
`;
  const base = join(ROOT, 'content', 'blog', `${date}-${slug}`);
  for (const [file, text] of [[`${base}.md`, en], [`${base}.zh.md`, zh]]) {
    if (existsSync(file)) console.log(`overwriting ${file}`);
    writeFileSync(file, text);
    console.log(`wrote ${file}`);
  }
}
