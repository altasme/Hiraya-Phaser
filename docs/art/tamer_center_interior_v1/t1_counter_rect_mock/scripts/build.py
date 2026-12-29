import numpy as np, cv2
from PIL import Image
from scipy import ndimage
bg=np.array(Image.open('bg_painted_2304x1280.png').convert('RGB'))
out=bg.copy().astype(np.float32)
H,W=bg.shape[:2]
XL,XR=864,1445          # new slab x extent (outer)
BY,FY=470,551           # top surface back edge, front edge
BANL,BANR=1093,1216     # runner/banner gap, original pixels kept
BOT=626                 # flat bottom
im=bg.astype(int); hsv=cv2.cvtColor(bg,cv2.COLOR_RGB2HSV).astype(int)
R,G,B=im[...,0],im[...,1],im[...,2]; s=hsv[...,1]
wood=(R>=120)&(R<=200)&(G>=60)&(G<=125)&(B>=20)&(B<=70)&(s>150)
def wood_rows(x):
    ys=np.where(wood[500:640,x])[0]+500
    if len(ys)==0: return None
    runs=np.split(ys,np.where(np.diff(ys)>2)[0]+1); r=max(runs,key=len); return r[0],r[-1]
xs=[x for x in range(XL,XR+1) if not (BANL-4<=x<=BANR+4)]
yw={};yb={}
for x in xs:
    r=wood_rows(x)
    if r: yw[x],yb[x]=r
kx=np.array(sorted(yw)); 
fw=np.interp(np.arange(W),kx,ndimage.median_filter(np.array([yw[k] for k in kx]),size=9))
fb=np.interp(np.arange(W),kx,ndimage.median_filter(np.array([yb[k] for k in kx]),size=9))
# ---- flat top surface (synthesised, painterly noise)
rng=np.random.default_rng(7)
noise=cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),5)*7
fine=cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),1.2)*2.0
def top_col(y):
    t=(y-BY)/(FY-BY)
    return np.array([243,200,133])*(1-t)+np.array([228,181,121])*t
slab_cols=[x for x in range(XL,XR+1) if not (BANL<=x<=BANR)]
for x in slab_cols:
    for y in range(BY,FY):
        out[y,x]=top_col(y)+noise[y,x]+fine[y,x]
    # front highlight edge
    out[FY-3,x]=(246,226,166); out[FY-2,x]=(243,222,160); out[FY-1,x]=(238,214,152); out[FY,x]=(236,212,150)
# ---- front: synthesised lip + plinth (rows averaged from the clean centre segment), planks remapped
cx=slice(1062,1089)
lip_rows=np.array([bg[y,cx].astype(float).mean(0) for y in range(552,570)])        # 18 rows
pl_rows=np.array([bg[y,cx].astype(float).mean(0) for y in range(613,626)])         # 13 rows
TW0,TW1=570,613
px=np.arange(W)
def smooth(arr):
    kx_=np.array(sorted(yw)); v=np.array([arr[k] for k in kx_],float)
    c=np.polyfit(kx_,v,4); return np.polyval(c,px)
fwS=smooth(yw); fbS=smooth(yb)
for x in slab_cols:
    for j in range(18): out[552+j,x]=lip_rows[j]+fine[552+j,x]*0.8
    a_=fwS[x]; b_=fbS[x]
    for y in range(TW0,TW1):
        u=a_+(y-TW0)*(b_-a_)/(TW1-TW0); y0=int(np.floor(u)); f=u-y0
        out[y,x]=bg[y0,x]*(1-f)+bg[min(y0+1,H-1),x]*f
    for j in range(13): out[613+j,x]=pl_rows[j]+fine[613+j,x]*0.8
    # slight darkening at the foot where it meets the floor
    out[TW1+12,x]=out[TW1+12,x]*0.85
# ---- end outlines (square ends) and back edge shadow
dark=np.array([66,40,24]); light=np.array([205,168,125])
for x0,x1 in ((XL,XL+2),(XR-1,XR+1)):
    for x in range(x0,x1+1):
        for y in range(BY-1,TW1+13): out[y,x]=dark
for x in (XL+3,XR-2): 
    for y in range(BY+1,FY-2): out[y,x]=np.array([232,200,150])
for x in slab_cols:
    out[BY-1,x]=dark; out[BY,x]=(120,86,56)       # back edge line
# gap sides (runner stays original; add side edges from back edge down to the old gap top)
for x0 in (BANL-2,BANL-1,BANR+1,BANR+2):
    for y in range(BY-1,540): out[y,x0]=dark
bgf=out.clip(0,255).astype(np.uint8)
Image.fromarray(bgf).save('stage1_slab.png')
np.save('stage1.npy',bgf)
