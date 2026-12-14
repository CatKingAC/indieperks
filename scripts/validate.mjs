// Validate every YAML file in data/offers and data/showcase. CI runs this on every pull request.
import { loadOffers, loadShowcase, daysSince, STALE_DAYS } from './lib.mjs';

const { offers, errors } = loadOffers();
const showcase = loadShowcase();
errors.push(...showcase.errors);
const makers = new Map();
for (const s of showcase.items) {
  if (makers.has(s.maker.toLowerCase())) errors.push({ file: `showcase/${s.id}.yaml`, issues: [`one product per maker: @${s.maker} already has showcase/${makers.get(s.maker.toLowerCase())}.yaml`] });
  makers.set(s.maker.toLowerCase(), s.id);
  if (daysSince(s.added) < 0) errors.push({ file: `showcase/${s.id}.yaml`, issues: ['added is in the future'] });
}
const ids = new Set();
for (const o of offers) {
  if (ids.has(o.id)) errors.push({ file: `${o.id}.yaml`, issues: ['duplicate id'] });
  ids.add(o.id);
  if (daysSince(o.last_verified) < 0) errors.push({ file: `${o.id}.yaml`, issues: ['last_verified is in the future'] });
}

if (errors.length) {
  for (const e of errors) {
    console.error(`✗ ${e.file}`);
    for (const i of e.issues) console.error(`    ${i}`);
  }
  process.exit(1);
}

const stale = offers.filter((o) => daysSince(o.last_verified) > STALE_DAYS);
console.log(`✓ ${offers.length} offers and ${showcase.items.length} showcase entries are valid`);
if (stale.length) {
  console.log(`! ${stale.length} offers not verified in the last ${STALE_DAYS} days:`);
  for (const o of stale) console.log(`    ${o.id}（${o.last_verified}）`);
}
