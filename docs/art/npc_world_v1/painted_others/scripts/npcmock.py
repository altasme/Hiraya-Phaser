import sys; sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/npc')
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
from npcs import base, cell, ROW
Z=0.28
def sp(img): return img.resize((int(192*Z),int(288*Z)),Image.LANCZOS)
def place(c,s,fx,fy):
    sh=Image.new('RGBA',c.size,(0,0,0,0)); ImageDraw.Draw(sh).ellipse([fx-14,fy-4,fx+14,fy+4],fill=(20,24,18,90)); c.alpha_composite(sh.filter(ImageFilter.GaussianBlur(1.5))); c.alpha_composite(s,(int(fx-96*Z),int(fy-256*Z)))
def patch(path,ops):
    a=np.array(Image.open(path).convert('RGB')).astype(np.float32); src=a.copy()
    for (x0,y0,x1,y1,mode,arg) in ops:
        if mode=='shift': p=src[y0:y1,x0+arg:x1+arg]
        else: p=src[y0:y1,2*arg-x1:2*arg-x0][:, ::-1]
        w=np.zeros(a.shape[:2],np.float32); w[y0:y1,x0:x1]=1; w=cv2.GaussianBlur(w,(0,0),2.0)[...,None]
        full=a.copy(); full[y0:y1,x0:x1]=p
        a=a*(1-w)+full*w
    return Image.fromarray(a.clip(0,255).astype(np.uint8)).convert('RGBA')
def clean(path,rects):
    a=np.array(Image.open(path).convert('RGB')); m=np.zeros(a.shape[:2],np.uint8)
    for x0,y0,x1,y1 in rects: m[y0:y1,x0:x1]=255
    return Image.fromarray(cv2.inpaint(a,m,5,cv2.INPAINT_TELEA)).convert('RGBA')
TAM=lambda: cell(base({}),ROW['front']).convert('RGBA')
def fr(n): return Image.open(f'{n}_final_front_x2.png').convert('RGBA')
def save(bg,name):
    bg.convert('RGB').save(f'{name}_844x390.png'); bg.convert('RGB').resize((1688,780),Image.NEAREST).save(f'{name}_x2.png')
if __name__=='__main__':
    L='../live/'
    OPS=[(350,60,393,97,'mirror',402),(393,72,420,97,'shift',40),(350,97,414,164,'shift',190),(400,122,444,200,'shift',190),(550,220,620,324,'shift',-170)]
    g=patch(L+'phone_gate.jpg',OPS)
    place(g,sp(fr('warden')),381,152); place(g,sp(TAM()),421,196); save(g,'mock_warden_live')
    g=patch(L+'phone_gate.jpg',OPS)
    place(g,sp(fr('prospector')),583,314); place(g,sp(TAM()),421,196); save(g,'mock_prospector_live')
    s=clean(L+'phone_scout_marker.jpg',[(404,122,440,198),(398,200,444,278)])
    place(s,sp(TAM()),421,194); place(s,sp(fr('angler')),421,274); save(s,'mock_angler_live')
