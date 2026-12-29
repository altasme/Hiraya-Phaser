import sys, json, numpy as np
from PIL import Image, ImageDraw
def sheet(ids,out,k=2,bgc=(255,0,255),d='occ_out',cols=3,cw=620):
    tiles=[]
    for i in ids:
        a=np.array(Image.open(f'{d}/{i}.png').convert('RGBA'))
        t=np.zeros(a.shape[:2]+(3,),np.uint8); t[:]=bgc
        al=a[...,3:4]>0; t=np.where(al,a[...,:3],t)
        im=Image.fromarray(t); kk=k
        while im.width*kk>cw and kk>1: kk-=1
        if im.width*kk>cw: im=im.resize((cw,int(im.height*cw/im.width)),Image.NEAREST); kk=1
        im=im.resize((im.width*kk,im.height*kk),Image.NEAREST)
        c=Image.new('RGB',(cw,im.height+14),(40,40,40)); c.paste(im,(0,14)); ImageDraw.Draw(c).text((2,1),i,fill=(255,255,255)); tiles.append(c)
    rows=[tiles[j:j+cols] for j in range(0,len(tiles),cols)]
    Hs=[max(t.height for t in r) for r in rows]
    S=Image.new('RGB',(cw*cols,sum(Hs)),(10,10,10)); y=0
    for r,hh in zip(rows,Hs):
        for j,t in enumerate(r): S.paste(t,(j*cw,y))
        y+=hh
    S.save(out)
if __name__=='__main__':
    sheet(sys.argv[2:],sys.argv[1])
