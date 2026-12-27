"""Independent categorical sampler and HarfBuzz verifier. Requires numpy and uharfbuzz."""
from pathlib import Path
import numpy as np
import json,uharfbuzz as hb,sys,hashlib,time,statistics,random
from collections import defaultdict
d=Path(__file__).resolve().parent/'out'
m=json.loads((d/'Dither.json').read_bytes())
binary=(d/'Dither.ttf').read_bytes()
face=hb.Face(binary)
font=hb.Font(face)
n=m['w']*m['h'];K=len(m['subjects']);bins=m['bins'];steps=m['steps']
tables=np.fromfile(d/'reverse.u8',dtype=np.uint8).reshape(steps,27,K*n,2)
def permutation(k,seed):
    p=np.arange(k)
    for i in reversed(range(1,k)):
        seed=(1664525*seed+1013904223)&0xffffffff
        j=(seed*(i+1))>>32
        p[i],p[j]=p[j],p[i]
    return p
hi=permutation(100,310705);lo=permutation(100,192708)
initial=permutation(10000,871361)
draws=[permutation(10000,554231+761*i) for i in range(steps)]
def sample(subject,seed,flat=False):
    sequence=(np.arange(n)+hi[seed//100]*100+lo[seed%100])%10000
    noise=initial[sequence]
    x=noise*3//10000
    yield x
    for t,table in enumerate(tables):
        noise=draws[t][noise]
        u=noise*bins//10000
        q=np.pad(x,1)
        ctx=x+3*q[:-2]+9*q[2:] if not flat else x
        bounds=table[ctx,subject*n+np.arange(n)]
        x=(u[:,None]>=bounds).sum(1)
        yield x
times=[]
def shape(txt,step=None):
    font.set_variations({} if step==None else {'PLAY':step})
    b=hb.Buffer();b.add_str(txt);b.guess_segment_properties()
    t=time.perf_counter()
    try:hb.shape(font,b)
    except Exception as e:raise AssertionError([txt,step,repr(e)]) from e
    times.append((time.perf_counter()-t)*1000)
    g=np.fromiter((i.codepoint for i in b.glyph_infos),np.int32)
    if len(g)!=2+3*n or g[0]!=m['background'] or g[-1]!=2:
        raise AssertionError((txt,step,len(g),list(g[:10]),list(g[-10:])))
    return g[1:-1].reshape(n,3)
def compare(p,s,num,style=0,allsteps=True):
    text=m['colors'][p][0]+' '+m['subjects'][s]+f' {num:04d}'
    if style==1:text='a '+text
    if style==2:text=text.replace(' ','-')
    if style==3:text=text.upper()
    if style==4:text=text.title()
    seq=list(sample(s,num))
    for i in (range(steps+1) if allsteps else [None]):
        got=shape(text,i)
        out=seq[steps if i==None else i]
        expect=np.stack([np.full(n,m['blank']),np.array(m['states'])[out],
          np.array(m['paints'][p])[out*n+np.arange(n)]],axis=1)
        if not np.array_equal(got,expect):
            error=np.where((got!=expect).any(1))[0]
            j=error[0]
            raise AssertionError((text,i,len(error),j,int(out[j]),got[j],expect[j]))
    return seq[-1]
def main(repeat=4):
    rng=random.Random(851)
    diverse=defaultdict(set)
    for p,col in enumerate(m['colors']):
        for s,name in enumerate(m['subjects']):
            for j in range(repeat):
                seed=rng.randrange(10000)
                if j<2:seed=(0,9999)[j]
                x=compare(p,s,seed,j%5,j%2==0)
                diverse[name].add(bytes(x.astype('uint8')))
        print('Verified',col[0],flush=True)
    print('Unique categorical outputs per subject:',{k:len(v) for k,v in diverse.items()})
    print('PASS',len(times),'draws',len(times)*n,'site comparisons. Median shape time %.3f ms'%statistics.median(times),hb.version_string())
    print(hashlib.sha256(binary).hexdigest())
if __name__=='__main__':main(int(sys.argv[1]) if len(sys.argv)>1 else 4)

