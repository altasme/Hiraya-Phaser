import sys; sys.path.insert(0,'.')
from tk2 import *
from PIL import Image
sh=Image.open('m_iris_sheet.png').convert('RGBA')
def live(v): r={'front':0,'side':2,'back':1}[v]; return np.array(sh.crop((0,r*288,192,r*288+288)))
YC={'front':21,'side':16,'back':15}
DK=np.array((48,28,22),float); LT=np.array((150,100,72),float)
def recol_gen(a,lo=30,hi=140):
    # recolour hair-brown pixels only (skin/others untouched): hair = dark, R-B>10, lum<135
    out=a.copy(); lum=a[...,:3].astype(float).mean(2); R,B=a[...,0].astype(int),a[...,2].astype(int)
    hair=(a[...,3]>0)&(lum<135)&(R-B>10)
    t=np.clip((lum-lo)/(hi-lo),0,1)[...,None]**1.1; col=DK*(1-t)+LT*t
    out[...,:3]=np.where(hair[...,None],col,a[...,:3]).astype(np.uint8); return out
def stretch_rows(a,y0,y1,y1n,xr):
    # stretch rows [y0,y1] to [y0,y1n] for columns xr only (hair body), leave other columns
    out=a.copy(); x0,x1=xr
    for y in range(y0,y1n+1):
        src=y0+(y-y0)*(y1-y0)/(y1n-y0); i=int(np.floor(src)); f=src-i
        r0=a[i,x0:x1].astype(float); r1=a[min(i+1,a.shape[0]-1),x0:x1].astype(float)
        a0=r0[:,3:4]/255; a1=r1[:,3:4]/255; al=a0*(1-f)+a1*f
        pm=r0[:,:3]*a0*(1-f)+r1[:,:3]*a1*f; rgb=np.where(al>0.01,pm/np.maximum(al,1e-3),0)
        out[y,x0:x1]=np.concatenate([rgb,al*255],axis=1).clip(0,255).astype(np.uint8)
    return out
def compose(v):
    lv=live(v); fr=ext_frame(v); g,_,s=squash_bun(fr,YC[v]); g=recol_gen(g)
    out=lv.copy(); H,W=lv.shape[:2]; Y,X=np.mgrid[0:H,0:W]
    if v=='front':
        Zb=74; z=(Y<Zb); keep=(X>=74)&(X<=118)&(Y>=50)
    elif v=='side':
        Zb=76; z=(Y<Zb)|((X>=92)&(Y<86)); keep=(X<=89)&(Y>=50)
    else:
        Zb=74; z=(Y<Zb); keep=np.zeros((H,W),bool)
        g=stretch_rows(g,56,67,Zb-1,(74,119))
        R_,G_,B_=[g[...,i].astype(int) for i in range(3)]; Yg,Xg=np.mgrid[0:g.shape[0],0:g.shape[1]]
        wedge=(g[...,3]>0)&(R_-B_>25)&((R_+G_+B_)/3>80)&(Xg>=76)&(Xg<=116)&(Yg>=60)&(Yg<Zb)
        g[wedge]=(70,40,32,255)
    if v=='side': g=stretch_rows(g,56,66,80,(108,128))
    region=z&~keep
    out[region]=g[region]
    if v=='side':
        d=np.sqrt((X-102.0)**2+(Y-54.0)**2); cut=(Y>=60)&(X>=104)&(d>27.5)&(Y<80)
        out[cut,3]=0
    if v=='side':
        hole=(out[...,3]<250)&(X>=94)&(X<=109)&(Y>=64)&(Y<=84)
        out[hole]=(214,146,100,255)
        # right edge of the neck: thin outline where neck meets background
        for y in range(66,82):
            xs=np.where(out[y,94:112,3]>0)[0]
    return Image.fromarray(out)
if __name__=='__main__':
    from PIL import ImageDraw
    BG=Image.new('RGBA',(192,288),(120,150,120,255)); W=Image.new('RGBA',(3*480,480),(120,150,120,255))
    for i,v in enumerate(('front','side','back')):
        f=compose(v); f.save(f'tk2_live_{v}.png'); t=BG.copy(); t.alpha_composite(f); W.alpha_composite(t.crop((50,0,140,90)).resize((480,480),Image.NEAREST) if False else t.crop((46,0,146,100)).resize((480,480),Image.NEAREST),(i*480,0))
    W.save('tk2_try.png')
