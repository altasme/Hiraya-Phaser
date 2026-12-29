import numpy as np, cv2
from PIL import Image
bg=np.array(Image.open('bg_painted_2304x1280.png').convert('RGB'))
new=np.load('stage1.npy').copy()
H,W=bg.shape[:2]
hsv=cv2.cvtColor(bg,cv2.COLOR_RGB2HSV).astype(int); h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
lum=bg.astype(float)@np.array([.3,.59,.11])
# cream-like top-surface colours of the OLD art (not to be pasted)
cream=(h>=8)&(h<=26)&(s<165)&(v>150)&(lum>150)
polys={
 'left':[(872,477),(880,474),(887,467),(892,459),(901,451),(914,450),(925,454),(929,466),(942,462),(952,466),(957,474),(960,477),(981,479),(984,486),(986,511),(985,526),(974,530),(952,530),(942,532),(927,530),(922,522),(907,521),(885,516),(879,507),(879,497),(871,490)],
 'monitor':[(1030,485),(1072,489),(1072,517),(1058,517),(1058,526),(1069,528),(1069,536),(1035,536),(1034,527),(1042,525),(1042,517),(1030,517)],
 'papers':[(1242,515),(1265,515),(1267,520),(1272,533),(1272,540),(1254,541),(1252,543),(1237,543),(1235,538),(1231,529),(1235,525),(1242,524)],
 'right':[(1339,504),(1351,469),(1360,466),(1380,469),(1386,454),(1400,452),(1414,454),(1424,463),(1424,474),(1436,479),(1436,487),(1434,501),(1427,517),(1411,521),(1391,519),(1389,526),(1380,531),(1363,530),(1360,520),(1354,519),(1354,526),(1334,533),(1317,536),(1314,527),(1311,511),(1311,491),(1331,490),(1332,481),(1337,481),(1339,484)],
 'plantL':[(862,462),(884,462),(884,499),(862,499)],
}
log={}
allsel=None
sels=[]
for k,p in polys.items():
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.array(p,np.int32)],1); m=m>0
    if k=='plantL':
        g=(h>=28)&(h<=85)&(s>70)&(v>40); sel=m&g
    else: sel=m&~cream&~((h>=75)&(h<=110)&(v<170)&(s>40)&(k in ('monitor','papers')))
    sel=cv2.morphologyEx(sel.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))>0
    sel=ndimage_fill=sel
    sels.append(sel)
    log[k]=int(sel.sum())
allm=np.zeros((H,W),bool)
for q in sels: allm|=q
sh=np.zeros((H,W),np.float32); ys,xs=np.where(allm); 
sh2=np.zeros((H,W),np.float32); sh2[np.clip(ys+4,0,H-1),np.clip(xs+2,0,W-1)]=1
sh2=cv2.GaussianBlur(sh2,(0,0),2.2)
reg=np.zeros((H,W),bool); reg[466:552,864:1446]=True
f=(1-0.30*np.clip(sh2*1.6,0,1))*reg+(~reg)*1.0
new=(new.astype(np.float32)*f[...,None]).clip(0,255).astype(np.uint8)
new[allm]=bg[allm]
print(log)
Image.fromarray(new).save('stage2_props.png')
