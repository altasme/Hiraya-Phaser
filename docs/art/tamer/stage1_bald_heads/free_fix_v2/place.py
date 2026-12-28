import sys; sys.path.insert(0,'.')
from seg import *
raw=cv2.imread(RAW); ref=cv2.imread(REF)
sm=np.array([114,178,254]); skin=(np.abs(raw.astype(int)-sm).max(2)<=14).astype(np.uint8)
THIRDS={'front':(0,512),'side':(512,1024),'back':(1024,1536)}
def head_rgba(view):
    k=head_alpha(raw,skin,THIRDS[view])
    # cut at chin/nape: front/back keep only rows above the lowest head-comp row (neck comps already excluded)
    ring=cv2.dilate(k,np.ones((9,9),np.uint8))   # 4 px ring
    out=np.zeros(raw.shape[:2]+(4,),np.uint8)
    out[...,:3]=raw; 
    # outline colour: darkest brown pixels in the ring
    rp=raw[(ring>0)&(k==0)]; dk=rp[(rp.sum(1)<330)&(rp[:,2]>rp[:,0]+15)]
    oc=np.median(dk,axis=0).astype(np.uint8) if len(dk)>50 else np.array([40,50,90],np.uint8)
    # inside the mask keep raw pixels; ring pixels: keep raw if dark brown-ish else outline colour
    ringpx=(ring>0)&(k==0)
    rr=raw[ringpx]; isdark=(rr.astype(int).sum(1)<360)&(rr[:,2]>rr[:,0]+10)
    sub=raw.copy(); sub[ringpx]=np.where(isdark[:,None],rr,oc)
    out[...,:3]=sub; out[...,3]=(ring>0)*255
    return out
def place(view,s,dx,dy):
    h=head_rgba(view); 
    M=np.float32([[s,0,dx],[0,s,dy]])
    return cv2.warpAffine(h,M,(1536,1024),flags=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC,borderValue=(0,0,0,0))
def over(base,fg,a=0.55):
    b=base.astype(float); f=fg[...,:3].astype(float); al=fg[...,3:4]/255.0*a
    return (b*(1-al)+f*al).astype(np.uint8)
