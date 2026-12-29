import sys; sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/tv6/tools/art')
import numpy as np
from PIL import Image
from tamer_layers_compose import compose_eng
SP='/tmp/claude-0/s/831887272466/scratchpad/'
B=np.array(compose_eng(SP+'lv/fem_x2','female',suffix='_x2')); Image.fromarray(B).save('fem_x2_new_sheet.png')
M=np.array(Image.open('live_male_x2_sheet.png'))
def pv(f): bg=np.full(f.shape[:2]+(3,),(70,90,70),np.uint8); a=f[...,3:4]/255.; return (f[...,:3]*a+bg*(1-a)).astype(np.uint8)
r=int(sys.argv[1]) if len(sys.argv)>1 else 3
c=int(sys.argv[2]) if len(sys.argv)>2 else 0
t=[pv(S[r*288+55:r*288+105,c*192+60:c*192+135]) for S in (M,B)]
Image.fromarray(np.hstack(t)).resize((150*7,50*7),Image.NEAREST).save('z.png')
