/* Runs in <head>, before the first paint, so a saved theme never flashes. */
(function () {
  'use strict';
  var LIST = ['carbon', 'thermal', 'phosphor'], KEY = 'mitsec-theme', root = document.documentElement, base = 'assets/t/', now = LIST[0], cache = {};
  try { var s = localStorage.getItem(KEY); if (LIST.indexOf(s) > 0) now = s; } catch (e) { /* storage blocked */ }
  root.dataset.theme = now;
  /* motion: the system decides until the visitor does. window.mitsecCalm is true when nothing should move */
  var wish = null, less = matchMedia('(prefers-reduced-motion: reduce)').matches; try { wish = localStorage.getItem('mitsec-motion'); } catch (e) { /* storage blocked */ }
  var calm = window.mitsecCalm = wish === 'on' ? false : wish === 'off' ? true : less;
  if (calm !== less) { var hm = new MutationObserver(function () { var l = document.querySelector('[data-moves]'); if (l) { l.media = calm ? 'not all' : 'all'; hm.disconnect(); } }); hm.observe(root, { childList: true, subtree: true }); }
  window.mitsecMotion = function (on, opening) { try { localStorage.setItem('mitsec-motion', on ? 'on' : 'off'); if (on && opening) sessionStorage.removeItem('intro'); } catch (e) { return; } if (on === calm) { if (on && opening) scrollTo(0, 0); location.reload(); } };
  /* first visit to the home page in this tab: hold the page behind the lion */
  try {
    if (root.dataset.page === 'index' && !location.hash && !sessionStorage.getItem('intro') && !calm) {
      sessionStorage.setItem('intro', '1'); root.classList.add('intro');
      window.mitsecIntro = new Promise(function (ok) { window.mitsecIntroEnd = function () { root.classList.remove('intro'); ok(); }; }); setTimeout(window.mitsecIntroEnd, 6000);
    }
  } catch (e) { /* storage blocked: no intro */ }
  function fix(img) { var u = img.getAttribute('src') || '', m = u.match(/^assets\/t\/([a-z]+)\//); if (m && m[1] !== now) img.setAttribute('src', base + now + u.slice(base.length + m[1].length)); }
  function marks() {
    document.querySelectorAll('[data-theme-set]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.themeSet === now); });
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = colour('#070B2E');
  }
  function colour(h) { return cache[h] || (cache[h] = getComputedStyle(root).getPropertyValue('--x-' + h.slice(1).toUpperCase()).trim() || h); }
  function apply(t) {
    now = t; cache = {}; root.dataset.theme = t; try { localStorage.setItem(KEY, t); } catch (e) { /* storage blocked */ }
    document.querySelectorAll('img').forEach(fix); marks(); dispatchEvent(new Event('themechange'));
  }
  function set(t) {
    if (LIST.indexOf(t) < 0 || t === now) return;
    if (!document.startViewTransition || calm) return apply(t);
    root.classList.add('vt-theme'); var end = function () { root.classList.remove('vt-theme'); };
    document.startViewTransition(function () { apply(t); }).finished.then(end, end);
  }
  if (now !== LIST[0]) {
    var mo = new MutationObserver(function (l) { l.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeName === 'IMG') fix(n); }); }); });
    mo.observe(root, { childList: true, subtree: true }); document.addEventListener('DOMContentLoaded', function () { mo.disconnect(); });
  }
  document.addEventListener('DOMContentLoaded', marks);
  document.addEventListener('DOMContentLoaded', function () { document.querySelectorAll('.mo [data-motion]').forEach(function (b) { b.hidden = (b.dataset.motion === 'on') !== calm; }); var s = document.querySelector('[data-still]'); if (s && less && !wish) s.hidden = false; });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-motion]'); if (!b) return; var s = document.querySelector('[data-still]'); if (s) s.hidden = true; window.mitsecMotion(b.dataset.motion === 'on', true); });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-theme-set]'); if (b) set(b.dataset.themeSet); });
  addEventListener('storage', function (e) { if (e.key === KEY && LIST.indexOf(e.newValue) >= 0 && e.newValue !== now) apply(e.newValue); });
  window.mitsecTheme = { list: LIST, set: set, get: function () { return now; }, fix: fix, next: function () { set(LIST[(LIST.indexOf(now) + 1) % LIST.length]); } };
  window.mitsecColour = colour;
})();
