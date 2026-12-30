import numpy as np, cv2
from PIL import Image
sh=np.array(Image.open('m_iris_sheet.png').convert('RGBA'))
lv=sh[2*288:3*288,:192].copy(); g=np.array(Image.open('rp_side.png').convert('RGBA'))
H,W=lv.shape[:2]; Y,X=np.mgrid[0:H,0:W]
ZB=84
out=lv.copy()
head=(Y<ZB)
out[head]=g[head]
# nape/ear region the painting left open but live had: keep live there
fill=head&(g[...,3]==0)&(lv[...,3]>0)&(X>=90)&(Y>=60)
out[fill]=lv[fill]
# recolour painted hair to live hair ramp
lum=out[...,:3].astype(int).mean(2); R=out[...,0].astype(int); B=out[...,2].astype(int)
hairpx=head&(out[...,3]>0)&(lum<140)&(R-B>8)
DK=np.array((48,28,22.)); LT=np.array((150,100,72.))
t=np.clip((lum[hairpx]-30)/(140-30),0,1)[:,None]
pass
# dark outline on the exterior edge of the painted head (above collar), matching live sprite
op=(out[...,3]>0).astype(np.uint8)
er=cv2.erode(op,np.array([[0,1,0],[1,1,1],[0,1,0]],np.uint8))
edge=(op>0)&(er==0)&(Y<ZB-2)
out[edge,:3]=(46,28,22)
Image.fromarray(out).save('tk7_live_side.png')
BG=(120,150,120,255)
Wd=Image.new('RGBA',(1280,768),BG)
for i,im in enumerate((Image.fromarray(lv),Image.fromarray(out))):
    t_=Image.new('RGBA',im.size,BG); t_.alpha_composite(im); Wd.alpha_composite(t_.crop((58,0,138,96)).resize((640,768),Image.NEAREST),(i*640,0))
Wd.save('tk7_cmp.png')
