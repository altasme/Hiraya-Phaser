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
rr,gg,bb,aa=o[...,0],o[...,1],o[...,2],o[...,3]
green=(aa>40)&(gg>rr-10)&(gg>bb+20)&(np.arange(H)[:,None]<230)
o[green,:3]=HAIR
# outline along the fitted dome top between 160..2*AX-160
im=Image.fromarray(o.astype(np.uint8),'RGBA'); d=ImageDraw.Draw(im)
pts=[(x,top(min(x,2*AX-x))) for x in range(172,int(2*AX-172)+1,2)]
d.line(pts,fill=DARK+(255,),width=5)
# 2. ponytail v2: fuller, painted texture from the ORIGINAL tail, darker edge, bigger tie, tip to the nape, tall tuft spray
S=4; T=Image.new('RGBA',(W*S,H*S),(0,0,0,0)); td=ImageDraw.Draw(T)
def P(x,y): return (x*S,y*S)
ty=top(AX)+30; tip=372; n=80
asrc=np.asarray(src).astype(np.uint8)
def wprof(t): return 30+34*math.sin(math.pi*min(1,t*1.1))**0.7*(1-0.25*t)      # half width, fuller than v1
ys=[ty+4+(tip-ty-4)*k/n for k in range(n+1)]; ws=[wprof(k/n)*(1-(k/n)**7) for k in range(n+1)]
sway=lambda t: 2.5*math.sin(t*2.2)
Lp=[(AX-w+sway(k/n),y) for k,(w,y) in enumerate(zip(ws,ys))]; Rp=[(AX+w+sway(k/n),y) for k,(w,y) in enumerate(zip(ws,ys))]
# painted fill: sample the original tail (x 236..424, y 70..360), mirrored about the centre, stretched to the tail outline
PX0,PX1,PY0,PY1=250,410,90,290
mask=Image.new('L',(W*S,H*S),0); ImageDraw.Draw(mask).polygon([P(*p) for p in Lp]+[P(*p) for p in reversed(Rp)],fill=255)
fill=np.zeros((H*S,W*S,4),np.uint8)
mk=np.asarray(mask)>0
yy,xx=np.where(mk)
for k in range(0,len(yy),1):
    pass
# vectorised sampling
yy_f=yy/S; xx_f=xx/S
tt=np.clip((yy_f-ty)/(tip-ty),0,1); wl=np.interp(yy_f,ys,ws); f=np.clip((xx_f-AX)/np.maximum(wl,1),-1,1); f=np.abs(f)
sx=(PX0+(PX1-PX0)*(0.5+0.5*f*(1-0.1*tt))).astype(int).clip(0,W-1); sy=(PY0+(PY1-PY0)*tt).astype(int).clip(0,H-1)
pix=asarray=asrc[sy,sx]
bad=pix[...,3]<40; pix[bad]=(122,54,27,255)
# keep only hair-like colours (drop green tie / skin bits that sit in the sampled area)
greenish=((pix[...,1]>pix[...,0]-10)&(pix[...,2]<80))|((pix[...,0]>190)&(pix[...,1]>110)); pix[greenish]=(122,54,27,255)
pix[...,3]=255
fill[yy,xx]=pix
# darker toward the edge (shadow separating tail from skull) and slightly darker at the root under the tie
edge=np.clip(np.abs((xx_f-AX)/np.maximum(wl,1)),0,1)**3
for c in range(3): fill[yy,xx,c]=np.clip(fill[yy,xx,c]*(1-0.45*edge)*(1-0.15*(1-tt)),0,255).astype(np.uint8)
tail=Image.fromarray(fill,'RGBA'); T.alpha_composite(tail)
# cast shadow on the skull beside the tail (soft dark band outside the outline)
sh=Image.new('RGBA',(W*S,H*S),(0,0,0,0)); sd=ImageDraw.Draw(sh)
sd.polygon([P(x-(0 if True else 0),y) for x,y in [(p[0]+(-9 if p[0]<AX else 9),p[1]+3) for p in Lp]]+[P(x+9,y+3) for x,y in reversed(Rp)],fill=(40,14,8,120))
sh=sh.filter(ImageFilter.GaussianBlur(S*3)); 
# shadow goes under the tail, over the skull
base=Image.new('RGBA',(W*S,H*S),(0,0,0,0)); base.alpha_composite(sh); base.alpha_composite(T); T=base
td=ImageDraw.Draw(T)
td.line([P(*p) for p in Lp]+[P(*p) for p in reversed(Rp)],fill=DARK+(255,),width=S*5,joint='curve')
# tuft spray above the tie: pointed locks painted with the same texture, symmetric, reaching near the original pony top
def lock(cx,h_,wd,lean):
    pts=[(cx-wd/2,ty+2),(cx+lean*0.3-wd*0.2,ty-h_*0.55),(cx+lean,ty-h_),(cx+lean*0.7+wd*0.25,ty-h_*0.5),(cx+wd/2,ty+2)]
    td.polygon([P(*p) for p in pts],fill=(112,48,24,255)); td.line([P(*p) for p in pts],fill=DARK+(255,),width=S*3,joint='curve')
    td.line([P(cx,ty-4),P(cx+lean*0.8,ty-h_*0.8)],fill=LIGHT+(255,),width=S*3)
for sgn,(dx,h_,wd,ln) in [(sg,v) for v in ((40,50,32,30),(20,70,32,14),(58,26,26,22)) for sg in (-1,1)]:
    lock(AX+sgn*dx,h_,wd,sgn*ln)
lock(AX,80,34,0)
# bigger tie: scrunchie with highlight and a darker lower lip
td.ellipse([P(AX-52,ty-14),P(AX+52,ty+22)],fill=(96,112,34,255),outline=(56,48,18,255),width=S*4)
td.ellipse([P(AX-46,ty-11),P(AX+46,ty+10)],fill=(121,140,46,255))
td.arc([P(AX-40,ty-9),P(AX+40,ty+6)],200,340,fill=(172,188,76,255),width=S*4)
td.arc([P(AX-46,ty-2),P(AX+46,ty+18)],20,160,fill=(64,70,22,255),width=S*3)
T=T.resize((W,H),Image.LANCZOS)
res=im.copy(); res.alpha_composite(T)
# clip below the cropped nape: keep texture bottom identical to the neck stub (stub copied from the original)
orig=np.asarray(src).astype(np.uint8); stub=Image.fromarray(orig,'RGBA').crop((0,373,W,H))
rs=np.asarray(res).copy(); rs[373:]=0; res=Image.fromarray(rs,'RGBA'); res.alpha_composite(stub,(0,373))
res.save('fback_new.png')
c=Image.new('RGBA',(W*2+20,H),(126,150,112,255)); c.alpha_composite(src,(0,0)); c.alpha_composite(res,(W+20,0)); c.save('fback_cmp.png')
