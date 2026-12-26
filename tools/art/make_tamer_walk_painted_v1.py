#!/usr/bin/env python3
"""PAINTED-PIECE PUPPET WALK TEST (ART, 2026-12-26). One male Tamer, one outfit, walk variant C (72 px of ground per cycle).
Input: keyed piece sheets (head, torso, arms, legs; 3 views each: front, side facing right, back) painted to concept B.
Pieces are cut by connected components, scaled by ONE global factor, posed by script (compass-gait rigid legs, opposite arm swing), baked to a 16 x 4 sheet of 96x144 frames (pivot 48,128, sole row 128).
Run: SRC=<dir with k_02_head.png k_03_torso.png k_04_arms.png k_05_legs.png> OUT=<dir> python3 make_tamer_walk_painted_v1.py"""
import os, math, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
SRC = os.environ.get("SRC", "."); OUT = os.environ.get("OUT", "out"); os.makedirs(OUT, exist_ok=True)
FW, FH, PX, PY, K = 96, 144, 48, 128, 4
SC = float(os.environ.get("SC", "0.094"))          # source px -> frame px (global)
S_STRIDE = float(os.environ.get("S", "32"))         # stance travel per half cycle (variant C)
LIFT = float(os.environ.get("LIFT", "5"))
NI, NW = 6, 8
def load(n): return Image.open(f"{SRC}/k_{n}.png").convert("RGBA")
def comps(im, v, minsz=800):
    a = np.asarray(im)[:, v * 512:(v + 1) * 512, 3] > 40; lab, nc = ndi.label(a); objs = ndi.find_objects(lab); sz = ndi.sum(a, lab, range(1, nc + 1)); out = []
    for o, s in zip(objs, sz):
        if s > minsz: out.append((o[1].start + v * 512, o[0].start, o[1].stop + v * 512, o[0].stop))
    return sorted(out)
def crop(im, bb): return im.crop(bb)
def topc(p, rows=8):
    a = np.asarray(p)[..., 3] > 40; ys, xs = np.where(a[:rows]); return float(xs.mean()) if len(xs) else p.width / 2
def botc(p, rows=8):
    a = np.asarray(p)[..., 3] > 40; ys, xs = np.where(a[-rows:]); return float(xs.mean()) if len(xs) else p.width / 2
head, torso, arms, legs = load("02_head"), load("03_torso"), load("04_arms"), load("05_legs")
P = {}   # P[name][view] = dict(img, anchors)
def piece(img, bb): p = crop(img, bb); return p
for v, vn in enumerate(("F", "S", "B")):
    h = piece(head, comps(head, v)[0]); P.setdefault("head", {})[vn] = dict(img=h, a=(botc(h), h.height - 4))
    t = piece(torso, comps(torso, v)[0]); P.setdefault("torso", {})[vn] = dict(img=t, a=(topc(t, 30), 0), bot=(botc(t, 6), t.height))
    ac = comps(arms, v); P.setdefault("arms", {})[vn] = [dict(img=piece(arms, b), a=(topc(piece(arms, b)), 14), a0=math.degrees(math.atan2(topc(piece(arms, b)) - botc(piece(arms, b), 60), piece(arms, b).height))) for b in ac]
    lc = comps(legs, v, 3000)
    if len(lc) == 1 and vn != "S":     # front/back: the shorts join the legs: cut at the gap column below the shorts
        b = lc[0]; p = piece(legs, b); pel = p.crop((0, 0, p.width, int(p.height * 0.27))); P.setdefault("pelvis", {})[vn] = dict(img=pel, a=(p.width / 2, 2)); a = np.asarray(p)[..., 3] > 40; low = a[int(p.height * .75):]; col = np.where(~low.any(0))[0]; mid = p.width // 2
        gap = int(col[np.argmin(abs(col - mid))]) if len(col) else mid
        L = p.crop((0, 0, gap, p.height)); R = p.crop((gap, 0, p.width, p.height)); lists = [(L, (b[0] - 0 + gap / 2 - p.width / 2)), (R, (b[0] + gap + (p.width - gap) / 2 - p.width / 2))]
        P.setdefault("legs", {})[vn] = [dict(img=L, a=(L.width / 2 + (0 if True else 0), 6), ox=-(p.width / 2 - gap / 2)), dict(img=R, a=(R.width / 2, 6), ox=(p.width - gap) / 2 + gap - p.width / 2)]
    else:
        P.setdefault("legs", {})[vn] = [dict(img=piece(legs, b), a=(topc(piece(legs, b)), 6), ox=0) for b in lc]
for n in ("head", "torso", "arms", "legs", "pelvis"):
    for vn in ("F", "B") if n == "pelvis" else "FSB":
        L = P[n][vn]; L = L if isinstance(L, list) else [L]
        for e in L: e["k"] = e["img"].resize((max(1, round(e["img"].width * SC * K)), max(1, round(e["img"].height * SC * K))), Image.LANCZOS)
def put(canvas, e, anchor_src, target, ang=0.0, sy=1.0, sx=1.0, shade=1.0):
    img = e["k"]; ax, ay = anchor_src[0] * SC * K, anchor_src[1] * SC * K
    if sy != 1.0 or sx != 1.0:
        w, h = img.size; img = img.resize((max(1, round(w * sx)), max(1, round(h * sy))), Image.LANCZOS); ax *= sx; ay *= sy
    if shade != 1.0:
        a = np.asarray(img, np.float32).copy(); a[..., :3] *= shade; img = Image.fromarray(a.astype(np.uint8), "RGBA")
    S = int(max(img.size) * 2.4) // 2 * 2; sq = Image.new("RGBA", (S, S), (0, 0, 0, 0)); sq.alpha_composite(img, (int(S / 2 - ax), int(S / 2 - ay)))
    if ang: sq = sq.rotate(ang, resample=Image.BICUBIC, center=(S / 2, S / 2))
    canvas.alpha_composite(sq, (int(round(target[0] * K - S / 2)), int(round(target[1] * K - S / 2))))
def leg_f(p, S):
    p %= 1.0
    if p < .5: return S / 2 - S * (p / .5), 0.0
    t = (p - .5) / .5; e = .5 - .5 * math.cos(math.pi * t); return -S / 2 + S * e, LIFT * math.sin(math.pi * t) ** .8
Lh = P["legs"]["S"][0]["img"].height * SC          # rigid leg length (hip to sole), frame px
def frame(view, phi, walk=True, idle_t=0.0):
    vn = {"down": "F", "up": "B", "left": "S", "right": "S"}[view]; cv = Image.new("RGBA", (FW * K, FH * K), (0, 0, 0, 0))
    pn, pf = phi, phi + .5
    if walk: (fn, ln), (ff, lf) = leg_f(pn, S_STRIDE), leg_f(pf, S_STRIDE)
    else: fn, ln, ff, lf = 0, 0, 0, 0
    stance_f = fn if (pn % 1.0) < .5 else ff
    hh = math.sqrt(max(Lh ** 2 - stance_f ** 2, 1)) if walk else Lh - 0.6 * (0.5 + 0.5 * math.sin(2 * math.pi * idle_t))
    hy = PY - hh; sway = (1.8 * math.sin(2 * math.pi * phi)) if (walk and vn != "S") else 0.0
    tor = P["torso"][vn]; tw = tor["img"].width * SC; th = tor["img"].height * SC; hd = P["head"][vn]
    tcx = PX + sway; tbot = hy + 2.0; ttop = tbot - th
    leglist = P["legs"][vn]; armlist = P["arms"][vn]
    def legdraw(name, f, lift, shade, side=0):
        if vn == "S":
            e = leglist[0]; dy = hh - lift; th_ = math.atan2(f, dy); k = min(1.08, max(0.9, math.hypot(f, dy) / Lh))
            put(cv, e, e["a"], (PX, hy), ang=math.degrees(th_), sy=k, shade=shade); return th_
        e = leglist[side]; ky = max(0.8, (hh - 0.95 * lift) / Lh); bx = PX + sway * .5 + e["ox"] * SC
        put(cv, e, (e["img"].width / 2, e["img"].height), (bx, PY - 0.95 * lift), sy=ky, shade=shade); return 0.0
    if vn == "S":
        thn = None
        # far arm, far leg, near leg, torso, head, near arm
        sw = lambda f: math.atan2(f, hh)
        ea = armlist[0]
        put(cv, ea, (ea["a"][0], ea["a"][1]), (tcx + 1.0, ttop + th * .2), ang=math.degrees(sw(fn)) * .8 + ea["a0"], shade=.80)
        legdraw("far", ff, lf, .80); legdraw("near", fn, ln, 1.0)
        tilt = 1.2 * math.sin(2 * math.pi * phi) if walk else 0
        put(cv, dict(k=tor["k"]), (tor["bot"][0], tor["img"].height), (tcx, tbot), ang=tilt, sx=1.14)
        hbx = tcx - (tor["bot"][0] - tor["a"][0]) * SC * 0 + 0.0
        put(cv, dict(k=hd["img"].resize(hd["k"].size) if False else hd["k"]), hd["a"], (tcx - 0.0, ttop + 3.0 + 0.5 * math.sin(2 * math.pi * phi * 2) * (1 if walk else 0)))
        put(cv, ea, (ea["a"][0], ea["a"][1]), (tcx + 1.0, ttop + th * .2), ang=-math.degrees(sw(fn)) * .8 * -1 if False else -math.degrees(sw(ff)) * .8 + ea["a0"])
    else:
        # ---- classic RPG front/back walk (rev 3): depth from foot height and size; planted foot stays on row 128 ----
        sm = lambda x: max(0.0, min(1.0, x)) ** 2 * (3 - 2 * max(0.0, min(1.0, x)))
        def leg_state(p):
            p %= 1.0
            if p < .5: return (1.0 if p < .35 else 1.0 - sm((p - .35) / .15)), 0.0
            t = (p - .5) / .5; return .5 - .5 * math.cos(math.pi * t), LIFT * math.sin(math.pi * t) ** .8
        legs_ = []
        for side, p in ((0, pn if vn == "F" else pf), (1, pf if vn == "F" else pn)):
            dep, lb = leg_state(p) if walk else (1.0, 0.0)
            soleY = PY - 6.5 * (1 - dep) - 0.6 * lb if walk else PY
            vis = dep if vn == "F" else 1.0 - dep                       # 1 = nearest the camera
            legs_.append((vis, side, dep, soleY))
        for vis, side, dep, soleY in sorted(legs_):
            e = leglist[side]; size = 1.0 + 0.07 * (2 * vis - 1) if walk else 1.0
            bx = PX + sway * .5 + e["ox"] * SC * size - (1 if side == 1 else -1) * 1.3 * (1 - vis)
            put(cv, e, (e["img"].width / 2, e["img"].height), (bx, soleY), sy=max(0.55, (soleY - hy) / Lh), sx=size)
        pe = P["pelvis"][vn]; put(cv, pe, pe["a"], (tcx - sway * .5, hy - 0.5))
        arm_calls = []
        for i, e in enumerate(armlist):
            side = -1 if i == 0 else 1
            fl = (fn if i == 0 else ff) if vn == "F" else (ff if i == 0 else fn)          # forward offset of the SAME-side leg
            q = (-fl / (S_STRIDE / 2)) if walk else 0.0                                        # arm is opposite the leg; q>0 = arm forward
            nq = q if vn == "F" else -q                                                        # >0 = arm nearer the camera
            near = nq > 0.12
            sx_ = tcx + side * (tw / 2 - 0.05 * tw) - side * (2.2 * max(-nq, 0.0) + 1.0 * max(nq, 0.0))
            sc_ = 1.0 + 0.09 * nq
            arm_calls.append((near, lambda e=e, sx_=sx_, nq=nq, side=side, sc_=sc_: put(cv, e, e["a"], (sx_, ttop + th * .15 + (3.0 * nq if nq > 0 else 3.4 * nq)), ang=e["a0"] - side * (6 * max(nq, 0.0) - 2 * max(-nq, 0.0)), sx=sc_, sy=sc_)))
        for fr, f in arm_calls:
            if not fr: f()
        put(cv, dict(k=tor["k"]), (tor["bot"][0], tor["img"].height), (tcx, tbot))
        for fr, f in arm_calls:
            if fr: f()
        put(cv, dict(k=hd["k"]), hd["a"], (tcx, ttop + 3.0 + (0.5 * math.sin(4 * math.pi * phi) if walk else 0)))
    if vn == "S":      # keep the sole row at 127/128: the rotated boot corner must not dip below the ground line
        low = np.where(np.asarray(cv)[..., 3].max(1) > 60)[0].max() / K
        if low > 127.9: cv = Image.fromarray(np.roll(np.asarray(cv), -int(round((low - 127.9) * K)), axis=0).copy(), "RGBA")
    out = cv.resize((FW, FH), Image.LANCZOS)
    if view == "left": out = out.transpose(Image.FLIP_LEFT_RIGHT)
    return out
sheet = Image.new("RGBA", (FW * (NI + NW + 2), FH * 4), (0, 0, 0, 0)); views = ["down", "up", "left", "right"]
for r, v in enumerate(views):
    cols = [frame(v, 0.0, walk=False, idle_t=i / NI) for i in range(NI)] + [frame(v, i / NW, walk=True) for i in range(NW)] + [frame(v, 0.0, walk=False), frame(v, 0.0, walk=False)]
    for c, im in enumerate(cols): sheet.alpha_composite(im, (c * FW, r * FH))
sheet.save(f"{OUT}/tamer_m_painted_sheet.png")
bg = (126, 150, 112, 255); fr = []
for k in range(24):
    cv = Image.new("RGBA", (FW * 4 + 30, FH + 10), bg)
    for j, v in enumerate(views): cv.alpha_composite(sheet.crop(((NI + k % NW) * FW, j * FH, (NI + k % NW + 1) * FW, (j + 1) * FH)), (j * (FW + 10), 5))
    fr.append(cv.resize((cv.width * 2, cv.height * 2), Image.LANCZOS).convert("P", palette=Image.ADAPTIVE))
fr[0].save(f"{OUT}/tamer_m_painted_walk_4dir.gif", save_all=True, append_images=fr[1:], duration=int(os.environ.get("MS", "39")), loop=0, disposal=2)
cs = Image.new("RGBA", (FW * 12, FH), bg)
for ci, (v, c) in enumerate([(v, c) for v in views for c in (0, NI + 1, NI + 5)]): cs.alpha_composite(sheet.crop((c * FW, views.index(v) * FH, (c + 1) * FW, views.index(v) * FH + FH)), (ci * FW, 0))
cs.convert("RGB").resize((cs.width * 2, cs.height * 2), Image.LANCZOS).save(f"{OUT}/contact.png"); print("ok", "leg length px", round(Lh, 1))
