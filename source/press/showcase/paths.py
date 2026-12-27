"""Resolve model data and laboratory artifacts independently from the gallery."""
from pathlib import Path
import gzip, json, os, re

SHOWCASE=Path(__file__).resolve().parent
PRESS=SHOWCASE.parent
OUTPUTS=PRESS.parent.parent/'outputs'
DATA=Path(os.environ.get('GLYPHS_DATA',PRESS/'diffusion')).expanduser().resolve()
LAB=Path(os.environ.get('GLYPHS_LAB',DATA/'lab')).expanduser().resolve()

def lab_dir(edition):
    slug={'Neuron-XL':'','Neuron-Ultra':'ultra','Neuron-Max':'max'}[edition]
    for base in (LAB/'editions'/'site',LAB/'site'):
        if (base/'max'/'index.html').is_file():return base/slug
    return LAB/(slug or 'out')/'site'

def model_dir(name):
    if not re.fullmatch('[a-zA-Z0-9_-]+',name):
        raise ValueError('Expected a model folder name')
    base=DATA/name
    return base/'out' if (base/'out/spec.json').is_file() else base

def raw_font(name,edition='Neuron-XL'):
    """Read the reference TTF, reconstructing the exact download when necessary."""
    direct=model_dir(name)/'Neuron.ttf'
    if direct.is_file():return direct
    source=lab_dir(edition)
    text=(source/'index.html').read_text(encoding='utf8')
    cfg=json.loads(re.search(r'\bconst cfg=(\{[^\n]+\})',text)[1])
    assert cfg['slug']==edition
    if not cfg['compressed']:return source/(edition+'.ttf')
    count=cfg['shards']
    stem=edition+'.ttf.gz'
    parts=[stem] if count==1 else [stem+'.'+str(i+1) for i in range(count)]
    data=gzip.decompress(b''.join((source/k).read_bytes() for k in parts))
    assert len(data)==cfg['bytes'] and data[:4]==bytes([0,1,0,0])
    target=SHOWCASE/'check'/'original'/name/'Neuron.ttf'
    target.parent.mkdir(exist_ok=True,parents=True)
    target.write_bytes(data)
    return target

