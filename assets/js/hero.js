/* The hero is a real hex dump of the writeups. The wordmark is cut out of the
   bytes, and the yellow selection decodes whatever it covers back to text. */
(function () {
  'use strict';
  const host = document.querySelector('[data-hero]'); if (!host) return;
  const cv = host.querySelector('canvas'), ctx = cv.getContext('2d'), offEl = host.querySelector('[data-off]'), ascEl = host.querySelector('[data-ascii]');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const C = window.mitsecColour; let G, DIM, LIT;
  function ink() { G = C('#070B2E'); DIM = [C('#1A2570'), C('#26359E'), C('#2B62A6'), C('#6B6446'), C('#443C94'), C('#7C4566')]; LIT = [C('#5A6FE8'), C('#93A8FF'), C('#54E6FF'), C('#FFE45C'), C('#B9A2FF'), C('#FF7A8F')]; }
  const cls = (c) => (c <= 32 ? 0 : c >= 97 && c <= 122 ? 1 : c >= 65 && c <= 90 ? 2 : c >= 48 && c <= 57 ? 3 : c === 60 || c === 62 || c === 47 || c === 58 ? 5 : 4);
  let text = '', W, H, dpr, cw, ch, cols, tile, dim, lit, mask, mask2, eyes, comp, tmp, glow, visible = true, raf = 0, last = 0, scroll = 0, lens = { x: 0, y: 0 }, goal = null, tick = 0, born = 0, waves = [], page = 0, sparks = [];
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); const x = c.getContext('2d'); x.scale(dpr, dpr); return [c, x]; };
  const at = (r, c) => { const n = ((r % tile) + tile) % tile * cols + c; return text.charCodeAt(n % text.length); };

  function setup() {
    ink();
    const b = host.getBoundingClientRect(); W = b.width; H = b.height; dpr = Math.min(devicePixelRatio || 1, 1.75);
    cv.width = W * dpr; cv.height = H * dpr;
    const small = W < 700; cw = small ? 17 : 22; ch = small ? 16 : 20; cols = Math.ceil(W / cw); cw = W / cols; tile = Math.ceil(H / ch) + 2;
    const font = 'condensed 500 ' + (small ? 9.5 : 11.5) + 'px "Martian Mono", monospace';
    let a, x, y;
    [dim, x] = mk(W, tile * ch); [lit, y] = mk(W, tile * ch);
    for (const g of [x, y]) { g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; }
    for (let r = 0; r < tile; r++) for (let c = 0; c < cols; c++) {
      const v = at(r, c), h = v.toString(16).toUpperCase().padStart(2, '0'), k = cls(v);
      x.fillStyle = DIM[k]; x.fillText(h, (c + .5) * cw, (r + .5) * ch);
      y.fillStyle = LIT[k]; y.fillText(h, (c + .5) * cw, (r + .5) * ch);
    }
    [mask, a] = mk(W, H); [tmp] = mk(W, H);
    let fs = 100; const f = (s) => 'semi-condensed 800 ' + s + 'px "Martian Mono", monospace';
    const lines = small ? ['mit', 'sec'] : ['mitsec'], set = (n) => { a.font = f(n); a.letterSpacing = (-.06 * n) + 'px'; };
    set(fs); const m = a.measureText(lines[0]).width;
    fs = Math.min(fs * (W * .93) / m, small ? H * .46 / 1.5 : H * .52 / .8); set(fs);
    a.textBaseline = 'alphabetic'; a.fillStyle = '#fff';
    const w = a.measureText(lines[0]).width, top = small ? 10 : Math.max(24, (H * .6 - fs * .8) / 2);
    lines.forEach((l, i) => a.fillText(l, (W - w) / 2, top + fs * (.8 + i * .68)));
    /* the lion, same bytes, second mask */
    const lh = small ? Math.min(H * .43, W * .86) : H * .61, k = lh / 1026, lx = W / 2 - 590 * k, ly = (small ? 14 : 18) - 20 * k; let b2, e2;
    [mask2, b2] = mk(W, H); b2.translate(lx, ly); b2.scale(k, k); b2.fillStyle = '#fff'; b2.strokeStyle = '#fff'; b2.lineWidth = small ? 9 : 5; const P = new Path2D(host.dataset.lion); b2.fill(P); b2.stroke(P);
    [eyes, e2] = mk(W, H); e2.translate(lx, ly); e2.scale(k, k); e2.fillStyle = C('#FFE45C'); e2.fill(new Path2D(host.dataset.eyes)); [comp] = mk(W, H);
    glow = [mask, mask2].map((im) => { const [g, gx] = mk(W, H); gx.filter = 'blur(' + Math.round(fs * .14) + 'px)'; gx.globalAlpha = .34; gx.drawImage(im, 0, 0, W, H); gx.filter = 'none'; gx.globalAlpha = 1; gx.globalCompositeOperation = 'source-in'; gx.fillStyle = C('#2D46CD'); gx.fillRect(0, 0, W, H); return g; });
    lens.x = W * .7; lens.y = top + fs * (small ? 1.2 : .5); lens.base = lens.y; lens.amp = fs * .32;
  }
  function layer(g, img, y0) { const h = tile * ch; for (let y = -y0; y < H; y += h) g.drawImage(img, 0, y, W, h); }
  function draw(now) {
    const age = still || !born ? 9 : (now - born) / 1000, shown = Math.min(1, age / .85), grow = Math.max(0, Math.min(1, (age - .7) / .5));
    const y0 = Math.round((((scroll % (tile * ch)) + tile * ch) % (tile * ch)) * dpr) / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = G; ctx.fillRect(0, 0, W, H); layer(ctx, dim, y0); const CY = 8.5, u = still ? 0 : Math.max(0, age - 1) / CY, which = Math.floor(u) % 2, wipe = Math.min(1, Math.max(0, (u % 1) * CY - (CY - 1.1)) / 1.1), cut = Math.ceil(wipe * H * .72 / ch) * ch;
    ctx.globalAlpha = 1 - wipe; ctx.drawImage(glow[which], 0, 0, W, H); ctx.globalAlpha = wipe; if (wipe) ctx.drawImage(glow[1 - which], 0, 0, W, H); ctx.globalAlpha = 1;
    const cg = comp.getContext('2d'), M = [mask, mask2]; cg.clearRect(0, 0, W, H); cg.save(); cg.beginPath(); cg.rect(0, cut, W, H); cg.clip(); cg.drawImage(M[which], 0, 0, W, H); cg.restore();
    if (cut) { cg.save(); cg.beginPath(); cg.rect(0, 0, W, cut); cg.clip(); cg.drawImage(M[1 - which], 0, 0, W, H); cg.restore(); }
    const t = tmp.getContext('2d'); t.globalCompositeOperation = 'source-over'; t.fillStyle = C('#1C2CA8'); t.fillRect(0, 0, W, H); layer(t, lit, y0);
    t.globalCompositeOperation = 'destination-in'; t.drawImage(comp, 0, 0, W, H); ctx.drawImage(tmp, 0, 0, W, H);
    if (which || cut) { ctx.save(); ctx.beginPath(); if (which) ctx.rect(0, cut, W, H); else ctx.rect(0, 0, W, cut); ctx.clip(); ctx.drawImage(eyes, 0, 0, W, H); ctx.restore(); }
    if (cut && wipe < 1) { ctx.fillStyle = C('#FFE45C'); ctx.fillRect(0, cut - 3, W, 3); }
    if (!still && age > 1) {
      while (sparks.length < (W < 700 ? 14 : 46)) sparks.push({ r: Math.floor(Math.random() * tile), c: Math.floor(Math.random() * cols), t: now + Math.random() * 1800, k: Math.floor(Math.random() * 3) });
      ctx.font = 'condensed 700 ' + (W < 700 ? 9.5 : 11.5) + 'px "Martian Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      sparks = sparks.filter((s) => {
        const p = (now - s.t) / 900; if (p < 0) return true; if (p > 1) return false;
        let y = s.r * ch - y0; if (y < -ch) y += tile * ch; const v = at(s.r, s.c);
        ctx.globalAlpha = Math.sin(p * Math.PI); ctx.fillStyle = [C('#54E6FF'), C('#A78BFF'), C('#FF7A8F')][s.k]; ctx.fillRect(s.c * cw, y, cw, ch); ctx.fillStyle = G;
        ctx.fillText((p < .5 ? (v * 7 + Math.floor(now / 60)) % 256 : v).toString(16).toUpperCase().padStart(2, '0'), (s.c + .5) * cw, y + ch / 2); return true;
      }); ctx.globalAlpha = 1;
    }
    if (shown < 1) { const y = Math.ceil(shown * H / ch) * ch; ctx.fillStyle = G; ctx.fillRect(0, y, W, H - y); ctx.fillStyle = C('#FFE45C'); ctx.fillRect(0, y - ch, W * ((shown * H / ch) % 1), ch); }
    if (waves.length) drawWaves(now, y0);
    /* selection */
    const row0 = Math.floor((lens.y + y0) / ch), R = (W < 700 ? 2 : 4) * grow, sel = [];
    ctx.font = 'condensed 700 ' + (W < 700 ? 11 : 14) + 'px "Martian Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (grow > 0) for (let d = -Math.floor(R); d <= R; d++) {
      const r = row0 + d, half = Math.round(Math.sqrt(Math.max(0, 1 - (d / (R + .6)) ** 2)) * R * 1.9), mid = Math.floor(lens.x / cw), c0 = Math.max(0, mid - half), c1 = Math.min(cols - 1, mid + half), y = r * ch - y0;
      if (c1 < c0) continue;
      ctx.fillStyle = C('#FFE45C'); ctx.fillRect(Math.round(c0 * cw), Math.floor(y), Math.round((c1 - c0 + 1) * cw), ch + 1); sel.push([r, c0, c1, y]);
    }
    ctx.fillStyle = G;
    for (const [r, c0, c1, y] of sel) for (let c = c0; c <= c1; c++) ctx.fillText(String.fromCharCode(at(r, c)), (c + .5) * cw, y + ch / 2);
    if (tick++ % 8 === 0) {
      const r = ((row0 % tile) + tile) % tile, o = r * cols; offEl.textContent = (o % text.length).toString(16).toUpperCase().padStart(8, '0');
      let s = ''; for (let i = 0; i < 220; i++) s += text[(o + i) % text.length]; ascEl.textContent = s;
    }
  }
  function drawWaves(now, y0) {
    waves = waves.filter((w) => now - w.t < 1100);
    ctx.font = 'condensed 700 ' + (W < 700 ? 11 : 14) + 'px "Martian Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const w of waves) {
      const p = (now - w.t) / 1100, r = 30 + p * Math.max(420, W * .5), band = ch * (1.7 - p);
      for (let row = Math.floor((w.y - r + y0) / ch) - 1; row * ch - y0 < Math.min(H, w.y + r + ch); row++) {
        const y = (row + .5) * ch - y0; if (y < -ch) continue;
        for (let c = 0; c < cols; c++) {
          const x = (c + .5) * cw, d = Math.abs(Math.hypot(x - w.x, y - w.y) - r); if (d > band) continue;
          ctx.globalAlpha = 1 - p * p; ctx.fillStyle = C('#54E6FF'); ctx.fillRect(c * cw, y - ch / 2, cw + .5, ch + .5); ctx.fillStyle = G; ctx.fillText(String.fromCharCode(at(row, c)), x, y);
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  function frame(now) {
    raf = 0; const dt = Math.min(now - last, 50) / 1000; last = now;
    if (document.documentElement.classList.contains('intro')) return go();
    if (!born) born = now;
    scroll += dt * 9 + (scrollY - page) * .55; page = scrollY;
    const g = goal || { x: W * (.5 + .36 * Math.sin(now / 5200)), y: lens.base + lens.amp * Math.sin(now / 3100) }, k = 1 - Math.pow(.002, dt);
    lens.x += (g.x - lens.x) * k; lens.y += (g.y - lens.y) * k;
    draw(now); go();
  }
  function go() { if (!raf && visible && !still && !document.hidden) raf = requestAnimationFrame(frame); }
  const pt = (e) => { const b = cv.getBoundingClientRect(); goal = { x: e.clientX - b.left, y: e.clientY - b.top }; if (still) { lens.x = goal.x; lens.y = goal.y; tick = 0; draw(0); } };
  Promise.all([fetch(host.dataset.src).then((r) => r.text()), document.fonts.load('condensed 500 12px "Martian Mono"'), document.fonts.load('800 80px "Martian Mono"')]).then(([t]) => {
    text = t; setup(); page = scrollY; if (still) draw(0); go();
    if (!still) host.addEventListener('pointerdown', (e) => { if (e.target.closest('a')) return; const b = cv.getBoundingClientRect(); waves.push({ x: e.clientX - b.left, y: e.clientY - b.top, t: performance.now() }); if (waves.length > 4) waves.shift(); });
    host.addEventListener('pointermove', pt); host.addEventListener('pointerleave', () => { goal = null; });
    let w = W; new ResizeObserver(() => { const b = host.getBoundingClientRect(); if (b.width !== w || Math.abs(b.height - H) > 90) { w = b.width; const s = { x: lens.x, y: lens.y }; setup(); if (s.x < W) Object.assign(lens, s); draw(performance.now()); } }).observe(host);
    addEventListener('themechange', () => { const l = { x: lens.x, y: lens.y }; setup(); Object.assign(lens, l); tick = 0; draw(performance.now()); });
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; go(); }).observe(host);
    document.addEventListener('visibilitychange', go);
  }).catch(() => {});
})();
