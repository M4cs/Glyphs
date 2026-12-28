"""Regression tests for Trail and the original 19-subject Harbor, including their kits."""
import io, tempfile, zipfile, sys, hashlib
from pathlib import Path
from contextlib import nullcontext
from urllib.parse import urlsplit, parse_qs
from PIL import Image
from playwright.sync_api import sync_playwright
from browser import local, assertFit
import browser as qa
SITE=Path(qa.__file__).resolve().parents[3]/'site'
# The original kit keeps its name even though the public editor has moved.
EDITORS={'trail':'trail','harbor':'harbor-19'}
def start(b,scripts=True,width=1350):
 pg=b.new_page(java_script_enabled=scripts,viewport={'width':width,'height':960})
 pg.set_default_timeout(14000);pg.set_default_navigation_timeout(92000)
 pg.on('pageerror',lambda e:errors.append(str(e)[:170]))
 pg.on('console',lambda msg:errors.append(msg.text[:160]) if msg.type=='error' and 'favicon.ico' not in msg.text else None)
 # Inspect the editor's proposed clipboard value without writing the system clipboard.
 if scripts:
  pg.add_init_script("""Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{window.testCopy=s}}})""")
 return pg
def goto(pg,url):
 pg.goto(url,wait_until='load')
 pg.evaluate("document.fonts.ready.then(()=>true)")
 pg.wait_for_timeout(100)
 assertFit(pg)
def change_width(pg):
 for width in (320,375,390,720,768,820,1024,1440):
  pg.set_viewport_size(dict(width=width,height=960));pg.wait_for_timeout(45);assertFit(pg)
def match(pg,selector,preview):
 # Compare the centers of the 192 by 128 pixel cells to the unscaled native proof.
 loc=pg.locator(selector).first
 loc.scroll_into_view_if_needed()
 box=loc.bounding_box()
 assert box and box['width']>200,(selector,box)
 snap=Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
 src=Image.open(preview).convert('RGB')
 assert src.size==(192,128)
 grid=[(x,y) for x in range(6,187,3) for y in range(7,123,3)]
 score=sum(snap.getpixel((int(box['x']+(x+.5)*box['width']/192),int(box['y']+(y+.5)*box['height']/128)))==src.getpixel((x,y)) for x,y in grid)/len(grid)
 assert score>.9,(selector,box,score,pg.url)
 return round(score,3)
def check_gallery(p,editor):
 # Offscreen or visually hidden font spans can still be expensive. Remove them entirely.
 card='.example' if editor else '.tile'
 assert p.locator(card+' .print').count()==0
 assert p.locator(card+' img.capture[loading=lazy][decoding=async]').count()==19
 assert p.locator('.print:visible').count()==1
 if editor:
  assert p.locator('#left').text_content()==p.locator('#right').text_content()==''
def check_compare(p):
 p.locator('#inspect summary').click()
 p.wait_for_function("()=>document.querySelector('#right').textContent.length>12000")
 assert p.locator('#left').text_content()==p.locator('#art').text_content()
 right=p.locator('#right').text_content()
 p.evaluate("""()=>{
  window.changes=[0,0];
  for(const [i,id] of ['left','right'].entries()){
   new MutationObserver(()=>window.changes[i]++).observe(document.getElementById(id),{childList:true,subtree:true,characterData:true});
  }
  const n=document.getElementById('alternate');
  for(const value of [2,23,237,2371]){n.value=value;n.dispatchEvent(new Event('input'))}
 }""")
 p.wait_for_function("()=>window.changes[1]>0")
 assert p.evaluate('window.changes')==[0,1] and p.locator('#right').text_content()!=right
 p.locator('#inspect summary').click()
 p.wait_for_function("()=>!document.querySelector('#right').textContent && !document.querySelector('#left').textContent")
 check_gallery(p,True)
def interact(b,origin,k,local_kit=False):
 folder=SITE/'neuron'/EDITORS[k]
 base=origin if local_kit else origin+'neuron/'+EDITORS[k]+'/'
 url=base+('index.html' if local_kit else '')
 first=(folder/'inputs.txt').read_text().splitlines()[0]
 p=start(b)
 goto(p,url)
 if k=='harbor':check_gallery(p,True)
 picture=p.locator('#art')
 assert picture.text_content()==first
 score=match(p,'#art',folder/'preview.png')
 change_width(p)
 p.get_by_role('button',name='Show text',exact=True).click()
 assert picture.text_content()==first and p.locator('#toggle').get_attribute('aria-pressed')=='true'
 p.locator('#toggle').click()
 assert picture.text_content()==first
 if k=='harbor':case,seed='a cat',18;ref='p6'
 else:case,seed='a pelican riding a bicycle in a rainbow valley',0;ref='pelican'
 p.fill('#prompt',case);p.fill('#seed',str(seed))
 p.click('#go' if k=='harbor' else '#run')
 second=(folder/'inputs'/(ref+'.txt')).read_text('ascii').strip()
 assert picture.text_content()==second,(k,'test line',picture.text_content()[:50],second[:50])
 p.click('#copy')
 assert p.evaluate('window.testCopy')==second
 p.click('#stage')
 p.locator('#stage').press('Home');p.wait_for_timeout(80)
 assert p.input_value('#stage')=='0'
 p.click('#replay')
 end=16 if k=='harbor' else 8
 p.wait_for_function('n=>+document.querySelector("#stage").value===n',arg=end,timeout=23000)
 assert picture.text_content()==second
 if k=='harbor':check_compare(p)
 if not local_kit:
  p.click('#link');link=p.evaluate('window.testCopy')
  assert link.startswith(url+'#prompt=') and parse_qs(urlsplit(link).fragment)==dict(prompt=[case],seed=[str(seed)]),link[:105]
  p.click('#next');assert picture.text_content()!=second
  goto(p,link)
  assert picture.text_content()==second
  assert p.input_value('#prompt')==case and int(p.input_value('#seed'))==seed
  assert p.locator('#ttf').get_attribute('href')=='Neuron-'+k.title()+'.zip'
  if k=='trail':
   p.locator('#examples button').first.click()
   assert picture.text_content()==first
   p.select_option('#thing',label='apple');p.click('#composeRun')
   assert 'apple' in picture.text_content().split('|')[0]
  else:
   p.locator('.example').first.click()
   assert picture.text_content()==first
   p.fill('#prompt','waqqqxyz');p.click('#go')
   assert picture.text_content()==first and 'No known subject' in p.locator('#hint').text_content()
 p.close()
 p=start(b,False)
 goto(p,base+'proof.html')
 if k=='harbor':check_gallery(p,False)
 assert not p.locator('script').count()
 assert p.locator('article:visible pre').first.text_content()==first
 still=match(p,'article:visible pre',folder/'preview.png')
 p.locator('#pick-'+ref).locator('..').click()
 assert p.locator('article:visible pre').first.text_content()==second
 if k=='harbor':check_gallery(p,False)
 p.locator('#step-0').locator('..').click();assert p.locator('#step-0').is_checked()
 p.locator('#raw').locator('..').click();assert p.locator('#raw').is_checked()
 assert p.locator('article:visible pre').first.text_content()==second
 p.close()
 if k=='harbor':
  p=start(b,False,390)
  goto(p,base+'one.html')
  assert not p.locator('script').count()
  for i in range(4):
   p.locator('label[for="view'+str(i)+'"]').click()
   line=p.locator('pre:visible').first
   a=line.text_content();p.locator('label[for="flip'+str(i)+'"]').click()
   c=line.text_content()
   assert len(a)==len(c)==12303 and [j for j,(x,y)in enumerate(zip(a,c))if x!=y]==[9]
  p.close()
 print(EDITORS[k],'offline kit' if local_kit else url,'preview matches',score,still,'control checks passed',flush=True)
def test(b,origin):
 page=start(b,False)
 goto(page,origin)
 change_width(page)
 assert page.locator('.entry').count()==30
 for slug in ('harbor','harbor-19','trail'):
  entry=page.locator('.entry[data-id="'+slug+'"]')
  assert entry.count()==1 and entry.get_attribute('href')=='neuron/'+slug+'/'
 # The active Harbor 85 link must reproduce the exact sample shown without JS.
 main=page.locator('#neuron .actions .open-line:visible')
 assert main.count()==1
 href=main.get_attribute('href')
 assert href==page.locator('#neuron .hb-picture:visible').get_attribute('href')
 assert urlsplit(href).path=='neuron/harbor/'
 line=page.locator('#neuron .read-line:visible')
 assert parse_qs(urlsplit(href).fragment)==dict(v=['85'],prompt=[line.locator('b').text_content()],seed=[line.locator('small').text_content().removeprefix('Seed ')])
 assert page.locator('#neuron .actions [href="neuron/harbor/proof.html"]').count()==1
 assert page.locator('#trail .launch[href="neuron/trail/"]').count()==1
 assert page.locator('#xl').count()==page.locator('#engine').count()==1
 page.close()
 for k,slug in EDITORS.items():
  interact(b,origin,k)
  if origin.startswith('http://127.0.0.1:'):
   with tempfile.TemporaryDirectory(prefix='qa-neuron-')as d:
    with zipfile.ZipFile(SITE/'neuron'/slug/('Neuron-'+k.title()+'.zip'))as z:
     assert all((Path(d)/name).resolve().is_relative_to(Path(d).resolve())for name in z.namelist())
     z.extractall(d)
    for row in (Path(d)/'SHA256SUMS.txt').read_text().splitlines():
     digest,name=row.split('  ',1)
     assert hashlib.sha256((Path(d)/name).read_bytes()).hexdigest()==digest
    interact(b,Path(d).resolve().as_uri()+'/',k,True)
if __name__=='__main__':
 errors=[]
 if len(sys.argv)>1:assert sys.argv[1] in ['https://glyphs.maxbridgland.com','https://glyphs-production.up.railway.app']
 server=nullcontext(sys.argv[1]+'/') if len(sys.argv)>1 else local(SITE)
 with server as base, sync_playwright() as pw:
  chrome=pw.chromium.launch(channel='chrome',headless=True,ignore_default_args=['--no-sandbox'],args=['--disable-extensions'])
  try:test(chrome,base)
  finally:chrome.close()
 assert not errors,errors
 print('All checks passed')
