from pathlib import Path
import uharfbuzz as hb
import json,sys
p=Path(__file__).resolve().parent/'out'
test=json.loads((p/'test.json').read_bytes())
v=json.loads((p/'vocab.json').read_bytes())
g,w=test['g'],test['words']
types={j:k+str(i) for k,arr in w.items() for i,j in enumerate(arr)}
for k,arr in g.items():
    if type(arr)==list and k not in ['xOffsets','yOffsets','defaultLights']:
        for i,j in enumerate(arr):types[j]=k+str(i)
    if type(arr)==int and k not in ['gap']:types[arr]=k
for k,t in [('o','objects'),('l','lights'),('s','scenes'),('w','weathers'),('c','colors')]:
    for i,j in enumerate(w[k]):types[j]=v[t][i][0] if k=='o' else v[t][i]
for k,t in [('cls','scenes'),('sky','lights'),('grade','lights'),('front','weathers')]:
    for i,j in enumerate(g[k]):types[j]=k+'_'+v[t][i]
font=hb.Font(hb.Face((p/'Test.ttf').read_bytes()))
def show(t):
    buf=hb.Buffer();buf.add_str(t);buf.guess_segment_properties();hb.shape(font,buf)
    row=[types.get(x.codepoint,str(x.codepoint)) for x in buf.glyph_infos]
    print(t,' / ',len(row),' / ',' '.join(x for x in row if x.startswith(('cls','sky_','grade','front','hi','lo','x','y')) or x in [v['objects'][k][0] for k in range(len(w['o']))] or x in v['colors']))
    if 'ALL' in sys.argv:
        for i in range(0,len(row)-1,19):print(' '.join(row[i:i+19]))
for t in [x for x in sys.argv[1:] if x!='ALL'] or [
    'cat','a tiny red fox and a blue dog on the beach at sunset 7128',
    'A little kitten and a large lion in a snowstorm',
    'an astronaut and a fox in a library', 'a flying dragon over a medieval castle at night',
    'an orange cat and a blue planet with northern lights',
    'A robot holding a guitar, in a forest at sunrise.',
    'a golden retriever with a green ball','three mice in the kitchen',
    'two black cats in new york at night in the rain',
    'a big elephant in the desert at sunset 0983',
    'a sailboat on the ocean in a thunderstorm','zyxcat','a foxhole','a submarine in space']:
    show(t)
