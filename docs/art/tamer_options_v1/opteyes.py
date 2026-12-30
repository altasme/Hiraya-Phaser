import numpy as np
from PIL import Image, ImageDraw, ImageChops, ImageFilter
S=4
DK=(46,26,20)
def tint(c,f): return tuple(int(max(0,min(255,v*f))) for v in c)
def cover(fr,cx,cy,rx,ry,skin):
    big=fr.resize((192*S,288*S),Image.NEAREST); d=ImageDraw.Draw(big)
    d.ellipse([(cx-rx)*S,(cy-ry)*S,(cx+rx)*S,(cy+ry)*S],fill=skin+(255,))
    return big
def eye_layer(style,iris,flip=False,side=False):
    W=H=40*S; L=Image.new('RGBA',(W,H),(0,0,0,0)); cx=cy=20*S
    def P(pts): return [(cx+x*S,cy+y*S) for x,y in pts]
    if style=='almond':
        almond=[(-7.4,0.8),(-5.0,-3.0),(-1.5,-5.0),(2.5,-5.0),(5.8,-3.3),(7.8,-0.2),(5,2.6),(1,4.4),(-3.4,3.8)]
        ic=(0.9,0.3); irx,iry=4.3,4.8
    elif style=='wide':
        almond=[(-6.8,0.5),(-5.5,-3.6),(-2.5,-6.2),(1.5,-6.7),(5,-5.2),(7,-1.5),(6.2,2.8),(3,5.8),(-1,6.4),(-4.6,4.6)]
        ic=(0.4,0.1); irx,iry=4.6,5.4
    m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon(P(almond),fill=255)
    sc=Image.new('RGBA',(W,H),(250,248,244,255)); L.paste(sc,(0,0),m)
    ir=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(ir)
    d.ellipse([cx+(ic[0]-irx)*S,cy+(ic[1]-iry)*S,cx+(ic[0]+irx)*S,cy+(ic[1]+iry)*S],fill=iris+(255,))
    d.ellipse([cx+(ic[0]-irx*0.62)*S,cy+(ic[1]-iry*0.55+0.5)*S,cx+(ic[0]+irx*0.62)*S,cy+(ic[1]+iry*0.7)*S],fill=tint(iris,0.8)+(255,))
    d.ellipse([cx+(ic[0]-irx*0.3)*S,cy+(ic[1]-iry*0.2)*S,cx+(ic[0]+irx*0.3)*S,cy+(ic[1]+iry*0.3)*S],fill=(24,14,12,255))
    # lower light
    ir2=Image.new('RGBA',(W,H),(0,0,0,0)); ir2.paste(ir,(0,0),m); L.alpha_composite(ir2)
    d=ImageDraw.Draw(L)
    # outline of almond + thick upper lid
    d.line(P(almond+[almond[0]]),fill=DK+(255,),width=int(0.9*S),joint='curve')
    top=P(almond[0:6]); d.line(top,fill=DK+(255,),width=int((2.0 if style=='almond' else 1.7)*S),joint='curve')
    ox,oy=almond[0] if not flip else almond[5]
    # lash flick at outer corner
    fx=-1 if True else 1
    d.line(P([almond[0],(-8.4,-0.6)]),fill=DK+(255,),width=int(1.4*S))
    # highlights
    hx,hy=(ic[0]-irx*0.35),(ic[1]-iry*0.4)
    d.ellipse([cx+(hx-1.1)*S,cy+(hy-1.1)*S,cx+(hx+1.1)*S,cy+(hy+1.1)*S],fill=(255,255,255,255))
    if style=='wide': d.ellipse([cx+(ic[0]+irx*0.25)*S,cy+(ic[1]+iry*0.35)*S,cx+(ic[0]+irx*0.25+1.4)*S,cy+(ic[1]+iry*0.35+1.4)*S],fill=(255,255,255,235))
    if flip: L=L.transpose(Image.FLIP_LEFT_RIGHT)
    return L
def apply_eyes(fr,style,iris,view,gender,skin):
    if style=='round': return fr
    if view=='front':
        cs=[(84.5,59.5,False),(106.5,59.5,True)]; rx,ry=8.8,9.8
    elif view=='side':
        cs=[((84.0 if gender=='male' else 85.0),(67.5 if gender=='male' else 70.8),False)]; rx,ry=6.3,8.8
    else: return fr
    big=fr.resize((192*S,288*S),Image.NEAREST); d=ImageDraw.Draw(big)
    for cx,cy,fl in cs: d.ellipse([(cx-rx)*S,(cy-ry)*S,(cx+rx)*S,(cy+ry)*S],fill=skin+(255,))
    for cx,cy,fl in cs:
        L=eye_layer(style,iris,flip=fl)
        if view=='side': L=L.resize((int(L.width*0.72),L.height))
        big.alpha_composite(L,(int(cx*S-L.width/2),int(cy*S-L.height/2)))
    return big.resize((192,288),Image.BOX)
