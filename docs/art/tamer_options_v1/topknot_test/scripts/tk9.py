import numpy as np, cv2
from PIL import Image
ref=np.array(Image.open('../hr/tk3v_ref.png').convert('RGB')); o=np.array(Image.open('../hr/tk3v_out.png').convert('RGB'))
sh=np.array(Image.open('m_iris_sheet.png').convert('RGBA'))
def gray(a): return cv2.cvtColor(a,cv2.COLOR_RGB2GRAY).astype(np.float32)
res={}
for i,(name,r) in enumerate((('front',0),('side',2),('back',1))):
    x0=60+i*516; y0=220
    box=(slice(y0+250,y0+576),slice(x0-20,x0+404))   # body below head for alignment
    (dx,dy),resp=cv2.phaseCorrelate(gray(ref)[box],gray(o)[box]); print(name,'shift',round(dx,2),round(dy,2),round(resp,2))
    M=np.float32([[1,0,-dx],[0,1,-dy]]); oa=cv2.warpAffine(o,M,(1536,1024),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    crop=oa[y0:y0+576,x0:x0+384]
    bgc=np.median(np.concatenate([crop[:4].reshape(-1,3),crop[:,:4].reshape(-1,3)]),axis=0)
    d=np.abs(crop.astype(int)-bgc).sum(2); cand=(d<45).astype(np.uint8)
    n,lab=cv2.connectedComponents(cand,connectivity=4)
    edge=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])); edge=edge[edge>0]
    bg=np.isin(lab,edge); alpha=cv2.erode((~bg).astype(np.float32),np.ones((3,3),np.uint8))
    sa=cv2.resize(alpha,(192,288),interpolation=cv2.INTER_AREA)
    sm=cv2.resize(crop.astype(np.float32)*alpha[...,None],(192,288),interpolation=cv2.INTER_AREA)/np.maximum(sa[...,None],1e-3)
    fr=np.dstack([np.clip(sm,0,255),np.where(sa>0.5,255,0)]).astype(np.uint8)
    Image.fromarray(fr).save(f'rp3_{name}.png'); res[name]=(fr,sh[r*288:(r+1)*288,:192])
BG=(120,150,120,255); W=Image.new('RGBA',(3*480,2*576),BG)
for i,name in enumerate(('front','side','back')):
    for j,im in enumerate((res[name][1],res[name][0])):
        t=Image.new('RGBA',(192,288),BG); t.alpha_composite(Image.fromarray(im)); W.alpha_composite(t.crop((40,0,152,134)).resize((480,576),Image.NEAREST),(i*480,j*576))
W.save('rp3_cmp.png')
