exec(open('side.py').read())
from PIL import ImageOps,ImageFont
def bg(im,box):
  b=Image.new('RGBA',im.size,(72,92,70,255)); b.alpha_composite(im); return b.crop(box).resize(((box[2]-box[0])*4,(box[3]-box[1])*4),Image.NEAREST)
new=[rgb(frame(F,0)),rgb(back()),rgb(result(2))]
new.append(ImageOps.mirror(new[2]))
rows=[('Male Tamer (basis)',[rgb(frame(M,r),mm) for r in range(4)]),('Female now',[rgb(frame(F,r)) for r in range(4)]),('Female fixed (proposed)',new)]
box=(36,6,156,112); w,h=480,424
o=Image.new('RGB',(w*4,(h+44)*3),(30,36,30)); d=ImageDraw.Draw(o)
for i,(name,ims) in enumerate(rows):
  d.text((14,i*(h+44)+8),name,fill=(255,230,120),font=ImageFont.load_default(28))
  for j,im in enumerate(ims): o.paste(bg(im,box),(j*w,i*(h+44)+44))
o.save('female_fix.png')
a=np.array(frame(F,3)); b=np.array(frame(F,2))[:, ::-1]
print('female right vs mirrored left max diff',np.abs(a-b).max())
for n,im in zip(('front','back','left'),new):
  al=np.array(im)[...,3]>40; lab,k=ndimage.label(al,structure=np.ones((3,3))); print(n,'detached pieces',k-1)
