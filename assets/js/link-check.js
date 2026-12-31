/* Deep link check: reads a manifest in the page and says who can receive each link. Makes no request. */
(function () {
  'use strict';
  const root = document.querySelector('[data-links]'); if (!root) return;
  const T = (s, ...a) => ((window.mitsecTR || {})[s] || s).replace(/\{(\d)\}/g, (_, i) => a[i]);
  const $ = (s, r) => (r || root).querySelector(s), NS = 'http://schemas.android.com/apk/res/android';
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const uniq = (a) => [...new Set(a)];

  /* ---------- reading ---------- */
  const WEB = /^https?$/, SHARED = /^(tel|mailto|smsto?|mmsto?|geo|market|file|content|package|sip|magnet)$/i, RAW = /^@|\$\{/;
  const LOGIN = /oauth|oidc|openid|saml|sso|sign-?in|log-?in|callback|redirect|token|auth(?!or)|msal|BrowserTabActivity/i;
  const PATHS = ['path', 'pathPrefix', 'pathPattern', 'pathSuffix', 'pathAdvancedPattern'];
  const show = { path: (p) => p, pathPrefix: (p) => p + '…', pathPattern: (p) => p, pathSuffix: (p) => '/…' + p, pathAdvancedPattern: (p) => p };
  const attr = (e, n) => { const v = e.getAttributeNS(NS, n); return (v || e.getAttribute('android:' + n) || '').trim(); };

  function parse(src) {
    let s = src.replace(/^\uFEFF/, '').replace(/[\u201C\u201D]/g, '"').replace(/<\?xml[^>]*\?>/g, '').replace(/<!DOCTYPE[^>[]*(\[[\s\S]*?\])?\s*>/gi, '');
    if (/^\s*[NEA]: /m.test(s) && !/<\w/.test(s)) return { err: T('This looks like aapt output. Paste the XML that apktool or jadx writes.') };
    const known = { android: NS, tools: 'http://schemas.android.com/tools', xml: '' };
    const extra = uniq([...s.matchAll(/[<\s]([A-Za-z_][\w.-]*):[A-Za-z_]/g)].map((m) => m[1])).filter((p) => p !== 'xmlns' && p !== 'xml');
    const decl = uniq(['android', 'tools', ...extra]).map((p) => 'xmlns:' + p + '="' + (known[p] || 'urn:' + p) + '"').join(' ');
    const doc = new DOMParser().parseFromString('<r ' + decl + '>' + s + '</r>', 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) return { err: T('This is not complete XML. Check that every tag you pasted is closed.') };
    const man = doc.querySelector('manifest'), pkg = man ? man.getAttribute('package') || '' : '';
    const str = {}; doc.querySelectorAll('string[name]').forEach((e) => { str[e.getAttribute('name')] = e.textContent.trim(); });
    const val = (v, id) => v.replace(/\$\{applicationId\}/g, () => id || pkg || '${applicationId}').replace(/^@(?:\w+:)?string\/(\w+)$/, (m, n) => str[n] || m);
    const gone = (e) => { for (let x = e; x && x.getAttribute; x = x.parentNode) if (/^remove/.test(x.getAttribute('tools:node') || '')) return true; return false; };
    const filters = [];
    doc.querySelectorAll('intent-filter').forEach((f) => {
      const c = f.parentNode, tag = c.nodeName; if (gone(f) || /^(service|receiver|provider)$/.test(tag)) return;
      const kids = Array.from(f.children), names = (t) => kids.filter((k) => k.nodeName === t).map((k) => attr(k, 'name'));
      const data = kids.filter((k) => k.nodeName === 'data');
      if (!names('action').includes('android.intent.action.VIEW') || !data.length) return;
      const own = /^activity/.test(tag) ? attr(c, 'name') : '';
      filters.push({
        name: own.startsWith('.') ? pkg + own : own, closed: attr(c, 'exported') === 'false', auto: attr(f, 'autoVerify') === 'true',
        def: names('category').includes('android.intent.category.DEFAULT'), brow: names('category').includes('android.intent.category.BROWSABLE'),
        mime: data.some((d) => attr(d, 'mimeType')), data,
        read: (id) => ({
          schemes: uniq(data.map((d) => val(attr(d, 'scheme'), id)).filter(Boolean)),
          hosts: uniq(data.filter((d) => attr(d, 'host')).map((d) => val(attr(d, 'host'), id) + (attr(d, 'port') ? ':' + attr(d, 'port') : ''))),
          paths: data.flatMap((d) => PATHS.filter((p) => attr(d, p)).map((p) => [p, val(attr(d, p), id)])),
        }),
      });
    });
    return { pkg, filters };
  }

  /* one entry per custom scheme and per web host, because that is what can have an owner */
  function group(m, pkg) {
    const G = new Map(), skipped = { mime: 0, bare: 0 };
    const at = (key, o) => { if (!G.has(key)) G.set(key, { key, addr: [], names: [], notes: [], fs: [], ...o }); return G.get(key); };
    m.filters.forEach((f) => {
      const { schemes, hosts, paths } = f.read(pkg);
      if (!schemes.length) { if (hosts.length) skipped.bare++; return; }
      if (f.mime) { if (schemes.some((s) => !SHARED.test(s))) skipped.mime++; return; }
      const web = schemes.filter((s) => WEB.test(s)), own = schemes.filter((s) => !WEB.test(s)), tail = hosts.length && paths.length ? paths.map(([k, p]) => show[k](p)) : [''];
      const wide = schemes.length > 1 && own.length && hosts.length > 1 ? T('Android combines every scheme with every host in one filter. This one opens {0} addresses.', schemes.length * hosts.length) : '';
      const put = (g, list) => {
        g.addr.push(...list); g.fs.push(f); if (f.name) g.names.push(f.name);
        if (wide) g.notes.push(wide);
        if (paths.length && !hosts.length) g.notes.push(T('A path without a host is ignored, so this filter takes every address of the scheme.'));
        if (hosts.length) paths.forEach(([k, p]) => { if (/^path(Prefix)?$/.test(k) && !/^[/@$]/.test(p)) g.notes.push(T('The path "{0}" does not start with a slash, so it never matches.', p)); });
      };
      own.forEach((s) => {
        const g = at('s:' + s, { type: RAW.test(s) ? 'raw' : SHARED.test(s) ? 'shared' : 'scheme', title: s + '://', scheme: s });
        put(g, (hosts.length ? hosts : ['']).flatMap((h) => tail.map((t) => s + '://' + h + t)));
        if (/[A-Z]/.test(s) && !RAW.test(s)) g.notes.push(T('Android compares schemes letter by letter. Write "{0}" in lower case.', s));
      });
      if (web.length) (hosts.length ? hosts : ['*']).forEach((h) => {
        const host = h.replace(/:\d+$/, ''), g = at('w:' + host, { type: RAW.test(host) ? 'raw' : 'web', title: host === '*' ? T('Any website') : host, host, web: true });
        put(g, web.flatMap((s) => tail.map((t) => s + '://' + h + t)));
        if (/[A-Z]/.test(host) && !RAW.test(host)) g.notes.push(T('Android compares hosts letter by letter. Write "{0}" in lower case.', host));
        if (/\//.test(host) && !RAW.test(host)) g.notes.push(T('The host field takes only the domain, without https:// and without a path.'));
        if (/.\*/.test(host)) g.notes.push(T('An asterisk only works as the first character of the host.'));
      });
    });
    G.forEach((g) => { g.addr = uniq(g.addr); g.names = uniq(g.names); g.notes = uniq(g.notes); });
    return { list: [...G.values()], skipped };
  }

  /* ---------- the published file ---------- */
  const REL = 'delegate_permission/common.handle_all_urls', FP = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;
  function print(s) {
    const h = s.replace(/^.*SHA-?256[^:]*:/i, '').replace(/[\s:]/g, '').toUpperCase(); if (!h) return { none: true };
    if (/^[0-9A-F]{40}$/.test(h)) return { bad: T('That is a SHA-1 value. Android compares SHA-256, which has 64 characters.') };
    return /^[0-9A-F]{64}$/.test(h) ? { fp: h.match(/../g).join(':') } : { bad: T('A SHA-256 fingerprint has 64 characters from 0 to 9 and A to F.') };
  }
  function file(text, pkg, cert) {
    let j; try { j = JSON.parse(text.replace(/^\uFEFF/, '')); } catch (e) { return { v: 'off', why: T('The file is not valid JSON, so Android cannot read it.') }; }
    if (!Array.isArray(j)) return { v: 'off', why: T('The file has to be a list. Put square brackets around the statement.') };
    const st = j.filter((x) => x && typeof x === 'object'), notes = [], app = (x) => (x.target && typeof x.target === 'object' && x.target.namespace === 'android_app' ? x.target.package_name : ''), rel = (x) => [].concat(x.relation || []);
    const inc = st.filter((x) => x.include); if (!pkg) return { v: 'ask', why: T('Enter the package name, so it can be looked up in the file.') };
    const mine = st.filter((x) => app(x) === pkg);
    if (!mine.length) return inc.length ? { v: 'ask', why: T('The file only points to another one. Paste the content of {0} instead.', String(inc[0].include)) } : { v: 'off', why: T('The file does not name {0}.', pkg) };
    const open = mine.filter((x) => rel(x).includes(REL)); if (!open.length) return { v: 'off', why: T('The file names {0}, but not with the relation handle_all_urls. That relation is the one that opens links.', pkg) };
    const others = uniq(st.filter((x) => rel(x).includes(REL)).map(app).filter((p) => p && p !== pkg)); if (others.length) notes.push(T('The same file also lets these apps open the domain: {0}.', others.join(', ')));
    if (open.some((x) => x.relation_extensions)) notes.push(T('The file carries path rules for Android 15 and up. They are not read here.'));
    const fps = open.flatMap((x) => [].concat(x.target.sha256_cert_fingerprints || [])).map(String), good = fps.filter((f) => FP.test(f));
    if (!fps.length) return { v: 'off', why: T('The entry for {0} has no certificate fingerprint.', pkg), notes };
    if (!good.length) return { v: 'off', why: T('The fingerprint in the file is not in the right form. It needs 32 pairs in upper case, separated by colons.'), notes };
    if (cert.none) return { v: 'ask', why: T('The file names {0}. Enter the certificate fingerprint to finish the check.', pkg), notes };
    if (cert.bad) return { v: 'ask', why: cert.bad, notes };
    return good.includes(cert.fp) ? { v: 'ok', why: T('The file names this package and this certificate. Android 12 and up opens the link in the app and asks nobody.'), notes } : { v: 'off', why: T('The file names the package with a different certificate. With Play App Signing, Google holds the certificate that counts.'), notes };
  }

  /* ---------- verdicts ---------- */
  const NAME = { open: 'No owner', off: 'Not verified', ask: 'Not proven yet', raw: 'Value not here', shut: 'Not reachable', shared: 'Shared on purpose', ok: 'Verified' }, ORDER = Object.keys(NAME);
  const SAY = { open: 'without an owner', off: 'not verified', ask: 'not proven yet', raw: 'with a missing value', shut: 'not reachable', shared: 'shared on purpose', ok: 'verified' };
  const root2 = (h) => h.replace(/^\*\./, ''), wk = (h) => 'https://' + root2(h) + '/.well-known/assetlinks.json';
  const FALL = () => T('On Android 12 and up it opens in the browser. On older versions Android asks, and other apps can be on that list.');
  function judge(g, pkg, cert, text) {
    const notes = g.notes.slice(), r = (v, why, fix) => ({ v, why, fix, notes });
    if (g.type === 'raw') return r('raw', T('The real value sits in the resources. Paste the matching <string> lines from res/values/strings.xml under the manifest.'));
    if (g.type === 'shared') return r('shared', T('This is a common scheme that many apps answer. Do not send anything secret over it.'));
    if (g.fs.every((f) => f.closed)) return r('shut', T('The screen has exported="false". Neither the browser nor another app can open it with this link.'));
    if (g.type === 'scheme') {
      const login = LOGIN.test(g.addr.join(' ') + ' ' + g.names.join(' ')); g.login = login;
      if (g.fs.every((f) => !f.brow)) notes.push(T('Without the BROWSABLE category a web page cannot open it. Other apps still can.'));
      if (g.fs.every((f) => !f.def)) notes.push(T('Without the DEFAULT category an ordinary link does not reach this app at all.'));
      if (/\./.test(g.scheme)) notes.push(T('A scheme written like a domain avoids accidents. It does not stop an app that copies it.'));
      return r('open', (login ? T('This looks like the way back from a login.') + ' ' : '') + T('Any app can declare the same scheme, and Android does not check who owns it.') + (login ? ' ' + T('The code or token in the link can land in the wrong app.') : ''), login ? T('Send the login back to a verified https link. Keep PKCE on, it limits what a caught code is worth.') : T('Move the link to a verified https address, or treat everything in it as untrusted.'));
    }
    if (g.host === '*') return r('off', T('No host is given, so the filter asks for every website and there is nothing to verify.') + ' ' + FALL(), T('Name the hosts that belong to you.'));
    const ready = (f) => f.auto && f.def && f.brow && f.read(pkg).schemes.every((s) => WEB.test(s));
    if (!g.fs.some(ready)) {
      const f = g.fs.find((x) => x.auto);
      if (!f) return r('off', T('autoVerify is missing, so Android never asks the domain.') + ' ' + FALL(), T('Add android:autoVerify="true" to the filter and publish a matching assetlinks.json.'));
      const odd = f.read(pkg).schemes.filter((s) => !WEB.test(s));
      if (odd.length) return r('off', T('autoVerify is set, but the same filter also holds {0}. A foreign scheme stops the check.', odd.map((s) => s + '://').join(', ')) + ' ' + FALL(), T('Give the custom scheme its own filter and leave only http and https here.'));
      const cat = [!f.def && 'DEFAULT', !f.brow && 'BROWSABLE'].filter(Boolean);
      return r('off', T('autoVerify is set, but the filter lacks the category {0}, so the check never starts.', cat.join(' + ')) + ' ' + FALL(), T('Add both categories, DEFAULT and BROWSABLE.'));
    }
    if (g.host.startsWith('*.')) notes.push(T('A wildcard host is checked at {0}. One file there covers every subdomain.', root2(g.host)));
    if (!text.trim()) return r('ask', T('The filter is right. Now the domain has to confirm it. Open the file below and paste it here.'));
    const q = file(text, pkg, cert); notes.push(...(q.notes || []));
    return r(q.v, q.why + (q.v === 'off' ? ' ' + FALL() : ''), q.v === 'off' ? T('Publish a corrected file at that address, without a redirect and as application/json. The button below writes one.') : '');
  }

  /* ---------- drawing ---------- */
  const TO = { open: 'yy.', off: '--n', ask: '-.-', raw: '---', shut: '...', shared: 'yy.', ok: 'y..' };
  function fork(v) {
    const m = TO[v], who = [T('Your app'), T('Another app'), T('Browser')], y = [14, 42, 70], cls = { y: 'on', n: 'on', '-': 'may', '.': 'no' };
    return '<svg class="lk-f" viewBox="0 0 250 84" role="img" aria-label="' + T('Who can receive it: {0}.', who.filter((_, i) => m[i] !== '.').join(', ') || T('nobody outside')) + '">'
      + '<rect x="2" y="36" width="12" height="12" class="lk-s"/>' + [2, 1, 0].map((i) => '<path class="' + cls[m[i]] + (i && v !== 'off' ? ' x' : '') + '" d="M14 42H54V' + y[i] + 'H112"/><rect x="112" y="' + (y[i] - 5) + '" width="10" height="10" class="' + cls[m[i]] + (i && v !== 'off' ? ' x' : '') + '"/><text x="134" y="' + (y[i] + 5) + '" class="' + cls[m[i]] + '">' + who[i] + '</text>').join('') + '</svg>';
  }
  const list = $('[data-out]'), src = $('[data-src]'), pk = $('[data-pkg]'), fp = $('[data-fp]'), sum = $('[data-sum]'), side = $('[data-side]'), hint = $('[data-hint]'), done = $('[data-said]');
  const cards = new Map(); let model = { pkg: '', filters: [] }, typed = false, last = [];

  function card(g) {
    const li = el('li'), top = el('div', 'lk-h'), a = el('div'), h = el('h3', '', g.title), v = el('p', 'lk-v'), ad = el('p', 'lk-u'), f = el('div', 'lk-d'), t = el('div', 'lk-t'), c = { li, h, v, ad, f, t };
    a.append(v, h, ad); top.append(a, f); li.append(top, t);
    if (g.type === 'web' && g.host !== '*') {
      const box = el('details', 'lk-j'), s = el('summary', '', T('The file on {0}', root2(g.host))), p = el('p'), l = el('a', '', wk(g.host)), ta = el('textarea');
      l.href = wk(g.host); l.target = '_blank'; l.rel = 'noopener noreferrer'; p.append(T('Open it in a new tab, then paste its content:') + ' ', l);
      ta.rows = 7; ta.spellcheck = false; ta.setAttribute('aria-label', T('Content of assetlinks.json on {0}', root2(g.host))); ta.placeholder = '[{ "relation": ["' + REL + '"], … }]';
      ta.addEventListener('input', () => draw(false));
      const give = el('button', 'btn alt', T('Fill in a correct file')); give.type = 'button'; give.addEventListener('click', () => { ta.value = model1(); draw(false); });
      box.append(s, p, ta, give); li.append(box); c.box = box; c.ta = ta; c.give = give;
    }
    return c;
  }
  const model1 = () => JSON.stringify([{ relation: [REL], target: { namespace: 'android_app', package_name: pk.value.trim() || model.pkg || 'com.example.app', sha256_cert_fingerprints: [print(fp.value).fp || T('YOUR SHA-256 FINGERPRINT')] } }], null, 2);

  function draw(sort) {
    hint.hidden = typed || !src.value;
    const pkg = pk.value.trim() || model.pkg, cert = print(fp.value), err = $('[data-fperr]'); err.textContent = cert.bad || '';
    pk.placeholder = model.pkg || 'com.example.app';
    if (model.err || !src.value.trim()) { list.replaceChildren(); side.textContent = ''; sum.textContent = model.err || T('Paste a manifest. The answer appears here.'); last = []; return; }
    const { list: L, skipped } = group(model, pkg);
    let out = L.map((g) => { let c = cards.get(g.key); if (!c) cards.set(g.key, c = card(g)); return { g, c, q: judge(g, pkg, cert, c.ta ? c.ta.value : '') }; });
    if (sort) out.sort((a, b) => ORDER.indexOf(a.q.v) - ORDER.indexOf(b.q.v) || !!b.g.login - !!a.g.login); else out.sort((a, b) => last.findIndex((x) => x.g.key === a.g.key) - last.findIndex((x) => x.g.key === b.g.key));
    out.forEach(({ g, c, q }) => {
      if (c.li.dataset.v !== q.v) { c.li.dataset.v = q.v; c.f.innerHTML = fork(q.v); }
      c.v.textContent = T(NAME[q.v]); c.ad.replaceChildren(...g.addr.slice(0, 5).map((x) => el('span', '', x)), ...(g.addr.length > 5 ? [el('em', '', T('and {0} more', g.addr.length - 5))] : []));
      c.t.replaceChildren(el('p', '', q.why)); if (q.fix) { const p = el('p', 'lk-x'); p.append(el('b', '', T('Fix')), ' ' + q.fix); c.t.append(p); }
      if (q.notes.length) { const u = el('ul'); q.notes.forEach((n) => u.append(el('li', '', n))); c.t.append(u); }
      if (g.names.length) c.t.append(el('p', 'lk-n', g.names.join(', ')));
      if (c.box && sort) c.box.open = q.v === 'ask'; if (c.give) c.give.hidden = q.v === 'ok' || (q.v === 'ask' && !!c.ta.value.trim());
    });
    if (sort || out.length !== list.children.length) list.replaceChildren(...out.map((o) => o.c.li));
    last = out;
    const n = (v) => out.filter((o) => o.q.v === v).length, say = ORDER.filter(n).map((v) => n(v) + ' ' + T(SAY[v]));
    sum.textContent = out.length ? T('{0} found: {1}.', T(out.length === 1 ? '1 link' : '{0} links', out.length), say.join(', ')) : T('No link is declared here. Looked for intent filters with the VIEW action and a scheme.');
    const web = out.filter((o) => o.g.web && o.q.v !== 'shut'), more = [];
    if (web.length > 1 && web.some((o) => o.q.v === 'ok' || o.q.v === 'ask') && web.some((o) => o.q.v === 'off')) more.push(T('On Android 11 and below, one host without a matching file switches verification off for all of them.'));
    if (skipped.mime) more.push(T(skipped.mime === 1 ? '1 filter opens files of a certain type and was left out.' : '{0} filters open files of a certain type and were left out.', skipped.mime));
    if (skipped.bare) more.push(T('A filter has a host but no scheme. Android ignores it.'));
    side.textContent = more.join(' ');
  }
  const read = () => { model = src.value.trim() ? parse(src.value) : { pkg: '', filters: [] }; draw(true); };

  /* ---------- controls ---------- */
  const EX = JSON.parse(document.getElementById('link-example').textContent);
  function example() {
    clear(); src.value = EX.manifest; fp.value = EX.fp; typed = false; model = parse(src.value); const g = group(model, model.pkg).list.find((x) => x.host === EX.host); const c = card(g); c.ta.value = EX.file; cards.set(g.key, c); draw(true); src.setSelectionRange(0, 0); src.scrollTop = src.scrollLeft = 0;
  }
  function clear() { src.value = pk.value = fp.value = done.textContent = ''; cards.clear(); model = { pkg: '', filters: [] }; draw(true); }
  function take(f) {
    if (!f) return; done.textContent = '';
    if (f.size > 4e6 && !/\.(apk|apks|xapk|aab)$/i.test(f.name)) { done.textContent = T('This file is too large for a manifest.'); return; }
    f.slice(0, 4).arrayBuffer().then((b) => {
      const h = new Uint8Array(b);
      if (h[0] === 80 && h[1] === 75) { done.textContent = T('This is a whole app package. Run "apktool d app.apk" and open AndroidManifest.xml from the result.'); return; }
      if (h[0] === 3 && h[1] === 0) { done.textContent = T('This manifest is still in binary form. Run "apktool d app.apk" and open the decoded one.'); return; }
      return f.text().then((t) => { clear(); src.value = t; typed = true; read(); });
    });
  }
  let wait = 0; src.addEventListener('input', () => { typed = true; clearTimeout(wait); wait = setTimeout(read, 160); });
  src.addEventListener('focus', () => { if (!typed && src.value) src.select(); });
  src.addEventListener('dragover', (e) => { e.preventDefault(); src.classList.add('over'); }); src.addEventListener('dragleave', () => src.classList.remove('over'));
  src.addEventListener('drop', (e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); src.classList.remove('over'); take(e.dataTransfer.files[0]); });
  [pk, fp].forEach((i) => i.addEventListener('input', () => draw(false)));
  const pick = $('[data-file]'); pick.addEventListener('change', () => { take(pick.files[0]); pick.value = ''; });
  $('[data-ex]').addEventListener('click', example); $('[data-clear]').addEventListener('click', () => { clear(); src.focus(); });
  $('[data-report]').addEventListener('click', () => {
    if (!last.length) return;
    const t = [sum.textContent, ''].concat(...last.map(({ g, q }) => [g.title + '  [' + T(NAME[q.v]) + ']', ...g.addr.map((x) => '  ' + x), '  ' + q.why, ...(q.fix ? ['  ' + T('Fix') + ': ' + q.fix] : []), ...q.notes.map((x) => '  - ' + x), ''])).join('\n');
    navigator.clipboard.writeText(t).then(() => { done.textContent = T('Result copied'); }, () => { done.textContent = T('Copy blocked by the browser'); });
  });
  root.classList.add('on'); example();
})();
