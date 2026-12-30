import sys; sys.path.insert(0,'.')
import numpy as np, cv2
from PIL import Image
def load(v): return np.array(Image.open(f'tk2_live_{v}.png').convert('RGBA'))
def skin_med(a,x0,x1,y0,y1):
    s=a[y0:y1,x0:x1]; R,G,B=[s[...,i].astype(int) for i in range(3)]
    m=(s[...,3]>250)&(R-B>45)&((R+G+B)/3>150)&(R>200)
    return np.median(s[m][:,:3],axis=0) if m.sum() else np.array((228,160,112))
def clean_front(a):
    a=a.copy(); H,W=a.shape[:2]; Y,X=np.mgrid[0:H,0:W]
    a[(X<=83)&(Y>=11)&(Y<=19),3]=0                      # cord wisp left of the knot
    b=a.copy()
    for y in range(2,18):
        for d in range(0,14):
            b[y,95-d]=a[y,95+d]
    a=b
    a[(X<=83)&(Y<=17),3]=0
    lum=a[...,:3].astype(int).mean(2); R=a[...,0].astype(int)
    return a
def clean_side(a):
    a=a.copy(); H,W=a.shape[:2]; Y,X=np.mgrid[0:H,0:W]
    sk=skin_med(a,86,100,68,76)
    lum=a[...,:3].astype(int).mean(2); R,G,B=[a[...,i].astype(int) for i in range(3)]
    dots=(a[...,3]>0)&(X>=92)&(X<=108)&(Y>=67)&(Y<=82)&(lum<150)
    # replace each dot with the median skin colour of its local skin neighbours
    for y,x in zip(*np.where(dots)):
        win=a[max(0,y-3):y+4,max(0,x-3):x+4]; w=win.reshape(-1,4)[:, :3]; al=win.reshape(-1,4)[:,3]
        wl=w.astype(int).mean(1); good=(al>250)&(w[:,0].astype(int)-w[:,2]>45)&(wl>150)
        a[y,x,:3]=np.median(w[good],axis=0) if good.sum()>=3 else sk
    # nape flap: stray pixels under the hair mass above the collar
    flap=(a[...,3]>0)&(X>=111)&(Y>=79)&(Y<=83)&(a[...,:3].astype(int).mean(2)<110)
    a[flap,3]=0
    # soften the chin/collar seam: blend skin pixels around x=89..100, y=74..84 toward the local mean
    box=(slice(74,85),slice(84,102)); sub=a[box].copy()
    sm=cv2.GaussianBlur(sub[...,:3].astype(np.float32),(0,0),1.3)
    skinm=(sub[...,3]>250)&((sub[...,0].astype(int)-sub[...,2])>45)&(sub[...,:3].astype(int).mean(2)>150)
    out=sub.copy(); out[...,:3]=np.where(skinm[...,None],(0.35*sub[...,:3]+0.65*sm).astype(np.uint8),sub[...,:3]); a[box]=out
    return a
if __name__=='__main__':
    for v,fn in (('front',clean_front),('side',clean_side)):
        Image.fromarray(fn(load(v))).save(f'tk4_live_{v}.png')
    Image.fromarray(load('back')).save('tk4_live_back.png')
