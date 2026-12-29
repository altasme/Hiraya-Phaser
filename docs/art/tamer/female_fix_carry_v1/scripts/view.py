import sys; sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/tv6/tools/art')
import numpy as np
from PIL import Image
from tamer_layers_compose import compose_eng
def pv(f): bg=np.full(f.shape[:2]+(3,),(70,90,70),np.uint8); a=f[...,3:4]/255.; return (f[...,:3]*a+bg*(1-a)).astype(np.uint8)
def sheet(d,suffix): return np.array(compose_eng(d,'female',suffix=suffix))
