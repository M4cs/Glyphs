from browser import *
def cmd(p,id):
 return p.locator('[data-cmd="'+id+'"]').last
def active(p):
 p.wait_for_function("()=>document.querySelector('.build-state:is(.success,.bad)')")
 ok=p.locator('.build-state').inner_text()
 print(ok,flush=True)
 assert p.locator('.build-state.success').count(),ok
 p.locator('.work-game .game-line').wait_for(state='visible')
 p.wait_for_function("()=>document.querySelector('.inspector-status')?.textContent.includes('matched')")
def openTemplate(p,id):
 cmd(p,'open').click()
 p.locator('[data-id="'+id+'"]').click()
 p.wait_for_timeout(200)
 active(p)
def tab(p,name):
 p.locator('[data-panel="'+name+'"]').first.click()
if __name__=='__main__':
 with local() as url,browser() as (c,errors):
    p=c.new_page()
    p.set_default_timeout(24000)
    goto(p,urlFor(sys.argv[1] if len(sys.argv)>1 else 'web',url)+'#studio')
    active(p)
    for w,h in [(1440,960),(1080,780),(400,864)]:
       resize(p,w,h);assertFit(p);snap(p,'studio'+str(w))
    resize(p,1440,960)
    tab(p,'Map')
    snap(p,'map')
    tab(p,'Sprites')
    snap(p,'sprites')
    cmd(p,'open').click()
    snap(p,'chooser')
    p.locator('[data-id=recursorii]').click()
    p.wait_for_function('()=>document.querySelector(".open-name").textContent.includes("Recursor")')
    active(p)
    snap(p,'studio-recursor')
    tab(p,'Images');p.locator('.image-surface canvas').wait_for()
    snap(p,'art')
    print('image layers',p.locator('.group option').count())
    cmd(p,'demo').click()
    p.wait_for_timeout(600)
    p.keyboard.press('f')
    print('letters',p.locator('.work-game .game-line').text_content()[:50])
    p.wait_for_timeout(400)
    cmd(p,'export').click()
    snap(p,'export')
    print(errors)
    assert not errors

