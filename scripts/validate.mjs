// 校验 data/offers 下的所有 YAML。CI 在每个 PR 上运行。
import { loadOffers, daysSince, STALE_DAYS } from './lib.mjs';

const { offers, errors } = loadOffers();
const ids = new Set();
for (const o of offers) {
  if (ids.has(o.id)) errors.push({ file: `${o.id}.yaml`, issues: ['id 重复'] });
  ids.add(o.id);
  if (daysSince(o.last_verified) < 0) errors.push({ file: `${o.id}.yaml`, issues: ['last_verified 是未来的日期'] });
}

if (errors.length) {
  for (const e of errors) {
    console.error(`✗ ${e.file}`);
    for (const i of e.issues) console.error(`    ${i}`);
  }
  process.exit(1);
}

const stale = offers.filter((o) => daysSince(o.last_verified) > STALE_DAYS);
console.log(`✓ ${offers.length} 条数据格式正确`);
if (stale.length) {
  console.log(`! ${stale.length} 条超过 ${STALE_DAYS} 天没核实：`);
  for (const o of stale) console.log(`    ${o.id}（${o.last_verified}）`);
}
