# Tints the photos for each theme into assets/t/<theme>/img/. Run after changing src/themes.mjs. Needs Pillow and numpy.
import json, pathlib, subprocess
import numpy as np
from PIL import Image
root = pathlib.Path(__file__).resolve().parent.parent
stops = [[6, 10, 42], [13, 21, 82], [35, 66, 190], [84, 230, 255], [245, 252, 255]]; xs = [0, .12, .35, .62, 1]
ramps = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"import {{themes}} from '{(root / 'src/themes.mjs').as_uri()}'; console.log(JSON.stringify(Object.fromEntries(Object.entries(themes).map(([n,t])=>[n,{json.dumps(stops)}.map(t.map)]))))"]))
for name, ramp in ramps.items():
    out = root / f'assets/t/{name}/img'; out.mkdir(parents=True, exist_ok=True); r = np.array(ramp) / 255
    for n in ('hud', 'pipeline', 'surface'):
        im = Image.open(root / f'src/img/{n}.jpg').convert('RGB'); L = (np.asarray(im) / 255 @ np.array([.3, .55, .15]) * 1.15).clip(0, 1)
        px = np.stack([np.interp(L, xs, r[:, i]) for i in range(3)], -1)
        Image.fromarray((px * 255).astype('uint8')).save(out / f'{n}.webp', quality=82)
