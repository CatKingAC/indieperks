// Validate every YAML file in data/offers and data/showcase. CI runs this on every pull request.
import { loadOffers, loadShowcase, daysSince, STALE_DAYS, REPORTS_PER_OFFER_PER_MONTH, REPORTS_PER_MONTH, REPORT_CAPS_FROM } from './lib.mjs';

const { offers, errors } = loadOffers();
const showcase = loadShowcase();
errors.push(...showcase.errors);
// A maker may list several products; each is its own file and its own pull request (see showcase-maker.mjs).
for (const s of showcase.items) {
  if (daysSince(s.added) < 0) errors.push({ file: `showcase/${s.id}.yaml`, issues: ['added is in the future'] });
}
const ids = new Set();
for (const o of offers) {
  if (ids.has(o.id)) errors.push({ file: `${o.id}.yaml`, issues: ['duplicate id'] });
  ids.add(o.id);
  if (daysSince(o.last_verified) < 0) errors.push({ file: `${o.id}.yaml`, issues: ['last_verified is in the future'] });
  for (const r of o.reports) {
    if (daysSince(r.collected) < 0) errors.push({ file: `reports/${o.id}.yaml`, issues: [`collected ${r.collected} is in the future`] });
    if (r.gone && daysSince(r.gone) > 31) errors.push({ file: `reports/${o.id}.yaml`, issues: [`the post for the ${r.date} report has been gone since ${r.gone}; remove the report`] });
  }
}

// Monthly caps on new community reports, counted by the month they were collected.
const perMonth = {};
for (const o of offers) {
  const perOffer = {};
  for (const r of o.reports) {
    const m = r.collected.slice(0, 7);
    if (m < REPORT_CAPS_FROM) continue;
    perOffer[m] = (perOffer[m] ?? 0) + 1;
    perMonth[m] = (perMonth[m] ?? 0) + 1;
  }
  for (const [m, n] of Object.entries(perOffer)) {
    if (n > REPORTS_PER_OFFER_PER_MONTH) errors.push({ file: `reports/${o.id}.yaml`, issues: [`${n} reports collected in ${m}; at most ${REPORTS_PER_OFFER_PER_MONTH} per offer per month`] });
  }
}
for (const [m, n] of Object.entries(perMonth)) {
  if (n > REPORTS_PER_MONTH) errors.push({ file: 'reports/', issues: [`${n} reports collected in ${m}; at most ${REPORTS_PER_MONTH} a month`] });
}

if (errors.length) {
  for (const e of errors) {
    console.error(`✗ ${e.file}`);
    for (const i of e.issues) console.error(`    ${i}`);
  }
  process.exit(1);
}

const stale = offers.filter((o) => daysSince(o.last_verified) > STALE_DAYS);
console.log(`✓ ${offers.length} offers, ${offers.reduce((n, o) => n + o.reports.length, 0)} community reports and ${showcase.items.length} showcase entries are valid`);
if (stale.length) {
  console.log(`! ${stale.length} offers not verified in the last ${STALE_DAYS} days:`);
  for (const o of stale) console.log(`    ${o.id}（${o.last_verified}）`);
}
