import numpy as np, cv2
from PIL import Image
from tk10 import gen_ext, sh, EXT
from tk2 import squash_bun
YC={'front':20,'side':20,'back':20}; ZB={'front':76,'side':84,'back':74}
res={}
for i,(n,r) in enumerate((('front',0),('side',2),('back',1))):
    g,_,s=squash_bun(gen_ext(i),YC[n],3); print(n,'squash',round(s,2))
    lv=sh[r*288:(r+1)*288,:192].copy(); H,W=lv.shape[:2]; Y,X=np.mgrid[0:H,0:W]
    out=lv.copy(); head=Y<ZB[n]
    # remove live hair that sticks out beyond the painted head (live hair above zb gets replaced entirely)
    out[head]=g[head]
    if n=='side':
        fill=head&(g[...,3]==0)&(lv[...,3]>0)&(X>=90)&(Y>=60); out[fill]=lv[fill]
    # 1px dark outline on exterior edge of the painted head
    op=(out[...,3]>0).astype(np.uint8); er=cv2.erode(op,np.array([[0,1,0],[1,1,1],[0,1,0]],np.uint8))
    edge=(op>0)&(er==0)&(Y<ZB[n]-2); out[edge,:3]=(46,28,22)
    Image.fromarray(out).save(f'tk11_{n}.png'); res[n]=(lv,out)
BG=(120,150,120,255); W=Image.new('RGBA',(3*480,2*576),BG)
for i,n in enumerate(('front','side','back')):
    for j,im in enumerate(res[n]):
        t=Image.new('RGBA',(192,288),BG); t.alpha_composite(Image.fromarray(im)); W.alpha_composite(t.crop((40,0,152,134)).resize((480,576),Image.NEAREST),(i*480,j*576))
W.save('tk11_cmp.png')
