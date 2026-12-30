import sys; sys.path.insert(0,'.')
from beard3 import *
import cv2
def keep_largest(p):
    m=(p[...,3]>0).astype(np.uint8); n,lab,st,_=cv2.connectedComponentsWithStats(m,connectivity=8)
    k=1+np.argmax(st[1:,4]); p=p.copy(); p[...,3]=np.where(lab==k,255,0); return p
def rs(p,s):
    im=Image.fromarray(p); return np.array(im.resize((max(1,round(im.width*s)),max(1,round(im.height*s))),Image.BOX))
def build():
    af=load('angler_final_front_x2.png'); asd=load('angler_final_side_x2.png')
    pf,_=stub_piece(af,[(68,62),(114,62),(115,72),(108,79),(96,81),(84,79),(71,72)]); pf=keep_largest(pf)
    pro=load('prospector_final_front_x2.png'); pp,_=piece(pro,mous_mask(pro,(70,56,120,80)))
    prs=load('prospector_final_side_x2.png'); ps,_=piece(prs,mous_mask(prs,(60,60,100,90)))
    psd,osd=stub_piece(asd,[(62,66),(96,66),(98,84),(72,86),(64,78)]); psd=keep_largest(psd)
    return dict(stubF=recolour(pf),mousF=recolour(rs(pp,0.78)),mousS=recolour(rs(ps,0.85)),stubS=recolour(psd),osd=osd)
def apply_fh(fr,view,style,P):
    fr=fr.copy()
    if style=='none' or view=='back': return fr
    if view=='front':
        if style in('stubble','both'): paste(fr,P['stubF'],(96-P['stubF'].shape[1]//2,66))
        if style in('moustache','both'): paste(fr,P['mousF'],(96-P['mousF'].shape[1]//2,64))
    else:
        if style in('moustache','both'): paste(fr,P['mousS'],(71,67))
    return fr
