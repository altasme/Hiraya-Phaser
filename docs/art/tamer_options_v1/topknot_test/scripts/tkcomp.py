import sys; sys.path.insert(0,'.')
from hairtx import *
import hairtx
def gen_mask(a,v):
    h,w=a.shape[:2]; Y,X=np.mgrid[0:h,0:w]; lum=a[...,:3].astype(int).mean(2); R,G,B=[a[...,i].astype(int) for i in range(3)]
    dark=(a[...,3]>0)&(lum<135)&(R-B>10)
    if v=='front': m=dark&((Y<44)|((Y<57)&((X<77)|(X>116))))&(X>60)&(X<134)
    elif v=='side': m=dark&((Y<43)|((Y<52)&(X>72)&(X<94))|((X>=93)&(Y<64)))&(X>64)&(X<138)
    else: m=dark&(Y<68)&(X>60)&(X<134)&(np.abs(X-96)<=31-np.maximum(0,Y-44)*0.5)
    n,lab,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=8)
    k=1+np.argmax(st[1:,4]); return lab==k
def swap_gen(fr,view,a,sk,dk=np.array((48,28,22),float),lt=np.array((150,100,72),float),lo=30,hi=140,dy=0,dx=0):
    f=bald(fr,'male',view,'m_iris')
    if view=='back':
        hm=cv2.dilate((lay('m_iris','male','hair','back')>10).astype(np.uint8),np.ones((5,5),np.uint8))>0; hm[76:]=False
        ar=np.array(f); ar[hm]=0; f=Image.fromarray(ar)
    c=C(f)
    SK={'front':[(72,50),(74,38),(96,34),(118,38),(122,50),(96,47)],'side':[(74,52),(76,40),(90,38),(102,44),(106,60),(102,74),(94,74),(90,62),(80,50)],'back':None}[view]
    f=c.done().convert('RGBA')
    if view in('back','side'):
        o=np.array(fr.convert('RGBA')).astype(int); ar=np.array(f)
        R,G,B=o[...,0],o[...,1],o[...,2]; Y=np.mgrid[0:o.shape[0],0:o.shape[1]][0]
        sm=(o[...,3]>0)&(R>150)&(G>85)&(R-B>45)&(Y>=50)&(Y<82)
        if view=='side': sm&=(np.mgrid[0:o.shape[0],0:o.shape[1]][1]>=84)
        ar[sm]=o[sm].astype(np.uint8); f=Image.fromarray(ar)
        if view=='back': c2=C(f); c2.poly([(85,60),(107,60),(105,77),(87,77)],tuple(int(v*0.88) for v in sk),ow=1.0,out=(44,24,20),hi=1.0,lo=0.92); f=c2.done().convert('RGBA')
    if view!='back':
        Yg,Xg=np.mgrid[0:a.shape[0],0:a.shape[1]]; lg=a[...,:3].astype(int).mean(2)
        bx=(Xg>=74)&(Xg<=118)&(Yg>=34)&(Yg<=52) if view=='front' else (Xg>=74)&(Xg<=106)&(Yg>=36)&(Yg<=64)
        skm=bx&(a[...,3]>0)&(lg>150)&(a[...,0].astype(int)-a[...,2]>40)
        skm=cv2.dilate(skm.astype(np.uint8),np.ones((3,3),np.uint8))>0
        skm&=bx&(a[...,3]>0)
        ar=np.array(f); ar[skm]=a[skm]; f=Image.fromarray(ar)
    m=gen_mask(a,view); p=recol(a,m,lo=lo,hi=hi,dk=dk,lt=lt)
    mc=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((7,7),np.uint8))
    cnts,_=cv2.findContours(mc,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); mm=np.zeros_like(mc); cv2.drawContours(mm,cnts,-1,1,-1)
    under=np.zeros(a.shape,np.uint8); under[...,:3]=np.clip(np.array(dk)*1.6+8,0,255).astype(np.uint8); under[...,3]=np.where((mm>0)&(~m),255,0)
    ys,xs=np.where(m|(mm>0)); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    f.alpha_composite(Image.fromarray(under[y0:y1,x0:x1]),(x0+dx,y0+dy)); f.alpha_composite(Image.fromarray(p[y0:y1,x0:x1]),(x0+dx,y0+dy)); return f
if __name__=='__main__':
    sh=Image.open('m_iris_sheet.png'); sk=skinc(frame(sh,'front'),'front')
    BG=Image.new('RGBA',(192,288),(120,150,120,255)); W=Image.new('RGBA',(3*360,360),(120,150,120,255))
    for i,v in enumerate(('front','side','back')):
        a=np.array(Image.open(f'tk_frame_{v}.png').convert('RGBA')); o=frame(sh,v)
        f=brows(swap_gen(o,v,a,sk),o,v); f.save(f'tk_live_{v}.png'); t=BG.copy(); t.alpha_composite(f); W.alpha_composite(t.crop((50,0,140,90)).resize((360,360),Image.NEAREST),(i*360,0))
    W.save('tk_try.png')
