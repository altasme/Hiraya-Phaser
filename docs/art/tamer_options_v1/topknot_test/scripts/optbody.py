import sys; sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/npc'); sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/tv6/tools/art')
import numpy as np, cv2
from PIL import Image
from npclib import C, shade, OUT
ROWS={'front':0,'side':2,'back':1}
def frame(sheet,view): r=ROWS[view]; return sheet.crop((0,r*288,192,r*288+288)).convert('RGBA')
def lay(d,g,slot,view):
    a=np.array(Image.open(f'{d}/{g}_{slot}_ph_01_x2.png')); r=ROWS[view]; return a[r*288:(r+1)*288,0:192,0]
def med(fr,mask):
    a=np.array(fr)[...,:3][mask]; return tuple(int(v) for v in np.median(a,axis=0))
def recolour(fr,mask,col,hi=1.08,lo=0.86,y0=None,y1=None):
    a=np.array(fr).astype(np.float32); ys,xs=np.where(mask)
    y0=ys.min() if y0 is None else y0; y1=ys.max() if y1 is None else y1
    # keep the original shading: new = col * (orig_lum / median_lum of region)
    lum=a[...,:3].mean(2); ml=np.median(lum[mask])
    k=np.clip(lum/ml,0.7,1.25)[...,None]
    a[mask,:3]=np.clip(np.array(col,np.float32)*k[mask],0,255)
    return Image.fromarray(a.astype(np.uint8))
def bandline(fr,x0,x1,y,col,h=2):
    a=np.array(fr)
    for yy in range(y,y+h):
        for x in range(x0,x1):
            if a[yy,x,3]>0: a[yy,x,:3]=col
    return Image.fromarray(a)
def apply(d,g,sheet,opt):
    out={}
    for v in ROWS:
        fr=frame(sheet,v); sk=lay(d,g,'skin',v)>30; al=np.array(fr)[...,3]>0
        top=lay(d,g,'top',v)>30; pants=lay(d,g,'pants',v)>30; shoes=lay(d,g,'shoes',v)>30
        topc=med(fr,top&al); pantc=med(fr,pants&al); shoec=med(fr,shoes&al)
        arms=sk.copy(); arms[:86]=False; arms[125:]=False; arms[:, :]=arms  # arm skin rows
        legs=sk.copy(); legs[:185]=False
        if opt.get('top')=='tunic':
            m=arms&al; fr=recolour(fr,m,shade(topc,1.05))
            ys,xs=np.where(m)
            # cuff bands per arm component
            n,lab=cv2.connectedComponents(m.astype(np.uint8),connectivity=4)
            for l in range(1,n):
                ys,xs=np.where(lab==l)
                if len(ys)<30: continue
                yb=ys.max()-2; fr=bandline(fr,xs.min(),xs.max()+1,yb,(238,224,190),3)
        if opt.get('pants')=='long':
            m=legs&al&(np.arange(288)[:,None]<222); fr=recolour(fr,m,shade(pantc,1.0))
            fr=cuff(fr,m,pantc,shade(pantc,0.78),216)
        if opt.get('pants')=='crop':
            m=legs&al&(np.arange(288)[:,None]<208); fr=recolour(fr,m,shade(pantc,1.0))
            fr=cuff(fr,m,pantc,shade(pantc,0.78),203)
        if opt.get('boots')=='tall':
            m=legs&al&(np.arange(288)[:,None]>=203)&(np.arange(288)[:,None]<222)
            if opt.get('pants')=='long': m&=False
            fr=recolour(fr,m,shade(shoec,1.0)); fr=cuff(fr,m,(150,110,76),shade(shoec,0.7),203,top=True)
        if opt.get('boots')=='sandal':
            m=shoes&al&(np.arange(288)[:,None]<251); fr=recolour(fr,m,med(fr,legs&al) if (legs&al).any() else (226,158,111))
            for yy in (236,243):
                fr=bandline(fr,*(span(m,yy)),yy,shoec,2)
        if opt.get('top')=='mantle':
            fr=mantle(fr,v,topc)
        out[v]=fr
    return out
def span(mask,y):
    xs=np.where(mask[y])[0]; return (xs.min(),xs.max()+1) if len(xs) else (0,0)
def cuff(fr,m,col,dark,ytop,top=False):
    a=np.array(fr); n,lab=cv2.connectedComponents(m.astype(np.uint8),connectivity=4)
    for l in range(1,n):
        ys,xs=np.where(lab==l)
        if len(ys)<30: continue
        for yy in range(ytop,ytop+3):
            for x in range(xs.min(),xs.max()+1):
                if lab[yy,x]==l: a[yy,x,:3]=col if yy<ytop+2 else dark
    return Image.fromarray(a)
def mantle(fr,v,topc):
    c=C(fr); col=(150,96,52); trim=(232,206,150)
    if v=='front':
        c.poly([(70,76),(122,76),(136,98),(130,112),(112,100),(80,100),(62,112),(56,98)],col,ow=1.6)
        c.line([(60,110),(76,100),(116,100),(132,110)],trim,1.4)
    elif v=='back':
        c.poly([(66,76),(126,76),(138,100),(134,142),(120,138),(106,144),(88,138),(70,144),(58,140),(54,100)],col,ow=1.6)
        c.line([(58,138),(74,142),(90,136),(106,142),(122,136),(132,140)],trim,1.4)
    else:
        c.poly([(78,76),(112,76),(116,104),(114,140),(92,134),(80,126),(76,100)],col,ow=1.6)
        c.line([(82,126),(92,132),(112,138)],trim,1.4)
    return c.done()
