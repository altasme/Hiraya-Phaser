import sys; sys.path.insert(0,'.'); sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/npc')
import numpy as np, cv2
from PIL import Image
from scout_comp import painted_rgba
HR='/tmp/claude-0/s/831887272466/scratchpad/hr/'
EXT=40
def ext_frame(view):
    rg=painted_rgba(HR+f'tk_out_{view}.png'); rg=np.pad(rg,((EXT*3,0),(0,0),(0,0))); X0,Y0=768-285,80
    c=rg[Y0:Y0+864+EXT*3,X0:X0+576].astype(np.float32); al=c[...,3:4]/255; pm=c[...,:3]*al
    H=288+EXT
    pm=cv2.resize(pm,(192,H),interpolation=cv2.INTER_AREA); al=cv2.resize(al[...,0],(192,H),interpolation=cv2.INTER_AREA)
    rgb=np.where(al[...,None]>0.01,pm/np.maximum(al[...,None],1e-3),0)
    fr=np.dstack([np.clip(rgb,0,255),al*255]).astype(np.uint8)
    a=fr[...,3].astype(np.float32)/255; g=fr[...,1].astype(np.float32); m=np.maximum(fr[...,0],fr[...,2]).astype(np.float32)
    edge=(a>0.02)&(a<0.98); spill=np.where(edge,np.clip(g-m-4,0,None),0); fr[...,1]=np.clip(g-spill*0.8,0,255).astype(np.uint8)
    return fr   # rows offset by EXT
def squash_bun(fr,yc,ytop_target=3):
    # fr extended (offset EXT); yc = crown row in FRAME coords; compress rows above yc so bun top lands at ytop_target
    a=fr[...,3]>0; rows=np.where(a[:EXT+yc].any(1))[0]; y_top=rows.min()-EXT   # frame coords (may be negative)
    yc_e=yc+EXT; tgt_e=ytop_target+EXT
    s=(yc_e-tgt_e)/max(1,(yc_e-(y_top+EXT)))
    out=np.zeros_like(fr)
    out[yc_e:]=fr[yc_e:]
    for y in range(tgt_e,yc_e):
        src=yc_e-(yc_e-y)/s; y0=int(np.floor(src)); f=src-y0
        if y0<0 or y0+1>=fr.shape[0]: continue
        r0=fr[y0].astype(np.float32); r1=fr[y0+1].astype(np.float32)
        a0=r0[:,3:4]/255; a1=r1[:,3:4]/255; al=a0*(1-f)+a1*f
        pm=r0[:,:3]*a0*(1-f)+r1[:,:3]*a1*f
        rgb=np.where(al>0.01,pm/np.maximum(al,1e-3),0)
        out[y]=np.concatenate([rgb,al*255],axis=1).clip(0,255).astype(np.uint8)
    return out[EXT:], y_top, s
if __name__=='__main__':
    for v in ('front','side','back'):
        fr=ext_frame(v); a=fr[...,3]>0
        rows=np.where(a.any(1))[0]; print(v,'top row (frame coords)',rows.min()-EXT)
        # crown: first row where width of mask jumps beyond bun: print widths
        print([ (y-EXT,int(a[y].sum())) for y in range(rows.min(),rows.min()+50,3)])
