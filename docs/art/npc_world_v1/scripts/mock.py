import sys; sys.path.insert(0,'.')
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
from npcs import render, TINTS, base, cell, ROW
CAP='/tmp/claude-0/s/831887272466/scratchpad/tv6/docs/art/captures/'
Z=0.70  # x2 frame -> in-game camera zoom 1.4 of the x1 sprite
def sprite(img):
    return img.resize((int(192*Z),int(288*Z)),Image.LANCZOS)
def place(canvas,sp,fx,fy):
    # shadow
    sh=Image.new('RGBA',canvas.size,(0,0,0,0)); d=ImageDraw.Draw(sh); d.ellipse([fx-34,fy-9,fx+34,fy+9],fill=(20,24,18,95)); sh=sh.filter(ImageFilter.GaussianBlur(3)); canvas.alpha_composite(sh)
    canvas.alpha_composite(sp,(int(fx-96*Z),int(fy-256*Z)))
def clean(im,boxes):
    a=np.array(im.convert('RGB')); m=np.zeros(a.shape[:2],np.uint8); out=a.copy()
    inp=[b for b in boxes if len(b)==4]
    for (x0,y0,x1,y1) in inp: m[y0:y1,x0:x1]=255
    if inp: out=cv2.inpaint(a,m,5,cv2.INPAINT_TELEA)
    for b in boxes:
        if len(b)==6:
            x0,y0,x1,y1,dx,dy=b
            patch=a[y0+dy:y1+dy,x0+dx:x1+dx].astype(np.float32)
            fm=np.zeros((y1-y0,x1-x0),np.float32); fm[6:-6,6:-6]=1; fm=cv2.GaussianBlur(fm,(0,0),3)[...,None]
            out[y0:y1,x0:x1]=(patch*fm+out[y0:y1,x0:x1]*(1-fm)).astype(np.uint8)
    return Image.fromarray(out).convert('RGBA')
tam_cell=lambda v: cell(base({}),ROW[v])
CFG={
 'scout':dict(cap='world_west_lane_1920x1080.png',clean=[(918,370,1002,552),(1840,840,1920,1030)],tam=(960,544),npc=(1180,640),crop=(560,260),
              view='front'),
 'angler':dict(cap='world_river_east_1920x1080.png',clean=[(918,370,1002,552)],tam=(960,544),npc=(800,600),crop=(480,260),view='front'),
 'prospector':dict(cap='world_cave_gate_1920x1080.png',clean=[(906,156,1014,204),(906,200,1014,356,330,0),(918,370,1002,552,320,0),(1380,548,1504,740,-340,0)],tam=(960,544),npc=(1440,736),crop=(640,140),view='front'),
 'warden':dict(cap='world_gate_open_1920x1080.png',clean=[(906,156,1014,204),(906,200,1014,356,330,0),(918,370,1002,552,320,0),(1380,548,1504,740,-340,0)],tam=(960,544),npc=(960,358),crop=(640,60),view='front'),
}
def mock(name):
    c=CFG[name]; bg=clean(Image.open(CAP+c['cap']),c['clean'])
    place(bg,sprite(tam_cell('front')),*c['tam'])
    if name=='prospector': place(bg,sprite(render('warden','front')),960,358)
    place(bg,sprite(render(name,c['view'])),*c['npc'])
    x0,y0=c['crop']; crop=bg.crop((x0,y0,x0+1280,y0+600)).convert('RGB')
    ph=crop.resize((844,396),Image.LANCZOS); ph.save(f'mock_{name}_phone.png'); ph.resize((1688,792),Image.NEAREST).save(f'mock_{name}_phone_x2.png')
    crop.save(f'mock_{name}_wide.png')
if __name__=='__main__':
    for n in (sys.argv[1:] or CFG): mock(n)
