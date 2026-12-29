import cv2, numpy as np
T='/tmp/claude-0/s/831887272466/scratchpad/tv6/docs/art/tamer/stage2_hair_v1/layers/'
L=lambda f: cv2.imread(f,cv2.IMREAD_UNCHANGED)
def key(out,ref,x0,x1,thr=38):
    o=out.astype(int); r=ref.astype(int)
    mag_o=(np.abs(o-np.array([255,0,255])).max(2)<70); mag_r=(np.abs(r-np.array([255,0,255])).max(2)<40)
    m=(~mag_o)&(mag_r|(np.abs(o-r).max(2)>thr))
    m[:,:x0]=0; m[:,x1:]=0
    m=m.astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(m); k=np.zeros_like(m)
    for i in range(1,n):
        if st[i,4]>800: k[lab==i]=1
    inv=k.copy(); cv2.floodFill(inv,np.zeros((1026,1538),np.uint8),(0,0),2); fl=(k|(inv==0)).astype(np.uint8)
    hole=((fl>0)&(k==0)).astype(np.uint8); n2,l2,s2,_=cv2.connectedComponentsWithStats(hole)
    for i in range(1,n2):
        if s2[i,4]<1500: k[l2==i]=1
    # despill magenta
    hs=cv2.cvtColor(out,cv2.COLOR_BGR2HSV).astype(np.float32); H=hs[...,0]*2; S=hs[...,1]/255
    k[(H>270)&(H<350)&(S>0.3)]=0
    return k
A=cv2.imread('rout_A.png'); B=cv2.imread('rout_B.png')
refF=cv2.imread('ref_female.png'); refM=cv2.imread('ref_male.png')
kA=key(A,refF,1024,1536); kB=key(B,refM,0,1536)
cv2.imwrite('repaintA_mask.png',kA*255); cv2.imwrite('repaintB_mask.png',kB*255)
def show(out,k,fn,bgc=(70,90,70)):
    bg=np.full(out.shape,bgc,np.uint8); w=k[...,None].astype(np.float32); cv2.imwrite(fn,(out*w+bg*(1-w)).astype(np.uint8)[300:700])
show(A,kA,'repA_keyed.png'); show(B,kB,'repB_keyed.png')
rgbaA=np.dstack([A,kA*255]); rgbaB=np.dstack([B,kB*255]); cv2.imwrite('repA_rgba.png',rgbaA); cv2.imwrite('repB_rgba.png',rgbaB)
cv2.imwrite('repAB_check.png',np.vstack([cv2.imread('repA_keyed.png')[:, 1024:],cv2.imread('repB_keyed.png')[:, :]][0:1]) if False else cv2.imread('repB_keyed.png'))
