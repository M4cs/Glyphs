from studio import *
import json,hashlib,zipfile
from io import BytesIO
from PIL import Image
exports=root/'qa'/'downloads';exports.mkdir(exist_ok=True)
def save(p,which):
 with p.expect_download(timeout=30000) as download:
    p.locator('.downloads [data-cmd='+which+']').click()
 f=download.value
 name=exports/f.suggested_filename
 f.save_as(name)
 print(which,name.name,name.stat().st_size,flush=True)
 return name
def edit(p,cmds):
 s=p.locator('.source')
 for before,after in cmds:
    text=s.input_value()
    assert before in text
    s.fill(text.replace(before,after,1))
 p.keyboard.press('Control+Enter')
 active(p)
def loadNew(p,id):
 cmd(p,'open').click()
 p.locator('[data-id="'+id+'"]').click()
 if p.locator('[data-cmd=discard]').count():
    cmd(p,'discard').click()
 p.wait_for_timeout(250)
 active(p)
def paint(p,x,y,w,h):
 b=p.locator('canvas.drawing').bounding_box()
 p.mouse.click(b['x']+(x+.5)*b['width']/w,b['y']+(y+.5)*b['height']/h)
def signature(path):
 return hashlib.sha256(path.read_bytes()).hexdigest()
def upload(p,path):
 cmd(p,'open').click()
 p.locator('.chooser input[type=file]').set_input_files(path)
 p.wait_for_timeout(600)
 if p.locator('[data-cmd=discard]').count():cmd(p,'discard').click()
 p.locator('.chooser').wait_for(state='detached')
 active(p)
def shut(p):
 p.locator('dialog[open] [data-dismiss]').first.click()
 p.wait_for_timeout(100)
def makeAssets():
 # Use the actual rendered gallery images as sample source data.
 folder=exports/'images';folder.mkdir(exist_ok=True)
 paths=[]
 for i,n in enumerate(['afterburn','crownfall','recursorii']):
    target=folder/('pose'+str(i+1)+'.png')
    target.write_bytes((root/'cache/covers'/(n+'.png')).read_bytes())
    paths.append(target)
 return paths
def build(p):
 cmd(p,'build').click()
 active(p)
def clickTab(p,t):
 tab(p,t)
 p.wait_for_timeout(100)


def vector(p):
 clickTab(p,'Code')
 s=p.locator('.source')
 original=s.input_value()
 s.fill('var broken: 3..0 = 3\ntick {}\ndraw {}')
 p.keyboard.press('Control+Enter')
 p.locator('.build-state.bad').wait_for()
 assert 'Line 1' in p.locator('.build-state').inner_text()
 assert p.locator('.game-line').is_visible()
 snap(p,'bad')
 p.locator('.build-state button').click()
 assert p.locator('.gutter .err').count()==1
 s.fill(original);build(p)
 p.keyboard.press('Control+s')
 p.get_by_text('Saved locally',exact=True).wait_for()
 clickTab(p,'Map')
 p.locator('.tiles button').first.click()
 paint(p,1,0,11,7)
 cmd(p,'undo').click();cmd(p,'redo').click()
 clickTab(p,'Sprites')
 p.locator('.palette button').nth(2).click()
 paint(p,0,0,16,16)
 cmd(p,'undo').click();cmd(p,'redo').click()
 clickTab(p,'Game')
 p.locator('[name=title]').fill('Fruit Patch')
 p.locator('[name=rate]').fill('10')
 p.locator('#axis').check()
 build(p)
 p.locator('.glass').click()
 p.keyboard.press('w');p.keyboard.press('w')
 assert p.locator('.game-line').text_content()=='xww'
 cmd(p,'record').click();build(p)
 cmd(p,'export').click()
 source=save(p,'glyph')
 data=json.loads(source.read_text('utf8'))
 assert data['maps']['garden']['rows'][0][1]=='#'
 assert data['sprites']['bunny'][0][0]=='k'
 assert data['title']=='Fruit Patch' and data['demo']=='xww'
 assert data['playhead']==len(data['demo'])
 player=save(p,'css')
 code=player.read_text('utf8')
 assert '"PLAY"' in code and '>xww</' in code and '<script' not in code
 command=save(p,'run')
 assert command.read_text()=='xww'
 pure=save(p,'font')
 sha=signature(pure)
 proof=save(p,'proof')
 with zipfile.ZipFile(proof) as z:
    assert z.namelist()==['FruitPatch-tiny.html','FruitPatch.ttf']
    assert z.read('FruitPatch.ttf')==pure.read_bytes()
    demo=z.read('FruitPatch-tiny.html')
    assert b'>xww<' in demo and b'<script' not in demo
    z.extractall(exports/'sample')
 sample=p.context.new_page()
 sample.goto((exports/'sample/FruitPatch-tiny.html').as_uri())
 sample.wait_for_timeout(240)
 snap(sample,'fruit-example')
 assert sample.locator('pre').inner_text()=='xww'
 sample.locator('#play').check()
 sample.wait_for_timeout(450)
 assert sample.locator('pre').evaluate('e=>getComputedStyle(e).fontVariationSettings')=='"PLAY" 2'
 sample.close()
 p.locator('.embed').check()
 wrapped=save(p,'font')
 html=save(p,'current')
 assert 'GARC' in wrapped.read_bytes()[:400].decode('latin1')
 assert 'script>' not in html.read_text('utf8')
 shut(p)
 upload(p,wrapped)
 cmd(p,'export').click()
 assert signature(save(p,'font'))==sha
 shut(p)
 upload(p,source)
 cmd(p,'verify').click()
 cmd(p,'report').wait_for()
 with p.expect_download() as d:cmd(p,'report').click()
 print('checked',json.loads(Path(d.value.path()).read_text('utf-8'))['checked'])
 cmd(p,'open').click()
 p.locator('.draft-open').first.click()
 p.wait_for_function("document.querySelector('.open-name').textContent.includes('Bramble')")
 active(p)
 print('Draft restored',flush=True)
 cmd(p,'new').click()
 p.wait_for_function("document.querySelector('.open-name').textContent.includes('My Game')")
 active(p)
 clickTab(p,'Images')
 cmd(p,'add').click()
 p.locator('[name=label]').fill('reel')
 p.locator('[name=files]').set_input_files(makeAssets())
 p.locator('.import-form [type=submit]').click()
 p.locator('.image-surface canvas').wait_for()
 p.locator('.sequence [data-cmd=next]').click()
 p.wait_for_function("document.querySelector('.art-detail p').textContent.includes('2 of 3')")
 snap(p,'import')
 clickTab(p,'Code')
 edit(p,[('reel(0, 0, 0)','reel(moves % 3, 0, 0)')])
 p.locator('.glass').click()
 p.keyboard.press('d')
 p.wait_for_timeout(200)
 assert p.locator('.game-line').text_content()=='xd'
 snap(p,'import-preview')
 cmd(p,'export').click()
 p.locator('.embed').check()
 new=save(p,'font');shut(p)
 upload(p,new)
 p.locator('.glass').click()
 p.keyboard.press('d');p.wait_for_timeout(100)
 snap(p,'reimport')
 cmd(p,'verify').click();cmd(p,'report').wait_for()
 clickTab(p,'Images');p.locator('.image-surface canvas').wait_for()
 with p.expect_download() as d:cmd(p,'png').click()
 f=exports/'replace.png';d.value.save_as(f)
 p.locator('.tools input[type=file]').set_input_files(f)
 p.wait_for_function("!document.querySelector('[data-cmd=revert]').disabled")
 cmd(p,'revert').click();build(p)
 print('Image round trip ok',flush=True)
 loadNew(p,'dungeonii')
 clickTab(p,'Map')
 p.locator('#seed').fill('990')
 cmd(p,'remix').click()
 p.locator('dialog [data-cmd=apply]').click()
 build(p)
 cmd(p,'export').click();f=save(p,'glyph')
 assert json.loads(f.read_text('utf8'))['seed']==990
 shut(p)
 print('Remix ok',flush=True)
def flagship(p):
 p.locator('.glass').wait_for(state='visible')
 p.locator('.transport input').evaluate('el=>{el.value=el.max;el.dispatchEvent(new Event("input"))}')
 p.wait_for_function("document.querySelector('.game-line').textContent.length===1141")
 p.locator('[data-section=trace]').click()
 p.wait_for_timeout(300)
 snap(p,'trace')
 cmd(p,'verify').click()
 cmd(p,'report').wait_for(timeout=60000)
 snap(p,'passed')
 with p.expect_download() as d:cmd(p,'report').click()
 report=json.loads(Path(d.value.path()).read_text('utf-8'))
 assert report['checked']==1141
 print('checked',report['checked'],flush=True)
 p.locator('[data-section=layers]').click()
 assert p.locator('.readback tr').count()>10
 p.locator('[data-section=report]').click()
 assert 'sbix' in p.locator('.readback').inner_text()
 cmd(p,'export').click()
 pure=save(p,'font')
 assert signature(pure)==signature(root/'cache/RecursorII.ttf'),(signature(pure),signature(root/'cache/RecursorII.ttf'))
 p.locator('.embed').check()
 wrapped=save(p,'font')
 assert wrapped.stat().st_size>(root/'cache/RecursorII.ttf').stat().st_size
 shut(p)
 upload(p,wrapped)
 cmd(p,'export').click()
 assert signature(save(p,'font'))==signature(root/'cache/RecursorII.ttf')
 shut(p)
 print('Recompiled from browser-produced TTF',flush=True)
 upload(p,root/'cache'/'RecursorII.ttf')
 print('Reopened the exact unmodified arcade release via the matching bundled project',flush=True)
 clickTab(p,'Code')
 edit(p,[('var coins: 0..99 = 22','var coins: 0..99 = 42')])
 cmd(p,'export').click()
 modified=save(p,'font')
 assert signature(modified)!=signature(root/'cache/RecursorII.ttf')
 shut(p)
 for name in ['sunvault','afterburn','crownfall','recursor','relay','firststeps']:
    loadNew(p,name)
    assert p.locator('.build-state.success').count()
    print('Opened',name)
if __name__=='__main__':
 mode=sys.argv[2] if len(sys.argv)>2 else 'vector'
 with local() as url,browser() as (c,errors):
    p=c.new_page()
    p.set_default_timeout(26000)
    goto(p,urlFor(sys.argv[1],url)+'#studio/'+('recursorii' if mode=='flagship' else 'bramble'))
    active(p)
    try:
       if mode=='flagship':flagship(p)
       else:vector(p)
       assert not errors,errors
       print(mode,'ok.')
    except Exception:
       snap(p,'error-'+mode)
       for sel in ['.build-state','.modal[open] .notice','.verify-state','#toast']:
          print(sel,p.locator(sel).all_text_contents()[:2])
       raise

