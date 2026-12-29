import base64
def u(f,m): return f'data:{m};base64,'+base64.b64encode(open(f,'rb').read()).decode()
bg=u('plain.png','image/png'); vt=u('vt.webp','image/webp'); deer=u('deer.png','image/png')
def art(kind):
  if kind=='sig': return f'<img src="{vt}" style="width:100%;height:100%;object-fit:cover;object-position:50% 50%">'
  g={'leaf':'linear-gradient(135deg,#dff0a8,#3f7d3a)','guard':'linear-gradient(135deg,#f3e6b0,#4d7a52)','bloom':'linear-gradient(135deg,#ffe3ee,#6aa45c)'}[kind]
  t={'leaf':'transform:scale(1.5) translate(-6%,14%) rotate(-8deg)','guard':'transform:scale(1.15) translate(0,4%)','bloom':'transform:scale(1.7) translate(4%,22%)'}[kind]
  return f'<div style="width:100%;height:100%;background:{g}"><img src="{deer}" style="width:100%;height:100%;object-fit:contain;{t}"></div>'
def card(x,cost,name,typ,text,kind,sig=False,extra=''):
  frame='linear-gradient(160deg,#ffe9a0,#c8922c 45%,#fff0b8 60%,#a8741c)' if sig else 'linear-gradient(160deg,#9fd07a,#3f7a37)'
  return f'''<div class="c" style="left:{x}px;background:{frame}">
  <div class="in"><div class="nm" style="{"font-size:10.2px;padding-left:20px" if sig else ""}">{name}</div><div class="art">{art(kind)}</div>
  <div class="ty">{typ}</div><div class="tx">{text}{extra}</div></div><div class="gem">{cost}</div></div>'''
cards=card(172,1,'Leaf Dart','Physical · Flora','Hits the front foe.','leaf')+card(312,2,'Sprout Guard','Defence · Flora','Guard an ally.','guard')+card(452,4,'Verdant Tempest','★ Special · Flora','Hits all enemies.<br>Heal allies 8%.','sig',True,'<div class="cd">Cooldown 2</div>')+card(592,1,'Soft Bloom','Skill · Flora','Heal an ally 10%.','bloom')
html=f'''<meta charset="utf-8"><style>body{{margin:0;width:960px;height:540px;overflow:hidden;font-family:Fredoka,Nunito,'DejaVu Sans',sans-serif;background:url({bg})}}
.bar{{position:absolute;left:0;top:416px;width:960px;height:124px;background:#16333a;border-top:3px solid #0c2025}}
.c{{position:absolute;top:338px;width:134px;height:196px;border-radius:12px;box-shadow:0 6px 12px #0009;border:2px solid #2a1c10;box-sizing:border-box}}
.in{{position:absolute;inset:5px;border-radius:8px;background:#f6ecd0;text-align:center;color:#2b2013;overflow:hidden}}
.nm{{font-weight:800;font-size:11px;height:22px;line-height:22px;white-space:nowrap;padding-left:22px}}
.art{{margin:0 4px;height:88px;border:2px solid #6b4a1c;border-radius:4px;overflow:hidden}}
.ty{{font-size:10px;font-weight:700;color:#fff;background:#3f6b36;margin:3px 4px;border-radius:8px;line-height:15px}}
.tx{{font-size:10.5px;line-height:12px;padding:0 4px}} .cd{{font-size:9.5px;color:#8a5a10;font-weight:700}}
.gem{{position:absolute;left:-9px;top:-9px;width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe37a,#d88a10);border:2px solid #3a2408;font:800 19px/34px 'DejaVu Sans';text-align:center;color:#2b1a02}}
.b{{position:absolute;top:452px;height:62px;border-radius:12px;color:#fff;font-weight:800;font-size:18px;line-height:62px;text-align:center;border:2px solid #0c2025}}
</style><div class="bar"></div>{cards}
<div class="b" style="left:8px;width:100px;background:#a8422f">← Flee</div><div class="b" style="left:748px;width:72px;background:#1d434c">Wait</div><div class="b" style="left:828px;width:124px;background:#1d434c">Capsule (5)</div>'''
open('mock.html','w').write(html)
