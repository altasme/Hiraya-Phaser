"""Free UI mockups for Hiraya Wildlands: HTML rendered at phone size (844x390 @2x). Run from this folder."""
import base64, io, pathlib
from PIL import Image

HERE = pathlib.Path(__file__).parent
A = pathlib.Path('/home/user/Hiraya-Phaser/public/assets')

def uri(data, mime):
    return f'data:{mime};base64,' + base64.b64encode(data).decode()

def img(path_or_im, flip=False, box=None):
    im = path_or_im if isinstance(path_or_im, Image.Image) else Image.open(path_or_im).convert('RGBA')
    if box: im = im.crop(box)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    b = io.BytesIO(); im.save(b, 'PNG'); return uri(b.getvalue(), 'image/png')

def font(fam, f, w):
    p = next(HERE.glob(f'fonts/*/package/files/{f}'))
    return f"@font-face{{font-family:{fam};font-weight:{w};src:url({uri(p.read_bytes(),'font/woff2')})}}"

def beast(n, kind='battler', flip=False):
    im = Image.open(A / f'beasts_approved/beast_ph_{n:02d}/beast_ph_{n:02d}__{kind}.png').convert('RGBA')
    return img(im.crop(im.getbbox()), flip)

# the world shot, with the test-build badge cropped away
world = Image.open(HERE / 'world.png').convert('RGBA').crop((0, 0, 1588, 734)).resize((1688, 780), Image.LANCZOS)
WORLD = img(world)
FOREST = img(A / 'environments/battle_bg__hab_forest_v0.png')

CSS = (font('Fr', 'fredoka-latin-600-normal.woff2', 600) + font('Fr', 'fredoka-latin-700-normal.woff2', 700)
       + font('Nu', 'nunito-latin-700-normal.woff2', 700) + font('Nu', 'nunito-latin-800-normal.woff2', 800) + """
:root{--ink:#10282d;--ink2:#1b3d42;--paper:#fff8e8;--paper2:#f1e6cb;--amber:#ffb82e;--leaf:#2fae66;--coral:#ff6452;--sky:#35bfe0;--line:#0b1c20}
*{margin:0;padding:0;box-sizing:border-box}
body{width:844px;height:390px;overflow:hidden;font:700 12px Nu;color:var(--paper);position:relative}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.a{position:absolute}
.glass{background:rgba(16,40,45,.92);border:2px solid var(--line);border-radius:18px 6px 18px 6px;box-shadow:0 3px 0 rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.14)}
.paper{background:linear-gradient(var(--paper),var(--paper2));color:var(--ink);border:2px solid var(--line);border-radius:18px 6px 18px 6px;box-shadow:0 4px 0 rgba(0,0,0,.35)}
.btn{display:flex;align-items:center;justify-content:center;gap:6px;font:700 15px Fr;border:2px solid var(--line);border-radius:14px 5px 14px 5px;box-shadow:0 4px 0 var(--line),inset 0 2px 0 rgba(255,255,255,.35);min-height:44px}
.amber{background:var(--amber);color:var(--ink)} .leaf{background:var(--leaf);color:#fff} .ink{background:var(--ink2);color:var(--paper)} .coral{background:var(--coral);color:#fff}
h1,h2,h3{font-family:Fr;font-weight:700;letter-spacing:.2px}
.chip{display:inline-flex;align-items:center;gap:4px;height:18px;padding:0 8px 0 5px;border-radius:9px;font:800 10px Nu;color:#fff;border:1.5px solid var(--line)}
.bar{height:9px;border-radius:6px;background:#0c2024;border:1.5px solid var(--line);overflow:hidden}
.bar i{display:block;height:100%;background:linear-gradient(#7df09a,#2fae66)}
.bar i.mid{background:linear-gradient(#ffe27a,#f0a81e)} .bar i.xp{background:linear-gradient(#8ee6ff,#2b9fd0)}
.cap{font:800 9px Nu;letter-spacing:1px;text-transform:uppercase;opacity:.65}
""")

# element icons are simple original shapes
ICON = {'Flora': ('#2fae66', 'M2 10C2 4 6 2 10 2c0 6-3 8-8 8z'), 'Venom': ('#8a4fc4', 'M6 1C9 5 10 7 10 8a4 4 0 01-8 0c0-1 1-3 4-7z'),
        'Stone': ('#a9743d', 'M1 10L4 3l3 3 2-2 2 6z'), 'Metal': ('#6f8797', 'M6 1l5 3v4l-5 3-5-3V4z'), 'Tide': ('#2b9fd0', 'M1 7q2-4 5 0t5 0v3H1z'),
        'Wind': ('#4f8fd8', 'M1 4h7a2 2 0 10-2-2M1 8h9')}
def svg(d, s=12, c='#fff'):
    fill = 'none' if d.startswith('M1 4h7') else c
    return f'<svg width="{s}" height="{s}" viewBox="0 0 12 12"><path d="{d}" fill="{fill}" stroke="{c}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/></svg>'
def chip(e):
    c, d = ICON[e]; return f'<span class="chip" style="background:{c}">{svg(d,10)}{e}</span>'
def at(x, y, w=None, h=None):
    return f'left:{x}px;top:{y}px;' + (f'width:{w}px;' if w else '') + (f'height:{h}px;' if h else '')
def page(body):
    return f'<!doctype html><meta charset="utf-8"><style>{CSS}</style>{body}'

# ---------------- 1 world HUD
def hud():
    pad = ''.join(f'<div class="a btn" style="{at(x,y,52,52)}background:rgba(16,40,45,.82);color:var(--paper)">{g}</div>' for x, y, g in [(64, 214, '▲'), (12, 266, '◀'), (116, 266, '▶'), (64, 318, '▼')])
    party = ''.join(f'<div class="a" style="{at(14+i*46,64,40,40)}border-radius:50%;background:var(--paper) url({beast(n,"portrait")}) right 10% top 30%/150%;border:2.5px solid var(--line)"><div class="a bar" style="left:3px;right:3px;bottom:-5px;height:7px"><i class="{c}" style="width:{w}%"></i></div></div>' for i, (n, w, c) in enumerate([(3, 58, 'mid'), (1, 100, ''), (8, 100, '')]))
    return page(f'''<img class="bg" src="{WORLD}">
<div class="a glass" style="{at(12,10,240,44)}padding:5px 12px"><h3 style="font-size:15px">Town Plaza</h3><div class="cap">Safe zone · no wild beasts</div></div>{party}
<div class="a paper" style="{at(588,62,244)}padding:8px 12px"><div class="cap" style="color:#a3600a;opacity:1">◆ Quest</div><h3 style="font-size:14px">Meet the Scout</h3><div style="font-size:11px">Head east to the forest path</div></div>
<div class="a btn amber" style="{at(722,10,110,44)}">☰ Menu</div>
{pad}
<div class="a btn amber" style="{at(742,292,76,76)}border-radius:50%;font-size:17px">Talk</div>
''')

# ---------------- 2 menu
GLYPH = {'Quests': 'M6 3h9l4 4v14H6z M9 11h7 M9 15h7', 'Tamer Center': 'M3 11l9-8 9 8 M5 10v11h14V10 M12 12v6 M9 15h6',
         'Wallet': 'M3 7h16a2 2 0 012 2v9a2 2 0 01-2 2H3z M3 7l13-3v3 M16 13h2', 'Settings': 'M4 7h16 M4 17h16 M9 4v6 M15 14v6'}
def menu():
    items = [('Beasts', '3 caught', '#2fae66', 3), ('Party', '1 of 3 ready', '#ff8a3d', 1), ('Quests', '1 active', '#f0a81e', None), ('Tamer Center', 'Heal and rest', '#35bfe0', None), ('Wallet', 'Rewards', '#8a4fc4', None), ('Settings', 'Sound, account', '#6f8797', None)]
    tiles = ''
    for i, (n, sub, c, b) in enumerate(items):
        x, y = 296 + (i % 3) * 178, 92 + (i // 3) * 132
        art = f'<img src="{beast(b)}" style="position:absolute;right:4px;top:6px;max-width:96px;max-height:72px">' if b else f'<svg style="position:absolute;right:12px;top:14px" width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="{GLYPH[n]}"/></svg>'
        tiles += f'<div class="a btn" style="{at(x,y,166,120)}background:{c};display:block">{art}<div style="position:absolute;left:12px;bottom:9px;text-align:left;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.35)"><h2 style="font-size:20px">{n}</h2><div style="font:800 10px Nu">{sub}</div></div></div>'
    t = Image.open('/tmp/claude-0/s/334374088778/scratchpad/layers/gate/male.png').crop((0, 0, 96, 144))
    return page(f'''<img class="bg" src="{WORLD}" style="filter:blur(5px) brightness(.55)">
<div class="a paper" style="{at(16,16,262,358)}"></div>
<img class="a" src="{img(t)}" style="{at(84,44,128,192)}image-rendering:pixelated">
<div class="a" style="{at(30,240,234)}color:var(--ink);text-align:center"><h1 style="font-size:24px">Kai</h1><div class="cap">Wildlands Tamer</div>
<div style="display:flex;justify-content:space-around;margin-top:18px;font-size:12px"><span>Beasts caught <b>3</b></span><span>Quests done <b>1</b></span></div></div>
<h1 class="a" style="{at(298,32)}font-size:28px;text-shadow:0 3px 0 var(--line)">Field Menu</h1>
<div class="a btn coral" style="{at(778,22,48,44)}">✕</div>{tiles}''')

# ---------------- 3 battle
def plate(x, y, name, lv, e, hp, mx, foe=False, active=False):
    p = 100 * hp / mx; c, d = ICON[e]
    glow = 'box-shadow:0 0 0 3px var(--amber),0 3px 0 rgba(0,0,0,.35);' if active else ''
    return f'<div class="a glass" style="{at(x,y,128)}{glow}padding:4px 7px 4px"><div style="display:flex;align-items:center;gap:4px"><span style="width:17px;height:17px;border-radius:50%;background:{c};border:1.5px solid var(--line);display:flex;align-items:center;justify-content:center">{svg(d,9)}</span><h3 style="font-size:12px;flex:1">{name}</h3><span style="font:800 9px Nu">Lv{lv}</span></div><div class="bar" style="margin:3px 0 1px"><i class="{"mid" if p<60 else ""}" style="width:{p}%"></i></div><div style="font:800 9px Nu;text-align:right">{hp}/{mx}</div></div>'
def mon(n, x, bottom, h, flip=False):
    return f'<div class="a" style="left:{x}px;top:{bottom-10}px;width:{int(h*1.05)}px;height:18px;border-radius:50%;background:rgba(10,40,20,.3)"></div><img class="a" src="{beast(n,"battler",flip)}" style="left:{x}px;bottom:{390-bottom}px;height:{h}px">'
def battle():
    cards = [(1, 'Leaf Dart', 'Flora', '8 dmg', '#2fae66'), (2, 'Fang Strike', 'Venom', '8 · Poison', '#8a4fc4'), (2, 'Iron Guard', 'Metal', 'Guard all', '#6f8797'), (3, 'Bloom Haze', 'Flora', 'Heal all 8%', '#2fae66'), (0, 'Basic Attack', None, '6 dmg', '#b9772e')]
    hand = ''
    for i, (cost, n, e, eff, c) in enumerate(cards):
        x = 168 + i * 104; up = 14 if i == 1 else 0; dim = 'filter:grayscale(.8) brightness(.75);' if cost == 3 else ''
        ic = svg(ICON[e][1], 26) if e else '<span style="font:700 24px Fr">✦</span>'
        hand += f'<div class="a paper" style="{at(x,292-up,96,90)}{dim}padding:0;overflow:hidden;{"box-shadow:0 0 0 3px var(--amber),0 6px 0 rgba(0,0,0,.35);" if up else ""}"><div style="height:36px;background:{c};display:flex;align-items:center;justify-content:center">{ic}</div><div style="text-align:center;padding-top:6px"><h3 style="font-size:13px;line-height:1">{n}</h3><div style="font:800 10px Nu;margin-top:5px">{eff}</div></div></div><div class="a btn amber" style="{at(x-6,286-up,28,28)}min-height:0;border-radius:50%;box-shadow:0 2px 0 var(--line);font-size:14px">{cost}</div>'
    ap = ''.join(f'<span style="display:inline-block;width:12px;height:12px;margin-left:4px;transform:rotate(45deg);border:2px solid var(--line);background:{"var(--amber)" if i<5 else "#31535a"}"></span>' for i in range(6))
    return page(f'''<img class="bg" src="{FOREST}">
{mon(7,8,230,100)}{mon(3,122,268,134)}{mon(1,252,280,128)}
{mon(2,436,278,128,True)}{mon(6,572,262,124,True)}{mon(4,708,236,92,True)}
{plate(8,56,"Glimmerbat",5,"Wind",40,40)}{plate(142,56,"Hoodfang",5,"Venom",21,36,active=True)}{plate(276,56,"Sprigdeer",5,"Flora",40,44)}
{plate(440,56,"Mudhorn",6,"Stone",56,56,True)}{plate(574,56,"Scalewall",6,"Metal",52,52,True)}{plate(708,56,"Sailback",6,"Tide",40,40,True)}
<div class="a glass" style="{at(302,8,240,36)}display:flex;align-items:center;justify-content:center;gap:8px"><h3 style="font-size:14px">Turn 3</h3><span class="chip" style="background:var(--leaf);padding:0 8px">Hoodfang's move</span></div>
<div class="a" style="left:0;right:0;bottom:0;height:80px;background:linear-gradient(transparent,rgba(8,28,30,.92) 45%)"></div>
<div class="a glass" style="{at(10,300,132,40)}display:flex;align-items:center;justify-content:center"><b style="font:700 13px Fr">AP</b>{ap}</div>
<div class="a btn ink" style="{at(10,346,132,38)}min-height:38px;font-size:13px">Flee</div>
{hand}
<div class="a btn leaf" style="{at(702,292,132,44)}">Tame</div><div class="a btn amber" style="{at(702,342,132,42)}min-height:42px">End turn</div>''')

# ---------------- 4 beast collection
def beasts():
    rows = ''
    for i, (n, name, lv, r, hp, c, note, e) in enumerate([(3, 'Hoodfang', 5, 'Common', 58, 'mid', 'Damaged', 'Venom'), (8, 'Stinkbloom', 2, 'Rare', 100, '', 'Resting', 'Flora'), (1, 'Sprigdeer', 2, 'Common', 100, '', 'Resting', 'Flora')]):
        sel = 'box-shadow:0 0 0 3px var(--amber),0 4px 0 rgba(0,0,0,.35);' if i == 0 else 'opacity:.93;'
        rows += f'<div class="a paper" style="{at(16,62+i*76,306,66)}{sel}"><div class="a" style="{at(6,6,50,50)}border-radius:14px 5px 14px 5px;border:2px solid var(--line);background:#bfe3cf url({beast(n,"portrait")}) right 10% top 30%/150%"></div><div class="a" style="{at(66,6,228)}"><div style="display:flex;justify-content:space-between"><h3 style="font-size:16px">{name}</h3><span style="font:800 11px Nu">Lv{lv} · {r}</span></div><div class="bar" style="margin:4px 0"><i class="{c}" style="width:{hp}%"></i></div><div style="display:flex;justify-content:space-between;align-items:center">{chip(e)}<span style="font:800 10px Nu">{note}</span></div></div></div>'
    stats = ''.join(f'<div style="display:flex;align-items:center;gap:8px;margin-top:7px"><span style="width:52px">{k}</span><div class="bar" style="flex:1"><i class="xp" style="width:{v*7}%"></i></div><b style="width:16px;text-align:right">{v}</b></div>' for k, v in [('Attack', 8), ('Defense', 11), ('Speed', 7)])
    return page(f'''<div class="bg" style="background:radial-gradient(circle at 62% 50%,#3c8a72,#10282d 70%)"></div>
<h1 class="a" style="{at(18,14)}font-size:24px">Your Beasts <span style="font:800 12px Nu;opacity:.7">3 caught</span></h1>
<div class="a btn coral" style="{at(780,10,48,42)}min-height:42px">✕</div>{rows}
<div class="a" style="{at(348,292,250,40)}border-radius:50%;background:rgba(0,0,0,.3)"></div>
<img class="a" src="{beast(3)}" style="left:352px;top:44px;width:244px;height:278px;object-fit:contain">
<div class="a btn amber" style="{at(348,336,160,44)}">Add to party</div><div class="a btn ink" style="{at(518,336,90,44)}opacity:.55">Harvest</div>
<div class="a paper" style="{at(622,62,206,318)}padding:12px 14px"><h2 style="font-size:22px">Hoodfang</h2><div style="margin:3px 0 8px">{chip("Venom")} <span style="font:800 11px Nu">Common · Lv5</span></div>
<div class="cap">Experience 66 / 66</div><div class="bar" style="margin-top:3px"><i class="xp" style="width:100%"></i></div>{stats}
<div class="cap" style="margin-top:14px">Moves</div><div style="font:800 11px Nu;line-height:1.7">Fang Strike · 2 AP<br>Iron Guard · 2 AP<br>Basic Attack · 0 AP</div>
<div style="font:700 10px Nu;margin-top:10px;opacity:.75">Starter Beast: it can never be harvested.</div></div>''')

for name, fn in [('1_world', hud), ('2_menu', menu), ('3_battle', battle), ('4_beasts', beasts)]:
    (HERE / f'{name}.html').write_text(fn())
(HERE / 'shot.js').write_text("""const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:844,height:390},deviceScaleFactor:2});const e=[];p.on('pageerror',x=>e.push(x.message));
for(const n of ['1_world','2_menu','3_battle','4_beasts']){await p.goto('file://'+__dirname+'/'+n+'.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);await p.screenshot({path:__dirname+'/'+n+'.png'})}console.log(e);await b.close()})()""")
