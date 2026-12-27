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
labs={'neuron' if v['route']=='neuron/' else 'ultra':v for v in variants}
def inspect(origin):
 with browser() as (bc,errs):
    p=bc.new_page();p.set_default_timeout(90000)
    stale=[]
    p.on('response',lambda r:stale.append((r.url[:95],r.status)) if r.status>=400 else None)
    goto(p,origin)
    entries=p.locator('.entry').evaluate_all("els=>els.map(e=>[e.dataset.id,e.href,e.querySelector('b').innerText])")
    reviewed=[]
    for id,address,title in entries:
       if 'new' in sys.argv and id not in ['studio','neuron','classic','ultra']:continue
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
          if len(labs)>1:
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
 with local(site) as origin:inspect(origin)

