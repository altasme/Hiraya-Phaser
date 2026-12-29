import sys; sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/hr')
from place import *
SC=0.238
OUT=S2+'template_placement/'; import os; os.makedirs(OUT,exist_ok=True)
CH={'male':{'down':72,'up':72,'left':81,'right':81},'female':{'down':75,'up':76,'left':83,'right':83}}
GATE=[]
_DY={'male':{'down':4,'up':4,'left':4,'right':2},'female':{'down':4,'up':1,'left':1,'right':1}}
def OFF(g,d): return {'down':5,'up':6,'left':7,'right':7}[d]
def close_notch(hp,body,d,ch):
    """side views: fill the background notch between the lowest head/hair pixel and the collar top (per column) by extending the head's bottom colour down."""
    return hp   # notch fill REVERTED (made vertical stripes); state of c21881e + dot removal
    if d not in ('left','right'): return hp
    hp=hp.copy(); ha=hp[...,3]>20; ba=body[...,3]>20
    for x in range(hp.shape[1]):
        ys=np.where(ha[ch-14:ch+14,x])[0]
        if len(ys)==0: continue
        hb=ch-14+ys.max()
        # collar/body top below the head in this column
        yb=np.where(ba[hb+1:hb+10,x])[0]
        if len(yb)==0: continue
        ct=hb+1+yb.min()
        if 0<ct-hb-1<=7:
            src=hp[hb,x].copy()
            if int(src[:3].max())<110:   # outline pixel: take the interior colour two rows up instead
                src=hp[max(hb-2,0),x].copy()
            for y in range(hb+1,ct): hp[y,x]=src; hp[y,x,3]=255
    return hp
def despeckle(comp,ch,d):
    import cv2 as _c
    if d not in ('left','right'): return comp
    comp=comp.copy(); c=comp[...,:3].astype(np.uint8); V=_c.cvtColor(c,_c.COLOR_RGB2HSV)[...,2]/255.
    dark=(V<0.30)&(comp[...,3]>20)
    for y in range(ch-14,ch+10):
        for x in range(1,comp.shape[1]-1):
            if dark[y,x] and dark[y-1:y+2,x-1:x+2].sum()<=2:
                nb=comp[y-1:y+2,x-1:x+2].reshape(-1,4); ok=nb[(nb[:,3]>20)&(~dark[y-1:y+2,x-1:x+2].reshape(-1))]
                if len(ok)>=3: comp[y,x]=np.median(ok,axis=0).astype(np.uint8)
    return comp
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
        if dname in ('left','right'):   # neck stub behind the jaw: recolour body neck skin / specks in the stub band with the new head's skin colour
            import cv2 as _c
            cxx=(191-cxt if mir else cxt); chn=CH[gender][dname]
            sel=(ph[...,3]>20); sel[:chn-14]=False; sel[chn-4:]=False; sk_med=np.median(ph[sel][:,:3][ (ph[sel][:,0]>200) ],axis=0) if sel.any() else np.array([240,170,120])
            hsv=_c.cvtColor(body[...,:3].astype(np.uint8),_c.COLOR_RGB2HSV).astype(float); Hh=hsv[...,0]*2; Ss=hsv[...,1]/255; Vv=hsv[...,2]/255
            band=np.zeros(body.shape[:2],bool); band[chn-10:chn+4,max(0,int(cxx)-24):int(cxx)+24]=True
            stub=band&(body[...,3]>20)&(((Hh>6)&(Hh<45)&(Ss>0.2)&(Vv>0.5))|(Vv<0.28))
            body[stub,3]=0   # erase the neck stub (neck removed per Director)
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
    for gender,sub,hairs in (('male','',['hair_01_male_short_crop','hair_02_male_messy_sideswept','hair_05_unisex_long_loose']),('female','female_skirt',['hair_03_female_ponytail_new','hair_03b_female_ponytail_APPROVED_colour_ref','hair_04_female_bob_trimmed'])):
        sheet,frames,res=build(gender,sub,None,None); lm=landmarks(sheet,gender); head=L(LY+f'head_{gender}_v6.png'); vl=v6lm(head)
        allres[gender]={'bald_head':res}
        rows=[]
        for h in hairs:
            hi=L(LY+h+'.png'); row=[]; hr={}
            for d in ROWS:
                f=frames[d]; hp=hair_frame(hi,d,gender,(191-lm[d]['cx'] if d=='left' else lm[d]['cx']),vl,d=='left')
                hp=close_notch(hp,f['body'],d,CH[gender][d]); hh=close_notch(f['head'],f['body'],d,CH[gender][d]); comp=despeckle(over(over(f['body'],hh),hp),CH[gender][d],d)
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
