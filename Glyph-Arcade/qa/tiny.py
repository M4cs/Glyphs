from browser import *
import io
from PIL import Image,ImageChops,ImageStat
file=Path(sys.argv[1]).resolve()
assert file.stat().st_size<=2048
with browser(dict(java_script_enabled=False)) as (c,errors):
 p=c.new_page()
 p.goto(file.as_uri())
 field=p.locator('pre')
 p.wait_for_timeout(480)
 text=file.with_name('RecursorII.txt').read_text()
 assert field.inner_text()==text
 def which():return field.evaluate('e=>getComputedStyle(e).fontVariationSettings')
 print('position',which(),flush=True)
 p.screenshot(path=out/'tiny.png')
 def view():return Image.open(io.BytesIO(field.screenshot())).convert('RGB')
 def delta(a,b):return sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3
 start=view()
 print('image',start.size,ImageStat.Stat(start).stddev,flush=True)
 assert min(ImageStat.Stat(start).stddev)>25
 p.locator('#play').check()
 p.wait_for_timeout(660)
 p.locator('#play').uncheck()
 first=view()
 print('position',which(),'moved',delta(start,first),flush=True)
 assert delta(start,first)>12
 assert field.inner_text()==text
 p.locator('#raw').check()
 p.screenshot(path=out/'tiny-type.png')
 assert field.evaluate('e=>e.scrollHeight')<=432
 assert delta(view(),first)>20
 p.locator('#raw').uncheck()
 assert delta(view(),first)<.1
 field.click()
 p.keyboard.press('End')
 p.wait_for_timeout(100)
 assert which()=='normal'
 ending=view()
 p.keyboard.type('e')
 assert field.inner_text()==text+'e'
 p.locator('b').click()
 assert which()=='"PLAY" 0'
 field.click()
 p.keyboard.press('End')
 p.keyboard.press('Backspace')
 assert field.inner_text()==text
 assert delta(ending,view())<.2
 assert not errors,errors
 print('Tiny HTML checked',flush=True)

