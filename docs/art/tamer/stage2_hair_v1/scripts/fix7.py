import cv2, numpy as np
T='/tmp/claude-0/s/831887272466/scratchpad/tv6/docs/art/tamer/stage2_hair_v1/layers/'
L=lambda f: cv2.imread(f,cv2.IMREAD_UNCHANGED)
F=L(T+'head_female_v6.png'); M=L(T+'head_male_v6.png'); yy,xx=np.mgrid[0:1024,0:1536]
def comp(v,h):
    bg=np.full(v.shape[:2]+(3,),(70,90,70),np.uint8); a=v[...,3:4]/255.0; b=v[...,:3]*a+bg*(1-a); w=h[...,3:4]/255.0; return (h[...,:3]*w+b*(1-w)).astype(np.uint8)
def outline_col(h):
    a=h[...,3]>0; ring=a&(cv2.erode(a.astype(np.uint8),np.ones((5,5),np.uint8))==0); lum=h[...,:3].astype(int).sum(2)
    return np.median(h[ring&(lum<np.percentile(lum[ring],25))][:,:3],axis=0).astype(np.uint8)
def extend(h,xs,ymax_fn,ystart_max,smooth=3,dark=0.12,edge=None,seedrows=12):
    """column extension: continue each column's lowest hair colour downward to ymax_fn(x)."""
    h=h.copy(); a=h[...,3]>0; out=h.copy(); oc=outline_col(h); rng=np.random.RandomState(3)
    noise=cv2.GaussianBlur(rng.randn(1,1536).astype(np.float32),(0,0),2.5)[0]*0.06
    for x in xs:
        ys=np.where(a[:ystart_max,x])[0]
        if len(ys)==0: continue
        yb=ys.max(); ny=int(ymax_fn(x))
        if ny<=yb: continue
        seed=h[max(yb-seedrows,0):yb-(2 if seedrows<20 else 9),max(x-smooth,0):x+smooth+1,:3].reshape(-1,3).mean(0)
        for y in range(yb-1,ny):
            t=(y-yb)/max(ny-yb,1); c=seed*(1-dark*t)*(1+noise[x]); out[y,x,:3]=np.clip(c,0,255); out[y,x,3]=255
        if edge:
            for d in range(1,edge+1): out[ny-d,x,:3]=oc
    return out
# ---- 03b back: hair down to the nape
cx=1211
for fn in ('hair_03b_female_ponytail_APPROVED_colour_ref.png','hair_03b_female_ponytail_APPROVED_grey.png'):
    h=L(T+fn); h[548:640,1262:1340,3]=0
    m=(h[...,3]>0).astype(np.uint8); n_,lab,st,_=cv2.connectedComponentsWithStats(m)
    for i in range(1,n_):
        if st[i,4]<2500: h[lab==i,3]=0
    o=extend(h,range(1100,1324),lambda x: 628-62*((x-cx)/114.0)**2+2.5*np.sin(x/7.0),600,smooth=5,dark=0.20,edge=3,seedrows=30)
    o[...,3]=cv2.GaussianBlur(o[...,3].astype(np.float32),(0,0),0.7).astype(np.uint8) if False else o[...,3]
    cv2.imwrite(T+fn,o)
c1=L(T+'hair_03b_female_ponytail_APPROVED_colour_ref.png'); c2=L(T+'hair_03b_female_ponytail_APPROVED_grey.png')
cv2.imwrite('back03b_fix.png',cv2.resize(np.hstack([comp(F,c1)[330:700,1060:1380],comp(F,c2)[330:700,1060:1380]]),None,fx=1.6,fy=1.6))
# ---- 05 rebuild from keyed raw, then continue hair behind the ears (no inpaint)
raw=L('hair5_rgba.png')
hs=cv2.cvtColor(raw[...,:3],cv2.COLOR_BGR2HSV).astype(np.float32); Hm=hs[...,0]*2; Sm=hs[...,1]/255
raw[(Hm>270)&(Hm<350)&(Sm>0.25),3]=0
def ears(h,ear_top,xr):
    h2=h
    for xs in xr: h2=extend(h2,xs,lambda x: ear_top,540,smooth=2,dark=0.0,seedrows=10)
    return h2
fe=ears(raw,525,(range(114,152),range(336,374)))
cv2.imwrite(T+'hair_05_unisex_long_loose.png',fe)
# male fit: same operations as before on the cleaned layer
ha=(M[...,3]>0).astype(np.uint8); er=cv2.erode(ha,np.ones((7,7),np.uint8))>0; cxm=244
hairline=(452+60*((xx-cxm)/110.0)**2).astype(int)
cut=er&(xx<512)&(yy>hairline)&(xx>cxm-130)&(xx<cxm+130)
h2=raw.copy(); h2[cut,3]=0
a=(h2[...,3]>0).astype(np.uint8); zone=cv2.dilate(cut.astype(np.uint8),np.ones((9,9),np.uint8))>0
edge=(a>0)&zone&(cv2.erode(a,np.ones((7,7),np.uint8))==0); h2[edge,:3]=(24,46,93)
h2=ears(h2,543,(range(112,150),range(338,376)))
s=1.07; Mx=np.float32([[s,0,790-s*790],[0,s,402-s*402-2]])
w=cv2.warpAffine(h2,Mx,(1536,1024),flags=cv2.INTER_CUBIC,borderValue=(0,0,0,0)); h3=h2.copy(); h3[:,512:1024]=w[:,512:1024]
cv2.imwrite(T+'hair_05_unisex_long_loose_male_fit.png',h3)
z=lambda im: cv2.resize(im[430:620,80:210],None,fx=3.5,fy=3.5,interpolation=cv2.INTER_CUBIC)
cv2.imwrite('ear_zoom2.png',np.hstack([z(comp(F,fe)),z(comp(M,h3))]))
