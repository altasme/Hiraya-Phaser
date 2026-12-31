import numpy as np
from PIL import Image
sh=np.array(Image.open('m_iris_sheet.png').convert('RGBA')); ROW={'front':0,'side':2,'back':1}
tot={}
for n in ('front','side','back'):
    a=np.array(Image.open(f'tk15_{n}.png').convert('RGBA')); lv=sh[ROW[n]*288:(ROW[n]+1)*288,:192]
    changed=np.abs(a.astype(int)-lv.astype(int)).sum(2)>0
    H,W=a.shape[:2]; lum=a[...,:3].astype(int).mean(2); rb=a[...,0].astype(int)-a[...,2].astype(int)
    dark=(a[...,3]>0)&(lum<120)
    cnt=0; b=a.copy()
    for y in range(2,100):
        for x in range(2,W-2):
            if not changed[y,x] or a[y,x,3]==0: continue
            if rb[y,x]>38 and 90<lum[y,x]<200:
                nb=dark[y-1:y+2,x-1:x+2].sum()
                if nb>=3:
                    win=a[y-1:y+2,x-1:x+2].reshape(-1,4); dm=dark[y-1:y+2,x-1:x+2].reshape(-1)
                    b[y,x,:3]=np.median(win[dm][:,:3],axis=0); cnt+=1
    tot[n]=cnt; Image.fromarray(b).save(f'tk16_{n}.png')
print(tot)
