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

from PIL import Image, ImageDraw
bi=info['back']; 
bd=sheet[...,3]>0; bd[:, :1024]=False; ys_,xs_=np.where(bd)
# outline colour: darkest 5% of back dome pixels
px=sheet[bd][:,:3]; dk=px[np.argsort(px.astype(int).sum(1))[:max(30,len(px)//40)]]; oc=tuple(int(x) for x in np.median(dk,axis=0)[::-1])
# skin colour: median of dome interior
skc=tuple(int(x) for x in np.median(sheet[bd][:,:3],axis=0)[::-1])
fx0=info['front']['x0']; fr=np.where(sheet[:,fx0:fx0+10,3].any(1))[0]; cy=int((fr.min()+fr.max())/2); k=4  # back ear level = placed front ear level
W,H=1536*k,1024*k; im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
rows=np.where(bd.any(1))[0]
for side in (0,1):
    # dome edge x at row cy
    r=np.where(bd[cy])[0]; ex=r.min() if side==0 else r.max()
    rx,ry=13,26; cx=ex+(-8 if side==0 else 8)
    d.ellipse([(cx-rx)*k,(cy-ry)*k,(cx+rx)*k,(cy+ry)*k],fill=skc+(255,),outline=oc+(255,),width=int(2.6*k))
    d.arc([(cx-rx+5)*k,(cy-ry+8)*k,(cx+rx-5)*k,(cy+ry-8)*k],200 if side==0 else 300,340 if side==0 else 440,fill=tuple(max(0,int(c*0.82)) for c in skc)+(255,),width=int(1.6*k))
ear=np.array(im.resize((1536,1024),Image.LANCZOS))[...,[2,1,0,3]]
# ears drawn OVER the dome edge, so no dome outline crosses them
m=ear[...,3]>127; sheet[m]=ear[m]; sheet[m,3]=255
for v in ('back',): ys2,xs2=np.where(sheet[:,1024:,3]>0); info[v].update({'top':int(ys2.min()),'bottom':int(ys2.max()),'x0':int(xs2.min()+1024),'x1':int(xs2.max()+1024),'height':int(ys2.max()-ys2.min()+1)})
print(G,'scale',s,'dome top',T,'nose ref',nose); [print(' ',k,v) for k,v in info.items()]
cv2.imwrite(f'fixed_{G}_v3.png',sheet); json.dump({'scale':s,'dome_top_y':T,'views':info},open(f'gate_{G}_v3.json','w'),indent=1)
