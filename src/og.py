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
    jobs = [('default', 'Yunus Emre Öztaş', 'Security research, writeups and tools', 'wpsniper')] + [(c['slug'], 'AndroScope' if c['slug'] == 'androscope' else c['h1'], 'Rootless Android pentest framework' if c['slug'] == 'androscope' else c['cve'] or 'Writeup by Yunus Emre Öztaş', c['slug']) for c in cases]
    for name, t, s, m in jobs:
        tmp.write_text(card(t, s, (root / f'assets/t/carbon/maps/{m}.png').as_uri())); pg.goto(tmp.as_uri()); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(120)
        pg.screenshot(path=str(out / f'{name}.png'))
    # AndroScope gets its phone and lens instead of a byte map
    svg = (root / 'androscope.html').read_text().split('<div class="as-s">')[1].split('</svg>')[0] + '</svg>'
    tmp.write_text(card('AndroScope', 'Rootless Android pentest framework', '').replace('</style>', '.lens{position:absolute;right:-70px;top:-16px;width:720px;height:auto;max-height:none}.r{display:none}p{max-width:440px}</style>', 1) + svg); pg.goto(tmp.as_uri()); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(300); pg.screenshot(path=str(out / 'androscope.png'))
    pg.set_viewport_size({'width': 180, 'height': 180})
    tmp.write_text('<body style="margin:0"><img style="display:block;width:180px" src="' + (root / 'assets/img/icon.svg').as_uri() + '">'); pg.goto(tmp.as_uri()); pg.screenshot(path=str(root / 'assets/img/icon-180.png')); tmp.unlink(); b.close()
