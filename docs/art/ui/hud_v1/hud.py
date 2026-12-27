import base64, io, json, pathlib
from PIL import Image
H = pathlib.Path('.')
def uri(b, m): return f'data:{m};base64,' + base64.b64encode(b).decode()
def img(p, flip=False, box=None, crop=False):
    im = Image.open(p).convert('RGBA')
    if crop: im = im.crop(im.getbbox())
    if box: im = im.crop(box)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    b = io.BytesIO(); im.save(b, 'PNG'); return uri(b.getvalue(), 'image/png')
def beast(n, kind='battler', flip=False): return img(f'b/{n:02d}_{kind}.png', flip, crop=(kind == 'battler'))
def font(fam, f, w): return f"@font-face{{font-family:{fam};font-weight:{w};src:url({uri((H/'docs/design/ui_v1/fonts'/f).read_bytes(),'font/woff2')})}}"
# ---------- ICON SYSTEM (24x24, white glyph on a coloured disc; every element has its own SHAPE, never colour alone)
EL = {  # name: (colour, [(path, 'f'|'s')])
 'Pyro':  ('#ff6a3d', [('M12 2c1 4 6 6 6 11a6 6 0 01-12 0c0-3 2-4 3-7 1 2 2 3 3 3-1-3-1-5 0-7z','f')]),
 'Aqua':  ('#35bfe0', [('M12 2C16 8 18 11 18 14a6 6 0 01-12 0c0-3 2-6 6-12z','f')]),
 'Terra': ('#b9803f', [('M2 20L9 7l4 6 3-4 6 11z','f')]),
 'Volt':  ('#f2b705', [('M13 2L5 14h6l-1 8 8-12h-6z','f')]),
 'Aero':  ('#5fc7a8', [('M3 9h11a3 3 0 10-3-3M3 14h15a3 3 0 11-3 3M3 19h8','s')]),
 'Cryo':  ('#7fc8ee', [('M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7','s')]),
 'Umbra': ('#6b4fa0', [('M16 3a9 9 0 100 18 7 7 0 010-18z','f')]),
 'Lux':   ('#e8b020', [('M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4M4.6 4.6l2.8 2.8M16.6 16.6l2.8 2.8M19.4 4.6l-2.8 2.8M7.4 16.6l-2.8 2.8','s'),('M12 7a5 5 0 100 10 5 5 0 000-10z','f')]),
 'Arcane':('#c04fd0', [('M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z','f')]),
 'Venom': ('#8a4fc4', [('M4 5h16c0 5-3 8-5 8l-3 8-3-8c-2 0-5-3-5-8z','f')]),
 'Flora': ('#2fae66', [('M4 20C4 9 10 4 20 4c0 10-5 16-14 16z','f'),('M4 20l9-9','s')]),
 'Mecha': ('#7d8a99', [('M12 2.5l8 4.5v10l-8 4.5-8-4.5V7z','s'),('M12 9a3 3 0 100 6 3 3 0 000-6z','f')]),
}
def svg(paths, s=16, col='#fff', sw=2.4):
    p = ''.join(f'<path d="{e[0]}" fill="{col if e[1]=="f" else "none"}" stroke="{col}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"' + (f' transform="{e[2]}"' if len(e) > 2 else '') + '/>' for e in paths)
    return f'<svg width="{s}" height="{s}" viewBox="0 0 24 24" style="display:block">{p}</svg>'
def chip(e, s=16):
    c, p = EL[e]; return f'<span class="chip" style="width:{s}px;height:{s}px;background:{c}">{svg(p, int(s*.66))}</span>'
UI = {
 'menu': [('M4 7h16M4 12h16M4 17h16','s')], 'talk': [('M4 5h16v11H11l-5 4v-4H4z','f')], 'run': [('M5 5l7 7-7 7M12 5l7 7-7 7','s')],
 'quest': [('M12 2l8 10-8 10-8-10z','f')], 'flee': [('M20 12H5M11 5l-7 7 7 7','s')], 'tame': [('M3.5 12a5 5 0 015-5h7a5 5 0 010 10h-7a5 5 0 01-5-5z','s','rotate(-45 12 12)'),('M3.5 12a5 5 0 015-5h3.5v10h-3.5a5 5 0 01-5-5z','f','rotate(-45 12 12)')],
 'end': [('M5 4l14 8-14 8z','f')], 'bag': [('M6 8h12l1 12H5zM9 8a3 3 0 016 0','s')], 'beasts': [('M12 21c-5-4-8-7-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 10c0 4-3 7-8 11z','f')],
 'map': [('M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14','s')], 'up':[('M12 19V5M5 12l7-7 7 7','s')], 'down':[('M12 5v14M5 12l7 7 7-7','s')], 'ap': [('M12 2l8 10-8 10-8-10z','f')],
}
def ui(n, s=22, col='#fff'): return svg(UI[n], s, col, 2.6)
CSS = (font('Fr','fredoka-latin-600-normal.woff2',600)+font('Fr','fredoka-latin-700-normal.woff2',700)+font('Nu','nunito-latin-700-normal.woff2',700)+font('Nu','nunito-latin-800-normal.woff2',800)+"""
:root{--ink:#10282d;--ink2:#1b3d42;--paper:#fff8e8;--paper2:#f1e6cb;--amber:#ffb82e;--leaf:#2fae66;--coral:#ff6452;--sky:#35bfe0;--line:#0b1c20}
*{margin:0;padding:0;box-sizing:border-box}
body{width:844px;height:390px;overflow:hidden;font:800 11px Nu;color:var(--paper);position:relative;background:#000}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.a{position:absolute}
.glass{background:linear-gradient(rgba(27,61,66,.9),rgba(14,36,41,.92));border:2px solid var(--line);border-radius:14px 4px 14px 4px;box-shadow:0 3px 0 rgba(0,0,0,.35),inset 0 1.5px 0 rgba(255,255,255,.16)}
.paper{background:linear-gradient(var(--paper),var(--paper2));color:var(--ink);border:2px solid var(--line);border-radius:14px 4px 14px 4px;box-shadow:0 3px 0 rgba(0,0,0,.4),inset 0 1.5px 0 #fff}
.btn{display:flex;align-items:center;justify-content:center;gap:6px;font:700 15px Fr;border:2px solid var(--line);border-radius:14px 5px 14px 5px;box-shadow:0 4px 0 var(--line),inset 0 2px 0 rgba(255,255,255,.4);}
.amber{background:linear-gradient(#ffcf5a,#ffb02a);color:var(--ink)} .leaf{background:linear-gradient(#3fcf7a,#24995a);color:#fff} .ink{background:linear-gradient(#27555b,#1b3d42);color:var(--paper)} .coral{background:linear-gradient(#ff7f6e,#e84f3c);color:#fff}
.chip{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;border:1.5px solid var(--line);flex:none;box-shadow:inset 0 1px 0 rgba(255,255,255,.4)}
h3{font:700 11px Fr;letter-spacing:.2px} .fr{font-family:Fr;font-weight:700}
.bar{height:7px;border-radius:4px;background:#0b1c20;border:1.5px solid var(--line);overflow:hidden;position:relative}
.bar i{display:block;height:100%;background:linear-gradient(#6fe39a,#2fae66);border-right:1.5px solid rgba(0,0,0,.35)} .bar i.mid{background:linear-gradient(#ffd65a,#f2a516)} .bar i.low{background:linear-gradient(#ff8a7a,#e84f3c)}
.ring{border-radius:50%;border:2.5px solid var(--line);box-shadow:0 2px 0 rgba(0,0,0,.4)}
.lv{font:700 9px Fr;background:var(--ink);color:var(--paper);border:1.5px solid var(--line);border-radius:7px;padding:0 4px;line-height:12px;box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}
.sh{text-shadow:0 1.5px 0 rgba(0,0,0,.55)}
""")
def at(x, y, w=None, h=None): return f'left:{x}px;top:{y}px;' + (f'width:{w}px;' if w else '') + (f'height:{h}px;' if h else '')
def page(body, bg): return f'<!doctype html><meta charset=utf-8><style>{CSS}</style><body><img class="bg" src="{bg}">{body}</body>'
def hp_ring(p, size, col):  # conic ring around a portrait
    return f'background:conic-gradient({col} {p*3.6}deg,#0b1c20 0);'
WORLD = None
def world():
    w = Image.open('world_clean.png').convert('RGB').resize((844, 390), Image.LANCZOS); b = io.BytesIO(); w.save(b, 'PNG'); bg = uri(b.getvalue(), 'image/png')
    shade = '<div class="a" style="inset:0;background:radial-gradient(ellipse at 50% 55%,transparent 52%,rgba(8,20,24,.5) 100%),linear-gradient(transparent 62%,rgba(8,20,24,.55) 100%),linear-gradient(rgba(8,20,24,.35),transparent 30%)"></div>'
    # top-left: location plate + party rail (portrait + HP ring + level + element chip)
    loc = f'<div class="a glass" style="{at(8,6,150,30)}display:flex;align-items:center;gap:6px;padding:0 10px"><span class="chip" style="width:18px;height:18px;background:#2fae66">{svg(EL["Flora"][1],12)}</span><div><div class="fr sh" style="font-size:13px;line-height:13px">Town Plaza</div><div style="font:800 8px Nu;color:#9fd0c4;line-height:9px">Safe zone</div></div></div>'
    party = ''
    for i, (n, e, hp, lv) in enumerate([(3,'Venom',58,8),(1,'Flora',100,8),(7,'Aero',100,8)]):
        s = 46 if i == 0 else 40; x = 8 + (0 if i == 0 else 50 + (i-1)*44); y = 42 + (0 if i == 0 else 4); col = '#ffb82e' if hp < 60 else '#2fcf7a'
        party += f'<div class="a" style="{at(x,y,s,s)}"><div class="a ring" style="inset:0;{hp_ring(hp,s,col)}"></div><div class="a" style="inset:3px;border-radius:50%;background:#bfe3cf url({beast(n,"portrait")}) right 10% top 28%/150%;border:1.5px solid var(--line)"></div><div class="a lv" style="left:-4px;bottom:-3px">{lv}</div><div class="a" style="right:-5px;top:-4px">{chip(e,15)}</div></div>'
    # minimap (circle, north-up, player arrow, destination diamond, gate dot)
    mm = f'''<div class="a" style="{at(750,6,86,86)}"><div class="a ring" style="inset:0;background:#cdb98a url({uri(open('mm.png','rb').read(),'image/png')}) center/cover;border-width:3px"></div>
<div class="a fr sh" style="left:38px;top:-1px;font-size:10px;background:var(--ink);border:1.5px solid var(--line);border-radius:6px;padding:0 4px;line-height:12px">N</div>
<div class="a" style="left:37px;top:37px">{svg([("M12 2l6 18-6-4-6 4z","f")],12,"#ffb82e",1.6)}</div>
<div class="a" style="left:58px;top:20px">{svg(UI["quest"],11,"#ff6452",1.2)}</div><div class="a" style="left:15px;top:53px;width:7px;height:7px;border-radius:50%;background:#35bfe0;border:1.5px solid var(--line)"></div></div>
<div class="a glass" style="{at(694,50,50,28)}display:flex;align-items:center;justify-content:center;font:800 10px Nu;padding:0">12:40</div>'''
    menu = f'<div class="a btn ink" style="{at(698,8,44,44)}">{ui("menu",24)}</div>'
    # quest tracker: diamond, title, step, distance
    qt = f'<div class="a glass" style="{at(640,98,196,44)}display:flex;align-items:center;gap:8px;padding:0 10px"><div class="chip" style="width:24px;height:24px;border-radius:7px;background:var(--amber)">{ui("quest",14,"#10282d")}</div><div style="flex:1"><div class="fr sh" style="font-size:13px;line-height:14px">Meet the Scout</div><div style="font:800 9px Nu;color:#9fd0c4;line-height:11px">Quest 1 of 3 &middot; 38 m</div></div><div style="width:6px;height:28px;border-radius:3px;background:linear-gradient(var(--amber) 33%,#0b1c20 0)"></div></div>'
    # controls: analog stick (bottom-left), Talk (big), Run (hold)
    stick = f'''<div class="a" style="{at(14,266,112,112)}"><div class="a" style="inset:0;border-radius:50%;background:radial-gradient(circle,rgba(16,40,45,.35) 60%,rgba(16,40,45,.6) 100%);border:2.5px solid rgba(11,28,32,.85);box-shadow:0 3px 0 rgba(0,0,0,.35)"></div>
<div class="a" style="left:46px;top:6px;opacity:.85">{ui("up",20)}</div><div class="a" style="left:46px;bottom:6px;opacity:.85">{ui("down",20)}</div><div class="a" style="left:6px;top:46px;transform:rotate(-90deg);opacity:.85">{ui("up",20)}</div><div class="a" style="right:6px;top:46px;transform:rotate(90deg);opacity:.85">{ui("up",20)}</div>
<div class="a" style="left:30px;top:30px;width:52px;height:52px;border-radius:50%;background:linear-gradient(#3a6a70,#1b3d42);border:2.5px solid var(--line);box-shadow:0 3px 0 rgba(0,0,0,.45),inset 0 2px 0 rgba(255,255,255,.25)"></div></div>'''
    talk = f'<div class="a btn amber" style="{at(748,292,80,80)}border-radius:50%;flex-direction:column;gap:0;font-size:15px;box-shadow:0 5px 0 var(--line),inset 0 3px 0 rgba(255,255,255,.5)">{ui("talk",26,"#10282d")}Talk</div><div class="a lv" style="left:812px;top:290px;background:var(--coral)">A</div>'
    run = f'<div class="a btn ink" style="{at(676,318,60,60)}border-radius:50%;flex-direction:column;gap:0;font-size:11px;line-height:11px">{ui("run",22)}<span>Run</span><span style="font:800 8px Nu;color:#9fd0c4">hold</span></div>'
    bag = f'<div class="a btn ink" style="{at(630,330,44,44)};min-height:44px">{ui("bag",22)}</div>'
    return page(shade + loc + party + mm + menu + qt + stick + talk + run + bag, bg)
def battle():
    bgi = img('forest.png'); V = json.load(open('vee.json'))
    team = {'player:front':(1,'Sprigdeer','Flora',40,53,8,False),'player:mid':(3,'Hoodfang','Venom',21,43,8,True),'player:back':(7,'Glimmerbat','Aero',40,48,8,False),
            'enemy:front':(2,'Mudhorn','Terra',56,70,8,False),'enemy:mid':(6,'Scalewall','Mecha',52,63,8,False),'enemy:back':(4,'Sailback','Aqua',20,48,8,False)}
    stage = plates = ''
    for key, (n, name, e, h, mx, lv, act) in sorted(team.items(), key=lambda kv: V['slots'][kv[0]]['footY']):
        sl = V['slots'][key]; sp = sl['sprite']; pl = sl['plate']; foe = key.startswith('enemy'); p = 100*h/mx; cls = 'low' if p < 30 else ('mid' if p < 60 else '')
        stage += f'<div class="a" style="{at(round(sp["x"]+sp["w"]*.12),round(sl["footY"]-7),round(sp["w"]*.76),13)}border-radius:50%;background:rgba(10,40,20,.36)"></div>'
        stage += f'<img class="a" src="{beast(n,"battler",foe)}" style="{at(round(sp["x"]),round(sp["y"]),round(sp["w"]),round(sp["h"]))}">'
        ring = 'box-shadow:0 0 0 2.5px var(--amber),0 3px 0 rgba(0,0,0,.35);' if act else ''
        nums = '' if foe else f'<span style="font:800 8px Nu;white-space:nowrap">{h}/{mx}</span>'
        pw, px = (98 if not foe else 86), round(pl['x']) - (0 if pl['x'] < 700 else 11)
        plates += f'<div class="a glass" style="{at(px,round(pl["y"])-2,pw,30)}{ring}padding:3px 5px"><div style="display:flex;align-items:center;gap:3px;height:13px">{chip(e,13)}<h3 style="font-size:10px;line-height:13px;flex:1">{name}</h3><span class="lv" style="font-size:8px;line-height:10px;padding:0 3px">{lv}</span></div><div style="display:flex;gap:4px;align-items:center;margin-top:3px"><div class="bar" style="flex:1"><i class="{cls}" style="width:{p}%"></i></div>{nums}</div></div>'
        if act: plates += f'<div class="a" style="left:{round(sp["x"]+sp["w"]/2-7)}px;top:{round(sp["y"]-6)}px">{svg([("M4 6h16l-8 12z","f")],14,"#ffb82e",1.2)}</div>'
    # a status icon (poison) + strong/weak markers over targets
    ef = V['slots']['enemy:front']; es = V['slots']['enemy:mid']
    marks = f'<div class="a glass" style="{at(round(ef["plate"]["x"])+2,round(ef["plate"]["y"])-26,60,20)}display:flex;align-items:center;gap:3px;padding:0 5px;border-color:#0b1c20">{svg([("M12 19V5M5 12l7-7 7 7","s")],12,"#6fe39a",3)}<span class="fr" style="font-size:10px;color:#6fe39a">Strong</span></div>'
    marks += f'<div class="a fr sh" style="{at(round(ef["sprite"]["x"]+54),round(ef["sprite"]["y"]+26))}font-size:26px;color:#fff;-webkit-text-stroke:2px #0b1c20;paint-order:stroke fill">-14</div>'
    marks += f'<div class="a glass" style="{at(round(es["plate"]["x"])-62,round(es["plate"]["y"])+6,58,18)}display:flex;align-items:center;gap:3px;padding:0 4px;white-space:nowrap">{svg([("M12 3v10M12 13l-4-4M12 13l4-4M5 20h14","s")],11,"#c04fd0",2.6)}<span style="font:800 9px Nu">Poison 3</span></div>'
    # top: AP pill, turn order strip, turn banner
    ap = f'<div class="a glass" style="{at(8,6,104,28)}display:flex;align-items:center;gap:6px;padding:0 8px"><span class="fr" style="font-size:12px">AP</span><span style="display:flex;gap:3px">' + ''.join(f'<span style="width:10px;height:10px;transform:rotate(45deg);border:1.5px solid var(--line);background:{"var(--amber)" if i<5 else "#31535a"}"></span>' for i in range(6)) + '</span></div>'
    order = [(3,'p',1),(2,'e',0),(1,'p',0),(6,'e',0),(7,'p',0),(4,'e',0)]
    tos = ''
    for i, (n, s, cur) in enumerate(order):
        sz = 38 if cur else 30; x = 330 + (0 if i == 0 else 40 + (i-1)*34); col = '#ffb82e' if cur else ('#2fcf7a' if s == 'p' else '#ff6452')
        tos += f'<div class="a ring" style="{at(x,6+(0 if cur else 4),sz,sz)}border-color:{col};background:#bfe3cf url({beast(n,"portrait")}) right 10% top 28%/150%;box-shadow:0 2px 0 rgba(0,0,0,.45),0 0 0 2px var(--line)"></div>'
    turn = f'<div class="a glass" style="{at(262,8,58,28)}display:flex;align-items:center;justify-content:center;gap:3px;padding:0"><span class="fr" style="font-size:11px">Turn</span><span class="fr" style="font-size:15px;color:var(--amber)">3</span></div>'
    # bottom dock: Flee | 5 skill cards | Tame | End turn
    cards = ''
    for i, (cost, nm, e, eff, c) in enumerate([(1,'Leaf Dart','Flora','8 dmg','#2fae66'),(2,'Fang Strike','Venom','Poison 8','#8a4fc4'),(2,'Iron Guard','Mecha','Guard all','#7d8a99'),(3,'Bloom Haze','Flora','Heal all','#2fae66'),(0,'Attack',None,'6 dmg','#b9772e')]):
        x = 68 + i*112; up = 9 if i == 1 else 0; dim = 'filter:grayscale(.85) brightness(.85);' if cost == 3 else ''; glow = 'box-shadow:0 0 0 3px var(--amber),0 4px 0 rgba(0,0,0,.4);' if up else ''
        icon = svg(EL[e][1], 18) if e else ui('ap', 16)
        cards += f'<div class="a paper" style="{at(x,334-up,106,48)}{dim}{glow}display:flex;overflow:hidden"><div style="width:30px;background:{c};display:flex;align-items:center;justify-content:center">{icon}</div><div style="padding:7px 0 0 6px;white-space:nowrap"><h3 style="font-size:12px;line-height:12px">{nm}</h3><div style="font:800 10px Nu;margin-top:4px;color:#3b4b4f">{eff}</div></div></div><div class="a btn amber" style="{at(x-7,327-up,22,22)}min-height:0;border-radius:50%;box-shadow:none;font-size:12px;border-width:1.5px">{cost}</div>'
    flee = f'<div class="a btn ink" style="{at(8,336,52,46)}flex-direction:column;gap:0;font-size:10px;line-height:10px;border-radius:12px 4px 12px 4px">{ui("flee",18)}Flee</div>'
    tame = f'<div class="a btn leaf" style="{at(632,336,92,46)}flex-direction:column;gap:0;font-size:13px;line-height:13px">{ui("tame",18)}Tame <span style="font:800 9px Nu;color:#d9ffe8">41%</span></div>'
    endt = f'<div class="a btn amber" style="{at(730,336,106,46)}font-size:16px">End turn {ui("end",16,"#10282d")}</div>'
    return page(ap + turn + tos + stage + plates + marks + cards + flee + tame + endt, bgi)
def icons():
    cells = ''
    for i, e in enumerate(EL):
        x = 14 + (i % 6)*136; y = 52 + (i // 6)*96
        cells += f'<div class="a glass" style="{at(x,y,124,84)}display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px"><div style="display:flex;gap:8px;align-items:center">{chip(e,40)}{chip(e,22)}{chip(e,14)}</div><span class="fr" style="font-size:12px">{e}</span></div>'
    ui_row = ''.join(f'<div class="a glass" style="{at(14+i*68,252,60,60)}display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px">{ui(k,24)}<span style="font:800 9px Nu">{k}</span></div>' for i, k in enumerate(['menu','talk','run','quest','flee','tame','end','bag','beasts','map','up','ap']))
    t = f'<div class="a fr sh" style="left:14px;top:10px;font-size:20px">Icon system v1: 12 elements (shape + colour) and UI glyphs</div><div class="a" style="left:14px;top:318px;font:800 11px Nu;color:#9fd0c4;width:800px">Each element has its own SHAPE and colour, always shown inside a dark-outlined disc; sizes 40 / 22 / 14 px. Final painted icons would replace the vector glyphs, same footprint. Placeholder vector art, not final.</div>'
    return page(t + cells + ui_row, uri(open('bgflat.png','rb').read(), 'image/png'))
if __name__ == '__main__':
    Image.new('RGB', (844, 390), (16, 40, 45)).save('bgflat.png')
    # minimap texture: downsample + stylise the world image
    w = Image.open('world_clean.png').convert('RGB'); w.crop((300, 100, 1400, 800)).resize((172, 172), Image.LANCZOS).save('mm.png')
    for n, f in (('hud_world', world), ('hud_battle', battle), ('hud_icons', icons)): (H/'out'/f'{n}.html').write_text(f())
    print('ok')
    import json as J; J.dump({'viewBox':'0 0 24 24','stroke_width':2.4,'note':'white glyph; mode f = fill+stroke, s = stroke only; optional 3rd value = transform. Element glyphs sit on a disc of the colour given.','elements':{k:{'colour':v[0],'paths':v[1]} for k,v in EL.items()},'ui':UI}, open('out/icons.json','w'), indent=1)
