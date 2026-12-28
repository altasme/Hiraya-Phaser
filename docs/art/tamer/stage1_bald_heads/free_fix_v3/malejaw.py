"""Male back: replace the stepped jaw/ear-join with one smooth skull outline from dome to chin, ears tucked behind it."""
import json, numpy as np, cv2
from PIL import Image, ImageDraw
sh=cv2.imread('fixed_male_v4.png',cv2.IMREAD_UNCHANGED)       # v4 back (before the straight join lines)
b=sh[:,1024:].copy(); a=b[...,3]>0
ys,xs=np.where(a); x0,x1=xs.min(),xs.max()
er=np.where(a[:,x0:x0+8].any(1))[0]; er0,er1=er.min(),er.max()
interior=cv2.erode(a.astype(np.uint8),np.ones((25,25),np.uint8))>0
SK=np.median(b[interior][:,:3],axis=0).astype(np.uint8)
px=b[a][:,:3]; dk=px[np.argsort(px.astype(int).sum(1))[:max(30,len(px)//40)]]; oc=tuple(int(v) for v in np.median(dk,axis=0)[::-1])
# first fill holes/notches
cl=cv2.morphologyEx(a.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)); inv=cl.copy(); mk=np.zeros((1026,514),np.uint8); cv2.floodFill(inv,mk,(0,0),2); fill=(cl|(inv==0))>0
nw=fill&~a; b[nw,:3]=SK; b[nw,3]=255; a=b[...,3]>0
ya=er0-18; bot=ys.max(); yb=bot-14
def edge(y,side):
    r=np.where(a[y])[0]; return float(r.min() if side==0 else r.max())
curves={}
top=ys.min(); ytop=top+40; yend=bot-10
for side in (0,1):
    rows=[y for y in range(ytop,yend) if not (er0-14<=y<=er1+22)]
    xv=[edge(y,side) for y in rows]
    p=np.polyfit(rows,xv,4)
    ys_=np.arange(er0-14,yend); curves[side]=(ys_,np.polyval(p,ys_))
# jaw rows below the ear: keep only skull (cut ear bottom corners / steps) and refill up to the curve
for side in (0,1):
    yy,xx=curves[side]
    for y,x in zip(yy,xx):
        if y<=er1: continue
        xi=int(round(x))
        if side==0: b[y,:max(0,xi-1)]=0; b[y,xi-1:xi+2,:3]=b[y,xi-1:xi+2,:3]; 
        else: b[y,xi+2:]=0
        # fill skin up to the curve so nothing is missing inside
        if side==0:
            for xk in range(xi,xi+4):
                if b[y,xk,3]==0: b[y,xk,:3]=SK; b[y,xk,3]=255
        else:
            for xk in range(xi-3,xi+1):
                if b[y,xk,3]==0: b[y,xk,:3]=SK; b[y,xk,3]=255
# draw the continuous outline along the curve (dome -> chin), ears sit behind it
k=4; im=Image.new('RGBA',(512*k,1024*k),(0,0,0,0)); d=ImageDraw.Draw(im)
for side in (0,1):
    yy,xx=curves[side]; d.line([(float(x)*k+ (0.5*k),float(y)*k) for y,x in zip(yy,xx)],fill=oc+(255,),width=int(3.4*k),joint='curve')
for side in (0,1):
    yy,xx=curves[side]; xc=float(np.interp(er1+1,yy,xx))
    xo=float(np.where(a[er1-4])[0].min() if side==0 else np.where(a[er1-4])[0].max())
    xo+= 8 if side==0 else -8
    mid=((xo+xc)/2,er1+2.5)
    d.line([(xo*k,(er1-1.5)*k),(mid[0]*k,mid[1]*k),(xc*k,(er1+0.8)*k)],fill=oc+(255,),width=int(3.0*k),joint='curve')
big=np.array(im).astype(np.float32); big[...,:3]*=big[...,3:4]/255
sm=cv2.resize(big,(512,1024),interpolation=cv2.INTER_AREA); aa=sm[...,3:4]; sm[...,:3]=np.where(aa>1,sm[...,:3]/np.maximum(aa,1)*255,0)
ln=np.clip(sm,0,255).astype(np.uint8)[...,[2,1,0,3]]; m=ln[...,3]>90
b[m,:3]=ln[m,:3]; b[m,3]=255
# flatten smudges in the ear-join band
a=b[...,3]>0
band=np.zeros_like(a); band[er0-14:er1+14,:]=True; cols_=np.zeros_like(a); cols_[:,x0:x0+60]=True; cols_[:,x1-59:x1+1]=True
light=b[...,:3].astype(int).sum(2)>int(0.62*int(np.sum(SK)))
s_=band&cols_&a&light; b[s_,:3]=(0.85*SK+0.15*b[s_,:3]).astype(np.uint8)
sh[:,1024:]=b; cv2.imwrite('fixed_male_v6.png',sh); print('ok',er0,er1,ya,yb)
