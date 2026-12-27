"""An independent read by fontTools plus the Python HarfBuzz binding."""
from pathlib import Path
import io,json,random,struct
from fontTools.ttLib import TTFont
import uharfbuzz as hb
root=Path(__file__).parents[1]
catalog=json.loads((root/'cache/catalog.json').read_text())
for m in catalog:
    stem=m['title'].replace(' ','')
    binary=(root/('classic' if m.get('classic') else 'cache')/(stem+'.ttf')).read_bytes()
    assert sum(struct.unpack('>'+str(len(binary)//4)+'I',binary))&0xffffffff==0xb1b0afba
    t=TTFont(io.BytesIO(binary),lazy=True,checkChecksums=2)
    for tag in t.reader.keys():_ = t.reader[tag]
    glyphs=t['maxp'].numGlyphs
    assert glyphs==m['stats'].get('glyphs',glyphs)
    assert t['head'].unitsPerEm<=16384 and len(t['hmtx'].metrics)==glyphs
    chars=''.join(m['keys'])+m['start']
    assert all(ord(k) in t.getBestCmap() for k in chars)
    if m.get('bitmap'):
       assert 'sbix' in t
       s=t['sbix'].strikes
       assert list(s)==[m['height']]
       imgs=[g for g in s[m['height']].glyphs.values() if g.imageData]
       assert len(imgs)==m['stats']['sprites']
       assert all(g.graphicType in ['png ','jpg '] for g in imgs)
    else:assert 'COLR' in t and 'CPAL' in t
    font=hb.Font(hb.Face(binary))
    if not m.get('classic'):
       assert t['GSUB'].table.LookupList.LookupCount==m['stats']['lookups']
       assert t['GPOS'].table.LookupList.LookupCount>=1
    def read(s):
       b=hb.Buffer();b.add_str(s);b.guess_segment_properties();hb.shape(font,b)
       adv=sum(g.x_advance for g in b.glyph_positions)
       assert round(adv*m['height']/t['head'].unitsPerEm)==m['width'],(stem,len(s),adv)
       ids=[g.codepoint for g in b.glyph_infos]
       if m.get('reader'):
          r=m['reader'];num=dict(r['integer'])
          h=ids.index(r['head'])
          assert ids[-1]==r['end'] and len(ids)-h==r['variables']+2
          return [num[g] for g in ids[h+1:-1]]
       return ids
    a=read(m['start']);last=read(m['demo'])
    if m.get('reader'):
       # The fixed line on a variable font must agree with ordinary typing,
       # including every bitmap glyph and positioning adjustment.
       demo=m['demo']
       axis=t['fvar'].axes[0]
       assert axis.axisTag=='PLAY'
       assert axis.minValue==0 and axis.defaultValue==axis.maxValue==len(demo)
       assert t['GSUB'].table.FeatureVariations.FeatureVariationCount==len(demo)
       def display(text,n):
          font.set_variations({'PLAY':n})
          b=hb.Buffer()
          b.add_str(text)
          b.guess_segment_properties()
          hb.shape(font,b)
          return [(g.codepoint,a.x_offset,a.y_offset,a.x_advance,a.y_advance)
                  for g,a in zip(b.glyph_infos,b.glyph_positions)]
       for n in range(len(demo)):
          assert display(demo,n)==display(demo[:n+1],len(demo)),n
       rng=random.Random(121)
       for _ in range(120):
          sample=demo[:rng.randrange(1,len(demo))]+''.join(rng.choices('wasdqefrt',k=170))
          n=rng.randrange(len(demo))
          assert display(sample,n)==display(sample[:n+1],len(demo)),n
       print('Matched',len(demo),'PLAY positions and 120 alternate lines.',flush=True)
       font.set_variations({})
       assert last[0]==5
       assert read(m['demo']+'e')==a
       assert read(m['demo'][:1007]+'t'+m['demo'][1008:])[37]==5
       for i in [0,1,95,500,1024,2048,4096,8191]:
          st=read('x'+'t'*i)
          assert st[2]==i%60,(st[2],i)
    print(stem,glyphs,len(binary),'valid',flush=True)
    t.close()
print('Python HarfBuzz',hb.version_string())

