exec(open('view.py').read())
SP='/tmp/claude-0/s/831887272466/scratchpad/'
cfg=[('out_x2','_x2',SP+'lv/live_female_x2_sheet.png','female_rest_x2.png'),
     ('out_x1_walk','',  'live_walk_x1_sheet.png','female_rest.png'),
     ('out_x1_run','',  'live_run_x1_sheet.png','female_rest.png')]
for d,sfx,lv,rn in cfg:
    A=np.array(Image.open(lv)); B=sheet(d,sfx)
    nb=(B[...,3]>0)&(B[...,:3].max(2)<12); ob=(A[...,3]>0)&(A[...,:3].max(2)<12)
    fix=nb&~ob
    R=np.array(Image.open(f'{d}/{rn}'))
    R[fix,0]=35; R[fix,1]=16; R[fix,2]=12
    Image.fromarray(R).save(f'{d}/{rn}')
    B2=sheet(d,sfx); Image.fromarray(B2).save({'out_x2':'new_x2_sheet.png','out_x1_walk':'new_walk_x1_sheet.png','out_x1_run':'new_run_x1_sheet.png'}[d])
    print(d,'black px recoloured',int(fix.sum()),'remaining black frames>live:',sum(1 for r in range(4) for c in range(16) if ((B2[r*(A.shape[0]//4):(r+1)*(A.shape[0]//4),c*(A.shape[1]//16):(c+1)*(A.shape[1]//16),3]>0)&(B2[r*(A.shape[0]//4):(r+1)*(A.shape[0]//4),c*(A.shape[1]//16):(c+1)*(A.shape[1]//16),:3].max(2)<12)).sum()>((A[r*(A.shape[0]//4):(r+1)*(A.shape[0]//4),c*(A.shape[1]//16):(c+1)*(A.shape[1]//16),3]>0)&(A[r*(A.shape[0]//4):(r+1)*(A.shape[0]//4),c*(A.shape[1]//16):(c+1)*(A.shape[1]//16),:3].max(2)<12)).sum()))
