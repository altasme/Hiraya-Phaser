import sys; sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/tv6/tools/art')
import numpy as np, cv2, json
from PIL import Image
LIVE='/tmp/claude-0/s/831887272466/scratchpad/live/'
rest=np.array(Image.open(LIVE+'male_rest_x2.png')).copy(); hair=np.array(Image.open(LIVE+'male_hair_ph_01_x2.png')).copy(); skin=np.array(Image.open(LIVE+'male_skin_ph_01_x2.png')).copy(); eyes=np.array(Image.open(LIVE+'male_eyes_ph_01_x2.png'))
OUT=np.array(Image.open('/tmp/claude-0/s/831887272466/scratchpad/hr/rout_LV1.png').convert('RGB'))
man=json.load(open(LIVE+'male_manifest_x2.json')); gain={l['slot']:l['gain'] for l in man['layers']}
tint={'skin':np.array([0xE2,0x9E,0x6F],np.float32),'hair':np.array([0x51,0x31,0x23],np.float32)}
def compose(R,Hh,K,E,only=None):
    rgb=R[...,:3].astype(np.float32).copy()
    for g,slot in ((Hh,'hair'),(K,'skin'),(E,'eyes')):
        t=tint.get(slot,np.array([0x65,0x32,0x14],np.float32))
        rgb+=(g[...,:1] if g.ndim==3 else g[...,None]).astype(np.float32)/255*gain[slot]*t
    return np.dstack([np.clip(np.rint(rgb),0,255),R[...,3]]).astype(np.uint8)
# view thirds in OUT: down x0=54, up 566, right 1078 (placed 403x403, y0=300) ; frame crop cols 48..144 rows 0..96
VIEW={'down':(0,54),'up':(1,566),'right':(3,1078)}
ox0,ow=48,96
def process(name):
    r,x0=VIEW[name]; sl=(slice(r*288,r*288+96),slice(48,144))
    R=rest[sl].copy(); Hh=hair[sl][...,0].copy(); K=skin[sl][...,0].copy(); E=eyes[sl][...,0].copy()
    LC=compose(R,Hh,K,E)
    o=cv2.resize(OUT[300:703,x0:x0+403],(96,96),interpolation=cv2.INTER_AREA).astype(np.float32)
    hsv=cv2.cvtColor(o.astype(np.uint8),cv2.COLOR_RGB2HSV).astype(np.float32); H=hsv[...,0]*2; S=hsv[...,1]/255; V=hsv[...,2]/255
    bg=((H>255)&(H<345)&(S>0.18))|(np.abs(o-np.array([255,0,255])).max(2)<60)
    lum=lambda c: 0.299*c[...,0]+0.587*c[...,1]+0.114*c[...,2]
    live_hair=(Hh>6)
    CHIN={'down':72,'up':72,'right':81}[name]
    ring=(cv2.dilate(live_hair.astype(np.uint8),np.ones((5,5),np.uint8))>0)&(K<=20)&(E<=10)&(R[...,3]>0)&(~live_hair)
    ring[CHIN+1:]=False
    live_hair=live_hair|ring          # old hair outline ring (lives in rest) counts as old hair
    _er=np.where((E>10).any(1))[0]; _ER=int(_er.max())+1 if len(_er) else 999
    FACE=(K>20)&(np.arange(96)[:,None]>=_ER)   # skin-layer pixels at/below the brow line = face (mouth, cheeks): live, untouched
    live_hair&=~FACE
    live_hair[CHIN+1:]=False          # rows below the chin row are never touched
    live_nonbg=R[...,3]>0
    keep=(~live_hair)&live_nonbg&(np.abs(o-LC[...,:3].astype(np.float32)).max(2)<55)&(~bg)
    # bg where output is bg and live was bg: nothing
    hairish=(~bg)&(V<0.66)&(H>4)&(H<50)
    outline=hairish&(V<0.24)
    new_alpha=~bg
    Rn=R.copy(); Hn=Hh.copy(); Kn=K.copy()
    chg=~keep
    # only touch pixels where live was hair or output is hair-ish or output bg over live hair
    touch=chg&(live_hair|hairish|(live_hair&bg)|((~keep)&(~bg)&(~live_nonbg)))
    # exposed forehead (output skin where live was hair): allowed. protect eyes/face non-hair pixels unless output hair-ish
    touch&=~((~live_hair)&live_nonbg&(~hairish))
    prot=cv2.dilate((E>10).astype(np.uint8),np.ones((5,5),np.uint8))>0
    touch&=~prot
    touch&=~FACE
    touch[CHIN+1:]=False
    eyerows=np.where((E>10).any(1))[0]; ER=int(eyerows.min())-4 if len(eyerows) else 50
    touch&=~((~live_hair)&live_nonbg&(np.arange(96)[:,None]>=ER))   # face below the brow line is live, never touched
    # background
    t_bg=touch&bg; Rn[t_bg]=0
    # hair mass / outline
    hm=touch&hairish&(~outline); ol=touch&outline
    # clean: drop small components and outline bits not attached to hair mass
    n_,lab_,st_,_=cv2.connectedComponentsWithStats((hm|ol).astype(np.uint8),connectivity=8)
    big=np.zeros_like(hm)
    for i in range(1,n_):
        if st_[i,4]>=60: big|=(lab_==i)
    near=cv2.dilate(hm.astype(np.uint8),np.ones((5,5),np.uint8))>0
    ol=ol&big&near; hm=hm&big
    Uo=cv2.morphologyEx((hm|ol).astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))>0   # remove thin wisps
    N=(hm|ol)&Uo
    # fill small holes inside the hair silhouette (highlights/light specks are hair, not skin)
    inv=(~N).astype(np.uint8); n2,l2,s2,_=cv2.connectedComponentsWithStats(inv,connectivity=4)
    for i in range(1,n2):
        if s2[i,4]<30: N|=(l2==i)
    N=cv2.GaussianBlur(N.astype(np.float32),(0,0),1.0)>0.5   # smooth stair-steps
    N&=touch|(~live_nonbg)|live_hair
    N&=~((~live_hair)&live_nonbg&(np.arange(96)[:,None]>=ER))
    N&=~FACE
    N&=~prot; N[CHIN+1:]=False
    nb=cv2.boxFilter(N.astype(np.float32),-1,(3,3),normalize=False)
    N|=(~N)&touch&(~bg)&(nb>=6)&(~prot)&(~FACE)      # isolated light specks inside the fringe edge become hair
    N[CHIN+1:]=False
    touch|=N
    # smooth 1 px outline in the live hair outline colour (live edge median 35,16,12)
    er=cv2.erode(N.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_CROSS,(3,3)))>0
    ol=N&~er; hm=N&er
    drop=touch&hairish&~(hm|ol)
    # dropped bits become background if live was hair there, else back to live
    fracnb=cv2.blur((~bg).astype(np.float32),(7,7))
    interior=fracnb>0.80
    keepline=drop&interior          # thin dark detail inside the head (eyebrows, hair lines): keep as fixed colour in rest
    outside=drop&~interior          # thin wisps outside the silhouette: background
    touch&=~(outside&~live_hair); bg=bg|(outside&live_hair)
    Hn[touch]=0; Rn[touch]=0
    # grey encoding of hair mass
    Lc_live=lum(LC[...,:3].astype(np.float32))[live_hair&(Hh>40)].mean(); Lm=Hh[live_hair&(Hh>40)].mean(); ratio=Lm/Lc_live
    Rn[keepline&touch,:3]=o[keepline&touch].astype(np.uint8); Rn[keepline&touch,3]=255; Hn[keepline&touch]=0; Kn[keepline&touch]=0
    aa=(cv2.dilate(ol.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_CROSS,(3,3)))>0)&bg&(~N)&(~live_nonbg|live_hair)&(~prot)
    aa[CHIN+1:]=False
    Rn[aa,:3]=np.array([35,16,12],np.uint8); Rn[aa,3]=70; Hn[aa]=0; Kn[aa]=0
    Hn[hm]=np.clip(lum(o)[hm]*ratio,62,255).astype(np.uint8); Rn[hm,3]=255; Kn[hm]=0
    Rn[ol,:3]=np.array([36,17,13],np.uint8); Rn[ol,3]=255; Hn[ol]=0; Kn[ol]=0
    faceadj=ol&(cv2.dilate(((~bg)&(~N)).astype(np.uint8),np.ones((3,3),np.uint8))>0)   # outline pixels touching the face: softer brown
    Rn[faceadj,:3]=np.array([66,36,26],np.uint8)
    # exposed forehead skin (output skin-ish, live hair): skin layer from inpaint of neighbours
    sk=touch&(~bg)&(~hairish)&(~N)
    Kfill=K.copy(); Kfill[sk]=0
    msk=sk.astype(np.uint8)*255
    if sk.any():
        ki=cv2.inpaint(np.where(K>20,K,K).astype(np.uint8),msk,3,cv2.INPAINT_TELEA); Kn[sk]=ki[sk]; Rn[sk,:3]=0; Rn[sk,3]=255
    # under new hair: skin layer must be 0
    Kn[touch&(hairish)]=0
    NC=compose(Rn,Hn,Kn,E)
    stats=dict(name=name,kept=int(keep.sum()),touched=int(touch.sum()),new_hair=int(hm.sum()+ol.sum()),skin_fill=int(sk.sum()),
               bg=int(t_bg.sum()),eyes_overlap=int(((cv2.dilate((E>10).astype(np.uint8),np.ones((3,3),np.uint8))>0)&touch).sum()))
    return LC,NC,(Rn,Hn,Kn),stats
if __name__=='__main__':
    ims=[];allst=[]
    for nm in ('down','up','right'):
        LC,NC,L,st=process(nm); allst.append(st); print(st)
        bgc=np.full(LC.shape[:2]+(3,),(70,90,70),np.uint8)
        def pr(c): a=c[...,3:4]/255.; return (c[...,:3]*a+bgc*(1-a)).astype(np.uint8)
        ims.append(np.hstack([pr(LC),pr(NC)]))
    big=np.vstack(ims); Image.fromarray(big).resize((big.shape[1]*4,big.shape[0]*4),Image.NEAREST).save('lv2_before_after.png')
