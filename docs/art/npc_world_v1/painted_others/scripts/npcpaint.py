import sys; sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/npc')
import numpy as np
from PIL import Image
from scout_comp import painted_rgba, to_frame
import cv2
SCALE={('prospector','back'):0.968}
def frame(name,view):
    rg=painted_rgba(f'../hr/{name}_out_{view}.png')
    sc=SCALE.get((name,view))
    if sc:
        h,w=rg.shape[:2]; M=np.float32([[sc,0,768*(1-sc)],[0,sc,851*(1-sc)]])
        rg=cv2.warpAffine(rg.astype(np.float32),M,(w,h),flags=cv2.INTER_AREA if False else cv2.INTER_LINEAR,borderValue=(0,0,0,0)).clip(0,255).astype(np.uint8)
    fr=to_frame(rg)
    # remove green fringe: where alpha<255 pull colour toward the neighbouring opaque colour (despill)
    a=fr[...,3].astype(np.float32)/255
    rgb=fr[...,:3].astype(np.float32)
    bgc=np.array([120,150,120],np.float32)
    k=np.clip((1-a)*0.0,0,1)
    edge=(a>0.02)&(a<0.98)
    # unmix background: c = a*f + (1-a)*bg  (to_frame un-premultiplied already; so only despill green excess)
    g=rgb[...,1]; m=np.maximum(rgb[...,0],rgb[...,2])
    spill=np.where(edge,np.clip(g-m-4,0,None),0)
    rgb[...,1]=g-spill*0.8
    fr[...,:3]=np.clip(rgb,0,255).astype(np.uint8)
    return Image.fromarray(fr)
if __name__=='__main__':
    for n in ('angler','prospector','warden'):
        for v in ('front','side','back'):
            frame(n,v).save(f'{n}_final_{v}_x2.png')
