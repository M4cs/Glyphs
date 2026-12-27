"""Numeric reference for all Vista stages. Compare with the compiled TTF."""
import time,json,statistics,hashlib,sys
from pathlib import Path
import uharfbuzz as hb
import numpy as np
root=Path(__file__).resolve().parent/'out'
m=json.loads((root/'Vista.json').read_bytes())
binary=(root/'Vista.ttf').read_bytes()
font=hb.Font(hb.Face(binary))
n=m['w']*m['h'];S=n*len(m['subjects']);C=m['symbols'];steps=m['steps']
table=np.fromfile(root/'reverse.u8',np.uint8).reshape(steps,C**3,S,C-1)
def perm(count,seed):
 a=np.arange(count)
 for i in reversed(range(1,count)):
    seed=(1664525*seed+1013904223)&0xffffffff
    j=(seed*(i+1))>>32
    a[i],a[j]=a[j],a[i]
 return a
hi=perm(100,310705);lo=perm(100,192708)
init=perm(10000,871361)
draw=[perm(10000,554231+761*i) for i in range(steps)]
def sample(s,key):
    r=init[(np.arange(n)+100*hi[key//100]+lo[key%100])%10000]
    x=np.searchsorted(np.rint(np.cumsum(m['noise'])*10000),r,side='right')
    yield x
    for t in range(steps):
        r=draw[t][r]
        padded=np.pad(x,1)
        ctx=x+C*padded[:-2]+C**2*padded[2:]
        cuts=table[t,ctx,s*n+np.arange(n)]
        value=r*m['bins']//10000
        x=(value[:,None]>=cuts).sum(1)
        yield x
speeds=[]
def shape(txt,step):
    font.set_variations({} if step==None else {'PLAY':step})
    b=hb.Buffer();b.add_str(txt);b.guess_segment_properties()
    t=time.perf_counter()
    hb.shape(font,b)
    speeds.append(1000*(time.perf_counter()-t))
    return np.array([g.codepoint for g in b.glyph_infos])
def compare(phrase,p,s,key,allsteps=True):
    line=phrase+' %04d'%key
    expected=list(sample(s,key))
    assert not (expected[-1]==C-1).any()
    for k in range(steps+1) if allsteps else [None]:
        x=expected[k if k!=None else -1]
        painted=np.array(m['paints'][p])[x*S+s*n+np.arange(n)]
        want=np.stack([np.full(n,m['blank']),np.array(m['states'])[x],painted],axis=1)
        got=shape(line,k)
        assert len(got)==2+3*n and got[0]==m['background'][p] and got[-1]==2,(line,k,len(got),got[:8])
        if not np.array_equal(got[1:-1],want.flatten()):
            i=np.where(got[1:-1]!=want.flatten())[0][0]//3
            raise AssertionError([line,k,i,got[1+3*i:4+3*i],want[i]])
    return expected[-1]
def run(reps):
    rng=np.random.default_rng(28165)
    vals=[]
    for j in range(reps):
       for i,(txt,p,s) in enumerate(m['phrases']):
          if j%3==1:txt=txt.upper()
          if j%3==2:txt=txt.replace(' ','-')
          key=0 if j==0 else (9999 if j==1 else int(rng.integers(0,10000)))
          vals.append(compare(txt,p,s,key,j==0 or i%12==0))
    print('PASS Vista',len(speeds),'draws,',n*len(speeds),'site comparisons. Median shape time %.3f ms'%statistics.median(speeds),hb.version_string(),flush=True)
    print(hashlib.sha256(binary).hexdigest())
if __name__=='__main__':run(int(sys.argv[1]) if len(sys.argv)>1 else 3)

