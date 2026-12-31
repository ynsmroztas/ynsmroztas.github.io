# Renders the share images in assets/og/ and the touch icon. Needs: pip install playwright && playwright install chromium
import json, html, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
cases = json.loads((root / 'src/cases.json').read_text())
out = root / 'assets/og'; out.mkdir(exist_ok=True)
CSS = (root / 'assets/css/main.css').read_text().replace('../fonts/', (root / 'assets/fonts').as_uri() + '/').replace('overflow-x:hidden', '')
def card(title, sub, img):
    size = 64 if len(title) < 24 else 54 if len(title) < 36 else 46
    return f'''<style>{CSS}
    body{{width:1200px;height:630px;display:grid;grid-template-columns:1fr 600px;gap:0}}
    .l{{padding:60px 30px 56px 60px;display:flex;flex-direction:column}} h1{{font-size:{size}px;margin-top:auto}}
    .b{{display:flex;align-items:center;gap:22px;font:800 40px/1 var(--mono);font-stretch:85%;letter-spacing:-.06em}} .b img{{width:104px}}
    p{{font-size:30px;color:var(--mute);margin-top:22px}} .r{{height:600px;width:600px;margin:15px 0 0 -15px;image-rendering:pixelated}}</style>
    <div class="l"><span class="b"><img src="{(root / "assets/t/carbon/img/lion.svg").as_uri()}"> mitsec</span><h1>{html.escape(title)}</h1><p>{html.escape(sub)}</p></div><img class="r" src="{img}">'''
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1200, 'height': 630}); tmp = root / '.og.html'
    jobs = [('default', 'Yunus Emre Öztaş', 'Security research, writeups and tools', 'wpsniper')] + [(c['slug'], 'AndroScope' if c['slug'] == 'androscope' else c['h1'], 'Rootless Android pentest framework' if c['slug'] == 'androscope' else c['cve'] or ('Research by ' + c['credit'] if c.get('credit') else 'Writeup by Yunus Emre Öztaş'), c['slug']) for c in cases]
    for name, t, s, m in jobs:
        tmp.write_text(card(t, s, (root / f'assets/t/carbon/maps/{m}.png').as_uri())); pg.goto(tmp.as_uri()); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(120)
        pg.screenshot(path=str(out / f'{name}.png'))
    # AndroScope gets its phone and lens instead of a byte map
    svg = (root / 'androscope.html').read_text().split('<div class="as-s">')[1].split('</svg>')[0] + '</svg>'
    tmp.write_text(card('AndroScope', 'Rootless Android pentest framework', '').replace('</style>', '.lens{position:absolute;right:-70px;top:-16px;width:720px;height:auto;max-height:none}.r{display:none}p{max-width:440px}</style>', 1) + svg); pg.goto(tmp.as_uri()); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(300); pg.screenshot(path=str(out / 'androscope.png'))
    fork = '<svg viewBox="0 0 520 420" style="position:absolute;right:40px;top:120px;width:540px" font-family="Hanken Grotesk" font-weight="700" font-size="34"><g fill="none" stroke="#F4F4F4" stroke-width="7"><path d="M20 210H120V80H260"/><path d="M20 210H260" stroke="#FF4B3E" stroke-width="11"/><path d="M120 210V340H260" stroke="#3A3A3C" stroke-width="4"/></g><rect x="4" y="192" width="36" height="36" fill="#F4F4F4"/><rect x="250" y="66" width="28" height="28" fill="#F4F4F4"/><rect x="250" y="196" width="28" height="28" fill="#FF4B3E"/><rect x="250" y="326" width="28" height="28" fill="#3A3A3C"/><text x="300" y="92" fill="#F4F4F4">Your app</text><text x="300" y="222" fill="#F4F4F4">Another app</text><text x="300" y="352" fill="#6A6A6C">Browser</text></svg>'
    tmp.write_text(card('Who gets your deep links?', 'A manifest check that runs in your browser', '').replace('</style>', '.r{display:none}</style>', 1) + fork); pg.goto(tmp.as_uri()); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(300); pg.screenshot(path=str(out / 'link-check.png'))
    pg.set_viewport_size({'width': 180, 'height': 180})
    tmp.write_text('<body style="margin:0"><img style="display:block;width:180px" src="' + (root / 'assets/img/icon.svg').as_uri() + '">'); pg.goto(tmp.as_uri()); pg.screenshot(path=str(root / 'assets/img/icon-180.png')); tmp.unlink(); b.close()
