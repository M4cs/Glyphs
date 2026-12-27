from pathlib import Path
from PIL import Image,ImageChops,ImageStat
import os,sys,io,re,base64,time,contextlib,json,hashlib
here=Path('diffusion').resolve()
sys.path.insert(1,str(here.parent/'qa'))
from browser import browser,resize,goto,assertFit,local
qa=here/'check'
outputs=here.parents[2]/'outputs'
platform=os.getenv('QA_BROWSER','chrome')
def capture(p,css):
    b=p.locator(css).bounding_box()
    return Image.open(io.BytesIO(p.screenshot(clip=b))).convert('RGB')
def diff(a,b):return sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3
def run(base):
 for name in ['Vista','Dither']:
    land=name=='Vista'
    trytext='a castle at sunset' if land else 'a green cat'
    total=8 if land else 6
    uri=(base+name.lower()+'/') if base else (outputs/(name+'.html')).as_uri()
    with browser() as (ctx,err):
        p=ctx.new_page()
        def click(css):p.locator(css).click()
        def line():return p.locator('#screen').text_content()
        def shot():return capture(p,'#panel')
        def done():
            p.locator('#viewer:not(.playing)').wait_for(state='attached',timeout=7000)
        def submit(text):
            p.locator('#prompt').fill(text)
            p.locator('#prompt').press('Enter')
        def down(css,path):
            with p.expect_download() as event:click(css)
            event.value.save_as(path)
        goto(p,uri)
        assert not err,err
        assert p.locator('.pic').count()==total+1
        rows=p.locator('.pic .art').evaluate_all("items=>items.map(x=>[x.textContent,getComputedStyle(x).fontVariationSettings,x.getBoundingClientRect().width])")
        assert all(r[0]==line() and r[1]=='"PLAY" '+str(i) and r[2]>30 for i,r in enumerate(rows)),rows
        first=shot();done()
        last=shot()
        if diff(first,last)<1:
            click('#run');p.wait_for_timeout(200);assert diff(last,shot())>1;done()
        assert line() in ['aurora over the city 5486','coral fox 4026']
        print(name,'loaded and animated',platform,flush=True)
        raw=line()
        click('#plain')
        assert diff(last,shot())>4 and line()==raw
        click('#plain')
        p.locator('.pic').first.click()
        assert diff(last,shot())>2 and line()==raw
        p.locator('#scrub').focus();p.keyboard.press('End')
        assert diff(last,shot())<.3
        submit('INVALID <p>')
        assert p.is_visible('#error') and line()==raw
        submit(trytext)
        assert line()==trytext and not p.is_visible('#error')
        p.locator('.pic').last.click();before=shot()
        assert diff(before,last)>3
        p.fill('#seed','1234')
        p.locator('#seed').press('Enter')
        assert line()==trytext+' 1234'
        p.locator('.pic').last.click()
        assert diff(before,shot())>.05
        click('#roll'); assert line()[-4:]!='1234'
        p.select_option('#object','1')
        assert ('city' if land else 'fox') in line()
        p.locator('#colors button').nth(1).click()
        assert line().startswith('moonlight' if land else 'coral')
        click('#random')
        assert p.locator('#prompt').input_value()==line()
        click('#remix');p.locator('#cards button').nth(0).click()
        assert line().startswith('sunset' if land else 'mint')
        p.evaluate('scrollTo(0,0)')
        p.locator('.pic').last.click()
        down('#get',qa/f'{name}-{platform}.ttf')
        body=(outputs/(name+'.ttf')).read_bytes()
        assert (qa/f'{name}-{platform}.ttf').read_bytes()==body
        proof=qa/f'{name}-{platform}.html'
        down('#proof',proof)
        html=proof.read_text(encoding='utf8')
        target=line()
        assert '<script' not in html.lower() and '>'+target+'</pre>' in html
        assert base64.b64decode(re.search('data:font/ttf;base64,([A-Za-z0-9+/=]+)',html).group(1))==body
        click('#inspect summary')
        p.locator('#getWeights').wait_for()
        status=p.locator('#inspectStatus').text_content()
        assert 'checksums match' in status,status
        model=(here/('vista/out' if land else 'out'))
        descriptor=json.loads((model/(name+'.json')).read_bytes())
        assert p.locator('#countGlyphs').text_content()==format(descriptor['stats']['glyphs'],',')
        assert p.locator('#countLookups').text_content()==format(descriptor['stats']['lookups'],',')
        weights=qa/f'{name}-{platform}.npz'
        down('#getWeights',weights)
        assert weights.read_bytes()==(model/'weights.npz').read_bytes()
        info=qa/f'{name}-{platform}.json'
        down('#getSpec',info)
        data=json.loads(info.read_bytes())
        assert data['name']==name and data['weightsSha256']==hashlib.sha256(weights.read_bytes()).hexdigest()
        p.locator('#how summary').click()
        p.locator('#vocabulary summary').click()
        for width in [1536,1250,1040,990,910,860,840,768,610,540,460,390,360,320]:
            resize(p,width,800)
            assert assertFit(p)
            assert p.locator('.pic').first.bounding_box()['height']>10
            assert not p.evaluate("()=>Array.from(document.querySelectorAll('button,input,a,select')).filter(e=>!e.matches('.card,.pic')).some(e=>e.offsetWidth>0&&e.scrollWidth>e.clientWidth+3)"),width
        if base:
            click('#Dither' if land else '#Vista')
            p.wait_for_url(base+('dither/' if land else 'vista/'))
            click('#brand')
            p.wait_for_url(base)
        assert not err,err
    with browser({'java_script_enabled':False}) as (c,errors):
        p=c.new_page()
        p.goto(proof.as_uri())
        p.wait_for_timeout(300)
        assert p.locator('pre').text_content()==target
        a=capture(p,'pre')
        p.wait_for_timeout(1370);b=capture(p,'pre')
        assert diff(a,b)>2 and not errors
    print('PASS',name,platform,uri,flush=True)
if __name__=='__main__':
 if len(sys.argv)>1:
    with local(Path(sys.argv[1]).resolve()) as base:run(base)
 else:run(None)

