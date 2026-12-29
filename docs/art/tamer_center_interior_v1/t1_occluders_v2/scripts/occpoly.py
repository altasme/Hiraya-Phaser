import numpy as np, cv2, json, os
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
BG=np.array(Image.open('rp3.png').convert('RGB'))
HSV=cv2.cvtColor(BG,cv2.COLOR_RGB2HSV).astype(int)
LUM=BG.astype(float)@np.array([.3,.59,.11])
H,W=BG.shape[:2]
h,s,v=HSV[...,0],HSV[...,1],HSV[...,2]
FLOOR=(h>=5)&(h<=24)&(s>=30)&(s<=135)&(v>=150)&(LUM>=105)
SHADOW=(h>=0)&(h<=26)&(s>=15)&(s<=125)&(v>=100)&(v<150)&(LUM>=85)
RUG=((h>=78)&(h<=102)&(s>=55)&(v>=55)&(v<=200))|((h>=16)&(h<=30)&(s>=130)&(v>=140)&(v<=235))
WALL=(s<45)&(v>=95)&(v<=215)
def poly_mask(p):
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.array(p,np.int32)],1); return m>0
GREEN=((h>=22)&(h<=95)&(s>=60)&(v>=35))
def cut(polys,modes=(),depth=9,erode=0,subtract=None,minarea=40,green=(),nofloor=False,carve=(),carve_ng=()):
    P=np.zeros((H,W),bool)
    for p in polys: P|=poly_mask(p)
    G=np.zeros((H,W),bool)
    for p in green: G|=poly_mask(p)
    if G.any():
        fo=G&(GREEN|((h>=8)&(h<=24)&(s>=150)&(v>=150)))     # foliage + orange/yellow flowers
        fo=cv2.morphologyEx(fo.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))>0
        dk=G&(LUM<95)&(cv2.dilate(fo.astype(np.uint8),np.ones((3,3),np.uint8))>0)   # dark outline next to foliage
        fo|=dk
        lab,n=ndi.label(fo,structure=np.ones((3,3)))
        if n:
            sz=ndi.sum(fo,lab,range(1,n+1)); fo=np.isin(lab,[i+1 for i,x in enumerate(sz) if x>=25])
        fo=ndi.binary_fill_holes(fo)
        G=fo
    rem=FLOOR|SHADOW
    if 'rug' in modes: rem|=RUG
    if 'wall' in modes: rem|=WALL
    rem=rem&P
    er=cv2.erode(P.astype(np.uint8),np.ones((3,3),np.uint8),iterations=depth)>0
    ring=P&~er
    B=P&~(cv2.erode(P.astype(np.uint8),np.ones((3,3),np.uint8),iterations=2)>0)
    cand=rem&ring
    lab,n=ndi.label(cand,structure=np.ones((3,3)))
    seeds=np.unique(lab[cand&B]); seeds=seeds[seeds>0]
    out=P.copy()
    if not nofloor: out[np.isin(lab,seeds)]=False
    out|=G
    # also remove thin leftover: open
    out=cv2.morphologyEx(out.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8))>0
    lab2,n2=ndi.label(out)
    if n2:
        sz=ndi.sum(out,lab2,range(1,n2+1)); out=np.isin(lab2,[i+1 for i,x in enumerate(sz) if x>=minarea])
    for c in carve: out&=~poly_mask(c)
    for c in carve_ng: out&=~(poly_mask(c)&~GREEN)
    if erode: out=cv2.erode(out.astype(np.uint8),np.ones((3,3),np.uint8),iterations=erode)>0
    if subtract is not None: out&=~subtract
    return out
def rgba(mask):
    ys,xs=np.where(mask); X0,X1,Y0,Y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    a=np.zeros((Y1-Y0,X1-X0,4),np.uint8); a[...,:3]=BG[Y0:Y1,X0:X1]; a[...,3]=mask[Y0:Y1,X0:X1]*255
    return a,(int(X0),int(Y0),int(X1-X0),int(Y1-Y0))
def preview(oid,mask,outdir,k=3,cols=((255,0,255),(0,200,0),(20,20,20))):
    a,(x,y,w,hh)=rgba(mask); pad=8
    tiles=[]
    for c in cols:
        t=np.zeros((hh,w,3),np.uint8); t[:]=c
        al=a[...,3:4]>0
        tiles.append(np.where(al,a[...,:3],t))
    P=np.concatenate(tiles,1)
    kk=min(k,max(1,int(1800/P.shape[1])))
    Image.fromarray(P).resize((P.shape[1]*kk,P.shape[0]*kk),Image.NEAREST).save(f'{outdir}/prev_{oid}.png')
