import numpy as np, cv2
from PIL import Image
ref=np.array(Image.open('../hr/tk3v_ref.png').convert('RGB')); o=np.array(Image.open('../hr/tk3v_out.png').convert('RGB'))
sh=np.array(Image.open('m_iris_sheet.png').convert('RGBA'))
EXT=40
def gray(a): return cv2.cvtColor(a,cv2.COLOR_RGB2GRAY).astype(np.float32)
def gen_ext(i):
    x0=60+i*516; y0=220
    box=(slice(y0+250,y0+576),slice(x0-20,x0+404))
    (dx,dy),_=cv2.phaseCorrelate(gray(ref)[box],gray(o)[box])
    M=np.float32([[1,0,-dx],[0,1,-dy]]); oa=cv2.warpAffine(o,M,(1536,1024),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    crop=oa[y0-2*EXT:y0+576,x0:x0+384]
    bgc=np.median(np.concatenate([crop[:4].reshape(-1,3),crop[:,:4].reshape(-1,3)]),axis=0)
    d=np.abs(crop.astype(int)-bgc).sum(2); cand=(d<45).astype(np.uint8)
    n,lab=cv2.connectedComponents(cand,connectivity=4)
    edge=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])); edge=edge[edge>0]
    alpha=cv2.erode((~np.isin(lab,edge)).astype(np.float32),np.ones((3,3),np.uint8))
    h=(288+EXT)
    sa=cv2.resize(alpha,(192,h),interpolation=cv2.INTER_AREA)
    sm=cv2.resize(crop.astype(np.float32)*alpha[...,None],(192,h),interpolation=cv2.INTER_AREA)/np.maximum(sa[...,None],1e-3)
    return np.dstack([np.clip(sm,0,255),np.where(sa>0.5,255,0)]).astype(np.uint8)
if __name__=='__main__':
    for i,n in enumerate(('front','side','back')):
        g=gen_ext(i); ys=np.where(g[...,3].max(1)>0)[0]; print(n,'top row (ext coords)',ys.min(),'-> frame y',ys.min()-EXT)
        Image.fromarray(g).save(f'rp3e_{n}.png')
