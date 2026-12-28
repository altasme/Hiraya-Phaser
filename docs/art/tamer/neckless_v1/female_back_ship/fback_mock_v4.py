import numpy as np, math, random
from PIL import Image, ImageDraw, ImageFilter
src=Image.open('f__up.png').convert('RGBA'); a=np.asarray(src).astype(int); W,H=src.size; AX=212.5
al=a[...,3]>40; r,g,b=a[...,0],a[...,1],a[...,2]
HAIR=(122,54,27); DARK=(78,30,18); LIGHT=(150,72,36)
# 1. left half (x<176), cleaned: drop tie/tuft that sit near the axis
L=src.crop((0,0,176,H)); 
# dome top curve fitted on x 80..170 (quadratic), mirrored about AX
xs=np.arange(80,171,5); ys=[int(np.where(al[:,x])[0][0]) for x in xs]; co=np.polyfit(xs,ys,2)
def top(x): return float(np.polyval(co,x))
# build symmetric head: left part x<176 as is; fill the gap 176..249 with a procedural cap, mirror the left part for x>249
out=Image.new('RGBA',(W,H),(0,0,0,0)); out.alpha_composite(L,(0,0))
mir=L.transpose(Image.FLIP_LEFT_RIGHT); out.alpha_composite(mir,(int(round(2*AX-176)) - 0 - 0 , 0)) if False else None
mx=int(round(2*AX-175))   # mirror of column 175 sits at 2*AX-175
out.alpha_composite(mir,(mx,0))
# gap fill: between x=176 and mx, below the fitted dome curve, down to the bottom of the dome (take the left half's column at 175, stretched)
o=np.asarray(out).astype(int).copy(); col=a[:,170:176,:].copy()
for x in range(176,mx):
    t=top(min(x,2*AX-x)); y0=int(round(t))
    src_x=min(x,int(2*AX-x)) ; src_x=min(src_x,175)
    srccol=np.asarray(L).astype(int)[:,min(src_x,175),:]
    for y in range(H):
        if y>=y0+9 and srccol[y,3]>40:
            o[y,x]=srccol[y]
        elif y>=y0 and y<y0+9 and srccol[y+12,3]>40:
            o[y,x]=(HAIR[0],HAIR[1],HAIR[2],255)
        elif y>=y0 and y<H and o[y,x,3]<40 and y> y0 and srccol[y,3]>40: o[y,x]=srccol[y]
# make the filled centre a plain hair colour with soft vertical strands, remove any green from the left part
from scipy import ndimage as _nd
for _c in range(4): o[:, 176:mx, _c]=_nd.median_filter(o[:, 176:mx, _c], size=(15,1))
rr,gg,bb,aa=o[...,0],o[...,1],o[...,2],o[...,3]
green=(aa>40)&(gg>rr-10)&(gg>bb+20)&(np.arange(H)[:,None]<230)
o[green,:3]=HAIR
# outline along the fitted dome top between 160..2*AX-160
im=Image.fromarray(o.astype(np.uint8),'RGBA'); d=ImageDraw.Draw(im)
pts=[(x,top(min(x,2*AX-x))) for x in range(172,int(2*AX-172)+1,2)]
d.line(pts,fill=DARK+(255,),width=5)
# 2. ORIGINAL painted pony, symmetrised about the axis (Director: "first one on the left, but centre the head")
import numpy as np
from scipy import ndimage as ndi
orig=np.asarray(src).astype(np.uint8)
yy,xx=np.mgrid[0:H,0:W]
alpha=orig[...,3]>40
def xb(y):   # left outline of the original tail (tex coords): everything right of it (and the tuft above the tie) is pony
    return np.interp(y,[0,100,150,210,270,345,416],[200,200,232,240,262,330,330])
pony=alpha&(xx>=np.maximum(xb(yy),AX))&(yy<330)
# rounded lower end: limit how far out / how low each half goes so it does not cover the ears
xmax=np.where(yy<200,500,420-(yy-200)*1.45)

# drop the original green tie pixels from the pony (tie is re-placed on the midline)
r_,g_,b_=[orig[...,i].astype(int) for i in range(3)]
green=alpha&(g_>r_-10)&(b_<90)&(yy<200)
pony&=~green
half=np.zeros((H,W,4),np.uint8); half[pony]=orig[pony]
halfI=Image.fromarray(half,'RGBA')
# squeeze the right half toward the axis (0.62) so the fan is as wide as the skull, then mirror
SQ=0.82
ys_h,xs_h=np.where(pony); bb=(int(AX),0,W,H)
hh=halfI.crop((int(AX),0,W,H)); hh=hh.resize((int(round(hh.width*SQ)),H),Image.LANCZOS)
R=Image.new('RGBA',(W,H),(0,0,0,0)); R.alpha_composite(hh,(int(AX),0))
# rounded lobe mask on the right half (keep everything above y=100: the tufts), outline the new rounded edge
ell=(((xx-(AX+72))/104.0)**2+((yy-150)/150.0)**2<=1.0)|(yy<110)
ra_=np.asarray(R).copy(); ra_[~ell]=0; Rm=np.asarray(ra_)[...,3]>40
edge=ndi.binary_dilation(Rm,iterations=0 if False else 1)&~ndi.binary_erosion(Rm,iterations=2)&(yy>105)&(xx>AX+6)
ra_[edge&(Rm|True)]=(DARK[0],DARK[1],DARK[2],255)
R=Image.fromarray(ra_,'RGBA')
mir=R.transpose(Image.FLIP_LEFT_RIGHT); sh=int(round(2*AX-(W-1)))
M=Image.new('RGBA',(W,H),(0,0,0,0)); M.paste(mir,(sh,0))
res=im.copy(); res.alpha_composite(R); res.alpha_composite(M)
_r=np.asarray(res).copy()
for _c in range(4): _r[110:372,190:236,_c]=ndi.median_filter(_r[110:372,190:236,_c],size=(61,1))
res=Image.fromarray(_r,'RGBA')
# tie: the original green scrunchie rotated upright, centred on the midline at the top of the skull
gm=alpha&(g_>r_-10)&(b_<90)&(yy<200)&(xx>=150)&(xx<=270); ys_,xs_=np.where(gm)
if len(ys_):
    x0,x1,y0,y1=xs_.min(),xs_.max()+1,ys_.min(),ys_.max()+1
    tie=Image.fromarray(np.where(gm[...,None],orig,0).astype(np.uint8),'RGBA').crop((x0,y0,x1,y1))
    tie=tie.rotate(-22,expand=True,resample=Image.BICUBIC)   # original leans about 22 degrees
    tx=int(round(AX-tie.width/2)); ty=int(round(top(AX)+6-tie.height/2+10))
    res.alpha_composite(tie,(tx,ty))
# stub / neck rows copied from the original so the texture has the same bottom as before (the build crops it)
rs=np.asarray(res).copy(); rs[373:]=0; res=Image.fromarray(rs,'RGBA'); res.alpha_composite(Image.fromarray(orig,'RGBA').crop((0,373,W,H)),(0,373))
res.save('fback_new.png')
c=Image.new('RGBA',(W*2+20,H),(126,150,112,255)); c.alpha_composite(src,(0,0)); c.alpha_composite(res,(W+20,0)); c.save('fback_cmp.png')
