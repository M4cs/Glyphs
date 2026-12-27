"""Local-only functional QA with page scripts disabled.
Pass draft for the app shell, then no argument for release and archive
for a separately extracted ZIP. Append fast to skip independent raw TTF checks.
"""
from pathlib import Path
from paths import model_dir,raw_font
import sys,os,html,time,io,hashlib,json
from urllib.parse import parse_qs,urlsplit
from PIL import Image,ImageStat,ImageChops
sys.path.insert(0,str(Path('qa').resolve()))
from browser import browser,goto,resize,local,assertFit
out=Path('../../outputs').resolve()
base=Path('showcase').resolve()
draft='draft' in sys.argv
site=base/('draft' if draft else 'unpacked' if 'archive' in sys.argv else 'site')
offline=base/'check/home.html' if draft else out/'Glyphs-Preview.html'
check=base/'check';check.mkdir(exist_ok=True)
engine=os.getenv('QA_BROWSER','chrome')
models=json.loads((base/('draft-models.json' if draft else 'release-models.json')).read_bytes())
model=model_dir(models[0]['folder'])
spec=json.loads((model/'spec.json').read_bytes())
nx,ny,T=spec['w'],spec['h'],spec['steps']
tape=(model/'noise.txt').read_text().strip()
def shot(p,region):
    return Image.open(io.BytesIO(p.screenshot(clip=p.locator(region).bounding_box()))).convert('RGB')
def difference(a,b):
    return sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3.
def pixels(img):
    w,h=img.size
    return [img.getpixel((round((x+.5)*w/nx),round((y+.5)*h/ny))) for y in range(ny) for x in range(nx)]
def reference(ctx,texts):
    # Same input and PLAY settings in a plain uncompressed font, no CSS player.
    p=ctx.new_page();p.set_default_timeout(90000)
    ref={}
    width,height=nx*5,ny*5
    src=raw_font(models[0]['folder']).as_uri()
    for page_idx,series in enumerate([list((k,T) for k in range(len(texts))),[(0,t) for t in range(T)]]):
        markup=f'''<!doctype html><meta charset=utf-8><style>
        @font-face{{font-family:Raw;src:url("{src}")}}
        *{{margin:0}}body{{display:grid;grid-template-columns:repeat(3,{width}px);background:#1d2138}}
        pre{{font:{height}px/1 Raw;width:{width}px;height:{height}px;overflow:hidden;white-space:pre;letter-spacing:0;font-kerning:normal;font-feature-settings:"rlig" 1,"kern" 1}}
        </style>'''
        for k,t in series:
            markup+=f'''<pre style="font-variation-settings:'PLAY' {t}">{html.escape(texts[k])}</pre>'''
        file=check/f'reference{page_idx}.html';file.write_text(markup,encoding='utf-8')
        resize(p,width*3,height*((len(series)+2)//3));goto(p,file.as_uri())
        rgb=Image.open(io.BytesIO(p.screenshot())).convert('RGB')
        for pos,(k,t) in enumerate(series):
            x=pos%3*width;y=pos//3*height
            ref[k,t]=pixels(rgb.crop((x,y,x+width,y+height)))
    p.close()
    return ref
def no_script_checks(uri,is_offline=False):
    with browser({'java_script_enabled':False}) as (bc,errs):
        p=bc.new_page();p.set_default_timeout(60000)
        resize(p,1440,1632)
        start=time.perf_counter();goto(p,uri)
        assert p.locator('script,canvas,video,iframe').count()==0
        l=p.locator
        assert l('.field pre:visible').count()==1
        texts=l('.field pre').all_text_contents()
        assert len(texts)==6 and len(set(texts))==6
        assert all(text.split('|',1)[1]==tape for text in texts)
        assert l('.sample pre').text_content()==(site/'flight/Slipstream.txt').read_text()
        final=shot(p,'.field')
        print(engine,'offline' if is_offline else 'HTTP','first load',round(time.perf_counter()-start,2),'s',flush=True)
        if not is_offline and engine=='chrome':
            p.screenshot(path=check/'desktop.png')
            resize(p,390,1230);p.screenshot(path=check/'mobile.png')
            resize(p,1440,1632)
        assert len(set(pixels(final)))>=4
        if 'fast' in sys.argv or is_offline:ref={}
        else:
            ref=reference(bc,texts)
            print('Raw TTF checked for',len(ref),'frames.',flush=True)
        def verify(i,t):
            shown=l('.field pre:visible')
            assert shown.text_content()==texts[i]
            assert shown.evaluate('e=>getComputedStyle(e).fontVariationSettings')=='"PLAY" '+str(t)
            pix=pixels(shot(p,'.field'))
            if ref:
                mismatches=sum(a!=b for a,b in zip(pix,ref[i,t]))
                assert mismatches==0,(i,t,mismatches)
            return tuple(pix)
        def edition_links(i):
            if len(models)<3:return
            selected=l('.chooser:visible')
            assert selected.count()==1
            choices=selected.locator('a.edition')
            assert choices.count()==len(models)
            for idx,m in enumerate(models):
                button=choices.nth(idx)
                assert button.get_attribute('data-font')==m['slug']
                dest=urlsplit(button.get_attribute('href'))
                assert dest.path==(m['slug']+'.html' if is_offline else m['route']),dest.path
                assert parse_qs(dest.fragment)==dict(input=[texts[i].split('|')[0][:-5]],seed=['5218'],mode=['stepped'],step=[str(m['steps'])])
        edition_links(0)
        assert l('.remix:visible').count()==1
        assert parse_qs(urlsplit(l('.remix:visible').get_attribute('href')).fragment)['input']==[texts[0].split('|')[0][:-5]]
        frames={verify(0,T)}
        for i in range(1,len(texts)):
            l('.prompt:visible label').last.click()
            assert l('.prompt:visible code').text_content()+' 5218'==texts[i].split('|')[0]
            assert l('.remix:visible').count()==1
            q=parse_qs(urlsplit(l('.remix:visible').get_attribute('href')).fragment)
            assert q['input'][0]+' '+q['seed'][0]==texts[i].split('|')[0]
            edition_links(i)
            frames.add(verify(i,T))
            if not is_offline and engine=='chrome' and len(models)==3 and models[0]['quad']:
                topic=l('.topics label').nth(i).inner_text().strip().lower()
                l('.feature').screenshot(path=check/(topic+'.png'))
        assert len(frames)==len(texts)
        l('.prompt:visible label').last.click()
        assert verify(0,T)==tuple(pixels(final))
        l('.prompt:visible label').first.click()
        assert l('.field pre:visible').text_content()==texts[-1]
        l('#choice'+str(len(texts)-1)).focus()
        p.keyboard.press('ArrowRight')
        assert l('#choice0').is_checked()
        if len(models)==3 and models[0]['quad']:
            cues=json.loads((base/'prompts.json').read_bytes())['cues']
            labels=l('.topics label')
            assert len(cues)==labels.count()==len(texts)
            for i in [1,3,5,2,4,0]:
                choice=labels.nth(i)
                assert choice.inner_text().strip()==cues[i]
                assert choice.get_attribute('title')==texts[i].split('|')[0][:-5]
                assert choice.get_attribute('for')=='choice'+str(i)
                choice.click()
                assert l('#choice'+str(i)).is_checked()
                assert l('.field pre:visible').text_content()==texts[i]
                assert l('.prompt:visible code').text_content()==choice.get_attribute('title')
                edition_links(i)
            print('Verified all live scene selectors with page scripts disabled.',flush=True)
        if models[0]['quad'] and len(models)==3 and not is_offline and engine=='chrome':
            for width in [390,320]:
                resize(p,width,1010)
                for i in [1,2,3,4,5,0]:
                    labels.nth(i).click()
                    assert l('.field pre:visible').text_content()==texts[i]
                    assert l('.prompts').evaluate('e=>e.clientHeight<100&&e.scrollWidth<=e.clientWidth+1')
                    assert assertFit(p)
                    assert verify(i,T) in frames
                    if i in (1,2,3):p.screenshot(path=check/(labels.nth(i).inner_text().strip().lower()+'-'+str(width)+'.png'))
            resize(p,1440,1632)
            print('Verified all six live scenes at 320px and 390px.',flush=True)
        l('#raw').check()
        raw=shot(p,'.field')
        assert difference(raw,final)>15
        assert l('.field pre:visible').inner_text()==texts[0]
        l('#raw').uncheck()
        assert difference(shot(p,'.field'),final)<.25
        manual=set()
        for t in range(T+1):
            l('#pass'+str(t)).check()
            manual.add(verify(0,t))
        assert len(manual)==T+1
        print('Matched',nx*ny*(len(texts)+T),'sample and stage pixels.' if ref else 'rendered pixels across prompts and stages.',flush=True)
        l('#realtime').check()
        a=shot(p,'.field')
        p.wait_for_timeout(4700)
        b=shot(p,'.field')
        assert difference(a,b)>3,(a,b)
        l('.stop-all').click()
        assert l('#pass'+str(T)).is_checked()
        assert difference(final,shot(p,'.field'))<.25
        print('CSS playback, manual selection, raw reveal and prompt keyboard navigation passed.',flush=True)
        before=shot(p,'.sample figure')
        l('#flightplay').check()
        p.wait_for_timeout(410)
        assert difference(before,shot(p,'.sample figure'))>1
        l('#flightplay').uncheck();p.wait_for_timeout(220)
        frozen=shot(p,'.sample figure');p.wait_for_timeout(290)
        assert difference(frozen,shot(p,'.sample figure'))<.2
        l('#reveal').check()
        assert difference(frozen,shot(p,'.sample figure'))>10
        l('#reveal').uncheck()
        assert difference(frozen,shot(p,'.sample figure'))<.2
        entries=l('.entry').evaluate_all("els=>els.map(e=>[e.dataset.id,e.getAttribute('href'),e.getAttribute('class').split(' '),e.querySelector('b').innerText])")
        assert len(entries)==len(set(x[0] for x in entries))==24+len(models)
        if spec.get('channels')==2:
            assert l('.sheet a').count()==12
            assert l('.sheet a img').evaluate_all('els=>els.every(el=>el.complete&&el.naturalWidth===288)')
        assert [e[0] for e in entries[:2]]==['neuron','studio']
        for selector,key in [('games','game'),('labs','lab'),('films','film'),('all','entry')]:
            l('#'+selector).check()
            assert l('.entry:visible').count()==sum(key in tags for _,_,tags,_ in entries),selector
        for id,href,tags,title in entries:
            card=l('.entry[data-id="'+id+'"]')
            card.scroll_into_view_if_needed()
            img=card.locator('img')
            img.evaluate('e=>e.decode()')
            assert img.evaluate('e=>e.naturalWidth>0')
            if is_offline and not draft:
                assert (out/href.split('#')[0]).is_file(),href
        print('Flight,',len(entries),'destinations, gallery images and filters passed.',flush=True)
        if models[0]['multilingual']:
            variants=json.loads((base/'prompts.json').read_bytes())['languages']
            assert l('.languages input').count()==len(variants)
            l('.lingua').scroll_into_view_if_needed()
            first=None
            for i,(locale,title,phrase) in enumerate(variants):
                l('#tag-'+locale).check()
                active=l('.phrase-tape pre:visible')
                tag='lang'+locale+' ' if i else ''
                assert active.text_content()==tag+phrase+' 5218|'+tape
                assert l('.locale-link:visible').get_attribute('href')
                current=pixels(shot(p,'.phrase-tape:visible'))
                if first is None:first=current
                else:assert current==first,(locale,sum(a!=b for a,b in zip(first,current)))
            assert len(set(first))>=4
            l('#tag-en').check()
            if not is_offline and engine=='chrome':
                l('#inside').screenshot(path=check/'inside.png')
            print('Matched all',len(variants),'in-font language variants.',flush=True)
        p.keyboard.press('Home');p.wait_for_timeout(200)
        if not is_offline and engine=='chrome':
            p.screenshot(path=check/'complete.png',full_page=True)
        checks=[1920,1576,1290,1181,1178,1010,998,853,791,790,775,634,542,483,414,390,355,320]
        if is_offline:checks=[1140,390,320]
        for w in checks:
            resize(p,w,900)
            assert assertFit(p),w
            for field in ['.transportline','.prompts','.bar','.feature article','h1','.mast','.specs','.sheet']:
                assert l(field).evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(w,field)
            if len(models)==3:
                if models[0]['quad']:
                    assert l('.topics label').evaluate_all('items=>items.every(e=>e.scrollWidth<=e.clientWidth+1&&e.clientHeight>=32)'),w
                for field in ['.chooser:visible','.inventory']:
                    assert l(field).evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(w,field)
            for field in ['.mast','.prompts','.transportline']:
                assert l(field).bounding_box()['height']<100,(w,field)
            if models[0]['multilingual']:
                for field in ['.lingua','.languages','.locale-link:visible','.phrase-tape:visible']:
                    assert l(field).evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(w,field)
            if w==320 and not is_offline and engine=='chrome':p.screenshot(path=check/'narrow.png')
        assert not errs,errs
        print('Checked',len(checks),'viewports without horizontal overflow.',flush=True)
if __name__=='__main__':
    if 'offline' in sys.argv:no_script_checks(offline.as_uri(),True)
    if 'onlylocal' not in sys.argv:
      with local(site) as url:no_script_checks(url)

