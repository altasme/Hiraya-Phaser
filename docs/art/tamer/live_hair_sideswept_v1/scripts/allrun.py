import sys; sys.path.insert(0,'.')
import prop, ghost, speck, gates, json, prune
import numpy as np
from PIL import Image
SP=prop.SP
cfg=[('walk_x2','live',True,192,288,(72,72,81,81),(48,144),(56,60,60,60),(30,0,162),prop.patches_x2),
     ('run_x1','run',False,96,144,(36,36,40,40),(24,72),(28,30,30,30),(15,0,81),prop.patches_x1),
     ('walk_x1','live1',False,96,144,(36,36,40,40),(24,72),(28,30,30,30),(15,0,81),prop.patches_x1)]
for nm,live,x2,fw,fh,chin,win,rm,hb,pf in cfg:
    prop.run(SP+live,pf(),SP+'lv/'+nm,x2,fw,fh,chin,win)
    g=ghost.clean(SP+'lv/'+nm,x2,fw,fh,chin)[0]; sp=speck.fix(SP+'lv/'+nm,x2,fw,fh,rm)
    pr=prune.prune(SP+live,SP+'lv/'+nm,x2,fw,fh,chin); print('pruned',pr)
    A,B,rep=gates.gates(SP+live,SP+'lv/'+nm,x2,fw,fh,chin,hb)
    # per-frame chin gate: allow dy extra rows
    Image.fromarray(A).save(SP+f'lv/{nm}_live_sheet.png'); Image.fromarray(B).save(SP+f'lv/{nm}_new_sheet.png')
    print(nm,'ghost',g,'speck',sp,json.dumps(rep))
