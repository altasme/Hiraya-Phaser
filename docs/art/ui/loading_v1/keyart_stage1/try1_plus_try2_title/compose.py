import base64
U='/tmp/claude-0/s/831887272466/scratchpad/ui/docs/design/ui_v1/fonts/'
def b64(p): return base64.b64encode(open(p,'rb').read()).decode()
F=''.join(f"@font-face{{font-family:'{n}';font-weight:{w};src:url(data:font/woff2;base64,{b64(U+f)}) format('woff2')}}" for n,w,f in [('Fredoka',700,'fredoka-latin-700-normal.woff2'),('Nunito',800,'nunito-latin-800-normal.woff2')])
BG='data:image/png;base64,'+b64('ka1.png'); LG='data:image/png;base64,'+b64('logo2_cut.png')
def bar(W,y,bw,bh,fs,tip,s):
    x=W/2-bw/2
    return f"""<div class=a style="left:{x}px;top:{y}px;width:{bw}px;height:{bh}px;background:#10282d;border:{max(2,s*2)}px solid #0b1c20;border-radius:{bh*.9}px {bh*.25}px;box-shadow:0 {s*2}px 0 #0b1c20,0 0 0 {s}px rgba(255,184,46,.65)"><div class=a style="left:0;top:0;bottom:0;width:62%;background:linear-gradient(90deg,#2fae66,#ffb82e);border-radius:{bh*.8}px {bh*.2}px {bh*.2}px {bh*.8}px"></div></div>
<div class=a style="left:{x}px;top:{y-fs*1.55}px;width:{bw}px;display:flex;justify-content:space-between;font:700 {fs}px Fredoka;color:#fff8e8;text-shadow:0 {s}px 0 #0b1c20"><span>Loading the Wildlands…</span><span style="color:#ffb82e">62%</span></div>
<div class=a style="left:{x}px;top:{y+bh+fs*.5}px;width:{bw}px;text-align:center;font:800 {fs}px Nunito;color:#fff8e8;text-shadow:0 {s}px 0 #0b1c20"><span style="color:#ffb82e">TIP</span> &nbsp;{tip}</div>"""
HEAD=lambda W,H:f"<!doctype html><meta charset=utf-8><style>{F}*{{margin:0;box-sizing:border-box}}body{{width:{W}px;height:{H}px;overflow:hidden;background:#0b1c20}}.a{{position:absolute}}</style><body>"
# desktop: art 1536x864 scaled 1.25 -> 1920x1080
k=1.25; lw=420*k; lx=(880-210)*k; ly=4*k
open('k3_desktop.html','w').write(HEAD(1920,1080)+f"""<div class=a style="inset:0;background:url({BG}) center/cover"></div>
<div class=a style="left:0;right:0;bottom:0;height:200px;background:linear-gradient(0deg,rgba(10,28,32,.9),rgba(10,28,32,0))"></div>
<img class=a src="{LG}" style="left:{lx}px;top:{ly}px;width:{lw}px;filter:drop-shadow(0 4px 9px rgba(0,0,0,.7))">"""+bar(1920,1000,940,22,22,'Wild Beasts hide in the tall grass. Walk in and see who is watching.',2)+"</body>")
# phone: show art y 0..806 scaled to height 360; side bars filled with blurred copy
H=390; vis=806; sc=360/vis; aw=1536*sc; ox=(844-aw)/2
lw2=250; lx2=ox+ (880*sc)-lw2/2+20
open('k3_phone.html','w').write(HEAD(844,390)+f"""<div class=a style="inset:-20px;background:url({BG}) center/cover;filter:blur(14px) brightness(.75)"></div>
<div class=a style="left:{ox}px;top:0;width:{aw}px;height:360px;background:url({BG}) 0 0/{aw}px {864*sc}px no-repeat"></div>
<div class=a style="left:0;right:0;bottom:0;height:56px;background:linear-gradient(0deg,rgba(10,28,32,.95),rgba(10,28,32,0))"></div>
<img class=a src="{LG}" style="left:{lx2}px;top:3px;width:{lw2}px;filter:drop-shadow(0 2px 4px rgba(0,0,0,.7))">"""+bar(844,366,300,8,10,'Wild Beasts hide in the tall grass.',1)+"</body>")
print(ox,aw,lx2)
