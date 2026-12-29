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
    U=(cv2.dilate((Cf|Cm).astype(np.uint8),np.ones((3,3),np.uint8))>0)&~head
    U&=(rows<=int(110*s))&(rows>=rmin-1)
    Mc=cream(Rm)|((Rm[...,3]>0)&(Rm[...,:3].max(2)<90)&(Km[...,0]==0)&(Hm[...,0]<=6))
    take=U&Mc; clr=U&~Mc
    Rf[take]=Rm[take]; Tf[take]=Tm[take]; Kf[take]=0; Hf[take]=0
    Rf[clr]=0; Tf[clr]=0; Kf[clr]=0; Hf[clr]=0
    # pixels freed from the old tall collar that sit directly under the head: continue the head (skin/hair), not background
    hd=(Kf[...,0]>20)|(Hf[...,0]>6)
    for xx in range(w):
        last=None; dist=99
        for yy in range(h):
            if hd[yy,xx] and not clr[yy,xx]:
                last=(yy,xx); dist=0
            elif clr[yy,xx] and last is not None and dist<8 and not take[yy,xx]:
                dist+=1; ly,lx=last
                if Kf[ly,lx,0]>20:
                    Kf[yy,xx,:3]=Kf[ly,lx,0]; Rf[yy,xx]=(0,0,0,255)
                elif Hf[ly,lx,0]>80:
                    Hf[yy,xx,:3]=Hf[ly,lx,0]; Rf[yy,xx]=(0,0,0,255)
            elif not clr[yy,xx]: dist=99
    # strand: hair in front of the ear below the ear-lobe row -> skin
    y0,y1=int(75*s)+dy,int(82*s)+1+dy; x0,x1=int(96*s)+dx,int(108*s)+1+dx
    box=np.zeros((h,w),bool); box[max(y0,0):y1,max(x0,0):x1]=True
    st=box&(Hf[...,0]>6)
    if st.any():
        for yy in range(max(y0,0),min(y1,h)):
            xs=np.where(st[yy])[0]
            if len(xs)==0: continue
            right=[xx for xx in range(xs.max()+1,min(xs.max()+8,w)) if Kf[yy,xx,0]>20]
            v=int(Kf[yy,right[0],0]) if right else 200
            for xx in xs: Hf[yy,xx,:3]=0; Kf[yy,xx,:3]=v
    return int(U.sum()),int(st.sum())
def fix_back(Rf,Hf,Kf,s,dy):
    h,w=Hf.shape[:2]; g=Hf[...,0].astype(np.float32); mask=g>6
    mu=cv2.boxFilter(g,-1,(7,7)); sd=np.sqrt(np.maximum(cv2.boxFilter(g*g,-1,(7,7))-mu*mu,0))
    rows=np.arange(h)[:,None]; cols=np.arange(w)[None,:]
    roi=(rows>=int(46*s)+dy)&(rows<=int(80*s)+dy)&(cols>=int(60*s))&(cols<=int(132*s))
    flat=mask&(sd<4.5)&roi
    flat=cv2.morphologyEx(flat.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))>0
    sh=int(28*s)
    hp=g-cv2.GaussianBlur(g,(0,0),1.2*max(s,0.7))
    tex=np.zeros_like(g); tex[sh:]=hp[:h-sh]
    wgt=cv2.GaussianBlur(flat.astype(np.float32),(0,0),1.0)
    Hn=np.clip(g+np.clip(tex,-40,40)*wgt*1.2,0,255)
    Hf[...,0]=np.where(mask,Hn,g).astype(np.uint8); Hf[...,1]=Hf[...,0]; Hf[...,2]=Hf[...,0]
    # specks: very bright isolated hair px, tiny skin components near the ears
    g2=Hf[...,0].astype(np.float32); m2=(g2>6).astype(np.float32); nb=cv2.boxFilter(m2,-1,(3,3),normalize=False)-m2
    sp=(g2>225)&(nb<=2)&roi
    kk=(Kf[...,0]>20).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(kk,connectivity=8)
    ks=np.zeros((h,w),bool)
    for i in range(1,n):
        if st[i,4]<=4 and int(46*s)<=st[i,1]<=int(80*s): ks|=(l==i)
    fillmask=(sp|ks)
    if fillmask.any():
        Hm=np.where(Hf[...,0]>6,Hf[...,0],0).astype(np.float32); cnt=(Hf[...,0]>6).astype(np.float32)
        num=cv2.boxFilter(Hm,-1,(9,9),normalize=False); den=np.maximum(cv2.boxFilter(cnt,-1,(9,9),normalize=False),1)
        val=(num/den).astype(np.uint8)
        # pixels that are hair-covered get hair grey; pure skin specks outside hair get neighbour skin
        Hf[fillmask,0]=val[fillmask]; Hf[fillmask,1]=val[fillmask]; Hf[fillmask,2]=val[fillmask]; Kf[fillmask,:3]=0
    # outline along the lower hair edge
    m3=(Hf[...,0]>6)
    below=np.zeros_like(m3); below[:-1]=~m3[1:]&(Rf[1:,:,3]>0)
    edge=m3&(Hf[...,0]>80)&below&(Rf[...,3]>0)&(rows>=int(60*s))&(cols>=int(62*s))&(cols<=int(130*s))
    # outline colour = median of dark rest px touching the hair above
    ring=(Rf[...,3]>0)&(Rf[...,:3].max(2)<90)&(cv2.dilate(m3.astype(np.uint8),np.ones((3,3),np.uint8))>0)&~m3&(rows<int(60*s))
    col=np.median(Rf[ring][:,:3],axis=0).astype(np.uint8) if ring.any() else np.array([58,26,16],np.uint8)
    Rf[edge,:3]=col; Rf[edge,3]=255; Hf[edge,:3]=0
    return int(flat.sum()),int(edge.sum()),int(sp.sum()),int(ks.sum())
def run(fdir,mdir,out,x2,fw,fh):
    s=1.0 if x2 else 0.5
    os.makedirs(out,exist_ok=True)
    for f in os.listdir(fdir):
        if f.startswith('female_'): shutil.copy(f'{fdir}/{f}',f'{out}/{f}')
    R=L(fdir,'female','rest',x2).copy(); H=L(fdir,'female','hair_ph_01',x2).copy(); K=L(fdir,'female','skin_ph_01',x2).copy(); E=L(fdir,'female','eyes_ph_01',x2); T=L(fdir,'female','top_ph_01',x2).copy()
    Rm=L(mdir,'male','rest',x2); Km=L(mdir,'male','skin_ph_01',x2); Tm=L(mdir,'male','top_ph_01',x2); Hm=L(mdir,'male','hair_ph_01',x2)
    sh=shifts(fdir,'female',x2,fw,fh)
    log={}
    for c in range(16):
        # right-facing row 3
        fs=(slice(3*fh,4*fh),slice(c*fw,(c+1)*fw)); dx,dy=sh[(3,c)][1],sh[(3,c)][2]
        a,b=fix_side(R[fs],H[fs],K[fs],E[fs],T[fs],Rm[fs],Km[fs],Tm[fs],Hm[fs],s,dx,dy)
        # mirror to left row 2
        fl=(slice(2*fh,3*fh),slice(c*fw,(c+1)*fw))
        for A in (R,H,K,T): A[fl]=A[fs][:,::-1]
        fb=(slice(1*fh,2*fh),slice(c*fw,(c+1)*fw)); dyb=sh[(1,c)][2]
        r_=fix_back(R[fb],H[fb],K[fb],s,dyb)
        log[c]=(a,b,r_)
    sfx='_x2' if x2 else ''
    for n,A in (('rest',R),('hair_ph_01',H),('skin_ph_01',K),('top_ph_01',T)): Image.fromarray(A).save(f'{out}/female_{n}{sfx}.png')
    return log
if __name__=='__main__':
    lg=run(SP+'fx2',SP+'live',SP+'lv/fem_x2',True,192,288)
    print(lg[0],lg[6],lg[9])
