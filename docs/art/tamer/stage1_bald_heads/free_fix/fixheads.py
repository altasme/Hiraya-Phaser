import sys, json
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
PADV=60; TW,TH=448,416; VY=300
def refmask(g):
    r=np.asarray(Image.open(f'ref_{g}_head.png').convert('RGB')).astype(int)
    return ~((r[...,0]>230)&(r[...,1]<30)&(r[...,2]>230)), r
def cutmask(g):
    a=np.asarray(Image.open(f'raw_{g}.png').convert('RGB')).astype(int); H,W=a.shape[:2]
    R,G,B=a[...,0],a[...,1],a[...,2]; lum=a.sum(2)/3
    if g=='male': outline=(lum<95)
    else: outline=(R>B+18)&(lum<115)&(lum>18)
    outline=outline|(lum<45)&(g=='male')
    outline[714:716,:]=True; outline=ndi.binary_dilation(outline,iterations=1)
    lab,n=ndi.label(~outline); border=set(np.unique(np.r_[lab[0,:],lab[-1,:],lab[:,0],lab[:,-1]]))-{0}
    out=np.isin(lab,list(border)); fg=ndi.binary_fill_holes(~out); fg[716:,:]=False
    fg=ndi.binary_opening(fg,iterations=2)
    # remove glow remnants: purple
    fg&=~((np.minimum(R,B)-G)>40)
    return fg,a
def tile(arr,i,pad=0):
    x0=20+i*484; P=80; a=np.pad(arr,((P,P),(P,P))+(((0,0),) if arr.ndim==3 else ()))
    return a[VY-pad+P:VY+TH+pad+P, x0-pad+P:x0+TW+pad+P]
def iou(a,b): return (a&b).sum()/max(1,(a|b).sum())
out={}
for g in ('male','female'):
    rm,rimg=refmask(g); fg,raw=cutmask(g)
    canvas=np.zeros((1024,1536,4),np.uint8); log={}
    for i,view in enumerate(('front','side','back')):
        R_=tile(rm,i); Rimg=tile(rimg,i)
        # registration on the body region (below collar top, local y>=290) by scale+translate of the raw view window
        pad=PADV; Fw=tile(fg,i,pad); Iw=tile(raw,i,pad)
        best=(-1,1,0,0)
        body=np.zeros((TH,TW),bool); body[265:345,TW//2-120:TW//2+120]=True
        def tf(m,s,dx,dy):   # window mask -> tile coords: scale about tile center-bottom
            M=np.array([[1/s,0],[0,1/s]]); c=np.array([TW/2+pad,TH+pad]); 
            off=c-M@np.array([TW/2,TH])-np.array([dy,dx])*(-1)  # placeholder, replaced below
            return None
        def warp(m,s,dx,dy,order=0):
            # output tile pixel (y,x) samples input window at ((y-TH)/s+TH+pad-dy, (x-TW/2)/s+TW/2+pad-dx)
            yy,xx=np.mgrid[0:TH,0:TW]; sy_=(yy-TH)/s+TH+pad-dy; sx_=(xx-TW/2)/s+TW/2+pad-dx
            return ndi.map_coordinates(m.astype(float),[sy_,sx_],order=1,mode='constant')
        for s in np.arange(0.98,1.0301,0.005):
            for dy in range(-25,26,3):
                for dx in range(-25,26,3):
                    w=warp(Fw,s,dx,dy)>0.5; sc=iou(w&body,R_&body)
                    if sc>best[0]: best=(sc,s,dx,dy)
        sc0,s0,dx0,dy0=best
        for s in np.arange(s0-0.01,s0+0.0101,0.0025):
            for dy in range(dy0-5,dy0+6):
                for dx in range(dx0-5,dx0+6):
                    w=warp(Fw,s,dx,dy)>0.5; sc=iou(w&body,R_&body)
                    if sc>best[0]: best=(sc,s,dx,dy)
        sc,s,dx,dy=best
        # warp image channels
        chans=[warp(Iw[...,c],s,dx,dy) for c in range(3)]; A=warp(Fw,s,dx,dy)
        img=np.dstack(chans).clip(0,255); al=(A>0.5)
        # dome shrink: above split row, compress about axis so the bald silhouette sits inside the approved silhouette (dilated 1px)
        ysp=int(np.where(R_.any(1))[0][0]+ (np.where(R_.any(1))[0][-1]-np.where(R_.any(1))[0][0])*0)  # placeholder
        YS=245   # ear row in tile coords (ears at ~y 545-300)
        Rd=ndi.binary_dilation(R_,iterations=1)
        ax=TW/2 if view!='side' else None
        if view=='side':
            ys,xs=np.where(R_[:YS]); axx=xs.max()-0  # face-front side x (right side)
            axx=np.where(R_[200:260].any(0))[0].max()
        def dome(sx,sy):
            yy,xx=np.mgrid[0:TH,0:TW].astype(float)
            ysrc=np.where(yy<YS, YS-(YS-yy)/sy, yy)
            w=np.clip((YS-yy)/60.0,0,1)    # ramp: no horizontal squeeze at ear level
            if view=='side':
                xs_=axx-(axx-xx)/(1-(1-sx)*w)
            else:
                xs_=TW/2+(xx-TW/2)/(1-(1-sx)*w)
            return ysrc,xs_
        def apply(m,sx,sy,order=1):
            ysrc,xs_=dome(sx,sy); return ndi.map_coordinates(m.astype(float),[ysrc,xs_],order=order,mode='constant')
        def viol(sx,sy):
            a=apply(al,sx,sy)>0.5; top=a[:YS+10]; return (top&~Rd[:YS+10]).sum()
        v0=viol(1,1); cands=[]
        for sy in np.arange(1.0,0.86,-0.02):
            for sx in np.arange(1.0,0.86,-0.02):
                v=viol(sx,sy)
                if v<=60: cands.append((sx*sy,sx,sy,v))
        cands.sort(reverse=True); _,sx,sy,v=cands[0] if cands else (0,0.86,0.86,viol(0.86,0.86))
        chans=[apply(img[...,c],sx,sy) for c in range(3)]; A2=apply(al.astype(float),sx,sy)
        img2=np.dstack(chans).clip(0,255)
        # final clean: inside the approved silhouette (dilated 3 px) only
        keep=ndi.binary_dilation(R_,iterations=3)
        A3=np.where(keep,A2,0); A3=np.array(Image.fromarray((A3*255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.7)))
        if view!='side':
            R0,G0,B0=img2[...,0],img2[...,1],img2[...,2]; lum=(R0+G0+B0)/3; cx_=TW//2
            col=lum[:,cx_]; a3=A3[:,cx_]>127; yc=None; seen_skin=False; run=False
            for y in range(120,TH):
                if not a3[y]: break
                dark=(col[y]<95) 
                if dark and not run: run=True; ystart=y
                if run and not dark: yc=y; break
            if yc is None: yc=300
            # chin/nape line = bottom of that first dark outline run; everything below is neck/collar/tunic = removed
            A3[yc+1:,:]=0
            tun=((B0>R0+10)&(G0>R0))|(lum>205)|((R0<150)&(G0<110)&(B0<90)&(np.arange(TH)[:,None]>yc-30))
            A3=np.where(tun,0,A3); lab_,n_=ndi.label(A3>20); 
            if n_>1: sz=ndi.sum(A3>20,lab_,range(1,n_+1)); A3=np.where(lab_==(1+int(np.argmax(sz))),A3,0)
            log[view+'_neck_cut_row']=int(yc)
        tl=np.dstack([img2,A3]).astype('uint8')
        x0=20+i*484; canvas[VY:VY+TH,x0:x0+TW]=tl
        log[view]=dict(reg_iou=round(float(sc),3),scale=round(float(s),4),dx=int(dx),dy=int(dy),dome_sx=round(float(sx),2),dome_sy=round(float(sy),2),viol_before=int(v0),viol_after=int(v))
        # body-region and lower-face IoU after fix
        fa=(A3>127); log[view]['iou_body']=round(float(iou(fa[300:],R_[300:])),3); log[view]['iou_lower_head']=round(float(iou(fa[170:300],R_[170:300])),3)
    Image.fromarray(canvas,'RGBA').save(f'fixed_{g}.png'); out[g]=log; print(g,json.dumps(log))
    # overlay
    ref=Image.open(f'ref_{g}_head.png').convert('RGBA'); a=np.asarray(ref).astype(int); m=(a[...,0]>230)&(a[...,1]<30)&(a[...,2]>230); a[...,3]=np.where(m,0,255); r=Image.fromarray(a.astype('uint8'),'RGBA')
    o=Image.new('RGBA',ref.size,(40,50,40,255)); o.alpha_composite(r); f=Image.fromarray(canvas,'RGBA'); f.putalpha(f.getchannel('A').point(lambda v:v*6//10)); o.alpha_composite(f); o.crop((0,250,1536,740)).save(f'overlay_fixed_{g}.png')
    chk=Image.new('RGBA',(1536,1024),(60,80,60,255)); chk.alpha_composite(Image.fromarray(canvas,'RGBA')); chk.crop((0,250,1536,740)).convert('RGB').save(f'fixedchk_{g}.png')
json.dump(out,open('fix_gate.json','w'),indent=1)
