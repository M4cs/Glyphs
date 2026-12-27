from pathlib import Path
import sys,os,io
from PIL import Image,ImageStat,ImageChops
here=Path(__file__).resolve().parent
sys.path.insert(1,str(here.parents[1]/'qa'))
from browser import browser,assertFit,resize
def d(a,b):return sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3
def test(path,extended=False):
 with browser(dict(java_script_enabled=False)) as (ctx,err):
    p=ctx.new_page()
    p.goto(path.as_uri());field=p.locator('pre')
    def frame():return Image.open(io.BytesIO(field.screenshot())).convert('RGB')
    def word(s):
        p.locator('#edit').check()
        field.click();p.keyboard.press('Control+a');p.keyboard.insert_text(s)
        assert field.inner_text()==s
        p.locator('#edit').uncheck()
        return frame()
    p.wait_for_timeout(300)
    a=frame()
    p.wait_for_timeout(1790);b=frame()
    assert d(a,b)>5
    p.locator('#spin').uncheck()
    finish=frame()
    assert len(finish.getcolors(1000000))>50
    assert d(finish,word('an astronaut and a fox in a library'))>7
    p.screenshot(path=here.parent/'check'/'atlas-edit.png')
    x=word('a dog on a beach at sunset')
    y=word('a malamute on a beach at sunset')
    assert d(x,y)==0,d(x,y)
    assert d(y,word('a dog on a beach at sunset 1183'))>.01
    if extended:
        assert d(word('three cats'),word('cat and cat and cat'))==0
        assert d(word('a red dragon'),word('a blue dragon'))>1
        assert d(word('an astronaut'),word('an astronaut in space'))==0
        assert d(word('fox'),word('FOX'))==0
        resize(p,390,830);assert assertFit(p)
        assert d(word('a robot on a street at midnight'),word('sunset in the mountains'))>10
        assert d(word('a fox and a wolf in a forest'),word('a wolf and a fox in a forest'))>2
    assert not err,err
    print('PASS',os.getenv('QA_BROWSER','chrome'),path.name,round(d(a,b),1),flush=True)
if __name__=='__main__':
 test(here/'out'/'Atlas-noJS.html',True)
 if 'both' in sys.argv:test(here/'out'/'index.html')
