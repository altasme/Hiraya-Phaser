import sys; sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/hr')
from run_place import *
PAL=['#6B3F24','#2C2628','#803822','#BE5C28','#D6B060','#96969C']
rgb=lambda c: np.array([int(c[i:i+2],16) for i in (1,3,5)],np.float32)
GAIN=1.5
def grey_layer(hp):
    a=hp[...,3]>0; lum=(0.299*hp[...,0]+0.587*hp[...,1]+0.114*hp[...,2]).astype(np.float32)
    G=np.clip(lum/ max(lum[a].mean(),1)*(255/GAIN),0,255); return G,a
def tinted(G,a,c):
    out=np.zeros(G.shape+(4,),np.uint8); v=np.clip(G[...,None]/255*GAIN*rgb(c),0,255); out[...,:3]=v; out[...,3]=a*255; return out
report={}; sheets=[]
for gender,sub,hairs in (('male','',['hair_01_male_short_crop','hair_02_male_messy_sideswept','hair_05_unisex_long_loose']),('female','female_skirt',['hair_03b_female_ponytail_APPROVED_grey','hair_04_female_bob_trimmed','hair_05_unisex_long_loose'])):
    sheet,frames,res=build(gender,sub,None,None); lm=landmarks(sheet,gender); vl=v6lm(L(LY+f'head_{gender}_v6.png'))
    for h in hairs:
        hi=L(LY+h+'.png'); rep={}
        row=[]
        for c in PAL:
            cells=[]
            for d in ('down','up','left'):
                f=frames[d]; hp=hair_frame(hi,d,gender,(191-lm[d]['cx'] if d=='left' else lm[d]['cx']),vl,d=='left')
                G,a=grey_layer(hp); t=tinted(G,a,c)
                comp=over(over(f['body'],f['head']),t); bg=np.full((288,192,4),(70,90,70,255),np.uint8)
                cells.append(over(bg,comp)[10:110,40:152])   # head crop
                m=t[a][:,:3].astype(np.float32).mean(0); rep.setdefault(c,{})[d]=dict(mean_rgb=[int(x) for x in m],target=[int(x) for x in rgb(c)],max_dev_pct=float(np.abs(m-rgb(c)).max()/max(rgb(c).max(),1)*100))
            row.append(np.hstack(cells))
        report[f'{gender}/{h}']=rep
        sheets.append(np.vstack(row))
img=np.hstack(sheets); Image.fromarray(img).convert('RGB').resize((img.shape[1]*2,img.shape[0]*2),Image.NEAREST).save(OUT+'tint_test_x2crops.png')
json.dump(report,open(OUT+'tint_test.json','w'),indent=1)
mx=max(v2['max_dev_pct'] for s in report.values() for c in s.values() for v2 in c.values()); print('max mean-colour deviation %.1f%%'%mx, img.shape)
