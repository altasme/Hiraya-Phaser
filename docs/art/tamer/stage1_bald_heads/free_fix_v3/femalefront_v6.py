"""Female front ears built the male way: the male front ear (solid, inner-ear shading, continuous outline) is transplanted, recoloured to the female skin/outline, and aligned to the female skull edge."""
import json, numpy as np, cv2
F=cv2.imread('fixed_female_v5.png',cv2.IMREAD_UNCHANGED); Mm=cv2.imread('fixed_male_v5.png',cv2.IMREAD_UNCHANGED)
gf=json.load(open('gate_female_v5.json'))['views']['front']; gm=json.load(open('gate_male_v5.json'))['views']['front']
fr=F[:,:512].copy(); mr=Mm[:,:512].copy(); fa=fr[...,3]>0; ma=mr[...,3]>0
def skin(im,a): return np.median(im[cv2.erode(a.astype(np.uint8),np.ones((25,25),np.uint8))>0][:,:3],axis=0)
def outline_col(im,a):
    px=im[a][:,:3]; d=px[np.argsort(px.astype(int).sum(1))[:max(30,len(px)//40)]]; return np.median(d,axis=0)
FS,MS=skin(fr,fa),skin(mr,ma); FO,MO=outline_col(fr,fa),outline_col(mr,ma)
BW=36
def ear_rows(a,x0,x1,side):
    c=a[:,x0:x0+8] if side==0 else a[:,x1-7:x1+1]; r=np.where(c.any(1))[0]; return r.min(),r.max()
def edge(a,y,side):
    r=np.where(a[y])[0]; return r.min() if side==0 else r.max()
for side in (0,1):
    f0,f1=ear_rows(fa,gf['x0'],gf['x1'],side); m0,m1=ear_rows(ma,gm['x0'],gm['x1'],side)
    dy=int(round((f0+f1)/2-(m0+m1)/2))
    ya_f,ya_m=f0-18,m0-18
    ox=int(edge(fa,ya_f,side)-edge(ma,ya_m,side))          # align the skull edge above the ear
    xa=gf['x0'] if side==0 else gf['x1']-BW+1
    xm=gm['x0'] if side==0 else gm['x1']-BW+1
    H=max(f1,m1+dy)-min(f0,m0+dy)+14; Y0=min(f0,m0+dy)-7
    # male band, shifted
    band=np.zeros((H,BW,4),np.uint8)
    for yy in range(H):
        ysrc=Y0+yy-dy
        if 0<=ysrc<1024:
            for xx in range(BW):
                xs=xm+xx-ox
                if 0<=xs<512: band[yy,xx]=mr[ysrc,xs]
    rgb=band[...,:3].astype(np.float32); s_m=MS.sum(); s_o=MO.sum()
    w=np.clip((rgb.sum(2)-s_o)/(s_m-s_o),0,1)[...,None]
    rec=np.clip(rgb+(FS-MS),0,255)*w+FO*(1-w)
    alpha=band[...,3]>0
    # feather the inner seam (skull side) over 5 px by only replacing where the female pixel is not skull interior
    for yy in range(H):
        for xx in range(BW):
            xa_=xa+xx
            inner=(BW-1-xx) if side==0 else xx          # distance from the outer edge side
            if side==0: dist_inner=BW-1-xx
            else: dist_inner=xx
            if dist_inner<4: continue                    # leave the last 4 px to the female skull
            fr[Y0+yy,xa_,:3]=rec[yy,xx].astype(np.uint8); fr[Y0+yy,xa_,3]=255 if alpha[yy,xx] else 0
F[:,:512]=fr; cv2.imwrite('female_front_v6_tmp.png',F)
