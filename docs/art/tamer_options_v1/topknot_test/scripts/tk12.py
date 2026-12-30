import numpy as np, cv2
from PIL import Image
sh=np.array(Image.open('m_iris_sheet.png').convert('RGBA'))
ROW={'front':0,'side':2,'back':1}
def hairstats(a,y0,y1):
    s=a[y0:y1]; m=(s[...,3]>250)&(s[...,:3].astype(int).mean(2)<125)&(s[...,0].astype(int)-s[...,2].astype(int)>8)
    return s[m][:,:3].astype(float).mean(0)
def build(n,cx_t,K):
    lv=sh[ROW[n]*288:(ROW[n]+1)*288,:192].copy(); v8=np.array(Image.open(f'v8f/{n}.png').convert('RGBA'))
    kn=v8.copy(); kn[K:]=0
    # restrict to the knot component (largest in kn)
    n_,lab,st,_=cv2.connectedComponentsWithStats((kn[...,3]>0).astype(np.uint8),connectivity=8)
    kn[lab!=1+np.argmax(st[1:,4])]=0
    ys,xs=np.where(kn[...,3]>0); kx0,kx1,ky0,ky1=xs.min(),xs.max(),ys.min(),ys.max()
    # shade match to live hair
    lm=hairstats(lv,10,60); km=kn[...,:3][kn[...,3]>0].astype(float).mean(0); d=lm-km
    kn[...,:3]=np.where(kn[...,3:4]>0,np.clip(kn[...,:3].astype(float)+d,0,255),0).astype(np.uint8)
    # live hair top at target x
    cx_k=(kx0+kx1)//2; dx=cx_t-cx_k
    col=lv[:,cx_t,3]>0; top=np.argmax(col)
    ky_bot=ky1; dy=(top+2)-ky_bot      # bottom of knot 2 rows inside live hair
    out=lv.copy(); H,W=out.shape[:2]
    ch=[]
    for y,x in zip(*np.where(kn[...,3]>0)):
        yy,xx=y+dy,x+dx
        if 0<=yy<H and 0<=xx<W: out[yy,xx]=kn[y,x]; ch.append((yy,xx))
    # visible dark tie band at the knot base, seated on the live crown
    ty=ky_bot+dy; kw=np.where(kn[ky1,:,3]>0)[0]
    lo=int(np.percentile(np.where(kn[ky1-1:ky1+1,:,3].any(0))[0],10))+dx; hi=int(np.percentile(np.where(kn[ky1-1:ky1+1,:,3].any(0))[0],90))+dx
    for yy,col in ((ty-1,(58,34,26)),(ty,(44,26,20))):
        for xx in range(lo,hi+1):
            if out[yy,xx,3]>0: out[yy,xx,:3]=col; ch.append((yy,xx))
    for xx in range(lo+1,hi):
        if out[ty-2,xx,3]>0: out[ty-2,xx,:3]=(128,84,60); ch.append((ty-2,xx))   # tie highlight above the band
    return lv,out,ch,(top,dx,dy,kx0,kx1,ky0,ky1)
if __name__=='__main__':
    BG=(120,150,120,255); W=Image.new('RGBA',(3*480,2*576),BG)
    cfg={'front':(97,14),'side':(98,13),'back':(97,14)}
    for i,n in enumerate(('front','side','back')):
        cx,K=cfg[n]; lv,out,ch,info=build(n,cx,K); print(n,info,'changed px',len(ch))
        diff=(np.abs(lv.astype(int)-out.astype(int)).sum(2)>0); ys,xs=np.where(diff); print(' diff bbox',xs.min(),xs.max(),ys.min(),ys.max(),diff.sum())
        Image.fromarray(out).save(f'tk12_{n}.png')
        for j,im in enumerate((lv,out)):
            t=Image.new('RGBA',(192,288),BG); t.alpha_composite(Image.fromarray(im)); W.alpha_composite(t.crop((40,0,152,134)).resize((480,576),Image.NEAREST),(i*480,j*576))
    W.save('tk12_cmp.png')
