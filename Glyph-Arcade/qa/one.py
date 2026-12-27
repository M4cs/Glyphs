from browser import *
import json,zipfile
with local() as url,browser() as (bc,errors):
 p=bc.new_page()
 src=urlFor(sys.argv[1],url)
 goto(p,src)
 p.locator('[data-cmd=one]').click()
 p.locator('iframe:visible').wait_for(timeout=26000)
 f=p.frame_locator('.one-file iframe')
 s=f.locator('#game')
 s.wait_for()
 assert len(s.text_content())==1141
 assert p.locator('.one-file iframe').get_attribute('sandbox')==''
 assert not f.locator('script,video,canvas,img').count()
 p.wait_for_timeout(390)
 snap(p,'one-site')
 def click(selector):
    f.locator(selector).click()
 click('.shot:has(#m1)')
 # Evaluate in the main frame world only after pointer input. Playwright
 # installs event listeners there that are forbidden inside the sandbox.
 assert f.locator('#m1').is_checked()
 click('label:has(#s0)')
 p.wait_for_timeout(120)
 snap(p,'one-site-road')
 click('.first');p.wait_for_timeout(520)
 click('.pause');p.wait_for_timeout(170)
 axis=s.evaluate("e=>getComputedStyle(e).fontVariationSettings")
 assert 10<int(axis.split(' ')[1])<40,axis
 assert len(s.text_content())==1141
 print('website CSS player',axis,flush=True)
 with p.expect_download(timeout=15000) as file:
    p.locator('.one-head a').click()
 item=file.value
 print('saved',item.suggested_filename,Path(item.path()).stat().st_size)
 if len(sys.argv)>2:
    assert Path(item.path()).read_bytes()==Path(sys.argv[2]).read_bytes()
 p.locator('.one-head [data-cmd=tiny]').click()
 v=p.locator('.minimal')
 v.wait_for()
 src=v.locator('pre').text_content()
 assert len(src.encode())==2048
 assert v.locator('mark').text_content()==s.text_content()
 snap(p,'two-k')
 with p.expect_download(timeout=22000) as file:
    v.locator('[data-cmd=pack]').click()
 package=file.value
 with zipfile.ZipFile(package.path()) as z:
    assert z.namelist()==['RecursorII-tiny.html','RecursorII.ttf']
    assert z.read('RecursorII.ttf')==(root/'cache/RecursorII.ttf').read_bytes()
    assert z.read('RecursorII-tiny.html')==src.encode()
    if (root/'examples').exists():
        assert z.read('RecursorII-tiny.html')==(root/'examples/RecursorII-tiny.html').read_bytes()
 print('Verified the font and the 2 KB source code in',package.suggested_filename,flush=True)
 for w,h in [(824,890),(375,820),(320,650)]:
    resize(p,w,h)
    assert v.evaluate('d=>d.clientWidth+1>=d.scrollWidth')
    assert p.locator('.one-head').evaluate('d=>d.clientWidth+1>=d.scrollWidth')
 snap(p,'two-k-small')
 j=v.locator('[data-cmd=jump]')
 j.click()
 p.wait_for_timeout(150)
 assert j.inner_text()=='Code ↑'
 assert v.locator('pre').evaluate('e=>e.scrollTop>0')
 snap(p,'two-k-letters')
 j.click()
 p.wait_for_timeout(150)
 assert v.locator('pre').evaluate('e=>e.scrollTop===0')
 resize(p,1440,960)
 v.locator('[data-dismiss]').click()
 p.locator('.one-head [data-dismiss]').click()
 p.wait_for_timeout(270);snap(p,'landing-final')
 for w,h in [(1180,830),(980,830),(825,890),(375,810),(320,630)]:
    resize(p,w,h);assert assertFit(p)
 p.evaluate('window.scrollTo(0,400)')
 snap(p,'landing-small')
 assert not errors,errors
 print('checked one-file download and UI',flush=True)
