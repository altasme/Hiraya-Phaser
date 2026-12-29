import sys; sys.path.insert(0,'.')
from npclib import *
ROW={'front':0,'back':1,'side':2}
TINTS={
'scout':dict(skin=(214,148,100),hair=(44,38,40),top=(62,120,64),pants=(96,104,56)),
'angler':dict(skin=(196,130,90),hair=(190,92,40),top=(110,140,166),pants=(170,150,100),shoes=(150,110,70)),
'prospector':dict(skin=(150,98,64),hair=(44,38,40),top=(178,112,40),pants=(70,70,76),shoes=(52,58,74)),
'warden':dict(skin=(238,188,146),hair=(150,150,156),top=(128,48,56),pants=(60,50,60),shoes=(50,44,44)),
}
SEED={'front':(130,133),'back':(61,133),'side':(90,155)}
def glove_mask(view,box,b0):
    # mask of glove-brown pixels in the plain base cell inside box
    x0,y0,x1,y1=box; a=np.array(b0).astype(int); m=np.zeros(a.shape[:2],bool)
    r,g,bl=a[...,0],a[...,1],a[...,2]
    sel=(a[...,3]>0)&(r>60)&(r<140)&(g>30)&(g<90)&(bl>20)&(bl<70)&(r-bl>35)
    m[y0:y1,x0:x1]=sel[y0:y1,x0:x1]
    return m
def repaste(canvas_im,b0,mask):
    # put original (base) glove pixels back on top
    arr=np.array(canvas_im); o=np.array(b0)
    arr[mask]=o[mask]; return Image.fromarray(arr)
def hands(view):
    return {'front':(116,114,146,152),'back':(52,114,82,152),'side':(76,136,106,172)}[view]

# ---------- generic draw bits
def straw_lines(c,pts_list,col):
    for p in pts_list: c.line(p,col,1.0)

def scout(view,b0):
    c=C(b0); green=(70,114,58); band=(104,62,36)
    if view=='front':
        c.poly([(66,35),(64,24),(70,14),(82,8),(95,5),(108,8),(120,14),(126,24),(124,35)],green,smooth=False)
        c.line([(95,8),(95,22)],shade(green,0.7),1.2)
        c.poly([(66,35),(124,35),(124,28),(66,28)],band,ow=1.2)
        # feather behind brim, right side
        c.poly([(114,30),(120,16),(132,6),(148,2),(146,14),(138,26),(126,34)],(214,84,52),ow=1.6)
        c.line([(118,28),(134,12),(146,5)],(250,200,150),1.0)
        c.ell(95,38,40,7.5,green,ow=1.8)
        c.ell(95,37,35,5,shade(green,1.12),ow=0,grad=False)
        # satchel
        sat=(166,114,60)
        c.poly([(103,124),(129,124),(131,156),(101,156)],sat,ow=1.8)
        c.poly([(103,124),(129,124),(130,138),(102,138)],shade(sat,0.82),ow=1.2)
        c.ell(116,139,3,3,(226,180,72),ow=1.2)
        c.line([(104,126),(88,98)],(110,70,44),3.0) # extra strap
    elif view=='back':
        c.poly([(66,35),(64,24),(70,14),(82,8),(95,5),(108,8),(120,14),(126,24),(124,35)],green)
        c.poly([(66,35),(124,35),(124,28),(66,28)],band,ow=1.2)
        c.poly([(114,30),(120,16),(132,6),(148,2),(146,14),(138,26),(126,34)],(214,84,52),ow=1.6)
        c.line([(118,28),(134,12),(146,5)],(250,200,150),1.0)
        c.ell(95,38,40,7.5,green,ow=1.8)
        c.ell(95,37,35,5,shade(green,1.12),ow=0,grad=False)
        sat=(166,114,60)
        c.poly([(62,124),(90,124),(92,158),(60,158)],sat,ow=1.8)
        c.poly([(62,124),(90,124),(91,140),(61,140)],shade(sat,0.82),ow=1.2)
        c.ell(76,141,3,3,(226,180,72),ow=1.2)
    else:
        c.poly([(76,44),(73,30),(81,17),(98,9),(114,11),(124,20),(129,34),(127,46)],green)
        c.poly([(76,44),(127,46),(128,37),(75,36)],band,ow=1.2)
        c.poly([(120,36),(130,24),(146,14),(162,12),(156,22),(144,32),(128,42)],(214,84,52),ow=1.6)
        c.line([(126,34),(142,22),(158,14)],(250,200,150),1.0)
        c.ell(100,43,38,6.5,green,ow=1.8)
        c.ell(100,42,32,3.8,shade(green,1.12),ow=0,grad=False)
        sat=(166,114,60)
        c.poly([(100,120),(124,120),(126,156),(98,156)],sat,ow=1.8)
        c.poly([(100,120),(124,120),(125,137),(99,137)],shade(sat,0.82),ow=1.2)
        c.ell(112,138,3,3,(226,180,72),ow=1.2)
    c.restore(SEED[view])
    return c.done()

def angler(view,b0):
    c=C(b0); straw=(226,192,108); sd=(176,138,64); band=(150,70,52)
    def hat(cx,cy_brim,rx,ry,crown):
        c.poly(crown,straw)
        c.poly([(crown[0][0],crown[0][1]),(crown[-1][0],crown[-1][1]),(crown[-1][0],crown[-1][1]-6),(crown[0][0],crown[0][1]-6)],band,ow=1.2)
        c.ell(cx,cy_brim,rx,ry,straw,ow=1.8)
        # weave
        for i in range(-int(rx*0.8),int(rx*0.8)+1,7):
            c.line([(cx+i,cy_brim-ry*0.6),(cx+i*1.15,cy_brim+ry*0.55)],sd,0.9)
        c.ell(cx,cy_brim-1,rx*0.55,ry*0.45,shade(straw,1.1),ow=0,grad=False)
    if view=='front':
        hat(95,35,50,9.5,[(70,33),(70,22),(78,13),(95,10),(112,13),(120,22),(120,33)])
        # creel basket at hip (replaces pouch)
        bk=(206,166,92)
        c.poly([(104,124),(128,124),(132,156),(100,156)],bk,ow=1.8)
        for y in range(129,156,6): c.line([(103,y),(130,y)],(150,112,52),0.9)
        for x in range(108,128,6): c.line([(x,125),(x+(x-116)*0.2,155)],(150,112,52),0.9)
        c.poly([(110,122),(122,122),(118,114),(112,114)],(60,150,150),ow=1.2) # fish tail
        # rod in left hand (viewer right)
        c.line(curve((131,142),(174,4),(-6,4)),(96,60,34),3.0); c.line([(174,4),(178,34)],(236,236,230),0.8); c.ell(178,38,2.5,2.5,(220,60,50),ow=1.0)
    elif view=='back':
        hat(95,35,50,9.5,[(70,33),(70,22),(78,13),(95,10),(112,13),(120,22),(120,33)])
        bk=(206,166,92)
        c.poly([(62,124),(90,124),(92,158),(58,158)],bk,ow=1.8)
        for y in range(129,158,6): c.line([(61,y),(91,y)],(150,112,52),0.9)
        c.poly([(70,122),(82,122),(78,114),(72,114)],(60,150,150),ow=1.2)
        c.line(curve((61,142),(18,4),(6,4)),(96,60,34),3.0)
    else:
        hat(102,38,48,9,[(80,40),(80,27),(90,17),(104,14),(118,18),(126,28),(126,40)])
        bk=(206,166,92)
        c.poly([(102,120),(126,120),(128,156),(98,156)],bk,ow=1.8)
        for y in range(125,156,6): c.line([(101,y),(127,y)],(150,112,52),0.9)
        c.line(curve((91,152),(34,14),(-10,2)),(96,60,34),3.0); c.line([(34,14),(31,44)],(236,236,230),0.8); c.ell(31,48,2.5,2.5,(220,60,50),ow=1.0)
    c.restore(SEED[view])
    return c.done()

def prospector(view,b0):
    c=C(b0); yel=(238,194,40); metal=(150,156,166); wood=(120,76,40)
    def helmet(front=True,side=False):
        pass
    if view=='front':
        c.poly([(63,40),(62,28),(70,16),(84,9),(95,7),(106,9),(120,16),(128,28),(127,40)],yel)
        c.poly([(91,8),(99,8),(99,36),(91,36)],shade(yel,1.12),ow=0,grad=False)
        c.poly([(60,44),(130,44),(128,37),(62,37)],shade(yel,0.86),ow=1.6)
        c.glow(95,24,16,(255,240,150),70)
        c.ell(95,24,8,8,(70,72,78),ow=1.4); c.ell(95,24,5.2,5.2,(255,244,170),ow=0,grad=False); c.ell(94,22.5,2,2,(255,255,235),ow=0,grad=False)
        # soot smudges
        for (x,y) in ((84,66),(106,67)): c.glow(x,y,4,(60,48,44),70)
        # pick (left hand viewer right)
        c.poly([(128,170),(132,170),(133,96),(127,96)],wood,ow=1.6)
        c.poly([(110,98),(120,90),(131,88),(142,90),(152,98),(146,98),(131,95),(116,100)],metal,ow=1.6)
        c.line([(113,98),(131,91),(149,97)],(210,216,224),1.0)
    elif view=='back':
        c.poly([(63,40),(62,28),(70,16),(84,9),(95,7),(106,9),(120,16),(128,28),(127,40)],yel)
        c.poly([(91,8),(99,8),(99,36),(91,36)],shade(yel,1.12),ow=0,grad=False)
        c.poly([(60,44),(130,44),(128,37),(62,37)],shade(yel,0.86),ow=1.6)
        c.line([(66,40),(125,40)],(60,56,56),1.4)
        c.poly([(60,170),(64,170),(65,96),(59,96)],wood,ow=1.6)
        c.poly([(42,98),(52,90),(63,88),(74,90),(84,98),(78,98),(63,95),(48,100)],metal,ow=1.6)
        c.line([(45,98),(63,91),(81,97)],(210,216,224),1.0)
    else:
        c.poly([(70,46),(68,32),(76,18),(92,10),(108,10),(122,16),(130,30),(130,46)],yel)
        c.poly([(54,48),(100,44),(130,46),(130,38),(100,36),(60,40)],shade(yel,0.86),ow=1.6)
        c.glow(66,34,14,(255,240,150),80)
        c.poly([(60,28),(70,28),(72,40),(60,40)],(70,72,78),ow=1.4); c.poly([(58,31),(63,31),(63,37),(58,37)],(255,244,170),ow=0,grad=False)
        c.poly([(87,192),(93,192),(93,100),(87,100)],wood,ow=1.6)
        c.poly([(62,106),(74,99),(90,96),(103,99),(108,106),(103,106),(90,103),(70,110)],metal,ow=1.6)
        c.line([(66,105),(90,98),(104,104)],(210,216,224),1.0)
        c.glow(78,66,4,(60,48,44),70)
    c.restore(SEED[view])
    return c.done()

def warden(view,b0):
    c=C(b0); coat=(128,48,56); trim=(220,170,76); fur=(208,208,214); wood=(118,80,48)
    def staff(x,top=96):
        c.poly([(x-2.5,262),(x+2.5,262),(x+2.5,top),(x-2.5,top)],wood,ow=1.6)
        c.poly([(x-5,top+3),(x+5,top+3),(x+3.5,top-5),(x-3.5,top-5)],trim,ow=1.4)
        c.glow(x,top-12,11,(170,240,240),60)
        c.ell(x,top-12,5.5,6,(150,230,230),ow=1.5); c.ell(x-1.5,top-14,1.8,1.8,(240,255,255),ow=0,grad=False)
    def skirt(x0,x1,hx0,hx1):
        c.poly([(x0+2,150),(x1-2,150),(x1+4,176),(hx1,214),(hx0,214),(x0-4,176)],coat,ow=1.8)
        c.poly([(hx0,214),(hx1,214),(hx1,207),(hx0,207)],trim,ow=1.0,hi=1.0,lo=0.9)
        c.restore_rect(60,144,130,156)
    if view=='front':
        skirt(66,125,56,135)
        staff(133)
        c.line([(95,152),(95,213)],shade(coat,0.55),1.4)
        for y in (162,178,194): c.ell(91,y,2,2,trim,ow=1.0)
        # white goatee + long moustache (cheeks stay bare)
        c.poly([(84,74),(95,77),(106,74),(105,84),(95,100),(85,84)],fur,hi=1.1,lo=0.82,ow=1.5,smooth=True)
        for (p,q) in (((92,80),(94,95)),((98,80),(96,95)),((88,78),(90,88)),((102,78),(100,88))): c.line([p,q],(168,168,178),0.9)
        c.poly([(77,66),(86,69),(95,68),(104,69),(113,66),(117,72),(108,74),(95,72),(82,74),(74,72)],shade(fur,1.04),ow=1.4,smooth=True)
        c.poly([(80,47),(84,42),(94,40),(101,44),(99,49),(90,46)],(180,180,188),ow=1.1)
        c.poly([(110,44),(116,40),(125,42),(128,47),(120,46),(110,49)],(180,180,188),ow=1.1)
        c.line([(78,60),(82,63)],(184,126,88),0.8); c.line([(123,60),(119,63)],(184,126,88),0.8)
    elif view=='back':
        skirt(66,125,56,135)
        staff(58)
        c.line([(95,152),(95,213)],shade(coat,0.55),1.4)
    else:
        skirt(76,114,64,130)
        staff(90)
        c.poly([(74,76),(82,78),(90,76),(98,76),(98,84),(92,94),(84,92),(76,84)],fur,hi=1.1,lo=0.82,ow=1.5,smooth=True)
        for (p,q) in (((82,80),(86,90)),((90,80),(92,92))): c.line([p,q],(168,168,178),0.9)
        c.poly([(70,69),(82,71),(94,74),(86,78),(74,77),(69,74)],shade(fur,1.04),ow=1.2,smooth=True)
        c.poly([(76,52),(82,49),(92,51),(92,56),(80,56)],(180,180,188),ow=1.1)
    c.restore(SEED[view])
    return c.done()
BUILD={'scout':scout,'angler':angler,'prospector':prospector,'warden':warden}
def render(name,view):
    b=base(TINTS[name]); b0=cell(b,ROW[view]); img=BUILD[name](view,b0)
    return img
if __name__=='__main__':
    names=sys.argv[1:] or list(BUILD)
    for n in names:
        row=Image.new('RGBA',(192*3,288),(120,150,120,255))
        for i,v in enumerate(('front','side','back')): row.alpha_composite(render(n,v),(i*192,0))
        row.resize((192*3*2,576),Image.NEAREST).save(f'v_{n}.png')
