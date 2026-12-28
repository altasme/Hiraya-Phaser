"""Stage 1 bald heads v3: one scale for all three views, one dome-top height, symmetric back ears. usage: build_v3.py male|female"""
import sys, json, numpy as np, cv2
G=sys.argv[1]; S='/tmp/claude-0/s/831887272466/scratchpad/tv6/docs/art/tamer/stage1_bald_heads/'
raw=cv2.imread(S+f'raw_{G}.png'); ref=cv2.imread(S+f'ref_{G}_head.png')
THIRDS={'front':(0,512),'side':(512,1024),'back':(1024,1536)}
def mode(im,box):
    x0,y0,x1,y1=box; reg=im[y0:y1,x0:x1].reshape(-1,3); v,c=np.unique(reg//4,axis=0,return_counts=True); return v[c.argmax()]*4+2
SK=mode(raw,(150,400,300,520)); RSK=mode(ref,(200,500,260,560)); print('skin',SK,RSK)
skin=(np.abs(raw.astype(int)-SK).max(2)<=16).astype(np.uint8)
rskin=(np.abs(ref.astype(int)-RSK).max(2)<=16).astype(np.uint8)
def comps(mask,minarea=30):
    n,lab,st,cen=cv2.connectedComponentsWithStats(mask.astype(np.uint8)); return lab,[(i,st[i],cen[i]) for i in range(1,n) if st[i,4]>=minarea]
def thirdmask(m,v,y0=330,y1=700):
    o=np.zeros_like(m); x0,x1=THIRDS[v]; o[y0:y1,x0:x1]=m[y0:y1,x0:x1]; return o
def fill(k):
    h,w=k.shape; ff=k.copy(); mk=np.zeros((h+2,w+2),np.uint8); inv=ff.copy(); cv2.floodFill(inv,mk,(0,0),2); return (k|(inv==0)).astype(np.uint8)
def part_rgba(mask):
    ring=cv2.dilate(mask,np.ones((9,9),np.uint8)); ringpx=(ring>0)&(mask==0)
    rp=raw[ringpx]; dk=rp[(rp.astype(int).sum(1)<340)&(rp[:,2]>rp[:,0]+10)]
    oc=np.median(dk,axis=0).astype(np.uint8) if len(dk)>40 else np.array([45,55,95],np.uint8)
    sub=raw.copy(); isd=(rp.astype(int).sum(1)<380)&(rp[:,2]>rp[:,0]+8); sub[ringpx]=np.where(isd[:,None],rp,oc)
    out=np.zeros(raw.shape[:2]+(4,),np.uint8); out[...,:3]=sub; out[...,3]=(ring>0)*255; return out
def over(dst,src):
    a=src[...,3:4].astype(float)/255; r=dst.copy().astype(float); r[...,:3]=src[...,:3]*a+dst[...,:3]*(1-a*0)*(1-a) if False else src[...,:3]*a+dst[...,:3]*(1-a); r[...,3]=np.maximum(dst[...,3],src[...,3]); return r.astype(np.uint8)
def build_view(v):
    m=thirdmask(skin,v); lab,cs=comps(m,30); big=max(cs,key=lambda c:c[1][4]); bx,by,bw,bh=big[1][:4]
    dome=(lab==big[0]).astype(np.uint8); ears=[]
    for i,st,cen in cs:
        x,y,w,h,a=st
        if i!=big[0] and a>=200 and (x+w>bx-40) and (x<bx+bw+40) and by+0.35*bh<y<by+0.85*bh and h>25: ears.append(i)
    if v=='back' and len(ears)>=1:
        axis=bx+bw/2.0
        # best ear = larger area; mirror to other side
        best=max(ears,key=lambda i:[c for c in cs if c[0]==i][0][1][4]); em=fill(cv2.morphologyEx((lab==best).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)))
        er=part_rgba(em); side_right=(cs and [c for c in cs if c[0]==best][0][2][0]>axis)
        mir=np.zeros_like(er); xs=np.arange(raw.shape[1]); src=np.clip((2*axis-xs).round().astype(int),0,raw.shape[1]-1); mir=er[:,src]
        ear_l,ear_r=(mir,er) if side_right else (er,mir)
        layer=np.zeros_like(er)
        dm=fill(cv2.morphologyEx(dome,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))); np.save(f'backdome_{G}.npy',part_rgba(dm)); layer=over(layer,part_rgba(dm)); layer=over(layer,ear_l); layer=over(layer,ear_r); return layer,'mirrored ear over dome'
    keep=dome.copy()
    for i in ears: keep|= (lab==i).astype(np.uint8)
    keep=fill(cv2.morphologyEx(keep,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))); return part_rgba(keep),'plain'
VIEWS={v:build_view(v) for v in THIRDS}
def extent(a,v):
    x0,x1=THIRDS[v]; m=a[...,3]>128; m2=np.zeros_like(m); m2[:,x0:x1]=m[:,x0:x1]; ys,xs=np.where(m2); return xs.min(),ys.min(),xs.max(),ys.max()
raw_ext={v:extent(VIEWS[v][0],v) for v in THIRDS}; print('raw extents',raw_ext)
# approved anchors from the ref skin comps
def ref_ears(v):
    m=thirdmask(rskin,v,480,640); lab,cs=comps(m,150); cs=[c for c in cs if c[1][3]>=25 and c[1][2]<=50]
    if not cs: return None
    L=min(cs,key=lambda c:c[1][0]); R=max(cs,key=lambda c:c[1][0]+c[1][2]); return (L[1][0],R[1][0]+R[1][2],max(L[1][1]+L[1][3],R[1][1]+R[1][3]))
RE={v:ref_ears(v) for v in ('front','back')}; print('ref ears (outer x0,x1,bottom y)',RE)
json.dump({'raw_ext':{k:[int(x) for x in v] for k,v in raw_ext.items()},'ref_ears':{k:[int(x) for x in v] if v else None for k,v in RE.items()}},open(f'anch_{G}.json','w'))
np.save(f'views_{G}.npy',np.stack([VIEWS[v][0] for v in THIRDS]))
