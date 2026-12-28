"""Type into the original live editors. Only one page is open at a time."""
import argparse, hashlib, os, tempfile, time, zipfile
from pathlib import Path
from contextlib import nullcontext
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import sync_playwright
from browser import local, assertFit
SITE = Path(__file__).resolve().parents[3] / 'site'
DESIGNS = {'xl':'', 'ultra':'ultra/', 'max':'max/', 'harbor-19':'harbor-19/', 'trail':'trail/'}
KITS = {'harbor-19':'Neuron-Harbor.zip', 'trail':'Neuron-Trail.zip'}


def share_live(page, url):
    """Copy a live result without pressing Generate, change the seed and restore the full line."""
    rendered = page.locator('#art').text_content()
    page.locator('#link').click()
    link = page.evaluate('window.testCopy')
    assert link and link.startswith(url+'#prompt='), link
    assert parse_qs(urlsplit(link).fragment)==dict(prompt=['a cat'],seed=['1234']), link
    page.locator('#next').click()
    assert page.locator('#art').text_content()!=rendered
    page.goto(link, wait_until='load')
    page.wait_for_function('s=>document.getElementById("art").textContent===s',arg=rendered)
    assert page.input_value('#prompt')=='a cat' and page.input_value('#seed')=='1234'
    assert page.locator('#livePreview').is_checked()


def trial(browser, key, url, width, snapshots):
    page = browser.new_page(viewport={'width': width, 'height': 905}, reduced_motion='reduce')
    page.set_default_timeout(12000)
    faults = []
    page.on('pageerror', lambda error: faults.append(str(error)))
    share = key in KITS and not url.startswith('file:')
    if share:
        # Capture the proposed URL without touching the system clipboard.
        page.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{window.testCopy=s}}})")
    try:
        page.goto(url, wait_until='load', timeout=85000)
        page.evaluate('document.fonts.ready.then(()=>true)')
        lab = key in ('xl','ultra','max')
        prompt, seed, live = [page.locator('#'+s) for s in ('prompt','seed','livePreview')]
        output = page.locator('#art')
        def line():
            return output.text_content()
        def edits():
            return page.evaluate('window.liveEdits')
        def wait(term):
            page.wait_for_function("s=>document.getElementById('art').textContent.startsWith(s)",arg=term)
        def settled():
            if lab:
                page.locator('#stage[aria-busy="false"]').wait_for(state='attached',timeout=50000)
            page.evaluate('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')
        settled()
        assert live.is_checked() and live.is_visible()
        assertFit(page)
        initial = line()
        assert '|' in initial
        picture = page.locator('#stage' if lab else '#screen')
        before = picture.screenshot()
        page.evaluate("""() => {
          window.liveEdits=0
          new MutationObserver(rows=>window.liveEdits+=rows.length)
          .observe(document.getElementById('art'), {subtree:true,childList:true,characterData:true})
        }""")
        # Dispatch the entire burst as one task. Selection and capitalization
        # must survive trimming; the TTF sees the canonical input format.
        prompt.focus()
        t=time.perf_counter()
        prompt.evaluate("""e=>{
          for(const v of ['a dog','a red panda','a cat ']){
            e.value=v; e.dispatchEvent(new InputEvent('input',{bubbles:true}))
          }
          e.setSelectionRange(2,2)
        }""")
        wait('a cat')
        settled()
        elapsed = round(1000*(time.perf_counter()-t))
        assert edits()==1, (edits(),line()[:36])
        assert prompt.evaluate("e=>document.activeElement===e && e.selectionStart===2 && e.value==='a cat '")
        assert initial.split('|')[1]==line().split('|')[1]
        control = page.locator('#seek' if lab else '#stage')
        assert control.input_value()==control.get_attribute('max') or lab and page.locator('#count').inner_text()=='16 / 16'
        assert picture.screenshot()!=before
        if snapshots:
            prompt.scroll_into_view_if_needed()
            page.screenshot(path=snapshots / f'{key}-{width}.png')
        if lab:
            prompt.press('Escape')
            settled()
            assert initial==line()
        # No picture from an empty, unsupported, or half-composed prompt.
        old=line()
        for words in ('','qzxvblorp'):
            prompt.fill(words)
            page.wait_for_timeout(490)
            assert line()==old,('invalid input',words,line()[:32])
        prompt.dispatch_event('compositionstart')
        prompt.fill('a dog')
        page.wait_for_timeout(470)
        assert line()==old
        prompt.dispatch_event('compositionend')
        wait('a dog')
        settled()
        old=line()
        seed.fill('1234')
        page.wait_for_function('old=>document.getElementById("art").textContent!==old',arg=old)
        settled()
        assert seed.input_value()=='1234' and line().startswith('a dog')
        old=line()
        live.uncheck()
        prompt.fill('a cat')
        page.wait_for_timeout(470)
        assert old==line()
        prompt.press('Enter')
        wait('a cat')
        settled()
        prompt.fill('a dog')
        live.check()
        wait('a dog')
        settled()
        page.locator('#play' if lab else '#replay').click()
        prompt.fill('a cat')
        wait('a cat')
        settled()
        page.wait_for_timeout(400)
        assert control.input_value()==control.get_attribute('max') or lab and page.locator('#count').inner_text()=='16 / 16'
        if share:
            share_live(page, url)
        assertFit(page)
        assert not faults, faults
        print('OK',key,width, 'file' if url.startswith('file:') else 'web', elapsed,'ms burst to frame',flush=True)
    except Exception:
        print('Failure',key,width,faults,flush=True)
        if snapshots:page.screenshot(path=snapshots/f'failure-{key}-{width}.png')
        raise
    finally:
        page.close()


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--editions',nargs='+',choices=list(DESIGNS),default=list(DESIGNS),
                        type=lambda key: 'harbor-19' if key=='harbor' else key,
                        help='The old harbor argument selects harbor-19. Harbor 85 has separate QA.')
    parser.add_argument('--widths',type=int,nargs='+',default=[1440,390])
    parser.add_argument('--zips',action='store_true')
    parser.add_argument('--pictures',type=Path)
    parser.add_argument('--url',choices=['https://glyphs.maxbridgland.com','https://glyphs-production.up.railway.app'])
    a=parser.parse_args()
    if a.pictures:a.pictures.mkdir(exist_ok=True,parents=True)
    source=nullcontext(a.url+'/') if a.url else local(SITE)
    with source as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=os.getenv('QA_BROWSER','chrome'), headless=True,
                                    ignore_default_args=['--no-sandbox'],args=['--disable-extensions','--disable-background-networking'])
        try:
            for key in dict.fromkeys(a.editions):
                for width in a.widths:
                    trial(browser,key,origin+'neuron/'+DESIGNS[key],width,a.pictures)
                if key in KITS and a.zips and not a.url:
                    with tempfile.TemporaryDirectory(prefix='neuron-live-') as tmp:
                        out=Path(tmp).resolve()
                        with zipfile.ZipFile(SITE/'neuron'/DESIGNS[key]/KITS[key]) as z:
                            for name in z.namelist():
                                assert (out/name).resolve().is_relative_to(out)
                            z.extractall(out)
                        for row in (out/'SHA256SUMS.txt').read_text().splitlines():
                            expected,file=row.split('  ',1)
                            assert hashlib.sha256((out/file).read_bytes()).hexdigest()==expected
                        trial(browser,key,(out/'index.html').as_uri(),a.widths[-1],None)
        finally:browser.close()

if __name__=='__main__':main()
