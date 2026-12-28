import numpy as np, cv2
RAW='../raw_female.png'; REF='../ref_female_head.png'
def modecol(im,box):
    x0,y0,x1,y1=box; reg=im[y0:y1,x0:x1].reshape(-1,3); v,c=np.unique(reg//4,axis=0,return_counts=True); return v[c.argmax()]*4+2
def comps(mask,minarea=40):
    n,lab,st,cen=cv2.connectedComponentsWithStats(mask.astype(np.uint8)); out=[]
    for i in range(1,n):
        if st[i,4]>=minarea: out.append((i,st[i],cen[i]))
    return n,lab,out
def head_alpha(im,skin,xr,tol=14):
    """skin mask inside third xr -> head components (largest + side comps near head), filled, with own outline ring"""
    x0,x1=xr; m=np.zeros_like(skin); m[:,x0:x1]=skin[:,x0:x1]
    n,lab,cs=comps(m,30)
    big=max(cs,key=lambda c:c[1][4])
    bx,by,bw,bh=big[1][:4]
    keep=np.zeros_like(m)
    for i,st,cen in cs:
        x,y,w,h,a=st
        near = (x+w>bx-40) and (x<bx+bw+40) and (y>by-10) and (y+h<by+bh+30)
        if i==big[0] or (near and a>=30 and y<by+bh*0.9): keep[lab==i]=1
    keep=cv2.morphologyEx(keep,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
    # fill holes
    ff=keep.copy(); h,w=ff.shape; mask=np.zeros((h+2,w+2),np.uint8); inv=ff.copy(); cv2.floodFill(inv,mask,(0,0),2); holes=(inv==0); keep=(keep|holes).astype(np.uint8)
    return keep
