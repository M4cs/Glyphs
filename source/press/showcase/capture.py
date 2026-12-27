"""Capture authentic model text as thumbnails and social cards. The hero always uses live text."""
from pathlib import Path
from paths import model_dir,raw_font
import html,sys,os,json
sys.path.insert(0,str(Path('qa').resolve()))
from browser import browser,goto,resize
show=Path('showcase').resolve()
art=show/'art'
check=show/'check'
check.mkdir(exist_ok=True)
examples=json.loads((show/'prompts.json').read_text(encoding='utf-8-sig'))
main=os.getenv('MODEL','xl')
extra=os.getenv('ULTRA')
maximum=os.getenv('MAX_MODEL')
model_prompts=examples['prism' if main in ('prism','ultra') else 'xl']
release='share' in sys.argv
review='review' in sys.argv
def sample(p,which,prompts,slug,folder,thumbnail,index,prefix):
    source=model_dir(which)
    spec=json.loads((source/'spec.json').read_bytes())
    noise=(source/'noise.txt').read_text().strip()
    unit=8 if spec['w']>96 else 12
    w,h=spec['w']*unit,spec['h']*unit
    url=raw_font(which,slug).as_uri()
    for i,v in enumerate(prompts):
       if release and i!=index:continue
       if not (v[-5]==' ' and v[-4:].isdigit()):v+=' 5218'
       body=f'''<!doctype html><meta charset=utf-8><style>
       @font-face{{font-family:N;src:url("{url}")}}
       *{{margin:0}}body{{background:#111827;color:white}}pre{{font:{h}px/1 N;height:{h}px;width:{w}px;letter-spacing:0;white-space:pre;font-feature-settings:'rlig' 1,'kern' 1;font-kerning:normal;overflow:hidden;font-variation-settings:"PLAY" {spec["steps"]}}}
       </style><pre>{html.escape(v+'|'+noise)}</pre>'''
       dst=check/f'{prefix}{i}.html';dst.write_text(body,encoding='utf-8')
       resize(p,w,h);goto(p,dst.as_uri())
       p.screenshot(path=dst.with_suffix('.png'))
       if i==index and release:(art/(thumbnail+'.png')).write_bytes(dst.with_suffix('.png').read_bytes())
       print('Rendered',v,flush=True)
def run():
 assert not (review and release)
 with browser({'java_script_enabled':False}) as (bc,err):
    p=bc.new_page()
    p.set_default_timeout(90000)
    if release:
       for label in (['gallery','lab']+(['ultra'] if extra else [])+(['max'] if maximum else [])):
          resize(p,1200,630)
          goto(p,(check/(label+'-share.html')).as_uri())
          assert p.locator('h1').evaluate('e=>e.scrollWidth<=e.clientWidth')
          p.screenshot(path=art/(label+'-share.png'))
          print('Captured',label,flush=True)
    sample(p,main,model_prompts,'Neuron-XL','out','neuron',2,'art')
    if extra:sample(p,extra,[examples['ultra']],'Neuron-Ultra','ultra','ultra',0,'art-hi-')
    if maximum:sample(p,maximum,[examples['max']],'Neuron-Max','max','max',0,'art-max-')
    assert not err,err
if __name__=='__main__':run()
