import json,numpy as np
from PIL import Image
FW,FH=192,288
def load(g):
  m=json.load(open(f'{g}_manifest_x2.json'))
  d={'rest':np.array(Image.open(f'{g}_rest_x2.png').convert('RGBA'))}
  for l in m['layers']:
    d[l['slot']]=np.array(Image.open(l['file']).convert('RGBA'))
  return m,d
def comp(m,d,r,c=0):
  s=(slice(r*FH,(r+1)*FH),slice(c*FW,(c+1)*FW))
  rest=d['rest'][s].astype(float); out=rest[...,:3].copy()
  for l in m['layers']:
    t=l['default_tint']; t=np.array([int(t[i:i+2],16) for i in (1,3,5)])
    out+=d[l['slot']][s][...,0:1]/255*l['gain']*t
  return Image.fromarray(np.dstack([np.clip(out,0,255),rest[...,3]]).astype(np.uint8),'RGBA')
def view(im,box=(50,40,150,120),k=8):
  bg=Image.new('RGBA',im.size,(72,92,70,255)); bg.alpha_composite(im)
  return bg.crop(box).resize(((box[2]-box[0])*k,(box[3]-box[1])*k),Image.NEAREST)

from PIL import ImageDraw
from scipy import ndimage
KEYS=['skin','eyes','hair','pants','shoes','top']
def frame(d,r,c=0):
  s=(slice(r*FH,(r+1)*FH),slice(c*FW,(c+1)*FW))
  a=d['rest'][s][...,3].astype(float)/255
  # premultiplied stack: rest rgb, grey layers, alpha
  ch=[d['rest'][s][...,i].astype(float) for i in range(3)]+[d[k][s][...,0].astype(float) for k in KEYS]
  return np.dstack([x*a for x in ch]+[a])
def over(top,bot): return top+bot*(1-top[...,-1:])
def shift(x,dy): 
  o=np.zeros_like(x); o[dy:]=x[:-dy]; return o
