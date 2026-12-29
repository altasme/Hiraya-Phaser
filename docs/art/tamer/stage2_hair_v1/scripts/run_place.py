import sys; sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/hr')
from place import *
SC=0.238
OUT=S2+'template_placement/'; import os; os.makedirs(OUT,exist_ok=True)
CH={'male':{'down':72,'up':72,'left':81,'right':81},'female':{'down':75,'up':76,'left':83,'right':83}}
GATE=[]
_DY={'male':{'down':4,'up':4,'left':4,'right':2},'female':{'down':4,'up':1,'left':1,'right':1}}
def OFF(g,d): return _DY[g][d]+1+(3 if d=='up' else 0)+(1 if d in ('left','right') else 0)
def restore_collar(comp,body,d):
    import numpy as _np, cv2 as _cv
    if d=='up': return comp
    b=body[...,:3].astype(int); cream=(body[...,3]>20)&(b[...,0]>200)&(b[...,1]>190)&(b[...,2]>150)
    c=comp[...,:3].astype(_np.uint8); hsv=_cv.cvtColor(c,_cv.COLOR_RGB2HSV).astype(float); H=hsv[...,0]*2; S=hsv[...,1]/255
    sk=(H>8)&(H<40)&(S>0.3)
    m=cream&sk; comp=comp.copy(); comp[m]=body[m]; return comp
def frame_of(sheet,d): r=ROWS[d]; return np.asarray(sheet)[r*288:(r+1)*288,0:192].copy()
def over(bg,fg):
    a=fg[...,3:4]/255.0; b=bg[...,3:4]/255.0; oa=a+b*(1-a)
    rgb=(fg[...,:3]*a+bg[...,:3]*b*(1-a))/np.maximum(oa,1e-6); return np.dstack([rgb,oa*255]).astype(np.uint8)
def build(gender,sub,heads,hairs):
    d=ENG+('/'+sub if sub else ''); sheet=compose_eng(d,gender,suffix='_x2'); lm=landmarks(sheet,gender)
    head=L(LY+f'head_{gender}_v6.png'); vl=v6lm(head); res={}
    frames={}
    for dname in ROWS:
        fr=frame_of(sheet,dname); body=fr.copy(); body[:CH[gender][dname]+1,:,3]=0     # remove old head (rows above the chin)
        if dname!='up':   # keep the collar rise that sits above the chin row (collar overlaps the jaw in the in-game head)
            import cv2 as _c
            rr=fr[...,:3].astype(int); chn=CH[gender][dname]
            cream=((fr[...,3]>20)&(rr[...,0]>200)&(rr[...,1]>190)&(rr[...,2]>150)).astype(np.uint8)
            n_,lab_,st_,_=_c.connectedComponentsWithStats(cream)
            low=set(np.unique(lab_[chn+1:chn+4][cream[chn+1:chn+4]>0]))-{0}    # components that continue below the chin row = the collar
            cr=np.isin(lab_,list(low)).astype(np.uint8); cr[chn+1:]=0; cr[:chn-10]=0
            ring=(_c.dilate(cr,np.ones((3,3),np.uint8))>0)&(fr[...,3]>20)&(rr.sum(2)<330)&(cr==0); ring[chn+1:]=0; ring[:chn-10]=0
            ring&=~((cream>0))
            keep=(cr>0)|ring; body[keep,3]=fr[keep,3]
        cxt=lm[dname]['cx']; mir=(dname=='left')
        ph=place_layer(head,dname,SC,CH[gender][dname]+OFF(gender,dname),(191-cxt if mir else cxt),vl[dname]['chin'],vl[dname]['cx'],mir)
        # re-centre: mirrored left uses mirrored centre
        frames[dname]=dict(body=body,head=ph,old=fr)
        # gates on bald head
        a=ph[...,3]>20; ys,xs=np.where(a)
        res[dname]=dict(head_top=int(ys.min()),head_chin=int(ys.max()),old_top=lm[dname]['top'],old_chin=lm[dname]['chin'],chin_diff=int(ys.max()-lm[dname]['chin']),
            head_w=int(xs.max()-xs.min()+1),old_w=lm[dname]['maxw'],cx_diff=float((xs.min()+xs.max())/2-lm[dname]['cx']))
    return sheet,frames,res
def hair_frame(hairimg,d,gender,cxt,vl,mir):
    return place_layer(hairimg,d,SC,CH[gender][d]+OFF(gender,d),cxt,vl[d]['chin'],vl[d]['cx'],mir)
if __name__=='__main__':
    allres={}
    for gender,sub,hairs in (('male','',['hair_01_male_short_crop','hair_02_male_messy_sideswept','hair_05_unisex_long_loose']),('female','female_skirt',['hair_03_female_ponytail_new','hair_03b_female_ponytail_APPROVED_colour_ref','hair_04_female_bob_trimmed','hair_05_unisex_long_loose'])):
        sheet,frames,res=build(gender,sub,None,None); lm=landmarks(sheet,gender); head=L(LY+f'head_{gender}_v6.png'); vl=v6lm(head)
        allres[gender]={'bald_head':res}
        rows=[]
        for h in hairs:
            hi=L(LY+h+'.png'); row=[]; hr={}
            for d in ROWS:
                f=frames[d]; hp=hair_frame(hi,d,gender,(191-lm[d]['cx'] if d=='left' else lm[d]['cx']),vl,d=='left')
                comp=restore_collar(over(over(f['body'],f['head']),hp),f['body'],d)
                b0=f['old'].copy(); b0[:CH[gender][d]+1,:,3]=0; c0=over(over(b0,f['head']),hp); df=(comp!=c0).any(2)
                GATE.append((gender,h,d,int(df[:CH[gender][d]-10].sum()),int(df.sum())))
                ys,xs=np.where(hp[...,3]>20)
                hr[d]=dict(hair_top=int(ys.min()),hair_x0=int(xs.min()),hair_x1=int(xs.max()),clipped_top=bool(ys.min()<=0),clipped_side=bool(xs.min()<=0 or xs.max()>=191),
                           hair_below_chin=int(max(0,ys.max()-lm[d]['chin'])))
                bg=np.full((288,192,4),(70,90,70,255),np.uint8); row.append(cv2.resize(over(bg,comp)[:,:,:3],None,fx=2,fy=2,interpolation=cv2.INTER_NEAREST)[..., :3][::1][...,::-1] if False else cv2.resize(over(bg,comp),None,fx=2,fy=2,interpolation=cv2.INTER_NEAREST))
                Image.fromarray(comp).save(OUT+f'{gender}_{h}_{d}_idle_x2.png')
            allres[gender][h]=hr; rows.append(np.hstack(row))
        # reference row: old sheet idle frames
        ref=np.hstack([cv2.resize(over(np.full((288,192,4),(70,90,70,255),np.uint8),frames[d]['old']),None,fx=2,fy=2,interpolation=cv2.INTER_NEAREST) for d in ROWS])
        sheetimg=np.vstack([ref]+rows)
        Image.fromarray(sheetimg).convert('RGB').save(OUT+f'{gender}_placement_x2_idle.png')
    json.dump(allres,open(OUT+'placement_gates.json','w'),indent=1)
    print(json.dumps(allres,indent=0)[:3500])
    json.dump(GATE,open(S2+'template_placement/collar_diff_gate.json','w'))
    print('COLLAR-GATE rows above chin-10 changed:',sum(g[3] for g in GATE),'max per frame',max(g[3] for g in GATE),'total changed',sum(g[4] for g in GATE))
