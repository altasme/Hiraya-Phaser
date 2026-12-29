import sys; sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/tv6/tools/art')
import numpy as np
from PIL import Image
from tamer_layers_compose import compose_eng
SP='/tmp/claude-0/s/831887272466/scratchpad/'
def pv(f): bg=np.full(f.shape[:2]+(3,),(70,90,70),np.uint8); a=f[...,3:4]/255.; return (f[...,:3]*a+bg*(1-a)).astype(np.uint8)
A=np.array(Image.open('live_female_x2_sheet.png')); B=np.array(compose_eng(SP+'lv/fem_x2','female',suffix='_x2')); Image.fromarray(B).save('fem_x2_new_sheet.png')
M=np.array(Image.open('live_male_x2_sheet.png'))
rows=[np.hstack([pv(S[r*288+30:r*288+125,56:146]) for r in (1,3)]) for S in (M,A,B)]
big=np.vstack([np.hstack([rows[0],rows[1]]),np.hstack([rows[2],rows[2]*0+rows[2]])]) if False else np.vstack(rows)
Image.fromarray(big).resize((big.shape[1]*4,big.shape[0]*4),Image.NEAREST).save('fem_cmp2.png'); print(big.shape)
