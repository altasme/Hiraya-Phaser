import numpy as np, sys
from PIL import Image
def frames(path,z,row):
    a=np.asarray(Image.open(path).convert('RGBA'))
    for c in range(16): yield c,a[row*144*z:(row+1)*144*z, c*96*z:(c+1)*96*z]
def metric(f,z):
    al=f[...,3]>40; top=np.where(al.any(1))[0][0]; T=top/z
    r,g,b=[f[...,i].astype(int) for i in range(3)]
    cream=al&(r>215)&(g>195)&(b>165)
    rows=[y for y in range(int((T+14)*z),int((T+64)*z)) if cream[y].sum()>6*z]
    if not rows: return None
    xs=np.where(cream[rows[0]:rows[0]+2*z].any(0))[0]; col=(xs.min()+xs.max())/2/z
    sk=al&(r>200)&(g>120)&(b>60)&(r-b>60)&(g<200)
    cy=rows[0]; ys=slice(cy-int(12*z),cy-int(2*z)); ex=np.where(sk[ys].any(0))[0]; xl=ex[ex<col*z]; xr=ex[ex>=col*z]
    ears=(xl.min()+xr.max())/2/z if len(xl) and len(xr) else float('nan')
    band=al[cy-int(34*z):cy-int(6*z)]; w=band.sum(0); hc=(w*np.arange(len(w))).sum()/w.sum()/z
    return round(hc-col,2),round(ears-col,2),round(col,2)
def run(path,z,name,row=1):
    v=[(c,metric(f,z)) for c,f in frames(path,z,row)]; v=[(c,m) for c,m in v if m]
    hm=[m[0] for c,m in v]; ee=[m[1] for c,m in v]
    print(name,'| %d frames | head-mass minus collar centre: min %.2f max %.2f | ears-centre minus collar centre: min %.2f max %.2f'%(len(v),min(hm),max(hm),np.nanmin(ee),np.nanmax(ee)))
if __name__=='__main__':
    for p,z,n in [('w_f1/live_check.png',1,'OLD afc2a53 female back x1'),('fb1/live_check.png',1,'NEW mock female back x1')]: run(p,z,n)
