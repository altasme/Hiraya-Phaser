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
REG={'front':dict(boxes=[(94,114,146,190)],polys=[[(70,66),(118,66),(128,116),(96,116),(70,94)]]),
     'side':dict(boxes=[(74,78,120,114),(92,108,134,172)],polys=[]),
     'back':dict(boxes=[(60,70,126,162)],polys=[])}
HAIR_TINT=(54,44,44)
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
    pm=polymask(REG[view]['polys'])
    if REG[view]['polys']:
        def brown(arr):
            hv=cv2.cvtColor(arr[...,:3].astype(np.uint8),cv2.COLOR_RGB2HSV)
            return ((((hv[...,0]>=3)&(hv[...,0]<=25)&(hv[...,1]>=90)&(hv[...,2]>=50)&(hv[...,2]<=185))|(((hv[...,0]<=6)|(hv[...,0]>=170))&(hv[...,1]>=120)&(hv[...,2]>=120)))&(hv[...,2]>0)).astype(np.uint8)
        br=cv2.dilate(brown(pa),np.ones((3,3),np.uint8)).astype(np.float32)
        pm=pm*br
    A=np.maximum(A,pm)
    A=cv2.GaussianBlur(A,(0,0),0.7)
    # premultiplied lerp
    bp=ba[...,:3]*(ba[...,3:4]/255); pp=pa[...,:3]*(pa[...,3:4]/255)
    ap=(ba[...,3]*(1-A)+pa[...,3]*A)/255
    prem=bp*(1-A[...,None])+pp*A[...,None]
    rgb=np.where(ap[...,None]>0.01,prem/np.maximum(ap[...,None],1e-3),0)
    out=np.dstack([rgb,ap*255]).clip(0,255).astype(np.uint8)
    if view in ('back','side'):
        row={'back':1,'side':2}[view]
        hl=np.array(Image.open('base/male_hair_ph_01_x2.png'))[row*288:(row+1)*288,0:192]
        hairb=cell(base(dict(TINTS['scout'],hair=HAIR_TINT)),row)
        hb=np.array(hairb).astype(np.uint8)
        hm=(hl[...,0]>25)&(ba[...,3]>200)
        hatm=cv2.dilate(keep,np.ones((3,3),np.uint8))>0
        allow=np.zeros_like(hm)
        for x in range(192):
            ys=np.where(hatm[:62,x])[0]
            y0=(ys.max()+1) if len(ys) else 52
            allow[max(y0,0):82,x]=True
        core=hm.copy()
        ring=cv2.dilate(hm.astype(np.uint8),np.ones((3,3),np.uint8))>0
        dark=(ba[...,:3].sum(2)<150)
        hm=(core|(ring&dark))&(ba[...,3]>200)&allow
        core&=allow
        if view=='back':
            xs=np.arange(192); ylim=(78-7*np.clip(np.abs(xs-95)/24.0,0,1)**2).astype(int)
            for x in range(192): hm[ylim[x]:,x]=False; core[ylim[x]:,x]=False
        px=hb[...,:3].astype(np.float32); mean=px[core].mean(axis=0)
        st=np.clip(mean+(px-mean)*1.7+4,0,255); hb2=hb.copy(); hb2[...,:3]=np.where(core[...,None],st,px).astype(np.uint8)
        if view=='back':
            hd=np.array(cell(base({}),row).convert('RGBA')).astype(np.float32)
            lum=hd[...,:3]@np.array([.3,.59,.11],np.float32)
            dk=np.array([16,12,15],np.float32); lt=np.array([84,68,66],np.float32)
            lo2,hi2=np.percentile(lum[core],[3,97]); L=np.clip((lum-lo2)/(hi2-lo2+1e-3),0,1)[...,None]
            cr=(dk+(lt-dk)*L**1.9)
            hb2[...,:3]=np.where(hm[...,None],cr,hb2[...,:3]).astype(np.uint8)
        out[hm]=hb2[hm]
        from PIL import ImageDraw
        lay=Image.new('RGBA',(192*4,288*4),(0,0,0,0)); d=ImageDraw.Draw(lay)
        ARC={'back':[[(78,54),(80,62),(86,70),(92,75)],[(112,54),(110,62),(104,70),(98,75)],[(95,53),(95,62),(95,73)],[(86,54),(88,62),(91,69)],[(104,54),(102,62),(99,69)]],
             'side':[[(112,54),(118,62),(116,70)],[(104,52),(110,60),(108,66)],[(96,52),(100,58),(100,63)]]}[view]
        for arc in (ARC if view=='side' else []):
            d.line([(x*4+2,y*4+2) for x,y in arc],fill=(30,22,24,255),width=4,joint='curve')
            d.line([(x*4+6,y*4+2) for x,y in arc],fill=(96,80,76,255),width=2,joint='curve')
        lay=lay.resize((192,288),Image.BOX); la=np.array(lay).astype(np.float32); al=(la[...,3:4]/255)*0.85*core[...,None]
        out[...,:3]=np.clip(out[...,:3]*(1-al)+la[...,:3]*al,0,255).astype(np.uint8)
    if view=='back':
        o2=out.copy()
        for x in range(82,109):
            d=(x-95)/14.0; yn=int(round(76-6*min(1,d*d)))
            for y in range(70,77):
                if y>yn and o2[y,x,3]>0:
                    src=o2[78,x] if o2[78,x][0]>140 else o2[79,x]
                    out[y,x]=src
            # outline along the curve
            if abs(d)<1:
                out[yn,x,:3]=(52,30,24); out[yn,x,3]=255
            # remove old flat outline row
            if out[72,x,0]==0x42 and out[72,x,1]==0x24 and yn>72: out[72,x]=out[71,x]
        out=np.array(Image.fromarray(out))
    return Image.fromarray(out)
if __name__=='__main__':
    for v in ('front','side','back'):
        compose(v,f'scout_out_{v}.png').save(f'scout_final_{v}_x2.png')
    r=Image.new('RGBA',(3*160,270),(120,150,120,255))
    for i,v in enumerate(('front','side','back')): r.alpha_composite(Image.open(f'scout_final_{v}_x2.png').crop((20,0,180,270)),(i*160,0))
    r.resize((r.width*4,r.height*4),Image.NEAREST).save('scout_final_4x.png')
