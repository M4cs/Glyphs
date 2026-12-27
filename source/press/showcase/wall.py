"""Open the linked captures in the editor and compare every visible cell."""
from pathlib import Path
from paths import model_dir
from urllib.parse import urlsplit, parse_qs
import io,sys,json,os
from PIL import Image
sys.path.insert(0,str(Path('qa').resolve()))
from browser import browser,goto,resize,local,assertFit
base=Path('showcase').resolve()
draft='draft' in sys.argv
model=json.loads((base/('draft-models.json' if draft else 'release-models.json')).read_bytes())[0]
src=model_dir(model['folder'])
spec=json.loads((src/'spec.json').read_bytes())
site=base/('draft' if draft else 'unpacked' if 'archive' in sys.argv else 'site')
shots=json.loads((base/'art/lines.json').read_bytes())
tape=(src/'noise.txt').read_text().strip()
nx,ny,steps=spec['w'],spec['h'],spec['steps']
def pixels(file):
    with Image.open(file) as rgb:
        w,h=rgb.size
        return [rgb.getpixel((int((x+.5)*w/nx),int((y+.5)*h/ny)))[:3] for y in range(ny) for x in range(nx)]
def test(origin):
 with browser() as (ctx,errs):
    p=ctx.new_page();p.set_default_timeout(120000)
    history=[]
    p.on('request',lambda req: history.append(req.url.split('#',1)[0][:250]))
    goto(p,origin)
    assert p.locator('script').count()==0
    assert not any('Ultra.' in url or '.gz.' in url for url in history),history
    cards=p.locator('a.line')
    links=cards.evaluate_all("nodes=>nodes.map(e=>e.href)")
    assert len(links)==len(shots['prompts'])==12
    examples=json.loads((base/'prompts.json').read_bytes())
    local_links=p.locator('a.locale-link').evaluate_all("nodes=>nodes.map(e=>e.href)")
    lens_links=p.locator('a.lens').evaluate_all("nodes=>nodes.map(e=>e.href)")
    assert len(local_links)==(len(examples['languages']) if model['multilingual'] else 0)
    assert len(lens_links)==(len(examples['camera']) if model['cameras'] else 0)
    for i,(url,(phrase,seed)) in enumerate(zip(links,shots['prompts'])):
        if 'small' in sys.argv and i not in [0,7,11]:continue
        target=parse_qs(urlsplit(url).fragment)
        assert target==dict(input=[phrase],seed=[seed],step=[str(steps)],mode=['stepped'])
        if i==0:
            cards.first.hover()
            p.wait_for_timeout(300)
            assert cards.first.locator('span').evaluate('e=>getComputedStyle(e).opacity')=='1'
            assert cards.first.locator('code').text_content()==phrase
            p.screenshot(path=base/'check/hover.png')
            with p.expect_navigation():cards.first.click()
        else:
            # A full page load ensures a new editor for every example.
            p.goto('about:blank')
            p.goto(url)
        p.locator('#loader').wait_for(state='hidden')
        assert p.locator('#art').text_content()==phrase+' '+seed+'|'+tape
        assert p.locator('#prompt').input_value()==phrase
        assert p.locator('#seed').input_value()==seed
        assert p.locator('#stepped').get_attribute('aria-pressed')=='true'
        assert p.locator('#art').evaluate('e=>getComputedStyle(e).fontVariationSettings')=='"PLAY" '+str(steps)
        a=pixels(base/'art'/f'line-{i}.png')
        b=pixels(io.BytesIO(p.locator('#stage').screenshot()))
        diff=sum(x!=y for x,y in zip(a,b))
        assert diff==0,(i,phrase,diff)
        print('Matched',phrase,nx*ny,'cells.',flush=True)
        if i==0:
            p.screenshot(path=base/'check/opened.png')
            p.locator('#prompt').fill('a blue toad driving a car')
            p.locator('#generate').click()
            assert p.locator('#art').text_content().startswith('a blue toad driving a car 5218|')
    def inspect(url,phrase,lang='en'):
        expected=dict(input=[phrase],seed=['5218'],mode=['stepped'],step=[str(steps)])
        tag='' if lang=='en' else 'lang'+lang+' '
        if tag:expected['lang']=[lang]
        assert parse_qs(urlsplit(url).fragment)==expected
        p.goto('about:blank')
        p.goto(url)
        p.locator('#loader').wait_for(state='hidden')
        assert p.locator('#prompt').input_value()==phrase
        assert p.locator('#art').text_content()==tag+phrase+' 5218|'+tape
        assert p.locator('#stepped').get_attribute('aria-pressed')=='true'
        assert p.locator('#art').evaluate('e=>getComputedStyle(e).fontVariationSettings')=='"PLAY" '+str(steps)
        return pixels(io.BytesIO(p.locator('#stage').screenshot()))
    close=[]
    for url,(label,phrase) in zip(lens_links,examples['camera']):
        close.append(inspect(url,phrase))
        assert 'By seed' not in p.locator('[data-slot=f]').text_content()
    if close:assert sum(a!=b for a,b in zip(*close))>nx*ny*.1
    original=None
    for url,(code,name,phrase) in zip(local_links,examples['languages']):
        if 'small' in sys.argv and code not in ('en','de'):continue
        page=inspect(url,phrase,code)
        assert p.locator('#language').input_value()==('' if code=='en' else code)
        if original is None:original=page
        else:assert page==original,code
    print('Checked linked camera and language selections.',flush=True)
    assert not any('input=' in url or '5218' in url or 'Ultra.' in url or '.gz.' in url for url in history),history
    assert not errs,errs
if __name__=='__main__':
    if 'offline' in sys.argv:
        test(Path('../../outputs/Glyphs-Preview.html').resolve().as_uri())
    else:
        with local(site) as u:test(u)

