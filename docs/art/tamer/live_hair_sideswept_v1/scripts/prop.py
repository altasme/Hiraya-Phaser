import sys; sys.path.insert(0,'.'); sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/tv6/tools/art')
import numpy as np, cv2, os, shutil, json
from PIL import Image
from shifts import shifts
from tamer_layers_compose import compose_eng
SP='/tmp/claude-0/s/831887272466/scratchpad/'
def L(d,n,x2): return np.array(Image.open(f"{d}/male_{n}{'_x2' if x2 else ''}.png"))
def shift(a,dx,dy):
    o=np.zeros_like(a)
    h,w=a.shape[:2]; ys=slice(max(dy,0),h+min(dy,0)); yd=slice(max(-dy,0),h+min(-dy,0)); xs=slice(max(dx,0),w+min(dx,0)); xd=slice(max(-dx,0),w+min(-dx,0))
    o[ys,xs]=a[yd,xd]; return o
def run(live,new0,out,x2,fw,fh,chin,win):
    """live: dir of live layers; new0: dict of new col-0-style patches per row: rest,hair,skin arrays at frame size (rows..) ; out dir"""
    os.makedirs(out,exist_ok=True)
    for f in os.listdir(live): 
        if f.startswith('male_'): shutil.copy(f'{live}/{f}',f'{out}/{f}')
    R=L(live,'rest',x2).copy(); H=L(live,'hair_ph_01',x2).copy(); K=L(live,'skin_ph_01',x2).copy(); E=L(live,'eyes_ph_01',x2)
    R0,H0,K0=R.copy(),H.copy(),K.copy()
    T0=L(live,'top_ph_01',x2)[...,0]; P0s=L(live,'pants_ph_01',x2)[...,0]; S0s=L(live,'shoes_ph_01',x2)[...,0]
    sh=shifts(live,'male',x2,fw,fh)
    x0,x1=win; stats={}
    for r in range(4):
        P0,S0,pR,pH,pK=new0[r]       # frame-size arrays; P0,S0 bool; layers uint8 (R rgba, H,K grey)
        ch=chin[r]
        rows=np.arange(fh)[:,None]
        for c in range(16):
            _,dx,dy=sh[(r,c)]
            fs=(slice(r*fh,(r+1)*fh),slice(c*fw,(c+1)*fw))
            Rf,Hf,Kf,Ef=R0[fs],H0[fs][...,0],K0[fs][...,0],E[fs][...,0]
            live_hair=Hf>6
            ring=(cv2.dilate(live_hair.astype(np.uint8),np.ones((5,5),np.uint8))>0)&(Kf<=20)&(Ef<=10)&(Rf[...,3]>0)&(~live_hair)
            Z=live_hair|ring
            er=np.where((Ef>10).any(1))[0]
            FACE=(Kf>20)&(rows>=(int(er.max())+1 if len(er) else 999))
            prot=(cv2.dilate((Ef>10).astype(np.uint8),np.ones((5,5),np.uint8))>0)|FACE
            # brow-line protection for non-hair pixels
            if len(er): prot|=((~live_hair)&(Rf[...,3]>0)&(rows>=int(er.min())-4))
            inS=shift(S0,dx,dy)
            lowa=((Rf[...,3]>0)&(Rf[...,3]<60)&(Ef<=10)&(np.arange(fw)[None,:]>=x0)&(np.arange(fw)[None,:]<x1))|((Rf[...,3]>0)&(Rf[...,3]<200)&~inS&(Ef<=10))
            zone=((Z|shift(P0,dx,dy))&~prot)|(lowa&~FACE)
            zone[ch+1:]=False
            ext=np.zeros_like(zone)
            if dy>0:   # per-frame chin row (chin+dy): old dark hair/outline-ring pixels over non-skin, non-clothes only, cleared (never painted)
                oldh=live_hair|(ring&(Rf[...,:3].max(2)<90))
                ext[ch+1:ch+1+dy+1]=(oldh&~prot&(Kf<=20)&(T0[fs]==0)&(P0s[fs]==0)&(S0s[fs]==0))[ch+1:ch+1+dy+1]
            inS=shift(S0,dx,dy)
            take=zone&inS; clear=zone&~inS
            hair_only=ext&(Rf[...,:3].max(2)>=90)   # collar/skin-coloured rest under old hair: keep the rest pixel, drop only the hair tint
            take|=ext&~hair_only&inS; clear|=ext&~hair_only&~inS   # where the shifted new head covers old nape hair: new hair; elsewhere: clear
            # small dark stray bits outside the new head silhouette (old outline dots) near the nape
            cand=(Rf[...,3]>0)&(Rf[...,:3].max(2)<90)&~(cv2.dilate(inS.astype(np.uint8),np.ones((3,3),np.uint8))>0)&(Kf<=20)&(T0[fs]==0)&(P0s[fs]==0)&(S0s[fs]==0)&~prot
            cand[ch+1+max(dy,0)+1:]=False; cand[:max(ch-12,0)]=False
            nC,lC,stC,_=cv2.connectedComponentsWithStats(cand.astype(np.uint8),connectivity=8)
            body=((Rf[...,3]>0)&~cand)
            for i in range(1,nC):
                if stC[i,4]<=4:
                    m=lC==i; ring8=cv2.dilate(m.astype(np.uint8),np.ones((3,3),np.uint8))>0
                    nbh=ring8&~m&body
                    if nbh.sum()<=3 and not (nbh&(Rf[...,:3].max(2)>=90)).any(): clear|=m
            sR,sH,sK=shift(pR,dx,dy),shift(pH,dx,dy),shift(pK,dx,dy)
            Rn,Hn,Kn=R[fs],H[fs],K[fs]
            Rn[take]=sR[take]; Hn[take,0]=sH[take]; Hn[take,1]=sH[take]; Hn[take,2]=sH[take]; Hn[take,3]=255
            Kn[take,0]=sK[take]; Kn[take,1]=sK[take]; Kn[take,2]=sK[take]
            Rn[clear]=0; Hn[clear,:3]=0; Kn[clear,:3]=0
            Hn[hair_only,:3]=0
            R[fs]=Rn; H[fs]=Hn; K[fs]=Kn
    sfx='_x2' if x2 else ''
    Image.fromarray(R).save(f'{out}/male_rest{sfx}.png'); Image.fromarray(H).save(f'{out}/male_hair_ph_01{sfx}.png'); Image.fromarray(K).save(f'{out}/male_skin_ph_01{sfx}.png')
    return sh
def patches_x2():
    NEW=SP+'lv/newlayers'; LIVE=SP+'live'
    nR,nH,nK=L(NEW,'rest',1),L(NEW,'hair_ph_01',1),L(NEW,'skin_ph_01',1)
    lR,lH,lK=L(LIVE,'rest',1),L(LIVE,'hair_ph_01',1),L(LIVE,'skin_ph_01',1)
    out=[]
    for r in range(4):
        fs=(slice(r*288,(r+1)*288),slice(0,192))
        P=(nR[fs]!=lR[fs]).any(2)|(nH[fs][...,0]!=lH[fs][...,0])|(nK[fs][...,0]!=lK[fs][...,0])
        S=nR[fs][...,3]>=60
        pr=nR[fs].copy(); pr[~S]=0
        out.append((P,S,pr,nH[fs][...,0].copy(),nK[fs][...,0].copy()))
    return out
def patches_x1():
    x2=patches_x2(); out=[]
    for P,S,R,Hh,K in x2:
        a=R[...,3:4].astype(np.float32)/255; pre=np.dstack([R[...,:3]*a,R[...,3:4]]).astype(np.float32)
        d=cv2.resize(pre,(96,144),interpolation=cv2.INTER_AREA); al=d[...,3:4]
        Rd=np.dstack([np.clip(d[...,:3]/np.maximum(al/255,1e-3),0,255),al]).astype(np.uint8)
        Hd=cv2.resize(Hh,(96,144),interpolation=cv2.INTER_AREA); Kd=cv2.resize(K,(96,144),interpolation=cv2.INTER_AREA)
        Pd=cv2.dilate(cv2.resize(P.astype(np.uint8),(96,144),interpolation=cv2.INTER_AREA)>0, np.ones((3,3),np.uint8))>0
        Sd=cv2.resize(S.astype(np.uint8)*255,(96,144),interpolation=cv2.INTER_AREA)>=128
        Rd[~Sd]=0
        out.append((Pd,Sd,Rd,Hd,Kd))
    return out
if __name__=='__main__':
    sh=run(SP+'live',patches_x2(),SP+'lv/walk_x2',True,192,288,(72,72,81,81),(48,144))
    sh1=run(SP+'run',patches_x1(),SP+'lv/run_x1',False,96,144,(36,36,40,40),(24,72))
    print('done')
