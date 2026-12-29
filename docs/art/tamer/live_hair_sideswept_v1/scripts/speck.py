import sys; sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/tv6/tools/art')
import numpy as np, cv2
from PIL import Image
from tamer_layers_compose import compose_eng
def fix(d,x2,fw,fh,rowmax):
    s='_x2' if x2 else ''
    C=np.array(compose_eng(d,'male',suffix=s))
    R=np.array(Image.open(f'{d}/male_rest{s}.png')); H=np.array(Image.open(f'{d}/male_hair_ph_01{s}.png')); K=np.array(Image.open(f'{d}/male_skin_ph_01{s}.png'))
    tot=0
    for r in range(4):
        for c in range(16):
            fs=(slice(r*fh,r*fh+rowmax[r]),slice(c*fw,(c+1)*fw)); f=C[fs]
            L=0.299*f[...,0]+0.587*f[...,1]+0.114*f[...,2]; dark=((L<105)&(f[...,3]>128)).astype(np.float32)
            nb=cv2.boxFilter(dark,-1,(3,3),normalize=False)-dark
            iso=(L>=105)&(f[...,3]>128)&(nb>=6)&(K[fs][...,0]>0)
            if iso.any():
                hv=H[fs][...,0]; med=int(np.median(hv[hv>40])) if (hv>40).any() else 150
                H[fs][iso,:3]=med; K[fs][iso,:3]=0; R[fs][iso,:3]=0; R[fs][iso,3]=255; tot+=int(iso.sum())
    Image.fromarray(R).save(f'{d}/male_rest{s}.png'); Image.fromarray(H).save(f'{d}/male_hair_ph_01{s}.png'); Image.fromarray(K).save(f'{d}/male_skin_ph_01{s}.png')
    return tot
SP='/tmp/claude-0/s/831887272466/scratchpad/lv/'
print(fix(SP+'walk_x2',True,192,288,(56,60,60,60)), fix(SP+'run_x1',False,96,144,(28,30,30,30)))
