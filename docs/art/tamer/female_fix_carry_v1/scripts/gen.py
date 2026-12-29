# Carry QA's female fix (side.py/fx.py logic, unchanged) through every column / sheet.
import sys,os,json,shutil
sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/lv')
exec(open('fx.py').read())
_s=open('side.py').read()
_s=_s.replace("headline=np.where(x<94,84,83)","headline=np.where(x<94+NX,84+NY,83+NY)").replace("head&=(y<72)|near|(y<76)","head&=(y<72+NY)|near|(y<76+NY)").replace("col[...,-1]=outer","col[...,-1]=outer*NAPE_A").replace("col[...,0]=35*edge; col[...,1]=16*edge; col[...,2]=12*edge","col[...,0]=35*edge*NAPE_OL; col[...,1]=16*edge*NAPE_OL; col[...,2]=12*edge*NAPE_OL").replace("col[...,3+KEYS.index('hair')]=val*inner","col[...,3+KEYS.index('hair')]=val*inner*NAPE_HV")
assert 'NX,84+NY' in _s and '72+NY' in _s
OX=OY=0; NX=NY=0; NAPE_OL=1.0; NAPE_HV=1.0; NAPE_A=1.0
exec(_s)
from shifts import shifts
SP='/tmp/claude-0/s/831887272466/scratchpad/'
def sxy(a,dx,dy):
  o=np.zeros_like(a); h,w=a.shape[:2]
  ys=slice(max(dy,0),h+min(dy,0)); yd=slice(max(-dy,0),h+min(-dy,0))
  xs=slice(max(dx,0),w+min(dx,0)); xd=slice(max(-dx,0),w+min(-dx,0))
  o[ys,xs]=a[yd,xd]; return o
_frame0=frame
def frame(d,r,c=None):
  return sxy(_frame0(d,r,CUR_C),-OX,-OY)
def masks(d,r,c=None):
  s=(slice(r*FH,(r+1)*FH),slice(CUR_C*FW,(CUR_C+1)*FW))
  return {k:sxy(d[k][s][...,0],-OX,-OY) for k in KEYS}, sxy(d['rest'][s].astype(int),-OX,-OY)
def result(r=2):
  f,m,head,body,collar=build(r)
  nap=sxy(nape(f,r),NX,NY)
  out=over(np.roll(shift(head,DY),DX,axis=1),over(body,nap))
  lab,k=ndimage.label(out[...,-1]>0.3,structure=np.ones((3,3)))
  if k>1:
    big=np.argmax(np.bincount(lab.ravel())[1:])+1; out[(lab!=big)&(lab>0)]=0
  lum=np.array(rgb(out)).astype(int)[...,:3].sum(-1)
  yy,xx=np.mgrid[0:FH,0:FW]
  dot=(yy>=78)&(yy<=86)&(xx>=96)&(xx<=118)&(lum<50)
  med=np.dstack([ndimage.median_filter(out[...,c],3) for c in range(out.shape[-1])])
  return np.where(dot[...,None],med,out)
LK=['skin','eyes','hair','pants','shoes','top']
NAMES={'skin':'skin_ph_01','eyes':'eyes_ph_01','hair':'hair_ph_01','pants':'pants_ph_01','shoes':'shoes_ph_01','top':'top_ph_01'}
def write_back(Fnew,res,r,c):
  """res: stack in col0 space; put changed pixels into Fnew (dict name->array) for cell (r,c)"""
  s=(slice(r*FH,(r+1)*FH),slice(c*FW,(c+1)*FW))
  res=sxy(res,OX,OY)
  f0=_frame0(F,r,c)
  ch=np.abs(res-f0).max(-1)>0.5
  a=res[...,-1]; ok=ch&(a>1e-3)
  gone=ch&~ok
  R=Fnew['rest'][s]; 
  for i in range(3):
    v=np.where(ok,res[...,i]/np.where(ok,a,1),0); R[...,i]=np.where(ch,np.clip(np.round(v),0,255),R[...,i])
  R[...,3]=np.where(ch,np.clip(np.round(a*255),0,255),R[...,3])
  for j,k in enumerate(KEYS):
    L_=Fnew[k][s]; v=np.where(ok,res[...,3+j]/np.where(ok,a,1),0)
    g=np.clip(np.round(v),0,255)
    for i in range(3): L_[...,i]=np.where(ch,g,L_[...,i])
    L_[...,3]=np.where(ch,R[...,3],L_[...,3])
  return int(ch.sum())
def run_sheet(srcdir,outdir,offs,mirror_check=True):
  global F,M,mm,fm,CUR_C,OX,OY,NX,NY,DX,DY
  mm,M=load('male'); fm,F=load('female')
  Fnew={k:v.copy() for k,v in F.items()}
  log={}
  for c in range(16):
    for r in (2,1):
      CUR_C=c; (OX,OY),(NX,NY)=offs[(r,c)][:2]
      DX,DY=offs[(r,c)][2] if len(offs[(r,c)])>2 else (5,2)
      if os.environ.get('EVEN'): DX=2*int(np.ceil(DX/2)); DY=2*int(np.ceil(DY/2))
      res=result(2) if r==2 else back()
      log[(r,c)]=write_back(Fnew,res,r,c)
    # right = mirror of left (whole cell)
    sl=(slice(2*FH,3*FH),slice(c*FW,(c+1)*FW)); sr=(slice(3*FH,4*FH),slice(c*FW,(c+1)*FW))
    for k in Fnew: Fnew[k][sr]=Fnew[k][sl][:,::-1]
  return Fnew,log
