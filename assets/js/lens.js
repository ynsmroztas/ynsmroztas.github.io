/* The lens over the phone, and the live session built on it. */
(function () {
  'use strict';
  const T = (s, ...a) => ((window.mitsecTR || {})[s] || s).replace(/\{(\d)\}/g, (_, i) => a[i]);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = matchMedia('(max-width:700px)');
  function Lens(svg) {
    const ring = svg.querySelector('[data-ring]'), clip = svg.querySelector('[data-clip]');
    let x = +clip.getAttribute('cx'), y = +clip.getAttribute('cy'), tx = x, ty = y, run = 0, was = 0, vx = x, vy = y;
    const lim = (v, a, b) => Math.max(a, Math.min(b, v));
    function put() {
      clip.setAttribute('cx', x.toFixed(1)); clip.setAttribute('cy', y.toFixed(1)); ring.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
      if (small.matches) { const h = +(svg.dataset.vh || 420); svg.setAttribute('viewBox', lim(vx - 200, 0, 400).toFixed(1) + ' ' + lim(vy - h / 2, 0, 800 - h).toFixed(1) + ' 400 ' + h); } else svg.setAttribute('viewBox', '0 0 800 800');
    }
    function tick(t) {
      const k = 1 - Math.pow(.0022, Math.min(50, t - (was || t - 16)) / 1000 * 1.25); was = t; x += (tx - x) * k; y += (ty - y) * k; vx += (cam.x - vx) * k; vy += (cam.y - vy) * k; put();
      if (Math.hypot(tx - x, ty - y) + Math.hypot(cam.x - vx, cam.y - vy) > .4) run = requestAnimationFrame(tick); else { x = tx; y = ty; vx = cam.x; vy = cam.y; put(); run = 0; was = 0; }
    }
    const cam = { x: x, y: y };
    function go(a, b, hold) {
      tx = lim(a, 60, 740); ty = lim(b, 60, 740); if (!hold) { cam.x = tx; cam.y = ty; }
      if (calm) { x = tx; y = ty; vx = cam.x; vy = cam.y; put(); } else if (!run) { was = 0; run = requestAnimationFrame(tick); }
    }
    const at = (e) => { const m = svg.getScreenCTM().inverse(), q = svg.createSVGPoint(); q.x = e.clientX; q.y = e.clientY; return q.matrixTransform(m); };
    small.addEventListener('change', put); put();
    return { go: go, at: at, show: (k) => svg.querySelectorAll('[data-s]').forEach((g) => { g.style.display = g.dataset.s === k ? '' : 'none'; }) };
  }

  /* AndroScope page: six things on one screen */
  const top = document.querySelector('[data-top]');
  if (top) {
    const svg = top.querySelector('svg'), L = Lens(svg), b = Array.from(top.querySelectorAll('[data-x]')), h = top.querySelector('[data-pt]'), d = top.querySelector('[data-pd]');
    let own = false, timer = 0, i = 0;
    const mark = (n) => { if (n === i) return; i = n; b.forEach((q, k) => q.setAttribute('aria-pressed', String(k === n))); h.textContent = b[n].textContent; d.textContent = b[n].dataset.d; if (window.mitsecDecode) window.mitsecDecode(h, 280, true); };
    const stop = () => { own = true; clearTimeout(timer); };
    b.forEach((q, n) => q.addEventListener('click', () => { stop(); mark(n); L.go(+q.dataset.x, +q.dataset.y); }));
    const near = (q) => { let m = 0, o = 1e9; b.forEach((e, n) => { const s = Math.hypot(q.x - e.dataset.x, q.y - e.dataset.y); if (s < o) { o = s; m = n; } }); if (o < 120) mark(m); };
    const follow = (e) => { if (e.pointerType === 'touch' && e.type === 'pointermove') return; stop(); const q = L.at(e); L.go(q.x, q.y, e.type === 'pointermove'); near(q); };
    svg.addEventListener('pointermove', follow); svg.addEventListener('pointerdown', follow);
    if (!calm) new IntersectionObserver((en, ob) => { if (!en[0].isIntersecting) return; ob.disconnect(); let n = 0; const next = () => { if (own) return; n++; const q = b[n % b.length]; mark(n % b.length); L.go(+q.dataset.x, +q.dataset.y); if (n < b.length) timer = setTimeout(next, 3400); }; timer = setTimeout(next, 2600); }, { threshold: .4 }).observe(svg);
  }

  /* home band: one slow pass, pointer takes over */
  document.querySelectorAll('[data-idle]').forEach((box) => {
    const svg = box.querySelector('svg'), L = Lens(svg), P = JSON.parse(box.dataset.idle); let own = false;
    svg.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; own = true; const q = L.at(e); L.go(q.x, q.y, true); });
    if (!calm) new IntersectionObserver((en, ob) => { if (!en[0].isIntersecting) return; ob.disconnect(); let n = 0; (function next() { if (own || n > P.length) return; const q = P[n++ % P.length]; L.go(q[0], q[1]); setTimeout(next, 3000); })(); }, { threshold: .3 }).observe(svg);
  });

  /* live session */
  const live = document.querySelector('[data-live-session]'); if (!live) return;
  const $ = (s) => live.querySelector(s), S = JSON.parse(document.getElementById('session').textContent), L = Lens($('svg')), feed = $('[data-feed]'), play = $('[data-play]'), segs = Array.from(live.querySelectorAll('[data-seg]'));
  let st = 0, ev = -1, on = false, timer = 0;
  const wait = (n) => (n < 0 ? 1500 : 1500 + S[st][3][n][1].length * 34);
  function row(q, fresh) {
    const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = q[0]; s.textContent = q[1]; if (q[5]) { const c = document.createElement('code'); c.textContent = q[5]; s.append(c); } li.append(b, s); if (q[4]) li.className = 'up'; if (fresh) li.classList.add('new'); feed.append(li);
  }
  function step(n, upto) {
    st = n; ev = upto === undefined ? -1 : upto; const q = S[n]; L.show(q[2]); $('[data-n]').textContent = T('{0} of {1}', n + 1, S.length);
    const h = $('[data-h]'); h.textContent = q[0]; if (window.mitsecDecode) window.mitsecDecode(h, 320, true); $('[data-p]').textContent = q[1];
    feed.replaceChildren(); for (let i = 0; i <= ev; i++) row(q[3][i]); L.go(q[3][Math.max(0, ev)][2], q[3][Math.max(0, ev)][3]);
    segs.forEach((b, i) => { b.toggleAttribute('data-done', i < n); if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); bar();
  }
  function bar() { segs[st].style.setProperty('--v', ((ev + 1) / S[st][3].length * 100) + '%'); }
  function fwd() {
    if (ev < S[st][3].length - 1) { ev++; const q = S[st][3][ev]; row(q, true); L.go(q[2], q[3]); bar(); feed.scrollTop = feed.scrollHeight; }
    else if (st < S.length - 1) step(st + 1); else { set(false); return false; }
    return true;
  }
  function loop() { clearTimeout(timer); if (!on) return; timer = setTimeout(() => { if (fwd()) loop(); }, wait(ev)); }
  function set(v) { on = v; play.textContent = T(v ? 'Pause' : st === S.length - 1 && ev === S[st][3].length - 1 ? 'Play again' : 'Play'); clearTimeout(timer); if (v) loop(); }
  const jump = (n) => { if (n < 0 || n >= S.length) return; step(n, on ? undefined : S[n][3].length - 1); set(on); };
  play.addEventListener('click', () => { if (!on && st === S.length - 1 && ev === S[st][3].length - 1) step(0); set(!on); });
  $('[data-prev]').addEventListener('click', () => jump(st - 1)); $('[data-next]').addEventListener('click', () => jump(st + 1)); segs.forEach((b, i) => b.addEventListener('click', () => jump(i)));
  $('svg').addEventListener('pointermove', (e) => { if (on || e.pointerType === 'touch') return; const q = L.at(e); L.go(q.x, q.y, true); });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') jump(st + 1); else if (e.key === 'ArrowLeft') jump(st - 1); else if (e.key === ' ' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') { e.preventDefault(); play.click(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else if (on) loop(); });
  step(0, calm ? S[0][3].length - 1 : -1); set(!calm);
})();
