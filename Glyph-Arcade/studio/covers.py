"""Read actual title screens from the shipped TrueType files, using Chrome."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
items=json.loads(Path('cache/catalog.json').read_text(encoding='utf8'))
out=Path('cache/covers')
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--disable-extensions'],ignore_default_args=['--no-sandbox'])
 for item in items:
    if item.get('solo'):continue
    base=item['title'].replace(' ','')
    home='classic' if item.get('classic') else 'cache'
    src=Path(home,base+'.ttf').absolute().as_uri()
    scale=1 if item.get('bitmap') else 3
    w,h=item['width']*scale,item['height']*scale
    html=f'''<!doctype html><html lang="en"><meta charset="utf-8"><style>
    @font-face{{font-family:reel;src:url("{src}")}}
    body{{margin:0;overflow:hidden;background:#14121b}}
    div{{font:normal {h}px/1 reel;width:{w}px;height:{h}px;white-space:pre;letter-spacing:0;direction:ltr;
    text-rendering:auto;font-kerning:normal;font-feature-settings:"rlig" 1,"kern" 1;overflow:hidden;}}
    </style><div>{item["start"]}</div></html>'''
    (out/'capture.html').write_text(html,encoding='utf8')
    p=b.new_page(viewport={'width':w,'height':h})
    p.on('console',lambda m:print(m.text[:200]))
    p.goto((out/'capture.html').resolve().as_uri())
    p.evaluate("document.fonts.ready.then(()=>true)")
    assert p.evaluate("document.fonts.check('20px reel','x')")
    frames={item['id']:item['cover']}
    if base=='RecursorII':
        frames.update({name:item['demo'][:n+1] for name,n in [('sunvault',23),('afterburn',364),('crownfall',874),('recurse',1120),('gate',330),('build',806),('attack',1058)]})
    for f,hist in frames.items():
        p.evaluate("h=>document.querySelector('div').textContent=h",hist)
        p.screenshot(path=out/(f+'.png'))
        print(f,len(hist))
    p.close()
 b.close()

