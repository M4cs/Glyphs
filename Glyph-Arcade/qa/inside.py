from browser import *
from PIL import Image,ImageChops,ImageStat
import io
with local() as url,browser() as (bc,errors):
 p=bc.new_page()
 resize(p,1440,1150)
 goto(p,urlFor(sys.argv[1],url))
 p.click('[data-cmd=inside]')
 p.wait_for_selector('.is-list button',timeout=40000)
 def wait(n):
    p.wait_for_function("n=>document.querySelectorAll('.is-plane img').length>0&&document.querySelector('output.mono').textContent.startsWith(n)&&[...document.querySelectorAll('.is-plane img')].every(i=>i.complete&&i.naturalWidth)",arg=str(f'{n:,}'))
    p.wait_for_timeout(200)
 wait(17)
 p.wait_for_timeout(700); snap(p,'cutaway1')
 print('scene 1',p.locator('.is-list').inner_text().replace('\n',' '),flush=True)
 p.click('[data-cmd=stack]');p.wait_for_timeout(770)
 snap(p,'cutaway-flat')
 p.click('[data-cmd=tiles]')
 snap(p,'cutaway-edges')
 p.click('[data-cmd=tiles]')
 p.click('.is-list button:has-text("Rifle")')
 snap(p,'cutaway-rifle')
 p.click('.is-bits button:nth-child(2)')
 assert 'Glyph #' in p.locator('.is-caption').inner_text()
 p.click('[data-cmd=spread]')
 p.wait_for_timeout(700)
 for i,n in [(1,451),(2,963),(3,1141)]:
    p.click(f'[data-focus="{i}"]');wait(n)
    print('scene',i+1,p.locator('.is-list').inner_text().replace('\n',' '),flush=True)
    snap(p,'cutaway'+str(i+1))
    if i==2:
       p.locator('.cutaway').screenshot(path=out/'inside.png',animations='disabled')
 p.click('[data-focus="2"]')
 wait(963)
 for w,h in [(1000,838),(800,990),(400,850),(320,660)]:
    resize(p,w,h)
    print('layout',w,p.locator('.cutaway').evaluate('d=>[d.clientWidth,d.scrollWidth,d.clientHeight,d.scrollHeight]'),flush=True)
    snap(p,'cutaway-mobile'+str(w))
 resize(p,1440,960)
 p.click('[data-cmd=prev]');wait(962)
 p.click('[data-cmd=next]');wait(963)
 p.click('[data-cmd=apply]')
 p.wait_for_function("()=>document.querySelector('.game-line').textContent.length===963 && !document.querySelector('.game-line').hidden")
 p.keyboard.press('f')
 p.wait_for_timeout(500)
 assert p.locator('.game-line').text_content().endswith('f')
 p.click('[data-cmd=inside]');wait(964)
 assert p.locator('[data-focus="0"]').inner_text()=='Your frame'
 p.click('[data-focus="1"]');wait(17)
 p.click('[data-focus="0"]');wait(964)
 p.keyboard.press('Escape');p.wait_for_timeout(300)
 assert not errors,errors
 print('Inside the font passed',flush=True)

