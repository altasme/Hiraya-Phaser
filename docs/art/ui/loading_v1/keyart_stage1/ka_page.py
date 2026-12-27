import base64, sys, os
U='/tmp/claude-0/s/831887272466/scratchpad/ui/docs/design/ui_v1/fonts/'
def b64(p): return base64.b64encode(open(p,'rb').read()).decode()
F=''.join(f"@font-face{{font-family:'{n}';font-weight:{w};src:url(data:font/woff2;base64,{b64(U+f)}) format('woff2')}}" for n,w,f in [('Fredoka',600,'fredoka-latin-600-normal.woff2'),('Fredoka',700,'fredoka-latin-700-normal.woff2'),('Nunito',700,'nunito-latin-700-normal.woff2'),('Nunito',800,'nunito-latin-800-normal.woff2')])
def img(n): return 'data:image/png;base64,'+b64(n)
BG='data:image/png;base64,'+b64('ka.png')

def page(W,H,P,out):
    s=P['s']
    html=f"""<!doctype html><meta charset=utf-8><style>{F}
*{{margin:0;box-sizing:border-box}} body{{width:{W}px;height:{H}px;overflow:hidden;background:#0b1c20;font-family:Nunito}} .a{{position:absolute}}
</style><body>
<div class=a style="inset:0;background:url({BG}) {P['pos']}/cover"></div>
<div class=a style="left:0;right:0;top:0;height:{P['top']}px;background:linear-gradient(180deg,rgba(8,20,30,.45),transparent)"></div>
<div class=a style="left:0;right:0;bottom:0;height:{P['fog']}px;background:linear-gradient(0deg,rgba(10,28,32,.92),rgba(10,28,32,0))"></div>
<img class=a src="{img('logo.png')}" style="left:{W/2-P['logo']/2+P.get('lx',0)}px;top:{P['logo_y']}px;width:{P['logo']}px;filter:drop-shadow(0 {s*3}px {s*8}px rgba(0,0,0,.7))">
<div class=a style="left:{W/2-P['bar_w']/2}px;top:{P['bar_y']}px;width:{P['bar_w']}px;height:{P['bar_h']}px;background:#10282d;border:{max(2,s*2)}px solid #0b1c20;border-radius:{P['bar_h']*.9}px {P['bar_h']*.25}px;box-shadow:0 {s*2}px 0 #0b1c20,0 0 0 {s}px rgba(255,184,46,.65)">
 <div class=a style="left:0;top:0;bottom:0;width:62%;background:linear-gradient(90deg,#2fae66,#ffb82e);border-radius:{P['bar_h']*.8}px {P['bar_h']*.2}px {P['bar_h']*.2}px {P['bar_h']*.8}px"></div></div>
<div class=a style="left:{W/2-P['bar_w']/2}px;top:{P['bar_y']-P['fs']*1.55}px;width:{P['bar_w']}px;display:flex;justify-content:space-between;font:700 {P['fs']}px Fredoka;color:#fff8e8;text-shadow:0 {s}px 0 #0b1c20"><span>Loading the Wildlands…</span><span style="color:#ffb82e">62%</span></div>
<div class=a style="left:{W/2-P['bar_w']/2}px;top:{P['bar_y']+P['bar_h']+P['fs']*.5}px;width:{P['bar_w']}px;text-align:center;font:800 {P['fs']}px Nunito;color:#fff8e8;text-shadow:0 {s}px 0 #0b1c20"><span style="color:#ffb82e">TIP</span> &nbsp;{P['tip']}</div>
</body>"""
    open(out,'w').write(html)
page(1920,1080,dict(s=2,fog=200,top=260,pos='center',logo=540,logo_y=4,lx=70,bar_w=940,bar_y=1000,bar_h=22,fs=22,tip='Wild Beasts hide in the tall grass. Walk in and see who is watching.'),'ka_desktop.html')
page(844,390,dict(s=1,fog=70,top=120,pos='center 30%',logo=200,logo_y=0,lx=30,bar_w=360,bar_y=358,bar_h=9,fs=11,tip='Wild Beasts hide in the tall grass.'),'ka_phone.html')
