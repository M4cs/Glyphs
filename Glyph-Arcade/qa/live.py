from browser import *
import time
with local() as url,browser() as (c,errors):
 p=c.new_page()
 p.set_viewport_size({'width':1360,'height':854})
 goto(p,urlFor(sys.argv[1] if len(sys.argv)>1 else 'web',url))
 p.locator('[data-cmd=trailer]').click()
 p.locator('.cinema-loading').wait_for(state='hidden')
 assert not p.locator('.surface video').count()
 p.evaluate('''()=>{
    const text=document.querySelector('.surface').shadowRoot.querySelector('.pr-screen')
    const expected=window.GLYPH.catalog[0].demo
    const report=window.report={changes:0,wrong:0,previous:0,biggest:0,seen:{},mutations:0}
    if(text.textContent!==expected)throw Error('Must start with the complete line')
    const screen=()=>{
       const s=text.textContent
       if(s!==expected && s!==expected+'e')report.wrong++
       report.seen[s.length]=1
       const position=getComputedStyle(text).fontVariationSettings
       if(position!=='normal'){
         const n=+position.split(' ')[1]
         if(report.previous!==n)report.changes++
         if(report.previous)report.biggest=Math.max(report.biggest,n-report.previous)
         report.previous=n
       }
    }
    const observer=new MutationObserver(changes=>{
      for(const c of changes)if(c.type!=='attributes')report.mutations++
      screen()
    })
    observer.observe(text,{childList:true,characterData:true,attributes:true,attributeFilter:['style'],subtree:true})
    screen()
 }''')
 t=time.monotonic()
 for i in [8,20,33,38,45,50]:
    p.wait_for_function("s=>+document.querySelector('.cinema-bar input').value>=s",arg=i,timeout=20000)
    print(i,round(time.monotonic()-t,2),p.evaluate('()=>[report.changes,report.wrong,report.previous,report.biggest]'),flush=True)
    if i in [20,45]:snap(p,'live'+str(i))
 p.locator('[data-cmd=switch]').wait_for()
 res=p.evaluate('()=>[report.changes,report.wrong,report.seen[1142],report.previous,report.mutations]')
 print('report',res)
 assert res[0]>300 and not res[1] and res[2]==1 and res[3]>1100 and res[4]==2
 p.locator('[data-cmd=switch]').click()
 p.locator('.tester .pr-switch').wait_for()
 assert len(p.locator('.tester .pr-screen').text_content())==1141
 p.keyboard.press('e')
 assert len(p.locator('.tester .pr-screen').text_content())==1142
 snap(p,'last-shot')
 p.keyboard.press('Backspace')
 assert len(p.locator('.tester .pr-screen').text_content())==1141
 assert not errors,errors
