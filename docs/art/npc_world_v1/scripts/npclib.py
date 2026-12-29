import sys, json, numpy as np
sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/tv6/tools/art')
from tamer_layers_compose import compose_eng
from PIL import Image, ImageDraw, ImageFilter
S=4; W,H=192,288
OUT=(44,24,20)
def base(tints):
    return compose_eng('base','male',tints,suffix='_x2')
def cell(sheet,row): return sheet.crop((0,row*288,192,row*288+288))
class C:
    def __init__(self,im):
        self.b0=im.convert('RGBA')
        self.im=im.resize((W*S,H*S),Image.NEAREST).convert('RGBA')
    def restore(self,seed):
        import cv2
        a=np.array(self.b0).astype(int); r,g,bl=a[...,0],a[...,1],a[...,2]
        sel=((a[...,3]>0)&(r>60)&(r<140)&(g>30)&(g<90)&(bl>20)&(bl<70)&(r-bl>35)).astype(np.uint8)
        n,lab=cv2.connectedComponents(sel,connectivity=4)
        l=lab[seed[1],seed[0]]
        if l==0: print('seed miss',seed); return
        m=(lab==l).astype(np.uint8); m=cv2.dilate(m,np.ones((3,3),np.uint8))&(a[...,3]>0).astype(np.uint8)
        # print('glove comp px',int(m.sum()))
        M=Image.fromarray(m*255).resize((W*S,H*S),Image.NEAREST)
        up=self.b0.resize((W*S,H*S),Image.NEAREST)
        self.im.paste(up,(0,0),M)
    def restore_rect(self,x0,y0,x1,y1):
        a=np.array(self.b0)[...,3]>0; m=np.zeros(a.shape,np.uint8); m[y0:y1,x0:x1]=a[y0:y1,x0:x1]
        M=Image.fromarray(m*255).resize((W*S,H*S),Image.NEAREST); self.im.paste(self.b0.resize((W*S,H*S),Image.NEAREST),(0,0),M)
    def done(self):
        return self.im.resize((W,H),Image.BOX)
    def _layer(self,mask,fill_fn):
        col=Image.new('RGBA',self.im.size,(0,0,0,0)); col.paste(fill_fn,(0,0),mask); self.im.alpha_composite(col)
    def poly(self,pts,fill,hi=1.12,lo=0.80,out=OUT,ow=1.8,grad=True,smooth=False):
        P=[(x*S,y*S) for x,y in pts]
        m=Image.new('L',self.im.size,0); d=ImageDraw.Draw(m)
        if smooth: P=chaikin(P,3)
        d.polygon(P,fill=255)
        k=int(ow*S)*2+1
        dil=m.filter(ImageFilter.MaxFilter(k)) if ow>0 else m
        if ow>0:
            ol=Image.new('RGBA',self.im.size,out+(255,)); self.im.paste(ol,(0,0),ImageChops_sub(dil,m))
        ys=[p[1] for p in P]; y0,y1=min(ys),max(ys)
        g=Image.new('RGBA',self.im.size,fill+(255,))
        if grad:
            arr=np.zeros((self.im.size[1],self.im.size[0],3),np.float32)
            t=np.clip((np.arange(self.im.size[1])-y0)/max(1,(y1-y0)),0,1)[:,None]
            f=np.array(fill,np.float32)
            colr=(f*hi)*(1-t)[...,None]+(f*lo)*t[...,None]
            arr[:]=colr
            g=Image.fromarray(np.clip(arr,0,255).astype(np.uint8),'RGB').convert('RGBA')
        self.im.paste(g,(0,0),m)
        return m
    def line(self,pts,col,w=1.5):
        d=ImageDraw.Draw(self.im); P=[(x*S,y*S) for x,y in pts]; d.line(P,fill=col+(255,),width=int(w*S),joint='curve')
        r=w*S/2
        for x,y in (P[0],P[-1]): d.ellipse([x-r,y-r,x+r,y+r],fill=col+(255,))
    def ell(self,cx,cy,rx,ry,fill,out=OUT,ow=1.8,hi=1.12,lo=0.8,grad=True):
        pts=[(cx+rx*np.cos(a),cy+ry*np.sin(a)) for a in np.linspace(0,2*np.pi,48,endpoint=False)]
        return self.poly(pts,fill,hi,lo,out,ow,grad)
    def glow(self,cx,cy,r,col,a=90):
        g=Image.new('RGBA',self.im.size,(0,0,0,0)); d=ImageDraw.Draw(g)
        d.ellipse([(cx-r)*S,(cy-r)*S,(cx+r)*S,(cy+r)*S],fill=col+(a,)); g=g.filter(ImageFilter.GaussianBlur(r*S*0.35)); self.im.alpha_composite(g)
def ImageChops_sub(a,b):
    from PIL import ImageChops; return ImageChops.subtract(a,b)
def chaikin(P,n):
    for _ in range(n):
        Q=[]
        for i in range(len(P)):
            a=P[i]; b=P[(i+1)%len(P)]
            Q.append((0.75*a[0]+0.25*b[0],0.75*a[1]+0.25*b[1])); Q.append((0.25*a[0]+0.75*b[0],0.25*a[1]+0.75*b[1]))
        P=Q
    return P
def shade(c,f): return tuple(int(max(0,min(255,v*f))) for v in c)
def repaste_mask(canvas_before, after, mask_img):  # not used
    pass

def curve(p0,p1,bend=(0,0),n=12):
    return [(p0[0]+(p1[0]-p0[0])*t+bend[0]*4*t*(1-t),p0[1]+(p1[1]-p0[1])*t+bend[1]*4*t*(1-t)) for t in np.linspace(0,1,n)]
