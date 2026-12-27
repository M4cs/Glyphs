"""Check every hosted experiment and download in an isolated, loopback-only browser profile."""
from pathlib import Path
from paths import model_dir,raw_font
from urllib.parse import urljoin
import os,json,gzip,sys,hashlib
sys.path.insert(0,str(Path('qa').resolve()))
from browser import browser,goto,local,resize,assertFit
show=Path('showcase').resolve()
draft='draft' in sys.argv
site=show/('draft' if draft else 'unpacked' if 'archive' in sys.argv else 'site')
variants=json.loads((show/('draft-models.json' if draft else 'release-models.json')).read_bytes())
labs={v['route'].rstrip('/').split('/')[-1]:v for v in variants}
assert len(labs)==len(variants)
def inspect_film(origin):
 # Follow the card as a visitor would. Play, stop and jump to the ending
 # without a page script, then hold the same tick to compare two inputs.
 with browser(dict(java_script_enabled=False, reduced_motion='no-preference')) as (bc,errs):
    p=bc.new_page()
    p.set_default_timeout(60000)
    goto(p,origin)
    jump=p.locator('#engine .textlink')
    assert 'Slipstream' in jump.inner_text() and jump.evaluate('e=>e.href')==origin+'film/'
    with p.expect_navigation(): jump.click()
    p.evaluate("document.fonts.ready.then(()=>true)")
    assert p.locator('script,canvas,iframe,video').count()==0 and p.title().startswith('Slipstream')
    game=p.locator('.viewer #display')
    raw=(site/'film/Slipstream.txt').read_text(encoding='utf8')
    assert game.text_content()==raw and raw.startswith('xddd')
    assert p.evaluate("document.fonts.check('1em Cut')")
    assert p.locator('a[download][href="Slipstream-Cut.mp4"]').count()==1
    def frame():
        return p.locator('.viewer figure').screenshot()
    p.wait_for_timeout(790)
    first=frame()
    p.wait_for_timeout(395)
    assert frame()!=first
    p.locator('#pause').check()
    p.wait_for_timeout(150)
    frozen=frame()
    p.wait_for_timeout(250)
    assert frame()==frozen
    p.locator('#jump').check()
    assert frame()!=frozen
    p.locator('#jump').uncheck()
    p.locator('#again').check()
    assert p.locator('#pause').is_checked()
    # Native CSS timing is stepped. Pin a frame during the first bank
    # to distinguish the edited trajectory from elapsed playback.
    def bank_frame():
        pinned='#display{--tick:8!important;font-variation-settings:"PLAY" 8!important}'
        return p.locator('.viewer figure').screenshot(style=pinned)
    bank=bank_frame()
    assert bank_frame()==bank
    p.locator('#raw').check()
    assert frame()!=bank
    game.focus()
    p.keyboard.press('Control+Home')
    p.keyboard.press('ArrowRight')
    for _ in range(3):p.keyboard.press('Shift+ArrowRight')
    p.keyboard.insert_text('aaa')
    assert game.text_content()=='xaaa'+raw[4:]
    p.locator('#raw').uncheck()
    assert bank_frame()!=bank
    p.locator('#raw').check()
    game.fill(raw)
    p.locator('#raw').uncheck()
    assert bank_frame()==bank
    assert not errs,errs
    print('Slipstream film played, paused and jumped to the ending. The same frame changed after editing three letters.',flush=True)

def inspect(origin):
 with browser() as (bc,errs):
    p=bc.new_page();p.set_default_timeout(90000)
    stale=[]
    p.on('response',lambda r:stale.append((r.url[:95],r.status)) if r.status>=400 else None)
    goto(p,origin)
    entries=p.locator('.entry').evaluate_all("els=>els.map(e=>[e.dataset.id,e.href,e.querySelector('b').innerText])")
    reviewed=[]
    for id,address,title in entries:
       if 'new' in sys.argv and id not in [*labs,'studio','classic']:continue
       resize(p,1440,960);goto(p,address)
       sel=p.locator
       launch=sel('body').get_attribute('data-entry')
       if id=='studio':
          sel('.build-state.success').wait_for(state='visible')
          sel('.work-game .game-line').wait_for(state='visible')
          p.wait_for_function("()=>document.querySelector('.inspector-status')?.textContent.includes('matched')")
          assert sel('main#main').count()==1
          assert sel('.mast .brand').evaluate('e=>e.href')==origin
       elif launch:
          assert sel('main#main').count()==1
          heading='Recursor II' if id in ['sunvault','afterburn','crownfall'] else title
          assert p.title().startswith(heading),(p.title(),heading)
          game=sel('.console .game-line')
          if len(launch.split('/'))==3:
             game.wait_for(state='visible')
             assert game.text_content()==launch.split('/')[-1],id
          else:
             sel('[data-cmd="start"]').first.click()
             game.wait_for(state='visible')
             assert game.text_content()=='x',id
          assert sel('.mast .brand').evaluate('e=>e.href')==origin
       elif id in labs:
          variant=labs[id]
          model=model_dir(variant['folder'])
          assert address==origin+variant['route']
          sel('#loader').wait_for(state='hidden')
          sel('#art').wait_for(state='visible')
          assert sel('.wordmark').evaluate('e=>e.href')==origin
          assert sel('a.nojs').evaluate('e=>e.href')==address+'proof.html'
          if len(labs)==3:
             assert sel('.currentSize').get_attribute('data-edition')==variant['slug']
             assert sel('.sizes [data-edition]').count()==len(labs)
             for key,alt in labs.items():
                if key==id:continue
                link=sel('.sizes a[data-resolution][data-edition="'+alt['slug']+'"]')
                assert link.evaluate("e=>e.href.split('#')[0]")==origin+alt['route']
          elif len(labs)>1:
             alt=labs['neuron' if id=='ultra' else 'ultra']
             assert sel('#alternative').evaluate("e=>e.href.split('#')[0]")==origin+alt['route']
          sel('#stepped').click()
          sel('#ticks button').first.click()
          assert sel('#art').evaluate('e=>getComputedStyle(e).fontVariationSettings')=='"PLAY" 0'
          sel('#next').click()
          assert sel('#art').evaluate('e=>getComputedStyle(e).fontVariationSettings')=='"PLAY" 1'
          sel('#ticks button').last.click()
          assert sel('#art').text_content().split('|')[1]==(model/'noise.txt').read_text().strip()
          with p.expect_download() as evt:sel('#download').click()
          digest=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
          expected=digest(raw_font(variant['folder'],variant['slug'])) if draft else variant['identity']['ttf']
          assert digest(evt.value.path())==expected
          print('Verified',variant['slug'],'download against original TTF.',flush=True)
       else:
          game=sel({'dither':'#screen','vista':'#screen','lantern':'#port','cube':'#game','classic':'pre','atlas':'#screen' if sel('#screen').count() else 'pre'}.get(id,'#display'))
          game.wait_for(state='visible')
          assert game.text_content()
          if id=='classic':
             assert sel('a[href="../../#collection"]').count()==1
             assert sel('a[download]').evaluate('e=>e.href')==origin+'neuron/classic/Neuron.ttf'
          if id in ('dither','vista','atlas') and sel('#roll').count():
             initial=game.text_content()
             sel('#roll').click()
             p.wait_for_timeout(550)
             assert game.text_content()!=initial
             with p.expect_download() as evt:sel('#get').click()
             assert evt.value.path().read_bytes()==(site/id/(title+'.ttf')).read_bytes()
       assert assertFit(p),id
       for width in [390,320]:
          resize(p,width,845)
          if not assertFit(p):stale.append((id,'overflow '+str(width)))
       reviewed.append(id)
       print('OK',address[len(origin):],flush=True)
    assert not stale,stale
    assert not errs,errs
    print('Checked',len(reviewed),'destinations',flush=True)
 with browser(dict(java_script_enabled=False)) as (bc,errs):
    p=bc.new_page();p.set_default_timeout(90000)
    for page in ['facet','flight','orbit','film','dither','vista','atlas','neuron/classic']+[v['route'].rstrip('/') for v in variants]:
       if 'new' in sys.argv and not page.startswith('neuron'):continue
       goto(p,origin+page+'/proof.html')
       assert p.locator('script,canvas,video').count()==0,page
       assert p.locator('pre').first.text_content(),page
    assert not errs,errs
    print('Proofs loaded with JavaScript disabled.',flush=True)
if __name__=='__main__':
 with local(site) as origin:
    if 'film' not in sys.argv:inspect(origin)
    if 'new' not in sys.argv:inspect_film(origin)

