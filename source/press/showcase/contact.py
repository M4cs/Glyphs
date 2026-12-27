"""Render contact sheets and linked examples directly in a script-free browser."""
from pathlib import Path
from paths import model_dir,raw_font
import argparse, hashlib, html, json, os, sys
sys.path.insert(0,str(Path('qa').resolve()))
from browser import browser,goto,resize
s=Path('showcase').resolve()
check=s/'check'
check.mkdir(exist_ok=True)
art=s/'art'
examples=json.loads((s/'prompts.json').read_bytes())
parser=argparse.ArgumentParser()
parser.add_argument('--review',help='Draft list of one prompt per line')
parser.add_argument('--prefix',default='wall')
parser.add_argument('--model',default=os.getenv('MODEL','xl'))
parser.add_argument('--record',action='store_true')
parser.add_argument('--start',default=0,type=int)
parser.add_argument('--end',default=None,type=int)
args=parser.parse_args()
folder=model_dir(args.model)
spec=json.loads((folder/'spec.json').read_bytes())
noise=(folder/'noise.txt').read_text().strip()
width,height=spec['w'],spec['h']
font=raw_font(args.model)
hash_of=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert len(noise)==width*height*spec.get('channels',1)
if args.review:
    assert not args.record
    prompts=[(q.strip(),'5218') for q in Path(args.review).read_text(encoding='utf8').splitlines() if q.strip()]
else:
    prompts=examples['wall']
if args.record:
    assert args.start==0 and args.end is None
    assert len(prompts)==len(set(t for t,key in prompts))
    assert len(prompts)%4==0
if __name__=='__main__':
    unit=4 if width==72 else 3
    w,h=width*unit,height*unit
    cols=4
    limit=12
    digests=[]
    shots=prompts[args.start:args.end]
    with browser(dict(java_script_enabled=False)) as (ctx,errors):
        p=ctx.new_page();p.set_default_timeout(180000)
        for batch in range(0,len(shots),limit):
            part=shots[batch:batch+limit]
            content=f'''<!doctype html><html lang="en"><meta charset=utf-8><title>Contact sheet</title><style>
            @font-face{{font-family:XL;src:url("{font.as_uri()}")}}
            @font-face{{font-family:Mono;src:url("../seed/type/mono.woff2")}}
            *{{margin:0;box-sizing:border-box}}
            body{{background:#101722;color:#fff;display:grid;grid-template-columns:repeat({cols},{w}px)}}
            pre{{font:{h}px/1 XL;height:{h}px;width:{w}px;letter-spacing:0;direction:ltr;white-space:pre;overflow:hidden;font-kerning:normal;font-feature-settings:'rlig' 1,'kern' 1;font-variation-settings:'PLAY' {spec["steps"]}}}
            code{{display:flex;align-items:center;font:12px/1.3 Mono;padding:0 8px;color:white;letter-spacing:-.035em;height:42px}}
            </style>'''
            for prompt,key in part:
                assert key.isdigit() and len(key)==4 and '|' not in prompt
                line=prompt+' '+key+'|'+noise
                content+='<div><pre translate="no">'+html.escape(line)+'</pre><code>'+html.escape(prompt)+'</code></div>'
            page=check/(args.prefix+str(batch//limit)+'.html')
            page.write_text(content,encoding='utf8')
            resize(p,cols*w,((len(part)+cols-1)//cols)*(h+42))
            goto(p,page.as_uri())
            assert p.evaluate("document.fonts.check('1em XL')")
            p.screenshot(path=page.with_suffix('.png'))
            if args.record:
                for i,(phrase,key) in enumerate(part):
                    snap=art/f'line-{i+batch}.png'
                    node=p.locator('pre').nth(i)
                    assert node.text_content()==phrase+' '+key+'|'+noise
                    p.screenshot(path=snap,clip=node.bounding_box())
                    digests.append(hash_of(snap))
            print('Captured',page.name,len(part),'lines',flush=True)
        assert not errors,errors
    if args.record:
        meta=dict(noise=hash_of(folder/'noise.txt'),ttf=hash_of(font),prompts=prompts,shots=digests)
        (art/'lines.json').write_text(json.dumps(meta,indent=2)+'\n',encoding='utf8',newline='\n')

