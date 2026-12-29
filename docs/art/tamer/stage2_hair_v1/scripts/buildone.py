import sys; sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/hr')
import cv2, numpy as np, json, os
from onepiece import whole_alpha, whole_alpha_auto
from place import *
from run_place import build, CH, SC, over, frame_of
OP=S2+'onepiece/'; os.makedirs(OP,exist_ok=True)
STY=[('01_male_short_crop','out1.png','male'),('02_male_messy_sideswept','out2.png','male'),('04_female_bob_longfringe','out4.png','female'),('05_long_loose_on_male_head','rout_B.png','male'),('05f_long_loose_first_gen_female_head','out5.png','female'),('05_long_loose_on_male_head_FEMALE_BODY','rout_B.png','female')]
def collar_dy(f,cx,ch):
    bb=f['body']; a=bb[...,3]>20; rgb=bb[...,:3].astype(int)
    for y in range(ch,ch+30):
        seg=rgb[y,int(cx)-12:int(cx)+12]; al=a[y,int(cx)-12:int(cx)+12]
        if ((seg[:,0]>200)&(seg[:,1]>190)&(seg[:,2]>150)&al).sum()>2 or ((seg[:,2]>seg[:,0]+20)&al).sum()>6: return y-ch
    return 0
def prep(fn):
    im=cv2.imread(fn); a,info_=whole_alpha_auto(im, 0.13 if 'out3' in fn else 0.0); print(fn,info_)
    if fn=='out2.png': a=np.load('op2_magkey_alpha.npy')
    hs=cv2.cvtColor(im,cv2.COLOR_BGR2HSV).astype(np.float32); H=hs[...,0]*2; S=hs[...,1]/255; V=hs[...,2]/255
    mg=((H>265)&(H<350)&(S>0.25)); mg=cv2.dilate(mg.astype(np.uint8),np.ones((3,3),np.uint8))>0
    a=(a>0)&~mg; a=cv2.erode(a.astype(np.uint8),np.ones((2,2),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(a); k=np.zeros_like(a)
    for i in range(1,n):
        if st[i,4]>4000: k[lab==i]=1
    sk=((H>8)&(H<36)&(S>0.22)&(S<0.85)&(V>0.66)&(k>0)).astype(np.uint8)
    sk=cv2.morphologyEx(sk,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); n,lab,st,_=cv2.connectedComponentsWithStats(sk); s2=np.zeros_like(sk)
    for i in range(1,n):
        if st[i,4]>250: s2[lab==i]=1
    s2=cv2.morphologyEx(s2,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    return im,k,s2
res={}
for name,fn,g in STY:
    im,k,sk=prep(fn); rgba=np.dstack([im,k*255]); skm=np.dstack([np.full_like(im,255),sk*255])
    cv2.imwrite(OP+f'{name}_head_rgba.png',rgba); cv2.imwrite(OP+f'{name}_skin_mask.png',sk*255)
    # raw-resolution 4x check of the three views (heads only)
    crops=[]
    for x0 in (0,512,1024):
        sub=rgba[300:700,x0:x0+512]; bg=np.full(sub.shape[:2]+(3,),(70,90,70),np.uint8); w=sub[...,3:4]/255.0; crops.append((sub[...,:3]*w+bg*(1-w)).astype(np.uint8))
    cv2.imwrite(OP+f'{name}_3views.png',np.hstack(crops))
    # placement on template (same transform as before)
    sheet,frames,_=build(g,'' if g=='male' else 'female_skirt',None,None); lm=landmarks(sheet,g); vl=v6lm(L(LY+f'head_{g}_v6.png'))
    cells=[]; info={}
    for d in ROWS:
        mir=(d=='left'); cxt=(191-lm[d]['cx'] if mir else lm[d]['cx'])
        dy=collar_dy(frames[d],cxt,CH[g][d]); hp=place_layer(rgba,d,SC,CH[g][d]+dy+1+(3 if d=='up' else 0)+(1 if d in ('left','right') else 0),cxt,vl[d]['chin'],vl[d]['cx'],mir)
        f=frames[d]; from run_place import restore_collar; comp=restore_collar(over(f['body'],hp),f['body'],d)
        if not (hp[...,3]>20).any(): print('EMPTY',name,d,rgba[...,3].sum()//255); continue
        ys,xs=np.where(hp[...,3]>20); info[d]=dict(top=int(ys.min()),clipped_top=bool(ys.min()<=0),x0=int(xs.min()),x1=int(xs.max()),below_chin=int(max(0,ys.max()-lm[d]['chin'])))
        Image.fromarray(comp).save(OP+f'{name}_{d}_idle_x2.png')
        bg=np.full((288,192,4),(70,90,70,255),np.uint8); cells.append(over(bg,comp)[0:130,30:162])
    res[name]=info
    big=np.hstack(cells); Image.fromarray(big).convert('RGB').resize((big.shape[1]*4,big.shape[0]*4),Image.NEAREST).save(OP+f'{name}_template_4x.png')
json.dump(res,open(OP+'onepiece_gates.json','w'),indent=1)
for k,v in res.items(): print(k,{d:(x['top'],x['clipped_top'],x['below_chin']) for d,x in v.items()})
