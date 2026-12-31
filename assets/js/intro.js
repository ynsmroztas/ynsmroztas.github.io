/* The opening: hex pairs from the page gather into the lion, the eyes light up, the name is typed underneath. */
(function () {
  'use strict';
  const root = document.documentElement, host = document.querySelector('[data-hero]'), cells = document.querySelector('[data-core-lion]');
  if (!root.classList.contains('intro') || !host || !cells) { if (window.mitsecIntroEnd) window.mitsecIntroEnd(); return; }
  const C = window.mitsecColour, LION = JSON.parse(cells.textContent), N = 64, NAME = 'ynsmroztas', HEX = '0123456789ABCDEF';
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.className = 'open'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv);
  const G = C('#070B2E'), INK = [C('#C3CCF7'), C('#E6EBFF'), C('#A9B6EE'), C('#FF7A90')], DIM = C('#5A6FE8'), EYE = C('#FFE45C');
  let W, H, d, s, x0, y0, fs, parts = [], t0 = 0, out = 0, over = false;
  const rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }, ease = (p) => 1 - Math.pow(1 - p, 4), lim = (v) => Math.max(0, Math.min(1, v));
  function size() {
    W = innerWidth; H = innerHeight; d = Math.min(devicePixelRatio || 1, 2); cv.width = W * d; cv.height = H * d;
    s = Math.max(3, Math.floor(Math.min(W * .88, H * .62) / N * d) / d); x0 = Math.round((W - s * N) / 2); y0 = Math.round(H * .45 - s * N / 2); fs = Math.min(s * N * .125, W * .1);
    parts = []; for (let i = 0; i < N * N; i++) if (LION[i] !== '0') { const x = i % N, y = (i / N) | 0, a = rnd(i) * 6.283, r = Math.max(W, H) * (.35 + rnd(i + 9) * .5); parts.push({ i, x, y, e: LION[i] === '2', fx: W / 2 + Math.cos(a) * r, fy: H / 2 + Math.sin(a) * r, w: rnd(i + 3) * .45 + (N - y) / N * .2, h: HEX[(rnd(i + 5) * 16) | 0] + HEX[(rnd(i + 7) * 16) | 0] }); }
  }
  function draw(now) {
    if (!t0) t0 = now; const t = (now - t0) / 1000, q = out ? lim((now - out) / 520) : 0;
    g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H);
    /* leaving: the cover is lifted row by row, the lion scatters upward */
    const lift = Math.ceil(q * 26) / 26 * H; g.fillStyle = G; g.fillRect(0, 0, W, H - lift);
    if (q && q < 1) { g.fillStyle = EYE; g.fillRect(0, H - lift - 3, W, 3); }
    g.save(); g.beginPath(); g.rect(0, 0, W, H - lift); g.clip();
    g.font = '500 11px "Martian Mono", monospace'; g.textBaseline = 'middle'; g.textAlign = 'center';
    const lit = t > 1.32 && !(t > 1.44 && t < 1.5);
    for (const p of parts) {
      const k = lim((t - p.w) / .75), e = ease(k), tx = x0 + p.x * s, ty = y0 + p.y * s, x = p.fx + (tx - p.fx) * e, y = p.fy + (ty - p.fy) * e; if (!k) continue;
      if (p.e && k === 1 && !lit) continue;
      if (e < .82) { g.fillStyle = DIM; g.globalAlpha = Math.min(1, k * 3); if (p.i % 3 === 0) g.fillText(p.h, x, y); else g.fillRect(x, y, 2, 2); g.globalAlpha = 1; }
      else { g.fillStyle = p.e ? EYE : INK[p.i % 13 === 0 ? 3 : p.i % 3]; g.fillRect(Math.round(x * d) / d, Math.round(y * d) / d, s, s); }
    }
    if (t > 1.45) {
      const n = Math.min(NAME.length, Math.floor((t - 1.45) / .055)), y = y0 + s * N + fs * 1.25; g.font = 'condensed 700 ' + fs + 'px "Martian Mono", monospace'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.letterSpacing = (-.03 * fs) + 'px';
      const w = g.measureText(NAME).width, x = (W - w) / 2; g.fillStyle = INK[1];
      const head = NAME.slice(0, n), tail = n < NAME.length ? HEX[(now / 40 | 0) % 16] : ''; g.fillText(head, x, y); if (tail) { g.fillStyle = EYE; g.fillText(tail, x + g.measureText(head).width, y); }
      else if ((now / 260 | 0) % 2) { g.fillStyle = EYE; g.fillRect(x + w + fs * .1, y - fs * .74, fs * .46, fs * .86); }
      g.letterSpacing = '0px';
    }
    g.restore();
    if (!out && t > 3.1) leave(now);
    if (q >= 1) { cv.remove(); return; }
    requestAnimationFrame(draw);
  }
  function leave(now) { if (out) return; out = now || performance.now(); if (!over) { over = true; removeEventListener('keydown', skip); removeEventListener('wheel', skip); window.mitsecIntroEnd(); } }
  const skip = () => leave(performance.now());
  cv.addEventListener('pointerdown', skip); addEventListener('keydown', skip); addEventListener('wheel', skip, { passive: true }); addEventListener('resize', size);
  Promise.race([document.fonts.load('700 40px "Martian Mono"'), new Promise((r) => setTimeout(r, 700))]).then(() => { size(); requestAnimationFrame(draw); });
})();
