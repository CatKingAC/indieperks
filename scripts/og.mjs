// Open Graph images (1200×630 PNG) rendered at build time with satori + resvg.
// Fonts come from @fontsource packages: JetBrains Mono for the terminal bits, Noto Sans SC for
// English and Chinese text. Only the Noto chunks whose unicode-range covers the text are loaded.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { markSvg, COLORS as C } from './brand.mjs';

const require = createRequire(import.meta.url);
const fsDir = (pkg) => dirname(require.resolve(`${pkg}/package.json`));
const MONO = fsDir('@fontsource/jetbrains-mono');
const NOTO = fsDir('@fontsource/noto-sans-sc');

// [{file, ranges: [[lo, hi], …]}] for one weight of Noto Sans SC
function notoChunks(weight) {
  const css = readFileSync(join(NOTO, `${weight}.css`), 'utf8');
  return [...css.matchAll(/url\(\.\/files\/([^)]+?)\.woff2\)[\s\S]*?unicode-range:\s*([^;]+);/g)].map(([, base, r]) => ({
    file: join(NOTO, 'files', `${base}.woff`),
    ranges: r.split(',').map((x) => x.trim().replace(/^U\+/i, '')).map((x) => {
      const [a, b] = x.split('-');
      return [parseInt(a, 16), parseInt(b ?? a, 16)];
    }),
  }));
}

const fontCache = new Map();
function fontsFor(text) {
  const cps = new Set([...text].map((ch) => ch.codePointAt(0)));
  const fonts = [
    { name: 'Mono', data: readFileSync(join(MONO, 'files', 'jetbrains-mono-latin-400-normal.woff')), weight: 400 },
    { name: 'Mono', data: readFileSync(join(MONO, 'files', 'jetbrains-mono-latin-700-normal.woff')), weight: 700 },
  ];
  // satori only uses the first font per name and weight, so each chunk gets its own name;
  // glyphs missing from 'Noto' (the latin chunk) then fall back to the other loaded fonts.
  for (const weight of [400, 700]) {
    for (const chunk of notoChunks(weight)) {
      if (![...cps].some((c) => chunk.ranges.some(([lo, hi]) => c >= lo && c <= hi))) continue;
      if (!fontCache.has(chunk.file)) fontCache.set(chunk.file, readFileSync(chunk.file));
      const latin = /-latin-\d/.test(chunk.file);
      fonts.push({ name: latin ? 'Noto' : `Noto ${chunk.file.match(/sc-([\w-]+?)-\d{3}-normal/)[1]}`, data: fontCache.get(chunk.file), weight });
    }
  }
  // Put the latin chunks first so they are the default for unnamed text
  fonts.sort((a, b) => (b.name === 'Noto') - (a.name === 'Noto'));
  return fonts;
}

const h = (type, style, ...children) => ({ type, props: { style, children: children.flat().filter((c) => c !== null && c !== false && c !== undefined) } });
const MARK = `data:image/svg+xml;base64,${Buffer.from(markSvg({ size: 64 })).toString('base64')}`;

const tag = (text, active) => h('div', {
  display: 'flex', fontFamily: 'Mono', fontSize: 24, padding: '8px 16px', borderRadius: 10,
  border: `1px solid ${active ? '#3ef0a055' : C.line}`, background: C.bg2, color: active ? C.accent : C.muted,
}, text);

/**
 * @param {object} o
 * @param {string} o.kicker   small mono label at top right, e.g. "#credits"
 * @param {string} o.title    big headline
 * @param {string} [o.sub]    one or two lines under the headline
 * @param {string[]} [o.tags] mono chips at the bottom; the first one is highlighted
 * @param {string} [o.lang]   'en' or 'zh'
 * @param {boolean} [o.tile]  show the title's first letter in a square next to it (showcase products)
 * @param {[string, string]} [o.perk] highlighted box under the sub line: [label, text], e.g. ['free plan', '…']
 */
export async function renderOg({ kicker = '', title, sub = '', tags = [], lang = 'en', tile = false, perk = null }) {
  const cjk = lang === 'zh';
  const len = [...title].reduce((n, ch) => n + (ch.codePointAt(0) > 0x2e80 ? 2 : 1), 0);
  const size = len <= 22 ? 76 : len <= 36 ? 66 : len <= 52 ? 56 : 48;
  const tree = h('div', {
    width: 1200, height: 630, display: 'flex', flexDirection: 'column', position: 'relative',
    background: C.bg, color: C.fg, fontFamily: 'Noto', padding: '64px 80px',
    backgroundImage: `linear-gradient(${C.line}66 1px, transparent 1px), linear-gradient(90deg, ${C.line}66 1px, transparent 1px)`,
    backgroundSize: '48px 48px',
  },
    h('div', { position: 'absolute', display: 'flex', width: 760, height: 760, right: -260, top: -320, borderRadius: 9999, backgroundImage: `radial-gradient(circle, ${C.accent}2e, transparent 62%)` }),
    h('div', { display: 'flex', width: 1040, alignItems: 'center', justifyContent: 'space-between' },
      h('div', { display: 'flex', alignItems: 'center', gap: 18 },
        { type: 'img', props: { src: MARK, width: 60, height: 60 } },
        h('div', { display: 'flex', fontFamily: 'Mono', fontSize: 34, fontWeight: 700 }, 'indie', h('span', { color: C.accent }, 'perks'))),
      kicker ? h('div', { display: 'flex', fontFamily: 'Mono', fontSize: 26, color: C.accent2 }, kicker) : null),
    h('div', { display: 'flex', width: 1040, height: 394, flexDirection: 'column', justifyContent: 'center', gap: perk ? 18 : 22 },
      h('div', { display: 'flex', width: 1040, alignItems: 'center', gap: 26 },
        tile ? h('div', { display: 'flex', flexShrink: 0, width: 84, height: 84, borderRadius: 20, alignItems: 'center', justifyContent: 'center', border: `2px solid ${C.accent}66`, background: C.bg2, color: C.accent, fontSize: 48, fontWeight: 700 }, [...title][0].toUpperCase()) : null,
        h('div', { display: 'flex', width: tile ? 930 : 1040, fontSize: size, fontWeight: 700, lineHeight: 1.12, letterSpacing: cjk ? 0 : -1.5, wordBreak: 'break-word' }, title)),
      sub ? h('div', { display: 'block', width: 1040, fontSize: 30, lineHeight: 1.45, color: C.muted, lineClamp: 2 }, sub) : null,
      perk ? h('div', { display: 'flex', width: 1040, boxSizing: 'border-box', alignItems: 'flex-start', gap: 20, padding: '16px 22px', borderRadius: 14, border: `1px solid ${C.accent}55`, background: C.bg2 },
        h('div', { display: 'flex', flexShrink: 0, fontFamily: cjk ? 'Noto' : 'Mono', fontSize: 22, fontWeight: 700, lineHeight: 1.5, color: C.accent }, perk[0]),
        h('div', { display: 'block', flexGrow: 1, flexBasis: 0, fontSize: 24, lineHeight: 1.4, lineClamp: 2 }, perk[1])) : null),
    h('div', { display: 'flex', width: 1040, alignItems: 'center', justifyContent: 'space-between' },
      h('div', { display: 'flex', gap: 14 }, tags.slice(0, 3).map((t, i) => tag(t, i === 0))),
      h('div', { display: 'flex', fontFamily: 'Mono', fontSize: 26, color: C.accent2 }, 'indieperks.dev')));
  const svg = await satori(tree, { width: 1200, height: 630, fonts: fontsFor(`${kicker}${title}${sub}${tags.join('')}${perk ? perk.join('') : ''}${tile ? [...title][0].toUpperCase() : ''}…indieperks.dev`) });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}
