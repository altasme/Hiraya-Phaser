import sys, json, numpy as np, cv2
G=sys.argv[1]; s=float(sys.argv[2]); T=int(sys.argv[3])
S='/tmp/claude-0/s/831887272466/scratchpad/tv6/docs/art/tamer/stage1_bald_heads/'
ref=cv2.imread(S+f'ref_{G}_head.png'); A=json.load(open(f'anch_{G}.json')); V=np.load(f'views_{G}.npy'); V[2]=np.load(f'backdome_{G}.npy')
RSK={'female':(114,174,254),'male':(114,162,230)}[G]
rskin=(np.abs(ref.astype(int)-np.array(RSK)).max(2)<=16)
sk=rskin[480:660,512:1024]; ys,xs=np.where(sk); nose=xs.max()+512
names=['front','side','back']; sheet=np.zeros((1024,1536,4),np.uint8); info={}
ear={'front':(A['ref_ears']['front'][0]+A['ref_ears']['front'][1])/2,'back':(A['ref_ears']['back'][0]+A['ref_ears']['back'][1])/2}
for i,v in enumerate(names):
    x0,y0,x1,y1=A['raw_ext'][v]
    dy=T-s*y0
    dx=(ear[v]-s*(x0+x1)/2) if v!='side' else (nose-s*x1)
    M=np.float32([[s,0,dx],[0,s,dy]])
    pre=V[i].astype(np.float32); pre[...,:3]*=pre[...,3:4]/255
    w=cv2.warpAffine(pre,M,(1536,1024),flags=cv2.INTER_LINEAR)
    a=w[...,3:4]; w[...,:3]=np.where(a>0,w[...,:3]/np.maximum(a,1)*255,0)
    out=np.clip(w,0,255).astype(np.uint8); out[...,3]=(out[...,3]>127)*255
    m=out[...,3]>0; sheet[m]=out[m]
    ys,xs=np.where(out[...,3]>0); info[v]={'top':int(ys.min()),'bottom':int(ys.max()),'height':int(ys.max()-ys.min()+1),'x0':int(xs.min()),'x1':int(xs.max()),'dx':round(float(dx),1),'dy':round(float(dy),1)}

bi=info['back']; bd=sheet[...,3]>0; bd[:, :1024]=False
fx0=info['front']['x0']; fr=np.where(sheet[:,fx0:fx0+8,3].any(1))[0]; r0,r1=fr.min()-3,fr.max()+3
EW=32  # ear protrusion beyond the front dome edge (px)
from PIL import Image, ImageDraw
skc=tuple(int(x) for x in np.median(sheet[bd][:,:3],axis=0)[::-1])
px=sheet[bd][:,:3]; dk=px[np.argsort(px.astype(int).sum(1))[:max(30,len(px)//40)]]; oc=tuple(int(x) for x in np.median(dk,axis=0)[::-1])
# front ear outer contour: leftmost alpha per row in the ear rows (the real front-ear shape and line weight)
cont=[]
for y in range(r0,r1+1):
    xs_=np.where(sheet[y,fx0:fx0+EW+2,3]>0)[0]
    if len(xs_): cont.append((float(xs_.min()),float(y-r0)))
cont=np.array(cont); 
# smooth
k5=np.ones(5)/5; cont[:,0]=np.convolve(np.pad(cont[:,0],2,mode='edge'),k5,'valid')
# close the ear top/bottom with a short curve back into the skull (no flat cut edge)
x_a,y_a=cont[0]; x_b,y_b=cont[-1]; ext=8
top=[(x_a+(EW-x_a)*(1-np.cos(np.pi/2*j/ext))**1.0,y_a-j*0.9) for j in range(ext,0,-1)]
bot=[(x_b+(EW-x_b)*(1-np.cos(np.pi/2*j/ext))**1.0,y_b+j*0.9) for j in range(1,ext+1)]
cont=np.array(top+[tuple(p) for p in cont]+bot)
cont[:,1]-=cont[:,1].min()
ch=r1-r0; wid=np.array([(np.where(bd[y])[0].max()-np.where(bd[y])[0].min()) if bd[y].any() else 0 for y in range(1024)])
yb=max(y for y in range(1024) if wid[y]>=wid.max()-9 and bd[y].any() and y>bi['top']+60)
ytop=yb-(len(cont)); k=4; W,H=1536*k,1024*k
im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
dk2=tuple(max(0,int(v*0.8)) for v in skc)
for side in (0,1):
    ex=np.where(bd[yb])[0].min() if side==0 else np.where(bd[yb])[0].max()
    pts=[]
    for (cx_,cy_) in cont:
        x=(ex-EW+7+cx_) if side==0 else (ex+EW-7-cx_)
        pts.append((x*k,(ytop+cy_)*k))
    inner=ex+(10 if side==0 else -10)
    poly=pts+[(inner*k,pts[-1][1]),(inner*k,pts[0][1])]
    d.polygon(poly,fill=skc+(255,))
    d.line(pts,fill=oc+(255,),width=int(3.4*k),joint='curve')
    # inner rim (seen from behind): parallel line 5 px inside, middle part only
    n=len(pts); sgn=1 if side==0 else -1
    rim=[(x+sgn*5*k,y) for (x,y) in pts[int(n*0.2):int(n*0.8)]]
    d.line(rim,fill=dk2+(255,),width=int(1.5*k),joint='curve')
big=np.array(im).astype(np.float32); big[...,:3]*=big[...,3:4]/255
sm=cv2.resize(big,(1536,1024),interpolation=cv2.INTER_AREA); a_=sm[...,3:4]
sm[...,:3]=np.where(a_>1,sm[...,:3]/np.maximum(a_,1)*255,0); ear=np.clip(sm,0,255).astype(np.uint8)[...,[2,1,0,3]]
ear[...,3]=np.where(ear[...,3]>100,255,0)
dome_only=sheet.copy()
m=(dome_only[...,3]==0)&(ear[...,3]>0)&(np.arange(1536)[None,:]>=1024)
sheet[m]=ear[m]; sheet[m,3]=255
for v in ('back',): ys2,xs2=np.where(sheet[:,1024:,3]>0); info[v].update({'top':int(ys2.min()),'bottom':int(ys2.max()),'x0':int(xs2.min()+1024),'x1':int(xs2.max()+1024),'height':int(ys2.max()-ys2.min()+1)})
print(G,'scale',s,'dome top',T,'nose ref',nose); [print(' ',k,v) for k,v in info.items()]
cv2.imwrite(f'fixed_{G}_v3.png',sheet); json.dump({'scale':s,'dome_top_y':T,'views':info},open(f'gate_{G}_v3.json','w'),indent=1)
