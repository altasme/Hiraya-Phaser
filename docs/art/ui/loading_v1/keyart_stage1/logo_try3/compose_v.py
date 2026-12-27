import base64
U='/tmp/claude-0/s/831887272466/scratchpad/ui/docs/design/ui_v1/fonts/'
def b64(p): return base64.b64encode(open(p,'rb').read()).decode()
F=''.join(f"@font-face{{font-family:'{n}';font-weight:{w};src:url(data:font/woff2;base64,{b64(U+f)}) format('woff2')}}" for n,w,f in [('Fredoka',700,'fredoka-latin-700-normal.woff2'),('Nunito',800,'nunito-latin-800-normal.woff2')])
BG='data:image/png;base64,'+b64('ka1.png'); 
def bar(W,y,bw,bh,fs,tip,s):
    x=W/2-bw/2
    return f"""<div class=a style="left:{x}px;top:{y}px;width:{bw}px;height:{bh}px;background:#10282d;border:{max(2,s*2)}px solid #0b1c20;border-radius:{bh*.9}px {bh*.25}px;box-shadow:0 {s*2}px 0 #0b1c20,0 0 0 {s}px rgba(255,184,46,.65)"><div class=a style="left:0;top:0;bottom:0;width:62%;background:linear-gradient(90deg,#2fae66,#ffb82e);border-radius:{bh*.8}px {bh*.2}px {bh*.2}px {bh*.8}px"></div></div>
<div class=a style="left:{x}px;top:{y-fs*1.55}px;width:{bw}px;display:flex;justify-content:space-between;font:700 {fs}px Fredoka;color:#fff8e8;text-shadow:0 {s}px 0 #0b1c20"><span>Loading the Wildlands…</span><span style="color:#ffb82e">62%</span></div>
<div class=a style="left:{x}px;top:{y+bh+fs*.5}px;width:{bw}px;text-align:center;font:800 {fs}px Nunito;color:#fff8e8;text-shadow:0 {s}px 0 #0b1c20"><span style="color:#ffb82e">TIP</span> &nbsp;{tip}</div>"""
HEAD=lambda W,H:f"<!doctype html><meta charset=utf-8><style>{F}*{{margin:0;box-sizing:border-box}}body{{width:{W}px;height:{H}px;overflow:hidden;background:#0b1c20}}.a{{position:absolute}}</style><body>"

def build(tag,logo,ar,dw,dcx,pw,pcx):
    LG='data:image/png;base64,'+b64(logo)
    dh=dw/ar
    open(f'v_{tag}_desktop.html','w').write(HEAD(1920,1080)+f"""<div class=a style="inset:0;background:url({BG}) center/cover"></div>
<div class=a style="left:0;right:0;bottom:0;height:200px;background:linear-gradient(0deg,rgba(10,28,32,.9),rgba(10,28,32,0))"></div>
<img class=a src="{LG}" style="left:{dcx-dw/2}px;top:4px;width:{dw}px;filter:drop-shadow(0 4px 9px rgba(0,0,0,.7))">"""+bar(1920,1000,940,22,22,'Wild Beasts hide in the tall grass. Walk in and see who is watching.',2)+"</body>")
    open(f'v_{tag}_phone.html','w').write(HEAD(844,390)+f"""<div class=a style="inset:0;background:url({BG}) center bottom/cover"></div>
<div class=a style="left:0;right:0;bottom:0;height:46px;background:linear-gradient(0deg,rgba(10,28,32,.9),rgba(10,28,32,0))"></div>
<img class=a src="{LG}" style="left:{pcx-pw/2}px;top:2px;width:{pw}px;filter:drop-shadow(0 2px 4px rgba(0,0,0,.7))">"""+bar(844,358,300,8,10,'Wild Beasts hide in the tall grass.',1)+"</body>")
build('t2','logo2_cut.png',575/208,525,1100,200,470)
build('t3','logo3_cut.png',1356/722,500,1130,185,462)
