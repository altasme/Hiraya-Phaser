import numpy as np, cv2
from PIL import Image
NP='/tmp/claude-0/s/831887272466/scratchpad/npc/'
def load(n): return np.array(Image.open(NP+n).convert('RGBA'))
def hsv(a): return cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2HSV)
def mous_mask(a,box):
    x0,y0,x1,y1=box; h=hsv(a); m=np.zeros(a.shape[:2],bool)
    sub=(h[y0:y1,x0:x1,1]<70)&(h[y0:y1,x0:x1,2]>95)&(h[y0:y1,x0:x1,2]<205)&(a[y0:y1,x0:x1,3]>0)
    m[y0:y1,x0:x1]=sub
    n,lab,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=8)
    out=np.zeros_like(m)
    for i in range(1,n):
        if st[i,4]>=0.4*st[1:,4].max(): out|=(lab==i)
    return out
def piece(a,mask,pad=2):
    ys,xs=np.where(mask); x0,x1,y0,y1=xs.min()-pad,xs.max()+pad+1,ys.min()-pad,ys.max()+pad+1
    p=a[y0:y1,x0:x1].copy(); mk=mask[y0:y1,x0:x1]
    # dilate for outline: include dark outline pixels adjacent to mask
    d=cv2.dilate(mk.astype(np.uint8),np.ones((3,3),np.uint8))>0
    dk=(a[y0:y1,x0:x1,:3].mean(2)<80)&d&~mk
    k=mk|dk; p[...,3]=np.where(k,255,0); return p,(x0,y0)
if __name__=='__main__':
    for n,box in (('prospector_final_front_x2.png',(70,56,120,86)),('prospector_final_side_x2.png',(60,60,100,90))):
        a=load(n); m=mous_mask(a,box); p,o=piece(a,m); print(n,p.shape,o,m.sum())
        Image.fromarray(p).resize((p.shape[1]*8,p.shape[0]*8),Image.NEAREST).save(n.replace('.png','_mous.png'))
