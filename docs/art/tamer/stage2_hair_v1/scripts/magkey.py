import cv2, numpy as np
def magkey(im):
    b,g,r=[im[...,i].astype(int) for i in range(3)]
    mg=(r>110)&(b>90)&(g<r-35)&(g<b-20)
    n,lab,st,_=cv2.connectedComponentsWithStats(mg.astype(np.uint8)); bg=np.zeros(mg.shape,bool)
    for i in range(1,n):
        x,y,w,h,a=st[i]
        if a>20000 or (x==0 or y==0 or x+w==im.shape[1] or y+h==im.shape[0]): bg|=lab==i
    a=(~bg).astype(np.uint8); a=cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(a); k=np.zeros_like(a)
    for i in range(1,n):
        if st[i,4]>4000: k[lab==i]=1
    return k
if __name__=='__main__':
    for fn,nm in (('rout_A.png','A'),('out4.png','4')):
        im=cv2.imread(fn); k=magkey(im); np.save(f'mk_{nm}.npy',k); print(nm,[int(k[:,x:x+512].sum()) for x in (0,512,1024)])
        bgc=np.full(im.shape,(70,90,70),np.uint8); w=k[...,None].astype(np.float32); cv2.imwrite(f'mk_{nm}.png',(im*w+bgc*(1-w)).astype(np.uint8)[300:700])
