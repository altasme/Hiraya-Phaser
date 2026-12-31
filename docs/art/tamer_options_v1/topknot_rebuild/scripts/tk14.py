import numpy as np, cv2
from PIL import Image
from tk13 import gen_head, sh, ROW
H,W=288,192; Y,X=np.mgrid[0:H,0:W]
def hairlike(a): 
    lum=a[...,:3].astype(int).mean(2); return (a[...,3]>0)&(lum<140)&(a[...,0].astype(int)-a[...,2].astype(int)>8)
KEEP={'front':((X>=74)&(X<=118)&(Y>=50))|((X>=95)&(X<=118)&(Y>=43)),
      'side':((X<=90)&(Y>=52))|((X>=91)&(X<=108)&(Y>=64)&(Y<=84)),
      'back':np.zeros((H,W),bool)}
ZB={'front':80,'side':90,'back':80}
res={}
for i,n in enumerate(('front','side','back')):
    g,_=gen_head(i); lv=sh[ROW[n]*288:(ROW[n]+1)*288,:192].copy(); zone=Y<ZB[n]
    gh=cv2.dilate((hairlike(g)&zone&~KEEP[n]).astype(np.uint8),np.ones((3,3),np.uint8))>0
    lh=hairlike(lv)&zone&~KEEP[n]
    region=(gh|lh)&~KEEP[n]
    out=lv.copy(); out[region]=g[region]
    if n=='back':
        k=region&(~hairlike(g))&(lv[...,3]>0)&(Y>=56); out[k]=lv[k]
    if n=='side':
        keepnape=region&(g[...,3]==0)&(lv[...,3]>0)&(Y>=62)&(X>=92); out[keepnape]=lv[keepnape]
    Image.fromarray(out).save(f'tk14_{n}.png'); res[n]=(lv,out)
    d=np.abs(lv.astype(int)-out.astype(int)).sum(2)>0; ys,xs=np.where(d); print(n,'diff px',d.sum(),'bbox x',xs.min(),xs.max(),'y',ys.min(),ys.max(),'top row',np.where(out[...,3].max(1)>0)[0].min())
BG=(120,150,120,255); Wd=Image.new('RGBA',(3*480,2*576),BG)
for i,n in enumerate(('front','side','back')):
    for j,im in enumerate(res[n]):
        t=Image.new('RGBA',(192,288),BG); t.alpha_composite(Image.fromarray(im)); Wd.alpha_composite(t.crop((40,0,152,134)).resize((480,576),Image.NEAREST),(i*480,j*576))
Wd.save('tk14_cmp.png')
