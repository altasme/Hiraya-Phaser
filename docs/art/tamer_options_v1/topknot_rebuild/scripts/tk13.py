import numpy as np, cv2
from PIL import Image
ref=np.array(Image.open('../hr/tk4h_ref.png').convert('RGB')); o=np.array(Image.open('../hr/tk4h_out.png').convert('RGB'))
sh=np.array(Image.open('m_iris_sheet.png').convert('RGBA'))
ROW={'front':0,'side':2,'back':1}; X0=48; Y0=250; S=4; TW,TH=448,536
def gray(a): return cv2.cvtColor(a,cv2.COLOR_RGB2GRAY).astype(np.float32)
def gen_head(i):
    x0=X0+i*496
    box=(slice(Y0+300,Y0+TH),slice(x0,x0+TW))     # collar/shoulders region
    (dx,dy),_=cv2.phaseCorrelate(gray(ref)[box],gray(o)[box])
    M=np.float32([[1,0,-dx],[0,1,-dy]]); oa=cv2.warpAffine(o,M,(1536,1024),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    crop=oa[Y0:Y0+TH,x0:x0+TW]
    key=np.array((255,0,255)); d=np.abs(crop.astype(int)-key).sum(2)
    mag=((crop[...,0]>150)&(crop[...,2]>150)&(crop[...,1]<110)).astype(np.uint8)
    n,lab=cv2.connectedComponents(mag,connectivity=4)
    edge=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])); edge=edge[edge>0]
    alpha=cv2.erode((~np.isin(lab,edge)).astype(np.float32),np.ones((3,3),np.uint8))
    sa=cv2.resize(alpha,(112,134),interpolation=cv2.INTER_AREA)
    sm=cv2.resize(crop.astype(np.float32)*alpha[...,None],(112,134),interpolation=cv2.INTER_AREA)/np.maximum(sa[...,None],1e-3)
    # despill magenta
    r,g,b=sm[...,0],sm[...,1],sm[...,2]; sp=np.clip(np.minimum(r,b)-g,0,255); sm[...,0]-=sp*0.5; sm[...,2]-=sp*0.5
    g_=np.dstack([np.clip(sm,0,255),np.where(sa>0.5,255,0)]).astype(np.uint8)
    full=np.zeros((288,192,4),np.uint8); full[0:134,40:152]=g_
    return full,(round(dx,2),round(dy,2))
if __name__=='__main__':
    BG=(120,150,120,255); W=Image.new('RGBA',(3*480,2*576),BG)
    for i,n in enumerate(('front','side','back')):
        g,sft=gen_head(i); print(n,'shift',sft); Image.fromarray(g).save(f'rp4_{n}.png')
        lv=sh[ROW[n]*288:(ROW[n]+1)*288,:192]
        for j,im in enumerate((lv,g)):
            t=Image.new('RGBA',(192,288),BG); t.alpha_composite(Image.fromarray(im)); W.alpha_composite(t.crop((40,0,152,134)).resize((480,576),Image.NEAREST),(i*480,j*576))
    W.save('rp4_cmp.png')
