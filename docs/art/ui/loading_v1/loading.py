import base64, sys, os
U='/tmp/claude-0/s/831887272466/scratchpad/ui/docs/design/ui_v1/fonts/'
def b64(p): return base64.b64encode(open(p,'rb').read()).decode()
F=''.join(f"@font-face{{font-family:'{n}';font-weight:{w};src:url(data:font/woff2;base64,{b64(U+f)}) format('woff2')}}" for n,w,f in [('Fredoka',600,'fredoka-latin-600-normal.woff2'),('Fredoka',700,'fredoka-latin-700-normal.woff2'),('Nunito',700,'nunito-latin-700-normal.woff2'),('Nunito',800,'nunito-latin-800-normal.woff2')])
def img(n): return 'data:image/png;base64,'+b64(n)
BG='data:image/jpeg;base64,'+b64('bg.jpg')
def page(W,H,P,out):
    def sp(name,cx,feet,h,extra='',flip=False):
        from PIL import Image
        im=Image.open(name); w=h*im.width/im.height
        return f"<img src='{img(name)}' style='position:absolute;left:{cx-w/2:.1f}px;top:{feet-h:.1f}px;height:{h}px;{'transform:scaleX(-1);' if flip else ''}{extra}'>"
    s=P['s']
    html=f"""<!doctype html><meta charset=utf-8><style>{F}
*{{margin:0;box-sizing:border-box}} body{{width:{W}px;height:{H}px;overflow:hidden;background:#0b1c20;font-family:Nunito}}
.a{{position:absolute}}
</style><body>
<div class=a style="inset:0;background:url({BG}) center/cover;filter:brightness(.55) saturate(1.1) hue-rotate(-8deg)"></div>
<div class=a style="inset:0;background:radial-gradient(ellipse 60% 70% at 50% 46%,rgba(255,200,90,.38),rgba(255,160,60,.10) 45%,transparent 70%)"></div>
<div class=a style="left:0;top:0;width:55%;height:100%;background:radial-gradient(ellipse 70% 70% at 28% 62%,rgba(47,174,102,.45),transparent 70%)"></div>
<div class=a style="right:0;top:0;width:55%;height:100%;background:radial-gradient(ellipse 70% 70% at 72% 62%,rgba(150,70,210,.50),transparent 70%)"></div>
<div class=a style="inset:0;background:linear-gradient(115deg,transparent 46.2%,rgba(255,240,190,.55) 49.6%,rgba(255,255,255,.9) 50%,rgba(255,240,190,.55) 50.4%,transparent 53.8%);mix-blend-mode:screen;opacity:.55"></div>
<div class=a style="inset:0;background:linear-gradient(115deg,transparent 41%,rgba(255,200,90,.22) 49%,transparent 58%);mix-blend-mode:screen"></div>
<div class=a style="inset:0;background-image:radial-gradient(circle,rgba(255,230,150,.9) 0 1.2px,transparent 1.8px);background-size:{s*70}px {s*90}px;opacity:.35"></div>
<div class=a style="left:0;right:0;bottom:0;height:{P['fog']}px;background:linear-gradient(0deg,rgba(10,28,32,.95),rgba(10,28,32,.0))"></div>
{sp('b01.png',P['bl'][0],P['bl'][1],P['bl'][2],'filter:drop-shadow(0 0 %dpx rgba(60,220,120,.75)) drop-shadow(0 %dpx %dpx rgba(0,0,0,.6))'%(P['glow'],P['sh'],P['sh']*2))}
{sp('b03.png',P['br'][0],P['br'][1],P['br'][2],'filter:drop-shadow(0 0 %dpx rgba(190,90,255,.8)) drop-shadow(0 %dpx %dpx rgba(0,0,0,.6))'%(P['glow'],P['sh'],P['sh']*2),flip=True)}
{sp('m_side.png',P['tl'][0],P['tl'][1],P['tl'][2],'filter:drop-shadow(0 %dpx %dpx rgba(0,0,0,.65)) drop-shadow(0 0 %dpx rgba(255,225,150,.55))'%(P['sh'],P['sh']*2,P['glow']//3))}
{sp('f_side_l.png',P['tr'][0],P['tr'][1],P['tr'][2],'filter:drop-shadow(0 %dpx %dpx rgba(0,0,0,.65)) drop-shadow(0 0 %dpx rgba(255,225,150,.55))'%(P['sh'],P['sh']*2,P['glow']//3))}
<div class=a style="inset:0;background:radial-gradient(ellipse at 50% 50%,transparent 55%,rgba(0,0,0,.55) 100%)"></div>
<img class=a src="{img('logo.png')}" style="left:{W/2-P['logo']/2}px;top:{P['logo_y']}px;width:{P['logo']}px;filter:drop-shadow(0 {s*3}px {s*8}px rgba(0,0,0,.65))">
<div class=a style="left:{W/2-P['bar_w']/2}px;top:{P['bar_y']}px;width:{P['bar_w']}px;height:{P['bar_h']}px;background:#10282d;border:{max(2,s*2)}px solid #0b1c20;border-radius:{P['bar_h']*.9}px {P['bar_h']*.25}px;box-shadow:0 {s*2}px 0 #0b1c20,0 0 0 {s}px rgba(255,184,46,.65)">
 <div class=a style="left:0;top:0;bottom:0;width:62%;background:linear-gradient(90deg,#2fae66,#ffb82e);border-radius:{P['bar_h']*.8}px {P['bar_h']*.2}px {P['bar_h']*.2}px {P['bar_h']*.8}px"></div></div>
<div class=a style="left:{W/2-P['bar_w']/2}px;top:{P['bar_y']-P['fs']*1.55}px;width:{P['bar_w']}px;display:flex;justify-content:space-between;font:700 {P['fs']}px Fredoka;color:#fff8e8;text-shadow:0 {s}px 0 #0b1c20"><span>Loading the Wildlands…</span><span style="color:#ffb82e">62%</span></div>
<div class=a style="left:{W/2-P['bar_w']/2}px;top:{P['bar_y']+P['bar_h']+P['fs']*.5}px;width:{P['bar_w']}px;text-align:center;font:800 {P['fs']}px Nunito;color:#fff8e8;text-shadow:0 {s}px 0 #0b1c20"><span style="color:#ffb82e">TIP</span> &nbsp;{P['tip']}</div>
</body>"""
    open(out,'w').write(html)
page(1920,1080,dict(s=2,fog=260,bl=(340,940,700),br=(1580,940,760),tl=(690,930,480),tr=(1235,930,500),glow=40,sh=10,logo=700,logo_y=26,bar_w=940,bar_y=985,bar_h=22,fs=22,tip='Wild Beasts hide in the tall grass. Walk in and see who is watching.'),'desktop.html')
page(844,390,dict(s=1,fog=90,bl=(140,326,215),br=(704,326,235),tl=(300,324,150),tr=(544,324,158),glow=14,sh=4,logo=250,logo_y=2,bar_w=360,bar_y=348,bar_h=9,fs=11,tip='Wild Beasts hide in the tall grass.'),'phone.html')
