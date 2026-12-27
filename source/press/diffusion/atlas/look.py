from pathlib import Path
import sys,os,json,math
here=Path(__file__).resolve().parent
sys.path.insert(1,str(here.parents[1]/'qa'))
from browser import browser
m=json.loads((here/'out'/'Atlas.json').read_bytes())
v=json.loads((here/'out'/'vocab.json').read_bytes())
folder=here.parent/'check'
with browser({'java_script_enabled':False}) as (ctx,errors):
    p=ctx.new_page()
    def display(what,name,width,cols,steps=None,labels=False):
        s=width//16*9;rows=math.ceil(len(what)/cols)
        css=f'''@font-face{{font-family:Test;src:url("../atlas/out/Atlas.ttf")}}
        *{{margin:0}}body{{width:{width*cols}px;display:grid;grid-template-columns:repeat({cols},{width}px);background:#121633}}
        pre{{font:{s}px/1 Test;width:{width}px;height:{s}px;overflow:hidden;letter-spacing:0;font-feature-settings:"rlig" 1,"kern" 1;white-space:pre}}
        small{{display:block;color:#fff;font:13px/25px Consolas;height:25px;text-overflow:ellipsis;overflow:hidden;white-space:nowrap;margin:0 8px}}'''
        html='<!doctype html><html lang=en><meta charset=utf-8><style>'+css+'</style>'
        for i,txt in enumerate(what):
            val=f'font-variation-settings:&quot;PLAY&quot; {steps[i]}' if steps else ''
            html+=f'<div><pre translate=no style="{val}">{txt}</pre>'+('<small>'+txt+'</small>' if labels else '')+'</div>'
        t=folder/'atest.html';t.write_text(html,encoding='utf8')
        p.set_viewport_size({'width':width*cols,'height':rows*(s+25*labels)});p.goto(t.as_uri());p.wait_for_timeout(470)
        p.screenshot(path=folder/(name+'.png'))
        assert not errors,errors
    if 'scene' in sys.argv:
        for j in range(3):display(v['scenes'][j*16:j*16+16],'as'+str(j),320,4,None,True)
    if 'draw' in sys.argv:
        display(['a fox in a forest at sunset','a small robot on the moon','a flying red dragon over a castle','a corgi in the snow','a dog and a cat in a cafe','an astronaut and an alien in outer space','a submarine underwater','a pirate ship on the ocean in a storm','a horse on a beach at sunset','a wizard in a library','a giant panda in a bamboo forest','two black cats on a rainy city street at night'],'ad',432,3,None,True)
        display(['a fox and a dragon in the forest 6472']*8,'asdraw',384,4,list(range(8)))
    if 'core' in sys.argv:display(['a castle at sunset','a moonlit city with fireworks','an aurora in the mountains','cherry blossoms at the temple','neon streets','night in the forest'],'at',480,3,None,True)
    if len(sys.argv)>2 and sys.argv[1]=='demo':display(sys.argv[2:],'ademo',624,2,None,True)
