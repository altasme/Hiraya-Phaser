import sys; sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/tv6/tools/art')
import numpy as np, json
from PIL import Image
from tamer_layers_compose import compose_eng
def gates(live,new,x2,fw,fh,chin,hb):
    sfx='_x2' if x2 else ''
    A=np.array(compose_eng(live,'male',suffix=sfx)); B=np.array(compose_eng(new,'male',suffix=sfx))
    Hl=np.array(Image.open(f'{live}/male_hair_ph_01{sfx}.png'))[...,0]; Hn=np.array(Image.open(f'{new}/male_hair_ph_01{sfx}.png'))[...,0]
    rep={'below_chin_diff':0,'black_bad_frames':[],'old_hair_px':0,'outside_head_box':0,'bot':0}
    for r in range(4):
        for c in range(16):
            fs=(slice(r*fh,(r+1)*fh),slice(c*fw,(c+1)*fw)); a,b=A[fs],B[fs]
            rep['below_chin_diff']+=int((a[chin[r]+1:]!=b[chin[r]+1:]).any(2).sum())
            hd=slice(0,hb[1]); 
            d=(a!=b).any(2); d2=d.copy(); d2[:chin[r]+1,hb[0]:hb[2]]=False; rep['outside_head_box']+=int(d2.sum())
            bl=lambda f:int(((f[:chin[r]+1,:,:3].max(2)<12)&(f[:chin[r]+1,:,3]>128)).sum())
            if bl(b)>bl(a): rep['black_bad_frames'].append((r,c,bl(a),bl(b)))
    return A,B,rep
if __name__=='__main__':
    SP='/tmp/claude-0/s/831887272466/scratchpad/'
    for nm,live,new,x2,fw,fh,chin,hb in (('walk_x2',SP+'live',SP+'lv/walk_x2',True,192,288,(72,72,81,81),(30,0,162)),('run_x1',SP+'run',SP+'lv/run_x1',False,96,144,(36,36,40,40),(15,0,81))):
        A,B,rep=gates(live,new,x2,fw,fh,chin,hb); print(nm,json.dumps(rep)[:600])
        Image.fromarray(A).save(SP+f'lv/{nm}_live_sheet.png'); Image.fromarray(B).save(SP+f'lv/{nm}_new_sheet.png')
