exec(open('gen.py').read())
import time
sh=shifts(SP+'fx2','female',True,192,288)
offs={(r,c):((sh[(r,c)][1],sh[(r,c)][2]),(0,0)) for r in (1,2,3) for c in range(16)}
t=time.time(); Fnew,log=run_sheet('.', 'out_x2', offs)
os.makedirs('out_x2',exist_ok=True)
for k in Fnew:
  nm='rest' if k=='rest' else NAMES[k]
  Image.fromarray(Fnew[k].astype(np.uint8)).save(f'out_x2/female_{nm}_x2.png')
shutil.copy('female_manifest_x2.json','out_x2/')
print('time',time.time()-t); print({k:v for k,v in log.items() if k[1] in (0,6,8)})
