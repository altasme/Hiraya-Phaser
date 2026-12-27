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
# 2. ponytail: tie on the midline near the dome top, tail falling down the centre
S=4; T=Image.new('RGBA',(W*S,H*S),(0,0,0,0)); td=ImageDraw.Draw(T)
def P(x,y): return (x*S,y*S)
ty=top(AX)+24; tip=352; n=60
def wprof(t): return 17+40*math.sin(math.pi*min(1,t*1.15))**0.8*(1-0.35*t)   # half width along the tail
ys=[ty+6+(tip-ty-6)*k/n for k in range(n+1)]; ws=[wprof(k/n)*(1-(k/n)**6) for k in range(n+1)]
sway=lambda t: 3.0*math.sin(t*2.4)   # slight S so it does not look stiff
Lp=[(AX-w+sway(k/n),y) for k,(w,y) in enumerate(zip(ws,ys))]; Rp=[(AX+w+sway(k/n),y) for k,(w,y) in enumerate(zip(ws,ys))]
poly=[P(*p) for p in Lp]+[P(*p) for p in reversed(Rp)]
td.polygon(poly,fill=HAIR+(255,))
random.seed(5)
for k in range(11):
    f=(k+0.5)/11*2-1   # -1..1 across the tail
    pts=[(AX+f*w*0.92+sway(i/n),y) for i,(w,y) in enumerate(zip(ws,ys)) if i<n-4]
    col=LIGHT if k%4==1 else ((98,40,21) if k%4==3 else (112,48,24))
    td.line([P(*p) for p in pts],fill=col+(255,),width=int(S*(2.4 if k%4==1 else 1.7)),joint='curve')
td.line([P(*p) for p in Lp]+[P(*p) for p in reversed(Rp)],fill=DARK+(255,),width=S*5,joint='curve')
# hair root puffing out above the tie: soft symmetric cap with two short tips (no thin spikes)
td.polygon([P(AX-26,ty+4),P(AX-30,ty-8),P(AX-16,ty-22),P(AX-5,ty-36),P(AX,ty-26),P(AX+5,ty-36),P(AX+16,ty-22),P(AX+30,ty-8),P(AX+26,ty+4)],fill=HAIR+(255,))
td.line([P(AX-26,ty+4),P(AX-30,ty-8),P(AX-16,ty-22),P(AX-5,ty-36),P(AX,ty-26),P(AX+5,ty-36),P(AX+16,ty-22),P(AX+30,ty-8),P(AX+26,ty+4)],fill=DARK+(255,),width=S*3,joint='curve')
# scrunchie hugging the root
td.ellipse([P(AX-33,ty-6),P(AX+33,ty+14)],fill=(111,128,40,255),outline=(60,52,20,255),width=S*3)
td.arc([P(AX-26,ty-3),P(AX+26,ty+9)],195,345,fill=(150,166,60,255),width=S*3)
T=T.resize((W,H),Image.LANCZOS)
res=im.copy(); res.alpha_composite(T)
# clip below the cropped nape: keep texture bottom identical to the neck stub (stub copied from the original)
orig=np.asarray(src).astype(np.uint8); stub=Image.fromarray(orig,'RGBA').crop((0,373,W,H))
rs=np.asarray(res).copy(); rs[373:]=0; res=Image.fromarray(rs,'RGBA'); res.alpha_composite(stub,(0,373))
res.save('fback_new.png')
c=Image.new('RGBA',(W*2+20,H),(126,150,112,255)); c.alpha_composite(src,(0,0)); c.alpha_composite(res,(W+20,0)); c.save('fback_cmp.png')
