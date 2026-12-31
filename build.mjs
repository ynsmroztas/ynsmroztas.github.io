// Builds the static pages at the repo root from src/. No dependencies: `node build.mjs`
import fs from 'node:fs';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { themes, tokenise, need, recolour, vars } from './src/themes.mjs';
import TR from './src/tr.mjs';
import { stage, spots, notes as LENSED, steps as SESSION } from './src/androscope/scene.mjs';

const read = (p) => fs.readFileSync(p, 'utf8');
const site = JSON.parse(read('src/site.json'));
const cases = JSON.parse(read('src/cases.json'));
const repos = JSON.parse(read('src/repos.json'));
const themeSwitch = `<div class="themes" role="group" aria-label="Theme">${Object.entries(themes).map(([n, t], i) => `<button type="button" data-theme-set="${n}" aria-pressed="${!i}" title="${t.label} theme"><i class="sw sw-${n}"></i><span>${t.label}</span></button>`).join('')}</div>`;
const lion = JSON.parse(read('src/lion.json'));
const lionSvg = (c) => `<svg class="${c}" viewBox="${lion.viewBox}" aria-hidden="true"><path fill="currentColor" d="${lion.body}"/><path class="eyes" d="${lion.eyes}"/></svg>`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const plain = (s) => s.replace(/<[^>]+>/g, '');
const v = (p) => p + '?v=' + crypto.createHash('sha1').update(fs.readFileSync(p)).digest('hex').slice(0, 8);
const day = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const SURFACE = { mobile: 'Mobile', platform: 'Platform', web: 'Web', fintech: 'Fintech' };
const body = Object.fromEntries(cases.map((c) => [c.slug, read(`src/content/${c.slug}.html`)]));

/* ---------- covers: the first 4096 bytes of each note on a Hilbert curve, parted by the lion ---------- */
function hilbert(d, N) {
  let x = 0, y = 0, t = d;
  for (let s = 1; s < N; s *= 2) {
    const rx = 1 & (t / 2), ry = 1 & (t ^ rx);
    if (ry === 0) { if (rx === 1) { x = s - 1 - x; y = s - 1 - y; } [x, y] = [y, x]; }
    x += s * rx; y += s * ry; t = Math.floor(t / 4);
  }
  return [x, y];
}
const LION = JSON.parse(read('src/lion-mask.json'));
// 7 kinds of byte, three areas: ground, lion, eyes. Mobile notes sit on a dark ground, all others on the accent.
const tint = (a, k, w = 0) => a.map((x) => Math.round(x * k + 255 * w));
function coverPalette(theme, kind) {
  const { map } = themes[theme], m = (h) => map([1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))), A = m('#FFE45C'), G = m('#070B2E');
  if (kind === 'mobile') return [
    [m('#0D1445'), m('#101A57'), m('#1A2570'), m('#131C60'), tint(A, .3), tint(A, .25), m('#25318A')],
    [m('#A9B6EE'), m('#C3CCF7'), m('#D6DDFF'), m('#E6EBFF'), m('#FF7A90'), m('#FFFFFF'), m('#E6EBFF')],
    Array(7).fill(A)];
  return [
    [tint(A, .56), tint(A, .64), tint(A, .7), tint(A, .76), tint(A, .92), tint(A, .7, .28), tint(A, .84)],
    [G, G, m('#0D1445'), m('#0D1445'), m('#101A57'), m('#131C60'), G],
    Array(7).fill([255, 255, 255])];
}
const byteClass = (c) => (c === undefined || c <= 32 ? 0 : c >= 97 && c <= 122 ? (c % 3 ? 1 : 2) : c >= 65 && c <= 90 ? 3 : c >= 48 && c <= 57 ? 4 : c >= 128 ? 5 : c === 60 || c === 62 || c === 47 ? 5 : 6);
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const b = Buffer.concat([Buffer.from(type), data]), o = Buffer.alloc(8 + data.length + 4);
  o.writeUInt32BE(data.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), 8 + data.length); return o;
}
function cover(slug, kind) {
  const src = Buffer.from(body[slug]), N = LION.n, raw = Buffer.alloc((N + 1) * N);
  for (let i = 0; i < N * N; i++) { const [x, y] = hilbert(i, N); raw[y * (N + 1) + 1 + x] = +LION.cells[y * N + x] * 7 + byteClass(src[i % src.length]); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(N, 0); ihdr.writeUInt32BE(N, 4); ihdr[8] = 8; ihdr[9] = 3;
  for (const t of Object.keys(themes)) fs.writeFileSync(`assets/t/${t}/maps/${slug}.png`, Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('PLTE', Buffer.from(coverPalette(t, kind).flat(2))),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}
for (const t of Object.keys(themes)) for (const d of ['maps', 'img']) fs.mkdirSync(`assets/t/${t}/${d}`, { recursive: true });
cases.forEach((c) => cover(c.slug, c.surface));
for (const t of Object.keys(themes)) for (const d of ['maps', 'img']) fs.mkdirSync(`assets/t/${t}/${d}`, { recursive: true });
for (const f of fs.readdirSync('src/img').filter((x) => x.startsWith('console-'))) fs.copyFileSync('src/img/' + f, 'assets/img/' + f);
for (const f of fs.readdirSync('src/img').filter((x) => x.endsWith('.svg'))) {
  if (f === 'icon.svg') { fs.writeFileSync('assets/img/icon.svg', recolour(read('src/img/icon.svg'), 'carbon')); continue; }
  for (const t of Object.keys(themes)) fs.writeFileSync(`assets/t/${t}/img/${f}`, f.startsWith('wallet-home') || f.startsWith('wallet-splash') ? read('src/img/' + f) : recolour(read('src/img/' + f), t));
}
for (const j of ['hero', 'core', 'fx', 'theme', 'lens', 'scope', 'intro']) need(read(`assets/js/${j}.js`));
{
  const css = { main: tokenise(read('src/css/main.css')), motion: tokenise(read('src/css/motion.css')) };
  Object.values(body).forEach(tokenise);
  for (const [n, s] of Object.entries(css)) fs.writeFileSync(`assets/css/${n}.css`, vars() + '\n' + s);
}
const map = (slug, cls = '') => `<img class="map ${cls}" src="assets/t/carbon/maps/${slug}.png" width="64" height="64" alt="" loading="lazy">`;

/* ---------- shell ---------- */
const NAV = [['index', 'Home'], ['androscope', 'AndroScope'], ['tools', 'Tools'], ['writeups', 'Writeups'], ['research', 'Research']];
const href = (p) => (p === 'index' ? './' : p + '.html');
const CSP = "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self' https://api.github.com; base-uri 'self'; form-action 'none'; object-src 'none'";
/* ---------- Turkish pages: the finished English page, with every text looked up in src/tr.mjs ---------- */
const TRPAGES = ['index', 'androscope', 'tools', 'writeups', 'research', 'live-session', 'link-check', ...cases.filter((c) => c.slug !== 'androscope').map((c) => c.slug)], missing = new Map();
const MON = { Jan: 'Oca', Feb: 'Şub', Mar: 'Mar', Apr: 'Nis', May: 'May', Jun: 'Haz', Jul: 'Tem', Aug: 'Ağu', Sep: 'Eyl', Sept: 'Eyl', Oct: 'Eki', Nov: 'Kas', Dec: 'Ara' };
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
function say(raw, where) {
  const s = raw.trim(); if (!s || !/\p{L}{2}/u.test(s)) return raw;
  let o = TR.text[s];
  if (o === undefined) { const d = s.match(/^(\d{1,2}) (\w{3,4}) (\d{4})$/); if (d && MON[d[2]]) o = `${d[1]} ${MON[d[2]]} ${d[3]}`; }
  if (o === undefined) for (const [re, to] of TR.rules) if (re.test(s)) { o = s.replace(re, to); break; }
  if (o === undefined && s.startsWith('What a result looks like: ')) { const x = TR.text[s[26].toUpperCase() + s.slice(27)]; if (x) o = 'Sonuç şöyle görünür: ' + (/^(\p{Lu}{2}|Keystore|WebView|React)/u.test(x) ? x : x[0].toLocaleLowerCase('tr') + x.slice(1)); }
  if (o === undefined && /[.] /.test(s) && s.length > 120) { const p = s.split(/(?<=[.]) /).join('\u0004').split('\u0004'), q = []; for (let i = 0; i < p.length;) { let n = p.length, hit; for (; n > i; n--) { const x = p.slice(i, n).join(' '); hit = TR.text[x] ?? (TR.text[x.replace(/[.]$/, '')] && TR.text[x.replace(/[.]$/, '')] + '.') ?? undefined; if (hit) break; } if (!hit) { q.length = 0; break; } q.push(hit); i = n; } if (q.length) o = q.join(' '); }
  if (o === undefined) { if (!TR.keep.some((k) => (k instanceof RegExp ? k.test(s) : k === s))) missing.set(s, where); return raw; }
  return raw.replace(s, () => o);
}
const sayDeep = (v, w) => (typeof v === 'string' ? say(v, w) : Array.isArray(v) ? v.map((x) => sayDeep(x, w)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, ['id', 'd', 'r', 'k'].includes(k) ? x : sayDeep(x, w)])) : v);
// text that is already Turkish, or stays as it is, passes through say() untouched
const done = (s) => `\u0005${s}\u0006`;
function turkish(html, file) {
  const own = [];
  html = html.replace(/\u0005([\s\S]*?)\u0006/g, (_, s) => { own.push(s); return `\u0001${own.length - 1}\u0002`; });
  html = html.replace(/<article class="x-p[\s\S]*?<\/article>|<span class="repo-d"[\s\S]*?<\/span>|<noscript><style[\s\S]*?<\/noscript>/g, (m) => {
    if (m.startsWith('<article')) m = m.replace(/(<p class="x-d">)([\s\S]*?)(<\/p>)|(<p class="x-f">)([\s\S]*?)(<\/p>)/g, (q) => q.replace(/>([^<>]+)</g, (_, s) => '>' + say(s, file) + '<')).replace('class="x-t"', 'class="x-t" lang="en"');
    if (m.startsWith('<span')) m = m.replace('>Read the writeup<', '>Yazıyı oku<');
    own.push(m); return `\u0001${own.length - 1}\u0002`;
  });
  for (const [a, z] of TR.html) if (html.includes(a)) { own.push(z); html = html.split(a).join(`\u0001${own.length - 1}\u0002`); }
  html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, (m) => { own.push(m); return `\u0001${own.length - 1}\u0002`; });
  html = html.replace(/<script type="application\/json"([^>]*)>([\s\S]*?)<\/script>/g, (m, a, j) => { own.push(/core-lion|link-example/.test(a) ? m : `<script type="application/json"${a}>${JSON.stringify(sayDeep(JSON.parse(j), file)).replace(/</g, '\\u003c')}</script>`); return `\u0001${own.length - 1}\u0002`; });
  html = html.replace(/>([^<>\u0001\u0002]+)</g, (_, s) => '>' + esc(say(unesc(s), file)).replace(/&quot;/g, '"') + '<');
  html = html.replace(/ (aria-label|placeholder|alt|data-d|title)="([^"]+)"/g, (_, k, s) => ` ${k}="${esc(say(unesc(s), file))}"`).replace(/(<meta (?:name|property)="(?:description|og:title|og:description)" content=")([^"]+)"/g, (_, k, s) => k + esc(say(unesc(s), file)) + '"');
  html = html.replace(/\u0001(\d+)\u0002/g, (_, i) => own[i]);
  const here = file === 'index' ? 'tr/' : `tr/${file}.html`;
  return html.replace('<html lang="en"', '<html lang="tr"').replace('<head>', '<head>\n<base href="../">')
    .replace(/href="([\w-]+)\.html(#[\w-]+)?"/g, (m, p, h = '') => (TRPAGES.includes(p) ? `href="tr/${p}.html${h}"` : m)).replace(/href="\.\/"/g, 'href="tr/"').replace(/href="#([\w-]+)"/g, `href="${here}#$1"`)
    .replace('<script src="' + v('assets/js/main.js'), '<script src="' + v('assets/js/tr.js') + '" defer></script>\n<script src="' + v('assets/js/main.js'));
}
function page({ file, title, desc, active, main, scripts = [], og = 'default', ld, article, tr, csp = CSP }) {
  const url = site.url + '/' + (file === 'index' ? '' : file + '.html');
  const nav = NAV.map(([p, l], i) => `<a href="${href(p)}"${active === p ? ' aria-current="page"' : ''}>${l}<kbd>${i + 1}</kbd></a>`).join('');
  const two = TRPAGES.includes(file), path = file === 'index' ? '' : file + '.html', alt = two ? `<link rel="alternate" hreflang="en" href="${site.url}/${path}">\n<link rel="alternate" hreflang="tr" href="${site.url}/tr/${path}">\n` : '';
  const lang = (to) => `<a class="lang" href="${to === 'tr' ? `tr/${two ? path : 'writeups.html'}` : path || './'}" hreflang="${to}" lang="${to}" title="${to === 'tr' ? 'Türkçe' : 'English'}">${to.toUpperCase()}</a>`;
  const draw = ({ title, desc, main, ld }) => `<!doctype html>
<html lang="en" data-page="${file}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="${themes.carbon.ground}">
<link rel="canonical" href="${url}">
${alt}<meta property="og:type" content="${article ? 'article' : 'website'}">
<meta property="og:site_name" content="mitsec">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site.url}/assets/og/${og}.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@ynsmroztas">
<link rel="icon" href="assets/img/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/img/icon-180.png">
<link rel="alternate" type="application/rss+xml" title="mitsec writeups" href="feed.xml">
<link rel="preload" href="assets/fonts/martian-mono-latin-wdth-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/hanken-grotesk-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<script src="${v('assets/js/theme.js')}"></script>
<link rel="stylesheet" href="${v('assets/css/main.css')}">
<link rel="stylesheet" href="${v('assets/css/motion.css')}" media="(prefers-reduced-motion:no-preference)" data-moves>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body class="p-${article ? 'note' : file}">
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="brand" href="./" aria-label="mitsec, home">${lionSvg('mark')}<span class="brand-a" aria-hidden="true">mitsec</span><span class="brand-h" aria-hidden="true">6D 69 74 73 65 63</span></a>
  <nav class="nav" id="nav" aria-label="Main">${nav}${themeSwitch}</nav>
  ${lang('tr')}
  <button class="find" type="button" data-find>Search<kbd>/</kbd></button>
  <button class="burger" type="button" data-burger aria-expanded="false" aria-controls="nav">Menu</button>${article ? '\n  <i class="progress" aria-hidden="true"></i>' : ''}
</header>
<main id="main">
${main}
</main>
<footer class="foot">
  ${lionSvg('foot-lion')}
  <div class="foot-mail">
    <p>Private programs, lab work, collaboration.</p>
    <p class="mail"><a href="mailto:${site.email}">${site.email}</a> <button type="button" data-copy="${site.email}">Copy address</button></p>
  </div>
  <ul class="foot-links">${site.profiles.map(([n, u]) => `<li><a href="${u}" rel="me noopener" target="_blank">${n}</a></li>`).join('')}</ul>
  ${themeSwitch}
  <p class="mo"><button type="button" data-motion="on" hidden>Turn motion on</button><button type="button" data-motion="off" hidden>Turn motion off</button></p>
  <p class="foot-end"><span>© 2026 ${site.name}, mitsec. Authorized security research only.</span> <span><a href="security.txt">security.txt</a> <a href="feed.xml">RSS</a> <a href="https://github.com/ynsmroztas/ynsmroztas.github.io" rel="noopener" target="_blank">Site source</a></span></p>
</footer>${file === 'index' ? `
<div class="still" role="region" aria-label="Motion" data-still hidden><p>Your system asks for less motion, so this page stands still.</p><button type="button" class="btn" data-motion="on">Turn motion on</button><button type="button" data-motion="off">Keep it still</button></div>` : ''}
<dialog class="pal" id="pal" aria-label="Search the site">
  <input type="search" placeholder="Search writeups, CVEs, tools" aria-label="Search writeups, CVEs, tools" autocomplete="off" spellcheck="false">
  <ul></ul>
</dialog>
<script src="${v('assets/js/main.js')}" defer></script>
<script src="${v('assets/js/fx.js')}" defer></script>
${scripts.map((s) => `<script src="${v(s)}" defer></script>`).join('\n')}
</body>
</html>
`;
  const html = draw({ title, desc, main, ld });
  fs.writeFileSync(file + '.html', html);
  if (!two) return;
  fs.mkdirSync('tr', { recursive: true });
  fs.writeFileSync('tr/' + file + '.html', turkish((tr ? draw(tr) : html).replace(lang('tr'), '\u0003'), file).replace('\u0003', lang('en')).replaceAll(url + '">', `${site.url}/tr/${path}">`).replace(alt.trim().replaceAll(url + '">', `${site.url}/tr/${path}">`), alt.trim()));
}

/* ---------- shared pieces ---------- */
const row = (c) => `<a class="row" href="${c.slug}.html" data-surface="${c.surface}" data-text="${esc([c.title, c.tag, c.blurb, c.cve, ...c.tags, TR.text[c.title], TR.text[c.blurb.replace(/^CVE-\d{4}-\d+\.\s*/, '')]].filter(Boolean).join(' ').toLowerCase())}">
  ${map(c.slug)}
  <span class="row-t">${esc(c.title)}${LENSED[c.slug] ? '<em>with lens</em>' : ''}</span>
  <span class="row-b">${esc(c.blurb.replace(/^CVE-\d{4}-\d+\.\s*/, ''))}</span>
  <span class="row-m">${c.cve ? `<b>${c.cve}</b>` : `<span>${esc(c.tag)}</span>`}<span>${SURFACE[c.surface]}</span></span>
</a>`;
const repoRow = (r) => `<li><a class="repo-n" href="https://github.com/ynsmroztas/${r.name}" rel="noopener" target="_blank">${esc(r.name)}</a><span class="repo-d">${esc(r.description)}${site.notes[r.name] ? ` <a href="${site.notes[r.name]}.html">Read the writeup</a>` : ''}</span><span class="repo-m"><span>${r.language}</span><time datetime="${r.pushed}">${day(r.pushed)}</time></span></li>`;
const repoList = (n) => `<ul class="repos" data-repos="${n || ''}" data-notes="${esc(JSON.stringify(site.notes))}">${(n ? repos.slice(0, n) : repos).map(repoRow).join('')}</ul>`;
const phases = [['Prepare', 'Bytes in', 'Lab variant. Gadget in-process. Store APK untouched.'], ['Assess', 'Map first', 'FH-IDs that match this binary. No invented surface.'], ['Runtime', 'Hands on', 'The log follows taps. Empty means you missed that path.']];
const phaseList = `<ol class="phases">${phases.map(([a, b, c]) => `<li><h3>${a}</h3><p><b>${b}.</b> ${c}</p></li>`).join('')}</ol>`;
const kilo = (n) => (n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'K' : String(n));
const xStats = (p) => (p.likes ? `<span class="x-s"><span>${kilo(p.views)} views</span><span>${p.likes} likes</span><span>${p.reposts} reposts</span></span>` : '');
const xText = (t) => esc(t).replace(/\n+/g, '<br>');
const xPost = (p, big) => `<article class="x-p${big ? ' x-big' : ''}"><p class="x-d"><time datetime="${p.date}">${day(p.date)}</time>${p.pin ? '<span>Pinned</span>' : ''}</p><p class="x-t">${xText(p.text)}</p>${p.link ? `<p><a href="${p.link[1]}" rel="noopener" target="_blank">${p.link[0]}</a></p>` : ''}<p class="x-f">${xStats(p)}<a href="${p.url}" rel="noopener" target="_blank">Open on X</a></p></article>`;
const xfeed = () => `<section class="xf" aria-labelledby="xf-h"><div class="xf-in">
  <div class="xf-l"><h2 id="xf-h"><a href="https://x.com/ynsmroztas" rel="me noopener" target="_blank">@ynsmroztas</a></h2>${xPost(site.posts[0], true)}<p class="acts"><a class="btn" href="https://x.com/ynsmroztas" rel="me noopener" target="_blank">Follow on X</a></p></div>
  <div class="xf-r" tabindex="0" role="region" aria-label="Posts from X">${site.posts.slice(1).map((p) => xPost(p)).join('')}</div>
</div></section>`;
const bySlug = Object.fromEntries(cases.map((c) => [c.slug, c]));

/* ---------- home ---------- */
const dump = cases.map((c) => strip(c.title) + ' :: ' + (c.cve || c.tag) + ' :: ' + strip(c.lead) + ' ' + strip(body[c.slug]).slice(0, 420)).join('   ').replace(/[^\x20-\x7e]/g, (ch) => ({ '—': '-', '’': "'", '“': '"', '”': '"', '→': '>', '·': '.', 'ş': 's', 'Ö': 'O' }[ch] || '.'));
fs.mkdirSync('assets/data', { recursive: true });
fs.writeFileSync('assets/data/dump.txt', dump);
const lead = bySlug[site.home[0]];
page({
  file: 'index', active: 'index', title: 'mitsec, Yunus Emre Öztaş. Security research, writeups and tools',
  desc: 'Writeups, CVE research and open-source tools by Yunus Emre Öztaş (mitsec). Web, platform and Android security. Authorized testing only.',
  scripts: ['assets/js/intro.js', 'assets/js/hero.js', 'assets/js/core.js', 'assets/js/lens.js'],
  ld: { '@context': 'https://schema.org', '@type': 'Person', name: site.name, alternateName: ['mitsec', 'ynsmroztas'], url: site.url, email: site.email, jobTitle: 'Security researcher', sameAs: site.profiles.map((p) => p[1]) },
  main: `<section class="hero" data-hero data-src="${v('assets/data/dump.txt')}" data-lion="${lion.body}" data-eyes="${lion.eyes}">
  <canvas aria-hidden="true"></canvas>
  <div class="hero-copy">
    <h1>Yunus Emre Öztaş breaks software with permission, then publishes what held up.</h1>
    <div class="hero-side">
      <p>Writeups, CVE research and detection tools for web, platform and Android targets. Hosts, tokens and names are redacted.</p>
      <p class="acts"><a class="btn" href="writeups.html">Read the writeups</a><a class="btn alt" href="androscope.html">See AndroScope</a></p>
    </div>
  </div>
  <p class="readout" aria-hidden="true"><b data-off>00000000</b><span data-ascii></span></p>
</section>

<section class="record">
  <p><b>12+ years</b> in the field. <b>2,430+</b> vulnerabilities reported, <b>1,100+</b> of them P1 critical. <b>100+</b> Hall of Fame entries, with Microsoft, Meta, Apple and IBM among them.</p>
  <p class="record-l"><a href="research.html">See the public record</a></p>
</section>

<section class="core" data-core aria-labelledby="core-h">
  <div class="core-v" data-core-view>${map(lead.slug, 'big')}</div>
  <div class="core-in">
    <h2 id="core-h">Writeups</h2>
    <div class="core-p" data-core-panel>
      <h3><a href="${lead.slug}.html">${esc(lead.title)}</a></h3>
      <p>${esc(lead.blurb)}</p>
      <p class="core-m"><b>${lead.cve}</b><span>${SURFACE[lead.surface]}</span></p>
    </div>
    <div class="core-c" data-core-controls hidden>
      <button type="button" data-prev>Previous</button><button type="button" data-next>Next</button><button type="button" data-play aria-pressed="true">Pause</button>
      <span data-pos></span>
    </div>
    <p class="core-k">The ring holds every writeup. Turn it or pick one, and its bytes fly up and become the lion.</p>
  </div>
  <script type="application/json" data-core-lion>"${LION.cells}"</script>
  <script type="application/json" data-core-data>${JSON.stringify([lead, ...cases.filter((c) => c !== lead)].map((c) => [c.slug, c.title, c.blurb, c.cve || c.tag, SURFACE[c.surface]])).replace(/</g, '\\u003c')}</script>
</section>

<section class="sec">
  <div class="rows">${site.home.slice(1).map((s) => row(bySlug[s])).join('\n')}</div>
  <p class="more"><a class="btn alt" href="writeups.html">All ${cases.length} writeups</a></p>
</section>

${xfeed()}

<section class="scope">
  <div class="as-s" data-idle="${JSON.stringify(spots.slice(0, 5).map((s) => [s[1], s[2]]))}">${stage({ id: 'home', on: ['home'], x: 330, y: 190, label: 'A phone with a banking app. A round lens shows what each part of the screen does underneath.' })}</div>
  <div>
    <h2>AndroScope</h2>
    <p class="big">A rootless Android pentest framework. It reads an app, writes a test plan for it, and runs that plan from inside an authorized lab build.</p>
    ${phaseList}
    <p class="acts"><a class="btn" href="live-session.html">Play a live session</a><a class="btn alt" href="androscope.html">See AndroScope</a></p>
  </div>
</section>

<section class="sec">
  <div class="sec-h"><h2>Tools</h2><p data-repos-note>Latest public repositories on GitHub.</p></div>
  ${repoList(6)}
  <p class="more"><a class="btn alt" href="tools.html">All tools</a></p>
</section>`,
});

/* ---------- writeups index ---------- */
const count = (s) => cases.filter((c) => c.surface === s).length;
page({
  file: 'writeups', active: 'writeups', title: 'Writeups, mitsec', desc: 'The AndroScope paper plus redacted field cases: OAuth on custom schemes, WordPress, Next.js, GitLab, Keycloak, Artifactory and Android internals.',
  main: `<section class="head"><h1>Writeups</h1><p class="big">The AndroScope paper plus redacted field cases. Names, hosts and tokens are replaced with lab values.</p></section>
<section class="sec list" data-list>
  <div class="tools-bar">
    <input type="search" placeholder="Filter by CVE, class or keyword" aria-label="Filter writeups" data-q autocomplete="off">
    <div class="chips" role="group" aria-label="Surface"><button type="button" aria-pressed="true" data-f="">All <i>${cases.length}</i></button>${Object.keys(SURFACE).map((s) => `<button type="button" aria-pressed="false" data-f="${s}">${SURFACE[s]} <i>${count(s)}</i></button>`).join('')}</div>
  </div>
  <div class="rows">${cases.map(row).join('\n')}</div>
  <p class="none" data-none hidden>No writeup matches that filter. <button type="button" data-clear>Clear the filter</button></p>
</section>`,
});

/* ---------- article pages ---------- */
function dims(src) {
  if (src.endsWith('.svg')) { const s = read(src), m = s.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/); if (m) return [m[1], m[2]]; }
  return { 'assets/t/carbon/img/hud.webp': [784, 1168], 'assets/t/carbon/img/pipeline.webp': [1168, 784], 'assets/t/carbon/img/surface.webp': [1168, 784] }[src] || [];
}
function prose(slug, src = body[slug]) {
  const toc = [];
  let h = src.replace(/assets\/img\/(hud|pipeline|surface)\.jpg/g, 'assets/t/carbon/img/$1.webp').replace(/assets\/img\/([\w-]+\.svg)/g, 'assets/t/carbon/img/$1');
  h = h.replace(/<img src="([^"]+)"([^>]*?)\/?>/g, (_, s, r) => { const [w, y] = dims(s); return `<img src="${s}"${r.trimEnd()}${w ? ` width="${w}" height="${y}"` : ''} loading="lazy">`; });
  h = h.replace(/<h2(?: id="([^"]+)")?>([\s\S]*?)<\/h2>/g, (_, id, t) => {
    const text = plain(t); id = id || text.toLowerCase().replace(/&\w+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    toc.push([id, text]); return `<h2 id="${id}">${t}</h2>`;
  });
  h = h.replace(/<table( class="\w+")?>/g, '<div class="tbl"><table$1>').replace(/<\/table>/g, '</table></div>');
  return { h: tokenise(h), toc };
}
function facts(c, d = (x) => x) {
  const f = [['Published', `<time datetime="${c.date}">${day(c.date)}</time>`], ['Surface', SURFACE[c.surface]]];
  const when = (x) => (/^\d{4}-/.test(x) ? day(x) : x);
  if (c.credit) f.push(['Found by', c.credit], ...(c.reported ? [['Reported', when(c.reported)]] : []), [c.slug === 'pixnapping' ? 'First patch' : 'Fixed', when(c.fixed)]);
  if (c.cve) f.push(['CVE', c.cve]);
  for (const x of c.facts) {
    const w = x.match(/(CWE-\d+)(?: · CVSS ([\d.]+))?/);
    if (w) { f.push(['Weakness', w[1]]); if (w[2]) f.push(['CVSS', w[2]]); }
    else if (/^CVE-/.test(x)) continue;
    else if (x.startsWith('module')) f.push(['AndroScope module', x.split(' · ')[1]]);
    else if (/^v\d/.test(x)) f.push(['Version', x.replace(' · ', ', ')]);
    else if (/\./.test(x)) f.push(['Lab target', x]);
    else f.push(['Test account', x]);
  }
  const seen = f.map((y) => y[1]);
  const tags = c.tags.filter((t) => !seen.includes(t));
  if (tags.length) f.push(['Tags', tags.map(esc).join(', ')]);
  return `<dl class="facts">${f.map(([a, b]) => `<div><dt>${a}</dt><dd>${['Published', 'Surface', 'Test account', 'Found by', 'Reported', 'Fixed', 'First patch', ...(c.credit ? ['Tags'] : [])].includes(a) ? b : d(b)}</dd></div>`).join('')}</dl>`;
}
const stepsHtml = (c) => (c.steps.length ? `<ol class="steps4">${c.steps.map(([a, b]) => `<li><h2>${a}</h2><p>${b}</p></li>`).join('')}</ol>` : '');
const sign = (c) => { const p = c.signoff.split('·').map((s) => s.trim()).slice(2).filter((s) => !s.includes('@')).map((s) => s.toLowerCase()); return `<p class="sign">${site.name}, mitsec.${p.length ? ' ' + p.map((s) => s[0].toUpperCase() + s.slice(1) + '.').join(' ') : ''}</p>`; };
const tocHtml = (toc) => `<nav class="toc" aria-label="On this page"><ul>${toc.map(([i, t]) => `<li><a href="#${i}">${t}</a></li>`).join('')}</ul></nav>`;
function lensed(slug) {
  const L = LENSED[slug]; if (!L) return '';
  const [x, y, t, d] = L.spots[0];
  return `<section class="note-x" data-top>
  <div class="as-l"><h2>Under the screen</h2><p class="note-xi">Move the lens, or pick a part. Redrawn with lab values.</p>
    <div class="as-now"><h3 data-pt>${t}</h3><p data-pd>${d}</p></div>
    <div class="as-x" role="group" aria-label="Move the lens">${L.spots.map(([a, b, n, q], i) => `<button type="button" data-x="${a}" data-y="${b}" data-d="${esc(q)}" aria-pressed="${i === 0}">${n}</button>`).join('')}</div>
  </div>
  <div class="as-s">${stage({ id: 'note', on: [L.on], x, y, label: L.label })}</div>
</section>
`;
}
const wire = cases.filter((c) => c.slug !== 'androscope');
// a Turkish body has to carry the same code, links and headings as the English one
const META = JSON.parse(read('src/content/tr/meta.json'));
function same(slug, a, z) {
  const parts = (h) => [/<pre[\s\S]*?<\/pre>/g, /<code>[\s\S]*?<\/code>/g, /href="[^"]*"/g, /src="[^"]*"/g, /CVE-\d+-\d+/g].map((re) => (h.match(re) || []).sort().join('\n'));
  const x = parts(a), y = parts(z); x.forEach((s, i) => { if (s !== y[i]) { console.error('src/content/tr/' + slug + '.html differs from the English text in ' + ['pre', 'code', 'links', 'images', 'CVE numbers'][i]); process.exitCode = 1; } });
}
const LINKED = ['oauth-scheme', 'car-scheme', 'scheme-token', 'deeplink-auth', 'msa-deeplink'];
wire.forEach((c, i) => {
  const p = wire[i - 1], n = wire[i + 1], m = META[c.slug], own = read(`src/content/tr/${c.slug}.html`); same(c.slug, body[c.slug], own);
  const ld = (x, u) => ({ '@context': 'https://schema.org', '@type': 'TechArticle', headline: x.h1, description: x.desc, inLanguage: u ? 'tr' : 'en', datePublished: c.date, author: { '@type': 'Person', name: site.name, url: site.url }, image: `${site.url}/assets/og/${c.slug}.png` });
  const main = (x, { h, toc }, d) => `<article class="note">
<header class="note-h">
  <div><p class="crumb"><a href="writeups.html">Writeups</a></p><h1>${d(esc(x.h1))}</h1><p class="big">${d(x.lead)}</p></div>
  ${map(c.slug, 'big')}
</header>
${facts(c, d)}
${d(stepsHtml(x))}
${lensed(c.slug)}<div class="note-b">${d(tocHtml(toc)).replace('On this page', d === done ? 'Bu sayfada' : 'On this page')}<div class="prose">
${d(h)}
${LINKED.includes(c.slug) ? `<p class="try"><a class="btn alt" href="link-check.html">Check the links in your own manifest</a></p>\n` : ''}${sign(c)}
</div></div>
<nav class="pn" aria-label="More writeups">${p ? `<a href="${p.slug}.html" rel="prev"><span>Previous</span>${esc(p.title)}</a>` : '<span></span>'}${n ? `<a class="n" href="${n.slug}.html" rel="next"><span>Next</span>${esc(n.title)}</a>` : `<a class="n" href="androscope.html"><span>Next</span>AndroScope</a>`}</nav>
</article>`;
  page({
    file: c.slug, active: 'writeups', article: true, og: c.slug, title: `${c.h1} | mitsec`, desc: c.desc, scripts: [...(LENSED[c.slug] ? ['assets/js/lens.js'] : []), ...(/data-fig=/.test(own) ? ['assets/js/figures.js'] : [])], ld: ld(c),
    main: main(c, prose(c.slug), (s) => s),
    tr: { title: done(`${m.h1} | mitsec`), desc: done(m.desc), main: main({ steps: [], ...m }, prose(c.slug, own), done), ld: ld(m, 1) },
  });
});

/* ---------- androscope ---------- */
const inert = (id, o) => `<script type="application/json" id="${id}">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
{
  const c = bySlug.androscope, { h, toc } = prose('androscope');
  const VER = '12.9.66', plan = JSON.parse(read('src/androscope/plan.json'));
  const MODS = new Set(plan.steps.flatMap((s) => s.m)).size, TRACKS = ['Ground', 'Doors', 'Login', 'Traffic', 'Code', 'Depth'], PRI = ['Critical', 'High', 'Medium', 'Low', 'Skip'];
  const FW = ['Kotlin or Java', 'React Native', 'Flutter', '.NET MAUI'];
  const TRAITS = { scheme: 'Custom link scheme', links: 'Web links', provider: 'Exported provider', receiver: 'Exported receiver', push: 'Push messages', native: 'Native libraries', tabs: 'Custom Tabs', webkit: 'WebView origin rules', passkey: 'Passkeys', biometric: 'Fingerprint prompt', defense: 'Tamper protection', sdk: 'SDK entry points', lottie: 'Lottie animations', media: 'Bundled FFmpeg', model: 'Generative AI', api37: 'Targets Android 17' };
  const ON = ['scheme', 'links', 'provider', 'push'];
  const now = plan.steps.map((s) => { const [p, why] = s.v[s.r[s.d.map((k) => (k === 'fw' ? 0 : +ON.includes(k))).join('')]]; return { ...s, p, why }; }).sort((a, b) => a.p - b.p || a.k - b.k || (a.id < b.id ? -1 : 1));
  const SHOTS = [['live', 'Live flow', 'The session as it happens. When something changes the plan, the step and the reason appear on the right.'], ['plan', 'Plan', 'Every step with its priority, the reason for this app, its modules, and what to look for.'], ['http', 'HTTP history', 'Requests seen from inside the app. Marked when they carry a token or follow a read from storage.']];
  const FLOW = [
    ['Patch', 'The agent goes into an authorized lab copy, so the phone stays stock. Split bundles are merged into one app first.'],
    ['Map', 'Framework, open doors, links, libraries and protections. If something cannot be read, it says so instead of showing zero.'],
    ['Plan', 'Up to 64 steps, each with a reason. Steps that do not fit the app are dropped.'],
    ['Walk', 'You use the app, the agent writes one timeline. New evidence can raise a step, and the cause stays attached to it.'],
    ['Report', 'HTML and Markdown from the saved evidence. Two sessions can be compared, so a new version shows what changed.'],
  ];
  page({
    file: 'androscope', active: 'androscope', og: 'androscope', title: 'AndroScope, rootless Android pentest framework | mitsec', desc: c.desc, scripts: ['assets/js/lens.js', 'assets/js/scope.js'],
    main: `<section class="as-top" data-top>
  <div class="as-l"><h1>AndroScope</h1>
    <p class="big">${c.lead}</p>
    <p class="acts"><a class="btn" href="live-session.html">Play a live session</a><a class="btn alt" href="#plan">Build a session plan</a></p>
    <div class="as-now"><h2 data-pt>${spots[0][3]}</h2><p data-pd>${spots[0][4]}</p></div>
    <div class="as-x" role="group" aria-label="Move the lens">${spots.map(([, x, y, t, d], i) => `<button type="button" data-x="${x}" data-y="${y}" data-d="${esc(d)}" aria-pressed="${i === 0}">${t}</button>`).join('')}</div>
  </div>
  <div class="as-s">${stage({ id: 'top', on: ['home'], x: spots[0][1], y: spots[0][2], label: 'A phone with a banking app. A round lens shows what each part of the screen does underneath.' })}</div>
</section>
<section class="sec as-flow"><div class="sec-h"><h2>One session, start to finish</h2><p>Version ${VER}, for Termux and Windows.</p></div>
  <ol>${FLOW.map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join('')}</ol>
</section>
<section class="sec as-plan" id="plan" data-plan>
  <div class="sec-h"><h2>Describe an app, get its plan</h2><p>${plan.steps.length} steps and ${MODS} modules, with the priorities of version ${VER}. The code behind them stays private.</p></div>
  <div class="as-g">
    <div class="as-app">
      <fieldset><legend>Built with</legend><div class="chips">${FW.map((t, i) => `<button type="button" data-fw="${i}" aria-pressed="${i === 0}">${t}</button>`).join('')}</div></fieldset>
      <fieldset><legend>The app has</legend><div class="as-t">${Object.entries(TRAITS).map(([k, t]) => `<label><input type="checkbox" data-trait="${k}"${ON.includes(k) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
      <fieldset><legend>Then, during the session</legend><div class="as-e">${plan.events.map(([, t], i) => `<button type="button" data-ev="${i}" aria-pressed="false">${t}</button>`).join('')}</div></fieldset>
      <p class="as-live" aria-hidden="true" data-live></p>
    </div>
    <div class="as-out">
      <p class="as-sum" aria-live="polite" data-sum></p>
      <div class="as-strip" aria-hidden="true" data-strip style="--n:${plan.steps.length}"></div>
      <ol data-steps>${now.map((s, n) => `<li data-id="${s.id}" data-p="${s.p}"${s.p === 4 || n > 11 ? ' hidden' : ''}><button type="button" aria-expanded="false"><b>${PRI[s.p]}</b><em>${TRACKS[s.k]}</em><span>${esc(s.t)}</span><small>${esc(s.why)}</small><i>${s.m.join(', ')}</i></button><div hidden><p>What a result looks like: ${esc(s.l[0].toLowerCase() + s.l.slice(1))}</p></div></li>`).join('')}</ol>
      <noscript><style>[data-steps] li[hidden]:not([data-p="4"]){display:block}</style></noscript>
      <p class="as-more"><button type="button" class="btn alt" data-more>Show every step</button></p>
      <p class="as-skip" data-skip></p>
    </div>
  </div>
</section>
<section class="sec as-con" data-shots>
  <div class="sec-h"><h2>The console</h2><p>Real screens from version ${VER}, fed with an invented lab app.</p></div>
  <div class="chips" role="group" aria-label="Console screen">${SHOTS.map(([k, t, d], i) => `<button type="button" data-shot="${k}" data-d="${esc(d)}" aria-pressed="${i === 0}">${t}</button>`).join('')}</div>
  <figure><div class="as-shot" tabindex="0" role="region" aria-label="Console screenshot, scrolls sideways on small screens"><img src="${v('assets/img/console-live.webp')}" width="2304" height="1440" alt="AndroScope web console" loading="lazy"></div><figcaption data-cap>${SHOTS[0][2]}</figcaption></figure>
</section>
${inert('plan-data', { plan: plan.steps.map(({ id, k, d, v, r }) => ({ id, k, d, v, r })), events: plan.events })}
<article class="note"><div class="note-b">${tocHtml(toc)}<div class="prose">
${h}
${sign(c)}
</div></div></article>`,
  });

  const SC = [...new Set(SESSION.map((s) => s[2]))], f = SESSION[0][3][0];
  page({
    file: 'live-session', active: 'androscope', og: 'androscope', title: 'AndroScope live session | mitsec', desc: 'A nine-step walk through an AndroScope session on an invented wallet app, with a lens that shows what happens under each screen.', scripts: ['assets/js/lens.js'],
    main: `<section class="ls" data-live-session>
  <h1>AndroScope live session</h1>
  <div class="ls-g">
    <div class="ls-s">${stage({ id: 'live', h: 350, on: SC, x: f[2], y: f[3], label: 'The lab phone. A round lens shows what happens under the current screen.' })}</div>
    <div class="ls-t">
      <p class="ls-n" data-n>1 of ${SESSION.length}</p>
      <h2 data-h>${SESSION[0][0]}</h2>
      <p class="big" data-p>${SESSION[0][1]}</p>
      <ol class="ls-f" data-feed aria-live="polite" aria-label="What the agent sees">${SESSION[0][3].map(([a, b, , , , m]) => `<li><b>${a}</b><span>${b}${m ? `<code>${m}</code>` : ''}</span></li>`).join('')}</ol>
    </div>
  </div>
  <div class="ls-c"><button type="button" class="btn" data-play>Play</button><button type="button" class="btn alt" data-prev>Back</button><button type="button" class="btn alt" data-next>Next</button>
    <ol>${SESSION.map(([t], i) => `<li><button type="button" data-seg="${i}"${i ? '' : ' aria-current="step"'}><i></i><span>${t}</span></button></li>`).join('')}</ol></div>
  <p class="ls-x">Scripted for this page after version ${VER}. The app, its hosts and its data are invented. While paused, move the lens yourself.</p>
  <noscript><ol class="prose">${SESSION.map(([a, b, , e]) => `<li><b>${a}</b> ${b} ${e.map((x) => x[1]).join('. ')}.</li>`).join('')}</ol></noscript>
</section>
${inert('session', SESSION)}`,
  });
}

/* ---------- tools ---------- */
const picks = [['androscope', 'AndroScope', 'Reads an Android app, orders up to 64 test steps for it, and runs them without root.', 'Framework'], ['wpsniper', 'WPSniper', 'CVE-2026-87902 detector. get_page_template include class. Detect-only. Authorized lab.', 'WordPress'], ['nextforge', 'NextForge', 'One-file Next.js lab scanner. Profile, matching class, curl + report snippet. Authorized only.', 'Next.js'], ['artifactory-join', 'Artifactory join-key check', 'CVE-2026-82329 field note. Self-hosted Access, empty join key class.', 'Artifactory']];
page({
  file: 'tools', active: 'tools', title: 'Tools, mitsec', desc: 'Open-source security tools by mitsec: AndroScope, WPSniper, NextForge, GitLabSniper, KeySniper, AndroHunter and more.',
  main: `<section class="head"><h1>Tools</h1><p class="big">AndroScope comes first. The rest is public on GitHub. Use them only on systems you own or have written permission to test.</p></section>
<section class="sec"><div class="sec-h"><h2>In your browser</h2></div>
  <div class="rows"><a class="row" href="link-check.html">${map('oauth-scheme')}<span class="row-t">Deep link check</span><span class="row-b">Paste an Android manifest and see which links have no owner.</span><span class="row-m"><span>Android</span></span></a></div></section>
<section class="sec"><div class="sec-h"><h2>With a writeup</h2></div>
  <div class="rows">${picks.map(([s, t, d, k]) => `<a class="row" href="${s}.html">${map(s)}<span class="row-t">${t}</span><span class="row-b">${esc(d)}</span><span class="row-m"><span>${k}</span></span></a>`).join('')}</div></section>
<section class="sec"><div class="sec-h"><h2>On GitHub</h2><p data-repos-note>Public repositories, most recently updated first.</p></div>
  ${repoList()}
  <p class="more"><a class="btn alt" href="https://github.com/ynsmroztas" rel="me noopener" target="_blank">Open GitHub profile</a></p></section>`,
});

/* ---------- research ---------- */
const now = 2026, from = 2015;
const noted = cases.filter((c) => c.cve && !c.credit);
page({
  file: 'research', active: 'research', title: 'Research, mitsec', desc: 'Public CVE slice and Hall of Fame programs for Yunus Emre Öztaş / mitsec.',
  main: `<section class="head"><h1>Research</h1><p class="big">Selected CVE notes and the programs that keep a public record. Private-program work stays off this list.</p></section>
<section class="record slim"><p><b>100+</b> Hall of Fame entries. <b>2,430+</b> vulnerabilities reported. <b>1,100+</b> P1 critical. <b>12+</b> years.</p></section>
<section class="sec"><div class="sec-h"><h2>Selected CVE notes</h2></div>
<div class="tbl"><table class="cves"><thead><tr><th>ID</th><th>Target</th><th>Class</th><th>Severity</th><th>Year</th></tr></thead><tbody>
${site.cves.map(([id, y, s, t, n]) => `<tr><td>${id}</td><td>${t}</td><td>${n}</td><td><span class="sev ${s.toLowerCase()}">${s}</span></td><td>${y}</td></tr>`).join('\n')}
</tbody></table></div></section>
<section class="sec"><div class="sec-h"><h2>CVEs with a full writeup</h2></div><div class="rows">${noted.map(row).join('\n')}</div></section>
<section class="sec"><div class="sec-h"><h2>Hall of Fame</h2><p>Year of first entry to today.</p></div>
<ul class="hof">${site.hof.map(([n, y]) => `<li><span>${n}</span><i style="--a:${((y - from) / (now - from) * 100).toFixed(1)}%"></i><b>since ${y}</b></li>`).join('')}</ul>
<p class="plat">Bug bounty platforms: ${['HackerOne', 'Bugcrowd', 'Intigriti'].map((n) => `<a href="${site.profiles.find((p) => p[0] === n)[1]}" rel="me noopener" target="_blank">${n}</a>`).join(', ')} and YesWeHack.</p></section>`,
});

/* ---------- deep link check ---------- */
{
  const ex = { manifest: read('src/link-check/example.xml').trim(), file: read('src/link-check/assetlinks.json').trim(), host: 'www.lab.example', fp: JSON.parse(read('src/link-check/assetlinks.json'))[0].target.sha256_cert_fingerprints[0] };
  const MEAN = [
    ['open', 'No owner', 'A custom scheme such as myapp://. Any app can declare the same one, so whatever the link carries can end up there.'],
    ['off', 'Not verified', 'An https link that the app asks for but the domain does not confirm. Since Android 12 the browser takes it.'],
    ['ask', 'Not proven yet', 'The manifest is right. The answer now depends on the assetlinks.json file of that domain.'],
    ['ok', 'Verified', 'The domain names this package and this certificate. Another app only gets the link if the domain or the user allows it.'],
  ];
  page({
    file: 'link-check', active: 'tools', og: 'link-check', title: 'Deep link check for Android manifests | mitsec', desc: 'Paste an Android manifest and see who can receive each link: custom schemes without an owner, App Links that never get verified, and wrong assetlinks.json files. Runs in the browser.', scripts: ['assets/js/link-check.js'],
    csp: CSP.replace(' https://api.github.com', ''),
    main: `<section class="head lk-top"><h1>Who gets your deep links?</h1><p class="big">Paste an Android manifest. For every link it declares, you see whether the app owns it or another app can take it. Your text stays on this page, no request is made with it.</p></section>
<section class="sec lk" data-links>
  <div class="lk-g">
    <div class="lk-i"><div>
      <label for="lk-src">AndroidManifest.xml, or only the part with the intent filters</label>
      <textarea id="lk-src" data-src rows="19" spellcheck="false" autocomplete="off" wrap="off"></textarea>
      <p class="lk-c" data-hint hidden>An invented wallet app, as an example. Paste your own manifest over it.</p>
      <div class="lk-b"><label class="btn alt"><input type="file" data-file accept=".xml,text/xml,application/xml">Open a file</label><button type="button" class="btn alt" data-ex>Load the example</button><button type="button" class="btn alt" data-clear>Clear</button></div>
      <label for="lk-pkg">Package name, if the manifest does not say it</label>
      <input id="lk-pkg" data-pkg type="text" spellcheck="false" autocomplete="off" autocapitalize="off">
      <label for="lk-fp">SHA-256 fingerprint of the signing certificate</label>
      <input id="lk-fp" data-fp type="text" spellcheck="false" autocomplete="off" autocapitalize="off">
      <p class="lk-e" data-fperr role="status"></p>
      <p class="lk-c">Read it from the APK with <code>apksigner verify --print-certs app.apk</code></p>
    </div></div>
    <div class="lk-o">
      <p class="lk-sum" aria-live="polite" data-sum>This tool needs JavaScript.</p>
      <ol data-out></ol>
      <p class="lk-side" data-side></p>
      <p class="lk-r"><button type="button" class="btn alt" data-report>Copy the result</button><span role="status" data-said></span></p>
    </div>
  </div>
</section>
<section class="sec lk-m"><div class="sec-h"><h2>What the answers mean</h2></div>
  <dl>${MEAN.map(([v, t, d]) => `<div data-v="${v}"><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>
</section>
<section class="sec lk-n2"><div class="sec-h"><h2>What it cannot see</h2></div>
  <ul><li>What the app does with a link after it arrives. A verified link can still carry a bad value.</li><li>How the server sends the file. It has to answer over https, without a redirect, as application/json.</li><li>Entries that a library adds during the build, unless you paste the merged manifest from the finished app.</li></ul>
  <p>The last word is on the phone: <code>adb shell pm get-app-links lab.wallet.app</code> lists each domain and its state on Android 12 and up. The rules on this page follow the <a href="https://developer.android.com/training/app-links/verify-applinks" rel="noopener" target="_blank">Android documentation</a>.</p>
</section>
<section class="sec"><div class="sec-h"><h2>What happens when nobody owns the link</h2></div><div class="rows">${LINKED.slice(0, 3).map((s) => row(bySlug[s])).join('\n')}</div></section>
${inert('link-example', ex)}`,
  });
}

/* ---------- small pages ---------- */
page({ file: '404', title: 'Page not found, mitsec', desc: 'This page does not exist.', main: `<section class="head"><h1>Nothing at this address</h1><p class="big">The page moved or never existed. Every writeup is listed on one page.</p><p class="acts"><a class="btn" href="writeups.html">Open writeups</a><a class="btn alt" href="./">Go home</a></p></section>` });
fs.writeFileSync('404.html', read('404.html').replace('<head>', '<head>\n<base href="/">').replace(/<link rel="canonical"[^>]*>\n/, ''));
fs.writeFileSync('stats.html', `<!doctype html><html lang="en"><meta charset="utf-8"><title>Moved to Research</title><link rel="canonical" href="${site.url}/research.html"><meta http-equiv="refresh" content="0;url=research.html"><p>This page moved to <a href="research.html">Research</a>.</p></html>\n`);

/* ---------- search, feed, sitemap ---------- */
fs.writeFileSync('assets/data/search.json', JSON.stringify([
  ...NAV.map(([p, l]) => ({ t: l, d: 'Page', u: href(p) })), { t: 'Live session', d: 'AndroScope walkthrough', u: 'live-session.html' }, { t: 'Deep link check', d: 'Tool in the browser', u: 'link-check.html', k: 'app links assetlinks.json manifest custom scheme autoVerify android' },
  ...Object.entries(themes).map(([n, t]) => ({ t: t.label + ' theme', d: 'Theme', th: n, k: 'colour color dark switch' })),
  ...cases.map((c) => ({ t: c.title, d: c.cve || c.tag, u: c.slug + '.html', k: [c.blurb, ...c.tags, SURFACE[c.surface]].join(' ') })),
  ...site.cves.map(([id, , , t, n]) => ({ t: id, d: t, u: 'research.html', k: n })),
  ...repos.map((r) => ({ t: r.name, d: 'GitHub', u: 'https://github.com/ynsmroztas/' + r.name, k: r.description })),
  ...site.profiles.map(([n, u]) => ({ t: n, d: 'Profile', u })), { t: 'security.txt', d: 'Disclosure contact', u: 'security.txt' },
]));
const recent = [...cases].sort((a, b) => b.date.localeCompare(a.date));
fs.writeFileSync('feed.xml', `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel><title>mitsec writeups</title><link>${site.url}/writeups.html</link><description>Field cases by ${site.name}</description><language>en</language>
${recent.map((c) => `<item><title>${esc(c.title)}</title><link>${site.url}/${c.slug}.html</link><guid>${site.url}/${c.slug}.html</guid><pubDate>${new Date(c.date).toUTCString()}</pubDate><description>${esc(c.blurb)}</description></item>`).join('\n')}
</channel></rss>\n`);
fs.writeFileSync('assets/data/search-tr.json', JSON.stringify(JSON.parse(read('assets/data/search.json')).map((x) => ({ ...x, t: /github|Profile/i.test(x.d) ? x.t : say(x.t, 'search'), d: say(x.d, 'search'), k: [x.k, x.t].filter(Boolean).join(' '), u: x.u && (x.u === './' ? 'tr/' : TRPAGES.includes(x.u.replace('.html', '')) ? 'tr/' + x.u : x.u) }))));
const urls = ['', ...TRPAGES.map((p) => 'tr/' + (p === 'index' ? '' : p + '.html')), 'androscope.html', 'tools.html', 'writeups.html', 'research.html', 'live-session.html', 'link-check.html', ...wire.map((c) => c.slug + '.html')];
fs.writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="utf-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${site.url}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
console.log('built', urls.length + 2, 'pages');
if (missing.size) { console.log(missing.size, 'texts without a translation'); if (process.argv[2] === 'missing') for (const [k, w] of missing) console.log(w + '\t' + k); }
