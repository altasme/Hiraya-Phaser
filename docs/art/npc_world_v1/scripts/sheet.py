import sys; sys.path.insert(0,'.')
from npcs import *
from PIL import ImageFont
F=lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s) if __import__('os').path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf') else ImageFont.load_default()
BG=(116,146,122)
K=1.7; CX0,CX1,CY1=20,190,272
TAM=base({})
NAMES={'scout':('Trail Scout','PH_ working name: green tunic, feathered hat, satchel'),
'angler':('River Angler','straw hat, fishing rod, creel basket'),
'prospector':('Cave Prospector','yellow lamp helmet, pickaxe, ore-dusted face'),
'warden':('Gate Warden','elder: grey hair, goatee, long coat, staff')}
def cellimg(img):
    c=img.crop((CX0,0,CX1,CY1)); bg=Image.new('RGBA',c.size,BG+(255,))
    d=ImageDraw.Draw(bg); d.ellipse([95-CX0-30,252,95-CX0+30,266],fill=(60,80,64,255))
    bg.alpha_composite(c); return bg.resize((int(c.width*K),int(c.height*K)),Image.NEAREST)
def row(name):
    cells=[]
    for v in ('front','side','back'): cells.append(cellimg(cell(TAM,ROW[v])))
    for v in ('front','side','back'): cells.append(cellimg(render(name,v)))
    cw,ch=cells[0].size; Wd=cw*6+30; Hd=ch+70
    im=Image.new('RGB',(Wd,Hd),(30,36,32)); d=ImageDraw.Draw(im)
    d.text((10,6),f'{NAMES[name][0]}  -  {NAMES[name][1]}',fill=(255,255,255),font=F(22))
    d.text((10,36),'left: current in-game male Tamer (front / side / back)      right: NPC at the same scale (front / side / back)',fill=(200,215,205),font=F(15))
    for i,c in enumerate(cells): im.paste(c.convert('RGB'),(i*cw+(10 if i>=3 else 0)+ (10 if i>=3 else 0) -0 ,70))
    return im
if __name__=='__main__':
    ims=[]
    for n in NAMES:
        r=row(n); r.save(f'sheet_{n}.png'); ims.append(r)
    W=Image.new('RGB',(ims[0].width,sum(i.height for i in ims)),(30,36,32)); y=0
    for i in ims: W.paste(i,(0,y)); y+=i.height
    W.save('sheet_all.png'); print(W.size)
