exec(open('view.py').read())
import glob
SP='/tmp/claude-0/s/831887272466/scratchpad/'
import sys
kind=sys.argv[1]; d=f'out_x1_{kind}'
A=np.array(Image.open(f'live_{kind}_x1_sheet.png'))
if kind=='run':
    R=np.array(Image.open(f'{d}/female_rest.png')); Hh=np.array(Image.open(f'{d}/female_hair_ph_01.png'))
    n=0
    for c in range(16):
        y0=2*144+28; y1=2*144+62; x0=c*96+20; x1=c*96+80
        for x in range(x0,x1):
            for y in range(y0,y1):
                if R[y,x,3]>0: continue
                up=[yy for yy in range(y-1,y-4,-1) if Hh[yy,x,0]>40 and R[yy,x,3]>200]
                dn=[yy for yy in range(y+1,y+4) if R[yy,x,3]>200 and R[yy,x,0]>150]
                if up and dn and (y-up[0])<=1 and True:
                    R[y,x]=(0,0,0,255); v=int(Hh[up[0],x,0]*0.8); Hh[y,x]=(v,v,v,255); n+=1
    print('nape slivers filled',n)
    Image.fromarray(R).save(f'{d}/female_rest.png'); Image.fromarray(Hh).save(f'{d}/female_hair_ph_01.png')
B=sheet(d,'')
fix=((B[...,3]>0)&(B[...,:3].max(2)<12))&~((A[...,3]>0)&(A[...,:3].max(2)<12))
R=np.array(Image.open(f'{d}/female_rest.png')); R[fix,0]=35;R[fix,1]=16;R[fix,2]=12; Image.fromarray(R).save(f'{d}/female_rest.png'); print('black recoloured',int(fix.sum()))
for f in glob.glob(f'{d}/female_*.png'):
    a=np.array(Image.open(f))
    for c in range(16): a[3*144:4*144,c*96:(c+1)*96]=a[2*144:3*144,c*96:(c+1)*96][:,::-1]
    Image.fromarray(a).save(f)
B=sheet(d,''); Image.fromarray(B).save(f'new_{kind}_x1_sheet.png')
Ms=np.array(compose_eng(SP+('run' if kind=='run' else 'live1'),'male',suffix=''))
tiles=[]
for c in range(6,14):
    tiles.append(np.vstack([pv(S[2*144+22:2*144+58,c*96+24:c*96+64]) for S in (Ms,A,B)]))
im=np.hstack(tiles); Image.fromarray(im).resize((im.shape[1]*4,im.shape[0]*4),Image.NEAREST).save('z.png'); print(im.shape)
