# Direction B "Clearwater": light frosted panels, slanted plates, action diamond, art-first.
exec(open('build.py').read().split("for name, fn in [('1_world'")[0])
CSS += """
body{color:#14323a}
.f{background:rgba(255,255,255,.86);backdrop-filter:blur(10px);box-shadow:0 4px 14px rgba(8,30,36,.28);border:1px solid rgba(255,255,255,.9)}
.pill{border-radius:999px}
.sl{clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%)}
.o{display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:50%;font:700 12px Fr;line-height:1.1}
"""
def hp(p, w=None): return f'<div style="height:6px;border-radius:4px;background:#cfdbdc;overflow:hidden;{"width:%dpx;"%w if w else ""}"><i style="display:block;height:100%;width:{p}%;background:{"#f0a81e" if p<60 else "#22b573"}"></i></div>'
def plate(x,y,name,lv,e,h,mx,active=False):
    c,d=ICON[e]
    return f'<div class="a f sl" style="{at(x,y,134,38)}padding:4px 16px 0;{"background:#fff;" if active else ""}"><div style="display:flex;justify-content:space-between;font:700 11px Fr"><span>{name}</span><span style="opacity:.6">{lv}</span></div>{hp(100*h/mx)}<div style="font:800 9px Nu;text-align:right">{h}/{mx}</div></div><div class="a o" style="{at(x-4,y+9,20,20)}background:{c};border:2px solid #fff">{svg(d,9)}</div>' + (f'<div class="a" style="{at(x+10,y+40,108,3)}background:#ffb82e;border-radius:2px"></div>' if active else '')
def battle():
    cards=''
    for i,(cost,n,e,eff,c) in enumerate([(1,'Leaf Dart','Flora','8','#22b573'),(2,'Fang Strike','Venom','8','#8a4fc4'),(2,'Iron Guard','Metal','Guard','#6f8797'),(3,'Bloom Haze','Flora','Heal','#22b573')]):
        x=150+i*118; y=334 if i!=1 else 326; dim='opacity:.5;' if cost==3 else ''
        cards+=f'<div class="a f pill" style="{at(x,y,112,46)}{dim}{"border:2.5px solid #ffb82e;" if i==1 else ""}"><div class="a o" style="{at(4,4,36,36)}background:{c}">{svg(ICON[e][1],18)}</div><div class="a" style="{at(44,7)}font:700 12px Fr;white-space:nowrap">{n}<div style="font:800 9px Nu;opacity:.65">{eff} · {cost} AP</div></div></div>'
    ap=''.join(f'<i style="display:inline-block;width:14px;height:6px;margin-left:3px;transform:skewX(-20deg);background:{"#ffb82e" if i<5 else "rgba(255,255,255,.45)"}"></i>' for i in range(6))
    def o(x,y,d,t,bg,col='#fff'): return f'<div class="a o" style="{at(x,y,d,d)}background:{bg};color:{col};border:3px solid #fff;box-shadow:0 4px 12px rgba(8,30,36,.35)">{t}</div>'
    return page(f'''<img class="bg" src="{FOREST}">
{mon(7,10,250,112)}{mon(3,130,292,150)}{mon(1,270,304,144)}
{mon(2,434,302,142,True)}{mon(6,578,286,136,True)}{mon(4,718,256,100,True)}
{plate(8,46,"Glimmerbat",5,"Wind",40,40)}{plate(144,46,"Hoodfang",5,"Venom",21,36,True)}{plate(280,46,"Sprigdeer",5,"Flora",40,44)}
{plate(430,46,"Mudhorn",6,"Stone",56,56)}{plate(566,46,"Scalewall",6,"Metal",52,52)}{plate(702,46,"Sailback",6,"Tide",40,40)}
<div class="a f pill" style="{at(342,8,160,28)}display:flex;align-items:center;justify-content:center;gap:8px;font:700 12px Fr">Turn 3 <span style="opacity:.55">·</span> Your move</div>
<div class="a" style="{at(150,304)}font:800 11px Nu;color:#fff;text-shadow:0 1px 3px #000">AP{ap}</div>{cards}
{o(742,236,62,"Attack","#ff6452")}{o(690,286,54,"Tame","#22b573")}{o(790,292,48,"Flee","#47656c")}{o(742,330,54,"End<br>turn","#ffb82e","#14323a")}''')
def hud():
    pad=''.join(f'<div class="a o" style="{at(x,y,50,50)}background:rgba(255,255,255,.55);color:#14323a;font-size:14px">{g}</div>' for x,y,g in [(62,226,'▲'),(14,274,'◀'),(110,274,'▶'),(62,322,'▼')])
    party=''.join(f'<div class="a" style="{at(14+i*40,46,34,34)}border-radius:50%;border:2.5px solid {c};background:#fff url({beast(n,"portrait")}) right 10% top 30%/150%"></div>' for i,(n,c) in enumerate([(3,'#f0a81e'),(1,'#22b573'),(8,'#22b573')]))
    return page(f'''<img class="bg" src="{WORLD}">
<div class="a f pill" style="{at(12,10,126,30)}display:flex;align-items:center;justify-content:center;font:700 13px Fr">Town Plaza</div>{party}
<div class="a f sl" style="{at(624,66,208,38)}padding:4px 18px"><div style="font:700 12px Fr">◆ Meet the Scout</div><div style="font-size:10px;opacity:.65">East, at the forest path</div></div>
<div class="a o f" style="{at(786,10,46,46)}font-size:20px">☰</div>{pad}
<div class="a o" style="{at(752,300,70,70)}background:#ffb82e;color:#14323a;border:3px solid #fff;font-size:15px;box-shadow:0 4px 12px rgba(8,30,36,.35)">Talk</div>''')
for n,fn in [('b_world',hud),('b_battle',battle)]: (HERE/f'{n}.html').write_text(fn())
