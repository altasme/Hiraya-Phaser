#!/usr/bin/env python3
"""V5 FRONT/BACK KNEE ARTICULATION (H-ART-0181; side views unchanged from v4). Derived from V4. V4 RELAXED GAIT REBUILD (H-ART-0180, director approved, zero credits). Derived from make_tamer_motion_study.py (same identity, colours, proportions, frame 96x144, pivot (48,128)); changes: gentle shoulder-driven arm swing with slight elbow bend and hands at hip level, far limbs shaded darker so the two half cycles read as opposite phases, straighter stance, visible foot lift, contact pose on frames 0 and 4, two extra columns (14 = stop pose, 15 = start pose).
Original docstring: TAMER placeholder review + 0-credit MOTION STUDY (H-ART-0124). Not final art, not for the game.
The existing ART placeholder Tamer (client/assets/_pipeline/placeholder_kit/tamer, 56x112 mannequin: grey skin, blue outfit, dark hair, outline 2px)
is re-built as an ARTICULATED figure in the same colours and proportions, so timing, pivots, frame layout and foot contact can be fixed BEFORE painted art is bought.
Walk = 8 frames (contact, down, passing, up, x2), idle = 6 frames, 4 directions (right = mirror of left). Frame 96x144, pivot (48,128) PROPOSED."""
import os, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = HERE
FW, FH = 96, 144; PX, PY = 48, 128; K = 4
# V6 colour: the figure is no longer a grey mannequin (same shapes, motion and sole line). PROCEDURAL colour pass, not painted art.
SKIN = (226, 178, 140, 255); CLOTH = (58, 134, 112, 255); CLOTH_D = (40, 100, 84, 255); HAIR = (62, 42, 34, 255); OUT = (34, 24, 24, 255); PACK = (176, 118, 60, 255); PACK_D = (128, 82, 40, 255)
TROUSER = (74, 80, 122, 255); TROUSER_FAR = (54, 60, 96, 255); BOOT = (104, 70, 44, 255); BOOT_FAR = (78, 52, 32, 255)
SKIN_FAR = (192, 146, 110, 255); CLOTH_FAR = (46, 108, 90, 255)
def font(sz):
    try: return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", sz)
    except Exception: return ImageFont.load_default()
class Cv:
    def __init__(s): s.im = Image.new("RGBA", (FW * K, FH * K), (0, 0, 0, 0)); s.d = ImageDraw.Draw(s.im)
    def P(s, pts): return [(x * K, y * K) for x, y in pts]
    def cap(s, a, b, w, fill, ow=1.1):
        for col, ww in ((OUT, w + 2 * ow), (fill, w)):
            s.d.line(s.P([a, b]), fill=col, width=int(ww * K)); r = ww / 2
            for p in (a, b): s.d.ellipse([(p[0] - r) * K, (p[1] - r) * K, (p[0] + r) * K, (p[1] + r) * K], fill=col)
    def ell(s, cx, cy, rx, ry, fill, ow=1.1):
        s.d.ellipse([(cx - rx - ow) * K, (cy - ry - ow) * K, (cx + rx + ow) * K, (cy + ry + ow) * K], fill=OUT); s.d.ellipse([(cx - rx) * K, (cy - ry) * K, (cx + rx) * K, (cy + ry) * K], fill=fill)
    def poly(s, pts, fill, ow=1.1):
        s.d.polygon(s.P(pts), fill=fill, outline=OUT)
        n = len(pts)
        for i in range(n): s.d.line(s.P([pts[i], pts[(i + 1) % n]]), fill=OUT, width=int(ow * 2 * K))
        s.d.polygon(s.P(pts), fill=fill)
    def out(s): return s.im.resize((FW, FH), Image.LANCZOS)
def ik(h, f, L1, L2, bend):
    dx, dy = f[0] - h[0], f[1] - h[1]; d = math.hypot(dx, dy); reach = L1 + L2
    if d > reach: f = (h[0] + dx * reach / d, h[1] + dy * reach / d); dx, dy = f[0] - h[0], f[1] - h[1]; d = reach
    d = max(d, 1e-3); a = (L1 * L1 - L2 * L2 + d * d) / (2 * d); hh = math.sqrt(max(L1 * L1 - a * a, 0)); ux, uy = dx / d, dy / d
    return (h[0] + ux * a + bend * -uy * hh, h[1] + uy * a + bend * ux * hh), f
def ease(t): return .5 - .5 * math.cos(math.pi * t)
# ---------------- motion model (continuous in phi) ----------------
S_SIDE, S_VERT = 42.0, 42.0; KP = 0.7; LIFT_FB = 11.0       # stance travel per half cycle; ground px per cycle = 2*S*... (see GROUND_PX_PER_CYCLE)
LIFT = 9.0; L1 = L2 = 26.5; HIP_BASE = 84.0          # V6: slightly longer bones (same hip height) so a 44 px half-stride is reachable without stretching the leg
def leg_f(p, S):   # forward offset of the foot relative to the hip, p in [0,1): stance first half
    p %= 1.0
    if p < .5: return S / 2 - S * (p / .5), 0.0
    t = (p - .5) / .5; return -S / 2 + S * ease(t), LIFT * math.sin(math.pi * t) ** .8
HB, HI = 54.0, 57.0   # walk mean hip height / standing hip height above the pivot line (standing legs read straight, walk keeps a soft knee)
def hip_h(phi, bobamp=1.4): return HB - bobamp * math.cos(4 * math.pi * (phi - .06))
def pose(view, phi, ss=1.0):
    """returns joint dict for one instant; view in down/up/left (right = mirror of left)"""
    S = (S_SIDE if view == "left" else S_VERT) * ss; hh = hip_h(phi); hy = PY - hh
    nearp, farp = phi, phi + .5
    P = {"hip_y": hy, "bob": hh - HB}
    # weight transfer: torso shifts toward the stance leg (front/back), counter-rotation of shoulders against hips
    stance_side = math.sin(2 * math.pi * phi)           # +1 near leg stance (peaks mid-stance of near leg)
    P["sway"] = (2.2 * math.sin(2 * math.pi * phi + 0.0)) if view != "left" else 0.0
    P["hip_tilt"] = (3.0 * math.sin(2 * math.pi * phi)) if view != "left" else 0.0
    P["sh_tilt"] = -1.3 * P["hip_tilt"] if view != "left" else 0.0
    P["lean"] = 2.0 if view == "left" else 0.0            # slight forward lean in profile
    feet = {}
    for name, p in (("near", nearp), ("far", farp)):
        f, lift = leg_f(p, S); feet[name] = (f, lift)
    P["feet_raw"] = feet; P["phi"] = phi; P["S"] = S
    return P
def build(view, P, extra):
    c = Cv(); d = -1 if view == "left" else 1; cx = PX + P["sway"]; hy = P["hip_y"]; sy = hy - 34 - 0.4 * P["bob"]
    sw = P["sh_tilt"]; hw = P["hip_tilt"]
    # feet / legs
    def foot_xy(name, side):
        f, lift = P["feet_raw"][name]
        if view == "left": return (PX + d * f - 0.0, PY - 4.6 - lift)
        sgn = 1 if view == "down" else -1
        return (PX + side * 7.5 + P["sway"] * .3, PY + sgn * f * (1.0) - lift * 0.55)
    def front_leg(name, side, hip):
        # sagittal leg (fwd, down-from-hip) solved with 2-bone IK so the knee really flexes, then projected: screen_y = hip_y + down + sgn*KP*fwd
        sgn = 1 if view == "down" else -1; hh = PY - P["hip_y"]; fw, lf = P["feet_raw"][name]
        p = (P["phi"] + (0.0 if name == "near" else 0.5)) % 1.0
        lift = lf * (LIFT_FB / LIFT)
        k3, f3 = ik((0.0, 0.0), (fw, hh - lift), L1, L2, -1.0)
        def pr(q): return (hip[0] + side * 7.5 - (cx_hipx0(side) if False else 0) + 0.0, hip[1] + q[1] + sgn * KP * q[0])
        hx = hip[0]; flex = max(0.0, k3[0] - fw * 0.5) 
        kn = (hx + side * (1.0 + 0.10 * flex), hip[1] + k3[1] + sgn * 0.30 * k3[0] - 1.5)
        ft = (hx + side * 0.8, PY - 4.7 - lift)  # V6: sole (ankle + 4.7 incl. outline) always on the pivot line; only the lifted foot rises
        return kn, ft
    legs = {}
    for name, side in (("near", 1), ("far", -1)):
        sd = side if view != "left" else 0
        hip = (cx + sd * 6.0 + (hw * .0), hy + (hw * sd * 0.25)) if view != "left" else (cx + d * -0.5, hy)
        foot = foot_xy(name, side); bend = (-d if view == "left" else 0.0)
        if view != "left": bend = 1 if side > 0 else -1                # knees bow slightly outward in front/back
        knee, foot = ik(hip, foot, L1, L2, bend * (1 if view == "left" else 0.12))
        if view == "left": knee, foot = ik(hip, foot_xy(name, side), L1, L2, -d * 1.0)
        if view != "left": knee, foot = front_leg(name, side, hip)
        legs[name] = (hip, knee, foot)
    def draw_leg(name, col=None, back=False):
        hip, knee, foot = legs[name]
        if view != "left":
            col = TROUSER_FAR if back else TROUSER; bc = BOOT_FAR if back else BOOT; c.cap(hip, knee, 10.0, col); c.cap(knee, foot, 8.2, col); c.ell(knee[0], knee[1], 4.6, 4.2, col, ow=0.9)
            sg = 1 if view == "down" else -1; c.cap((foot[0], foot[1] - 5.0), (foot[0], foot[1] - 0.5), 7.4, bc); c.cap((foot[0], foot[1] - 0.8), (foot[0], foot[1] + sg * 0.4), 6.4, bc); return
        col = TROUSER_FAR if name == "far" else TROUSER; bc = BOOT_FAR if name == "far" else BOOT
        c.cap(hip, knee, 9.5, col); c.cap(knee, foot, 8.5, col)
        fx = foot[0] + d * 3.5; c.cap((foot[0], foot[1] - 5.0), (foot[0], foot[1] - 0.5), 8.0, bc); c.cap((foot[0], foot[1] - 1.0), (fx, foot[1] - 0.2), 7.0, bc)
    def draw_pair():
        # the leg whose foot is nearer the camera is drawn last; the farther one is shaded darker so the alternation reads
        ydn = {n: legs[n][2][1] for n in ("near", "far")}; first, second = sorted(("near", "far"), key=lambda n: ydn[n] * (1 if view == "down" else -1))
        draw_leg(first, back=True); draw_leg(second)
    # arms (relaxed): swing from the shoulder, opposite to the same-side leg, slight elbow bend, hands near hip level
    SW = 13.0
    def arm(name, side):
        ph = (P["phi"] + (0.5 if name == "near" else 0.0)) % 1.0
        sw = SW * math.sin(2 * math.pi * ph) * P.get("armgain", 1.0)               # + = forward
        if view == "left":
            sh = (cx + 0.5 * d, sy + 4); a1 = math.radians(sw); bend = math.radians(13 + 9 * max(0.0, math.sin(a1)) / math.sin(math.radians(SW)))
            el = (sh[0] + d * math.sin(a1) * 15, sh[1] + math.cos(a1) * 15); a2 = a1 + bend
            ha = (el[0] + d * math.sin(a2) * 13, el[1] + math.cos(a2) * 13); return sh, el, ha
        dv = 1 if view == "down" else -1; sh = (cx + side * 14.5, sy + 3 + sw_tilt(side))
        swv = sw * 2.4                                                    # V6: front/back swing is foreshortened, so drive a larger angle; hand travels toward / away from the camera (screen y) and grows slightly when forward
        a1 = math.radians(swv); a2 = math.radians(swv * 1.25 + 8)
        el = (sh[0] + side * 1.6, sh[1] + 15 * math.cos(a1) + dv * 0.62 * 15 * math.sin(a1)); ha = (el[0] + side * 0.8, el[1] + 13 * math.cos(a2) + dv * 0.62 * 13 * math.sin(a2)); return sh, el, ha
    def sw_tilt(side): return P["sh_tilt"] * side * -0.35
    def draw_arm(name, side, col=None):
        far = (name == "far" and view == "left"); sh, el, ha = arm(name, side)
        c.cap(sh, el, 8.0, CLOTH_FAR if far else CLOTH); c.cap(el, ha, 7.0, SKIN_FAR if far else SKIN); c.ell(ha[0], ha[1] + 1.5, 3.8, 3.8, SKIN_FAR if far else SKIN)
    # torso
    def torso(front=True):
        if view == "left":
            tl = cx + d * P["lean"] * .5
            pts = [(tl - 9, sy), (tl + 9, sy + .0), (tl + 8.5, hy + 4), (tl - 8.5, hy + 4)]; c.poly(pts, CLOTH)
            c.poly([(tl - 8.5, hy - 2), (tl + 8.5, hy - 2), (tl + 8.5, hy + 4), (tl - 8.5, hy + 4)], CLOTH_D)
        else:
            pts = [(cx - 15, sy + sw * -.45), (cx + 15, sy + sw * .45), (cx + 12.5, hy + 4 + hw * .2), (cx - 12.5, hy + 4 - hw * .2)]; c.poly(pts, CLOTH)
            c.poly([(cx - 12.5, hy - 3 - hw * .2), (cx + 12.5, hy - 3 + hw * .2), (cx + 12.5, hy + 4 + hw * .2), (cx - 12.5, hy + 4 - hw * .2)], CLOTH_D)
            if front: c.d.line(c.P([(cx, sy + 5), (cx, hy - 3)]), fill=(66, 100, 138, 255), width=int(1.2 * K))
    # head (+ secondary hair tail)
    hx0 = cx + (d * P["lean"] if view == "left" else 0); hy0 = sy - 15 + 0.35 * P["bob"]
    def head():
        c.cap((hx0, sy + 1), (hx0, sy - 5), 6.0, SKIN)
        c.ell(hx0, hy0, 12.5, 13.0, SKIN)
        if view == "down": c.d.pieslice([(hx0 - 12.8) * K, (hy0 - 13.2) * K, (hx0 + 12.8) * K, (hy0 + 12.6) * K], 180, 360, fill=HAIR); c.d.arc([(hx0 - 13.4) * K, (hy0 - 13.8) * K, (hx0 + 13.4) * K, (hy0 + 13.2) * K], 180, 360, fill=OUT, width=int(2.2 * K))
        elif view == "up": c.ell(hx0, hy0 - .4, 13, 13.4, HAIR)
        if view == "down":
            for ex in (-4.6, 4.6): c.ell(hx0 + ex, hy0 + 3.2, 1.7, 2.1, (30, 22, 24, 255), ow=0.0); c.ell(hx0 + ex + .5, hy0 + 2.5, .6, .6, (255, 255, 255, 255), ow=0.0)
            c.d.line(c.P([(hx0 - 2.0, hy0 + 8.2), (hx0 + 2.0, hy0 + 8.2)]), fill=(150, 96, 84, 255), width=int(0.9 * K))
            c.ell(hx0 - 7.4, hy0 + 6.4, 2.0, 1.2, (236, 140, 120, 255), ow=0.0); c.ell(hx0 + 7.4, hy0 + 6.4, 2.0, 1.2, (236, 140, 120, 255), ow=0.0)
        if view == "left":
            c.ell(hx0 + d * 5.2, hy0 + 3.2, 1.6, 2.1, (30, 22, 24, 255), ow=0.0); c.ell(hx0 + d * 5.2 + .5, hy0 + 2.5, .55, .55, (255, 255, 255, 255), ow=0.0)
        if view == "left":   # hair cap (side views), drawn after the face so the eye stays on the skin
            c.d.pieslice([(hx0 - 12.8) * K, (hy0 - 13.2) * K, (hx0 + 12.8) * K, (hy0 + 12.6) * K], 180, 360, fill=HAIR); c.d.pieslice([(hx0 - 12.8) * K, (hy0 - 13.2) * K, (hx0 + 12.8) * K, (hy0 + 12.6) * K], 270 if d < 0 else 90, 450 if d < 0 else 270, fill=HAIR)
            c.d.arc([(hx0 - 13.4) * K, (hy0 - 13.8) * K, (hx0 + 13.4) * K, (hy0 + 13.2) * K], 180, 360, fill=OUT, width=int(2.2 * K))
        # ponytail (motion-study accessory): spring offset (dx, dy) relative to its rest anchor
        ox, oy = extra["tail"]
        if view == "left": anchor = (hx0 - d * 11.5, hy0 - 2)
        elif view == "up": anchor = (hx0, hy0 + 1)
        else: anchor = (hx0 + 10, hy0 - 6)
        if view != "down" or True:
            tip = (anchor[0] + ox + (4 * (-d) if view == "left" else 0), anchor[1] + 13 + oy)
            c.cap(anchor, (anchor[0] + ox * .45, anchor[1] + 7 + oy * .45), 6.0, HAIR); c.cap((anchor[0] + ox * .45, anchor[1] + 7 + oy * .45), tip, 4.6, HAIR)
    def pack():
        ox, oy = extra["pack"]
        if view == "left": px = cx + d * -1 * -1 * 0 - d * -9 - 0; c.poly([(cx + (-d) * -1 * -1 * 0 + (-d) * -0 + (9 if d < 0 else -9) - 0 + 0, sy + 6 + oy), (cx + (9 if d < 0 else -9) + (7 if d < 0 else -7) + ox, sy + 8 + oy), (cx + (9 if d < 0 else -9) + (7 if d < 0 else -7) + ox, sy + 30 + oy), (cx + (9 if d < 0 else -9), sy + 30 + oy)], PACK)
        elif view == "up": c.poly([(cx - 11 + ox, sy + 6 + oy), (cx + 11 + ox, sy + 6 + oy), (cx + 10 + ox, sy + 31 + oy), (cx - 10 + ox, sy + 31 + oy)], PACK); c.d.line(c.P([(cx - 8 + ox, sy + 14 + oy), (cx + 8 + ox, sy + 14 + oy)]), fill=PACK_D, width=int(1.6 * K))
        else: c.d.line(c.P([(cx - 9, sy + 1), (cx - 8, hy - 4)]), fill=PACK_D, width=int(2.0 * K)); c.d.line(c.P([(cx + 9, sy + 1), (cx + 8, hy - 4)]), fill=PACK_D, width=int(2.0 * K))
    # draw order
    if view == "left": draw_leg("far"); draw_arm("far", -1); pack(); torso(); draw_leg("near"); head(); draw_arm("near", 1)
    elif view == "down": draw_pair(); pack(); torso(); draw_arm("far", -1); draw_arm("near", 1); head()
    else: draw_pair(); torso(False); pack(); draw_arm("far", -1); draw_arm("near", 1); head()
    return c.out(), legs
# ---------------- secondary motion: damped springs run to steady state, sampled on the last cycle ----------------
def springs(view, nf, cycles=8, sub=10, idle=False):
    k, cdamp = (60.0, 7.0); dt = 1.0 / (nf * sub); st = {"tail": [0.0, 0.0, 0.0, 0.0], "pack": [0.0, 0.0, 0.0, 0.0]}; out = []
    def head_pos(t):
        phi = t % 1.0
        if idle: return (1.2 * math.sin(2 * math.pi * phi), -0.7 * math.sin(2 * math.pi * phi + .5))
        P = pose(view, phi); return (P["sway"], -P["bob"])
    prev = head_pos(0); pv = (0, 0)
    for step in range(cycles * nf * sub):
        t = step * dt; hp = head_pos(t); v = ((hp[0] - prev[0]) / dt, (hp[1] - prev[1]) / dt); a = ((v[0] - pv[0]) / dt, (v[1] - pv[1]) / dt); prev, pv = hp, v
        for key, gain in (("tail", 1.0), ("pack", .55)):
            x, y, vx, vy = st[key]; ax = -k * x - cdamp * vx - gain * a[0] * .02; ay = -k * y - cdamp * vy - gain * a[1] * .02 - (0.0)
            vx += ax * dt; vy += ay * dt; x += vx * dt; y += vy * dt; st[key] = [max(-5, min(5, x)), max(-4, min(4, y)), vx, vy]
        if step >= (cycles - 1) * nf * sub and (step - (cycles - 1) * nf * sub) % sub == 0: out.append({k2: (st[k2][0], st[k2][1]) for k2 in st})
    return out
def frames(view, kind):
    nf = 8 if kind == "walk" else 6; sp = springs(view, nf, idle=(kind == "idle")); res = []; meta = []
    for f in range(nf):
        phi = f / nf
        if kind == "walk": P = pose(view, phi)
        else:
            br = math.sin(2 * math.pi * phi); P = {"hip_y": PY - HI, "bob": -0.9 * br, "sway": 1.0 * math.sin(2 * math.pi * phi + 0.6) if view != "left" else 0.0, "hip_tilt": 0.8 * math.sin(2 * math.pi * phi) if view != "left" else 0.0,
                                                  "sh_tilt": -0.5 * math.sin(2 * math.pi * phi) if view != "left" else 0.0, "lean": 1.0, "phi": 0.0, "armgain": 0.0, "S": 0.0, "feet_raw": {"near": (3.0 if view == "left" else 0.0, 0.0), "far": (-3.0 if view == "left" else 0.0, 0.0)}}
            P["hip_y"] = PY - HI + 0.4 * P["bob"]
        im, legs = build(view, P, sp[f]); res.append(im); meta.append({"foot_near": legs["near"][2], "foot_far": legs["far"][2], "bob": P["bob"]})
    return res, meta


def special(view, kind, spf):
    if kind == "stop": P = pose(view, 0.0, 0.0); P["armgain"] = 0.0; P["hip_y"] = PY - HI; P["bob"] = 0.0
    else: P = pose(view, 0.88, 0.6); P["armgain"] = 0.5
    im, legs = build(view, P, spf); return im
VIEWS = ["down", "up", "left", "right"]; NW, NI = 8, 6; NC = NI + NW + 2
OUTD = os.environ.get("OUT", HERE + "/walk_v6"); os.makedirs(OUTD, exist_ok=True)
sheet = Image.new("RGBA", (FW * NC, FH * 4)); allmeta = {}
for r, v in enumerate(VIEWS):
    src = "left" if v == "right" else v
    w_, wm = frames(src, "walk"); i_, im_ = frames(src, "idle")
    seq = i_ + w_ + [special(src, "stop", {"tail": (0, 0), "pack": (0, 0)}), special(src, "start", {"tail": (-0.6, 0.3), "pack": (0, 0.2)})]
    for c_, im in enumerate(seq):
        if v == "right": im = im.transpose(Image.FLIP_LEFT_RIGHT)
        sheet.alpha_composite(im, (c_ * FW, r * FH))
    allmeta[v] = {"walk": wm, "idle": im_}
sheet.save(OUTD + "/tamer_sheet_v6.png", optimize=True)
GP = {"down": 96.0, "up": 96.0, "left": 96.0, "right": 96.0}  # front/back: 2*KP*S_VERT = 37.8, set 40      # ground px per 8-frame cycle (= 2 steps); ENG advances the phase by distance / GP[direction]
# stance-foot drift (px) over the stance half: how much the planted foot slides relative to the ground at that rule
def drift(v):
    src = "left" if v == "right" else v; per = []
    for leg, idx in (("foot_near", range(0, 4)), ("foot_far", range(4, 8))):
        pts = [allmeta[v]["walk"][f][leg] for f in idx]; vel = GP[v] / 8.0; tr = {"down": (0, 1), "up": (0, -1), "left": (-1, 0), "right": (-1, 0)}[v]
        gx = [p[0] * tr[0] + p[1] * tr[1] + n * vel for n, p in enumerate(pts)]; per.append(round(max(gx) - min(gx), 2))
    return per
metrics = {v: {"ground_px_per_cycle": GP[v], "stance_foot_drift_px": drift(v)} for v in VIEWS}
print(json.dumps(metrics))
foot_lift = {v: [round(PY - min(allmeta[v]["walk"][f][l][1] for l in ("foot_near", "foot_far")), 1) for f in range(8)] for v in VIEWS}
print("foot y rows (frame bottoms) per frame:", {v: [round(max(allmeta[v]["walk"][f][l][1] for l in ("foot_near", "foot_far")), 1) for f in range(8)] for v in VIEWS})
json.dump({"frame": [FW, FH], "pivot_px": [PX, PY], "layout": "rows = down, up, left, right; columns = idle x6, walk x8 (frames 0 and 4 are contact poses), stop pose, start pose", "walk_phase_rule": {"phase_per_px": {v: 1.0 / GP[v] for v in VIEWS}, "stop_on_contact_frames": [0, 4], "stop_pose_column": 14, "start_pose_column": 15}, "foot_slide_metric": metrics, "right_is": "horizontal mirror of left"}, open(OUTD + "/tamer_walk_v5_data.json", "w"), indent=1)
# ---------- previews ----------
def bgtile(w, h, off):
    im = Image.new("RGBA", (w, h), (196, 160, 112, 255)); d = ImageDraw.Draw(im)
    for yy in range(-64, h + 64, 32):
        for xx in range(-64, w + 64, 64):
            ox = xx + (32 if (yy // 32) % 2 else 0) - int(off[0]) % 64; oy = yy - int(off[1]) % 32
            d.rectangle([ox, oy, ox + 62, oy + 30], outline=(160, 124, 86, 255), fill=(204, 168, 120, 255))
    return im
def strip(v, col): return sheet.crop((col * FW, VIEWS.index(v) * FH, (col + 1) * FW, (VIEWS.index(v) + 1) * FH))
def seqframes(v, cols, vel, offs):
    frs = []
    for col, (ox, oy) in zip(cols, offs):
        bg = bgtile(FW * 2, FH + 40, (ox, oy)); f = strip(v, col); bg.alpha_composite(f, (FW // 2, 20)); frs.append(bg.resize((bg.width * 2, bg.height * 2), Image.NEAREST).convert("P", palette=Image.ADAPTIVE))
    return frs
def save_gif(frs, path, ms): frs[0].save(path, save_all=True, append_images=frs[1:], duration=ms, loop=0, disposal=2)
DIRV = {"down": (0, 1), "up": (0, -1), "left": (-1, 0), "right": (1, 0)}
for v in VIEWS:
    for name, speed_px_s in (("normal", 256.0), ("slow", 128.0)):          # 256 px/s = 4 tiles/s, the held-key game speed; slow = half speed to read the pose
        cyc = GP[v] / speed_px_s; ms = max(20, int(round(1000 * cyc / 8))); n = 24; frs = []; pos = 0.0
        cols = [NI + (k % 8) for k in range(n)]; offs = [(-DIRV[v][0] * k * GP[v] / 8.0, -DIRV[v][1] * k * GP[v] / 8.0) for k in range(n)]
        save_gif(seqframes(v, cols, speed_px_s, offs), f"{OUTD}/walk_{v}_{name}.gif", ms)
    # idle -> start -> walk x2 -> contact -> stop -> idle
    cols = [0, 1, 2, NI + NW + 1] + [NI + (k % 8) for k in range(16)] + [NI, NI + NW, NI + NW, 0, 1, 2]
    offs = []; px = 0.0
    for i, c_ in enumerate(cols):
        if 3 <= i <= 19: px += GP[v] / 8.0 * 0.5 if i == 3 else GP[v] / 8.0
        offs.append((-DIRV[v][0] * px, -DIRV[v][1] * px))
    save_gif(seqframes(v, cols, 0, offs), f"{OUTD}/transition_{v}_idle_start_walk_stop_idle.gif", 90)
# review sheet (3x) of all walk frames + stop/start
sc = 2; rv = Image.new("RGB", (FW * 10 * sc // 1, FH * 4 * sc), (110, 140, 100))
for r in range(4):
    for k, col in enumerate(list(range(NI, NI + NW)) + [NI + NW, NI + NW + 1]):
        f = sheet.crop((col * FW, r * FH, (col + 1) * FW, (r + 1) * FH)).resize((FW * sc, FH * sc), Image.NEAREST); rv.paste(f, (k * FW * sc, r * FH * sc), f)
rv.save(OUTD + "/review_sheet_walk_stop_start.png")
print("ok")

