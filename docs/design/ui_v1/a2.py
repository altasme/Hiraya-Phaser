# Direction A, "art first": same Lantern & Leaf language, smaller chrome, see-through panels, bigger art.
exec(open('build.py').read().split("for name, fn in [('1_world'")[0])
CSS += """
.glass{background:rgba(16,40,45,.74);border-radius:13px 4px 13px 4px;box-shadow:0 2px 0 rgba(0,0,0,.3)}
.paper{border-radius:13px 4px 13px 4px}
.btn{box-shadow:0 3px 0 var(--line),inset 0 2px 0 rgba(255,255,255,.3)}
"""
def hud():
    pad=''.join(f'<div class="a btn" style="{at(x,y,48,48)}min-height:0;background:rgba(16,40,45,.48);color:var(--paper);box-shadow:none;border-width:1.5px">{g}</div>' for x,y,g in [(60,232,'▲'),(12,280,'◀'),(108,280,'▶'),(60,328,'▼')])
    party=''.join(f'<div class="a" style="{at(12+i*38,46,32,32)}border-radius:50%;background:var(--paper) url({beast(n,"portrait")}) right 10% top 30%/150%;border:2px solid var(--line)"><div class="a bar" style="left:3px;right:3px;bottom:-4px;height:6px"><i class="{c}" style="width:{w}%"></i></div></div>' for i,(n,w,c) in enumerate([(3,58,'mid'),(1,100,''),(8,100,'')]))
    return page(f'''<img class="bg" src="{WORLD}">
<div class="a glass" style="{at(10,8,124,30)}display:flex;align-items:center;justify-content:center"><h3 style="font-size:13px">Town Plaza</h3></div>{party}
<div class="a glass" style="{at(636,60,198,30)}display:flex;align-items:center;gap:6px;padding:0 10px"><span style="color:var(--amber)">◆</span><h3 style="font-size:12px">Meet the Scout →</h3></div>
<div class="a btn amber" style="{at(790,8,44,44)}font-size:19px">☰</div>{pad}
<div class="a btn amber" style="{at(766,310,66,66)}border-radius:50%;font-size:15px">Talk</div>''')
def plate(x,y,name,lv,e,hp,mx,active=False):
    p=100*hp/mx; c,d=ICON[e]
    glow='box-shadow:0 0 0 2.5px var(--amber);' if active else ''
    return f'<div class="a glass" style="{at(x,y,108,32)}{glow}padding:3px 6px"><div style="display:flex;align-items:center;gap:3px"><span style="width:13px;height:13px;border-radius:50%;background:{c};display:flex;align-items:center;justify-content:center">{svg(d,8)}</span><h3 style="font-size:10px;flex:1">{name}</h3><span style="font:800 8px Nu">{hp}/{mx}</span></div><div class="bar" style="margin-top:3px;height:7px"><i class="{"mid" if p<60 else ""}" style="width:{p}%"></i></div></div>'
def battle():
    cards=''
    for i,(cost,n,e,eff,c) in enumerate([(1,'Leaf Dart','Flora','8 dmg','#2fae66'),(2,'Fang Strike','Venom','Poison 8','#8a4fc4'),(2,'Iron Guard','Metal','Guard all','#6f8797'),(3,'Bloom Haze','Flora','Heal all','#2fae66'),(0,'Attack',None,'6 dmg','#b9772e')]):
        x=84+i*113; up=8 if i==1 else 0; dim='filter:grayscale(.8) brightness(.8);' if cost==3 else ''
        ic=svg(ICON[e][1],18) if e else '<span style="font:700 18px Fr;color:#fff">✦</span>'
        cards+=f'<div class="a paper" style="{at(x,334-up,104,48)}{dim}display:flex;overflow:hidden;{"box-shadow:0 0 0 3px var(--amber);" if up else ""}"><div style="width:30px;background:{c};display:flex;align-items:center;justify-content:center">{ic}</div><div style="padding:8px 0 0 6px;white-space:nowrap"><h3 style="font-size:12px;line-height:1">{n}</h3><div style="font:800 10px Nu;margin-top:4px">{eff}</div></div></div><div class="a btn amber" style="{at(x-7,327-up,22,22)}min-height:0;border-radius:50%;box-shadow:none;font-size:12px">{cost}</div>'
    ap=''.join(f'<span style="display:inline-block;width:9px;height:9px;margin-left:4px;transform:rotate(45deg);border:1.5px solid var(--line);background:{"var(--amber)" if i<5 else "#31535a"}"></span>' for i in range(6))
    # THE AGREED WIDE V: positions come from the game's own layoutBattle (vee.json), not hand-placed.
    import json
    V = json.loads((HERE/'vee.json').read_text())
    team = {'player:front':(1,"Sprigdeer",'Flora',40,44,False),'player:mid':(3,"Hoodfang",'Venom',21,36,True),'player:back':(7,"Glimmerbat",'Wind',40,40,False),
            'enemy:front':(2,"Mudhorn",'Stone',56,56,False),'enemy:mid':(6,"Scalewall",'Metal',52,52,False),'enemy:back':(4,"Sailback",'Tide',40,40,False)}
    stage = ''; plates = ''
    for key,(n,name,e,h,mx,act) in sorted(team.items(), key=lambda kv: V['slots'][kv[0]]['footY']):
        sl = V['slots'][key]; sp = sl['sprite']; pl = sl['plate']
        stage += f'<div class="a" style="{at(round(sp["x"]+sp["w"]*0.12),round(sl["footY"]-7),round(sp["w"]*0.76),13)}border-radius:50%;background:rgba(10,40,20,.34)"></div>'
        stage += f'<img class="a" src="{beast(n,"battler",key.startswith("enemy"))}" style="{at(round(sp["x"]),round(sp["y"]),round(sp["w"]),round(sp["h"]))}">'
        c,d = ICON[e]; p = 100*h/mx; glow = 'box-shadow:0 0 0 2px var(--amber);' if act else ''
        plates += f'<div class="a glass" style="{at(round(pl["x"]),round(pl["y"]),round(pl["w"]),round(pl["h"]))}{glow}padding:2px 4px"><div style="display:flex;align-items:center;gap:3px"><span style="width:10px;height:10px;border-radius:50%;background:{c};display:flex;align-items:center;justify-content:center">{svg(d,6)}</span><h3 style="font-size:9px;flex:1;line-height:1.2">{name}</h3></div><div class="bar" style="height:6px;margin-top:2px"><i class="{"mid" if p<60 else ""}" style="width:{p}%"></i></div></div>'
    bd = V['bd']; bw, bh = 1536*bd['scale'], 1024*bd['scale']
    return page(f'''<img class="bg" src="{FOREST}"><img class="a" src="{FOREST}" style="{at(round(bd["x"]-bw/2),round(bd["y"]-bh/2),round(bw),round(bh))}">
{stage}{plates}
<div class="a glass" style="{at(352,6,140,26)}display:flex;align-items:center;justify-content:center"><h3 style="font-size:12px">Turn 3 · Hoodfang</h3></div>
<div class="a glass" style="{at(8,8,96,26)}display:flex;align-items:center;justify-content:center"><b style="font:700 11px Fr">AP</b>{ap}</div>
<div class="a btn ink" style="{at(8,338,58,44)}font-size:13px;opacity:.92">Flee</div>{cards}
<div class="a btn leaf" style="{at(656,334,86,48)}font-size:13px">Tame</div><div class="a btn amber" style="{at(750,334,84,48)}font-size:13px">End turn</div>''')
def menu():
    items=[('Beasts','#2fae66'),('Party','#ff8a3d'),('Quests','#f0a81e'),('Tamer Center','#35bfe0'),('Wallet','#8a4fc4'),('Settings','#6f8797')]
    GL=dict(GLYPH, Beasts='M12 3c5 3 7 7 7 10a7 7 0 01-14 0c0-3 2-7 7-10z', Party='M8 11a3 3 0 100-6 3 3 0 000 6zm8 0a3 3 0 100-6 3 3 0 000 6z M2 20c0-4 3-6 6-6s6 2 6 6 M15 14c4 0 7 2 7 6')
    rows=''.join(f'<div class="a btn glass" style="{at(656,58+i*54,178,44)}justify-content:flex-start;padding-left:6px;gap:10px;border-color:var(--line);color:var(--paper)"><span style="width:32px;height:32px;border-radius:10px 3px 10px 3px;background:{c};display:flex;align-items:center;justify-content:center"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="{GL[n]}"/></svg></span>{n}</div>' for i,(n,c) in enumerate(items))
    t=Image.open('/tmp/claude-0/s/334374088778/scratchpad/layers/gate/male.png').crop((0,0,96,144))
    return page(f'''<img class="bg" src="{WORLD}" style="filter:brightness(.8)">
<div class="a glass" style="{at(12,330,226,48)}padding:5px 12px"><h2 style="font-size:17px">Kai</h2><div style="font:800 10px Nu">3 beasts caught · 1 quest done</div></div>{rows}
<div class="a btn coral" style="{at(790,6,44,44)}">✕</div>''')
def beasts():
    chips=''
    for i,(n,name,hp,c) in enumerate([(3,'Hoodfang',58,'mid'),(8,'Stinkbloom',100,''),(1,'Sprigdeer',100,'')]):
        sel='box-shadow:0 0 0 3px var(--amber);' if i==0 else ''
        chips+=f'<div class="a paper" style="{at(12,56+i*70,60,60)}{sel}background:#bfe3cf url({beast(n,"portrait")}) right 10% top 30%/150%"><div class="a bar" style="left:6px;right:6px;bottom:-4px;height:7px"><i class="{c}" style="width:{hp}%"></i></div></div>'
    stats=''.join(f'<span style="margin-right:12px">{k} <b>{v}</b></span>' for k,v in [('ATK',8),('DEF',11),('SPD',7)])
    return page(f'''<img class="bg" src="{FOREST}">
<div class="a" style="{at(222,318,400,56)}border-radius:50%;background:rgba(10,40,20,.32)"></div>
<img class="a" src="{beast(3)}" style="left:190px;top:14px;width:460px;height:348px;object-fit:contain">
<div class="a glass" style="{at(10,8,150,32)}display:flex;align-items:center;justify-content:center"><h3 style="font-size:14px">Your Beasts · 3</h3></div>{chips}
<div class="a glass" style="{at(630,62,204,132)}padding:10px 12px"><h2 style="font-size:20px">Hoodfang</h2><div style="margin:3px 0 8px">{chip("Venom")} <span style="font:800 11px Nu">Common · Lv5</span></div><div style="font:800 11px Nu">{stats}</div><div style="font:800 11px Nu;margin-top:8px;opacity:.85">Fang Strike · Iron Guard</div></div>
<div class="a btn amber" style="{at(668,278,166,44)}">Add to party</div><div class="a btn ink" style="{at(668,332,166,44)}opacity:.6">Harvest</div>
<div class="a btn coral" style="{at(790,6,44,44)}">✕</div>''')
for n,fn in [('c_world',hud),('c_menu',menu),('c_battle',battle),('c_beasts',beasts)]: (HERE/f'{n}.html').write_text(fn())
