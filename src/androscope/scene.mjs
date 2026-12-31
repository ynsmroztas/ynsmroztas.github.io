// The phone and its x-ray, drawn from scratch. Everything here is invented: app, hosts, files and values.
const e = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const t = (x, y, s, c = '', a = '') => `<text x="${x}" y="${y}" class="${c}"${a ? ` text-anchor="${a}"` : ''}>${e(s)}</text>`;
const r = (x, y, w, h, c, q = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${c}"${q ? ` rx="${q}"` : ''}/>`;
const p = (d, c) => `<path d="${d}" class="${c}"/>`;
const lines = (x, y, a, c = 'xt', g = 22) => a.map((s, i) => t(x, y + i * g, s, i ? c : c + ' xk')).join('');
// a box over an interface element, with what lies under it
const box = (x, y, w, h, a) => r(x, y, w, h, 'xb') + lines(x + 12, y + (h - (a.length - 1) * 22) / 2 + 5, a);
// a place outside the phone that the element talks to
const node = (side, y, a, from) => {
  const L = side === 'l', x = L ? 6 : 614, h = 26 + a.length * 22, m = y + h / 2, ex = L ? 186 : 614;
  return p(`M${from[0]} ${from[1]}H${L ? 204 : 596}V${m}H${ex}`, 'xw') + r(ex - 4, m - 4, 8, 8, 'xd') + r(from[0] - 4, from[1] - 4, 8, 8, 'xd') + r(x, y, 180, h, 'xn') + lines(x + 12, y + 28, a);
};
const HEX = Array.from({ length: 36 }, (_, i) => t(240, 52 + i * 20, Array.from({ length: 12 }, (_, k) => ((i * 73 + k * 151 + (i * k * 37)) % 256).toString(16).padStart(2, '0')).join(' '), 'xh')).join('');
const bar = t(252, 66, '21:23', 'ub') + r(520, 55, 26, 13, 'ul', 3) + r(522, 57, 18, 9, 'ud', 1);
const head = (s) => t(252, 116, s, 'uh');
const btn = (y, s) => r(252, y, 296, 54, 'ua') + t(400, y + 33, s, 'ubt', 'middle');
const card = (y, a, b) => r(252, y, 296, 66, 'uc') + r(266, y + 16, 44, 34, 'ud') + t(326, y + 29, a, 'ut') + t(326, y + 51, b, 'um');

export const screens = {
  icon: {
    ui: bar + [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (i === 4 ? '' : r(258 + (i % 3) * 104, 210 + Math.floor(i / 3) * 124, 76, 76, 'uc', 16))).join('') + r(362, 334, 76, 76, 'ua', 16) + p('M382 360h36v26h-36zM382 368h36', 'ug') + t(400, 434, 'LabWallet', 'ut', 'middle'),
    x: box(262, 286, 276, 172, ['LabWallet, lab copy', 'Kotlin, Android 15', '3 open activities', '1 open provider', '1 custom link scheme', '9 native libraries']) + node('l', 200, ['Manifest', 'read, 7 doors'], [262, 320]) + node('r', 470, ['Libraries', '1 marked risky'], [538, 440]),
  },
  wait: {
    ui: bar + r(350, 300, 100, 100, 'ua', 20) + p('M376 334h48v34h-48zM376 345h48', 'ug') + t(400, 440, 'LabWallet', 'uh', 'middle') + r(330, 470, 140, 6, 'uc') + r(330, 470, 52, 6, 'ud'),
    x: box(272, 292, 256, 118, ['Agent is awake', 'app code: not started', 'waiting for the go']) + node('r', 230, ['Your console', 'plan is ready'], [528, 350]),
  },
  login: {
    ui: bar + head('Welcome back') + r(252, 160, 296, 54, 'uc') + t(270, 193, 'name@lab.example', 'um') + r(252, 226, 296, 54, 'uc') + t(270, 259, '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022', 'um') + btn(300, 'Sign in') + r(252, 390, 296, 54, 'uo') + t(400, 423, 'Sign in with LabID', 'ut', 'middle') + t(400, 500, 'Forgot your password?', 'um', 'middle'),
    x: box(252, 160, 296, 120, ['Typed here', 'field hidden from others: yes']) + box(252, 300, 296, 54, ['POST /v1/login', '200, token inside']) + box(252, 384, 296, 76, ['labwallet://auth', 'any app may claim this', 'no PKCE seen']) + node('r', 296, ['api.lab.example', 'readable'], [548, 327]) + node('l', 392, ['Another app', 'same link scheme'], [252, 422]),
  },
  home: {
    ui: bar + head('LabWallet') + p('M520 118v-14a12 12 0 0 1 24 0v14zM529 124h6', 'uk') + r(541, 88, 9, 9, 'ua', 5) + t(252, 162, 'Total balance', 'um') + t(252, 204, '\u20ac 4,812.40', 'ux') + r(252, 232, 296, 82, 'ud') + t(270, 268, 'Summer offers', 'ui') + t(270, 292, 'Open the page', 'uj') + card(332, 'Card ending 4417', '\u20ac 3,120.00') + card(408, 'Card ending 9032', '\u20ac 1,692.40') + r(252, 492, 142, 92, 'uc') + p('M306 520h10l6-8h22l6 8h10v34h-54zM333 526a10 10 0 1 0 .1 0', 'uk') + t(323, 572, 'Scan a bill', 'ut', 'middle') + r(406, 492, 142, 92, 'uc') + p('M477 512v28M465 524l12-12 12 12', 'uk') + t(477, 572, 'Request', 'ut', 'middle') + btn(604, 'Send money') + t(400, 690, 'Confirm with your fingerprint', 'um', 'middle'),
    x: box(478, 84, 82, 54, ['Push', 'opens it']) + box(252, 146, 210, 76, ['GET /v1/users/1042', 'token: plain text']) + box(252, 232, 296, 82, ['labwallet://offers?url=\u2026', 'the link picks the page', 'JavaScript bridge attached']) + box(252, 332, 296, 142, ['SELECT \u2026 FROM cards', 'WHERE id = [link value]', 'value is not bound']) + box(252, 492, 142, 92, ['decode()', 'native code', 'size unchecked']) + box(252, 604, 296, 54, ['Fingerprint prompt', 'not tied to a key'])
      + node('r', 150, ['api.lab.example', 'sees the token'], [462, 184]) + node('l', 96, ['Preferences file', 'token, readable'], [252, 170]) + node('l', 246, ['Any web page', 'chosen by a link'], [252, 273]) + node('r', 372, ['Local database', '2 tables touched'], [548, 403]) + node('l', 506, ['liblab.so', 'marked risky'], [252, 538]) + node('r', 598, ['Keystore', 'never asked'], [548, 631]),
  },
  web: {
    ui: bar + r(230, 84, 340, 44, 'uc') + t(250, 112, 'offers.lab.example', 'um') + r(252, 152, 296, 150, 'ud') + t(400, 236, 'Summer offers', 'uy', 'middle') + r(252, 324, 220, 16, 'uc') + r(252, 352, 280, 16, 'uc') + r(252, 380, 180, 16, 'uc') + btn(430, 'Claim it'),
    x: box(252, 84, 296, 54, ['Address came from the link', 'host check: ends with only']) + box(252, 152, 296, 150, ['Canary 7f3a arrived', 'sent as a link value', 'loaded as a page', 'path is verified']) + box(252, 430, 296, 54, ['LabBridge.open()', 'callable from this page']) + node('l', 190, ['Link from outside', 'labwallet://offers'], [252, 227]) + node('r', 428, ['App functions', 'reachable by page'], [548, 457]),
  },
  scan: {
    ui: bar + head('Scan a bill') + r(252, 150, 296, 330, 'ud') + r(302, 200, 196, 230, 'ul') + [0, 1, 2, 3, 4, 5].map((i) => r(322, 226 + i * 30, [150, 120, 156, 90, 140, 70][i], 10, 'uc')).join('') + btn(520, 'Read it'),
    x: box(272, 210, 256, 170, ['decode(bytes, length)', 'bytes: from outside', 'length: taken as given', 'copied without a check', 'weak spot, not yet proven']) + node('r', 250, ['Photo picker', 'any file fits'], [528, 270]) + node('l', 330, ['liblab.so', 'in-house code'], [272, 352]),
  },
  done: {
    ui: bar + head('Session report') + [['Token in plain text', 'Verified'], ['Link opens any page', 'Verified'], ['Login code can be caught', 'To confirm'], ['Unchecked size in scan', 'To confirm']].map(([a, b], i) => r(252, 150 + i * 84, 296, 70, 'uc') + t(270, 180 + i * 84, a, 'ut') + t(270, 203 + i * 84, b, 'um')).join('') + btn(520, 'Save as HTML'),
    x: box(252, 150, 296, 154, ['2 verified', 'each has a request,', 'a time and a cause', 'ready to repeat']) + box(252, 318, 296, 154, ['2 still open', 'the next step for each', 'is written down,', 'done by hand']) + node('r', 200, ['Last session', 'compared'], [548, 240]) + node('l', 380, ['Evidence folder', 'stays with you'], [252, 400]),
  },
};

/* ---- four writeups with their own screen: what the user sees, and what the note found under it ---- */
Object.assign(screens, {
  creds: {
    ui: bar + head('Lab console') + r(252, 160, 296, 54, 'uc') + t(270, 193, 'lab.user@example.com', 'um') + r(252, 226, 296, 54, 'uc') + t(270, 259, '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022', 'um') + r(252, 300, 24, 24, 'ul') + p('M257 312l6 6 9-12', 'uk') + t(290, 318, 'Remember me', 'ut') + btn(350, 'Sign in') + t(400, 440, 'Need help?', 'um', 'middle'),
    x: box(252, 160, 296, 120, ['email, password', 'typed into a normal form', 'TLS is on']) + box(252, 290, 296, 50, ['Keychain write', 'name and password']) + box(252, 354, 296, 124, ['POST /session/login', '?email=lab.user@\u2026', '&password=[REDACTED]', 'body: empty']) + node('r', 384, ['Access logs', 'keep the full URL'], [548, 420]) + node('l', 384, ['Error SDK', 'copies the URL'], [252, 420]) + node('l', 262, ['Keychain', 'holds the login'], [252, 315]),
  },
  scheme: {
    ui: bar + head('VulnApp account') + r(252, 160, 296, 66, 'uc') + t(270, 199, 'Use services on this device', 'um') + btn(250, 'Sign in') + r(230, 440, 340, 330, 'uc') + t(252, 482, 'Open with', 'uh') + r(252, 512, 48, 48, 'ua', 10) + t(318, 542, 'VulnApp', 'ut') + r(252, 584, 48, 48, 'ud', 10) + t(318, 614, 'Another app', 'ut'),
    x: box(252, 236, 296, 104, ['GET /authorize', 'response_type=code', 'code_challenge: missing']) + box(252, 500, 296, 72, ['vulnauth://oauth-callback', 'code=[REDACTED]']) + box(252, 584, 296, 90, ['The same scheme', 'another package claims it', 'it would get the same code']) + node('r', 236, ['Login server', 'code is not bound'], [548, 288]) + node('l', 600, ['Android', 'cannot tell who', 'owns a scheme'], [252, 628]),
  },
  bridge: {
    ui: bar + r(230, 84, 340, 44, 'uc') + t(250, 112, 'help.lab.example', 'um') + t(252, 176, 'Help center', 'uh') + r(252, 200, 296, 130, 'ud') + r(252, 352, 250, 16, 'uc') + r(252, 380, 286, 16, 'uc') + r(252, 408, 200, 16, 'uc') + btn(456, 'Open a request'),
    x: box(252, 82, 296, 72, ['loadUrl(extra)', 'no allowlist for the host']) + box(252, 200, 296, 130, ['The document', 'chosen by the caller,', 'not by the app']) + box(252, 440, 296, 90, ['window.Android', 'Java methods in reach', 'of any page loaded here']) + node('l', 96, ['Activity extra', 'sets the address'], [252, 118]) + node('r', 446, ['App process', 'runs the method'], [548, 485]),
  },
  share: {
    ui: bar + head('Statement') + r(252, 150, 296, 210, 'uc') + [0, 1, 2, 3, 4].map((i) => r(276, 186 + i * 30, [190, 230, 160, 240, 120][i], 10, 'ud')).join('') + r(230, 430, 340, 340, 'uc') + t(252, 474, 'Share with', 'uh') + [0, 1, 2].map((i) => r(258 + i * 100, 506, 74, 74, i ? 'ud' : 'ua', 16)).join('') + ['Mail', 'Chat', 'Files'].map((n, i) => t(295 + i * 100, 606, n, 'ut', 'middle')).join(''),
    x: box(252, 150, 296, 128, ['content://\u2026.files/', 'an address made by the app', 'not exported, still open', 'to whoever holds it']) + box(252, 498, 296, 118, ['Read grant', 'goes along with the file', 'stays until it is revoked']) + node('r', 170, ['Path file', 'root-path, path=.', 'maps the whole tree'], [548, 214]) + node('l', 520, ['Receiving app', 'keeps the address'], [252, 557]),
  },
  call: {
    ui: bar + r(350, 130, 100, 100, 'uc', 50) + p('M382 196a18 18 0 0 1 36 0M400 172a11 11 0 1 0 .1 0', 'uk') + t(400, 268, 'Lab contact', 'uh', 'middle') + t(400, 298, 'Call running, 04:12', 'um', 'middle') + ['Mute', 'Keypad', 'Speaker'].map((n, i) => r(258 + i * 100, 396, 84, 74, 'uc') + t(300 + i * 100, 439, n, 'ut', 'middle')).join('') + btn(610, 'End call'),
    x: box(252, 78, 296, 54, ['Data SMS arrives', 'no inbox entry, no sound']) + box(252, 240, 296, 76, ['com.android.phone', 'calls, SMS, mobile data', 'one process for all three']) + box(252, 386, 296, 98, ['decodeWapPdu()', 'length: from the message', 'length: not checked', 'cast from long to int']) + box(252, 600, 296, 76, ['Process gone', 'the call ends', 'back in 1 to 2 seconds']) + node('r', 84, ['Mobile network', 'sends it again'], [548, 105]) + node('l', 392, ['SMS store', 'keeps the message'], [252, 435]) + node('r', 560, ['Emergency call', 'same process'], [548, 638]),
  },
  codes: {
    ui: bar + head('Authenticator') + r(252, 150, 296, 128, 'uc') + t(270, 184, 'Lab mail', 'um') + t(270, 236, '402 817', 'ux') + r(270, 256, 260, 6, 'ul') + r(270, 256, 150, 6, 'ud') + r(252, 296, 296, 128, 'uc') + t(270, 330, 'Lab cloud', 'um') + t(270, 382, '118 640', 'ux') + r(270, 402, 260, 6, 'ul') + r(270, 402, 150, 6, 'ud') + btn(604, 'Add account'),
    x: box(252, 160, 296, 98, ['402 817', 'drawn by the other app', 'under a foreign window', 'nothing is asked']) + box(252, 306, 296, 98, ['Blur on one spot', 'light and dark differ', 'the time tells which', 'repeat for the next spot']) + box(252, 590, 296, 76, ['No screenshot', 'no permission', 'only frame times']) + node('l', 150, ['Watching app', 'opens this screen'], [252, 209]) + node('r', 300, ['Graphics chip', 'compresses frames'], [548, 355]) + node('r', 560, ['Frame clock', 'any app may read'], [548, 628]),
  },
  game: {
    ui: bar + head('Beetle hunt') + r(252, 150, 296, 330, 'uc') + [[290, 200], [420, 180], [350, 270], [480, 300], [300, 380], [430, 410]].map(([a, b]) => p(`M${a} ${b}a14 18 0 1 0 .1 0M${a} ${b}v36M${a - 24} ${b + 8}l10 6M${a + 24} ${b + 8}l-10 6M${a - 24} ${b + 28}l10 -4M${a + 24} ${b + 28}l-10 -4`, 'uk')).join('') + t(252, 516, 'Score 14', 'ut') + btn(540, 'Catch it') + t(400, 640, 'Faster, three seconds left', 'um', 'middle'),
    x: box(252, 150, 296, 76, ['A second screen', 'opened by this app', 'opacity: 1 percent']) + box(252, 300, 296, 98, ['Permission prompt', 'Beetle hunt wants to', 'take pictures and', 'record video']) + box(252, 530, 296, 76, ['Allow', 'lies exactly here', 'this gets the tap']) + node('r', 140, ['Entrance animation', 'still running'], [548, 188]) + node('l', 320, ['Permissions', 'see a real tap'], [252, 349]) + node('r', 500, ['Camera', 'now allowed'], [548, 568]),
  },
  puk: {
    ui: bar + p('M388 104v-16a12 12 0 0 1 24 0v16M380 104h40v30h-40z', 'uk') + t(400, 176, 'SIM card locked', 'uh', 'middle') + t(400, 206, 'Enter the PUK of this card', 'um', 'middle') + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => r(294 + i * 28, 236, 14, 14, i < 5 ? 'ud' : 'ul', 7)).join('') + ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'OK'].map((n, i) => (n ? r(258 + (i % 3) * 100, 300 + Math.floor(i / 3) * 90, 84, 74, n === 'OK' ? 'ua' : 'uc') + t(300 + (i % 3) * 100, 345 + Math.floor(i / 3) * 90, n, 'uh', 'middle') : '')).join(''),
    x: box(252, 150, 296, 76, ['SIM PUK screen', 'on top of the stack', 'the lock lies below']) + box(252, 370, 296, 98, ['SIM is ready', 'a watcher notices and', 'takes this screen away', 'the lock is now on top']) + box(252, 560, 296, 98, ['dismiss()', 'closes the top screen', 'whichever that is now', 'here: the lock itself']) + node('l', 140, ['Lock stack', 'top one is shown'], [252, 188]) + node('l', 390, ['SIM monitor', 'runs on its own'], [252, 419]) + node('r', 560, ['Home screen', 'open'], [548, 609]),
  },
});
export const notes = {
  'sms-negative-length': { on: 'call', label: 'A running call in the lab. A round lens shows what a hidden message does to it.', spots: [
    [400, 150, 'Status bar', 'The message is meant for the system. Nothing lights up and nothing lands in the inbox.'], [400, 278, 'Running call', 'Calls, texts and mobile data live in one process. If it falls, all three are gone.'], [400, 435, 'Reader', 'The handler takes the length from the message. Nobody compares it with what really arrived.'], [410, 638, 'End call', 'The call ends without a tap. The stored message is read again at the next start.']] },
  'pixnapping': { on: 'codes', label: 'An authenticator app with lab codes. A round lens shows how another app reads it from drawing times.', spots: [
    [400, 209, 'Code', 'The code belongs to another app. That app only has to be drawn, not opened by the user.'], [400, 355, 'One spot', 'A blur on a single spot costs more or less time, depending on what is under it.'], [400, 628, 'Permission', 'There is no prompt to refuse. Measuring time is allowed for every app.']] },
  'taptrap': { on: 'game', label: 'A small game in the lab. A round lens shows the prompt that lies above it, almost invisible.', spots: [
    [410, 188, 'Playing field', 'The game has opened a second screen. Its entrance animation keeps it at one percent opacity.'], [400, 349, 'Beetles', 'The prompt covers the field. To the user, the game looks the same as before.'], [400, 568, 'Catch it', 'The button of the game sits exactly under Allow. The system sees an ordinary tap.']] },
  'lockscreen-dismiss': { on: 'puk', label: 'A phone asking for the PUK of a SIM card. A round lens shows the stack of security screens.', spots: [
    [400, 188, 'PUK screen', 'It lies above the normal lock. The system shows only the top of the stack.'], [400, 419, 'Keypad', 'When the PUK is right, a watcher removes this screen. The normal lock moves up.'], [420, 609, 'OK', 'A moment later the PUK code closes the top screen. It meant itself and hits the lock.']] },
  'creds-query': { on: 'creds', label: 'The login screen of the lab app. A round lens shows what each part sends or stores.', spots: [
    [400, 416, 'Sign in', 'The request goes to the right place, but the password sits in the address. The body stays empty.'], [170, 416, 'Error SDK', 'The error SDK records addresses. So it records the password too.'], [634, 416, 'Access logs', 'TLS protects the way there. The log at the other end still keeps the full address.'], [330, 312, 'Remember me', 'The same name and password are also written to the keychain.']] },
  'oauth-scheme': { on: 'scheme', label: 'A sign-in screen and the Android chooser. A round lens shows the request and who receives the answer.', spots: [
    [400, 288, 'Sign in', 'The login starts without a code_challenge. Nothing ties the code to the app that asked for it.'], [400, 536, 'VulnApp', 'The code comes back on a custom scheme, inside a link.'], [390, 626, 'Another app', 'A second package may claim the same scheme. Android does not check who owns it.']] },
  'jsbridge-rce': { on: 'bridge', label: 'A help page inside the lab app. A round lens shows who chose the page and what it can reach.', spots: [
    [390, 118, 'Address', 'The address comes from an extra handed to the screen. Nobody checks the host.'], [400, 264, 'Page', 'What looks like the help center is whatever document the caller picked.'], [410, 485, 'Button', 'The bridge is attached to the WebView, not to one site. Any page loaded here can call it.']] },
  'fileprovider': { on: 'share', label: 'A document and the Android share sheet. A round lens shows the address and the rights that go with it.', spots: [
    [400, 216, 'Document', 'The app turns the file into a content address. The provider is not exported, and that does not help.'], [634, 214, 'Path file', 'The path file maps the root, not one folder. The address space is far too wide.'], [390, 556, 'Share sheet', 'The read right travels with the address. No file is read in this note.']] },
};
export const spots = [
  ['balance', 330, 190, 'Balance', 'One number on screen. Under it, a request that carries a token, and the token sits in a readable file.'],
  ['offer', 392, 273, 'Offer banner', 'A tap for the user. Under it, a link that decides which page opens next to a JavaScript bridge.'],
  ['cards', 400, 403, 'Card list', 'Two rows of text. Under them, a database query that takes its value straight from a link.'],
  ['scan', 290, 538, 'Bill scanner', 'A camera icon. Under it, native code that trusts the size it is told.'],
  ['send', 408, 631, 'Send button', 'A fingerprint prompt. Under it, no key, so the prompt only looks like a lock.'],
  ['bell', 516, 112, 'Notification bell', 'A red dot. Under it, a push message that can open a screen with no tap.'],
];
// tag, text, lens position, 1 = the plan moves, module names
export const steps = [
  ['Read the package', 'Nothing runs yet. The file alone shows how the app is built and where it can be entered.', 'icon', [
    ['Map', 'Kotlin app, nine native libraries', 400, 372, 0, 'kotlin_names'], ['Map', 'Seven doors open to other apps', 300, 330, 0, 'surface_census'], ['Map', 'One custom link scheme, labwallet', 240, 250, 0, 'deeplink_fuzzer'], ['Native', 'One library handles files from outside', 610, 500, 0, 'native_risk']]],
  ['Build the lab copy', 'The agent goes into a copy made for testing. The phone stays stock, without root.', 'icon', [
    ['Patch', 'Six split files merged into one app', 400, 340], ['Patch', 'Agent placed, app code untouched', 400, 400], ['Patch', 'Signed, then alignment checked again', 330, 420]]],
  ['Get the plan', 'The app opens and stops at its first screen. The plan is written before it moves on.', 'wait', [
    ['Plan', 'Critical: login returns on a scheme others can use', 400, 350, 0, 'pkce_probe'], ['Plan', 'High: links, the open provider, stored tokens', 600, 270, 0, 'dl_params, provider_sqli, token_dumper'], ['Plan', 'Dropped: checks for React Native and Flutter', 400, 350, 0, 'rn_surface, rn_js_agent']]],
  ['Sign in', 'You use the app like anyone would. The agent writes down what each tap sets in motion.', 'login', [
    ['Traffic', 'POST /v1/login, answered with 200', 420, 327, 0, 'request_interceptor'], ['Traffic', 'The host can be read without a proxy', 640, 327, 0, 'nsc_map'], ['Login', 'LabID returns a code on labwallet://auth', 400, 420, 0, 'command_center'], ['Raised', 'PKCE check is now critical: the code can be caught', 262, 424, 1, 'pkce_probe']]],
  ['Open the home screen', 'The first screen after login says the most about where the session lives.', 'home', [
    ['Storage', 'Token written to a preferences file', 230, 160, 0, 'token_dumper'], ['Raised', 'Token storage is now critical: it is plain text', 270, 176, 1, 'token_dumper'], ['Traffic', 'The same token goes out with the next request', 480, 184, 0, 'request_interceptor']]],
  ['Follow a link', 'A link from outside carries a marked value. If the mark turns up in the page, the path is real.', 'web', [
    ['Link', 'labwallet://offers sent with canary 7f3a', 240, 230, 0, 'deeplink_fuzzer'], ['Page', 'The host check only looks at the ending', 400, 112, 0, 'webview_allowlist'], ['Verified', 'Canary 7f3a loaded as a page', 390, 226, 1, 'chain_pilot'], ['Raised', 'Bridge check is now high: this page can call it', 420, 457, 1, 'webview_bridge_deep']]],
  ['Scan a bill', 'The scanner hands a photo to native code. That is the library the map had marked.', 'scan', [
    ['Native', 'Photo bytes enter decode()', 560, 280, 0, 'native_tracer'], ['Native', 'The length is used as given', 400, 295, 0, 'native_overflow'], ['Raised', 'Native check is now critical: outside data got in', 340, 330, 1, 'native_surface']]],
  ['Look for gaps', 'The session also keeps the list of what nobody touched.', 'home', [
    ['Gaps', 'Six of seven doors were reached', 400, 403, 0, 'coverage'], ['Gaps', 'Left: the screen a push message opens', 516, 112, 0, 'push_surface'], ['Gaps', 'The next step is printed, not sent', 516, 112, 0, 'coverage']]],
  ['Write it down', 'Verified and unproven findings are kept apart. The evidence stays with you.', 'done', [
    ['Report', 'Two findings verified, with evidence', 400, 227], ['Report', 'Two candidates left to confirm by hand', 400, 395], ['Report', 'Compared with the last session: one is new', 640, 240]]],
];
// ui on top, x-ray under a round clip that follows the lens
export function stage({ id, on, x, y, label, h = 420 }) {
  const g = (k, w) => `<g data-s="${k}"${on.includes(k) && k === on[0] ? '' : ' style="display:none"'}>${screens[k][w]}</g>`;
  const ticks = Array.from({ length: 48 }, (_, i) => { const a = i * Math.PI / 24, q = i % 12 ? (i % 4 ? 5 : 9) : 18, c = Math.cos(a), s = Math.sin(a); return `M${(c * 178).toFixed(1)} ${(s * 178).toFixed(1)}L${(c * (178 + q)).toFixed(1)} ${(s * (178 + q)).toFixed(1)}`; }).join('');
  return `<svg class="lens" data-lens data-vh="${h}" viewBox="0 0 800 800" role="img" aria-label="${label}">
<defs><clipPath id="${id}-c"><circle data-clip cx="${x}" cy="${y}" r="166"/></clipPath><clipPath id="${id}-p"><rect x="230" y="30" width="340" height="740" rx="34"/></clipPath></defs>
${r(219, 19, 362, 762, 'pb', 46)}${r(230, 30, 340, 740, 'ps', 34)}${r(581, 190, 4, 74, 'pk')}${r(215, 170, 4, 44, 'pk')}${r(215, 226, 4, 44, 'pk')}
<g clip-path="url(#${id}-p)">${on.map((k) => g(k, 'ui')).join('')}</g>${r(330, 748, 140, 5, 'ud', 3)}
<g clip-path="url(#${id}-c)"><rect width="1600" height="1600" x="-400" y="-400" class="xg"/>${HEX}${r(219, 19, 362, 762, 'xp', 46)}${r(230, 30, 340, 740, 'xp', 34)}${on.map((k) => g(k, 'x')).join('')}</g>
<g data-ring transform="translate(${x} ${y})"><circle r="177" class="lo"/><circle r="170" class="lr"/><path d="${ticks}" class="lt"/></g></svg>`;
}
