import numpy as np, cv2
from PIL import Image
from tk5 import compose_side_live
a=np.array(compose_side_live())
a[:4,:,3]=0
for y,t in ((4,3),(5,1)):
    xs=np.where(a[y,:,3]>0)[0]; xs=xs[xs<150]; a[y,xs[:t],3]=0; a[y,xs[-t:],3]=0
xs=np.where(a[4,:,3]>0)[0]; a[4,xs,:3]=(58,34,26)
op=(a[...,3]>0).astype(np.uint8)
n,lab=cv2.connectedComponents(1-op,connectivity=4)
hole=(lab!=lab[0,0])&(lab>0)
hole&=np.isin(lab,[l for l in range(1,n) if (lab==l).sum()<400]); hole[80:]=False
inp=cv2.inpaint(a[...,:3].copy(),(hole*255).astype(np.uint8),3,cv2.INPAINT_TELEA); a[hole,:3]=inp[hole]; a[hole,3]=255
op=(a[...,3]>0).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(op,connectivity=8)
for i in range(1,n):
    if st[i,4]<40 and st[i,1]<80: a[lab==i,3]=0
for _ in range(3):
    op=(a[...,3]>0).astype(np.uint8)
    nb=cv2.filter2D(op,-1,np.array([[0,1,0],[1,0,1],[0,1,0]],np.float32),borderType=cv2.BORDER_CONSTANT)
    tick=(op>0)&(nb<=1); tick[80:]=False; a[tick,3]=0
Image.fromarray(a).save('tk5_live_side.png')
BG=(120,150,120,255)
sh=Image.open('m_iris_sheet.png').convert('RGBA'); lvf=sh.crop((0,2*288,192,3*288)); f=Image.fromarray(a)
W=Image.new('RGBA',(1280,768),BG)
for i,im in enumerate((lvf,f)):
    t=Image.new('RGBA',im.size,BG); t.alpha_composite(im); W.alpha_composite(t.crop((58,0,138,96)).resize((640,768),Image.NEAREST),(i*640,0))
W.save('tk5_cmp.png')
