"""Check the no-script playhead when switching prompts, raw mode and manually seeking."""
from pathlib import Path
import sys,time
sys.path.insert(0,str(Path('qa').resolve()))
from browser import browser,goto,resize,local
dir=Path('showcase')
root=dir/('draft' if 'draft' in sys.argv else 'unpacked' if 'archive' in sys.argv else 'site')
with local(root.resolve()) as host,browser(dict(java_script_enabled=False)) as (bc,err):
 p=bc.new_page();p.set_default_timeout(90000)
 goto(p,host)
 def state(where=''):
    output=p.evaluate("""()=> {
       const el=document.querySelector('.field');
       const live=Array.from(document.querySelectorAll('.field pre')).find(i=>getComputedStyle(i).display!=='none')
       const pass=Number(getComputedStyle(el).fontVariationSettings.split(' ').at(-1));
       const shown=Number(getComputedStyle(live).fontVariationSettings.split(' ').at(-1))
       const meter=document.querySelector('.meter')
       const track=meter&&getComputedStyle(meter).visibility==='visible'
       const number=Array.from(document.querySelectorAll('.num')).findIndex(n=>getComputedStyle(n,track?'::after':null).backgroundColor==='rgb(255, 248, 232)')
       const ticker=meter?Math.round(new DOMMatrix(getComputedStyle(meter.querySelector('.numbers')).transform).m42/(-20)):pass
       return [pass,shown,number,ticker]
    }""")
    print(where,output,flush=True)
    assert output[0]==output[2]==output[3]
    if not p.locator('#raw').is_checked():assert output[0]==output[1]
    return output[0]
 last=state('initial')
 if p.locator('.meter').count():
    resize(p,390,875)
    p.locator('label.jump.back:visible').click()
    assert state('tap previous')==last-1
    p.locator('label.jump.next:visible').click()
    assert state('tap next')==last
    assert not p.locator('label.jump.next:visible').count()
 p.locator('#pass0').check()
 assert state('manual')==0
 p.locator('#realtime').check()
 p.wait_for_timeout(1850)
 state('playing')
 resize(p,1440,960)
 state('wide')
 resize(p,320,900)
 state('small')
 p.locator('.prompt:visible label').last.click()
 state('next prompt')
 p.locator('#raw').check()
 initial=state('plain text')
 p.wait_for_timeout(2960)
 assert state('holding')==initial
 p.locator('#raw').uncheck()
 state('resumed')
 p.locator('#pass4').check()
 assert state('seek')==4
 p.keyboard.press('ArrowRight')
 assert state('right')==5
 p.locator('#realtime').check()
 p.locator('.stop-all').click()
 assert state('final')==last
 assert not err

