import sys
from PIL import Image, ImageDraw
def grid(src,box,k,out,step=10):
    im=Image.open(src).convert('RGB'); x0,y0,x1,y1=box
    c=im.crop(box).resize(((x1-x0)*k,(y1-y0)*k),Image.NEAREST); d=ImageDraw.Draw(c)
    for x in range((x0//step+1)*step,x1,step):
        major=x%50==0
        d.line([((x-x0)*k,0),((x-x0)*k,(y1-y0)*k)],fill=(255,255,0) if major else (255,255,255),width=1) if major else d.line([((x-x0)*k,0),((x-x0)*k,6)],fill=(255,255,255))
        if major: d.text(((x-x0)*k+2,2),str(x),fill=(255,255,0))
    for y in range((y0//step+1)*step,y1,step):
        major=y%50==0
        d.line([(0,(y-y0)*k),((x1-x0)*k,(y-y0)*k)],fill=(255,255,0),width=1) if major else d.line([(0,(y-y0)*k),(6,(y-y0)*k)],fill=(255,255,255))
        if major: d.text((2,(y-y0)*k+2),str(y),fill=(255,255,0))
    c.save(out)
if __name__=='__main__':
    grid(sys.argv[1],tuple(map(int,sys.argv[2:6])),int(sys.argv[6]),sys.argv[7])
