// The IndiePerks mark: a terminal prompt (>), a block cursor and a small spark for "perk".
// One source of truth for the favicon, app icons, header logo and OG images.
export const COLORS = { bg: '#0a0b0d', bg2: '#101216', line: '#2a313b', fg: '#e6e9ee', muted: '#9aa3b0', accent: '#3ef0a0', accent2: '#5cc8ff' };

const spark = (cx, cy, r, fill) =>
  `<path d="M${cx} ${cy - r}C${cx + r * 0.18} ${cy - r * 0.18} ${cx + r * 0.18} ${cy - r * 0.18} ${cx + r} ${cy}C${cx + r * 0.18} ${cy + r * 0.18} ${cx + r * 0.18} ${cy + r * 0.18} ${cx} ${cy + r}C${cx - r * 0.18} ${cy + r * 0.18} ${cx - r * 0.18} ${cy + r * 0.18} ${cx - r} ${cy}C${cx - r * 0.18} ${cy - r * 0.18} ${cx - r * 0.18} ${cy - r * 0.18} ${cx} ${cy - r}Z" fill="${fill}"/>`;

// The glyphs on a 64×64 grid, without background
const glyphs = `<path d="M17 21l13 11-13 11" fill="none" stroke="${COLORS.accent}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="33" y="38" width="15" height="6.5" rx="3.25" fill="${COLORS.accent}"/>${spark(48, 18, 7.5, COLORS.accent2)}`;

/** Square icon. `pad` shrinks the glyphs toward the centre (maskable icons need ~20% safe zone). */
export function markSvg({ size = 64, rounded = true, border = true, pad = 0 } = {}) {
  const s = 1 - pad;
  const off = (64 * pad) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">`
    + `<rect width="64" height="64" rx="${rounded ? 14 : 0}" fill="${COLORS.bg}"/>`
    + (border && rounded ? `<rect x=".75" y=".75" width="62.5" height="62.5" rx="13.25" fill="none" stroke="${COLORS.line}" stroke-width="1.5"/>` : '')
    + `<g transform="translate(${off} ${off}) scale(${s})">${glyphs}</g></svg>`;
}
