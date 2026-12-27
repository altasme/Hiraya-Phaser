import base64, sys
SP='/tmp/claude-0/s/831887272466/scratchpad/'; U=SP+'ui/docs/design/ui_v1/fonts/'
def b64(p): return base64.b64encode(open(p,'rb').read()).decode()
F=''.join(f"@font-face{{font-family:'{n}';font-weight:{w};src:url(data:font/woff2;base64,{b64(U+f)}) format('woff2')}}" for n,w,f in [('Fredoka',600,'fredoka-latin-600-normal.woff2'),('Fredoka',700,'fredoka-latin-700-normal.woff2'),('Nunito',700,'nunito-latin-700-normal.woff2'),('Nunito',800,'nunito-latin-800-normal.woff2')])
BG='data:image/jpeg;base64,'+b64(SP+'ls/bg.jpg')
def B(n,k='battler'): return 'data:image/png;base64,'+b64(f'b/{n}_{k}.png')
EL={'Flora':'#2fae66','Terra':'#c98a4a','Venom':'#a563dc','Aqua':'#35bfe0','Volt':'#ffd05a'}
CSS=F+"""
*{margin:0;box-sizing:border-box} body{overflow:hidden;background:#0b1c20;font-family:Nunito,sans-serif;color:#fff8e8}
:root{--ink:#0a1c20;--glass:rgba(18,54,60,.94);--glass2:rgba(24,69,73,.96);--amber:#ffb82e;--leaf:#2fae66;--coral:#ff6452;--dim:#b4c7c4;--line:#0b1c20}
.scene{position:absolute;inset:0;background:url(BGIMG) center/cover;filter:brightness(.42) saturate(.9) blur(2px)}
.panel{position:absolute;background:var(--glass);border:calc(var(--u)*2.5) solid var(--line);border-radius:calc(var(--u)*16) calc(var(--u)*5) calc(var(--u)*16) calc(var(--u)*5);box-shadow:0 calc(var(--u)*4) 0 var(--line),inset 0 0 0 calc(var(--u)*1.5) rgba(255,184,46,.35)}
.h{font:700 calc(var(--u)*21) Fredoka;color:#ffe6a3;text-shadow:0 calc(var(--u)*2) 0 var(--line)}
.t{font:800 calc(var(--u)*14) Nunito} .s{font:700 calc(var(--u)*12) Nunito;color:var(--dim)} .n{font:700 calc(var(--u)*16) Fredoka}
.btn{display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*6);height:calc(var(--u)*44);padding:0 calc(var(--u)*18);font:700 calc(var(--u)*16) Fredoka;border:calc(var(--u)*2.5) solid var(--line);border-radius:calc(var(--u)*12) calc(var(--u)*4) calc(var(--u)*12) calc(var(--u)*4);box-shadow:0 calc(var(--u)*3) 0 var(--line);white-space:nowrap}
.amber{background:linear-gradient(#ffcb55,#ffb82e);color:#2a1a00}.green{background:linear-gradient(#3fc47a,#2fae66);color:#04210f}.ghost{background:rgba(10,28,32,.6);color:#fff8e8}.red{background:linear-gradient(#ff7a68,#e0503e);color:#2a0600}.off{opacity:.45}
.chip{display:inline-flex;align-items:center;gap:calc(var(--u)*5);height:calc(var(--u)*20);padding:0 calc(var(--u)*8);border-radius:calc(var(--u)*10);font:800 calc(var(--u)*11) Nunito;color:#08181b;border:calc(var(--u)*1.5) solid var(--line)}
.dot{width:calc(var(--u)*8);height:calc(var(--u)*8);background:#08181b;transform:rotate(45deg);border-radius:calc(var(--u)*2)}
.bar{height:calc(var(--u)*8);background:#0a1c20;border-radius:calc(var(--u)*5);overflow:hidden;border:calc(var(--u)*1.5) solid var(--line)} .bar i{display:block;height:100%}
.row{display:flex;align-items:center}
"""
def chip(el,txt=None):
    return f'<span class=chip style="background:{EL[el]}"><span class=dot></span>{txt or el}</span>'
def bars(items):
    return ''.join(f'<div class=row style="gap:calc(var(--u)*8);margin-top:calc(var(--u)*3)"><span class=s style="width:calc(var(--u)*34)">{k}</span><div class=bar style="flex:1"><i style="width:{v}%;background:{c}"></i></div><span class=t style="width:calc(var(--u)*44);text-align:right">{x}</span></div>' for k,v,c,x in items)
def close(): return '<div class="btn ghost" style="position:absolute;right:calc(var(--u)*14);top:calc(var(--u)*10);height:calc(var(--u)*44);width:calc(var(--u)*44);padding:0;font-size:calc(var(--u)*20)">✕</div>'
def starter():
    cards=[('01','Sprigdeer','Flora','Swift woodland spirit.',[('HP',60,'#2fae66','6'),('ATK',50,'#ffb82e','5'),('SPD',80,'#35bfe0','8')],True),
           ('02','Mudhorn','Terra','Steadfast earth-bound guard.',[('HP',85,'#2fae66','9'),('ATK',60,'#ffb82e','6'),('SPD',30,'#35bfe0','3')],False),
           ('03','Hoodfang','Venom','Cunning, quiet predator.',[('HP',45,'#2fae66','5'),('ATK',80,'#ffb82e','8'),('SPD',60,'#35bfe0','6')],False)]
    h=''
    for i,(n,name,el,txt,st,sel) in enumerate(cards):
        sc='transform:scale(1.04);z-index:2;' if sel else ''
        h+=f'''<div class=panel style="position:relative;flex:1;{sc}padding:calc(var(--u)*8);display:flex;flex-direction:column;align-items:center;{'border-color:#ffb82e;box-shadow:0 calc(var(--u)*4) 0 #0b1c20,0 0 calc(var(--u)*18) rgba(255,184,46,.55);' if sel else ''}">
<div style="position:absolute;inset:0;border-radius:inherit;background:radial-gradient(ellipse at 50% 42%,{EL[el]}55,transparent 65%)"></div>
<div style="position:relative;flex:1;min-height:0;width:100%;display:flex;align-items:flex-end;justify-content:center"><img src="{B(n)}" style="max-height:100%;max-width:92%;object-fit:contain;filter:drop-shadow(0 calc(var(--u)*4) calc(var(--u)*5) rgba(0,0,0,.55))"></div>
<div style="position:relative;margin-top:calc(var(--u)*3)" class=n>{name}</div><div style="position:relative;margin-top:calc(var(--u)*3)">{chip(el)}</div>
<div style="position:relative;width:100%;padding:0 calc(var(--u)*6)">{bars(st)}</div></div>'''
    return f'''<div class=panel style="inset:calc(var(--u)*8) calc(var(--u)*14);padding:calc(var(--u)*8) calc(var(--u)*16);display:flex;flex-direction:column">
<div style="text-align:center"><div class=h>Choose your first Beast</div><div class=s style="margin-top:calc(var(--u)*2)">This choice is permanent. Your first Beast is free.</div></div>
<div style="display:flex;gap:calc(var(--u)*12);margin:calc(var(--u)*7) 0;flex:1;min-height:0;padding:0 calc(var(--u)*4)">{h}</div>
<div style="display:flex;justify-content:center"><div class="btn amber" style="min-width:calc(var(--u)*280)">Choose Sprigdeer</div></div></div>'''
def collection():
    rows=[('03','Hoodfang','Venom','L5','Damaged',38,'#ffb82e',True),('08','Stinkbloom','Flora','L2','Captured',100,'#2fae66',False),('01','Sprigdeer','Flora','L2','Captured',100,'#2fae66',False)]
    r=''
    for n,name,el,lv,stt,hp,c,sel in rows:
        r+=f'''<div class=row style="gap:calc(var(--u)*10);height:calc(var(--u)*62);padding:calc(var(--u)*6);margin-bottom:calc(var(--u)*7);background:{'rgba(255,184,46,.16)' if sel else 'rgba(10,28,32,.55)'};border:calc(var(--u)*2) solid {'#ffb82e' if sel else '#0b1c20'};border-radius:calc(var(--u)*10) calc(var(--u)*3) calc(var(--u)*10) calc(var(--u)*3)">
<div style="width:calc(var(--u)*48);height:calc(var(--u)*48);border-radius:calc(var(--u)*10);background:radial-gradient(circle,{EL[el]}88,#0a1c20);overflow:hidden;display:flex;align-items:flex-end;justify-content:center"><img src="{B(n,'card')}" style="height:150%;margin-bottom:-12%;object-fit:cover;object-position:50% 20%"></div>
<div style="flex:1;min-width:0"><div class=row style="gap:calc(var(--u)*6)"><span class=n>{name}</span><span class=chip style="background:#fff8e8;height:calc(var(--u)*18)">{lv}</span></div>
<div class=row style="gap:calc(var(--u)*8);margin-top:calc(var(--u)*4)"><div class=bar style="flex:1"><i style="width:{hp}%;background:{c}"></i></div><span class=s style="width:calc(var(--u)*64);color:{c}">{stt}</span></div></div></div>'''
    return f'''<div class=panel style="inset:calc(var(--u)*8) calc(var(--u)*12)">
<div class=row style="height:calc(var(--u)*50);padding:0 calc(var(--u)*18)"><span class=h>Your Beasts</span><span class=chip style="background:#ffb82e;margin-left:calc(var(--u)*10)">3 / 40</span></div>{close()}
<div style="position:absolute;left:calc(var(--u)*14);top:calc(var(--u)*54);width:46%;bottom:calc(var(--u)*10);overflow:hidden">{r}</div>
<div style="position:absolute;left:calc(46% + var(--u)*26);right:calc(var(--u)*14);top:calc(var(--u)*54);bottom:calc(var(--u)*10);display:flex;gap:calc(var(--u)*10)">
 <div style="width:46%;position:relative;border-radius:calc(var(--u)*12);background:radial-gradient(ellipse at 50% 55%,#a563dc77,#0a1c20 72%);display:flex;align-items:flex-end;justify-content:center;padding-bottom:calc(var(--u)*6)"><img src="{B('03')}" style="max-height:96%;max-width:96%;object-fit:contain;filter:drop-shadow(0 calc(var(--u)*4) calc(var(--u)*5) rgba(0,0,0,.55))"></div>
 <div style="flex:1;display:flex;flex-direction:column"><div class=row style="gap:calc(var(--u)*6)"><span class=h style="font-size:calc(var(--u)*20)">Hoodfang</span><span class=chip style="background:#fff8e8">L5</span></div>
 <div class=row style="gap:calc(var(--u)*6);margin-top:calc(var(--u)*4)">{chip('Venom')}<span class=chip style="background:#c8d0d6">Common</span></div>
 {bars([('HP',40,'#ffb82e','16/40'),('ATK',50,'#ff6452','8'),('DEF',70,'#35bfe0','11'),('SPD',45,'#2fae66','7'),('EXP',100,'#a563dc','66')])}
 <div style="flex:1"></div><div class=s style="margin-bottom:calc(var(--u)*5)">Starter Beast: it can never be harvested.</div>
 <div class=row style="gap:calc(var(--u)*8)"><div class="btn green" style="flex:1;padding:0">Add to party</div><div class="btn red off" style="flex:1;padding:0">Harvest</div></div></div></div></div>'''
def center():
    rows=[('03','Hoodfang','L5','16 / 40',40,'#ffb82e','Damaged',False),('08','Stinkbloom','L2','66 / 66',100,'#2fae66','Recovering 00:21',True)]
    r=''
    for n,name,lv,hp,pc,c,stt,dis in rows:
        r+=f'''<div class=row style="gap:calc(var(--u)*10);height:calc(var(--u)*66);padding:calc(var(--u)*6) calc(var(--u)*8);margin-bottom:calc(var(--u)*8);background:rgba(10,28,32,.55);border:calc(var(--u)*2) solid #0b1c20;border-radius:calc(var(--u)*10) calc(var(--u)*3) calc(var(--u)*10) calc(var(--u)*3)">
<div style="width:calc(var(--u)*52);height:calc(var(--u)*52);border-radius:calc(var(--u)*10);background:radial-gradient(circle,#ffffff22,#0a1c20);overflow:hidden;display:flex;justify-content:center;align-items:flex-end"><img src="{B(n)}" style="max-height:92%;max-width:92%;margin-bottom:calc(var(--u)*2);object-fit:contain"></div>
<div style="flex:1;min-width:0"><div class=row style="gap:calc(var(--u)*6)"><span class=n>{name}</span><span class=chip style="background:#fff8e8;height:calc(var(--u)*18)">{lv}</span><span class=s style="margin-left:auto;color:{c}">{stt}</span></div>
<div class=row style="gap:calc(var(--u)*8);margin-top:calc(var(--u)*5)"><div class=bar style="flex:1"><i style="width:{pc}%;background:{c}"></i></div><span class=t>{hp}</span></div></div>
<div class="btn green {'off' if dis else ''}" style="padding:0 calc(var(--u)*12)">Recover</div><div class="btn ghost {'off' if dis else ''}" style="padding:0 calc(var(--u)*12)"><b style="color:#ff6452">✚</b> Potion ×1</div></div>'''
    return f'''<div class=panel style="inset:calc(var(--u)*8) calc(var(--u)*12)">
<div class=row style="height:calc(var(--u)*50);padding:0 calc(var(--u)*18)"><span class=h>Tamer Center</span><span class=s style="margin-left:calc(var(--u)*12)">Damaged 00:30 · Fainted 02:00</span></div>{close()}
<div style="position:absolute;left:calc(var(--u)*16);right:calc(var(--u)*16);top:calc(var(--u)*56);bottom:calc(var(--u)*10);display:flex;flex-direction:column">
<div class="btn amber" style="width:100%;margin-bottom:calc(var(--u)*9)">Recover all Beasts</div>{r}<div style="flex:1"></div>
<div class=row style="gap:calc(var(--u)*10)"><span class=chip style="background:#ff9a80">✚ Healing Potions 1</span><span class=s>Beast Candy: not available yet</span></div></div></div>'''
def formation():
    def slot(lbl,n,name,lv,el):
        return f'''<div class=panel style="position:relative;width:calc(var(--u)*128);height:calc(var(--u)*226);padding:calc(var(--u)*6);display:flex;flex-direction:column;align-items:center">
<div class=chip style="background:#ffb82e">{lbl}</div>
<div style="flex:1;width:100%;display:flex;align-items:flex-end;justify-content:center;background:radial-gradient(ellipse at 50% 60%,{EL[el]}66,transparent 70%)"><img src="{B(n)}" style="max-height:98%;max-width:98%;object-fit:contain;filter:drop-shadow(0 calc(var(--u)*4) calc(var(--u)*4) rgba(0,0,0,.55))"></div>
<div class=n>{name}</div><div class=row style="gap:calc(var(--u)*6);margin-top:calc(var(--u)*2)">{chip(el)}<span class=chip style="background:#fff8e8">{lv}</span></div></div>'''
    return f'''<div class=panel style="inset:calc(var(--u)*8) calc(var(--u)*12)">
<div style="text-align:center;padding-top:calc(var(--u)*8)"><div class=h>Your formation</div><div class=s>Positions lock when the battle starts.</div></div>
<div style="position:absolute;left:calc(var(--u)*18);top:calc(var(--u)*58);display:flex;gap:calc(var(--u)*12)">{slot('BACK','03','Hoodfang','L5','Venom')}{slot('MID','08','Stinkbloom','L2','Flora')}{slot('FRONT','01','Sprigdeer','L2','Flora')}</div>
<div class=h style="position:absolute;left:calc(var(--u)*478);top:calc(var(--u)*150);font-size:calc(var(--u)*34);color:#ffb82e">VS</div>
<div class=panel style="position:absolute;right:calc(var(--u)*18);top:calc(var(--u)*58);width:calc(var(--u)*176);height:calc(var(--u)*226);padding:calc(var(--u)*6);display:flex;flex-direction:column;align-items:center;border-color:#ff6452">
<div class=chip style="background:#ff6452">WILD BEAST AHEAD</div><div style="flex:1;width:100%;display:flex;align-items:flex-end;justify-content:center;background:radial-gradient(ellipse at 50% 60%,#c98a4a77,transparent 70%)"><img src="{B('02')}" style="max-height:98%;max-width:98%;object-fit:contain;filter:drop-shadow(0 calc(var(--u)*4) calc(var(--u)*4) rgba(0,0,0,.55))"></div><div class=n>Mudhorn</div><div class=row style="gap:calc(var(--u)*6);margin-top:calc(var(--u)*2)">{chip('Terra')}<span class=chip style="background:#fff8e8">L6</span></div></div>
<div style="position:absolute;left:0;right:0;bottom:calc(var(--u)*8);display:flex;justify-content:center;gap:calc(var(--u)*14)"><div class="btn ghost" style="min-width:calc(var(--u)*130)">Cancel</div><div class="btn amber" style="min-width:calc(var(--u)*200)">Start battle</div></div></div>'''
SC={'starter':starter,'collection':collection,'center':center,'formation':formation}
for name,fn in SC.items():
    for W,H in ((844,390),(1280,720)):
        u=H/390
        html=f'<!doctype html><meta charset=utf-8><style>{CSS.replace("BGIMG",BG)}</style><body style="width:{W}px;height:{H}px;--u:{u:.4f}px"><div class=scene></div>{fn()}</body>'
        open(f'm_{name}_{W}.html','w').write(html)
