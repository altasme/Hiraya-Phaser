exec(open('fx.py').read())
mm,M=load('male'); fm,F=load('female')
DY=2
DX=5
def rgb(f,m=fm):
  a=f[...,-1]; sa=np.where(a>0,a,1)
  out=np.stack([f[...,0],f[...,1],f[...,2]],-1)/sa[...,None]
  for l in m['layers']:
    t=l['default_tint']; t=np.array([int(t[i:i+2],16) for i in (1,3,5)])
    out+=(f[...,3+KEYS.index(l['slot'])]/sa)[...,None]/255*l['gain']*t
  return Image.fromarray(np.dstack([np.clip(out,0,255),a*255]).astype(np.uint8),'RGBA')
def masks(d,r,c=0):
  s=(slice(r*FH,(r+1)*FH),slice(c*FW,(c+1)*FW))
  return {k:d[k][s][...,0] for k in KEYS}, d['rest'][s].astype(int)
def build(r=2):
  f=frame(F,r); m=frame(M,r)
  g,rest=masks(F,r); y,x=np.mgrid[0:FH,0:FW]
  # female collar pixels (cream + its outline) are removed from the head cut
  img=np.array(rgb(f)).astype(int)
  cream=(img[...,0]>190)&(img[...,1]>175)&(img[...,2]>130)&(y>=74)&(y<92)&(g['eyes']<10)&(g['skin']<60)
  collarzone=ndimage.binary_dilation(cream,iterations=3)
  colored=(g['hair']>10)|(g['skin']>10)|(g['eyes']>10)
  headline=np.where(x<94,84,83)  # first body row
  head=(y<headline)&~(cream)&~(collarzone&~colored&(y>=77))
  # outline pixels touching the old collar from above but belonging to the head stay only next to hair/skin
  near=ndimage.binary_dilation(colored&~cream,iterations=2)
  head&=(y<72)|near|(y<76)
  head_px=f*head[...,None]
  # body: male collar and shoulders (identical body), head pixels removed
  mg,mrest=masks(M,r)
  mimg=np.array(rgb(m,mm)).astype(int)
  mcream=(mimg[...,0]>185)&(mimg[...,1]>165)&(mimg[...,2]>125)&(y>=76)&(y<100)&(mg['eyes']<10)&(mg['skin']<60)
  collar=ndimage.binary_dilation(mcream,iterations=3)&(y>=80)&((mg['hair']<10)&(mg['skin']<10)|mcream|(y>=88))
  body=np.where((y>=100)[...,None],f,0.0)
  body=np.where((((y>=88)&(y<100))|collar)[...,None],m,body)
  return f,m,head_px,body,collar

def nape(f,r=2,dy=DY):
  g,rest=masks(F,r)
  area=g['hair'][74:82,100:112]; val=np.median(area[area>10])*0.86
  k=8
  def poly(pts):
    im=Image.new('L',(FW*k,FH*k),0); ImageDraw.Draw(im).polygon([(px*k,py*k) for px,py in pts],fill=255)
    return np.array(im.resize((FW,FH),Image.LANCZOS)).astype(float)/255
  line=rest[...,0:3]
  outer=poly([(93,74),(117,72),(115,77),(112.6,80),(112,83),(108,85),(99,87),(94,84)])
  inner=poly([(93,74),(116,72),(114,76.4),(111.4,79.6),(110.8,82.4),(107.5,84),(99,85.6),(94.6,83)])
  col=np.zeros((FH,FW,len(KEYS)+4))
  edge=np.clip(outer-inner,0,1)
  col[...,0]=35*edge; col[...,1]=16*edge; col[...,2]=12*edge
  col[...,3+KEYS.index('hair')]=val*inner
  col[...,-1]=outer
  return col
def result(r=2):
  f,m,head,body,collar=build(r)
  out=over(np.roll(shift(head,DY),DX,axis=1),over(body,nape(f,r)))
  lab,k=ndimage.label(out[...,-1]>0.3,structure=np.ones((3,3)))
  if k>1:
    big=np.argmax(np.bincount(lab.ravel())[1:])+1; out[(lab!=big)&(lab>0)]=0
  lum=np.array(rgb(out)).astype(int)[...,:3].sum(-1)
  yy,xx=np.mgrid[0:FH,0:FW]
  dot=(yy>=78)&(yy<=86)&(xx>=96)&(xx<=118)&(lum<50)
  med=np.dstack([ndimage.median_filter(out[...,c],3) for c in range(out.shape[-1])])
  return np.where(dot[...,None],med,out)

def back():
  f=frame(F,1); m=frame(M,1); g,_=masks(F,1); mg,_=masks(M,1)
  y,x=np.mgrid[0:FH,0:FW]; H=3+KEYS.index('hair'); S=3+KEYS.index('skin')
  out=f.copy()
  # remove the two bright specks by the ears
  img=np.array(rgb(f)).astype(int)
  speck=(img[...,0]>190)&(y>54)&(y<66)&(x>70)&(x<122)&ndimage.binary_dilation((g['hair']>60),iterations=2)
  lum=img[...,:3].sum(-1)
  speck&=lum>ndimage.median_filter(lum,7)+60
  speck=ndimage.binary_dilation(speck,iterations=1)
  for c in range(f.shape[-1]):
    med=ndimage.median_filter(f[...,c],9); out[...,c]=np.where(speck,med,out[...,c])
  # lower back of head: the male's tufts and shading in her hair colour
  mhair=(mg['hair']>10)
  gain=np.median(g['hair'][62:70,84:108])/np.median(mg['hair'][62:70,84:108])
  src=m.copy()
  src[...,H]=np.clip(src[...,H]*gain,0,255)
  take=(mg['hair']>60)&(y>=60)&(y<70)&(x>=78)&(x<=114)&(g['skin']<90)|((mg['hair']>60)&(y>=66)&(y<70)&(x>=82)&(x<=110))
  w=np.clip((y-60)/7,0,1)*ndimage.gaussian_filter(take.astype(float),0.6)*take
  out=src*w[...,None]+out*(1-w[...,None])
  ears=ndimage.binary_dilation((mg['skin']>40)|(g['skin']>40),iterations=2)&(y>=58)&(y<72)&((x<=82)|(x>=110))&(x>=60)&(x<=132)
  low=((y>=70)&(y<86)&(x>=62)&(x<=130))|ears
  out=np.where(low[...,None],src,out)
  return out
