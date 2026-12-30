import numpy as np
from PIL import Image
a=np.array(Image.open('tk5_live_side.png').convert('RGBA'))
H,W=a.shape[:2]; Y,X=np.mgrid[0:H,0:W]
HC=np.array((74,44,34)); OL=np.array((50,30,24))
hair=lambda p:(p[...,3]>0)&(p[...,:3].astype(int).mean(2)<95)
# 1) ghost ear above the real ear: replace skin/outline specks at x97-111,y57-64 with hair
reg=(X>=96)&(X<=111)&(Y>=56)&(Y<=64)&(a[...,3]>0)&~hair(a)
reg|=(X>=96)&(X<=111)&(Y>=56)&(Y<=64)&(a[...,3]>0)&(a[...,:3].astype(int).mean(2)<150)&(a[...,:3].astype(int).mean(2)>=95)
a[reg,:3]=HC; a[reg,3]=255
# 2) curved fringe: left edge x_left(y) from (72,40) curving to (76,53)
xl=lambda y:72+4.5*np.clip((y-40)/13.0,0,1)**2
inz=(Y>=34)&(Y<=53)
cut=inz&(X<xl(Y))&(Y>=36)&hair(a)
a[cut,3]=0
fill=inz&(X>=np.ceil(xl(Y)))&(X<=96)&(Y>=40)&(Y<=53)&(~hair(a))&(a[...,3]>0)
# only fill skin above the brow: rows above brow line (brow dark starts ~y52)
a[fill,:3]=HC; a[fill,3]=255
# outline the new left edge
for y in range(40,54):
    x=int(np.ceil(xl(y)))
    if a[y,x,3]>0: a[y,x,:3]=OL
Image.fromarray(a).save('tk6_live_side.png')
BG=(120,150,120,255); t=Image.new('RGBA',(192,288),BG); t.alpha_composite(Image.fromarray(a))
t.crop((60,30,130,90)).resize((840,720),Image.NEAREST).save('z6b.png')
