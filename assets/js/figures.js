/* Moving figures in the writeups. Everything is computed here with invented values. */
(function () {
  'use strict';
  const $ = (s, r) => r.querySelector(s), tr = document.documentElement.lang === 'tr', num = (n) => n.toLocaleString(tr ? 'tr-TR' : 'en-GB');
  const each = (k, f) => document.querySelectorAll('[data-fig=' + k + ']').forEach(f);

  /* a length, its 32 lower bits, and what the cast makes of it */
  each('bits', (f) => {
    const i = $('input', f), V = i.dataset.v.split(',').map(Number), b = f.querySelectorAll('.fg-b i'), r = $('[data-r]', f);
    const draw = () => {
      const n = V[+i.value], c = n | 0; b.forEach((e, k) => e.toggleAttribute('data-on', !!((n >>> (31 - k)) & 1)));
      $('[data-l]', f).textContent = num(n); $('[data-i]', f).textContent = num(c); $('[data-i]', f).classList.toggle('bad', c < 0);
      r.textContent = c < 0 ? r.dataset.bad : c > 1e8 ? r.dataset.big : r.dataset.ok.replace('{0}', num(c)); r.classList.toggle('bad', c < 0); i.setAttribute('aria-valuetext', num(n));
    };
    i.addEventListener('input', draw); draw();
  });

  /* times on the left, the picture they give on the right */
  each('pixels', (f) => {
    const G = { 0: '01110100011000110001100011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111', 4: '00010001100101010010111110001000010', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110' }, W = 39, H = 13, S = 10;
    const on = new Uint8Array(W * H); '402817'.split('').forEach((d, k) => { const x = 1 + k * 6 + (k > 2 ? 2 : 0); for (let p = 0; p < 35; p++) if (G[d][p] === '1') on[(3 + (p / 5 | 0)) * W + x + p % 5] = 1; });
    let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, t = Array.from(on, (v) => Math.max(0, Math.min(1, (v ? .76 : .28) + (rnd() + rnd() - 1) * .3)));
    const order = Array.from(t, (_, k) => k); for (let k = order.length - 1; k; k--) { const j = Math.floor(rnd() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
    const A = $('[data-a]', f).getContext('2d'), B = $('[data-b]', f).getContext('2d'), i = $('input', f), o = $('output', f);
    const draw = () => {
      const css = getComputedStyle(document.documentElement), c = (n) => css.getPropertyValue(n).trim(), n = Math.round(order.length * i.value / 100); o.textContent = tr ? '%' + i.value : i.value + '%';
      [A, B].forEach((g) => { g.clearRect(0, 0, W * S, H * S); });
      for (let k = 0; k < n; k++) { const p = order[k], x = p % W * S, y = (p / W | 0) * S; A.globalAlpha = .1 + t[p] * .8; A.fillStyle = c('--text'); A.fillRect(x, y, S - 1, S - 1); B.fillStyle = t[p] > .52 ? c('--yellow') : c('--raise2'); B.fillRect(x, y, S - 1, S - 1); }
      A.globalAlpha = 1;
    };
    i.addEventListener('input', draw); addEventListener('themechange', draw); draw();
  });

  /* the opacity changes what is seen, never what is tapped */
  each('tap', (f) => {
    const i = $('input', f), s = $('[data-see]', f);
    const draw = () => { const v = +i.value; $('.fg-t', f).style.setProperty('--o', v / 100); $('output', f).textContent = tr ? '%' + v : v + '%'; const x = v < 12 ? s.dataset.a : v < 75 ? s.dataset.b : s.dataset.c; if (s.textContent !== x) s.textContent = x; };
    i.addEventListener('input', draw); draw();
  });

  /* the stack of security screens, before and after the fix */
  each('race', (f) => {
    const J = JSON.parse(f.dataset.j), box = $('[data-stack]', f), m = Array.from(f.querySelectorAll('[data-m]')), next = $('[data-next]', f); let k = 0, v = 0;
    const draw = () => {
      const st = [[1, 0, 2], [0, 2], [0, 2], v ? [0, 2] : [2]][k];
      box.replaceChildren(...st.map((x, i) => { const e = document.createElement('li'); e.textContent = J.n[x]; e.className = (i ? '' : 'top') + (x === 2 ? ' home' : ''); return e; }));
      $('[data-n]', f).textContent = J.of.replace('{0}', k + 1).replace('{1}', 4); $('[data-t]', f).textContent = J.s[k][v]; next.disabled = k === 3; m.forEach((b, i) => b.setAttribute('aria-pressed', String(i === v)));
    };
    next.addEventListener('click', () => { if (k < 3) { k++; draw(); } }); $('[data-again]', f).addEventListener('click', () => { k = 0; draw(); }); m.forEach((b, i) => b.addEventListener('click', () => { v = i; draw(); })); draw();
  });
})();
