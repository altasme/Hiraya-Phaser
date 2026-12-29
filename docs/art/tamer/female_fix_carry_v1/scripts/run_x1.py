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
  R=np.array(Image.open(D[0]+'/male_rest.png')).astype(int)
  def body(r,c,dx,dy): return R[r*144+43+dy:r*144+65+dy, c*96+30+dx:c*96+68+dx,:3]
  offs={}
  for r in (1,2,3):
    for c in range(16):
      ref=body(r,0,0,0); best=None
      for dy in range(-5,6):
        for dx in range(-5,6):
          e=np.abs(body(r,c,dx,dy)-ref).sum()
          if best is None or e<best[0]: best=(e,dx,dy)
      hx,hy=sh[(r,c)][1],sh[(r,c)][2]; bx=best[1]
      offs[(r,c)]=((2*bx,2*hy),(2*(hx-bx),0))
  print('run offsets row2',[offs[(2,c)] for c in range(16)])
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
