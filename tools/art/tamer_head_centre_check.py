import sys, numpy as np
from PIL import Image
def load(p,z): 
    a=np.asarray(Image.open(p).convert('RGBA'))[...,3]>40; return a,z
def cx(a,y0,y1):
    s=a[y0:y1]; xs=np.where(s.any(0))[0]; w=s.sum(0); 
    return (w*np.arange(len(w))).sum()/w.sum() if w.sum() else float('nan')
def check(old,new,z_old,z_new,name,cols=range(16)):
    A=np.asarray(Image.open(old).convert('RGBA'))[...,3]>40; B=np.asarray(Image.open(new).convert('RGBA'))[...,3]>40
    out=[]
    for r in range(4):
        for c in cols:
            fa=A[r*144*z_old:(r+1)*144*z_old, c*96*z_old:(c+1)*96*z_old]; fb=B[r*144*z_new:(r+1)*144*z_new, c*96*z_new:(c+1)*96*z_new]
            top=np.where(fa.any(1))[0][0]/z_old; topb=np.where(fb.any(1))[0][0]/z_new
            y0,y1=top+6,top+36
            hcx_o=cx(fa,int(y0*z_old),int(y1*z_old))/z_old; hcx_n=cx(fb,int(y0*z_new),int(y1*z_new))/z_new
            # torso band (below chin region, tunic rows)
            t0,t1=top+50,top+66
            tcx_o=cx(fa,int(t0*z_old),int(t1*z_old))/z_old; tcx_n=cx(fb,int(t0*z_new),int(t1*z_new))/z_new
            out.append((r,c,round(hcx_n-hcx_o,2),round(tcx_n-tcx_o,2),round(topb-top,2)))
    dh=np.array([o[2] for o in out]); dt=np.array([o[3] for o in out]); dtop=np.array([o[4] for o in out])
    print(name,'head-centre shift new-old px@1x: max|d|=%.2f mean=%.2f | torso-centre shift max|d|=%.2f | head-top shift max|d|=%.2f | frames>0.3:'%(np.abs(dh).max(),dh.mean(),np.abs(dt).max(),np.abs(dtop).max()),[(o[0],o[1],o[2]) for o in out if abs(o[2])>0.3][:8])
    return out
