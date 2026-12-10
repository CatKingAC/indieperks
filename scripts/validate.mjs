// Validate every YAML file in data/offers. CI runs this on every pull request.
import { loadOffers, daysSince, STALE_DAYS } from './lib.mjs';

const { offers, errors } = loadOffers();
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
console.log(`✓ ${offers.length} offers are valid`);
if (stale.length) {
  console.log(`! ${stale.length} offers not verified in the last ${STALE_DAYS} days:`);
  for (const o of stale) console.log(`    ${o.id}（${o.last_verified}）`);
}
