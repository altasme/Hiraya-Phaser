import sys; sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/npc')
import numpy as np, cv2
from PIL import Image
from npcs import base, cell, ROW, TINTS
def painted_rgba(path):
    a=np.array(Image.open(path).convert('RGB'))
    h,w=a.shape[:2]; mask=np.zeros((h+2,w+2),np.uint8)
    flags=4|(255<<8)|cv2.FLOODFILL_MASK_ONLY
    b=a.copy()
    for s in ((3,3),(w-4,3),(3,h-4),(w-4,h-4),(w//2,h-4),(w//2,3),(3,h//2),(w-4,h//2)):
        cv2.floodFill(b,mask,s,(0,0,0),(10,10,10),(10,10,10),flags)
    bg=mask[1:-1,1:-1]>0
    # holes: pixels very close to local bg colour not reached
    bgcol=np.median(a[bg].reshape(-1,3),axis=0)
    close=(np.abs(a.astype(int)-bgcol).sum(2)<30)
    bg=bg|close
    fg=(~bg).astype(np.uint8)
    fg=cv2.morphologyEx(fg,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    fg=cv2.erode(fg,np.ones((3,3),np.uint8))
    return np.dstack([a,fg*255])
def to_frame(rgba):
    X0,Y0=768-95*3,80
    c=rgba[Y0:Y0+864,X0:X0+576].astype(np.float32)
    al=c[...,3:4]/255; pm=c[...,:3]*al
    pm=cv2.resize(pm,(192,288),interpolation=cv2.INTER_AREA); al=cv2.resize(al[...,0],(192,288),interpolation=cv2.INTER_AREA)
    rgb=np.where(al[...,None]>0.01,pm/np.maximum(al[...,None],1e-3),0)
    return np.dstack([np.clip(rgb,0,255),al*255]).astype(np.uint8)
REG={'front':dict(boxes=[(76,68,116,108)],polys=[[(72,70),(100,70),(128,112),(143,112),(145,190),(94,190),(94,136),(70,92)]]),
     'side':dict(boxes=[(74,78,120,114),(92,108,134,172)],polys=[]),
     'back':dict(boxes=[(60,70,126,162)],polys=[])}
def polymask(polys):
    m=np.zeros((288,192),np.uint8)
    for p in polys: cv2.fillPoly(m,[np.array(p,np.int32)],1)
    return m.astype(np.float32)
def compose(view,painted_path):
    b=cell(base(TINTS['scout']),ROW[view]).convert('RGBA'); p=Image.fromarray(to_frame(painted_rgba(painted_path)))
    pa=np.array(p).astype(np.float32); ba=np.array(b).astype(np.float32)
    ok=(pa[...,3]>250)&(ba[...,3]>250); ok[:60]=False
    for (x0,y0,x1,y1) in REG[view]['boxes']: ok[y0:y1,x0:x1]=False
    ok&=cv2.erode(ok.astype(np.uint8),np.ones((5,5),np.uint8))>0
    ok&=polymask(REG[view]['polys'])==0 if REG[view]['polys'] else True
    for ch in range(3):
        a=pa[...,ch][ok]; bb=ba[...,ch][ok]; A_=np.vstack([a,np.ones_like(a)]).T
        g,o_=np.linalg.lstsq(A_,bb,rcond=None)[0]; pa[...,ch]=np.clip(pa[...,ch]*g+o_,0,255)
    A=np.zeros((288,192),np.float32); A[:52]=1
    hsv=cv2.cvtColor(pa[...,:3].astype(np.uint8),cv2.COLOR_RGB2HSV)
    h,sat,val=hsv[...,0],hsv[...,1],hsv[...,2]
    hat=(((h>=35)&(h<=85)&(sat>70))|(((h<=8)|(h>=170))&(sat>150)&(val>150)))&(pa[...,3]>200)
    hat[60:]=False
    hat=cv2.morphologyEx(hat.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8))
    # keep hat pixels only connected to the top zone
    n,lab=cv2.connectedComponents(hat,connectivity=8); keep=np.zeros_like(hat)
    for l in range(1,n):
        ys,xs=np.where(lab==l)
        if ys.min()<54 and len(ys)>12: keep[lab==l]=1
    A=np.maximum(A,cv2.dilate(keep,np.ones((5,5),np.uint8)).astype(np.float32))
    for (x0,y0,x1,y1) in REG[view]['boxes']: A[y0:y1,x0:x1]=1
    A=np.maximum(A,polymask(REG[view]['polys']))
    A=cv2.GaussianBlur(A,(0,0),0.7)
    # premultiplied lerp
    bp=ba[...,:3]*(ba[...,3:4]/255); pp=pa[...,:3]*(pa[...,3:4]/255)
    ap=(ba[...,3]*(1-A)+pa[...,3]*A)/255
    prem=bp*(1-A[...,None])+pp*A[...,None]
    rgb=np.where(ap[...,None]>0.01,prem/np.maximum(ap[...,None],1e-3),0)
    out=np.dstack([rgb,ap*255]).clip(0,255).astype(np.uint8)
    # restore base hair over scarf/neck zone (natural nape) for back and side
    if view in ('back','side'):
        row={'back':1,'side':2}[view]
        hl=np.array(Image.open('base/male_hair_ph_01_x2.png'))[row*288:(row+1)*288,0:192]
        hm=(hl[...,0]>25)&(ba[...,3]>200); hm[:52]=False; hm[74:]=False
        hm=cv2.erode(hm.astype(np.uint8),np.ones((2,2),np.uint8))>0
        out[hm]=ba[hm].astype(np.uint8)
    return Image.fromarray(out)
if __name__=='__main__':
    for v in ('front','side','back'):
        compose(v,f'scout_out_{v}.png').save(f'scout_final_{v}_x2.png')
    r=Image.new('RGBA',(3*160,270),(120,150,120,255))
    for i,v in enumerate(('front','side','back')): r.alpha_composite(Image.open(f'scout_final_{v}_x2.png').crop((20,0,180,270)),(i*160,0))
    r.resize((r.width*4,r.height*4),Image.NEAREST).save('scout_final_4x.png')
