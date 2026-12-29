import cv2, numpy as np
def whole_alpha(img,vt=0.40,dk=3,vmin=0.0):
    """alpha of everything enclosed by the painted dark outline (head + hair together), per image."""
    hs=cv2.cvtColor(img,cv2.COLOR_BGR2HSV).astype(np.float32); H=hs[...,0]*2; S=hs[...,1]/255; V=hs[...,2]/255
    dark=((V<vt)&(V>=vmin)&(S>0.25)&(H>0)&(H<40)).astype(np.uint8)       # dark brown outline
    dark=cv2.dilate(dark,np.ones((dk,dk),np.uint8))
    free=(dark==0).astype(np.uint8)
    h,w=free.shape; fl=free.copy(); mask=np.zeros((h+2,w+2),np.uint8)
    for (x,y) in ((0,0),(w-1,0),(0,h-1),(w-1,h-1),(w//2,0),(w//2,h-1)):
        if fl[y,x]==1: cv2.floodFill(fl,mask,(x,y),2)
    outside=(fl==2)
    a=(~outside).astype(np.uint8)
    a=cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(a); k=np.zeros_like(a)
    for i in range(1,n):
        if st[i,4]>4000: k[lab==i]=1
    return k
def masks(img,alpha):
    hs=cv2.cvtColor(img,cv2.COLOR_BGR2HSV).astype(np.float32); H=hs[...,0]*2; S=hs[...,1]/255; V=hs[...,2]/255
    skin=((H>8)&(H<36)&(S>0.22)&(S<0.85)&(V>0.66))&(alpha>0)
    return skin
if __name__=='__main__':
    import sys
    for n,fn in ((1,'out1.png'),(2,'out2.png'),(3,'out3.png'),(4,'out4.png'),(5,'out5.png'),('B','rout_B.png'),('A','rout_A.png')):
        im=cv2.imread(fn); a=whole_alpha(im); sk=masks(im,a)
        bg=np.full(im.shape,(70,90,70),np.uint8); w=a[...,None].astype(np.float32); out=(im*w+bg*(1-w)).astype(np.uint8)
        vis=out.copy(); vis[sk]=(vis[sk]*0.5+np.array([255,255,0])*0.5).astype(np.uint8)
        cv2.imwrite(f'op_{n}.png',np.vstack([out[300:700],vis[300:700]])[::2,::2]); np.save(f'op_{n}_alpha.npy',a)

def whole_alpha_auto(img,vmin=0.0):
    best=None
    for vt in (0.40,0.48,0.56,0.64):
        for dk in (3,5,7):
            a=whole_alpha(img,vt,dk,vmin)
            areas=[int(a[:,x0:x0+512].sum()) for x0 in (0,512,1024)]
            ok=all(25000<ar<130000 for ar in areas)
            if ok: return a,(vt,dk,areas)
            if best is None or abs(sum(areas)-150000)<abs(sum(best[2])-150000): best=(a,(vt,dk),areas)
    return best[0],(best[1],best[2])
