import sys; sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/hr')
import numpy as np, cv2
from PIL import Image
LIVE='/tmp/claude-0/s/831887272466/scratchpad/live/'
rest=np.array(Image.open(LIVE+'male_rest_x2.png')); hair=np.array(Image.open(LIVE+'male_hair_ph_01_x2.png'))[...,0]; skin=np.array(Image.open(LIVE+'male_skin_ph_01_x2.png'))[...,0]; eyes=np.array(Image.open(LIVE+'male_eyes_ph_01_x2.png'))[...,0]
ROWS=['down','up','left','right']
def fr(a,r): return a[r*288:(r+1)*288,0:192]
for r,nm in enumerate(ROWS):
    R=fr(rest,r); H=fr(hair,r); K=fr(skin,r); E=fr(eyes,r)
    ks=np.where(K[:100]>20); print(nm,'skin rows',ks[0].min(),ks[0].max(),'cols',ks[1].min(),ks[1].max())
    # chin: lowest row of face skin above neck: rows <100
    cols=range(60,135)
    ear=[(y,(K[y]>20).sum()) for y in range(30,100)]
    print('  hair>6 rows',np.where(H>6)[0].min(),np.where(H>6)[0].max(),'alpha rows',np.where(R[...,3]>0)[0].min())
