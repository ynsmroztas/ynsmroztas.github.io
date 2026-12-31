# Rasterises the lion mark to a 64x64 grid for the covers: 0 ground, 1 lion, 2 eyes. Needs playwright.
import json, pathlib
from playwright.sync_api import sync_playwright
src = pathlib.Path(__file__).resolve().parent
L = json.loads((src / 'lion.json').read_text())
JS = '''([L,N])=>{const vb=L.viewBox.split(' ').map(Number),S=12,m=(d)=>{const c=document.createElement('canvas');c.width=c.height=N*S;const g=c.getContext('2d'),k=N*S*.92/Math.max(vb[2],vb[3]);g.translate(N*S/2-(vb[0]+vb[2]/2)*k,N*S/2-(vb[1]+vb[3]/2)*k);g.scale(k,k);g.fill(new Path2D(d));const p=g.getImageData(0,0,N*S,N*S).data,o=new Float32Array(N*N);for(let y=0;y<N*S;y++)for(let x=0;x<N*S;x++)o[((y/S)|0)*N+((x/S)|0)]+=p[(y*N*S+x)*4+3]/255/S/S;return o},b=m(L.body),e=m(L.eyes);let s='';for(let i=0;i<N*N;i++)s+=e[i]>.25?2:b[i]>.37?1:0;return s}'''
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); s = g.evaluate(JS, [L, 64]); b.close()
(src / 'lion-mask.json').write_text(json.dumps({'n': 64, 'cells': s}))
