"""Synthetic training distribution. Builds categorical arrays, no files or sprites.
Coordinates refer to the right half of a symmetric pixel icon (centre outwards).
"""
import numpy as np
SUBJECTS=['cat','fox','owl','bat','skull','robot','ghost','rocket']
W,H=12,24
def sample(name,n,seed):
    rng=np.random.default_rng(seed)
    y,x=np.mgrid[0:H,0:W].astype('float32')
    x=x+.5
    tile=np.zeros((n,H,W),np.uint8)
    def rand(a,b):return rng.integers(a,b+1,(n,1,1))
    def coin():return rand(0,1).astype(bool)
    def paint(mask,col=1):
        np.copyto(tile,np.asarray(col,dtype=np.uint8),where=mask)
    def box(x0,y0,x1,y1,col=1):
        paint((x>=x0)&(x<x1)&(y>=y0)&(y<=y1),col)
    def ellipse(cx,cy,rx,ry):
        return ((x-cx)/rx)**2+((y-cy)/ry)**2<=1.008
    def oval(cx,cy,rx,ry,col=1):paint(ellipse(cx,cy,rx,ry),col)
    def tri(x1,y1,x2,y2,x3,y3,col=1):
        def side(xa,ya,xb,yb):return (x-xa)*(yb-ya)-(y-ya)*(xb-xa)
        a,b,c=side(x1,y1,x2,y2),side(x2,y2,x3,y3),side(x3,y3,x1,y1)
        paint(((a>=0)&(b>=0)&(c>=0))|((a<=0)&(b<=0)&(c<=0)),col)
    if name in ('cat','fox'):
        fox=name=='fox'
        w=rand(8,9)
        tip=rand(7,10)
        end=rand(2,4)
        tri(1,9,tip,end,w,14)
        tri(3.5,9,tip-.4,end+2,w-1,11,2)
        oval(0,13,w,rand(7,8))
        if fox:
            tri(0,10,11.5,13,0,22)
            tri(0,16,10.5,14,0,21,2)
            tri(0,17,9,18,0,21,2)
            tri(0,10,3,15,0,18,1)
            tri(0,17,2.5,17,0,19,0)
            # Dark angled eye.
            v=rand(11,12)
            tri(2,v+1,6.8,v-1,4,v+3,0)
            paint((x>3)&(x<4)&(y==v+1),2)
        else:
            # Forehead tufts and paired whiskers.
            high=rand(6,8)
            paint((y>=high)&(y<=9)&(x<1),2)
            paint((y>=high+1)&(y<=8)&(x>1)&(x<3),2)
            eye=rand(12,13)
            cx=rand(3,4)
            oval(cx,eye,2,2.4,0)
            paint((x>cx-1)&(x<cx)&(y==eye-1),2)
            oval(1,17,2.2,1.4,2)
            box(0,16,1,16,0);box(0,18,1,18,0)
            box(7,15,11,15,2);box(7,17,10,17,2)
    elif name=='owl':
        w=rand(8,9);ear=rand(2,4)
        tri(0,8,w+1,ear,w,13)
        oval(0,13,w,8)
        oval(0,16,rand(4,6),4,2)
        cy=rand(10,11)
        cx=4+rand(0,1)*.5
        oval(cx,cy,4.15,4.2,2)
        oval(cx,cy,2.35,2.55,0)
        box(cx-1,cy-1,cx,cy-1,1)
        tri(0,12,2,12,0,15,1)
        for k in [0,2]:
            paint((y==16+k)&(x>k)&(x<k+2),1)
        box(2,20,5,21,1);box(3,21,4,21,0)
    elif name=='bat':
        w=rand(10,11);s=rand(4,6)
        tri(1,13,w,s,9,18)
        tri(w,s,11.5,12,8,13)
        oval(7,15,4.5,3,1)
        oval(6,18,2,2,0);oval(10,18,2,2,0)
        tri(3,13,w-.4,s+2,7.5,12.5,2)
        box(3,13,5,15,0)
        oval(0,14,3.1,rand(5,6))
        tri(.5,9,3.5,4,3.5,12)
        oval(0,11,3.5,3.4)
        box(1,10,3,11,0);box(1,10,2,10,2)
        box(0,13,2,14,0);box(1,13,2,13,2)
        tri(0,18,2,21,0,20,1)
    elif name=='skull':
        w=rand(8,9);cy=rand(10,11)
        oval(0,cy,w,rand(8,9))
        box(0,14,7,17,1)
        box(0,16,5,21,1)
        oval(3.8,cy+1,rand(2,3)+.45,3.15,0)
        oval(4.5,cy+.5,.75,1,2)
        tri(0,14,2,16,0,16,0)
        box(1,19,2,21,0);box(4,19,5,21,0)
        tri(0,4,5,5,0,6,2)
        box(6,15,7,15,2)
    elif name=='robot':
        w=rand(8,9);h=rand(6,7)
        box(0,2,1,7);box(0,2,2,3,2)
        box(0,h,w-1,20);box(0,h+1,w,19)
        box(w,10,w+2,16,2);box(w,12,w+1,14,0)
        box(0,9,w-2,15,0);box(0,10,w-1,14,0)
        v=rand(3,4)
        box(v-1,11,v+1,13,2)
        box(0,17,4,18,0)
        box(1,17,2,18,2)
        box(0,h,w-2,h,2)
        box(0,21,5,21,1)
        if n:paint((x>=6)&(x<7)&(y==17)&coin(),2)
    elif name=='ghost':
        w=rand(7,8);bottom=rand(19,21)
        oval(0,11,w,rand(8,9))
        box(0,11,w,bottom-1)
        tri(w-1,13,11,12,w,17)
        tri(0,bottom-2,4,bottom-2,2,bottom+1)
        tri(w-4,bottom-2,w,bottom-1,w+1,bottom+1)
        tri(2,bottom-3,6,bottom-3,4,bottom,0)
        ex=rand(3,4);ey=rand(10,11)
        oval(ex,ey,1.7,2.7,0)
        box(ex-1,ey-1,ex,ey-1,2)
        oval(0,14,1.6,1.8,0);box(0,15,1,15,2)
        box(5,14,7,14,2)
        tri(0,4,3,5,0,6,2)
    elif name=='rocket':
        w=rand(4,5);crest=rand(1,3)
        tri(0,crest,w,9,0,17)
        box(0,9,w,16)
        tri(0,crest,w-2,6,0,6,2)
        tri(w-1,11,9,17,8,20)
        tri(w-1,11,w-1,16,9,17)
        tri(w,14,8,18,w,16,2)
        oval(0,10,3.2,3.2,2)
        oval(0,10,2,2,0)
        box(0,15,w,15,2)
        box(0,17,3,17,0)
        tri(0,18,3.8,18,0,rand(21,23))
        tri(0,18,2,18,0,20,2)
    else:raise ValueError(name)
    return tile

if __name__=='__main__':
    batch=[sample(k,1,770+i) for i,k in enumerate(SUBJECTS)]
    for i in range(0,len(batch),4):
        a=np.concatenate(batch[i:i+4],axis=0)
        for row in np.concatenate([a[:,:,::-1],a],2).transpose(1,0,2):
            print(' '.join(''.join(' +#'[j] for j in s) for s in row))

