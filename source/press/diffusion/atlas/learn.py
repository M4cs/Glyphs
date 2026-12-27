"""Conditional latent diffusion on learned semantic tile indices.
The fourth state is a noise symbol. The other three index learned patches.
"""
from pathlib import Path
import numpy as np,json,sys,time
import torch
from torch import nn
import torch.nn.functional as F
from corpus import root,subjects,cols,rows,TW,TH,train_count,K
torch.manual_seed(6102)
torch.set_num_threads(4)
N=cols*rows
S=N*len(subjects)
C=K+1
T=7
BINS=16
path=[y*cols+(x if y%2==0 else cols-x-1) for y in range(rows) for x in range(cols)]
alpha=torch.cos(torch.linspace(0,np.pi/2,T+1))**2
alpha[-1]=0.
pi=torch.tensor([.0625]*3+[.8125])
def q(a):return torch.eye(C)*a+pi[None,:]*(1-a)
codes=torch.tensor(np.load(root/'codes.npy')[:,path,:].copy(),dtype=torch.long)
def contexts(c):
    d=F.pad(c.permute(2,0,1),(1,1))
    return torch.stack((d[...,1:-1],d[...,:-2],d[...,2:]),3).reshape(len(d),S,3)
tr=contexts(codes[:,:,:train_count]);va=contexts(codes[:,:,train_count:])
class Landscape(nn.Module):
    def __init__(self):
        super().__init__()
        self.site=nn.Embedding(S,24)
        h=torch.stack([(tr[:,:,0]==j).sum(0) for j in range(K)],1)
        self.register_buffer('logprior',((h+.01)/(len(tr)+.01*K)).log())
        self.register_buffer('hot',torch.eye(C))
        self.net=nn.Sequential(nn.Linear(24+3*C+1,80),nn.SiLU(),nn.Linear(80,56),nn.SiLU(),nn.Linear(56,K))
    def forward(self,site,xt,a):
        one=self.hot[xt]
        input=torch.cat((self.site(site),one.flatten(1),a),1)
        logq=torch.log(a*one[:,0,:K]+(1-a)*pi[xt[:,0],None])
        return self.logprior[site]+logq+a*self.net(input)
def batch(data,k):
    idx=torch.randint(S,(k,))
    x=data[torch.randint(len(data),(k,)),idx]
    t=torch.randint(1,T+1,(k,1))
    a=alpha[t]
    noise=(torch.rand(x.shape)*16).long().clamp(0,3)
    return idx,x[:,0],torch.where(torch.rand(x.shape)<a,x,noise),a
def train(epochs):
    model=Landscape()
    opt=torch.optim.AdamW(model.parameters(),lr=.006)
    sched=torch.optim.lr_scheduler.CosineAnnealingLR(opt,epochs,eta_min=.0002)
    valid=batch(va,24576)
    st=time.time()
    for step in range(1,epochs+1):
        i,y,x,a=batch(tr,4096)
        loss=F.cross_entropy(model(i,x,a),y)
        opt.zero_grad(set_to_none=True)
        loss.backward();opt.step();sched.step()
        if step==1 or not step%500 or step==epochs:
            with torch.no_grad():
                i,y,x,a=valid
                yhat=model(i,x,a)
                prior=model.logprior[i]+torch.log(a*model.hot[x[:,0],:K]+(1-a)*pi[x[:,0],None])
                metrics=[float(g) for g in [F.cross_entropy(prior,y),F.cross_entropy(yhat,y),(yhat.argmax(1)==y).float().mean()]]
                print(step,'prior, learned, accuracy',*[round(m,5) for m in metrics],round(time.time()-st,2),'s',flush=True)
    np.savez_compressed(root/'weights.npz',**{k:v.detach().numpy() for k,v in model.state_dict().items()})
    info=dict(training=len(tr)*len(subjects),validation=len(va)*len(subjects),params=sum(p.numel() for p in model.parameters()),epochs=epochs,measured=metrics)
    (root/'training.json').write_text(json.dumps(info,indent=2)+'\n')
    return model.eval()
def load():
    model=Landscape()
    model.load_state_dict({k:torch.from_numpy(v) for k,v in np.load(root/'weights.npz').items()})
    return model.eval()
@torch.inference_mode()
def lower(model):
    contexts=(torch.arange(C**3)[:,None]//(C**torch.arange(3)))%C
    at=torch.arange(S).repeat(len(contexts))
    x=contexts.repeat_interleave(S,dim=0)
    reverse=[]
    for t in range(T,0,-1):
        a,b=alpha[t],alpha[t-1]
        previous=q(b)[:K]
        transition=q(a/b)
        post=previous[None,:,:]*transition.T[x[:,0]][:,None,:]
        post/=post.sum(2,keepdims=True)
        probs=model(at,x,a.expand(len(x),1)).softmax(-1)
        one=(probs[:,:,None]*post).sum(1)
        cuts=(one.cumsum(-1)[:,:-1]*BINS).round().clamp(0,BINS).byte().numpy().reshape(C**3,S,C-1)
        reverse.append(cuts)
    matrix=np.stack(reverse)
    matrix.tofile(root/'reverse.u8')
    unique=len(np.unique(matrix.reshape(-1,C-1),axis=0))
    print('Unique CDFs',unique)
    meta=dict(subjects=subjects,w=cols,h=rows,tile=[TW,TH],steps=T,bins=BINS,
           schedule=alpha.tolist(),noise=pi.tolist(),symbols=C,path=path)
    (root/'spec.json').write_text(json.dumps(meta,indent=2)+'\n')
if __name__=='__main__':
    lower(load() if '--lower' in sys.argv else train(3200))

