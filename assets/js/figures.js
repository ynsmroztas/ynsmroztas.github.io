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

  const calm = () => !!window.mitsecCalm, look = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  /* run a step on every frame while the figure can be seen */
  const play = (f, step) => {
    let on = false, id = 0; const go = (t) => { id = 0; if (step(t) !== false && on) id = requestAnimationFrame(go); }, kick = () => { if (!id) id = requestAnimationFrame(go); };
    new IntersectionObserver((e) => { on = e[e.length - 1].isIntersecting; if (on) kick(); }).observe(f); return kick;
  };
  const fit = (c) => { const r = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (c.width !== Math.round(W * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); } const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H); return [g, W, H]; };

  /* a request climbs from app to app until a patched one stops it */
  each('relay', (f) => {
    const J = JSON.parse(f.dataset.j), li = Array.from(f.querySelectorAll('li')), p = $('.fr-p', f), next = $('[data-next]', f), box = f.querySelectorAll('[data-c]'); let k = 0;
    const draw = () => {
      const c = Array.from(box).find((b) => b.checked), end = c ? +c.dataset.c : 4; if (k > end) k = end; const stop = c && k === end;
      li.forEach((e, i) => { e.className = i === k ? (stop ? 'stop' : 'now') : i < k ? 'on' : ''; });
      $('[data-n]', f).textContent = J.of.replace('{0}', k + 1).replace('{1}', 5); $('[data-t]', f).textContent = stop ? J.x[end] : J.s[k]; next.disabled = k >= end; place();
    };
    const place = () => { const e = li[k], wide = li[0].offsetTop !== li[4].offsetTop && li[0].offsetLeft !== li[4].offsetLeft; p.style.transform = wide ? 'translate(' + (e.offsetLeft + e.offsetWidth / 2 - 12) + 'px,' + (e.offsetTop - 30) + 'px)' : 'translate(' + (e.offsetLeft + e.offsetWidth - 36) + 'px,' + (e.offsetTop + e.offsetHeight / 2 - 12) + 'px)'; };
    next.addEventListener('click', () => { k++; draw(); }); $('[data-again]', f).addEventListener('click', () => { k = 0; draw(); });
    box.forEach((b) => b.addEventListener('change', draw)); new ResizeObserver(place).observe(f); draw();
  });

  /* bytes fly through the holes that are open */
  each('walls', (f) => {
    const J = JSON.parse(f.dataset.j), cv = $('canvas', f), m = Array.from(f.querySelectorAll('[data-m]')), li = f.querySelectorAll('.fw-l li'), HEX = '0123456789ABCDEF'; let v = 0;
    const bez = (a, b, t) => a + (b - a) * t;
    const draw = (now) => {
      const [g, W, H] = fit(cv), S = J.v[v].w, small = W < 520, x = [.25, .43, .61, .79].map((q) => q * W), mid = H * .56, top = 46, bot = H - 34, gap = small ? 40 : 52, hot = look('--yellow'), text = look('--text'), dim = look('--mute');
      g.textAlign = 'center'; g.textBaseline = 'middle';
      x.forEach((q, i) => { const open = S[i] === 1; g.fillStyle = open ? dim : text; if (open) { g.fillRect(q - 6, top, 12, mid - gap / 2 - top); g.fillRect(q - 6, mid + gap / 2, 12, bot - mid - gap / 2); } else g.fillRect(q - 6, top, 12, bot - top); g.font = '600 17px ' + look('--mono'); g.fillText(i + 1, q, H - 15); });
      const s = small ? .72 : 1, l = small ? 22 : 38, r = W - (small ? 20 : 40);
      g.strokeStyle = text; g.lineWidth = 3; g.strokeRect(l - 26 * s, mid - 24 * s, 52 * s, 48 * s); g.beginPath(); g.moveTo(l - 26 * s, mid - 10 * s); g.lineTo(l + 26 * s, mid - 10 * s); g.stroke();
      const win = S[3] === 1; g.strokeStyle = win ? hot : text; g.lineWidth = 5 * s; g.beginPath(); g.arc(r - 14 * s, mid, 11 * s, 0, 7); g.moveTo(r - 3 * s, mid); g.lineTo(r + 25 * s, mid); g.moveTo(r + 14 * s, mid); g.lineTo(r + 14 * s, mid + 10 * s); g.moveTo(r + 23 * s, mid); g.lineTo(r + 23 * s, mid + 10 * s); g.stroke();
      const from = l + 32 * s, end = v ? x[1] - 8 : r - 30 * s, a = (x[1] + x[2]) / 2, b = (x[2] + x[3]) / 2, last = win ? r - 30 * s : x[3] - 8;
      const way = (t) => { if (t < .3) return [a, bez(bot, top - 24, t / .3)]; if (t < .5) return [bez(a, b, (t - .3) / .2), top - 24]; if (t < .72) return [b, bez(top - 24, mid, (t - .5) / .22)]; return [bez(b, last, (t - .72) / .28), mid]; };
      if (v) { g.strokeStyle = dim; g.lineWidth = 2; g.setLineDash([4, 6]); g.beginPath(); for (let t = 0; t <= 1.001; t += .02) { const [px, py] = way(t); t ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); g.setLineDash([]); }
      g.font = '600 ' + (small ? 13 : 15) + 'px ' + look('--mono');
      const cw = g.measureText('7B').width, stream = (n, side) => {
        for (let k = 0; k < n; k++) {
          const t = (k / n + (calm() ? 0 : now / 5200)) % 1, lane = k % 3 / 2 - .5; let px, py, al = 1;
          if (side) { [px, py] = way(t); if (t > .72) py += lane * (gap - 20) * Math.min(1, (t - .72) * 8); if (!win && t > .94) al = (1 - t) / .06; }
          else { px = bez(from, end, t); py = mid + lane * (gap - 20) * Math.min(1, t * 5); if (v && t > .9) { al = (1 - t) / .1; py += (t - .9) * 260; } }
          g.globalAlpha = Math.min(al, t * 12); g.fillStyle = (side ? win : !v) ? hot : text; g.fillText(HEX[k * 7 % 16] + HEX[k * 11 % 16], px, py);
        }
      };
      stream(3 * Math.max(1, Math.floor((end - from) / cw / 1.7)), false); if (v) stream(small ? 11 : 17, true);
      g.globalAlpha = 1; return !calm();
    };
    const kick = play(f, draw), set = () => { const o = J.v[v]; m.forEach((b, i) => b.setAttribute('aria-pressed', String(i === v))); li.forEach((e, i) => { e.className = o.w[i] === 1 ? 'on' : ''; $('[data-w]', e).textContent = J.s[o.w[i]]; }); $('[data-r]', f).textContent = o.r; $('[data-t]', f).textContent = o.t; kick(); };
    m.forEach((b, i) => b.addEventListener('click', () => { v = i; set(); })); addEventListener('themechange', kick); new ResizeObserver(kick).observe(cv); set();
  });

  /* the message is decoded on arrival */
  each('wave', (f) => {
    const b = f.querySelectorAll('.fv-b i'), o = $('[data-o]', f); let t0 = 0;
    const kick = play(f, (now) => { if (!t0) t0 = now; const p = calm() ? 1 : Math.min(1, (now - t0) / 3600); b.forEach((e, i) => e.toggleAttribute('data-on', i < p * b.length)); const n = Math.round(p * 100), s = tr ? '%' + n : n + '%'; if (o.textContent !== s) o.textContent = s; return p < 1; });
    $('[data-again]', f).addEventListener('click', () => { t0 = 0; kick(); });
  });

  /* a window onto memory, as large as the caller says */
  each('map', (f) => {
    const J = JSON.parse(f.dataset.j), cv = $('canvas', f), i = $('input', f), m = Array.from(f.querySelectorAll('[data-m]')), REG = .035, K0 = .56, K1 = .78; let safe = 0, cur = 0;
    const want = () => { const s = REG + (1 - REG) * i.value / 100; return safe && s > REG + .001 ? 0 : s; };
    const draw = () => {
      const [g, W, H] = fit(cv), d = 18, C = Math.floor(W / d), R = Math.floor(H / d), n = C * R, e = want(); cur = calm() || Math.abs(e - cur) < .002 ? e : cur + (e - cur) * .16;
      const base = look('--raise2'), text = look('--text'), cyan = look('--cyan'), hot = look('--yellow'), c = (W - C * d) / 2;
      for (let k = 0; k < n; k++) {
        const q = (k + .5) / n, x = c + k % C * d, y = (k / C | 0) * d, inside = q < cur, w = d - 2;
        g.globalAlpha = 1; g.fillStyle = base; g.fillRect(x, y, w, w); if (inside) { g.globalAlpha = .55; g.fillStyle = cyan; g.fillRect(x, y, w, w); g.globalAlpha = 1; }
        if (q < REG) { g.strokeStyle = text; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, w - 3, w - 3); }
        else if (q > K0 && q < K1) { if (inside) { g.fillStyle = hot; g.fillRect(x, y, w, w); } else { g.strokeStyle = hot; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 2, y + w - 2); g.lineTo(x + w - 2, y + 2); g.moveTo(x + 1, y + w / 2); g.lineTo(x + w / 2, y + 1); g.moveTo(x + w / 2, y + w - 1); g.lineTo(x + w - 1, y + w / 2); g.stroke(); } }
      }
      return cur !== e;
    };
    const kick = play(f, draw), set = () => {
      const s = want(), k = s > K0, z = +i.value; $('output', f).textContent = z ? (tr ? 'yazmaçların ' + num(1 + Math.round(z * .28)) + ' katı' : num(1 + Math.round(z * .28)) + ' times the registers') : (tr ? 'yazmaçlar kadar' : 'the registers');
      $('[data-a]', f).textContent = !s ? J.x : k ? J.a[2] : z ? J.a[1] : J.a[0]; const b = $('[data-b]', f); b.textContent = J.b[+k]; b.classList.toggle('bad', k); m.forEach((e, j) => e.setAttribute('aria-pressed', String(j === safe))); i.setAttribute('aria-valuetext', $('output', f).textContent); kick();
    };
    i.addEventListener('input', set); m.forEach((b, j) => b.addEventListener('click', () => { safe = j; set(); })); addEventListener('themechange', kick); new ResizeObserver(kick).observe(cv); set();
  });

  /* what the malware does, stage by stage, with and without the patch */
  each('ghost', (f) => {
    const J = JSON.parse(f.dataset.j), p = $('.gh-p', f), next = $('[data-next]', f), m = Array.from(f.querySelectorAll('[data-m]')); let k = 0, v = 0;
    const draw = () => {
      const bad = !v, root = bad && k > 0 && k < 4; p.className = 'gh-p' + (root ? ' root' : '') + (bad && k > 1 ? ' sws' : '') + (bad && k === 3 ? ' hand' : '') + (k === 4 ? ' off' : '');
      $('[data-chip]', f).textContent = J.chip[+root]; $('[data-n]', f).textContent = J.of.replace('{0}', k + 1).replace('{1}', 5).replace('{2}', J.n[k]); $('[data-t]', f).textContent = J.s[k][v]; next.disabled = k === 4; m.forEach((b, i) => b.setAttribute('aria-pressed', String(i === v)));
    };
    next.addEventListener('click', () => { if (k < 4) { k++; draw(); } }); $('[data-again]', f).addEventListener('click', () => { k = 0; draw(); }); m.forEach((b, i) => b.addEventListener('click', () => { v = i; draw(); })); draw();
  });
})();
