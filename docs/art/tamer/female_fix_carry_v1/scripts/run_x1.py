import sys
kind=sys.argv[1]   # walk | run
exec(open('gen.py').read())
D={'walk':(SP+'live1',SP+'fx1'),'run':(SP+'run',SP+'frun')}[kind]
work=f'work_{kind}'; os.makedirs(work,exist_ok=True)
for g,src in (('male',D[0]),('female',D[1])):
  for n in ['rest']+list(NAMES.values()):
    a=np.array(Image.open(f'{src}/{g}_{n}.png').convert('RGBA')); a2=np.repeat(np.repeat(a,2,0),2,1)
    Image.fromarray(a2).save(f'{work}/{g}_{n}_x2.png')
  m=json.load(open(f'{g}_manifest_x2.json')); json.dump(m,open(f'{work}/{g}_manifest_x2.json','w'))
# left/right mirror exactness of the ORIGINAL x1 female sheets
for n in ['rest']+list(NAMES.values()):
  a=np.array(Image.open(f'{D[1]}/female_{n}.png').convert('RGBA')).astype(int)
  d=[int(np.abs(a[2*144:3*144,c*96:(c+1)*96]-a[3*144:4*144,c*96:(c+1)*96][:,::-1]).max()) for c in range(16)]
  print('mirror',n,max(d),end='; ')
print()
os.chdir(work)
shutil.copy('../fx.py','.'); shutil.copy('../side.py','.')
sh=shifts(D[1],'female',False,96,144,cols=16)
if kind=='walk':
  sh2=shifts(SP+'fx2','female',True,192,288)
  offs={(r,c):((sh2[(r,c)][1],sh2[(r,c)][2]),(0,0)) for r in (1,2,3) for c in range(16)}
else:
  sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad/tv6/tools/art')
  from tamer_layers_compose import compose_eng
  Ms=np.array(compose_eng(D[0],'male',suffix=''))
  def ccen(r,c):
    p=Ms[r*144:r*144+70,c*96:(c+1)*96].astype(int); m=(p[...,0]>=190)&(p[...,1]>=170)&(p[...,2]>=120)&(p[...,3]>0); m[:28]=False
    ys,xs=np.where(m); return (xs.mean(),ys.mean())
  Em=np.array(Image.open(D[0]+'/male_eyes_ph_01.png')); Ef=np.array(Image.open(D[1]+'/female_eyes_ph_01.png'))
  def ecen(E,r,c):
    e=E[r*144:(r+1)*144,c*96:(c+1)*96,0].astype(float); e[e<10]=0
    if e.sum()==0: return None
    ys,xs=np.mgrid[0:144,0:96]; return ((e*xs).sum()/e.sum(),(e*ys).sum()/e.sum())
  offs={}
  for r in (1,2,3):
    rr=2 if r==3 else r
    c0=ccen(rr,0); e0=(ecen(Ef,rr,0),ecen(Em,rr,0))
    for c in range(16):
      cc=ccen(rr,c); bx=int(round(2*(cc[0]-c0[0]))); by=int(round(2*(cc[1]-c0[1])))
      hx,hy=sh[(r,c)][1],sh[(r,c)][2]
      ddx=ddy=0
      if e0[0] is not None and ecen(Ef,rr,c) is not None:
        ef,em=ecen(Ef,rr,c),ecen(Em,rr,c); ddx=int(round(2*((ef[0]-em[0])-(e0[0][0]-e0[1][0])))); ddy=int(round(2*((ef[1]-em[1])-(e0[0][1]-e0[1][1]))))
      offs[(r,c)]=((bx,by),(2*hx-bx,2*hy-by),(5-ddx,2-ddy))
  print('run offsets row2',[offs[(2,c)] for c in range(16)])
NAPE_A=float(os.environ.get('NA','1')); NAPE_OL=float(os.environ.get('OL','0.45')); NAPE_HV=float(os.environ.get('HV','1.15'))
Fnew,log=run_sheet('.', None, offs)
# downscale only changed 2x2 blocks into copies of the original x1 layers
out=f'../out_x1_{kind}'; os.makedirs(out,exist_ok=True)
Fo=load('female')[1]
names=['rest']+KEYS
def prem(d):
  a=d['rest'][...,3].astype(float)/255
  chs=[d['rest'][...,i].astype(float)*a for i in range(3)]+[d[k][...,0].astype(float)*a for k in KEYS]+[a]
  return np.stack(chs,-1)
Pn,Po=prem(Fnew),prem(Fo)
H,W=Pn.shape[:2]
blk=lambda P:P.reshape(H//2,2,W//2,2,-1).mean((1,3))
Bn,Bo=blk(Pn),blk(Po)
# changed block: any underlying x2 pixel differs
dif=(np.abs(Pn-Po).max(-1)>1e-6).reshape(H//2,2,W//2,2).any((1,3))
a=Bn[...,-1]; okm=dif&(a>1e-3)
for j,nm in enumerate(['rest']+list(NAMES.values())):
  orig=np.array(Image.open(f'{D[1]}/female_{nm}.png').convert('RGBA'))
  new=orig.copy()
  if nm=='rest':
    for i in range(3): new[...,i]=np.where(dif,np.where(okm,np.clip(np.round(Bn[...,i]/np.where(okm,a,1)),0,255),0),orig[...,i])
    new[...,3]=np.where(dif,np.clip(np.round(a*255),0,255),orig[...,3])
  else:
    k=KEYS[j-1]; v=np.where(okm,Bn[...,3+j-1]/np.where(okm,a,1),0); g=np.clip(np.round(v),0,255)
    for i in range(3): new[...,i]=np.where(dif,g,orig[...,i])
    new[...,3]=np.where(dif,np.clip(np.round(a*255),0,255),orig[...,3])
  Image.fromarray(new).save(f'{out}/female_{nm}.png')
shutil.copy(f'{D[1]}/female_manifest.json',out)
print('changed x1 px',int(dif.sum()))
