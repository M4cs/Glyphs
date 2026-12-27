from browser import *
import io,time,json
from PIL import Image,ImageChops,ImageStat
with browser(dict(java_script_enabled=False)) as (c,errors):
 p=c.new_page()
 src=Path(sys.argv[1]).resolve()
 p.goto(src.as_uri())
 field=p.locator('#game')
 p.wait_for_timeout(300)
 assert p.locator('script,video,canvas,img,object').count()==0
 run=field.inner_text()
 assert run==json.loads((root/'cache/catalog.json').read_bytes())[0]['demo']
 def val():return field.evaluate('e=>getComputedStyle(e).fontVariationSettings')
 def tick():return int(val().split(' ')[-1])
 def click(sel):p.locator(sel).click()
 def view():return Image.open(io.BytesIO(field.screenshot())).convert('RGB')
 def delta(a,b):return sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3
 snap(p,'axis')
 print('initial',val(),field.bounding_box(),flush=True)
 assert tick()==16
 for j,n in ([(1,450),(2,962),(3,1140),(0,16)] if 'quick' not in sys.argv else []):
    click('.shot:has(#m'+str(j)+')')
    assert tick()==n
    snap(p,'axis'+str(j))
    initial=view()
    for k in range(4):
       click('label:has(#s'+str(k)+')')
       shot=view()
       if k==0:snap(p,'axis-alone'+str(j))
       assert delta(initial,shot)>0.0001 or j==3,(j,k,delta(initial,shot))
       click('label:has(#s'+str(k)+')')
    assert delta(initial,view())<.2
 print('native switches ok',flush=True)
 click('.first')
 p.wait_for_timeout(650)
 print('running',val(),flush=True)
 assert 12<=tick()<=85
 click('.pause');p.wait_for_timeout(105);at=tick();p.wait_for_timeout(400)
 print('Pause',at,tick(),p.locator('#pause').is_checked(),p.locator('form').evaluate('e=>getComputedStyle(e).animationPlayState'),flush=True)
 assert tick()==at
 click('.raw')
 assert field.inner_text()==run
 snap(p,'axis-raw')
 click('.raw')
 click('.pause')
 p.wait_for_timeout(200)
 assert tick()>at
 click('.second');assert tick()<at
 click('.shot:has(#m2)')
 click('.seek');p.wait_for_timeout(180);snap(p,'axis-scrub')
 for x in (0,100,450,962,1140):
    p.locator('#rail').evaluate('(el,x)=>el.scrollLeft=x',x)
    p.wait_for_timeout(170)
    print('scrubbed',x,'got',val(),flush=True)
    assert abs(tick()-x)<2
 click('.hand')
 assert field.inner_text()==run
 field.click();p.keyboard.press('End');p.keyboard.type('e')
 assert field.inner_text()==run+'e'
 snap(p,'axis-next')
 p.keyboard.press('Backspace');assert field.inner_text()==run
 click('footer button')
 for w,h in [(1120,800),(900,700),(720,1000),(412,896),(375,850),(320,750)]:
    resize(p,w,h);snap(p,'axis-w'+str(w))
    assert assertFit(p)
 assert not errors,errors
 print('All CSS checks passed',flush=True)
