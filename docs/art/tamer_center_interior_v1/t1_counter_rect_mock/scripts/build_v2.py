import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
bg=np.array(Image.open('bg_painted_2304x1280.png').convert('RGB'))
H,W=bg.shape[:2]
f32=lambda a:a.astype(np.float32)
hsv=cv2.cvtColor(bg,cv2.COLOR_RGB2HSV).astype(int); h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
lum=f32(bg)@np.array([.3,.59,.11],np.float32)
XL,XR=862,1446; BY=476; FY=551
BANL,BANR=1094,1213
out=f32(bg).copy()
yy,xx=np.mgrid[0:H,0:W]
rect=(xx>=XL)&(xx<=XR)&(yy>=BY)&(yy<=FY)&~((xx>=BANL-6)&(xx<=BANR+6))
# --- original wood top per column (for old front edge)
R,G,B=[bg[...,i].astype(int) for i in range(3)]
wood=(R>=120)&(R<=200)&(G>=60)&(G<=125)&(B>=20)&(B<=70)&(s>150)
yw={};yb={}
for x in range(XL,XR+1):
    if BANL-5<=x<=BANR+5: continue
    ys=np.where(wood[500:640,x])[0]+500
    if len(ys)==0: continue
    runs=np.split(ys,np.where(np.diff(ys)>2)[0]+1); r=max(runs,key=len); yw[x]=r[0]; yb[x]=r[-1]
kx=np.array(sorted(yw)); px=np.arange(W)
fw=np.interp(px,kx,ndi.median_filter(np.array([yw[k] for k in kx]),size=9))
fb=np.interp(px,kx,ndi.median_filter(np.array([yb[k] for k in kx]),size=9))
# --- K: original top-surface pixels to keep (cream + prop polygons), above old lip
cream=(h>=8)&(h<=28)&(s>=70)&(s<=178)&(v>=205)
polys={
 'left':[(872,477),(880,474),(887,467),(892,459),(901,451),(914,450),(925,454),(929,466),(942,462),(952,466),(957,474),(960,477),(981,479),(984,486),(986,511),(985,526),(974,530),(952,530),(942,532),(927,530),(922,522),(907,521),(885,516),(879,507),(879,497),(871,490)],
 'monitor':[(1030,485),(1072,489),(1072,517),(1058,517),(1058,526),(1069,528),(1069,536),(1035,536),(1034,527),(1042,525),(1042,517),(1030,517)],
 'papers':[(1236,515),(1268,515),(1272,520),(1274,534),(1274,542),(1254,544),(1237,544),(1229,535),(1231,525),(1236,522)],
 'right':[(1339,504),(1351,469),(1360,466),(1380,469),(1386,454),(1400,452),(1414,454),(1424,463),(1424,474),(1436,479),(1436,487),(1434,501),(1427,517),(1411,521),(1391,519),(1389,526),(1380,531),(1363,530),(1360,520),(1354,519),(1354,526),(1334,533),(1317,536),(1314,527),(1311,511),(1311,491),(1331,490),(1332,481),(1337,481),(1339,484)],
}
P=np.zeros((H,W),np.uint8)
for p in polys.values(): cv2.fillPoly(P,[np.array(p,np.int32)],1)
P=cv2.dilate(P,np.ones((3,3),np.uint8))>0
old_lip=yy<(fw[xx]-22)
K=P&rect&~(cream&(v>=205))
# remove banner zone from K (runner handled separately)
K&=~((xx>=BANL-6)&(xx<=BANR+6))
K=cv2.morphologyEx(K.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))>0
K&=rect
# --- clean cream samples (no props) for colour field
cleanc=cream&(v<252)&old_lip&rect&~cv2.dilate(P.astype(np.uint8),np.ones((9,9),np.uint8)).astype(bool)&~((xx>=BANL-8)&(xx<=BANR+8))
cleanc=cv2.erode(cleanc.astype(np.uint8),np.ones((3,3),np.uint8))>0
def nconv(mask,sig):
    m=mask.astype(np.float32); num=np.stack([cv2.GaussianBlur(f32(bg[...,i])*m,(0,0),sig) for i in range(3)],-1)
    den=cv2.GaussianBlur(m,(0,0),sig)[...,None]; return num/np.maximum(den,1e-4),den[...,0]
c1,d1=nconv(cleanc,10); c2,d2=nconv(cleanc,45)
wgt=np.clip(d1/0.08,0,1)[...,None]
field=c1*wgt+c2*(1-wgt)
# residual texture from clean patches (mirror tiled)
rngT=np.random.default_rng(11)
T=np.zeros((H,W,3),np.float32)
n1=cv2.GaussianBlur(rngT.normal(0,1,(H,W)).astype(np.float32),(0,0),6)*9
n2=cv2.GaussianBlur(rngT.normal(0,1,(H,W)).astype(np.float32),(0,0),1.3)*2.2
T[...]=(n1+n2)[...,None]*np.array([1,0.95,0.85],np.float32)
bright=cream&(v>=225)&(v<252)&old_lip&rect&~cv2.dilate(P.astype(np.uint8),np.ones((9,9),np.uint8)).astype(bool)
tgt=f32(bg[bright]).mean(0); cur=field[rect&~K].mean(0)
field=field+(tgt-cur)*1.0
tt=np.clip((yy-BY)/(FY-BY),0,1)[...,None]
field=field+(tt-0.5)*12.0
field=field-np.clip(1-(yy-BY)/6.0,0,1)[...,None]*14.0
fillv=field+T*1.0
F=rect&~K
Fa=cv2.GaussianBlur(F.astype(np.float32),(0,0),1.2)   # feather seam
for i in range(3):
    out[...,i]=np.where(rect,f32(bg[...,i])*(1-Fa)+fillv[...,i]*Fa,out[...,i])
out[F]=fillv[F]
# --- pixels of K that are original but above BY? none (rect starts at BY)
# --- behind-counter strip: wing zone above BY that used to be counter top -> dark alcove floor
# ---- behind strip
floor_src=f32(bg[498:518,1000:1090]).mean((0,1))   # dark alcove floor colour
rng=np.random.default_rng(3)
nz=cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),2.5)*5
zone=(xx>=XL)&(xx<=XR)&(yy>=440)&(yy<BY)&cream&~P
zone=cv2.morphologyEx(zone.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8))>0
for yband,exclude in (((440,BY),[(940,1018),(1340,1392)]),):
    pass
ex=np.zeros((H,W),bool)
for a,b in ((940,1016),(1298,1394)): ex|=(xx>=a)&(xx<=b)&(yy<=BY)
zone&=~ex
out[zone]=floor_src[None,:]+nz[zone][:,None]


# ---- FRONT remap
ya=np.interp(px,kx,np.array([yw[k] for k in kx],float)); yb_=np.interp(px,kx,np.array([yb[k] for k in kx],float))
ya=np.interp(px,kx,np.array([yw[k] for k in kx],float))
lipsrc=list(range(996,1091)); lipsrc2=list(range(1222,1312))
def fitline(cols,fn):
    xs_=np.array(cols); ys_=np.array([fn(c) for c in cols],float); c=np.polyfit(xs_,ys_,1); return c
def lfun(c):
    a=int(round(fw[c])); return a-26+int(np.argmax(lum[a-26:a-8,c]))
FIT={}
for name,cols in (('L',lipsrc),('R',lipsrc2)):
    FIT[name]=(fitline(cols,lambda c:fw[c]),fitline(cols,lambda c:fb[c]),fitline(cols,lfun))
def srcs(x):
    if x<1155:
        rng_=lipsrc; n=len(rng_); k=(x-XL)%(2*n); k=k if k<n else 2*n-1-k; return rng_[k]
    rng_=lipsrc2; n=len(rng_); k=(XR-x)%(2*n); k=k if k<n else 2*n-1-k; return rng_[k]
for x in range(XL,XR+1):
    if BANL-5<=x<=BANR+5: continue
    sx=srcs(x)
    ft=FIT['L'] if x<1155 else FIT['R']
    ft=FIT['L'] if x<1155 else FIT['R']
    a=float(np.polyval(ft[0],sx)); b=float(np.polyval(ft[1],sx)); l=a-19.0
    srcy=[l-5,l,a,b,b+13]; dsty=[546,551,570,613,626]
    for y in range(546,626):
        for i in range(4):
            if dsty[i]<=y<dsty[i+1]:
                u=srcy[i]+(y-dsty[i])*(srcy[i+1]-srcy[i])/(dsty[i+1]-dsty[i]); break
        y0=int(np.floor(u)); fr=u-y0
        out[y,x]=f32(bg[y0,sx])*(1-fr)+f32(bg[y0+1,sx])*fr
# ---- RUNNER up to back edge
cols=slice(BANL-8,BANR+9)
med=np.median(f32(bg[526:548,cols]),axis=0)
inner=np.arange(BANL-8,BANR+9)
sm=med.copy()
for i in range(len(inner)):
    if BANL+10<=inner[i]<=BANR-10: sm[i]=med[max(0,i-3):i+4].mean(0)
rng2=np.random.default_rng(5)
for y in range(BY,525):
    t=(y-BY)/(525-BY)
    out[y,cols]=sm*(0.97+0.03*t)+rng2.normal(0,1.2,(len(inner),1))*0
out[BY-1,cols]=f32(bg[517,cols]); out[BY,cols]=f32(bg[518,cols])
# blend original rows 525-531 smoothly to avoid seam
for y in range(525,532):
    t=(y-524)/8.0
    out[y,cols]=sm*(1-t)+f32(bg[y,cols])*t
# side bands next to the runner: plain top-colour continuation (cream), so no hem line leaks
for xs_ in (range(BANL-8,BANL-1),range(BANR+2,BANR+9)):
    for x in xs_:
        for y in range(BY+1,547):
            out[y,x]=fillv[y,x]
# ---- covering leftover old counter below new bottom: vertical smear of floor just below the old plinth
for x in range(XL-3,XR+4):
    if BANL-12<=x<=BANR+12: continue
    end=int(fb[min(max(x,0),W-1)])+17
    if end<=626: continue
    ref=f32(bg[end+3,x])
    for y in range(627,end+3):
        out[y,x]=ref
# ---- outlines / bevel / floor shadow
Pd=cv2.dilate(P.astype(np.uint8),np.ones((3,3),np.uint8))>0
dk=np.array([78,46,28],np.float32)
for x in range(XL,XR+1):
    if BANL-8<=x<=BANR+8: continue
    if any(a<=x<=b for a,b in ((940,1016),(1298,1394))): continue
    if not Pd[BY-1,x]: out[BY-1,x]=np.array([96,62,40]); 
    if not Pd[BY,x]: out[BY,x]=out[BY,x]*0.7+np.array([120,84,58],np.float32)*0.3
for y in range(BY-1,626):
    for dx,c in ((0,dk),(1,dk)):
        out[y,XL+dx]=c; out[y,XR-dx]=c
for y in range(BY,552):
    out[y,XL+2]=np.array([250,228,172]); out[y,XL+3]=out[y,XL+3]*0.6+np.array([250,228,172],np.float32)*0.4
    out[y,XR-2]=out[y,XR-2]*0.55+np.array([176,128,92],np.float32)*0.45
for y in range(552,626):
    out[y,XL+2]=out[y,XL+2]*0.65+np.array([225,185,140],np.float32)*0.35
    out[y,XR-2]=out[y,XR-2]*0.7+np.array([60,36,24],np.float32)*0.3
out[BY-1,XL:XL+2]=dk; out[BY-1,XR-1:XR+1]=dk
for x in range(XL,XR+1):
    if BANL-8<=x<=BANR+8: continue
    out[626,x]=dk; out[625,x]=out[625,x]*0.7+dk*0.3
# floor shadow
for x in range(XL-7,XR+8):
    if BANL-12<=x<=BANR+12: continue
    for d in range(1,11):
        y=625+d
        f=1-0.30*(1-d/11)**1.5
        out[y,x]=out[y,x]*f
for y in range(BY+60,627):
    for d in range(1,8):
        f=1-0.22*(1-d/8)**1.5
        out[y,XL-d]=out[y,XL-d]*f; out[y,XR+d]=out[y,XR+d]*f
np.save('b2_out.npy',out)
