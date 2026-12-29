exec(open('view.py').read())
from scipy import ndimage
SP='/tmp/claude-0/s/831887272466/scratchpad/'
cfg=[('walk x2',SP+'lv/live_female_x2_sheet.png','new_x2_sheet.png',192,288,SP+'fx2/female_eyes_ph_01_x2.png','out_x2/female_eyes_ph_01_x2.png',SP+'live/male_eyes_ph_01_x2.png',100),
     ('walk x1',f'live_walk_x1_sheet.png','new_walk_x1_sheet.png',96,144,SP+'fx1/female_eyes_ph_01.png','out_x1_walk/female_eyes_ph_01.png',SP+'live1/male_eyes_ph_01.png',50),
     ('run x1','live_run_x1_sheet.png','new_run_x1_sheet.png',96,144,SP+'frun/female_eyes_ph_01.png','out_x1_run/female_eyes_ph_01.png',SP+'run/male_eyes_ph_01.png',50)]
def cen(E,r,c,fw,fh):
    e=E[r*fh:(r+1)*fh,c*fw:(c+1)*fw,0].astype(float); e[e<10]=0
    if e.sum()==0: return None
    ys,xs=np.mgrid[0:fh,0:fw]; return ((e*xs).sum()/e.sum(),(e*ys).sum()/e.sum())
for nm,lv,nw,fw,fh,el,en,em,lim in cfg:
    A=np.array(Image.open(lv)); B=np.array(Image.open(nw)); El=np.array(Image.open(el)); En=np.array(Image.open(en)); Em=np.array(Image.open(em))
    det=[];blk=[];out=[];
    for r in range(4):
        for c in range(16):
            a=A[r*fh:(r+1)*fh,c*fw:(c+1)*fw]; b=B[r*fh:(r+1)*fh,c*fw:(c+1)*fw]
            na=ndimage.label(a[...,3]>40,structure=np.ones((3,3)))[1]; nb=ndimage.label(b[...,3]>40,structure=np.ones((3,3)))[1]
            if nb>na: det.append((r,c,na,nb))
            ba=int(((a[...,3]>0)&(a[...,:3].max(2)<12)).sum()); bb=int(((b[...,3]>0)&(b[...,:3].max(2)<12)).sum())
            if bb>ba: blk.append((r,c,ba,bb))
            d=(np.abs(a.astype(int)-b.astype(int)).sum(2)>0); ys,xs=np.where(d)
            if len(ys) and ys.max()>lim+ (6 if fw==192 else 3)*0+ (4 if fw==192 else 2): out.append((r,c,int(ys.max())))
    print(nm,'| detached(new>live):',det,'| black(new>live):',blk,'| change below row',lim,':',out[:6],len(out))
    for r in (0,2,3):
        dev=[]
        ref=None
        for c in range(16):
            f=cen(En,r,c,fw,fh); m=cen(Em,r,c,fw,fh)
            if f is None or m is None: continue
            d=(f[0]-m[0],f[1]-m[1]); 
            if c==0: ref=d
            dev.append((round(d[0]-ref[0],2),round(d[1]-ref[1],2)))
        print('  eye f-m deviation vs col0 row',r,'max |dx|,|dy|:',max(abs(x) for x,y in dev),max(abs(y) for x,y in dev),'  (col0 f-m =',tuple(round(v,2) for v in ref),'; live f-m col0 =',tuple(round(cen(El,r,0,fw,fh)[i]-cen(Em,r,0,fw,fh)[i],2) for i in (0,1)),')')
