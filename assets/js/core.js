/* The writeups as a stack of layers. The open layer raises its bytes as columns. */
(function () {
  'use strict';
  const TRP = window.mitsecTR ? 'tr/' : '';
  const T = (s, ...a) => ((window.mitsecTR || {})[s] || s).replace(/\{(\d)\}/g, (_, i) => a[i]);
  const root = document.querySelector('[data-core]'); if (!root) return;
  const view = root.querySelector('[data-core-view]'), panel = root.querySelector('[data-core-panel]'), ctl = root.querySelector('[data-core-controls]'), pos = root.querySelector('[data-pos]'), play = root.querySelector('[data-play]');
  const data = JSON.parse(root.querySelector('[data-core-data]').textContent), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const boot = new IntersectionObserver((e) => {
    if (!e[0].isIntersecting) return; boot.disconnect();
    const s = document.createElement('script'); s.src = 'assets/js/vendor/three.r128.min.js'; s.onload = () => { try { start(); } catch (err) { root.classList.remove('on'); ctl.hidden = true; } }; document.head.append(s);
  }, { rootMargin: '700px' });
  boot.observe(root);

  function start() {
    const T3 = window.THREE, css = getComputedStyle(document.documentElement), col = (n) => new T3.Color(css.getPropertyValue(n).trim());
    const N = 64, LION = JSON.parse(root.querySelector('[data-core-lion]').textContent), S = 10, GAP = .7, OPEN = 5.4, n = data.length;
    const ren = new T3.WebGLRenderer({ antialias: true }); ren.setClearColor(col('--ground')); ren.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); view.append(ren.domElement);
    ren.domElement.setAttribute('aria-hidden', 'true');
    const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(26, 1, 1, 200), stack = new T3.Group(); scene.fog = new T3.Fog(col('--ground'), 33, 56); scene.add(stack);
    scene.add(new T3.AmbientLight(0xffffff, .72)); const sun = new T3.DirectionalLight(0xffffff, .62); sun.position.set(6, 12, 9); scene.add(sun);
    const geo = new T3.BoxGeometry(S, .3, S), edge = new T3.EdgesGeometry(geo), side = new T3.MeshLambertMaterial({ color: col('--raise2') }), loader = new T3.TextureLoader();
    const lineOff = new T3.LineBasicMaterial({ color: col('--line') }), lineOn = new T3.LineBasicMaterial({ color: col('--yellow') }), lineHot = new T3.LineBasicMaterial({ color: col('--cyan') });
    const url = (slug) => 'assets/t/' + window.mitsecTheme.get() + '/maps/' + slug + '.png';
    const slabs = data.map(([slug], i) => {
      const tex = loader.load(url(slug), () => { if (i === active) raise(); wake(); }); tex.magFilter = tex.minFilter = T3.NearestFilter; tex.generateMipmaps = false;
      const m = new T3.Mesh(geo, [side, side, new T3.MeshBasicMaterial({ map: tex }), side, side, side]), l = new T3.LineSegments(edge, lineOff); m.add(l); m.userData = { i, l, tex }; stack.add(m); return m;
    });
    const cell = S / N, bars = new T3.InstancedMesh(new T3.BoxGeometry(cell * .9, 1, cell * .9).translate(0, .5, 0), new T3.MeshLambertMaterial({ color: 0xffffff }), N * N); bars.frustumCulled = false;
    const h = new Float32Array(N * N), mat = new T3.Matrix4(), rare = [];
    const scratch = document.createElement('canvas'); scratch.width = scratch.height = N; const sx = scratch.getContext('2d', { willReadFrequently: true });
    let active = 0, hot = -1, shift = 0, target = 0, born = 0, spin = -.72, vel = 0, drag = null, moved = 0, visible = false, raf = 0, last = 0, playing = !calm, hold = 0, raised = false;

    /* the lion is raised, and rarer kinds of byte stand a little taller */
    function raise() {
      const img = slabs[active].userData.tex.image; if (!img || !img.width) return;
      sx.clearRect(0, 0, N, N); sx.drawImage(img, 0, 0); const d = sx.getImageData(0, 0, N, N).data, count = {}, c = new T3.Color();
      for (let i = 0; i < N * N; i++) { const k = d[i * 4] << 16 | d[i * 4 + 1] << 8 | d[i * 4 + 2]; rare[i] = k; count[k] = (count[k] || 0) + 1; }
      for (let i = 0; i < N * N; i++) { const k = rare[i], share = count[k] / (N * N); const f = LION[i]; h[i] = f === '2' ? 2.5 : f === '1' ? 1.35 + Math.min(.5, .012 / share) : .05 + Math.min(.32, .004 / share); bars.setColorAt(i, c.setHex(k)); }
      bars.instanceColor.needsUpdate = true; born = performance.now(); raised = bars.visible = true; bars.userData.done = false; if (!bars.parent) stack.add(bars);
    }
    function go(i, byHand) {
      const was = active; active = target = (i + n) % n; if (was !== active) { raised = false; bars.visible = false; } raise(); bars.visible = raised;
      const [slug, title, blurb, tag, surf] = data[active], a = panel.querySelector('a');
      a.href = TRP + slug + '.html'; a.textContent = title; panel.querySelector('p').textContent = blurb; panel.querySelector('.core-m b').textContent = tag; panel.querySelector('.core-m span').textContent = surf;
      if (was !== active && window.mitsecDecode && !calm) window.mitsecDecode(a, 420, true);
      pos.textContent = T('{0} of {1}', active + 1, n); if (byHand) panel.setAttribute('aria-live', 'polite'); else panel.removeAttribute('aria-live');
      hold = performance.now(); lines(); wake();
    }
    function lines() { slabs.forEach((m) => { m.userData.l.material = m.userData.i === active ? lineOn : m.userData.i === hot ? lineHot : lineOff; }); }
    function size() {
      const w = view.clientWidth, H = view.clientHeight; if (!w || !H) return; ren.setSize(w, H, false); cam.aspect = w / H; const wide = innerWidth > 900;
      cam.position.set(0, 17, 34); cam.lookAt(0, 0, 0); if (wide) cam.setViewOffset(w, H, -w * .2, 0, w, H); else { cam.clearViewOffset(); cam.position.multiplyScalar(cam.aspect < 1 ? 1.02 : .95); }
      cam.updateProjectionMatrix(); wake();
    }
    const eased = (x) => 1 - Math.pow(1 - x, 3), ys = slabs.map((_, i) => -i * GAP);
    function frame(now) {
      raf = 0; const dt = Math.min(now - last, 50) / 1000; last = now; let busy = false;
      if (playing && now - hold > 5200) go(active + 1);
      if (!drag) { vel *= Math.pow(.05, dt); spin += vel * dt + (calm ? 0 : dt * .09); }
      stack.rotation.y = spin;
      const k = calm ? 1 : 1 - Math.pow(.004, dt), goalShift = active * GAP - 1.1; shift += (goalShift - shift) * k;
      slabs.forEach((m, i) => { const y = -i * GAP + (i < active ? OPEN : 0); ys[i] += (y - ys[i]) * k; m.position.y = ys[i] + shift; if (Math.abs(y - ys[i]) > .002) busy = true; });
      if (raised) {
        const t = calm ? 9 : (now - born) / 1000; bars.position.y = slabs[active].position.y + .15;
        if (t < 2.4 || calm || !bars.userData.done) {
          for (let i = 0; i < N * N; i++) { const x = i % N, z = (i / N) | 0, d = Math.hypot(x - 31.5, z - 31.5) / 44, p = eased(Math.max(0, Math.min(1, (t - .25 - d * .8) / .8))); mat.makeScale(1, Math.max(.001, h[i] * p), 1); mat.setPosition((x + .5) * cell - S / 2, 0, (z + .5) * cell - S / 2); bars.setMatrixAt(i, mat); }
          bars.instanceMatrix.needsUpdate = true; bars.userData.done = t >= 2.3;
        }
      }
      ren.render(scene, cam); if (!calm || busy) wake();
    }
    function wake() { if (!raf && visible && !document.hidden) { raf = requestAnimationFrame(frame); } }

    const ray = new T3.Raycaster(), v = new T3.Vector2();
    const pick = (e) => { const b = ren.domElement.getBoundingClientRect(); v.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); ray.setFromCamera(v, cam); const r = ray.intersectObjects(slabs.concat(bars.visible && bars.parent ? [bars] : [])); return r.length ? (r[0].object === bars ? active : r[0].object.userData.i) : -1; };
    view.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, t: e.timeStamp }; moved = 0; view.classList.add('drag'); view.setPointerCapture(e.pointerId); });
    view.addEventListener('pointermove', (e) => {
      if (drag) { const dx = e.clientX - drag.x; moved += Math.abs(dx); spin += dx * .007; vel = dx * .007 / Math.max(.008, (e.timeStamp - drag.t) / 1000); vel = Math.max(-3, Math.min(3, vel)); drag = { x: e.clientX, t: e.timeStamp }; hold = performance.now(); wake(); return; }
      if (e.pointerType !== 'mouse') return; const i = pick(e); if (i !== hot) { hot = i; view.classList.toggle('hot', i >= 0); lines(); wake(); }
    });
    const drop = (e) => { if (!drag) return; drag = null; view.classList.remove('drag'); if (e.type === 'pointerup' && moved < 6) { const i = pick(e); if (i === active) location.href = TRP + data[i][0] + '.html'; else if (i >= 0) go(i, true); } };
    view.addEventListener('pointerup', drop); view.addEventListener('pointercancel', drop);
    view.addEventListener('pointerleave', () => { hot = -1; view.classList.remove('hot'); lines(); });
    root.querySelector('[data-prev]').addEventListener('click', () => go(active - 1, true));
    root.querySelector('[data-next]').addEventListener('click', () => go(active + 1, true));
    const setPlay = (p) => { playing = p; play.textContent = T(p ? 'Pause' : 'Play'); play.setAttribute('aria-pressed', p); hold = performance.now(); };
    play.addEventListener('click', () => setPlay(!playing));
    panel.addEventListener('focusin', () => setPlay(false));

    addEventListener('themechange', () => {
      ren.setClearColor(col('--ground')); scene.fog.color.copy(col('--ground')); side.color.copy(col('--raise2')); lineOff.color.copy(col('--line')); lineOn.color.copy(col('--yellow')); lineHot.color.copy(col('--cyan'));
      slabs.forEach((m) => { const { i, tex } = m.userData; loader.load(url(data[i][0]), (t) => { tex.image = t.image; tex.needsUpdate = true; if (i === active) raise(); wake(); }); });
      ren.render(scene, cam); wake();
    });

    root.classList.add('on'); ctl.hidden = false; setPlay(playing); size(); go(0);
    new ResizeObserver(size).observe(view);
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; last = hold = performance.now(); wake(); }).observe(view);
    document.addEventListener('visibilitychange', () => { last = hold = performance.now(); wake(); });
  }
})();
