from PIL import Image, ImageDraw, ImageFont, ImageFilter
S=3
F='/usr/share/fonts/truetype/dejavu/'
def f(sz,b=False,serif=False,i=False):
    n=('DejaVuSerif' if serif else 'DejaVuSans')+('-Bold' if b else '')+'.ttf'
    if serif and not b: n='DejaVuSerif.ttf'
    return ImageFont.truetype(F+n,int(sz*S))
base=Image.open('../battle844.png').convert('RGB')
COL={'Physical':(150,140,120),'Skill':(120,190,70),'Defence':(120,130,150),'Special':(230,180,60)}
EL={'Flora':(110,200,70),'Venom':(160,90,200),'Terra':(170,120,60)}
CARDS=[('Leaf Dart','Physical','Flora',1,'Hits front enemy','—'),
('Fang Venom','Skill','Venom',2,'Poisons one enemy','—'),
('Iron Guard','Defence','Terra',2,'Guards all allies','—'),
('Verdant Tempest','Special','Flora',5,'Hits all enemies · Heals team','CD 3'),
('Wait','Wait',None,0,'Keep your AP','—')]
def canvas():
    im=base.resize((844*S,390*S),Image.LANCZOS); d=ImageDraw.Draw(im)
    d.rectangle([0,236*S,844*S,390*S],fill=(29,26,20)); d.line([0,235*S,844*S,235*S],fill=(150,130,50),width=2*S)
    return im
def txt(d,xy,s,font,fill,anchor='la'): d.text((xy[0]*S,xy[1]*S),s,font=font,fill=fill,anchor=anchor)
def rr(d,b,r,**k): d.rounded_rectangle([b[0]*S,b[1]*S,b[2]*S,b[3]*S],radius=r*S,**k)
def art(d,b,el,kind):
    c=EL.get(el,(120,120,120)); 
    for y in range(int(b[1]*S),int(b[3]*S)):
        t=(y-b[1]*S)/((b[3]-b[1])*S); d.line([b[0]*S,y,b[2]*S,y],fill=tuple(int(v*(0.45+0.4*(1-t))) for v in c))
    cx,cy=(b[0]+b[2])/2*S,(b[1]+b[3])/2*S; d.ellipse([cx-9*S,cy-9*S,cx+9*S,cy+9*S],outline=(255,255,255,120),width=S)
    txt(d,((b[0]+b[2])/2,(b[1]+b[3])/2),'ART',f(7,True),(255,255,255),'mm')
def ap(d,y,n=5,r=6,x0=None):
    txt(d,(318,y),'AP',f(10,False,True),(190,170,110),'rm')
    for i in range(6):
        cx=360+i*24; d.ellipse([(cx-r)*S,(y-r)*S,(cx+r)*S,(y+r)*S],fill=(250,210,60) if i<n else (50,45,35),outline=(110,90,30),width=S)
def card_A(d,x,y,w,h,c,sel=False,badge=None):
    nm,ty,el,cost,eff,cd=c; col=COL.get(ty,(200,190,170))
    rr(d,(x,y,x+w,y+h),6,fill=(36,33,27),outline=col if ty!='Wait' else (230,220,200),width=2*S)
    # cost
    d.ellipse([(x+4)*S,(y+4)*S,(x+22)*S,(y+22)*S],fill=(30,26,18),outline=(250,210,60),width=2*S); txt(d,(x+13,y+13),str(cost),f(10,True,True),(250,210,60),'mm')
    # type tag + element dot
    if ty!='Wait':
        rr(d,(x+25,y+6,x+w-5,y+19),3,fill=tuple(int(v*0.55) for v in col)); txt(d,(x+25+(w-30)/2-0,y+12.5),ty,f(7.5,True),(245,240,225),'mm')
    nmf=f(9.5,True,True)
    txt(d,(x+w/2,y+31),nm,nmf if d.textlength(nm,font=nmf)/S<w-6 else f(8.2,True,True),(240,230,205),'mm')
    art(d,(x+6,y+41,x+w-6,y+81),el,ty)
    if el: d.ellipse([(x+w-17)*S,(y+44)*S,(x+w-9)*S,(y+52)*S],fill=EL[el],outline=(20,20,20),width=S)
    # effect line (2 lines)
    words=eff.split(' · '); lines=[]; 
    for wd in words: lines.append(wd)
    yy=y+89
    for ln in lines[:2]:
        txt(d,(x+w/2,yy),ln,f(7.6,True),(250,225,140),'mm'); yy+=10
    if cd!='—': txt(d,(x+w/2,y+h-8),'Cooldown 3',f(7,False),(200,185,150),'mm')
    if badge: 
        c2=(90,200,90) if badge=='Strong' else (200,90,80); rr(d,(x+w/2-24,y-7,x+w/2+24,y+6),6,fill=c2,outline=(15,15,15),width=S); txt(d,(x+w/2,y-0.5),badge,f(8,True),(15,15,15),'mm')
def card_B(d,x,y,w,h,c,sel=False):
    nm,ty,el,cost,eff,cd=c; col=COL.get(ty,(200,190,170))
    yo=-10 if sel else 0
    rr(d,(x,y+yo,x+w,y+h+yo),6,fill=(36,33,27),outline=(255,240,170) if sel else (col if ty!='Wait' else (230,220,200)),width=(3 if sel else 2)*S)
    y=y+yo
    d.ellipse([(x+4)*S,(y+4)*S,(x+22)*S,(y+22)*S],fill=(30,26,18),outline=(250,210,60),width=2*S); txt(d,(x+13,y+13),str(cost),f(10,True,True),(250,210,60),'mm')
    if ty!='Wait': rr(d,(x+25,y+6,x+w-5,y+19),3,fill=tuple(int(v*0.55) for v in col)); txt(d,(x+25+(w-30)/2,y+12.5),ty,f(7.2,True),(245,240,225),'mm')
    nmf=f(9.5,True,True); txt(d,(x+w/2,y+31),nm,nmf if d.textlength(nm,font=nmf)/S<w-6 else f(7.6,True,True),(240,230,205),'mm')
    art(d,(x+6,y+41,x+w-6,y+h-8),el,ty)
    if el: d.ellipse([(x+w-17)*S,(y+44)*S,(x+w-9)*S,(y+52)*S],fill=EL[el],outline=(20,20,20),width=S)
def title(im,s):
    d=ImageDraw.Draw(im); rr(d,(8,8,8+len(s)*6.3+14,28),4,fill=(0,0,0)); txt(d,(15,18),s,f(9,True),(255,255,255),'lm')
# ---- Option A
A=canvas(); d=ImageDraw.Draw(A); ap(d,247,5,6)
w,h,g=88,130,8; x0=(844-(5*w+4*g))/2
for i,c in enumerate(CARDS): card_A(d,x0+i*(w+g),255,w,h,c,badge=('Strong' if i==3 else None))
title(A,'OPTION A: slightly taller card (130 px) with one effect line; 88 x 130 touch target')
d.line([0,0,0,0]); 
# annotate Strong badge
txt(d,(844-8,242),'"Strong"/"Resisted" badge appears on the card once a target is picked',f(7.5,False,False,True),(200,190,140),'rm')
A.resize((844*2,390*2),Image.LANCZOS).save('optionA_taller_card_844x390.png'); A.resize((844,390),Image.LANCZOS).save('optionA_1x.png')
# ---- Option B
B=canvas(); d=ImageDraw.Draw(B); ap(d,259,5,8)
w,h,g=76,105,12; x0=(844-(5*w+4*g))/2
for i,c in enumerate(CARDS): card_B(d,x0+i*(w+g),272,w,h,c,sel=(i==3))
# long-press panel above card 3 (index 3)
cx=x0+3*(w+g)+w/2; px0,px1,py0,py1=cx-170,cx+170,92,252
sh=Image.new('RGBA',B.size,(0,0,0,0)); sd=ImageDraw.Draw(sh); rr(sd,(px0+3,py0+4,px1+3,py1+4),8,fill=(0,0,0,150)); B=Image.alpha_composite(B.convert('RGBA'),sh.filter(ImageFilter.GaussianBlur(6*S))).convert('RGB'); d=ImageDraw.Draw(B)
rr(d,(px0,py0,px1,py1),8,fill=(34,31,25),outline=(255,240,170),width=2*S)
d.polygon([((cx-9)*S,py1*S),((cx+9)*S,py1*S),(cx*S,(py1+9)*S)],fill=(255,240,170)); d.polygon([((cx-7)*S,(py1-1)*S),((cx+7)*S,(py1-1)*S),(cx*S,(py1+6)*S)],fill=(34,31,25))
txt(d,(px0+12,py0+14),'VERDANT TEMPEST',f(12,True,True),(250,225,140),'lm'); txt(d,(px1-12,py0+14),'5 AP',f(11,True,True),(250,210,60),'rm')
txt(d,(px0+12,py0+31),'Special  ·  Flora  ·  Cooldown 3 turns',f(8.5,False),(190,180,150),'lm')
for i,l in enumerate(['A storm of leaves tears through every enemy,','then a gentle bloom mends the whole team.']): txt(d,(px0+12,py0+52+i*13),l,f(9),(235,228,205),'lm')
xx=px0+12
for t,cc in (('Hits all enemies',(160,70,60)),('Heals team',(70,140,70))):
    wd=d.textlength(t,font=f(8,True))/S+14; rr(d,(xx,py0+88,xx+wd,py0+104),7,fill=cc); txt(d,(xx+wd/2,py0+96),t,f(8,True),(255,255,255),'mm'); xx+=wd+6
txt(d,(px0+12,py0+122),'Pick a target to see  Strong  or  Resisted.',f(8.5,False,False,True),(200,190,150),'lm')
txt(d,(px0+12,py0+140),'Hold a card to read it  ·  tap to play',f(8,False),(150,142,120),'lm')
title(B,'OPTION B: current-size card (76 x 105), long-press panel with the full text')
B.resize((844*2,390*2),Image.LANCZOS).save('optionB_longpress_844x390.png'); B.resize((844,390),Image.LANCZOS).save('optionB_1x.png')
# compare
cmp=Image.new('RGB',(844,390*2+8),(0,0,0)); cmp.paste(Image.open('optionA_1x.png'),(0,0)); cmp.paste(Image.open('optionB_1x.png'),(0,398)); cmp.save('compare_A_B_844x390.png')
