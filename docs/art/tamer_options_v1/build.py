import sys; sys.path.insert(0,'.'); sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/tv6/tools/art')
from optbody import *; from opteyes import *; from optface import *; from opthair import *
from tamer_layers_compose import compose_eng
from PIL import ImageDraw, ImageFont
BG=(120,150,120,255); FNT=ImageFont.load_default()
def lab(im,t,xy=(4,2)): ImageDraw.Draw(im).text(xy,t,fill=(255,255,255),font=FNT); ImageDraw.Draw(im).text((xy[0]+1,xy[1]+1),'',fill=(0,0,0)); return im
def label_bar(w,t,h=18,col=(40,60,40,255)):
    b=Image.new('RGBA',(w,h),col); ImageDraw.Draw(b).text((6,4),t,fill=(255,255,255),font=FNT); return b
def tile(fr,box,sc,t=None):
    c=Image.new('RGBA',(fr.width,fr.height),BG); c.alpha_composite(fr); c=c.crop(box); c=c.resize((int(c.width*sc),int(c.height*sc)),Image.NEAREST)
    if t: ImageDraw.Draw(c).text((4,3),t,fill=(255,255,255),font=FNT)
    return c
def grid(rows,gap=6):
    h=sum(max(i.height for i in r) for r in rows)+gap*(len(rows)-1); w=max(sum(i.width for i in r)+gap*(len(r)-1) for r in rows)
    out=Image.new('RGBA',(w,h),(60,80,60,255)); y=0
    for r in rows:
        x=0
        for i in r: out.alpha_composite(i,(x,y)); x+=i.width+gap
        y+=max(i.height for i in r)+gap
    return out
V=('front','side','back')
sheets={'male':Image.open('m_side_sheet.png'),'female':Image.open('f_skirt_sheet.png')}
dirs={'male':'m_side','female':'f_skirt'}
HC={'male':(92,58,42),'female':(150,70,36)}
sk={g:skinc(frame(s,'front'),'front') for g,s in sheets.items()}
HB=(50,0,150,135); S=2.2
def hair_sheet():
    rows=[]
    opts={'male':[('short crop (art exists, in repo)','crop'),('side-swept (CURRENT in game)','cur'),('top-knot','topknot'),('long loose','long')],
          'female':[('ponytail (CURRENT in game)','cur'),('bob','bob'),('long loose','long'),('side braid','braid')]}
    for i in range(4):
        row=[]
        for g in ('male','female'):
            nm,st=opts[g][i]
            for v in V:
                if st=='cur': fr=frame(sheets[g],v)
                elif st=='crop': fr=frame(compose_eng('m_crop','male',suffix='_x2'),v)
                else: fr=hair(frame(sheets[g],v),g,v,st,HC[g],dirs[g],sk=sk[g])
                row.append(tile(fr,HB,S,(g[0].upper()+' '+nm) if v=='front' else None))
        rows.append(row)
    return grid(rows)
def eyes_sheet():
    rows=[]
    for g in ('male','female'):
        iris={'male':(120,60,24),'female':(60,130,60)}[g]; row=[]
        for st in ('round','almond','wide'):
            for v in ('front','side'):
                fr=frame(sheets[g],v); sg=skinc(fr,v)
                row.append(tile(apply_eyes(fr,st,iris,v,g,sg),(55,18,140,95),3.0,(g+' eye style: '+{'round':'round (CURRENT)','almond':'almond','wide':'wide'}[st]) if v=='front' else None))
        rows.append(row)
    cols=[('brown',(101,50,20)),('amber',(176,104,28)),('green',(60,130,60)),('blue',(50,100,175)),('grey',(110,122,134)),('violet',(122,70,152))]
    for g in ('male','female'):
        row=[]
        for n,c in cols:
            im=compose_eng(dirs[g],g,{'eyes':c},suffix='_x2'); row.append(tile(frame(im,'front'),(55,18,140,95),3.0,f'{g} eye colour: {n}'))
        rows.append(row)
    fr=[]
    for st in ('none','moustache','goatee','beard'):
        for v in ('front','side'):
            f=frame(sheets['male'],v); f=facial(f,v,st); fr.append(tile(f,(55,25,140,100),3.0,('facial hair: '+st) if v=='front' else None))
    rows.append(fr)
    return grid(rows)
def clothes_sheet():
    rows=[]
    BX=(40,0,152,268); S2=1.5
    for g in ('male','female'):
        sh=sheets[g]; d=dirs[g]
        for cat,opts in (('top',[('sleeveless (CURRENT)',{}),('long-sleeve tunic',{'top':'tunic'}),('mantle',{'top':'mantle'})]),
                         ('pants',[('shorts (CURRENT)' if g=='male' else 'skirt (CURRENT)',{}),('cropped trousers',{'pants':'crop'}),('long trousers',{'pants':'long'})] if g=='male' else [('skirt (CURRENT)',{}),('shorts: existing layer is stale, not shown',None),('long trousers: not mocked on skirt',None)]),
                         ('boots',[('shoes (CURRENT)',{}),('tall boots',{'boots':'tall'}),('sandals',{'boots':'sandal'})])):
            row=[]
            for nm,o in opts:
                if o is None:
                    for v in V: row.append(Image.new('RGBA',(int(112*S2),int(268*S2)),(60,80,60,255)))
                    ImageDraw.Draw(row[-3]).text((4,3),g+' '+cat+': '+nm,fill=(255,255,255),font=FNT); continue
                if o=='shorts':
                    r={v:frame(compose_eng('f_shorts','female',suffix='_x2'),v) for v in V}
                else: r=apply(d,g,sh,o)
                for v in V: row.append(tile(r[v],BX,S2,(g+' '+cat+': '+nm) if v=='front' else None))
            rows.append(row)
    return grid(rows)
if __name__=='__main__':
    for n,f in (('hair',hair_sheet),('eyes_face',eyes_sheet),('clothes',clothes_sheet)):
        im=f(); im.convert('RGB').save(f'sheet_{n}.png'); print(n,im.size)
