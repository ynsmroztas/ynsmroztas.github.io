/* Motion. Everything here answers a load, a scroll into view or a pointer, and
   nothing runs when the visitor asks for reduced motion. Content never depends on it. */
(function () {
  'use strict';
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('fx');

  /* text resolves from its own hex codes; the face is monospaced so nothing reflows */
  const HEX = '0123456789ABCDEF';
  const runs = new WeakMap();
  function decode(e, dur, force) {
    if ((e.dataset.busy && !force) || e.childElementCount) return;
    const run = {}; runs.set(e, run);
    const text = e.textContent, n = text.length, t0 = performance.now(); dur = dur || 380 + Math.min(n * 9, 420);
    e.dataset.busy = 1; const own = force ? null : e.getAttribute('aria-label'); e.setAttribute('aria-label', text);
    (function step(now) {
      if (runs.get(e) !== run) return;
      const p = Math.min((now - t0) / dur, 1), edge = p * (n + 6); let s = '';
      for (let i = 0; i < n; i++) {
        const c = text[i];
        s += i < edge - 6 || !/[\p{L}\p{N}]/u.test(c) ? c : HEX[(c.charCodeAt(0) + Math.floor(now / 45) * 7 + i * 3) % 16];
      }
      e.textContent = s;
      if (p < 1) requestAnimationFrame(step);
      else { e.textContent = text; delete e.dataset.busy; if (own === null) e.removeAttribute('aria-label'); else e.setAttribute('aria-label', own); }
    })(t0);
  }
  window.mitsecDecode = decode;

  /* byte maps are traced along the same Hilbert curve that built them */
  function hilbert(d, N) {
    let x = 0, y = 0, t = d;
    for (let s = 1; s < N; s *= 2) {
      const rx = 1 & (t / 2), ry = 1 & (t ^ rx);
      if (ry === 0) { if (rx === 1) { x = s - 1 - x; y = s - 1 - y; } const q = x; x = y; y = q; }
      x += s * rx; y += s * ry; t = Math.floor(t / 4);
    }
    return [x, y];
  }
  const curves = {};
  const curve = (N) => curves[N] || (curves[N] = Array.from({ length: N * N }, (_, i) => hilbert(i, N)));
  async function trace(img, dur) {
    if (img.dataset.busy) return; img.dataset.busy = 1;
    try { await img.decode(); } catch (e) { delete img.dataset.busy; return; }
    const N = img.naturalWidth, src = document.createElement('canvas'), cv = document.createElement('canvas');
    src.width = src.height = cv.width = cv.height = N;
    const a = src.getContext('2d', { willReadFrequently: true }), b = cv.getContext('2d'); a.drawImage(img, 0, 0);
    const px = a.getImageData(0, 0, N, N), out = b.createImageData(N, N), path = curve(N), total = N * N; let done = 0; const t0 = performance.now();
    cv.className = img.className; cv.setAttribute('aria-hidden', 'true'); cv.style.viewTransitionName = img.style.viewTransitionName;
    img.replaceWith(cv);
    (function step(now) {
      const p = Math.min((now - t0) / dur, 1), to = Math.floor(total * (1 - Math.pow(1 - p, 2)));
      for (; done < to; done++) { const k = (path[done][1] * N + path[done][0]) * 4; out.data[k] = px.data[k]; out.data[k + 1] = px.data[k + 1]; out.data[k + 2] = px.data[k + 2]; out.data[k + 3] = 255; }
      b.putImageData(out, 0, 0);
      if (p < 1) { b.fillStyle = window.mitsecColour('#FFE45C'); for (let i = 0; i < 5 && done + i < total; i++) b.fillRect(path[done + i][0], path[done + i][1], 1, 1); requestAnimationFrame(step); }
      else { window.mitsecTheme.fix(img); cv.replaceWith(img); delete img.dataset.busy; }
    })(t0);
  }

  const once = (els, fn, margin) => {
    if (!els.length) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), { rootMargin: margin || '0px 0px -12% 0px' });
    els.forEach((e) => io.observe(e));
  };
  /* arrived by clicking a byte map: it is already morphing into place, so leave it whole */
  let carried = false; try { carried = sessionStorage.getItem('map') === '1'; sessionStorage.removeItem('map'); } catch (e) { /* storage blocked */ }
  Promise.all([document.fonts.ready, window.mitsecIntro]).then(() => {
    once($$('main h1, .sec-h h2, .scope h2, .core h2, .xf h2 a, .steps4 h2, .phases h3, .record b, .lead-t'), (e) => decode(e));
    once($$('.map').filter((m) => !m.closest('.core') && !(carried && 'onpagereveal' in window && m.closest('.note-h'))), (m) => trace(m, m.classList.contains('big') ? 1500 : 800));
    once($$('.hof li'), (li) => li.classList.add('grow'));
    once($$('.scope figure'), (f) => f.classList.add('scan'));
  });
  $$('.row, .lead').forEach((r) => r.addEventListener('pointerenter', (e) => { const m = r.querySelector('img.map'); if (m && e.pointerType === 'mouse') trace(m, r.classList.contains('lead') ? 1100 : 480); }));
  $$('.mail a').forEach((a) => a.addEventListener('pointerenter', () => decode(a, 420)));

  /* the device photo leans toward the pointer */
  $$('.scope figure').forEach((f) => {
    f.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const b = f.getBoundingClientRect(); f.style.transform = `perspective(1100px) rotateY(${((e.clientX - b.left) / b.width - .5) * 9}deg) rotateX(${(.5 - (e.clientY - b.top) / b.height) * 7}deg)`; });
    f.addEventListener('pointerleave', () => { f.style.transform = ''; });
  });

  /* page to page: the byte map you clicked becomes the one in the article header */
  const clear = () => $$('.map').forEach((m) => { m.style.viewTransitionName = ''; });
  $$('.row, .lead').forEach((r) => r.addEventListener('click', () => { clear(); const m = r.querySelector('.map'); if (m) m.style.viewTransitionName = 'map'; try { sessionStorage.setItem('map', '1'); } catch (e) { /* storage blocked */ } }));
  addEventListener('pagereveal', (e) => { if (e.viewTransition) e.viewTransition.finished.then(clear, clear); else clear(); });
})();
