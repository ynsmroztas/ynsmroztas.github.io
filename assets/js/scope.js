/* AndroScope page: console tabs and the session planner. */
(function () {
  'use strict';
  const T = (s, ...a) => ((window.mitsecTR || {})[s] || s).replace(/\{(\d)\}/g, (_, i) => a[i]);
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, col = (h) => (window.mitsecColour ? window.mitsecColour(h) : h);
  const press = (list, on) => list.forEach((b) => b.setAttribute('aria-pressed', String(b === on)));

  /* each step looks up its priority and reason from the traits it depends on */
  function planner() {
    const root = $('[data-plan]'); if (!root) return; const d = JSON.parse($('#plan-data').textContent);
    const PRI = ['Critical', 'High', 'Medium', 'Low'].map((x) => T(x)), LIM = 12;
    const list = $('[data-steps]', root), li = {}, by = {}; $$('li', list).forEach((e) => { li[e.dataset.id] = e; }); d.plan.forEach((s) => { by[s.id] = s; });
    const fw = $$('[data-fw]', root), tr = $$('[data-trait]', root), ev = $$('[data-ev]', root), more = $('[data-more]', root), strip = $('[data-strip]', root);
    let all = false, last = {};
    d.plan.forEach(() => strip.append(document.createElement('i')));
    function score() {
      const on = {}; tr.forEach((t) => { on[t.dataset.trait] = +t.checked; }); on.fw = +fw.find((b) => b.getAttribute('aria-pressed') === 'true').dataset.fw;
      const up = {}; ev.forEach((b, i) => { const e = d.events[i], miss = e[4] && !on[e[4]]; b.disabled = !!miss; if (miss) b.setAttribute('aria-pressed', 'false'); else if (b.getAttribute('aria-pressed') === 'true') up[e[0]] = e; });
      return d.plan.map((s) => {
        const e = up[s.id], v = s.v[s.r[s.d.map((k) => on[k]).join('')]];
        return e && e[2] < v[0] ? { id: s.id, k: s.k, p: e[2], why: e[3], up: true } : { id: s.id, k: s.k, p: v[0], why: v[1], up: false };
      }).sort((a, b) => a.p - b.p || a.k - b.k || (a.id < b.id ? -1 : 1));
    }
    function draw(first) {
      const rows = score(), live = rows.filter((r) => r.p < 4), skip = rows.filter((r) => r.p === 4), top = {};
      if (!first && !calm) $$('li:not([hidden])', list).forEach((e) => { top[e.dataset.id] = e.getBoundingClientRect().top; });
      const next = {};
      rows.forEach((r, n) => {
        const e = li[r.id], b = e.firstElementChild; next[r.id] = r.p + r.why;
        e.hidden = r.p === 4 || (!all && n >= LIM); e.dataset.p = r.p; e.classList.toggle('up', r.up);
        b.children[0].textContent = PRI[r.p] || T('Skip'); b.children[3].textContent = (r.up ? T('Raised: ') : '') + r.why; list.append(e);
      });
      const n = [0, 1, 2, 3].map((p) => live.filter((r) => r.p === p).length);
      $('[data-sum]', root).textContent = T('{0} of {1} steps apply: {2}.', live.length, rows.length, n.map((x, i) => x + ' ' + PRI[i].toLowerCase()).join(', '));
      $('[data-live]', root).textContent = $('[data-sum]', root).textContent;
      Array.from(strip.children).forEach((c, i) => { c.dataset.p = rows[i].p; });
      more.textContent = all ? T('Show the first {0}', LIM) : T('Show all {0} steps', live.length);
      $('[data-skip]', root).textContent = skip.length ? T('Dropped for this app: {0}.', skip.map((r) => li[r.id].querySelector('span').textContent.replace(/^(?!React|Lottie|WebView|Custom Tabs|Passkey|Android|PIN|FFmpeg)./, (x) => x.toLocaleLowerCase(document.documentElement.lang))).join(', ')) : T('Nothing is dropped for this app.');
      if (!first && !calm) $$('li:not([hidden])', list).forEach((e) => {
        const id = e.dataset.id, now = e.getBoundingClientRect(); if (now.top > innerHeight + 200 || now.bottom < -200) return;
        const dy = top[id] === undefined ? 0 : top[id] - now.top;
        if (dy) e.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 420, easing: 'steps(14,end)' });
        else if (top[id] === undefined) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'steps(6,end)' });
        if (last[id] !== next[id]) { e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); }
      });
      last = next;
    }
    fw.forEach((b) => b.addEventListener('click', () => { press(fw, b); draw(); }));
    tr.forEach((t) => t.addEventListener('change', () => draw()));
    ev.forEach((b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); draw(); }));
    more.addEventListener('click', () => { all = !all; draw(); if (!all) root.scrollIntoView(); });
    list.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const o = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(o)); b.nextElementSibling.hidden = !o; });
    draw(true); root.classList.add('on');
  }
  planner();

  const con = $('[data-shots]');
  if (con) {
    const tabs = $$('[data-shot]', con), img = $('img', con);
    tabs.forEach((b) => b.addEventListener('click', () => { press(tabs, b); img.src = 'assets/img/console-' + b.dataset.shot + '.webp'; $('[data-cap]', con).textContent = b.dataset.d; }));
  }
})();
