import sys; sys.path.insert(0,'.')
import numpy as np, cv2
from PIL import Image
def clean(d,x2,fw,fh,chin,thr=30):
    s='_x2' if x2 else ''
    R=np.array(Image.open(f'{d}/male_rest{s}.png')); H=np.array(Image.open(f'{d}/male_hair_ph_01{s}.png')); K=np.array(Image.open(f'{d}/male_skin_ph_01{s}.png'))
    tot=0; per=[]
    for r in range(4):
        for c in range(16):
            fs=(slice(r*fh,(r+1)*fh),slice(c*fw,(c+1)*fw)); a=R[fs][...,3]
            m=(a>=1).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(m,connectivity=8)
            ch=chin[r]
            for i in range(1,n):
                top,h=st[i,1],st[i,3]
                if top+h-1<=ch+0 and st[i,4]<2500:   # entirely above/at chin row and detached from everything below
                    mm=(l==i); R[fs][mm]=0; H[fs][mm,:3]=0; K[fs][mm,:3]=0; tot+=int(mm.sum()); per.append((r,c,int(st[i,4])))
    Image.fromarray(R).save(f'{d}/male_rest{s}.png'); Image.fromarray(H).save(f'{d}/male_hair_ph_01{s}.png'); Image.fromarray(K).save(f'{d}/male_skin_ph_01{s}.png')
    return tot,per
if __name__=='__main__':
    SP='/tmp/claude-0/s/831887272466/scratchpad/lv/'
    print(clean(SP+'walk_x2',True,192,288,(72,72,81,81))[0]); print(clean(SP+'run_x1',False,96,144,(36,36,40,40))[0])
