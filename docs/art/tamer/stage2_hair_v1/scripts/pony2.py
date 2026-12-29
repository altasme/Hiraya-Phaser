import cv2, numpy as np, json
T='/tmp/claude-0/s/831887272466/scratchpad/tv6/docs/art/tamer/stage2_hair_v1/layers/'
L=lambda f: cv2.imread(f,cv2.IMREAD_UNCHANGED)
v=L(T+'head_female_v6.png'); ha=v[...,3]>0; fit=json.load(open('pony_fit.json'))
def warp(h,s,dx,dy,cx,cy):
    M=np.float32([[s,0,cx-s*cx+dx],[0,s,cy-s*cy+dy]]); return cv2.warpAffine(h,M,(1536,1024),flags=cv2.INTER_CUBIC,borderValue=(0,0,0,0))
def over(top,bot):
    a=top[...,3:4]/255.0; b=bot[...,3:4]/255.0; oa=a+b*(1-a)
    rgb=(top[...,:3]*a+bot[...,:3]*b*(1-a))/np.maximum(oa,1e-6); return np.dstack([rgb,oa*255]).astype(np.uint8)
def comp(h):
    bg=np.full(v.shape[:2]+(3,),(70,90,70),np.uint8); a=v[...,3:4]/255.0; b=v[...,:3]*a+bg*(1-a); w=h[...,3:4]/255.0; return (h[...,:3]*w+b*(1-w)).astype(np.uint8)
yy,xx=np.mgrid[0:1024,0:1536]
outs=[]
for k in ('colour_ref','grey'):
    h=L(f'hair_approved_ponytail_{ "colour" if k=="colour_ref" else "grey"}_rgba.png'); new=np.zeros_like(h)
    # remove ear/skin pixels that were swept into the hair mask (side view ear)
    hh=cv2.cvtColor(h[...,:3],cv2.COLOR_BGR2HSV).astype(np.float32); Hh=hh[...,0]*2; Ss=hh[...,1]/255; Vv=hh[...,2]/255
    ear=(h[...,3]>0)&(Hh>8)&(Hh<32)&(Ss>0.12)&(Ss<0.8)&(Vv>0.62)&(xx>=700)&(xx<765)&(yy>535)&(yy<600) if k=='colour_ref' else None
    if k!='colour_ref':
        ref=L(f'hair_approved_ponytail_colour_rgba.png'); hr=cv2.cvtColor(ref[...,:3],cv2.COLOR_BGR2HSV).astype(np.float32); Hh=hr[...,0]*2; Ss=hr[...,1]/255; Vv=hr[...,2]/255
        ear=(h[...,3]>0)&(Hh>8)&(Hh<32)&(Ss>0.12)&(Ss<0.8)&(Vv>0.62)&(xx>=700)&(xx<765)&(yy>535)&(yy<600)
    ear=cv2.dilate(ear.astype(np.uint8),np.ones((5,5),np.uint8))>0
    h[ear,3]=0
    # front unchanged
    new[:,:512]=h[:,:512]
    for vn,(x0,x1) in (('side',(512,1024)),('back',(1024,1536))):
        (cov,s,dx,dy),cx,top=fit[vn]
        up=warp(h,s,dx,dy,cx,top+100)
        mid=warp(h,1.0,0,-10 if vn=='side' else -4,cx,top+100)
        w=up
        w[:,:x0]=0; w[:,x1:]=0
        if vn=='side':
            # fill remaining skull behind the ear with hair mid-tone + soft streak texture from the hair itself
            hm=w[...,3]>0; skull=ha&~hm&(xx>=x0)&(xx<745)&(yy<612)&(yy>400)&~((xx>=690)&(yy>500))
            skull=cv2.dilate(skull.astype(np.uint8),np.ones((3,3),np.uint8))>0
            tex=cv2.GaussianBlur(cv2.warpAffine(w,np.float32([[1,0,30],[0,1,10]]),(1536,1024)),(0,0),3)
            fill=np.zeros_like(w); fill[skull,:3]=tex[skull,:3]; fill[skull,3]=255
            bad=skull&(tex[...,3]<200); fill[bad,:3]=np.median(w[hm][:,:3],axis=0).astype(np.uint8)
            # soft dark outline along the lower/back edge of the fill
            e=skull&(cv2.erode(skull.astype(np.uint8),np.ones((5,5),np.uint8))==0)&(xx<735)&(yy<600); fill[e,:3]=(fill[e,:3]*0.6).astype(np.uint8)
            w=over(w,fill)
        else:
            # remove the frayed bit below the right ear
            pass
        new=np.where(w[...,3:4]>0,w,new)
    # magenta fringe
    b,g,r=[new[...,i].astype(int) for i in range(3)]
    hs=cv2.cvtColor(new[...,:3],cv2.COLOR_BGR2HSV).astype(np.float32); Hm=hs[...,0]*2; Sm=hs[...,1]/255
    mg=((Hm>270)&(Hm<350)&(Sm>0.25)); mg=cv2.dilate(mg.astype(np.uint8),np.ones((3,3),np.uint8))>0; new[mg,3]=0
    cv2.imwrite(T+f'hair_03b_female_ponytail_APPROVED_{k}.png',new); outs.append(comp(new)[300:700])
cv2.imwrite('pony_fit_check2.png',np.vstack(outs))
