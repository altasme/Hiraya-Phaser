import numpy as np, cv2
from PIL import Image
def prune(live,new,x2,fw,fh,chin):
    s='_x2' if x2 else ''
    Lr=np.array(Image.open(f'{live}/male_rest{s}.png')); R=np.array(Image.open(f'{new}/male_rest{s}.png')); H=np.array(Image.open(f'{new}/male_hair_ph_01{s}.png')); K=np.array(Image.open(f'{new}/male_skin_ph_01{s}.png'))
    tot=0
    for r in range(4):
        for c in range(16):
            fs=(slice(r*fh,(r+1)*fh),slice(c*fw,(c+1)*fw))
            for _ in range(3):
                a=R[fs][...,3]; changed=(R[fs]!=Lr[fs]).any(2)
                op=(a>=128).astype(np.float32); nb=cv2.boxFilter(op,-1,(3,3),normalize=False)-op
                cross=cv2.boxFilter(op,-1,(3,3),normalize=False,borderType=cv2.BORDER_CONSTANT)-op
                stray=changed&(a>0)&(((a<128)&(nb<=2))|((a>=128)&(nb<=1)&(R[fs][...,:3].max(2)<90)))
                la=Lr[fs][...,3]; lop=(la>=128).astype(np.float32); lnb=cv2.boxFilter(lop,-1,(3,3),normalize=False)-lop
                stray|=(a>0)&(nb<=1)&(lnb>=3)&(R[fs][...,:3].max(2)<90)   # live pixel left dangling by our edits
                stray[chin[r]+8:]=False
                if not stray.any(): break
                ys,xs=np.where(stray); R[fs][ys,xs]=0; H[fs][ys,xs,:3]=0; K[fs][ys,xs,:3]=0; tot+=int(stray.sum())
    s_=s
    Image.fromarray(R).save(f'{new}/male_rest{s_}.png'); Image.fromarray(H).save(f'{new}/male_hair_ph_01{s_}.png'); Image.fromarray(K).save(f'{new}/male_skin_ph_01{s_}.png')
    return tot
