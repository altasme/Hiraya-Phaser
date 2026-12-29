import sys; sys.path.insert(0,'.'); sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/tv6/tools/art')
import numpy as np, cv2, os, shutil, json
from PIL import Image
import lv2
from tamer_layers_compose import compose_eng
LIVE='/tmp/claude-0/s/831887272466/scratchpad/live/'
NEW='/tmp/claude-0/s/831887272466/scratchpad/lv/newlayers/'; os.makedirs(NEW,exist_ok=True)
for f in os.listdir(LIVE):
    if f.startswith('male_') : shutil.copy(LIVE+f,NEW+f)
rest=lv2.rest.copy(); hair=lv2.hair.copy(); skin=lv2.skin.copy()
res={}
for nm in ('down','up','right'):
    LC,NC,(Rn,Hn,Kn),st=lv2.process(nm)
    blk=(NC[...,:3].max(2)<12)&(NC[...,3]>128)&~((LC[...,:3].max(2)<12)&(LC[...,3]>128))
    Rn[blk,:3]=np.array([35,16,12],np.uint8)
    # light specks inside the fringe: light composed pixel mostly surrounded by dark hair -> hair
    lum=lambda c:0.299*c[...,0]+0.587*c[...,1]+0.114*c[...,2]
    Ln=lum(NC[...,:3].astype(np.float32)); dark=(Ln<105)&(NC[...,3]>128)
    nbd=cv2.boxFilter(dark.astype(np.float32),-1,(3,3),normalize=False)-dark
    isolated=(Ln>=105)&(NC[...,3]>128)&(nbd>=5)&(np.arange(96)[:,None]<{'down':60,'up':72,'right':72}[nm])&(Hn==0)&(Kn>0)&(LC[...,:3].max(2)>=0)
    isolated&=(np.arange(96)[:,None]<{'down':52,'up':72,'right':60}[nm])
    nz=isolated.sum()
    if nz:
        med=np.median(Hn[(Hn>40)])
        Hn[isolated]=int(med); Kn[isolated]=0; Rn[isolated,:3]=0; Rn[isolated,3]=255
    print(nm,'specks fixed',int(nz))
    res[nm]=(Rn,Hn,Kn)
res['left']=tuple(a[:,::-1].copy() for a in res['right'])
ROWI={'down':0,'up':1,'left':2,'right':3}
for nm,(Rn,Hn,Kn) in res.items():
    r=ROWI[nm]
    for c in range(6):                     # idle columns only
        ch={'down':72,'up':72,'left':81,'right':81}[nm]+1
        sl=(slice(r*288,r*288+ch),slice(c*192+48,c*192+144))
        rest[sl]=Rn[:ch]; hair[sl][...,0]=Hn[:ch]; hair[sl][...,1]=Hn[:ch]; hair[sl][...,2]=Hn[:ch]; hair[sl][...,3]=255
        skin[sl][...,0]=Kn[:ch]; skin[sl][...,1]=Kn[:ch]; skin[sl][...,2]=Kn[:ch]
Image.fromarray(rest).save(NEW+'male_rest_x2.png'); Image.fromarray(hair).save(NEW+'male_hair_ph_01_x2.png'); Image.fromarray(skin).save(NEW+'male_skin_ph_01_x2.png')
A=np.array(compose_eng(LIVE,'male',suffix='_x2')); B=np.array(compose_eng(NEW,'male',suffix='_x2'))
chin={'down':72,'up':72,'left':81,'right':81}
rep={}
for nm,r in ROWI.items():
    d=[]
    for c in range(16):
        a=A[r*288:(r+1)*288,c*192:(c+1)*192]; b=B[r*288:(r+1)*288,c*192:(c+1)*192]; df=(a!=b).any(2)
        d.append(dict(col=c,total=int(df.sum()),below_chin=int(df[chin[nm]+1:].sum()),outside_head_box=int(df[:, :48].sum()+df[:,144:].sum()+df[96:].sum())))
    ys=np.where((B[r*288:r*288+288,0:192,3]>0))[0]; 
    hair_top=int(np.where(B[r*288:(r)*288+288,0:192,3]>0)[0].min())
    rep[nm]=dict(idle_col0=d[0],idle_all_below_chin=sum(x['below_chin'] for x in d[:6]),walk_cols_changed=sum(x['total'] for x in d[6:]),new_top_row=hair_top,live_top_row=int(np.where(A[r*288:(r+1)*288,0:192,3]>0)[0].min()))
print(json.dumps(rep,indent=1))
json.dump(rep,open('pixel_diff_report.json','w'),indent=1)
Image.fromarray(B).save('new_male_x2_sheet_idleonly.png'); Image.fromarray(A).save('live_male_x2_sheet.png')
