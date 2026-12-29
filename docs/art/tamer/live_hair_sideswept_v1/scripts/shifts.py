import numpy as np, sys
from PIL import Image
def load(d,pre,x2):
    s='_x2' if x2 else ''
    return [np.array(Image.open(f'{d}/{pre}_{n}{s}.png'))[...,0] for n in ('skin_ph_01','eyes_ph_01')]+[np.array(Image.open(f'{d}/{pre}_hair_ph_01{s}.png'))[...,0], np.array(Image.open(f'{d}/{pre}_rest{s}.png'))]
def shifts(d,pre,x2,fw,fh,cols=16,chin=(72,72,81,81)):
    K,E,H,R=load(d,pre,x2); out={}
    for r in range(4):
        s=lambda A,c: A[r*fh:(r+1)*fh, c*fw:(c+1)*fw]
        h=int(chin[r]*fh/288)+1 if not x2 else chin[r]+1
        ref=((s(K,0)>20)|(s(E,0)>10))[:h]
        for c in range(cols):
            cur=((s(K,c)>20)|(s(E,c)>10))[:h]; best=(1e9,0,0)
            for dy in range(-10,11):
                for dx in range(-10,11):
                    sh=np.roll(np.roll(ref,dy,0),dx,1); 
                    m=slice(max(dy,0),None); e=int((sh[max(dy,0):,:]!=cur[max(dy,0):,:]).sum())
                    if e<best[0]: best=(e,dx,dy)
            out[(r,c)]=best
    return out
if __name__=='__main__':
    o=shifts(sys.argv[1],sys.argv[2],sys.argv[3]=='x2',int(sys.argv[4]),int(sys.argv[5]))
    for r in range(4): print(r,[(o[(r,c)][1],o[(r,c)][2],o[(r,c)][0]) for c in range(16)])
