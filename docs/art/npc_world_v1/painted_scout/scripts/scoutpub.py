import sys; sys.path.insert(0,'.')
from sheet import *
import mock, os
fr={v:Image.open(f'scout_final_{v}_x2.png').convert('RGBA') for v in ('front','side','back')}
cells=[cellimg(cell(TAM,ROW[v])) for v in ('front','side','back')]+[cellimg(fr[v]) for v in ('front','side','back')]
cw,ch=cells[0].size; im=Image.new('RGB',(cw*6+30,ch+70),(30,36,32)); d=ImageDraw.Draw(im)
d.text((10,6),'Trail Scout (PH_) - PAINTED pilot: hat wraps head, neckerchief, satchel + map tube',fill=(255,255,255),font=F(22))
d.text((10,36),'left: current in-game male Tamer    right: painted Scout, same scale (front / side / back)',fill=(200,215,205),font=F(15))
for i,c in enumerate(cells): im.paste(c.convert('RGB'),(i*cw+(20 if i>=3 else 0),70))
im.save('scout_painted_sheet.png')
# mock
c=mock.CFG['scout']; bg=mock.clean(Image.open(mock.CAP+c['cap']),c['clean'])
mock.place(bg,mock.sprite(mock.tam_cell('front')),*c['tam']); mock.place(bg,mock.sprite(fr['front']),*c['npc'])
x0,y0=c['crop']; crop=bg.crop((x0,y0,x0+1280,y0+600)).convert('RGB')
ph=crop.resize((844,396),Image.LANCZOS); ph.save('scout_painted_mock_phone.png'); ph.resize((1688,792),Image.NEAREST).save('scout_painted_mock_phone_x2.png')
