import sys; sys.path.insert(0,'.')
from tk3 import *
from optbody import lay
def compose_side_live():
    lv=live('side'); H,W=lv.shape[:2]; Y,X=np.mgrid[0:H,0:W]
    fr=ext_frame('side'); g,_,s=squash_bun(fr,YC['side']); g=recol_gen(g)
    hm=cv2.dilate((lay('m_iris','male','hair','side')>20).astype(np.uint8),np.ones((3,3),np.uint8))>0
    out=lv.copy()
    # protected = live ear / jaw / face / nape (opaque, not hair-layer) below the hair line
    prot=(lv[...,3]>0)&(~hm)&(Y>=58)&(X>=88)&((X<=112)|(Y>=64))
    # erase live hair above and in front of the ear only (nape behind/below stays live)
    R0,G0,B0=[lv[...,i].astype(int) for i in range(3)]; l0=(R0+G0+B0)/3
    skinlike=(R0-B0>45)&(l0>150)
    zone=(Y<64)|((X<100)&(Y<68))
    er=zone&(lv[...,3]>0)&(~skinlike)&(~prot)&~((X<=92)&(Y>=52))
    out[er,3]=0
    # painted hair mask
    lum=g[...,:3].astype(int).mean(2); R_,B_=g[...,0].astype(int),g[...,2].astype(int)
    dark=(g[...,3]>0)&(lum<135)&(R_-B_>10)
    m=dark&((Y<43)|((Y<52)&(X>72)&(X<94))|((X>=93)&(Y<64)))&(X>64)&(X<138)
    n,lab,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=8); m=lab==(1+np.argmax(st[1:,4]))
    # forehead skin from the painting where the live hair was erased
    lg=lum; skm=(g[...,3]>0)&(lg>150)&(R_-B_>40)&(X>=74)&(X<=106)&(Y>=36)&(Y<=64)
    skm=(cv2.dilate(skm.astype(np.uint8),np.ones((3,3),np.uint8))>0)&(g[...,3]>0)&(X>=74)&(X<=106)&(Y>=36)&(Y<=64)
    fill=(out[...,3]==0)&skm&(~prot); out[fill]=g[fill]
    # underlay + painted hair, never over protected live pixels
    mc=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((7,7),np.uint8))
    cn,_=cv2.findContours(mc,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); mm=np.zeros_like(mc); cv2.drawContours(mm,cn,-1,1,-1)
    under=(mm>0)&(~m)&(out[...,3]==0)&(~prot); out[under]=(*np.clip(DK*1.6+8,0,255).astype(np.uint8),255)
    put=m&(~prot); out[put]=g[put]
    gap=(out[...,3]==0)&(X>=94)&(X<=118)&(Y>=54)&(Y<=66)&(~prot)&(cv2.dilate((out[...,3]>0).astype(np.uint8),np.ones((5,5),np.uint8))>0)
    gap&=(Y<=64)
    out[gap]=(*np.clip(DK*1.6+8,0,255).astype(np.uint8),255)
    return Image.fromarray(out)
if __name__=='__main__':
    f=compose_side_live(); f.save('tk5_live_side.png')
    BG=(120,150,120,255)
    sh=Image.open('m_iris_sheet.png').convert('RGBA'); lvf=sh.crop((0,2*288,192,3*288))
    W=Image.new('RGBA',(2*640,768),BG)
    for i,im in enumerate((lvf,f)):
        t=Image.new('RGBA',im.size,BG); t.alpha_composite(im); W.alpha_composite(t.crop((58,0,138,96)).resize((640,768),Image.NEAREST),(i*640,0))
    W.save('tk5_cmp.png')
