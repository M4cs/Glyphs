import uharfbuzz as hb, json
from pathlib import Path
from itertools import product
base=Path(__file__).resolve().parent
def test(p,name):
    meta=json.loads((p/(name+'.json')).read_bytes())
    f=hb.Font(hb.Face((p/(name+'.ttf')).read_bytes()))
    def line(phrase):
        b=hb.Buffer();b.add_str(phrase);b.guess_segment_properties()
        hb.shape(f,b)
        return bytes([i.codepoint-meta['states'][0] for i in b.glyph_infos[2:-1:3]])
    bad=[]
    for text,i,j in meta['phrases']:
        target=meta['colors'][i][0]+' '+meta['subjects'][j]
        try:
            a=line(text);b=line(target+' 5218')
            assert len(a)==meta['w']*meta['h'] and a==b
        except Exception as e:bad.append((text,repr(e)))
    print(name,len(meta['phrases']),len(bad),'failures',bad[:10])
    assert not bad
if __name__=='__main__':
    test(base/'vista/out','Vista')
    test(base/'out','Dither')

