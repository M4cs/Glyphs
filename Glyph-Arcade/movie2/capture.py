"""Render the actual browser text element. The trailer has 30 game steps
per second and a 60 fps font picker reveal. Duplicate frames refer to
the same lossless PNG, so the game never gets interpolated."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import time,json,sys
film=Path(__file__).resolve().parent
target=film/'frames'
target.mkdir(exist_ok=True)
stills=[0,32,330,486,662,730,902,1154,1340,1394,1628,1744,1842,1974,2116,2180,2198,2240,2260,2280,2316,2370,2419,2510,2628,2665,2710,2751,2846]
def indices():
    for f in range(3000):
        if f<2280: yield f//2*2
        elif f>2850:yield 2850
        elif 2690<=f<2741:yield 2690
        elif 2741<=f<2762:yield 2741
        else:yield f
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--disable-extensions'],ignore_default_args=['--no-sandbox'])
    page=b.new_page(viewport=dict(width=1920,height=1080))
    page.on('console',lambda msg:print(msg.text[:200]))
    page.on('pageerror',lambda err:print('Page error',err))
    page.goto((film/'stage.html').as_uri())
    page.evaluate('movie.ready')
    mode=sys.argv[1] if len(sys.argv)>1 else 'proof'
    todo=stills if mode=='proof' else sorted(set(indices()))
    t=time.monotonic()
    for n,f in enumerate(todo):
        fname=target/f'{f:04}.png'
        if mode=='titles' and f<2280:continue
        if mode=='compare' and f>2280:break
        if mode=='resume' and fname.exists():continue
        state=page.evaluate('(f)=>movie.frame(f)',f)
        assert state['n']==1141+(2685<=f<2741)
        if f<2280:assert state['at']==f//2
        if n%90==0:print(n,'/',len(todo),f,round(time.monotonic()-t,1),'s',flush=True)
        if mode=='proof' and state['raw']:
            print('mono box',page.locator('.pr-screen').evaluate('(el)=>[el.offsetWidth,el.scrollWidth,el.clientHeight,el.scrollHeight]'))
        if mode=='compare':
            current=page.screenshot()
            if current!=fname.read_bytes():
                from io import BytesIO
                from PIL import Image,ImageChops
                assert not ImageChops.difference(Image.open(BytesIO(current)),Image.open(fname)).getbbox(),f
        else:
            page.screenshot(path=str(fname))
    b.close()
(film/'timeline.json').write_text(json.dumps(list(indices())))
print('Complete',round(time.monotonic()-t,1))
