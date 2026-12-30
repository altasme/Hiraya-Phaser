import sys; sys.path.insert(0,'.')
from sheet import *
NAMES={'angler':('River Angler (PH_)','weathered fisherman ~50: straw hat, grey stubble, creel, rod held in glove'),
       'prospector':('Cave Prospector (PH_)','gruff miner ~62: dented hard hat + hooded lamp, grey moustache, round pack, pick held in glove'),
       'warden':('Gate Warden (PH_)','gatekeeper ~42: swept dark hair with grey, red long coat, gold key-head staff held in glove')}
for n,(t,d) in NAMES.items():
    fr={v:Image.open(f'{n}_final_{v}_x2.png').convert('RGBA') for v in ('front','side','back')}
    cells=[cellimg(cell(TAM,ROW[v])) for v in ('front','side','back')]+[cellimg(fr[v]) for v in ('front','side','back')]
    cw,ch=cells[0].size; im=Image.new('RGB',(cw*6+30,ch+70),(30,36,32)); dr=ImageDraw.Draw(im)
    dr.text((10,6),f'{t} - PAINTED: {d}',fill=(255,255,255),font=F(22))
    dr.text((10,36),'left: current in-game male Tamer    right: painted NPC, same scale (front / side / back)',fill=(200,215,205),font=F(15))
    for i,c in enumerate(cells): im.paste(c.convert('RGB'),(i*cw+(20 if i>=3 else 0),70))
    im.save(f'{n}_painted_sheet.png')
