import sys; sys.path.insert(0,'.'); sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/tv6/tools/art')
import numpy as np, cv2, os, shutil
from PIL import Image
from shifts import shifts
SP='/tmp/claude-0/s/831887272466/scratchpad/'
def L(d,g,n,x2): return np.array(Image.open(f"{d}/{g}_{n}{'_x2' if x2 else ''}.png"))
def cream(R): return (R[...,0]>=200)&(R[...,1]>=180)&(R[...,2]>=130)&(R[...,3]>0)
def fix_side(Rf,Hf,Kf,Ef,Tf,Rm,Km,Tm,Hm,s,dx,dy):
    """right-facing frame: male collar replaces female collar; strand shortened. arrays are frame-sized (H,W,4)/(H,W) layers"""
    h,w=Hf.shape[:2]
    rows=np.arange(h)[:,None]
    head=(Kf[...,0]>20)|(Hf[...,0]>6)|(Ef[...,0]>10)
    rmin=int(74*s)+dy
    Cf=cream(Rf)&(Kf[...,0]==0)&(Hf[...,0]<=6)&(rows>=rmin)
    Cm=cream(Rm)&(rows>=rmin)
    allc=Cf|Cm
    ys,xs=np.where(allc)
    y0_,y1_=ys.min()-1,ys.max()+int(4*s)+1; x0_,x1_=xs.min()-int(3*s),xs.max()+int(3*s)
    U=np.zeros((h,w),bool); U[y0_:y1_+1,x0_:x1_+1]=True
    U&=~head
    # male pixels in U that are plain body/collar (no male head layers) are taken wholesale
    mh=(Hm[...,0]>6)
    take=U&~mh
    Rf[take]=Rm[take]; Tf[take]=Tm[take]; Kf[take]=Km[take]; Hf[take]=0
    clr=U&mh; Rf[clr]=0; Tf[clr]=0; Kf[clr]=0; Hf[clr]=0
    # nape gap: background/stray remnants between nape hair and collar -> continue nape hair, outline row against collar
    gl=0
    r0,r1=int(76*s)+dy,int(84*s)+dy
    ref=Hf[int(68*s)+dy:int(74*s)+dy,int(80*s):int(92*s),0]; ref=ref[ref>40]
    hv=int(np.median(ref)*0.8) if len(ref) else 70
    for yy in range(r0,min(r1+1,h)):
        kcols=np.where(Kf[yy,int(84*s):int(112*s),0]>20)[0]
        xr=int(84*s)+kcols.min()-1 if len(kcols) else int(96*s)
        for xx in range(int(79*s),xr+1):
            if cream(Rf[yy:yy+1,xx:xx+1])[0,0] or Kf[yy,xx,0]>20 or Hf[yy,xx,0]>40: continue
            below_cream=yy+1<h and cream(Rf[yy+1:yy+2,xx:xx+1])[0,0]
            if below_cream or (yy==r1):
                Rf[yy,xx]=(46,20,14,255); Hf[yy,xx,:3]=0
            else:
                top_=max(yy-1-int(2*s),0)
                src=Hf[max(r0-(yy-r0)-1-int(5*s),0),xx,0]
                v=int(np.clip((src if src>40 else hv/0.8)*0.8,40,200)) if (yy-r0)%2==0 else hv
                Hf[yy,xx,:3]=v; Rf[yy,xx]=(0,0,0,255)
            Kf[yy,xx,:3]=0; gl+=1
    # strand: taper the front sideburn below the ear-lobe row (skin fill)
    ys0=int(74*s)+dy; x0=int(95*s)+dx; x1=int(110*s)+dx
    st=0
    cref=Kf[max(ys0-3,0):ys0+4,min(x1,w-1):min(x1+int(8*s),w),0]; cref=cref[cref>20]
    vK=int(np.median(cref)) if len(cref) else 200
    for i,yy in enumerate(range(ys0,min(ys0+int(14*s),h))):
        xs=[xx for xx in range(max(x0,0),min(x1,w)) if Hf[yy,xx,0]>6 and Kf[yy,xx,0]<=20 and not cream(Rf[yy:yy+1,xx:xx+1])[0,0]]
        if not xs: continue
        k=int(np.ceil(0.75*i/ s*1.0)) if i<int(6*s) else 999
        lo,hi=min(xs)+k,max(xs)-k
        for xx in xs:
            if xx<lo or xx>hi or lo>hi:
                v=vK
                Hf[yy,xx,:3]=0; Kf[yy,xx,:3]=v; Rf[yy,xx]=(0,0,0,255); st+=1
    # dark rest remnants under the ear / on the cheek next to the cut strand -> plain skin
    bx=np.zeros((h,w),bool); bx[ys0:ys0+int(10*s)+1,x0:x1+int(4*s)]=True
    rem=bx&(Rf[...,3]>0)&(Rf[...,:3].max(2)<90)&(Hf[...,0]<=6)&(Kf[...,0]<=20)&~cream(Rf)&(rows<=int(82*s)+dy)
    for yy,xx in zip(*np.where(rem)):
        Kf[yy,xx,:3]=vK; Rf[yy,xx]=(0,0,0,255)
    st+=int(rem.sum())
    bk=(rows<=int(100*s))&(Rf[...,3]>0)&(Rf[...,:3].max(2)<12)&(Hf[...,0]<=6)&(Kf[...,0]<=20)&(Tf[...,0]<=6)&(Ef[...,0]<=10)
    Rf[bk,:3]=(46,20,14)
    return int(U.sum()),st+gl
def lower_head(Rf,Hf,Kf,Ef,Tf,n):
    h,w=Hf.shape[:2]; rows=np.arange(h)[:,None]
    kh=(Kf[...,0]>20)&(rows<=int(87*(w/192)))
    Hf[cream(Rf)&(rows>=int(76*(w/192)))&(Hf[...,0]<=40)]=0
    vis=kh|(Hf[...,0]>6)|(Ef[...,0]>10)
    near=cv2.dilate(vis.astype(np.uint8),np.ones((3,3),np.uint8))>0
    blue=Rf[...,2].astype(int)>Rf[...,0].astype(int)+20
    hp=(vis|(near&(Rf[...,3]>0)&~cream(Rf)&~blue))&(rows<=int(92*(w/192)))
    ys,xs=np.where(hp)
    mR=np.zeros_like(Rf); mH=np.zeros_like(Hf); mK=np.zeros_like(Kf); mE=np.zeros_like(Ef); mP=np.zeros((h,w),bool)
    ok=ys+n<h; ys2,xs2=ys[ok]+n,xs[ok]
    mR[ys2,xs2]=Rf[ys[ok],xs[ok]]; mH[ys2,xs2]=Hf[ys[ok],xs[ok]]; mK[ys2,xs2]=Kf[ys[ok],xs[ok]]; mE[ys2,xs2]=Ef[ys[ok],xs[ok]]; mP[ys2,xs2]=True
    Rf[hp]=0; Hf[hp]=0; Kf[hp]=0; Ef[hp]=0
    Rf[mP]=mR[mP]; Hf[mP]=mH[mP]; Kf[mP]=mK[mP]; Ef[mP]=mE[mP]
    return int(hp.sum())
def fix_back(Rf,Hf,Kf,Hm,s,dy):
    h,w=Hf.shape[:2]; rows=np.arange(h)[:,None]; cols=np.arange(w)[None,:]
    g=Hf[...,0].astype(np.float32)
    # 1) ear-top skin protruding up into the hair (the bright specks): remove, fill hair from neighbours
    n_sp=0
    for xs_,xe_ in ((int(60*s),int(96*s)),(int(96*s),int(132*s))):
        sub=(Kf[:,xs_:xe_,0]>20)&(rows>=int(50*s))&(rows<=int(90*s))
        def maxrun(r_):
            best=0;cur=0
            for v in sub[r_]:
                cur=cur+1 if v else 0; best=max(best,cur)
            return best
        mr=[maxrun(r_) for r_ in range(h)]
        need=int(6*s)
        top=next((r_ for r_ in range(int(50*s),int(90*s)) if mr[r_]>=need and mr[r_+1]>=need),None)
        if top is None: continue
        rm=np.zeros((h,w),bool); rm[int(50*s):top+1,xs_:xe_]=sub[int(50*s):top+1]
        # in the top row keep the largest run (the ear itself)
        runs=[];st_=None
        for xx in range(sub.shape[1]+1):
            v=sub[top,xx] if xx<sub.shape[1] else False
            if v and st_ is None: st_=xx
            if not v and st_ is not None: runs.append((xx-st_,st_,xx)); st_=None
        if runs:
            _,a_,b_=max(runs); rm[top,xs_+a_:xs_+b_]=False
        rm&=(Kf[...,0]>0)
        n_sp+=int(rm.sum())
        hv=np.where((g>80)&~rm,g,0).astype(np.float32); cn=((g>80)&~rm).astype(np.float32)
        num=cv2.boxFilter(hv,-1,(7,7),normalize=False); den=np.maximum(cv2.boxFilter(cn,-1,(7,7),normalize=False),1)
        v=(num/den).astype(np.uint8)
        Hf[rm,0]=v[rm]; Hf[rm,1]=v[rm]; Hf[rm,2]=v[rm]; Kf[rm,:3]=0
        g=Hf[...,0].astype(np.float32)
    # 2) flat lower hair block: add strand texture taken from the male back hair (same frame, high-pass)
    mask=g>6
    mu=cv2.boxFilter(g,-1,(7,7)); sd=np.sqrt(np.maximum(cv2.boxFilter(g*g,-1,(7,7))-mu*mu,0))
    roi=(rows>=int(50*s)+dy)&(rows<=int(80*s)+dy)&(cols>=int(66*s))&(cols<=int(126*s))
    flat=mask&(sd<4.5)&roi
    flat=cv2.morphologyEx(flat.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))>0
    gm=Hm[...,0].astype(np.float32); tex=gm-cv2.GaussianBlur(gm,(0,0),1.0*max(s,0.7))
    wgt=cv2.GaussianBlur(flat.astype(np.float32),(0,0),0.8)
    # hand-placed strand lines converging on the nape (dark line + 1px light edge), only inside the flat block
    dl=np.zeros((h,w),np.float32)
    strands=[[(79,63),(83,69),(89,75),(93,79)],[(86,62),(89,68),(93,74),(95,79)],[(96,63),(96,70),(96,79)],
             [(113,63),(109,69),(103,75),(99,79)],[(106,62),(103,68),(99,74),(97,79)]]
    for pts in strands:
        p=np.array([(int(round(x_*s)),int(round((y_)*s))+dy) for x_,y_ in pts],np.int32)
        d1=np.zeros((h,w),np.uint8); cv2.polylines(d1,[p.reshape(-1,1,2)],False,1,1)
        d2=np.zeros((h,w),np.uint8); cv2.polylines(d2,[(p+[1,0]).reshape(-1,1,2)],False,1,1)
        dl-=34*d1; dl+=14*(d2&(1-d1))
    Hn=np.clip(g+np.clip(tex,-60,60)*wgt*1.0+dl*(mask&(g>60)),0,255)
    Hf[...,0]=np.where(mask,Hn,g).astype(np.uint8); Hf[...,1]=Hf[...,0]; Hf[...,2]=Hf[...,0]
    # 3) outline where the hair block lies directly over the collar
    m3=(Hf[...,0]>6); below=np.zeros_like(m3); below[:-1]=~m3[1:]
    cr=cream(Rf)|((Rf[...,3]>0)&(Rf[...,:3].max(2)<90))
    belowc=np.zeros_like(m3); belowc[:-1]=cr[1:]
    edge=m3&(Hf[...,0]>60)&below&belowc&(rows>=int(60*s))&(cols>=int(76*s))&(cols<=int(116*s))
    Rf[edge,:3]=(46,20,14); Rf[edge,3]=255; Hf[edge,:3]=0
    return int(flat.sum()),int(edge.sum()),n_sp,0
def run(fdir,mdir,out,x2,fw,fh):
    s=1.0 if x2 else 0.5
    os.makedirs(out,exist_ok=True)
    for f in os.listdir(fdir):
        if f.startswith('female_'): shutil.copy(f'{fdir}/{f}',f'{out}/{f}')
    R=L(fdir,'female','rest',x2).copy(); H=L(fdir,'female','hair_ph_01',x2).copy(); K=L(fdir,'female','skin_ph_01',x2).copy(); E=L(fdir,'female','eyes_ph_01',x2).copy(); T=L(fdir,'female','top_ph_01',x2).copy()
    Rm=L(mdir,'male','rest',x2); Km=L(mdir,'male','skin_ph_01',x2); Tm=L(mdir,'male','top_ph_01',x2); Hm=L(mdir,'male','hair_ph_01',x2)
    sh=shifts(fdir,'female',x2,fw,fh)
    log={}
    for c in range(16):
        # right-facing row 3
        fs=(slice(3*fh,4*fh),slice(c*fw,(c+1)*fw)); dx,dy=sh[(3,c)][1],sh[(3,c)][2]
        lower_head(R[fs],H[fs],K[fs],E[fs],T[fs],int(2*s+0.5) if x2 else 1)
        a,b=fix_side(R[fs],H[fs],K[fs],E[fs],T[fs],Rm[fs],Km[fs],Tm[fs],Hm[fs],s,dx,dy+(2 if x2 else 1))
        # mirror to left row 2
        fl=(slice(2*fh,3*fh),slice(c*fw,(c+1)*fw))
        for A in (R,H,K,T,E): A[fl]=A[fs][:,::-1]
        fb=(slice(1*fh,2*fh),slice(c*fw,(c+1)*fw)); dyb=sh[(1,c)][2]
        r_=fix_back(R[fb],H[fb],K[fb],Hm[fb],s,dyb)
        log[c]=(a,b,r_)
    sfx='_x2' if x2 else ''
    for n,A in (('rest',R),('hair_ph_01',H),('skin_ph_01',K),('top_ph_01',T),('eyes_ph_01',E)): Image.fromarray(A).save(f'{out}/female_{n}{sfx}.png')
    return log
if __name__=='__main__':
    lg=run(SP+'fx2',SP+'live',SP+'lv/fem_x2',True,192,288)
    print(lg[0],lg[6],lg[9])
