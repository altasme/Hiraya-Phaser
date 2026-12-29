import cv2, numpy as np, json, sys
from PIL import Image
R='/tmp/claude-0/s/831887272466/scratchpad/tv6/'
S2=R+'docs/art/tamer/stage2_hair_v1/'; LY=S2+'layers/'; ENG=R+'docs/art/tamer/layers_v1/eng'
sys.path.insert(0,R+'tools/art'); from tamer_layers_compose import compose_eng
L=lambda f: cv2.imread(f,cv2.IMREAD_UNCHANGED)
THIRDS={'down':('front',0),'up':('back',1024),'left':('side',512),'right':('side',512)}
ROWS={'down':0,'up':1,'left':2,'right':3}
def landmarks(sheet,gender):
    a=np.asarray(sheet)[...,3]; out={}
    for d,r in ROWS.items():
        fr=a[r*288:(r+1)*288,0:192]>20; w=fr.sum(1); ys=np.where(w>0)[0]
        if d in('down','up'):
            cand=range(ys.min()+50,ys.min()+75); chin=min(cand,key=lambda y:w[y])   # neck dip
        else: chin=ys.min()+60
        xs=np.where(fr[ys.min():chin].any(0))[0]
        out[d]=dict(top=int(ys.min()),chin=int(chin),x0=int(xs.min()),x1=int(xs.max()),cx=(xs.min()+xs.max())/2,maxw=int(w[ys.min():chin].max()))
    return out
def place_layer(img,d,sc,chin_row,cx_target,v6_chin,v6_cx,mirror=False):
    # img: 1536x1024 RGBA canvas; returns 192x288 RGBA frame
    view,x0=THIRDS[d]
    M=np.float32([[sc,0,cx_target-sc*v6_cx],[0,sc,chin_row-sc*v6_chin]])
    crop=img.copy(); 
    mask=np.zeros(img.shape[:2],bool); mask[:,x0:x0+512]=True; crop[~mask]=0
    big=cv2.resize(crop,None,fx=4,fy=4,interpolation=cv2.INTER_AREA)  # not used; do premultiplied warp at 4x then area downsample
    if crop.shape[2]==4:
        bin_=(crop[...,3]>110).astype(np.uint8); n_,lab,st,_=cv2.connectedComponentsWithStats(bin_)
        for i in range(1,n_):
            if st[i,4]<250: bin_[lab==i]=0
        crop[...,3]=bin_*255
    p=crop.astype(np.float32); p[...,:3]*=p[...,3:4]/255.0
    M4=np.float32([[sc*4,0,4*(cx_target-sc*v6_cx)],[0,sc*4,4*(chin_row-sc*v6_chin)]])
    w=cv2.warpAffine(p,M4,(192*4,288*4),flags=cv2.INTER_LINEAR,borderValue=(0,0,0,0))
    w=cv2.resize(w,(192,288),interpolation=cv2.INTER_AREA)
    a=np.clip(w[...,3:4],1e-3,255); rgb=np.clip(w[...,:3]/a*255.0,0,255); out=np.dstack([rgb,w[...,3]]).astype(np.uint8)
    out=out[...,[2,1,0,3]].copy(); out[out[...,3]<30]=0
    if mirror: out=out[:,::-1].copy()
    return out
def v6lm(head):
    h=head[...,3]>0; res={}
    for d,(view,x0) in THIRDS.items():
        ys,xs=np.where(h[:,x0:x0+512]); res[d]=dict(cx=(xs.min()+xs.max())/2+x0,chin=int(ys.max()),top=int(ys.min()),w=int(xs.max()-xs.min()))
    return res
