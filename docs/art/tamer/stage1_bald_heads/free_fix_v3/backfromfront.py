import sys, json, numpy as np, cv2
G=sys.argv[1]
sh=cv2.imread(f'fixed_{G}_v3.png',cv2.IMREAD_UNCHANGED); gi=json.load(open(f'gate_{G}_v3.json'))['views']
f=gi['front']; x0,x1=f['x0'],f['x1']
front=sh[:,:512].copy()
# back copy of the front head, centred on the approved back centre
A=json.load(open(f'anch_{G}.json')); bc=(A['ref_ears']['back'][0]+A['ref_ears']['back'][1])/2
dx=int(round(bc-(x0+x1)/2))
back=np.zeros_like(sh[:,1024:1536])
a=front[...,3]>0
# wipe the old back view
sh[:,1024:,:]=0
al=a.astype(np.uint8)
SKc=np.median(front[(cv2.erode(al,np.ones((25,25),np.uint8))>0)][:,:3],axis=0).astype(np.uint8)
inner=cv2.erode(al,np.ones((13,13),np.uint8))>0
ys,xs=np.where(a); top,bot=ys.min(),ys.max()
cols=np.zeros_like(a); cols[:,x0+34:x1-33]=True
rows=np.zeros_like(a); rows[int(top+0.40*(bot-top)):,:]=True
face=inner&cols&rows            # nose, mouth
ear=a&~cols; ear[:,:0]=False
# fill holes in the ear (the front ear curl leaves gaps) so the back-of-ear is one plain shape
em=cv2.morphologyEx(ear.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((11,11),np.uint8))
fl=em.copy(); h_,w_=fl.shape; mk=np.zeros((h_+2,w_+2),np.uint8); inv=fl.copy(); cv2.floodFill(inv,mk,(0,0),2); em=(fl|(inv==0)).astype(np.uint8)
newear=(em>0)&~a&~cols
front[newear,:3]=SKc; front[newear,3]=255
ear=((em>0)&~cols)
earin=(cv2.erode(em,np.ones((9,9),np.uint8))>0)&ear      # inner-ear detail -> plain back-of-ear
flat=(face|earin)
fm=cv2.GaussianBlur(flat.astype(np.float32),(0,0),2.0)[...,None]
a=front[...,3]>0
out=front.copy(); out[...,:3]=(front[...,:3]*(1-fm)+SKc*fm).astype(np.uint8)
# single soft rim line inside each ear (back of ear)
for side in (0,1):
    pass
# shift into the back third
M=np.float32([[1,0,dx],[0,1,0]])
w=cv2.warpAffine(out,M,(1536,1024),flags=cv2.INTER_NEAREST)
m=w[...,3]>0; sh[m]=w[m]
cv2.imwrite(f'fixed_{G}_v4.png',sh)
ys,xs=np.where(sh[:,1024:,3]>0); gj=json.load(open(f'gate_{G}_v3.json')); gj['views']['back'].update({'top':int(ys.min()),'bottom':int(ys.max()),'height':int(ys.max()-ys.min()+1),'x0':int(xs.min()+1024),'x1':int(xs.max()+1024)}); gj['note']='v4: back view = placed front head with nose/mouth erased and inner-ear detail flattened'; json.dump(gj,open(f'gate_{G}_v4.json','w'),indent=1); print(G,gj['views'])
