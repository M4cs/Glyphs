"""Verify the 85-subject Harbor UI, exact native font frames and legacy URLs.

From a checkout, run python source/press/qa/harbor85.py --kit.
Pass --url https://glyphs.maxbridgland.com to test the deployed version.
Use --reference path/to/frames.npy for all 340 numerical reference frames.
"""
import argparse
from contextlib import nullcontext
from hashlib import sha256
from io import BytesIO
import json
import os
from pathlib import Path
import tempfile
from urllib.parse import parse_qs, urlsplit, unquote
import zipfile

from PIL import Image
from playwright.sync_api import sync_playwright
from browser import assertFit, local

PRESS = Path(__file__).resolve().parents[1]
SITE = PRESS.parents[1] / 'site'
EDITION = SITE / 'neuron/harbor'
RELEASE = json.loads((PRESS/'showcase/art/latent-release.json').read_bytes())['harbor']
PICKS = RELEASE['picks']
LINES = (EDITION/'inputs.txt').read_text('ascii').splitlines()
PUBLIC = 'https://glyphs.maxbridgland.com'
ERRORS = []


def page(browser, scripts=False, width=1440):
    pg = browser.new_page(java_script_enabled=scripts, viewport={'width':width, 'height':1000})
    pg.set_default_timeout(16000)
    pg.set_default_navigation_timeout(95000)
    pg.on('pageerror', lambda e: ERRORS.append(str(e)[:190]))
    pg.on('console', lambda m: ERRORS.append(m.text[:180]) if m.type=='error' and 'favicon.ico' not in m.text else None)
    if scripts:
        # No access to the system clipboard.
        pg.add_init_script("""Object.defineProperty(navigator,'clipboard',{value:{
          writeText:async s=>{window.testCopy=s}
        }})""")
    return pg


def visit(pg, url):
    pg.goto(url, wait_until='load')
    pg.evaluate('document.fonts.ready.then(()=>true)')
    assert assertFit(pg), url
    return pg


def wait(pg, expression):
    # Poll through DevTools. Keep the page's no-eval content policy intact.
    for _ in range(100):
        if pg.evaluate(expression):
            return
        pg.wait_for_timeout(80)
    raise AssertionError(expression)


def check_widths(pg, extra=''):
    for width in (320, 375, 390, 430, 481, 768, 864, 900, 1024, 1230, 1440):
        pg.set_viewport_size({'width':width, 'height':1000})
        assert assertFit(pg), (pg.url, width)
        if extra:
            assert pg.locator(extra).count()==1, (extra, width)


def query(href):
    return parse_qs(urlsplit(href).fragment, strict_parsing=True)


def sample(pg):
    assert pg.locator('.print:visible').count()==1
    canvas = pg.locator('.viewport:visible')
    # A fractional CSS origin can add a partial row to a locator screenshot.
    canvas.scroll_into_view_if_needed()
    box = canvas.bounding_box()
    width,height = round(box['width']),round(box['height'])
    assert (width,height) in [(768,512), (384,256)], box
    x,y = round(box['x']),round(box['y'])
    frame = Image.open(BytesIO(pg.screenshot(animations='disabled'))).convert('RGB')
    frame = frame.crop((x,y,x+width,y+height))
    return frame.resize((192,128), Image.Resampling.NEAREST).tobytes()


def exact(pg, i, step=16, reference=None):
    actual = sample(pg)
    if reference is not None:
        expected = reference[i,step].tobytes()
    else:
        name = PICKS[i]['file'] if step==16 else f'pass-{i}-{step}.png'
        expected = Image.open(EDITION/name).convert('RGB').tobytes()
    assert actual==expected, (i, step, sha256(actual).hexdigest(), sha256(expected).hexdigest())
    if step==16:
        assert sha256(actual).hexdigest()==PICKS[i]['pixels']


def gallery(browser, root):
    pg = page(browser)
    fonts = []
    pg.on('request',lambda r: fonts.append(urlsplit(r.url).path.rsplit('/',1)[-1]) if r.resource_type=='font' else None)
    visit(pg, root)
    assert pg.locator('script, iframe, canvas').count()==0
    check_widths(pg, '.open-line:visible')
    urls = []
    for i,r in enumerate(PICKS[:6]):
        pg.locator(f'#hb{i}').check()
        link = pg.locator('.open-line:visible').get_attribute('href')
        assert urlsplit(link).path=='neuron/harbor/' and link==pg.locator('.hb-picture:visible').get_attribute('href')
        assert query(link)==dict(v=['85'],prompt=[r['prompt']],seed=[str(r['seed'])])
        urls.append(root+link)
        for n in (0,4,8,12,16):
            pg.locator(f'#hbpass{n}').check()
            current = pg.locator('img.capture:visible')
            assert current.count()==1
            assert current.get_attribute('src')=='neuron/harbor/'+(r['file'] if n==16 else f'pass-{i}-{n}.png')
            wait(pg,"() => Array.from(document.querySelectorAll('.hb-picture img')).some(i => i.offsetWidth && i.naturalWidth==192)")
        pg.locator('#hbtext').check()
        assert pg.locator('.hb-source:visible').text_content()==LINES[i]
        assert not pg.locator('.hb-picture:visible').count()
        pg.locator('#hbtext').uncheck()
    assert not set(fonts)-{'grotesk.woff2','mono.woff2','Slipstream.woff2'},fonts
    pg.locator('.xl-gate > summary').click()
    pg.evaluate('document.fonts.ready.then(()=>true)')
    assert 'Neuron-XL.woff2' in fonts and pg.locator('.specimen .field pre:visible').count()==1, fonts
    check_widths(pg)
    pg.close()
    print('Six live links, 30 captures and all text reveals. No inference font before XL opt-in.', flush=True)
    return urls


def proof(browser, prefix, reference, kit=False):
    pg = visit(page(browser), prefix+'proof.html')
    assert not pg.locator('script,canvas,iframe').count()
    assert pg.locator('img.capture[loading=lazy][decoding=async]').count()==len(PICKS)
    check_widths(pg, '.print:visible')
    seen = 0
    for i in range(len(PICKS)):
        pg.locator(f'#q{i}').check()
        assert pg.locator('.print:visible').text_content()==LINES[i]
        assert pg.locator('.window .meter:visible a').get_attribute('href')==f'inputs/p{i}.txt'
        stages = range(17) if reference is not None and not kit else (0,4,8,12,16) if i<6 else [16]
        for n in stages:
            pg.locator(f'#s{n}').check()
            exact(pg,i,n,reference)
            seen+=1
    pg.locator('#raw').check()
    assert pg.locator('.print:visible').text_content()==LINES[-1]
    assert 'Wide' not in pg.locator('.print:visible').evaluate('e=>getComputedStyle(e).fontFamily')
    pg.locator('#raw').uncheck()
    pg.set_viewport_size({'width':390,'height':950})
    exact(pg,len(PICKS)-1)
    visit(pg,prefix+'one.html')
    assert not pg.locator('script,canvas,iframe').count()
    first = pg.locator('pre:visible').text_content()
    assert first==LINES[0]
    pg.locator('label[for=a]').click()
    second = pg.locator('pre:visible').text_content()
    assert len(first)==len(second) and [(u,v) for u,v in zip(first,second) if u!=v]==[('Q','A')]
    pg.locator('label[for=read]').click()
    assert pg.locator('pre:visible').text_content()==second
    visit(pg,prefix+'index.html')
    assert not pg.locator('#editor:visible,#replay:visible,.examples:visible').count()
    exact(pg,0)
    pg.close()
    print(('Offline' if kit else 'Web'), seen,'native frames, narrow layout, text and one character passed without page scripts.',flush=True)


def editor(browser, prefix, urls=()):
    pg = visit(page(browser,True),prefix+'index.html')
    inp = pg.locator('#prompt')
    seed = pg.locator('#seed')
    line = pg.locator('#ink')
    assert pg.locator('#livePreview').is_checked()
    assert pg.locator('[data-subject]').count()==85
    assert pg.locator('.print').count()==1 and pg.locator('.examples .print').count()==0
    assert pg.locator('img.capture[loading=lazy][decoding=async]').count()==len(PICKS)
    check_widths(pg, '#ink')
    for i,url in enumerate(urls):
        visit(pg,url)
        assert inp.input_value()==PICKS[i]['prompt'] and seed.input_value()==str(PICKS[i]['seed'])
        assert line.text_content()==LINES[i]
        exact(pg,i)
    for i in range(len(PICKS)):
        pg.locator(f'[data-choice="{i}"]').click()
        assert line.text_content()==LINES[i]
        assert pg.locator('[data-choice][aria-pressed=true]').count()==1
        exact(pg,i)
    pg.locator('[data-choice="0"]').click()
    before = sample(pg)
    pg.locator('#flip').click()
    assert seed.input_value()=='8' and before!=sample(pg)
    # Check the actual button from both ends of the unsigned seed range.
    # Only seed input is prepared by this control. The font chooses the layout.
    for start in (0,4294967295):
        cycle = pg.evaluate("""start => {
          const seed = document.getElementById('seed'), flip = document.getElementById('flip')
          const line = document.getElementById('ink')
          const spec = JSON.parse(document.getElementById('metadata').textContent)
          seed.value = String(start)
          const states = []
          for (let i=0;i<64;i++) {
            flip.click()
            const tape = line.textContent.split('|')[1]
            states.push([Number(seed.value),spec.alphabet.indexOf(tape[3])>>>4])
          }
          return states
        }""",start)
        assert cycle[-1][0]==start and all((s & ~95)==(start & ~95) for s,_ in cycle)
        assert len({(s & 31,c) for s,c in cycle})==64
        assert all(c!=cycle[i-1][1] for i,(_,c) in enumerate(cycle))
        for slots in (4,16):
            assert len({(s % slots,c) for s,c in cycle[:2*slots]})==2*slots
    pg.locator('[data-choice="0"]').click()
    pg.locator('#flip').click()
    pg.locator('#next').click()
    assert seed.input_value()=='9'
    pg.locator('#prev').click()
    assert seed.input_value()=='8'
    pg.locator('#replay').click()
    wait(pg,"document.getElementById('replay').textContent==='Pause'")
    inp.fill('AN orange fish!')
    wait(pg,"document.getElementById('current').textContent==='an orange fish'")
    assert pg.locator('#replay').text_content()=='Replay'
    assert line.text_content()==LINES[7] and pg.locator('#s16').is_checked()
    pg.locator('#share').click()
    wait(pg,"window.testCopy?.includes('#v=85')")
    copied = pg.evaluate('window.testCopy')
    assert query(copied)==dict(v=['85'],prompt=['an orange fish'],seed=['8'])
    if prefix.startswith('file:'):
        assert copied.startswith(PUBLIC+'/neuron/harbor/')
    else:
        pg.locator('[data-choice="4"]').click()
        visit(pg,copied)
        assert line.text_content()==LINES[7]
    pg.locator('#copy').click()
    wait(pg,'window.testCopy===document.getElementById("ink").textContent')
    assert unquote(pg.locator('#save').get_attribute('href').split(',',1)[1])==LINES[7]
    pg.locator('#raw').check()
    assert line.text_content()==LINES[7]
    pg.locator('#raw').uncheck()
    pg.locator('#livePreview').uncheck()
    inp.fill(PICKS[1]['prompt'])
    pg.wait_for_timeout(440)
    assert line.text_content()==LINES[7]
    inp.press('Enter')
    assert line.text_content()==LINES[1]
    pg.locator('#livePreview').check()
    inp.dispatch_event('compositionstart')
    inp.fill('a fox in snow')
    pg.wait_for_timeout(440)
    assert line.text_content()==LINES[1]
    inp.dispatch_event('compositionend')
    wait(pg,"document.getElementById('current').textContent==='a fox in snow'")
    assert line.text_content()==LINES[6]
    inp.fill('xyzunknown')
    pg.wait_for_selector('#feedback.bad')
    assert line.text_content()==LINES[6]
    pg.locator('a[href="#vocabulary"]').click()
    pg.locator('#filter').fill('pelican')
    assert pg.locator('[data-subject]:visible').count()==1
    pg.locator('[data-subject]:visible').click()
    assert line.text_content().startswith('a pelican|')
    if urls:
        # This immediately changes documents. Wait for the final origin before inspecting it.
        pg.goto(prefix+'#prompt=a+dog&seed=13',wait_until='commit')
        pg.wait_for_url('**/harbor-19/#prompt=a+dog&seed=13')
        pg.evaluate('document.fonts.ready.then(()=>true)')
        old=(SITE/'neuron/harbor-19/inputs.txt').read_text('ascii').splitlines()[0]
        assert pg.locator('#art').text_content()==old
    pg.close()
    print('Editor, exact samples, controls, share, live typing, IME, invalid input and subject search passed.',flush=True)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--kit',action='store_true')
    parser.add_argument('--reference',type=Path)
    parser.add_argument('--url',choices=[PUBLIC,'https://glyphs-production.up.railway.app'])
    options=parser.parse_args()
    reference=None
    if options.reference:
        import numpy
        reference=numpy.load(options.reference,allow_pickle=False)
        assert reference.shape==(20,17,128,192,3)
    for line,record in zip(LINES,PICKS):
        assert sha256(line.encode('ascii')).hexdigest()==record['line']
    server=nullcontext(options.url+'/') if options.url else local(SITE)
    with server as root,sync_playwright() as pw:
        browser=pw.chromium.launch(channel=os.environ.get('QA_BROWSER','chrome'),headless=True,
                                   ignore_default_args=['--no-sandbox'],args=['--disable-extensions'])
        try:
            urls=gallery(browser, root)
            address=root+'neuron/harbor/'
            proof(browser,address,reference)
            editor(browser,address,urls)
            if options.kit:
                with tempfile.TemporaryDirectory(prefix='harbor-85-') as folder:
                    dest=Path(folder).resolve()
                    with zipfile.ZipFile(EDITION/'Neuron-Harbor.zip') as z:
                        assert all((dest/name).resolve().is_relative_to(dest)for name in z.namelist())
                        z.extractall(dest)
                    assert sha256((dest/'Neuron-Harbor.ttf').read_bytes()).hexdigest()==RELEASE['ttf']
                    for row in (dest/'SHA256SUMS.txt').read_text('ascii').splitlines():
                        digest,key=row.split('  ',1)
                        assert sha256((dest/key).read_bytes()).hexdigest()==digest
                    proof(browser,dest.as_uri()+'/',reference,True)
                    editor(browser,dest.as_uri()+'/')
        finally:
            browser.close()
    assert not ERRORS,ERRORS[:3]
    print('Harbor 85 passed.')


if __name__=='__main__':
    main()
