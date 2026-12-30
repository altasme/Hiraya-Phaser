import sys; sys.path.insert(0,'.'); sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/tv6/tools/art')
from hairtx import *; from facial2 import *
from tamer_layers_compose import compose_eng
from PIL import ImageDraw, ImageFont
F=ImageFont.load_default(); BGC=(120,150,120,255)
sh=Image.open('m_iris_sheet.png'); sk=skinc(frame(sh,'front'),'front'); P=build()
def tile(fr,box,sc,t=None):
    c=Image.new('RGBA',(192,288),BGC); c.alpha_composite(fr); c=c.crop(box).resize((int((box[2]-box[0])*sc),int((box[3]-box[1])*sc)),Image.NEAREST)
    if t: ImageDraw.Draw(c).text((4,3),t,fill=(255,255,255),font=F)
    return c
def grid(rows,gap=6):
    h=sum(max(i.height for i in r) for r in rows)+gap*(len(rows)-1); w=max(sum(i.width for i in r)+gap*(len(r)-1) for r in rows)
    out=Image.new('RGBA',(w,h),(60,80,60,255)); y=0
    for r in rows:
        x=0
        for i in r: out.alpha_composite(i,(x,y)); x+=i.width+gap
        y+=max(i.height for i in r)+gap
    return out
RAMPS={'dark brown':((30,18,14),(124,82,60)),'black':((14,12,18),(84,80,96)),'auburn':((58,18,10),(176,86,44)),'blond':((100,70,34),(232,196,112))}
def hairfr(v,ramp):
    o=frame(sh,v); dk,lt=RAMPS[ramp]; return brows(swap_hair(o,v,'m_iris',sk=sk,dk=np.array(dk,float),lt=np.array(lt,float)),o,v)
def sheet_hair():
    rows=[[tile(frame(sh,v),(50,0,140,95),3,'current side-swept (live)' if v=='front' else None) for v in ('front','side','back')]]
    for rn in RAMPS: rows.append([tile(hairfr(v,rn),(50,0,140,95),3,('painted swept-back, '+rn) if v=='front' else None) for v in ('front','side','back')])
    return grid(rows)
def sheet_face():
    rows=[]
    for st,lab in (('none','none'),('moustache','moustache (Prospector pixels)'),('stubble','stubble (Angler pixels); side NOT done'),('both','moustache + stubble (side: moustache only)')):
        rows.append([tile(apply_fh(frame(sh,v),v,st,P) if not (v=='side' and st=='stubble') else frame(sh,v),(50,20,140,110),3.2,lab if v=='front' else None) for v in ('front','side')])
    return grid(rows)
def sheet_eyes():
    cols=[('brown',(101,50,20)),('amber',(176,104,28)),('green',(60,130,60)),('blue',(50,100,175)),('grey',(110,122,134)),('violet',(122,70,152))]
    row=[tile(frame(compose_eng('m_iris','male',{'eyes':c},suffix='_x2'),'front'),(60,30,132,92),3,'male '+n) for n,c in cols]
    row2=[tile(frame(compose_eng('m_iris','male',{'eyes':c},suffix='_x2'),'side'),(60,30,132,92),3,None) for n,c in cols]
    return grid([row,row2])
if __name__=='__main__':
    for n,f in (('hair',sheet_hair),('facial',sheet_face),('eyes',sheet_eyes)):
        im=f(); im.convert('RGB').save(f'r2_{n}.png'); print(n,im.size)
