import numpy as np, cv2
from PIL import Image
v2=np.array(Image.open('b2_a.png').convert('RGB')).astype(np.float32)
g=Image.open('../hr/counter1.png').convert('RGB')
x0,y0,x1,y1=790,330,1520,817
gen=np.array(g.resize((x1-x0,y1-y0),Image.LANCZOS)).astype(np.float32)
H,W=v2.shape[:2]
G=v2.copy(); G[y0:y1,x0:x1]=gen              # generated, same canvas
# --- colour-correct the stone top to the v2/original cream (rows 480-540, props/runner excluded)
orig=np.array(Image.open('bg_painted_2304x1280.png').convert('RGB')).astype(np.float32)
def mean(a,x,y,w,h): return a[y:y+h,x:x+w].reshape(-1,3).mean(0)
patches=[(1000,500,24,34),(1290,505,24,30),(900,525,40,15)]
gm=np.mean([mean(G,*p) for p in patches],0); vm=np.mean([mean(v2,*p) for p in patches],0)
print('gen',gm,'v2',vm)
top=np.zeros((H,W),np.float32); top[470:552,866:1443]=1
# only stone-ish pixels: bright & low saturation in gen
hsv=cv2.cvtColor(G.clip(0,255).astype(np.uint8),cv2.COLOR_RGB2HSV).astype(np.float32)
stone=((hsv[...,1]<95)&(hsv[...,2]>150)).astype(np.float32)
stone=cv2.GaussianBlur(stone*top,(0,0),1.0)
# runner exclusion
stone[:,1090:1218]=0
gain=vm/gm
Gc=G*(1+(gain-1)*stone[...,None])

K=np.load('Pmask.npy').astype(np.float32)
K=cv2.dilate(K,np.ones((3,3),np.uint8))
Kf=cv2.GaussianBlur(K,(0,0),0.8)[...,None]
Gp=Gc*(1-Kf)+v2*Kf
# --- box composite with feather onto v2
BX0,BX1,BY0,BY1=862,1447,466,641
m=np.zeros((H,W),np.float32); m[BY0:BY1,BX0:BX1]=1
m=cv2.GaussianBlur(m,(0,0),2.0)[...,None]
out=v2*(1-m)+Gp*m
Image.fromarray(out.clip(0,255).astype(np.uint8)).save('rp1.png')
a=Image.open('bg_painted_2304x1280.png').convert('RGB'); b=Image.fromarray(out.clip(0,255).astype(np.uint8)); c=Image.open('b2_a.png').convert('RGB')
box=(780,380,1530,700)
from PIL import ImageDraw
Wd=Image.new('RGB',(1500,2020),(20,20,20))
for i,(im,t) in enumerate(((a,'BEFORE: approved T1 arched'),(c,'v2 free mock'),(b,'AFTER: v3 paint pass (props restored)'))):
    Wd.paste(im.crop(box).resize((1500,640),Image.LANCZOS),(0,30+i*663)); ImageDraw.Draw(Wd).text((8,8+i*663),t,fill=(255,255,255))
Wd.save('ba_v3.png')
