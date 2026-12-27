"""Fit position-dependent vector quantizers to semantic patches."""
from pathlib import Path
import numpy as np,time
from field import landscape,subjects,W,H,TW,TH
root=Path(__file__).resolve().parent/'out'
root.mkdir(exist_ok=True)
n=288
train_count=240
K=3
cols=W//TW;rows=H//TH
def medoids(data,k,rng):
    n,h,w=data.shape
    # Features: small spatial averages of three independent tone channels.
    tone=np.array([.15,.32,.46,.67,.86,1.,.12,.41,.02])
    val=tone[data]
    points=np.stack([val,(data==0)*.37,np.isin(data,[6,7,8])*.45],axis=3).astype('float32')
    p=points.reshape(n,h//3,3,w//3,3,3).mean((2,4)).reshape(n,-1)
    tr=p[:train_count]
    # Fixed initialization is deterministic and makes training reproducible.
    order=[int(rng.integers(0,len(tr)))]
    def dist(data,means):
        return (data**2).sum(1,keepdims=True)+(means**2).sum(1)[None,:]-2*data@means.T
    for j in range(1,k):
        weights=np.maximum(dist(tr,tr[order]).min(1),0)
        weights[weights<.0006]=0
        if weights.sum()==0:order.append(order[-1]);continue
        order.append(int(rng.choice(len(tr),p=weights/weights.sum())))
    means=tr[order]
    for _ in range(8):
        ids=dist(tr,means).argmin(1)
        dim=[j for j in range(k) if (ids==j).any()]
        means[dim]=np.stack([tr[ids==j].mean(0) for j in dim])
    best=dist(tr,means).argmin(0)
    best=best[tr[best].mean(1).argsort()]
    labels=dist(p,tr[best]).argmin(1)
    return data[best],labels
def fit():
    rng=np.random.default_rng(59427)
    st=time.perf_counter()
    quantizers=[];encoded=[]
    for j,subject in enumerate(subjects):
        dataset=np.stack([landscape(subject,541453+j*n+i) for i in range(n)])
        tiles=dataset.reshape(n,rows,TH,cols,TW).transpose(1,3,0,2,4).reshape(-1,n,TH,TW)
        records=[medoids(x,K,rng) for x in tiles]
        q=np.stack([r[0] for r in records]);labels=np.stack([r[1] for r in records])
        quantizers.append(q);encoded.append(labels)
        err=np.mean([np.mean(tile!=book[row]) for tile,book,row in zip(tiles,q,labels)])
        print(subject,'quantized disagreement',round(err,4),'elapsed',round(time.perf_counter()-st,1),flush=True)
    np.stack(quantizers).tofile(root/'patches.u8')
    np.save(root/'codes.npy',np.stack(encoded).astype('uint8'))
if __name__=='__main__':fit()

