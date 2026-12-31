// Every page, stylesheet, script and drawing is authored in one cobalt palette.
// A theme says how that palette is translated; the build emits all of them.
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => { c = Math.max(0, Math.min(1, c)); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
function toLch(rgb) {
  const [r, g, b] = rgb.map((x) => lin(x / 255));
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const L = .2104542553 * l + .793617785 * m - .0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}
function fromLch(L, C, H) {
  for (;;) {
    const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    const o = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
    if ((Math.min(...o) > -.002 && Math.max(...o) < 1.002) || C < .002) return o.map((x) => Math.round(gam(x) * 255));
    C *= .94;
  }
}
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const hex = (c) => '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
const mix = (a, b, t) => rgb(a).map((x, i) => Math.round(x * t + rgb(b)[i] * (1 - t)));

// hue and chroma scale of the blues, then the accents that stand in for yellow, cyan, violet, red and the byte map's pink
const SPEC = {
  carbon: { label: 'Carbon', hue: 270, chroma: .03, dark: -.01, yellow: '#FF4B3E', cyan: '#F4F4F4', violet: '#9A9A9A', red: '#FF7A6E', pink: '#FFB3AB' },
  thermal: { label: 'Thermal', hue: 338, chroma: .62, dark: 0, yellow: '#FFD23F', cyan: '#FF8A4C', violet: '#E8579F', red: '#FF6B6B', pink: '#FF5A5A' },
  phosphor: { label: 'Phosphor', hue: 158, chroma: .52, dark: 0, yellow: '#FFB84D', cyan: '#7CFFB2', violet: '#5BC8A8', red: '#FF7A6B', pink: '#FF7A6B' },
};
export const themes = Object.fromEntries(Object.entries(SPEC).map(([name, t]) => {
  const blue = (c) => { const [L, C, H] = toLch(c); return fromLch(Math.max(0, L + t.dark), C * t.chroma, t.hue); };
  const ground = hex(blue(rgb('#070B2E')));
  const fixed = {
    '#FFE45C': rgb(t.yellow), '#54E6FF': rgb(t.cyan), '#22D3EE': rgb(t.cyan), '#A78BFF': rgb(t.violet), '#C79BFF': rgb(t.violet), '#B9A2FF': rgb(t.violet),
    '#FF7A8F': rgb(t.red), '#E8456B': rgb(t.red), '#FF7A90': rgb(t.pink), '#3A1250': mix(t.red, ground, .22), '#6B6446': mix(t.yellow, ground, .38), '#7C4566': mix(t.red, ground, .42),
  };
  const map = (c) => { const h = hex(c); if (fixed[h]) return fixed[h]; const [L, C, H] = toLch(c); return C < .004 || H < (L < .32 ? 150 : 225) || H > 300 ? c : blue(c); };
  return [name, { label: t.label, map, hex: (h) => hex(map(rgb(h))), ground, tone: hex(blue(rgb('#2438B0'))), accent: t.yellow }];
}));

/* ---- colour literals become custom properties ---- */
const seen = new Map();
const HEX = /#[0-9a-fA-F]{6}\b/g, RGBA = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g;
function varFor(c, alpha) {
  const h = hex(c), all = Object.values(themes).map((t) => hex(t.map(c)));
  if (all.every((x) => x === h)) return null;
  const id = '--x-' + h.slice(1) + (alpha === undefined ? '' : '-' + String(alpha).replace('.', '_'));
  seen.set(id, Object.fromEntries(Object.entries(themes).map(([n, t]) => [n, alpha === undefined ? hex(t.map(c)) : `rgba(${t.map(c).join(',')},${alpha})`])));
  return `var(${id})`;
}
export const tokenise = (s) => s.replace(HEX, (h) => varFor(rgb(h)) || h).replace(RGBA, (m, r, g, b, a) => varFor([+r, +g, +b], a) || m);
export const need = (s) => { for (const h of s.match(HEX) || []) varFor(rgb(h)); };
export const recolour = (s, name) => s.replace(HEX, (h) => themes[name].hex(h));
export function vars() {
  return Object.keys(themes).map((n, i) => `${i ? `[data-theme=${n}]` : ':root'}{${[...seen].map(([id, v]) => `${id}:${v[n]}`).join(';')}}`).join('\n')
    + '\n' + Object.entries(themes).map(([n, t]) => `.sw-${n}{background:linear-gradient(135deg,${t.tone} 50%,${t.accent} 50%)}`).join('');
}
