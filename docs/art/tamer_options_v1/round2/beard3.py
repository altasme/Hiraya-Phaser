import sys; sys.path.insert(0,'.')
import numpy as np, cv2
from PIL import Image
from beard2 import load, mous_mask, piece
HAIR_DK=np.array((34,20,16),float); HAIR_LT=np.array((118,76,56),float)
def recolour(p,lo=70,hi=190,dk=HAIR_DK,lt=HAIR_LT):
    p=p.copy(); lum=p[...,:3].astype(float).mean(2)
    t=np.clip((lum-lo)/(hi-lo),0,1)[...,None]
    col=dk*(1-t)+lt*t; m=p[...,3]>0
    p[...,:3]=np.where(m[...,None],col,p[...,:3]).astype(np.uint8); return p
def stub_piece(a,poly,alpha_gain=1.0):
    m=np.zeros(a.shape[:2],np.uint8); cv2.fillPoly(m,[np.array(poly,np.int32)],1)
    R,G,B=[a[...,i].astype(int) for i in range(3)]; lum=(R+G+B)/3
    sel=(m>0)&(a[...,3]>0)&(R-B<100)&(lum>85)&(lum<195)
    # soft alpha from distance to skin
    p=a.copy(); p[...,3]=np.where(sel,255,0)
    ys,xs=np.where(sel); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    return p[y0:y1,x0:x1],(x0,y0)
def paste(dst,p,xy,flip=False,scale=1.0):
    im=Image.fromarray(p)
    if flip: im=im.transpose(Image.FLIP_LEFT_RIGHT)
    if scale!=1.0: im=im.resize((max(1,round(im.width*scale)),max(1,round(im.height*scale))),Image.NEAREST)
    dst.alpha_composite(im,(int(xy[0]),int(xy[1]))); return dst
