import sys; sys.path.insert(0,'.')
import numpy as np, cv2
from PIL import Image
from opthair import bald, skinc, skull, DOME
from optbody import frame, lay
from npclib import C
NP='/tmp/claude-0/s/831887272466/scratchpad/npc/'
def wf(name,v): return np.array(Image.open(NP+f'{name}_final_{v}_x2.png').convert('RGBA'))
def hair_mask(a,v):
    h,w=a.shape[:2]; Y,X=np.mgrid[0:h,0:w]; lum=a[...,:3].astype(int).mean(2)
    R,G,B=[a[...,i].astype(int) for i in range(3)]
    dark=(a[...,3]>0)&(lum<125)&(R-B<60)
    if v=='front': m=dark&((Y<41)|((Y<58)&((X<76)|(X>118))))&(Y>=0)&(X>60)&(X<132)
    elif v=='side': m=dark&((Y<40)|((X>=84)&(Y<62))|((X>=96)&(Y<74)))&(X>64)&(X<140)&(Y>0)
    else: m=dark&(Y<76)&(X>60)&(X<132)
    m&=(Y<90)
    n,lab,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=8)
    k=1+np.argmax(st[1:,4]); return lab==k
DK=np.array((30,18,14),float); LT=np.array((124,82,60),float)
def recol(a,m,lo=35,hi=165,dk=DK,lt=LT):
    out=a.copy(); lum=a[...,:3].astype(float).mean(2); t=np.clip((lum-lo)/(hi-lo),0,1)[...,None]**1.1
    col=dk*(1-t)+lt*t; out[...,:3]=np.where(m[...,None],col,a[...,:3]).astype(np.uint8); out[...,3]=np.where(m,255,0); return out
DY={'front':5,'side':5,'back':1}
def swap_hair(fr,view,d,name='warden',gender='male',sk=None,dx=0,dy=None,dk=DK,lt=LT):
    sk=sk or skinc(frame(fr if False else fr,'front') if False else fr,'front') if False else sk
    f=bald(fr,gender,view,d); c=C(f)
    SK={'front':[(72,50),(74,38),(96,34),(118,38),(122,50),(96,47)],'side':[(74,52),(76,40),(90,38),(102,44),(106,60),(102,74),(94,74),(90,62),(80,50)],'back':None}[view]
    if SK: c.poly(SK,sk,ow=0,hi=1.0,lo=1.0)
    f=c.done()
    a=wf(name,view); m=hair_mask(a,view); p=recol(a,m,dk=dk,lt=lt)
    dy=DY[view] if dy is None else dy
    # underlay: closed silhouette filled with dark hair colour so gaps never show skin
    mc=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)); ff=mc.copy(); h_,w_=ff.shape
    cnts,_=cv2.findContours(mc,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); mm=np.zeros_like(mc); cv2.drawContours(mm,cnts,-1,1,-1)
    under=np.zeros((h_,w_,4),np.uint8); under[...,:3]=np.clip(dk*1.5+6,0,255).astype(np.uint8); under[...,3]=np.where((mm>0)&(~m),255,0)
    ys0,xs0=np.where(m|(mm>0)); ux0,ux1,uy0,uy1=xs0.min(),xs0.max()+1,ys0.min(),ys0.max()+1
    f=f.convert('RGBA'); f.alpha_composite(Image.fromarray(under[uy0:uy1,ux0:ux1]),(ux0+dx,uy0+dy))
    ys,xs=np.where(m); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    piece=Image.fromarray(p[y0:y1,x0:x1]); f=f.convert('RGBA'); f.alpha_composite(piece,(x0+dx,y0+dy)); return f

def brows(f,orig,view):
    if view!='front': return f
    f=f.copy(); o=np.array(orig.convert('RGBA')); a=np.array(f)
    lum=o[...,:3].astype(int).mean(2)
    m=np.zeros(lum.shape,bool); m[45:50,79:93]=True; m[45:50,101:115]=True; m&=(lum<100)&(o[...,3]>0)
    a[m]=o[m]; return Image.fromarray(a)
