#!/usr/bin/env python3
"""Tamer paper-doll PROOF (ART, 2026-12-25, FREE: script only, zero credits). Per gender, separate layer sheets (64 frames, 1536x576, same grid as world_ph__tamer_sheet_v4.png) with >=2 options per sprite slot,
authored in neutral light grey and TINTED (multiply) at bake time, composited per direction in a fixed z order, walking in 4 directions on the approved v6 rig (96 px per cycle, sole row 128).
Run: OUT=<dir> python3 tools/art/make_tamer_layers_v1.py  ->  <OUT>/layers/<g>/*.png, <OUT>/baked/*.png, GIFs, contact sheet, rig.json."""
import os, re, json, math, sys
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(HERE + "/make_tamer_walk_v6.py").read()
head = src[:src.index("def build(view, P, extra):")]; spr = src[src.index("# ---------------- secondary motion"):src.index("def frames(view, kind):")]
ns = {"__file__": HERE + "/make_tamer_walk_v6.py", "__name__": "tamer_rig"}; exec(head, ns); exec(spr, ns)
import numpy as np
from PIL import Image, ImageDraw
FW, FH, PX, PY, K = ns["FW"], ns["FH"], ns["PX"], ns["PY"], ns["K"]; Cv, ik, pose, springs, HI = ns["Cv"], ns["ik"], ns["pose"], ns["springs"], ns["HI"]; L1, L2, KP, LIFT, LIFT_FB = ns["L1"], ns["L2"], ns["KP"], ns["LIFT"], ns["LIFT_FB"]
OUT_C = (34, 24, 24, 255); G = lambda v: (v, v, v, 255)
VIEWS = ["down", "up", "left", "right"]; NW, NI = 8, 6; NC = NI + NW + 2
class LCv(Cv):
    """one canvas per piece; every draw call goes to the active piece"""
    def __init__(s):
        s.pieces = {}; s.on("_")
        for n in ("hair_back", "hair_front", "beard", "eyes", "pack", "body_head", "body_arm_far", "body_arm_near", "body_leg_far", "body_leg_near", "top_far", "top_torso", "top_near", "pants_far", "pants_near", "shoes_far", "shoes_near"): s.on(n)
    def on(s, name):
        if name not in s.pieces: s.pieces[name] = Image.new("RGBA", (FW * K, FH * K), (0, 0, 0, 0))
        s.im = s.pieces[name]; s.d = ImageDraw.Draw(s.im)
    def out(s): return {k: v.resize((FW, FH), Image.LANCZOS) for k, v in s.pieces.items() if k != "_"}
GEN = {"m": dict(sh=15.0, hem=12.5, head=(12.5, 13.0), arm=8.0, forearm=7.0, leg=10.0, shin=8.2), "f": dict(sh=13.2, hem=11.4, head=(12.0, 12.6), arm=7.2, forearm=6.4, leg=9.4, shin=7.6)}
ZSIDE = ["hair_back", "body_leg_far", "pants_far", "shoes_far", "body_arm_far", "top_far", "pack", "top_torso", "body_leg_near", "pants_near", "shoes_near", "body_head", "eyes", "beard", "hair_front", "body_arm_near", "top_near"]
ZFRONT = ["hair_back", "body_leg_far", "pants_far", "shoes_far", "body_leg_near", "pants_near", "shoes_near", "pack", "top_torso", "body_arm_far", "top_far", "body_arm_near", "top_near", "body_head", "eyes", "beard", "hair_front"]
ZUP = ["hair_back", "body_leg_far", "pants_far", "shoes_far", "body_leg_near", "pants_near", "shoes_near", "top_torso", "pack", "body_arm_far", "top_far", "body_arm_near", "top_near", "body_head", "hair_front"]
ZORDER = {"down": ZFRONT, "up": ZUP, "left": ZSIDE, "right": ZSIDE}
def build_layers(view, P, extra, g, o):
    """o = options dict: hair, top, pants, shoes, beard (None or id). Returns {piece: RGBA 96x144} in neutral greys."""
    c = LCv(); gp = GEN[g]; d = -1 if view == "left" else 1; cx = PX + P["sway"]; hy = P["hip_y"]; sy = hy - 34 - 0.4 * P["bob"]; sw = P["sh_tilt"]; hw = P["hip_tilt"]
    SKIN, SKINF, HAIR, HAIRD = G(255), G(214), G(255), G(190); TOP, TOPD = G(255), G(172); PANT, PANTF = G(255), G(206); SHOE, SHOEF = G(255), G(196)
    def foot_xy(name, side):
        f, lift = P["feet_raw"][name]
        if view == "left": return (PX + d * f, PY - 4.6 - lift)
        sgn = 1 if view == "down" else -1; return (PX + side * 7.5 + P["sway"] * .3, PY + sgn * f - lift * 0.55)
    def front_leg(name, side, hip):
        sgn = 1 if view == "down" else -1; hh = PY - P["hip_y"]; fw, lf = P["feet_raw"][name]; lift = lf * (LIFT_FB / LIFT)
        k3, f3 = ik((0.0, 0.0), (fw, hh - lift), L1, L2, -1.0); hx = hip[0]; flex = max(0.0, k3[0] - fw * 0.5)
        return (hx + side * (1.0 + 0.10 * flex), hip[1] + k3[1] + sgn * 0.30 * k3[0] - 1.5), (hx + side * 0.8, PY - 4.7 - lift)
    legs = {}
    for name, side in (("near", 1), ("far", -1)):
        sd = side if view != "left" else 0
        hip = (cx + sd * 6.0, hy + (hw * sd * 0.25)) if view != "left" else (cx + d * -0.5, hy)
        if view == "left": knee, foot = ik(hip, foot_xy(name, side), L1, L2, -d * 1.0)
        else: knee, foot = front_leg(name, side, hip)
        legs[name] = (hip, knee, foot)
    def leg(name):
        hip, knee, foot = legs[name]; far = name == "far"
        if view != "left":
            c.on("body_leg_" + name); c.cap(knee, foot, gp["shin"] - 0.6, SKINF if far else SKIN)
            c.on("pants_" + name); col = PANTF if far else PANT
            if o["pants"] == "p1": c.cap(hip, knee, gp["leg"], col); c.cap(knee, foot, gp["shin"], col); c.ell(knee[0], knee[1], 4.6, 4.2, col, ow=0.9)
            else: c.cap(hip, (hip[0] + (knee[0] - hip[0]) * .8, hip[1] + (knee[1] - hip[1]) * .8), gp["leg"] + 1.2, col)
            c.on("shoes_" + name); bc = SHOEF if far else SHOE; sg = 1 if view == "down" else -1; hh = 5.0 if o["shoes"] == "s1" else 2.4
            c.cap((foot[0], foot[1] - hh), (foot[0], foot[1] - 0.5), 7.4, bc); c.cap((foot[0], foot[1] - 0.8), (foot[0], foot[1] + sg * 0.4), 6.4, bc); return
        c.on("body_leg_" + name); c.cap(knee, foot, gp["shin"] - 0.6, SKINF if far else SKIN)
        c.on("pants_" + name); col = PANTF if far else PANT
        if o["pants"] == "p1": c.cap(hip, knee, gp["leg"] - .5, col); c.cap(knee, foot, gp["shin"], col)
        else: c.cap(hip, (hip[0] + (knee[0] - hip[0]) * .8, hip[1] + (knee[1] - hip[1]) * .8), gp["leg"] + .7, col)
        c.on("shoes_" + name); bc = SHOEF if far else SHOE; hh = 5.0 if o["shoes"] == "s1" else 2.4; fx = foot[0] + d * 3.5
        c.cap((foot[0], foot[1] - hh), (foot[0], foot[1] - 0.5), 8.0, bc); c.cap((foot[0], foot[1] - 1.0), (fx, foot[1] - 0.2), 7.0, bc)
    for n in ("far", "near"): leg(n)
    SWG = 13.0
    def arm(name, side):
        ph = (P["phi"] + (0.5 if name == "near" else 0.0)) % 1.0; swd = SWG * math.sin(2 * math.pi * ph) * P.get("armgain", 1.0)
        if view == "left":
            sh = (cx + 0.5 * d, sy + 4); a1 = math.radians(swd); bend = math.radians(13 + 9 * max(0.0, math.sin(a1)) / math.sin(math.radians(SWG)))
            el = (sh[0] + d * math.sin(a1) * 15, sh[1] + math.cos(a1) * 15); a2 = a1 + bend; ha = (el[0] + d * math.sin(a2) * 13, el[1] + math.cos(a2) * 13); return sh, el, ha
        dv = 1 if view == "down" else -1; sh = (cx + side * (gp["sh"] - .5), sy + 3 + P["sh_tilt"] * side * -0.35); swv = swd * 2.4; a1 = math.radians(swv); a2 = math.radians(swv * 1.25 + 8)
        el = (sh[0] + side * 1.6, sh[1] + 15 * math.cos(a1) + dv * 0.62 * 15 * math.sin(a1)); ha = (el[0] + side * 0.8, el[1] + 13 * math.cos(a2) + dv * 0.62 * 13 * math.sin(a2)); return sh, el, ha
    for name, side in (("far", -1), ("near", 1)):
        sh, el, ha = arm(name, side); far = name == "far" and view == "left"; sk = SKINF if far else SKIN; tp = G(200) if far else TOP; fr = 1.0 if o["top"] == "t1" else 0.42
        c.on("body_arm_" + name); c.cap(sh, el, gp["arm"] - .8, sk); c.cap(el, ha, gp["forearm"], sk); c.ell(ha[0], ha[1] + 1.5, 3.8, 3.8, sk)
        c.on("top_" + name); c.cap(sh, (sh[0] + (el[0] - sh[0]) * fr, sh[1] + (el[1] - sh[1]) * fr), gp["arm"], tp)
    c.on("top_torso"); half = gp["sh"]; hem = gp["hem"]; waist = hem - (1.4 if g == "f" else 0)
    if view == "left":
        tl = cx + d * P["lean"] * .5; w = 9.0 if g == "m" else 8.2; c.poly([(tl - w, sy), (tl + w, sy), (tl + w - .5, hy + 4), (tl - w + .5, hy + 4)], TOP); c.poly([(tl - w + .5, hy - 2), (tl + w - .5, hy - 2), (tl + w - .5, hy + 4), (tl - w + .5, hy + 4)], TOPD)
        if o["top"] == "t2": c.d.line(c.P([(tl - w + .5, hy - 6), (tl + w - .5, hy - 6)]), fill=G(110), width=int(1.6 * K))
    else:
        c.poly([(cx - half, sy + sw * -.45), (cx + half, sy + sw * .45), (cx + hem, hy + 4 + hw * .2), (cx - hem, hy + 4 - hw * .2)], TOP); c.poly([(cx - hem, hy - 3 - hw * .2), (cx + hem, hy - 3 + hw * .2), (cx + hem, hy + 4 + hw * .2), (cx - hem, hy + 4 - hw * .2)], TOPD)
        if view == "down":
            if o["top"] == "t1": c.d.line(c.P([(cx, sy + 5), (cx, hy - 3)]), fill=G(120), width=int(1.2 * K))
            else: c.d.line(c.P([(cx - 5, sy + 1), (cx, sy + 8), (cx + 5, sy + 1)]), fill=G(110), width=int(1.4 * K)); c.d.line(c.P([(cx - hem, hy - 7), (cx + hem, hy - 7)]), fill=G(110), width=int(1.8 * K))
        elif o["top"] == "t2": c.d.line(c.P([(cx - hem, hy - 7), (cx + hem, hy - 7)]), fill=G(110), width=int(1.8 * K))
    c.on("pack"); ox, oy = extra["pack"]; PK, PKD = (176, 118, 60, 255), (128, 82, 40, 255)
    if view == "left": c.poly([((9 if d < 0 else -9) + cx, sy + 6 + oy), (cx + (9 if d < 0 else -9) + (7 if d < 0 else -7) + ox, sy + 8 + oy), (cx + (9 if d < 0 else -9) + (7 if d < 0 else -7) + ox, sy + 30 + oy), (cx + (9 if d < 0 else -9), sy + 30 + oy)], PK)
    elif view == "up": c.poly([(cx - 11 + ox, sy + 6 + oy), (cx + 11 + ox, sy + 6 + oy), (cx + 10 + ox, sy + 31 + oy), (cx - 10 + ox, sy + 31 + oy)], PK); c.d.line(c.P([(cx - 8 + ox, sy + 14 + oy), (cx + 8 + ox, sy + 14 + oy)]), fill=PKD, width=int(1.6 * K))
    else: c.d.line(c.P([(cx - 9, sy + 1), (cx - 8, hy - 4)]), fill=PKD, width=int(2.0 * K)); c.d.line(c.P([(cx + 9, sy + 1), (cx + 8, hy - 4)]), fill=PKD, width=int(2.0 * K))
    hx0 = cx + (d * P["lean"] if view == "left" else 0); hy0 = sy - 15 + 0.35 * P["bob"]; rx, ry = gp["head"]
    c.on("body_head"); c.cap((hx0, sy + 1), (hx0, sy - 5), 6.0 if g == "m" else 5.4, SKIN); c.ell(hx0, hy0, rx, ry, SKIN)
    def cap_hair(top_extra=0.0):
        bb = [(hx0 - rx - .3) * K, (hy0 - ry - .2) * K, (hx0 + rx + .3) * K, (hy0 + ry - .4) * K]
        if view == "up": c.ell(hx0, hy0 - .4, rx + .5, ry + .4, HAIR); return
        hl = hy0 - 4.2   # hairline: only the crown is covered, the forehead stays skin
        pts = [(hx0 + (rx + .3) * math.cos(math.radians(t)), hy0 - .3 + (ry + .0) * math.sin(math.radians(t))) for t in range(180, 361, 6)]
        pts = [(x, min(y, hl)) if y > hl else (x, y) for x, y in pts]; c.poly(pts, HAIR, ow=0)
        if view == "left":
            bx_ = hx0 - d * (rx - 4.0); c.poly([(hx0 - d * (rx + .3), hy0 - 3), (bx_ + d * 0, hl), (bx_, hy0 + 2.5), (hx0 - d * (rx - 1.0), hy0 + 5.0)], HAIR, ow=0)
        c.d.arc([(hx0 - rx - .9) * K, (hy0 - ry - .8) * K, (hx0 + rx + .9) * K, (hy0 + ry + .2) * K], 180, 360, fill=OUT_C, width=int(2.2 * K))
    hs = o["hair"]
    if view == "up": c.on("hair_front"); cap_hair()
    else: c.on("hair_front"); cap_hair()
    if g == "m" and hs == "h2":      # swept spikes
        c.on("hair_front")
        for k in range(-3, 4): bx = hx0 + k * 3.6; c.poly([(bx - 2.4, hy0 - ry + 1.5), (bx + 2.4, hy0 - ry + 1.5), (bx + k * .5, hy0 - ry - 5.5 - (2 - abs(k) * .3))], HAIR, ow=.9)
    if g == "f" and hs == "h1":      # ponytail (spring)
        c.on("hair_back"); ox_, oy_ = extra["tail"]
        anchor = (hx0 - d * 11.5, hy0 - 2) if view == "left" else ((hx0, hy0 + 1) if view == "up" else (hx0 + 10, hy0 - 6))
        if view == "up": c.on("hair_front")
        tip = (anchor[0] + ox_ + (4 * (-d) if view == "left" else 0), anchor[1] + 13 + oy_); c.cap(anchor, (anchor[0] + ox_ * .45, anchor[1] + 7 + oy_ * .45), 6.0, HAIR); c.cap((anchor[0] + ox_ * .45, anchor[1] + 7 + oy_ * .45), tip, 4.6, HAIR)
    if g == "f" and hs == "h2":      # long hair
        if view == "up": c.on("hair_front"); c.poly([(hx0 - rx - .5, hy0 - 2), (hx0 + rx + .5, hy0 - 2), (hx0 + rx - 1, sy + 22), (hx0 - rx + 1, sy + 22)], HAIR)
        elif view == "down":
            c.on("hair_back"); c.poly([(hx0 - rx - 1, hy0 - 3), (hx0 + rx + 1, hy0 - 3), (hx0 + rx - 1, sy + 20), (hx0 - rx + 1, sy + 20)], HAIR); c.on("hair_front")
            for sd_ in (-1, 1): c.cap((hx0 + sd_ * (rx - .8), hy0 + 2), (hx0 + sd_ * (rx + 1.2), sy + 17), 4.6, HAIR)
        else:
            c.on("hair_back"); c.poly([(hx0 - d * (rx + 1), hy0 - 3), (hx0 - d * (rx - 7), hy0 - 1), (hx0 - d * (rx - 6), sy + 21), (hx0 - d * (rx + 2), sy + 19)], HAIR)
    c.on("eyes")
    if view == "down":
        for ex in (-4.6, 4.6): c.ell(hx0 + ex, hy0 + 3.2, 1.8, 2.2, G(255), ow=0.6); c.ell(hx0 + ex, hy0 + 3.4, .75, .95, G(40), ow=0)
    elif view == "left": ex = hx0 + d * 5.2; c.ell(ex, hy0 + 3.2, 1.7, 2.2, G(255), ow=0.6); c.ell(ex + d * .3, hy0 + 3.4, .75, .95, G(40), ow=0)
    c.on("body_head")
    if view == "down": c.d.line(c.P([(hx0 - 2.0, hy0 + 8.4), (hx0 + 2.0, hy0 + 8.4)]), fill=G(150), width=int(.9 * K))
    if view == "left": c.d.line(c.P([(hx0 + d * 5.5, hy0 + 8.4), (hx0 + d * 8.8, hy0 + 8.2)]), fill=G(150), width=int(.9 * K))
    if o.get("beard") and view != "up":
        c.on("beard"); BD = G(235)
        if view == "down":
            if o["beard"] == "b1": c.poly([(hx0 - 4.2, hy0 + 6.4), (hx0 + 4.2, hy0 + 6.4), (hx0 + 3.4, hy0 + 7.8), (hx0 - 3.4, hy0 + 7.8)], BD, ow=.5)
            else: c.poly([(hx0 - rx + 1.0, hy0 + 6.4), (hx0 - 3.6, hy0 + 6.0), (hx0 + 3.6, hy0 + 6.0), (hx0 + rx - 1.0, hy0 + 6.4), (hx0 + 6, hy0 + ry + 1.2), (hx0, hy0 + ry + 3.4), (hx0 - 6, hy0 + ry + 1.2)], BD, ow=.6); c.d.line(c.P([(hx0 - 2.2, hy0 + 8.6), (hx0 + 2.2, hy0 + 8.6)]), fill=G(70), width=int(.9 * K))
        else:
            if o["beard"] == "b1": c.poly([(hx0 + d * 5.5, hy0 + 6.3), (hx0 + d * 9.6, hy0 + 6.3), (hx0 + d * 9.2, hy0 + 7.9), (hx0 + d * 5.6, hy0 + 7.9)], BD, ow=.5)
            else: c.poly([(hx0 + d * 1.5, hy0 + 6.4), (hx0 + d * (rx - .4), hy0 + 6.4), (hx0 + d * (rx - 1.5), hy0 + ry + 2.8), (hx0 + d * 2.5, hy0 + ry + 1.6)], BD, ow=.6)
    return c.out()
PALETTES = {"skin": [(255, 224, 196), (240, 200, 160), (226, 178, 140), (198, 140, 100), (160, 104, 72), (110, 70, 50)], "hair": [(44, 30, 26), (86, 54, 38), (152, 100, 54), (214, 172, 92), (172, 64, 42), (206, 206, 212)],
            "eyes": [(110, 70, 40), (60, 140, 80), (70, 120, 190), (120, 130, 140)], "cloth": [(58, 134, 112), (190, 70, 72), (70, 100, 180), (226, 178, 70), (150, 100, 170), (232, 232, 224)],
            "pants": [(74, 80, 122), (110, 90, 66), (60, 66, 60), (180, 160, 120)], "shoes": [(104, 70, 44), (60, 50, 50), (190, 190, 190)]}
TINT = {"body": "skin", "hair": "hair", "beard": "hair", "eyes": "eyes", "top": "cloth", "pants": "pants", "shoes": "shoes"}
def tint(im, col):
    a = np.asarray(im, np.float32); a[..., :3] = a[..., :3] * (np.array(col, np.float32) / 255.0); return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
def piece_group(p): return p.split("_")[0]
def tint_for(p, look):
    gp_ = piece_group(p)
    if gp_ == "pack": return None
    kind = TINT[gp_]; return PALETTES[kind][look[{"skin": "skin", "hair": "hair", "eyes": "eyes", "cloth": "top", "pants": "pants", "shoes": "shoes"}[kind] + "_c"]]
def frames_for(view, g, o, kind, nf, spf, idle=False):
    out = []
    for f in range(nf):
        phi = f / nf
        if kind == "walk": P = pose(view, phi)
        else:
            br = math.sin(2 * math.pi * phi); P = {"hip_y": PY - ns["HI"], "bob": -0.9 * br, "sway": 1.0 * math.sin(2 * math.pi * phi + 0.6) if view != "left" else 0.0, "hip_tilt": 0.8 * math.sin(2 * math.pi * phi) if view != "left" else 0.0, "sh_tilt": -0.5 * math.sin(2 * math.pi * phi) if view != "left" else 0.0, "lean": 1.0, "phi": 0.0, "armgain": 0.0, "S": 0.0,
                "feet_raw": {"near": (3.0 if view == "left" else 0.0, 0.0), "far": (-3.0 if view == "left" else 0.0, 0.0)}}; P["hip_y"] = PY - ns["HI"] + 0.4 * P["bob"]
        out.append(build_layers(view, P, spf[f], g, o))
    return out
def special_layers(view, kind, g, o):
    z = {"tail": (0, 0), "pack": (0, 0)}
    if kind == "stop": P = pose(view, 0.0, 0.0); P["armgain"] = 0.0; P["hip_y"] = PY - HI; P["bob"] = 0.0
    else: P = pose(view, 0.88, 0.6); P["armgain"] = 0.5; z = {"tail": (-0.6, 0.3), "pack": (0, 0.2)}
    return build_layers(view, P, z, g, o)
def layer_sheets(g, o):
    """-> {piece: PIL sheet 1536x576} for one option set"""
    sheets = {}
    for r, v in enumerate(VIEWS):
        s = "left" if v == "right" else v
        w_sp = springs(s, 8); i_sp = springs(s, 6, idle=True)
        seq = frames_for(s, g, o, "idle", 6, i_sp, True) + frames_for(s, g, o, "walk", 8, w_sp) + [special_layers(s, "stop", g, o), special_layers(s, "start", g, o)]
        for col, pcs in enumerate(seq):
            for name, im in pcs.items():
                if v == "right": im = im.transpose(Image.FLIP_LEFT_RIGHT)
                if name not in sheets: sheets[name] = Image.new("RGBA", (FW * NC, FH * 4), (0, 0, 0, 0))
                sheets[name].alpha_composite(im, (col * FW, r * FH))
    return sheets
def bake(g, sheetset, look):
    """sheetset: {piece: sheet} for ONE option set; composite per row in that row's z order with palette tints"""
    out = Image.new("RGBA", (FW * NC, FH * 4), (0, 0, 0, 0))
    for r, v in enumerate(VIEWS):
        for p in ZORDER[v]:
            if p not in sheetset: continue
            t = tint_for(p, look); sh = sheetset[p].crop((0, r * FH, FW * NC, (r + 1) * FH)); sh = tint(sh, t) if t else sh; out.alpha_composite(sh, (0, r * FH))
    return out
SLOT_PIECES = {"hair": ["hair_back", "hair_front"], "top": ["top_far", "top_torso", "top_near"], "pants": ["pants_far", "pants_near"], "shoes": ["shoes_far", "shoes_near"], "beard": ["beard"]}
FIXED = ["body_head", "body_arm_far", "body_arm_near", "body_leg_far", "body_leg_near", "eyes", "pack"]
OPTS = {"hair": ["h1", "h2"], "top": ["t1", "t2"], "pants": ["p1", "p2"], "shoes": ["s1", "s2"], "beard": ["b1", "b2"]}
def export_layers(g, out):
    base = {"hair": "h1", "top": "t1", "pants": "p1", "shoes": "s1", "beard": None}; layers = {}
    os.makedirs(f"{out}/layers/{g}", exist_ok=True)
    renders = [("base", dict(base))] + [(f"{slot}_{opt}", {**base, slot: opt}) for slot in ("hair", "top", "pants", "shoes") for opt in OPTS[slot][1:]]
    if g == "m": renders += [("beard_b1", {**base, "beard": "b1"}), ("beard_b2", {**base, "beard": "b2"})]
    for tag, o in renders:
        sh = layer_sheets(g, o)
        if tag == "base":
            for p in FIXED: layers[p] = sh[p]
            for slot in ("hair", "top", "pants", "shoes"):
                for p in SLOT_PIECES[slot]: layers[f"{p.split('_')[0]}_{o[slot]}_{'_'.join(p.split('_')[1:])}"] = sh[p]
        elif tag.startswith("beard"): layers["beard_" + o["beard"]] = sh["beard"]
        else:
            slot = tag.split("_")[0]
            for p in SLOT_PIECES[slot]: layers[f"{p.split('_')[0]}_{o[slot]}_{'_'.join(p.split('_')[1:])}"] = sh[p]
        print(g, tag, "rendered", flush=True)
    for name, im in layers.items(): im.save(f"{out}/layers/{g}/tamer_{g}_{name}.png", optimize=True)
    return layers
def assemble(layers, o):
    s = {p: layers[p] for p in FIXED}
    for slot in ("hair", "top", "pants", "shoes"):
        for p in SLOT_PIECES[slot]: s[p] = layers[f"{p.split('_')[0]}_{o[slot]}_{'_'.join(p.split('_')[1:])}"]
    if o.get("beard"): s["beard"] = layers["beard_" + o["beard"]]
    return s
MIXES = {"m": [dict(o=dict(hair="h1", top="t1", pants="p1", shoes="s1", beard=None), look=dict(skin_c=2, hair_c=1, eyes_c=0, top_c=0, pants_c=0, shoes_c=0)),
               dict(o=dict(hair="h2", top="t2", pants="p2", shoes="s2", beard="b2"), look=dict(skin_c=4, hair_c=3, eyes_c=1, top_c=1, pants_c=1, shoes_c=1)),
               dict(o=dict(hair="h1", top="t2", pants="p1", shoes="s2", beard="b1"), look=dict(skin_c=0, hair_c=5, eyes_c=2, top_c=2, pants_c=2, shoes_c=2)),
               dict(o=dict(hair="h2", top="t1", pants="p2", shoes="s1", beard="b1"), look=dict(skin_c=5, hair_c=0, eyes_c=3, top_c=3, pants_c=3, shoes_c=0))],
         "f": [dict(o=dict(hair="h1", top="t1", pants="p1", shoes="s1", beard=None), look=dict(skin_c=1, hair_c=2, eyes_c=1, top_c=4, pants_c=0, shoes_c=0)),
               dict(o=dict(hair="h2", top="t2", pants="p2", shoes="s2", beard=None), look=dict(skin_c=3, hair_c=4, eyes_c=2, top_c=1, pants_c=1, shoes_c=2)),
               dict(o=dict(hair="h2", top="t1", pants="p1", shoes="s2", beard=None), look=dict(skin_c=5, hair_c=0, eyes_c=0, top_c=2, pants_c=3, shoes_c=1)),
               dict(o=dict(hair="h1", top="t2", pants="p2", shoes="s1", beard=None), look=dict(skin_c=0, hair_c=3, eyes_c=3, top_c=5, pants_c=2, shoes_c=1))]}
def frame_img(sheet, v, col): r = VIEWS.index(v); return sheet.crop((col * FW, r * FH, (col + 1) * FW, (r + 1) * FH))
if __name__ == "__main__":
    out = os.environ.get("OUT", "tamer_proof"); os.makedirs(out + "/baked", exist_ok=True); allm = []
    for g in ("m", "f"):
        layers = export_layers(g, out)
        for i, mx in enumerate(MIXES[g]):
            b = bake(g, assemble(layers, mx["o"]), mx["look"]); fn = f"{out}/baked/tamer_{g}_mix{i + 1}.png"; b.save(fn, optimize=True); allm.append((g, i + 1, b))
            fr = []; bgc = (126, 150, 112, 255)
            for k in range(24):
                cv = Image.new("RGBA", (FW * 4 + 30, FH + 10), bgc)
                for j, v in enumerate(VIEWS): cv.alpha_composite(frame_img(b, v, NI + (k % 8)), (j * (FW + 10), 5))
                fr.append(cv.resize((cv.width * 2, cv.height * 2), Image.NEAREST).convert("P", palette=Image.ADAPTIVE))
            fr[0].save(f"{out}/baked/walk_{g}_mix{i + 1}_4dir.gif", save_all=True, append_images=fr[1:], duration=52, loop=0, disposal=2)   # 52 ms = 8 frames per 96 px cycle at 230 px/s (game speed)
    cols = [(v, c) for v in VIEWS for c in (0, NI + 1, NI + 5)]
    cs = Image.new("RGBA", (FW * len(cols), FH * len(allm)), (126, 150, 112, 255))
    for r, (g, i, b) in enumerate(allm):
        for ci, (v, c) in enumerate(cols): cs.alpha_composite(frame_img(b, v, c), (ci * FW, r * FH))
    cs.convert("RGB").save(f"{out}/contact_sheet_mixes.png")
    json.dump({"layer_order": ZORDER, "sheet": [FW * NC, FH * 4], "frame": [FW, FH], "pivot": [PX, PY], "palettes": PALETTES, "options": OPTS, "fixed_pieces": FIXED, "gender_params": GEN}, open(f"{out}/rig.json", "w"), indent=1)
    print("ok")
