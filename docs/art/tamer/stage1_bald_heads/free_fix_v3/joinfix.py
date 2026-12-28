import sys, json, numpy as np, cv2
from PIL import Image, ImageDraw
G=sys.argv[1]; sh=cv2.imread(f'fixed_{G}_v4.png',cv2.IMREAD_UNCHANGED)
b=sh[:,1024:].copy(); al=(b[...,3]>0).astype(np.uint8)
# 1. fill holes / notches in the back view
cl=cv2.morphologyEx(al,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)); inv=cl.copy(); mk=np.zeros((1026,514),np.uint8); cv2.floodFill(inv,mk,(0,0),2); filled=(cl|(inv==0)).astype(np.uint8)
interior=cv2.erode(al,np.ones((25,25),np.uint8))>0
SKc=np.median(b[interior][:,:3],axis=0).astype(np.uint8)
new=(filled>0)&(al==0); b[new,:3]=SKc; b[new,3]=255
a=b[...,3]>0
px=b[a][:,:3]; dk=px[np.argsort(px.astype(int).sum(1))[:max(30,len(px)//40)]]; oc=tuple(int(x) for x in np.median(dk,axis=0)[::-1])
ys,xs=np.where(a); x0=xs.min()
er=np.where(a[:,x0:x0+8].any(1))[0]; er0,er1=er.min(),er.max()
def edge(y,side):
    r=np.where(a[y])[0]; return r.min() if side==0 else r.max()
# flatten leftover shading smudges in the ear-join band (keep dark outline pixels)
band=np.zeros_like(a); band[er0-14:er1+14,:]=True; cols_=np.zeros_like(a); cols_[:,x0:x0+60]=True; cols_[:,xs.max()-59:xs.max()+1]=True
light=b[...,:3].astype(int).sum(2)>int(0.62*int(np.sum(SKc)))
sm_=band&cols_&a&light
b[sm_,:3]=(0.85*SKc+0.15*b[sm_,:3]).astype(np.uint8)
k=4; im=Image.new('RGBA',(512*k,1024*k),(0,0,0,0)); d=ImageDraw.Draw(im)
for side in (0,1):
    ya,yb=er0-16,er1+8
    # skull edge above and below the ear: take the first row on each side whose edge is the skull (not the ear)
    xa=edge(ya,side); xb=edge(yb+6,side)
    # on the ear rows the edge is the ear; the skull line runs from (xa,ya) to (xb,yb+6), slightly bowed outwards
    n=24; pts=[]
    for i in range(n+1):
        t=i/n; y=ya+(yb+6-ya)*t; x=xa+(xb-xa)*t+(-1 if side==0 else 1)*3*np.sin(np.pi*t)
        pts.append((x*k,y*k))
    d.line(pts,fill=oc+(255,),width=int(3.4*k),joint='curve')
big=np.array(im).astype(np.float32); big[...,:3]*=big[...,3:4]/255
sm=cv2.resize(big,(512,1024),interpolation=cv2.INTER_AREA); aa=sm[...,3:4]; sm[...,:3]=np.where(aa>1,sm[...,:3]/np.maximum(aa,1)*255,0)
ln=np.clip(sm,0,255).astype(np.uint8)[...,[2,1,0,3]]; m=ln[...,3]>90
# draw only on pixels already inside the head (the line sits on the join, not outside)
m&=a|(cv2.dilate(a.astype(np.uint8),np.ones((3,3),np.uint8))>0)
b[m,:3]=ln[m,:3]; b[m,3]=255
sh[:,1024:]=b; cv2.imwrite(f'fixed_{G}_v5.png',sh)
gj=json.load(open(f'gate_{G}_v4.json')); gj['note']='v5: back view join fix (holes filled, continuous skull outline across the ear join)'; json.dump(gj,open(f'gate_{G}_v5.json','w'),indent=1); print(G,'ear rows',er0,er1)
