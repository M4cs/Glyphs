from browser import *
with local() as url,browser() as (c,errors):
 p=c.new_page()
 goto(p,urlFor(sys.argv[1] if len(sys.argv)>1 else 'web',url))
 snap(p,'desk')
 for w,h in [(1260,800),(1024,768),(860,940),(412,896),(390,844),(360,780),(320,640)]:
    resize(p,w,h);assertFit(p)
    if w in [412,320,1024]:snap(p,'mobile'+str(w))
 resize(p,1440,960)
 p.locator('[data-idx="1"]').click()
 p.locator('.game-line').wait_for(state="visible")
 p.wait_for_timeout(250)
 run=p.locator('.game-line')
 assert len(run.text_content())==349
 snap(p,'street')
 p.keyboard.press('f')
 p.wait_for_timeout(310)
 snap(p,'boost')
 print('labels',p.locator('.pad').inner_text(),flush=True)
 p.locator('[data-cmd="type"]').click()
 p.wait_for_timeout(300);snap(p,'tester')
 p.locator('.pr-switch').click()
 p.locator('.pr-mono').click()
 p.locator('[data-cmd="demo"]').click()
 snap(p,'letters')
 resize(p,390,844);snap(p,'mobile-test')
 p.locator('.pr-switch').click();p.locator('.pr-original').click()
 p.wait_for_timeout(170);snap(p,'mobile-game')
 p.locator('[data-cmd="apply"]').click();p.wait_for_timeout(200)
 assert len(run.text_content())==1141
 p.keyboard.press('e')
 p.wait_for_timeout(280);snap(p,'mobile-loop')
 assert len(run.text_content())==1142
 p.keyboard.press('Backspace');assert len(run.text_content())==1141
 resize(p,1440,960)
 p.locator('[data-cmd="trailer"]').click()
 p.locator('.cinema-loading').wait_for(state='hidden')
 p.wait_for_timeout(740)
 snap(p,'playback')
 print('time',p.locator('.chrono').inner_text(),p.locator('.pr-screen').text_content()[:30])
 for t in [15.06,32.198,37.99,40.2,42.09,48]:
    p.locator('.cinema-bar input').evaluate('(el,v)=>{el.value=v;el.dispatchEvent(new Event("input"))}',t)
    p.wait_for_timeout(130)
    snap(p,'playback'+str(int(t)))
    assert len(p.locator('.pr-screen').text_content())==1141,t
    assert p.locator('.pr-screen').evaluate('(el)=>getComputedStyle(el).fontVariationSettings')==('"PLAY" '+str(int(t*30)) if t<38 else 'normal'),t
 p.locator('.cinema-bar input').evaluate('(el)=>{el.value=15.2;el.dispatchEvent(new Event("input"))}')
 p.locator('.grab').click()
 p.wait_for_timeout(100)
 assert len(run.text_content())==457,len(run.text_content())
 if p.locator('[data-cmd="film"]').count():
    p.locator('[data-cmd="film"]').click()
    p.locator('.cinema-loading').wait_for(state='hidden')
    p.wait_for_timeout(300)
    p.locator('.cinema-bar input').evaluate('(el)=>{el.value=29.9;el.dispatchEvent(new Event("input"))}')
    p.wait_for_function("Math.abs(document.querySelector('video').currentTime-29.9)<.08&&!document.querySelector('video').seeking")
    snap(p,'the-film')
    p.locator('.grab').click()
    assert len(run.text_content())==898,len(run.text_content())
 print('checks done',errors)
 assert not errors

