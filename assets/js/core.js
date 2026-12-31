/* The writeups on a ring. The bytes of the chosen one fly up and become the lion, which looks at the pointer. */
(function () {
  'use strict';
  const TRP = window.mitsecTR ? 'tr/' : '';
  const T = (s, ...a) => ((window.mitsecTR || {})[s] || s).replace(/\{(\d)\}/g, (_, i) => a[i]);
  const root = document.querySelector('[data-core]'); if (!root) return;
  const view = root.querySelector('[data-core-view]'), panel = root.querySelector('[data-core-panel]'), ctl = root.querySelector('[data-core-controls]'), pos = root.querySelector('[data-pos]'), play = root.querySelector('[data-play]');
  const data = JSON.parse(root.querySelector('[data-core-data]').textContent), calm = window.mitsecCalm;
  const boot = new IntersectionObserver((e) => {
    if (!e[0].isIntersecting) return; boot.disconnect();
    const s = document.createElement('script'); s.src = 'assets/js/vendor/three.r128.min.js'; s.onload = () => { try { start(); } catch (err) { root.classList.remove('on'); ctl.hidden = true; } }; document.head.append(s);
  }, { rootMargin: '700px' });
  boot.observe(root);

  function start() {
    const T3 = window.THREE, css = getComputedStyle(document.documentElement), col = (n) => new T3.Color(css.getPropertyValue(n).trim());
    const LION = JSON.parse(root.querySelector('[data-core-lion]').textContent), N = 64, C = .143, n = data.length, R = 8, LOW = -4.7, TAU = Math.PI * 2, GONE = .75, COME = 1.5;
    const ren = new T3.WebGLRenderer({ antialias: true }); ren.setClearColor(col('--ground')); ren.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); view.append(ren.domElement); ren.domElement.setAttribute('aria-hidden', 'true');
    const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(26, 1, 1, 200), head = new T3.Group(); scene.fog = new T3.Fog(col('--ground'), 32, 52); head.position.y = .7; scene.add(head);
    scene.add(new T3.AmbientLight(0xffffff, .66)); const sun = new T3.DirectionalLight(0xffffff, .62); sun.position.set(-5, 8, 12); scene.add(sun);

    /* ring */
    const url = (slug) => 'assets/t/' + window.mitsecTheme.get() + '/maps/' + slug + '.png', loader = new T3.TextureLoader(), plane = new T3.BoxGeometry(1.4, 1.4, .12), edge = new T3.EdgesGeometry(plane), side = new T3.MeshBasicMaterial({ color: col('--raise2') });
    const lineOff = new T3.LineBasicMaterial({ color: col('--line') }), lineOn = new T3.LineBasicMaterial({ color: col('--yellow') }), lineHot = new T3.LineBasicMaterial({ color: col('--cyan') });
    const tiles = data.map(([slug], i) => {
      const tex = loader.load(url(slug), () => { if (i === active && !ready) { paint(); ready = true; } wake(); }); tex.magFilter = tex.minFilter = T3.NearestFilter; tex.generateMipmaps = false;
      const m = new T3.Mesh(plane, [side, side, side, side, new T3.MeshBasicMaterial({ map: tex }), side]), l = new T3.LineSegments(edge, lineOff); m.add(l); m.userData = { i, l, tex, up: 0 }; scene.add(m); return m;
    });

    /* lion: only the cells of the mark, bent over a dome so that it has a front and a side */
    const cells = []; for (let i = 0; i < N * N; i++) if (LION[i] !== '0') { const x = i % N - 31.5, y = 31.5 - (i / N | 0), eye = LION[i] === '2'; cells.push({ i, x: x * C, y: y * C, z: 2.1 * (1 - Math.min(1, (x * x + y * y) / 1100)) - .9 + (eye ? .16 : 0), h: .5, eye, d: Math.hypot(x, y) / 44, a: ((i * 7919) % 997) / 997 * TAU, r: ((i * 104729) % 991) / 991 }); }
    const bars = new T3.InstancedMesh(new T3.BoxGeometry(C * .92, C * .92, 1), new T3.MeshLambertMaterial({ color: 0xffffff }), cells.length); bars.frustumCulled = false; bars.visible = false; head.add(bars);
    const pad = new T3.Mesh(new T3.PlaneGeometry(9, 9), new T3.MeshBasicMaterial({ visible: false })); head.add(pad);
    const scratch = document.createElement('canvas'); scratch.width = scratch.height = N; const sx = scratch.getContext('2d', { willReadFrequently: true });

    let active = 0, from = 0, hot = -1, ready = false, born = 0, phase = 'in', turn = 0, aim = 0, drag = null, moved = 0, visible = false, raf = 0, last = 0, playing = !calm, hold = 0, clock = 0, lookX = 0, lookY = 0, wantX = 0, wantY = 0, blink = 3;
    const mat = new T3.Matrix4(), src = new T3.Vector3();

    /* colours of the chosen cover, rarer kinds of byte stand out further */
    function paint() {
      const img = tiles[active].userData.tex.image; if (!img || !img.width) return;
      sx.clearRect(0, 0, N, N); sx.drawImage(img, 0, 0); const d = sx.getImageData(0, 0, N, N).data, count = {}, c = new T3.Color(), key = (i) => d[i * 4] << 16 | d[i * 4 + 1] << 8 | d[i * 4 + 2];
      let sum = 0; cells.forEach((q) => { const k = d.subarray(q.i * 4, q.i * 4 + 3); if (!q.eye) sum += k[0] + k[1] + k[2]; });
      const dark = sum / cells.length < 240, pool = []; if (dark) for (let i = 0; i < N * N; i++) if (LION[i] === '0') pool.push(i); // a dark mark on a bright cover takes the bright bytes around it
      cells.forEach((q, j) => { q.k = key(dark && !q.eye ? pool[j * 7 % pool.length] : q.i); count[q.k] = (count[q.k] || 0) + 1; });
      cells.forEach((q, j) => { const k = q.k; q.h = .42 + Math.min(.5, .03 / (count[k] / cells.length)); bars.setColorAt(j, c.setHex(k)); }); bars.instanceColor.needsUpdate = true; bars.visible = true;
    }
    function go(i, byHand) {
      const was = active; active = (i + n) % n;
      const step = ((active - was) % n + n + n / 2) % n - n / 2; aim -= step * TAU / n;
      if (was !== active || !ready) { if (ready && !calm && phase === 'rest') { from = was; phase = 'out'; } else { phase = 'in'; paint(); } born = clock; }
      const [slug, title, blurb, tag, surf] = data[active], a = panel.querySelector('a');
      a.href = TRP + slug + '.html'; a.textContent = title; panel.querySelector('p').textContent = blurb; panel.querySelector('.core-m b').textContent = tag; panel.querySelector('.core-m span').textContent = surf;
      if (was !== active && window.mitsecDecode && !calm) window.mitsecDecode(a, 420, true);
      pos.textContent = T('{0} of {1}', active + 1, n); if (byHand) panel.setAttribute('aria-live', 'polite'); else panel.removeAttribute('aria-live');
      hold = performance.now(); lines(); wake();
    }
    function lines() { tiles.forEach((m) => { m.userData.l.material = m.userData.i === active ? lineOn : m.userData.i === hot ? lineHot : lineOff; }); }
    function size() {
      const w = view.clientWidth, H = view.clientHeight; if (!w || !H) return; ren.setSize(w, H, false); cam.aspect = w / H; const wide = innerWidth > 900;
      const z = Math.max(31, 19.6 / ((wide ? .52 : .98) * cam.aspect * 2 * Math.tan(13 * Math.PI / 180))); scene.fog.near = z - 3; scene.fog.far = z + 20;
      cam.position.set(0, z * .16, z); cam.lookAt(0, -.9, 0); if (wide) cam.setViewOffset(w, H, -w * .215, 0, w, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); wake();
    }
    const ease = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), cut = (x) => Math.max(0, Math.min(1, x));

    function frame(now) {
      raf = 0; const dt = Math.min(now - last, 50) / 1000; last = now; clock += dt;
      if (playing && !drag && now - hold > 5600) go(active + 1);
      const k = calm ? 1 : 1 - Math.pow(.012, dt); turn += (aim - turn) * k;
      tiles.forEach((m, i) => {
        const a = turn + i * TAU / n, u = m.userData, on = i === active ? 1 : i === hot ? .45 : 0; u.up += (on - u.up) * (calm ? 1 : 1 - Math.pow(.003, dt));
        m.position.set(Math.sin(a) * R, LOW + u.up * .55 + (calm ? 0 : Math.sin(clock * 1.1 + i * .9) * .07), Math.cos(a) * R + u.up * .7); m.rotation.y = Math.sin(a) * .55; m.scale.setScalar(1 + u.up * .28);
      });
      lookX += (wantX - lookX) * (calm ? 1 : 1 - Math.pow(.04, dt)); lookY += (wantY - lookY) * (calm ? 1 : 1 - Math.pow(.04, dt));
      head.rotation.set(lookY * .3 + (calm ? 0 : Math.sin(clock * .7) * .035), lookX * .62 + (calm ? -.3 : Math.sin(clock * .45) * .2), 0); head.updateMatrixWorld();
      if (ready) blocks();
      ren.render(scene, cam); if (!calm) wake();
    }
    function blocks() {
      let t = clock - born; if (phase === 'out' && t > GONE + .25) { phase = 'in'; paint(); born = clock; t = 0; }
      if (phase === 'in' && (t > COME + .5 || calm)) phase = 'rest';
      if (phase !== 'rest') head.worldToLocal(src.copy(tiles[phase === 'out' ? from : active].position));
      if (clock > blink + .22) blink = clock + 2.6 + Math.random() * 4; const lid = calm ? 1 : clock > blink ? Math.abs(1 - (clock - blink) / .11) : 1;
      for (let j = 0; j < cells.length; j++) {
        const q = cells[j], p = phase === 'rest' ? 1 : phase === 'in' ? ease(cut((t - q.r * .5) / COME)) : 1 - ease(cut((t - q.r * .25) / GONE)), o = 1 - p, s = Math.sin(p * Math.PI) * 2.6, w = q.a + p * 2.4;
        const wave = calm ? 0 : Math.sin(clock * 1.7 - q.d * 7) * .09 * p, z = q.z + wave;
        mat.makeScale(.4 + p * .6, (.4 + p * .6) * (q.eye ? Math.max(.12, lid) : 1), q.h * (.3 + p * .7)); mat.setPosition(q.x * p + src.x * o + Math.cos(w) * s, q.y * p + src.y * o + Math.sin(w) * s * .7, z * p + src.z * o + Math.sin(w * 1.3) * s * .6); bars.setMatrixAt(j, mat);
      }
      bars.instanceMatrix.needsUpdate = true;
    }
    function wake() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); }

    const ray = new T3.Raycaster(), v = new T3.Vector2();
    const pick = (e) => { const b = ren.domElement.getBoundingClientRect(); v.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); ray.setFromCamera(v, cam); const r = ray.intersectObjects(tiles.concat(pad)); return r.length ? (r[0].object === pad ? active : r[0].object.userData.i) : -1; };
    root.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || drag || calm) return; const b = view.getBoundingClientRect(), cx = innerWidth > 900 ? .715 : .5; wantX = Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width - cx) * 2.2)); wantY = Math.max(-1, Math.min(1, ((e.clientY - b.top) / b.height - .42) * 1.8)); });
    root.addEventListener('pointerleave', () => { wantX = wantY = 0; });
    view.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, aim }; moved = 0; view.classList.add('drag'); view.setPointerCapture(e.pointerId); });
    view.addEventListener('pointermove', (e) => {
      if (drag) { const dx = e.clientX - drag.x; moved = Math.max(moved, Math.abs(dx)); aim = drag.aim + dx * .006; hold = performance.now(); wake(); return; }
      if (e.pointerType !== 'mouse') return; const i = pick(e); if (i !== hot) { hot = i; view.classList.toggle('hot', i >= 0); lines(); wake(); }
    });
    const drop = (e) => {
      if (!drag) return; const back = drag.aim; view.classList.remove('drag'); drag = null;
      if (moved < 6) { aim = back; if (e.type !== 'pointerup') return; const i = pick(e); if (i === active) location.href = TRP + data[i][0] + '.html'; else if (i >= 0) go(i, true); return; }
      const step = Math.round((back - aim) / (TAU / n)); aim = back - Math.trunc(step / n) * TAU; if (step % n) go(active + step % n + n, true); else aim = back;
    };
    view.addEventListener('pointerup', drop); view.addEventListener('pointercancel', drop);
    view.addEventListener('pointerleave', () => { hot = -1; view.classList.remove('hot'); lines(); });
    root.querySelector('[data-prev]').addEventListener('click', () => go(active - 1, true));
    root.querySelector('[data-next]').addEventListener('click', () => go(active + 1, true));
    const setPlay = (p) => { playing = p; play.textContent = T(p ? 'Pause' : 'Play'); play.setAttribute('aria-pressed', p); hold = performance.now(); };
    play.addEventListener('click', () => { if (calm) window.mitsecMotion(true); else setPlay(!playing); });
    panel.addEventListener('focusin', () => setPlay(false));

    addEventListener('themechange', () => {
      ren.setClearColor(col('--ground')); scene.fog.color.copy(col('--ground')); side.color.copy(col('--raise2')); lineOff.color.copy(col('--line')); lineOn.color.copy(col('--yellow')); lineHot.color.copy(col('--cyan'));
      tiles.forEach((m) => { const { i, tex } = m.userData; loader.load(url(data[i][0]), (t) => { tex.image = t.image; tex.needsUpdate = true; if (i === active) paint(); wake(); }); });
      wake();
    });

    root.classList.add('on'); ctl.hidden = false; setPlay(playing); size(); go(0);
    new ResizeObserver(size).observe(view);
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; last = hold = performance.now(); wake(); }).observe(view);
    document.addEventListener('visibilitychange', () => { last = hold = performance.now(); wake(); });
  }
})();
