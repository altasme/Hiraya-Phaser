from PIL import Image
import numpy as np
a=np.asarray(Image.open('../cb/tamer_m_turn_b.png').convert('RGB')).astype(np.float32)
m=np.clip((np.minimum(a[...,0],a[...,2])-a[...,1]-20)/215,0,1)
al=1-m
col=np.clip((a-m[...,None]*np.array([255,0,255]))/np.maximum(al,0.05)[...,None],0,255)
al[al<0.08]=0
Image.fromarray(np.dstack([col,al*255]).astype(np.uint8),'RGBA').crop((540,30,990,970)).save('side.png')
