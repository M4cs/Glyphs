from browser import *
import json
with local() as url,browser(dict(has_touch=True)) as (bc,errors):
    p=bc.new_page()
    p.add_init_script("""Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{window.copied=s}}})""")
    dest=urlFor(sys.argv[1],url)
    goto(p,dest)
    data={it['id']:it for it in p.evaluate('window.GLYPH.catalog')}
    deck=p.locator('.console')
    def click(s):p.locator(s).first.click()
    def press(name):click('[data-cmd="'+name+'"]')
    def idle():p.wait_for_timeout(160)
    def read():return deck.locator('.game-line').text_content()
    def key(k):p.keyboard.press(k)
    def touch(k):deck.locator('[data-key="'+k+'"]').tap()
    def seek(n):deck.locator('.scrub').evaluate('(el,n)=>{el.value=n;el.dispatchEvent(new Event("input"))}',n)
    def close():key('Escape');p.wait_for_timeout(70)
    def matches(n):
        p.wait_for_function('n=>document.querySelector(".game-line").textContent.length===n',arg=n)
    cards=p.locator('.cartridge').evaluate_all('els=>els.map(e=>e.hash.split("/")[1])')
    assert len(set(cards))==9
    for name,n in [('classic',4),('editable',5),('all',9)]:
       click('[data-filter="'+name+'"]')
       assert p.locator('.cartridge:visible').count()==n
    for i,game in enumerate(cards):
        a=data[game]
        p.locator('.cartridge[href="#play/'+game+'"]').click()
        p.wait_for_function('v=>document.title.startsWith(v)',arg=a['title'])
        idle()
        press('start')
        deck.locator('.game-line').wait_for(state='visible',timeout=30000)
        assert read()==a['start'],(game,read())
        for k in list(a['keys'])[:3]:
           old=read();touch(k)
           assert read()==old+k,(game,k,read())
        u=read()
        key('Backspace');assert read()==u[:-1]
        key('Shift+Backspace');assert read()==u
        press('start')
        if game!='recursorii':press('fresh')
        else:click('.chapter[data-idx="0"]')
        seek(len(a['demo'])-1)
        assert read()==a['demo'],(game,read())
        press('back');press('back')
        last=read();assert len(last)==len(a['demo'])-2
        diff=next(k for k in a['keys'] if k!=a['demo'][-2])
        key(diff);assert read()==last+diff
        press('restore');assert read()==last
        press('forth');assert read()==a['demo'][:-1]
        press('restore');assert read()==last+diff
        press('copy');assert p.evaluate('window.copied')==read()
        if dest.startswith('http'):
           press('share');link=p.evaluate('window.copied')
           assert link==dest+'#play/'+game+'/'+read(),(game,link)
        if 'clock' in a:
           n=len(read());press('auto');p.wait_for_timeout(310)
           assert len(read())>n
           press('auto');idle()
           n=len(read());idle();assert len(read())==n
        press('help');p.locator('.help[open]').wait_for();close()
        press('full');p.wait_for_selector('.console.expanded')
        idle();assert assertFit(p)
        if i in [0,2]:snap(p,'immersive-'+game)
        press('full');p.wait_for_selector('.console.expanded',state='detached')
        for w,h in [(390,840),(320,640),(860,930)]:
           resize(p,w,h);assert assertFit(p)
           if w==390 and game in ['dungeonii','relay','echo','clash']:snap(p,'phone-'+game)
        resize(p,1440,960)
        press('download')
        assert a['title'].replace(' ','')+'.ttf' in p.locator('.downloads').inner_text()
        close()
        click('[data-view=library]')
        print('passed',game,len(a['demo']),flush=True)
    if dest.startswith('http'):
        p.goto(link)
        p.wait_for_function('v=>document.querySelector(".game-line").textContent===v',arg=link.split('/')[-1])
        print('link restored',flush=True)
    assert not errors,errors
