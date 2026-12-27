"""Train a small categorical image diffusion denoiser and lower it to CDFs.
The network is used at build time only. CDFs cover every possible input to
the reverse kernel. See README.md for the derivation and quantization.
"""
from pathlib import Path
import os,sys,json,time,math
import numpy as np
import torch
from torch import nn
import torch.nn.functional as F
from art import sample,W,H,SUBJECTS
root=Path(__file__).resolve().parent/'out'
root.mkdir(exist_ok=True)
torch.set_num_threads(4)
torch.manual_seed(1217)
BINS=64
STEPS=6
C=3
N=W*H
S=N*len(SUBJECTS)
SCHEDULE=np.cos(np.linspace(0,np.pi*.5,STEPS+1))**2
SCHEDULE[-1]=0.
examples=1024
# Walk each pair of rows in alternating directions, weaving between
# them every other site. Most sites see one horizontal and one vertical
# neighbour without long-range scans during font shaping.
PATH=[]
for y in range(0,H,2):
    for x in (range(W) if y%4==0 else reversed(range(W))):
        for j in range(2):
            PATH.append((y+(x+j)%2)*W+x)
assert sorted(PATH)==list(range(N))
def patches(a):
    flat=a.reshape(len(a),N)[:,PATH]
    z=np.pad(flat,((0,0),(1,1)))
    return np.stack([flat,z[:,:-2],z[:,2:]],axis=-1)
def dataset(seed,n):
    parts=[]
    for i,k in enumerate(SUBJECTS):
        a=sample(k,n,seed+i)
        parts.append(patches(a).reshape(n,N,3))
    return torch.from_numpy(np.concatenate(parts,axis=1))
class Denoiser(nn.Module):
    """Site/class embedding plus learned residual on local categorical evidence."""
    def __init__(self,prior):
        super().__init__()
        self.site=nn.Embedding(S,20)
        self.register_buffer('base',prior.log())
        self.context=nn.Sequential(nn.Linear(20+9+1,64),nn.SiLU(),
                         nn.Linear(64,48),nn.SiLU(),nn.Linear(48,3))
        self.register_buffer('lookup',torch.eye(3))
    def forward(self,site,noisy,a):
        seen=self.lookup[noisy]
        inputs=torch.cat((self.site(site),seen.flatten(1),a),1)
        self_evidence=torch.log(a*seen[:,0]+(1-a)/3)
        return self.base[site]+self_evidence+a*self.context(inputs)
def random_batch(patches,items):
    site=items[torch.randint(len(items),(6144,))]
    x=patches[torch.randint(len(patches),site.shape),site].long()
    a=alphas[torch.randint(1,STEPS,(len(site),1))]
    xt=torch.where(torch.rand(x.shape)<a,x,torch.randint(C,x.shape))
    return site,x[:,0],xt,a
def test(net,batch):
    with torch.no_grad():
        loc,y,xt,at=batch
        out=net(loc,xt,at)
        baseline=net.base[loc]+torch.log(at*net.lookup[xt[:,0]]+(1-at)/3)
        return [float(v) for v in (F.cross_entropy(baseline,y),F.cross_entropy(out,y),(out.argmax(1)==y).float().mean())]
def train(steps):
    sampledata=dataset(11235,examples)
    holdout=dataset(38161,256)
    hist=torch.stack([(sampledata[...,0]==i).sum(0) for i in range(C)],-1)
    posterior=(hist.float()+.005)/(examples+.005*C)
    net=Denoiser(posterior)
    items=torch.where(hist.amax(1)<examples)[0]
    valid=random_batch(holdout,items)
    optim=torch.optim.AdamW(net.parameters(),lr=.006,weight_decay=.00025)
    scheduler=torch.optim.lr_scheduler.CosineAnnealingLR(optim,steps,eta_min=.0003)
    started=time.time()
    for epoch in range(1,steps+1):
        loc,y,xt,at=random_batch(sampledata,items)
        out=net(loc,xt,at)
        loss=F.cross_entropy(out,y)
        optim.zero_grad(set_to_none=True)
        loss.backward()
        optim.step();scheduler.step()
        if epoch==1 or epoch%500==0 or epoch==steps:
            print(epoch,'held-out prior, network, accuracy',*[round(z,5) for z in test(net,valid)],'s',round(time.time()-started,1),flush=True)
    report={'training':examples*len(SUBJECTS),'validation':len(holdout)*len(SUBJECTS),'updates':steps,
          'params':sum(p.numel() for p in net.parameters()),'variables':len(items),
          'measured':test(net,valid)}
    np.savez_compressed(root/'weights.npz',**{k:v.detach().cpu().numpy() for k,v in net.state_dict().items()})
    (root/'training.json').write_text(json.dumps(report,indent=2)+'\n')
    return net.eval()
def restore():
    net=Denoiser(torch.ones((S,C)))
    net.load_state_dict({k:torch.from_numpy(v.copy()) for k,v in np.load(root/'weights.npz').items()})
    return net.eval()
def kernel(a):return a*torch.eye(3)+(1-a)/3
@torch.inference_mode()
def lower(net):
    # p_theta(x_{t-1} | x_t) by mixing the known one-step posterior
    # q(x_{t-1} | x_t, x_0) with the model's predicted clean-class probabilities.
    contexts=(torch.arange(C**3)[:,None]//(C**torch.arange(3)))%C
    loc=torch.arange(S).repeat(C**3)
    obs=contexts.repeat_interleave(S,dim=0)
    result=[]
    for t in range(STEPS,0,-1):
        a,b=alphas[t],alphas[t-1]
        prev,step=kernel(b),kernel(a/b)
        rows=[]
        for i in range(0,len(loc),8192):
            site,noisy=loc[i:i+8192],obs[i:i+8192]
            clean=net(site,noisy,a.expand(len(site),1)).softmax(1)
            q=prev.unsqueeze(0)*step[noisy[:,0]][:,None,:]
            q=q/q.sum(2,keepdims=True)
            probs=(q*clean.unsqueeze(2)).sum(1)
            bounds=(probs.cumsum(-1)[:,:2]*BINS).round().clamp(0,BINS)
            rows.append(bounds.numpy().astype('uint8'))
        result.append(np.concatenate(rows).reshape(C**3,S,2))
    np.stack(result).tofile(root/'reverse.u8')
    meta=dict(subjects=SUBJECTS,w=W,h=H,steps=STEPS,bins=BINS,schedule=SCHEDULE.tolist(),symbols=C,path=PATH)
    (root/'spec.json').write_text(json.dumps(meta,indent=2)+'\n')
    print('Reverse kernel ready.',json.dumps(meta),flush=True)
alphas=torch.from_numpy(SCHEDULE.astype('float32'))
if __name__=='__main__':
    lower(restore() if '--lower' in sys.argv else train(int(sys.argv[1]) if len(sys.argv)>1 else 3400))

