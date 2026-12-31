(function () {
  'use strict';
  const T = (s, ...a) => ((window.mitsecTR || {})[s] || s).replace(/\{(\d)\}/g, (_, i) => a[i]);
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

  /* menu */
  const burger = $('[data-burger]'), nav = $('#nav');
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', open); burger.textContent = T(open ? 'Close' : 'Menu');
  });

  /* search */
  const pal = $('#pal'), input = $('input', pal), out = $('ul', pal);
  let index = null, sel = 0;
  function render() {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = index.map((i) => {
      const t = i.t.toLowerCase(), all = (t + ' ' + i.d + ' ' + (i.k || '')).toLowerCase();
      if (!words.every((w) => all.includes(w))) return null;
      return { i, s: words.reduce((n, w) => n + (t.startsWith(w) ? 3 : t.includes(w) ? 2 : 0), 0) };
    }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 40);
    sel = 0; out.textContent = '';
    if (!hits.length) out.append(el('li', 'nil', T('No match. Try a CVE number, a product or a bug class.')));
    hits.forEach(({ i }, n) => {
      const li = el('li'), a = el('a'); if (i.th) { a.href = '#'; a.addEventListener('click', (e) => { e.preventDefault(); window.mitsecTheme.set(i.th); }); } else a.href = i.u; a.append(el('b', '', i.t), el('span', '', i.d));
      if (/^https/.test(i.u)) { a.target = '_blank'; a.rel = 'noopener'; }
      a.setAttribute('aria-selected', n === 0); a.tabIndex = -1; li.append(a); out.append(li);
    });
  }
  async function find() {
    if (pal.open) return;
    pal.showModal(); input.value = ''; input.focus();
    if (!index) { try { index = await (await fetch(T('assets/data/search.json'))).json(); } catch (e) { index = []; } }
    render();
  }
  $('[data-find]').addEventListener('click', find);
  input.addEventListener('input', () => index && render());
  input.addEventListener('keydown', (e) => {
    const as = $$('a', out); if (!as.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); as[sel].setAttribute('aria-selected', false);
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + as.length) % as.length;
      as[sel].setAttribute('aria-selected', true); as[sel].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') { e.preventDefault(); as[sel].click(); pal.close(); }
  });
  pal.addEventListener('click', (e) => { if (e.target === pal || e.target.closest('a')) pal.close(); });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); find(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === '/') { e.preventDefault(); find(); }
    if (e.key.toLowerCase() === 't') window.mitsecTheme.next();
    const a = $$('a', nav)[+e.key - 1];
    if (/^[1-5]$/.test(e.key) && a) a.click();
  });

  /* copy address */
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const was = b.textContent;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = T('Address copied'); } catch (e) { b.textContent = T('Copy blocked by the browser'); }
    setTimeout(() => { b.textContent = was; }, 2000);
  }));

  /* writeup filter */
  const list = $('[data-list]');
  if (list) {
    const q = $('[data-q]', list), rows = $$('.row', list), chips = $$('[data-f]', list), none = $('[data-none]', list);
    let f = '';
    const run = () => {
      const w = q.value.toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
      rows.forEach((r) => { const ok = (!f || r.dataset.surface === f) && w.every((x) => r.dataset.text.includes(x)); r.hidden = !ok; n += ok; });
      none.hidden = n > 0;
    };
    const pick = (v) => { f = v; chips.forEach((c) => c.setAttribute('aria-pressed', c.dataset.f === v)); run(); };
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
    chips.forEach((c) => c.addEventListener('click', () => {
      if (calm || !document.startViewTransition) return pick(c.dataset.f);
      rows.forEach((r) => { r.style.viewTransitionName = 'w-' + r.getAttribute('href').replace(/^tr\/|\.html$/g, ''); }); root.classList.add('vt-local');
      const t = document.startViewTransition(() => pick(c.dataset.f)), end = () => { rows.forEach((r) => { r.style.viewTransitionName = ''; }); root.classList.remove('vt-local'); };
      t.finished.then(end, end);
    }));
    q.addEventListener('input', run);
    $('[data-clear]', list).addEventListener('click', () => { q.value = ''; pick(''); q.focus(); });
    const h = location.hash.slice(1); if (chips.some((c) => c.dataset.f === h)) pick(h);
  }

  /* article: contents marker and image zoom */
  const links = $$('.toc a');
  if (links.length) {
    const heads = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
    const mark = () => {
      let k = 0; heads.forEach((h, i) => { if (h && h.getBoundingClientRect().top < 140) k = i; });
      links.forEach((a, i) => a.classList.toggle('on', i === k));
    };
    let q = false; addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; mark(); }); } }, { passive: true });
    mark();
  }
  const imgs = $$('.prose figure img');
  if (imgs.length) {
    const z = el('dialog', 'zoom'), big = el('img'); z.append(big); document.body.append(z);
    z.setAttribute('aria-label', 'Enlarged image'); z.addEventListener('click', () => z.close());
    imgs.forEach((i) => {
      i.tabIndex = 0; i.setAttribute('role', 'button'); i.setAttribute('aria-label', 'Enlarge: ' + i.alt);
      const go = () => { big.src = i.src; big.alt = i.alt; z.showModal(); };
      i.addEventListener('click', go);
      i.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }

  /* repositories, live from GitHub with the built-in list as fallback */
  const box = $('[data-repos]');
  if (box) (async () => {
    const KEY = 'mitsec-repos', cap = +box.dataset.repos || 100, notes = JSON.parse(box.dataset.notes);
    let data = null;
    try { const c = JSON.parse(localStorage.getItem(KEY)); if (c && Date.now() - c.t < 36e5) data = c.d; } catch (e) { /* no cache */ }
    if (!data) {
      try {
        const r = await fetch('https://api.github.com/users/ynsmroztas/repos?per_page=100&sort=pushed&type=owner');
        if (!r.ok) return;
        data = (await r.json()).filter((x) => !x.fork && !x.archived && x.description && !/^ynsmroztas(\.github\.io)?$/.test(x.name))
          .map((x) => ({ n: x.name, u: x.html_url, d: x.description, l: x.language || '', s: x.stargazers_count, p: x.pushed_at }));
        try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d: data })); } catch (e) { /* private mode */ }
      } catch (e) { return; }
    }
    if (!data.length) return;
    const items = data.sort((a, b) => b.p.localeCompare(a.p)).slice(0, cap).map((x) => {
      const li = el('li'), a = el('a', 'repo-n', x.n), d = el('span', 'repo-d', x.d), m = el('span', 'repo-m'), t = el('time', '', new Date(x.p).toLocaleDateString(T('en-GB'), { day: 'numeric', month: 'short', year: 'numeric' }));
      a.href = x.u; a.target = '_blank'; a.rel = 'noopener';
      if (notes[x.n]) { const w = el('a', '', T('Read the writeup')); w.href = (window.mitsecTR ? 'tr/' : '') + notes[x.n] + '.html'; d.append(' ', w); }
      m.append(el('span', '', [x.l, x.s ? '★ ' + x.s : ''].filter(Boolean).join('  ')), t); li.append(a, d, m); return li;
    });
    box.replaceChildren(...items);
  })();
})();
