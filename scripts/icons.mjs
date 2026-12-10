// Regenerates the committed icon files in src/public from scripts/brand.mjs. Run: node scripts/icons.mjs
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { ROOT } from './lib.mjs';
import { markSvg, COLORS } from './brand.mjs';

const pub = join(ROOT, 'src', 'public');
const png = (svg, width) => new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng();

writeFileSync(join(pub, 'favicon.svg'), markSvg({ size: 32 }));
writeFileSync(join(pub, 'apple-touch-icon.png'), png(markSvg({ rounded: false, pad: 0.12 }), 180));
writeFileSync(join(pub, 'icon-192.png'), png(markSvg(), 192));
writeFileSync(join(pub, 'icon-512.png'), png(markSvg(), 512));
writeFileSync(join(pub, 'icon-maskable-512.png'), png(markSvg({ rounded: false, border: false, pad: 0.3 }), 512));

// favicon.ico with 16, 32 and 48 px PNG frames
const frames = [16, 32, 48].map((s) => ({ s, data: png(markSvg({ border: s >= 32 }), s) }));
const header = Buffer.alloc(6 + 16 * frames.length);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(frames.length, 4);
let offset = header.length;
frames.forEach(({ s, data }, i) => {
  const e = 6 + 16 * i;
  header.writeUInt8(s, e); header.writeUInt8(s, e + 1); header.writeUInt16LE(1, e + 4); header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(data.length, e + 8); header.writeUInt32LE(offset, e + 12);
  offset += data.length;
});
writeFileSync(join(pub, 'favicon.ico'), Buffer.concat([header, ...frames.map((f) => f.data)]));

writeFileSync(join(pub, 'site.webmanifest'), JSON.stringify({
  name: 'IndiePerks',
  short_name: 'IndiePerks',
  description: 'Cloud credits and free tiers for indie developers',
  start_url: '/',
  display: 'standalone',
  background_color: COLORS.bg,
  theme_color: COLORS.bg,
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2) + '\n');
console.log('✓ icons written to src/public');

// Default Open Graph images for pages without their own
const { renderOg } = await import('./og.mjs');
writeFileSync(join(pub, 'og.png'), await renderOg({ title: 'Cloud credits & free tiers for indie developers', sub: 'Who can apply, what happens when you go over, and when it was last verified.', kicker: '#open-source', tags: ['#verified-daily', '#self-apply', '#free-tier'] }));
writeFileSync(join(pub, 'og-zh.png'), await renderOg({ lang: 'zh', title: '独立开发者能拿的云额度和免费档', sub: '能不能自己申请、超额会怎样、最后核实日期，一目了然。', kicker: '#开源', tags: ['#每日核实', '#可自己申请', '#免费档'] }));
console.log('✓ default OG images written');
