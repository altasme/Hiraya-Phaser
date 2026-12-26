#!/usr/bin/env python3
"""SKINNED v6 RIG (ART, 2026-12-26). The LIVE v6 walk rig (joints, knees, elbows, timing, 96 px/cycle) is run UNCHANGED; every mannequin capsule/ellipse/polygon it draws is recorded and
replaced by a concept-B painted texture stretched along the same bone. Order, motion and sole row are v6's. Procedural colours -> painted pieces (keyed from the male walk-test piece sheets).
Run: SRC=<dir with k_02_head.png ..k_05_legs.png> OUT=<dir> python3 make_tamer_skinned_v6.py"""
import os, math, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from PIL import ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.environ.get("SRC", "."); OUTP = os.environ.get("OUT", "out"); os.makedirs(OUTP, exist_ok=True)
src = open(HERE + "/make_tamer_walk_v6.py").read(); src = src[:src.index("OUTD = os.environ")]
ns = {"__file__": HERE + "/make_tamer_walk_v6.py", "__name__": "v6rig"}; exec(src, ns)
FW, FH, PX, PY, K = ns["FW"], ns["FH"], ns["PX"], ns["PY"], ns["K"]
# ---------- painted pieces ----------
def load(n): return Image.open(f"{SRC}/k_{n}.png").convert("RGBA")
def comps(im, v, minsz=800):
    a = np.asarray(im)[:, v * 512:(v + 1) * 512, 3] > 40; lab, nc = ndi.label(a); objs = ndi.find_objects(lab); sz = ndi.sum(a, lab, range(1, nc + 1)); out = []
    for o, s in zip(objs, sz):
        if s > minsz: out.append((o[1].start + v * 512, o[0].start, o[1].stop + v * 512, o[0].stop))
    return sorted(out)
def trim(im): bb = im.getbbox(); return im.crop(bb) if bb else im
def rows(im, a, b): return trim(im.crop((0, int(im.height * a), im.width, int(im.height * b))))
head_s, torso_s, arms_s, legs_s = load("02_head"), load("03_torso"), load("04_arms"), load("05_legs")
def fix_armholes(t):
    """front/back tunic: recolour the dark armhole interiors (inside the outline) with the tunic colour"""
    a = np.asarray(t).astype(np.float32).copy(); H_, W_ = a.shape[:2]; lum = a[..., :3].mean(-1)
    ref = a[int(H_ * .80):int(H_ * .92), int(W_ * .50):int(W_ * .68)]; ref = ref[ref[..., 3] > 200]; base = np.median(ref[:, :3], 0); bl = float(base.mean())
    yy, xx = np.mgrid[0:H_, 0:W_]; zone = (yy > H_ * .06) & (yy < H_ * .56) & ((xx < W_ * .24) | (xx > W_ * .76))
    m = zone & (a[..., 3] > 200) & (lum < bl * 0.86) & (lum > 38) & (np.abs(a[..., 2] - a[..., 0]) > 15)
    m = ndi.binary_opening(m, iterations=1); a[m, :3] = base; return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
_SYM = {}
def sym_boot(bt, kind="F"):
    """front/back boots are painted as profile shapes (toe pointing outward): keep the straighter half and mirror it, so the boot is symmetric"""
    k = (id(bt), kind)
    if k in _SYM: return _SYM[k]
    a = np.asarray(bt)[..., 3] > 40; W_, H_ = a.shape[1], a.shape[0]; lo = slice(int(H_ * .35), int(H_ * .85)); cx = W_ // 2
    def wob(half, left):
        ed = []
        for y in range(lo.start, lo.stop):
            xs = np.where(half[y])[0]
            if len(xs): ed.append(xs.min() if left else xs.max())
        return np.std(ed) if ed else 1e9
    L_, R_ = a[:, :cx], a[:, cx:]; keepL = wob(L_, True) < wob(R_, False)
    half = bt.crop((0, 0, cx, H_)) if keepL else bt.crop((cx, 0, W_, H_)); out = Image.new("RGBA", (half.width * 2, H_), (0, 0, 0, 0)); fl = half.transpose(Image.FLIP_LEFT_RIGHT)
    if keepL: out.alpha_composite(half, (0, 0)); out.alpha_composite(fl, (half.width, 0))
    else: out.alpha_composite(fl, (0, 0)); out.alpha_composite(half, (half.width, 0))
    out = trim(out); W2, H2 = out.size; d = ImageDraw.Draw(out); a2 = np.asarray(out)[..., 3] > 200; mean = np.asarray(out)[a2][:, :3].mean(0); lw = max(3, int(W2 * .035)); dk = (34, 20, 16, 255)
    if kind == "F":
        lt = tuple(int(min(255, v * 1.16)) for v in mean) + (255,); d.ellipse([W2 * .14, H2 * .58, W2 * .86, H2 * .93], fill=lt, outline=dk, width=lw)
    else:
        d.line([(W2 * .5, H2 * .42), (W2 * .5, H2 * .84)], fill=dk, width=lw); d.arc([W2 * .16, H2 * .60, W2 * .84, H2 * 1.02], 20, 160, fill=dk, width=lw)
    al = np.asarray(out).copy(); rr = W2 * .22; yy, xx = np.mgrid[0:H2, 0:W2]
    for cx_ in (rr, W2 - rr):
        m = (yy > H2 - rr) & (np.abs(xx - cx_) > 0) & ((xx < rr) if cx_ == rr else (xx > W2 - rr)); dd = np.hypot(xx - cx_, yy - (H2 - rr)); al[m & (dd > rr), 3] = 0
    out = Image.fromarray(al, "RGBA"); _SYM[k] = out; return out
def open_x(bt):
    a = np.asarray(bt)[..., 3] > 40; ys, xs = np.where(a[:max(2, int(a.shape[0] * .12))]); return float(xs.mean()) / bt.width if len(xs) else 0.5
def straight(im):  # painted arms are drawn in a slight A-pose: rotate so the principal axis is vertical
    a = np.asarray(im)[..., 3] > 40; ys, xs = np.where(a); 
    if len(xs) < 50: return im
    c = np.cov(np.vstack([xs, ys])); w, v = np.linalg.eigh(c); vx, vy = v[:, 1]; ang = math.degrees(math.atan2(vx, vy)); ang = (ang + 90) % 180 - 90
    return im.rotate(-ang if abs(ang) < 40 else 0, resample=Image.BICUBIC, expand=True)
VN = ("F", "S", "B"); TX = {}
for v, vn in enumerate(VN):
    h = head_s.crop(comps(head_s, v)[0]); t = torso_s.crop(comps(torso_s, v)[0]); ac = [arms_s.crop(b) for b in comps(arms_s, v)]; lc = comps(legs_s, v, 3000)
    if len(lc) == 1 and vn != "S":
        p = legs_s.crop(lc[0]); a = np.asarray(p)[..., 3] > 40; low = a[int(p.height * .75):]; col = np.where(~low.any(0))[0]; gap = int(col[np.argmin(abs(col - p.width // 2))]) if len(col) else p.width // 2
        lg = [p.crop((0, 0, gap, p.height)), p.crop((gap, 0, p.width, p.height))]
    else: lg = [legs_s.crop(b) for b in lc]
    if vn != "S": t = fix_armholes(t)
    TX[vn] = dict(head=h, torso=t, arm=[trim(straight(x)) for x in ac], leg=[trim(x) for x in lg])
def arm_parts(im):  # painted arm piece -> upper arm, forearm, mitten
    return rows(im, 0.0, 0.30), rows(im, 0.30, 0.57), rows(im, 0.57, 1.0)
def leg_parts(im):  # shorts, bare shin, boot
    return rows(im, 0.0, 0.24), rows(im, 0.24, 0.47), rows(im, 0.47, 1.0)
def flipv(vn):  # left view uses the side textures mirrored (painted side faces right)
    return {k: ([x.transpose(Image.FLIP_LEFT_RIGHT) for x in v] if isinstance(v, list) else v.transpose(Image.FLIP_LEFT_RIGHT)) for k, v in TX[vn].items()}
TXV = {"down": TX["F"], "up": TX["B"], "left": flipv("S")}
# ---------- recording canvas ----------
class Dummy:
    def __getattr__(s, n): return lambda *a, **k: None
class RC:
    def __init__(s): s.im = Image.new("RGBA", (FW * K, FH * K), (0, 0, 0, 0)); s.d = Dummy()
    def P(s, pts): return [(x * K, y * K) for x, y in pts]
    def out(s): return s.im.resize((FW, FH), Image.LANCZOS)
SHOULDER_H = float(os.environ.get("SHOULDER_H", "9.0")); AMP = float(os.environ.get("AMP", "0")); CUR = {}   # per-build state
def shade(img, f):
    if f == 1.0: return img
    a = np.asarray(img, np.float32).copy(); a[..., :3] *= f; return Image.fromarray(a.astype(np.uint8), "RGBA")
def paste_axis(c, tex, a, b, w, f=1.0, pad=0.0):
    """stretch tex to (w x |ab|+pad) and lay it along a->b (tex top at a)"""
    L = math.hypot(b[0] - a[0], b[1] - a[1]) + pad
    t = shade(tex.resize((max(1, round(w * K)), max(1, round(L * K))), Image.LANCZOS), f); S = int(max(t.size) * 2) // 2 * 2
    sq = Image.new("RGBA", (S, S), (0, 0, 0, 0)); sq.alpha_composite(t, (S // 2 - t.width // 2, S // 2 - int(pad * K / 2)))
    th = math.degrees(math.atan2(b[0] - a[0], b[1] - a[1])); sq = sq.rotate(th, resample=Image.BICUBIC, center=(S // 2, S // 2))
    c.im.alpha_composite(sq, (int(round(a[0] * K - S / 2)), int(round(a[1] * K - S / 2))))
def paste_at(c, tex, anchor, target, w, h, ang=0.0, f=1.0):
    t = shade(tex.resize((max(1, round(w * K)), max(1, round(h * K))), Image.LANCZOS), f); ax, ay = anchor[0] * w * K, anchor[1] * h * K; S = int(max(t.size) * 2.2) // 2 * 2
    sq = Image.new("RGBA", (S, S), (0, 0, 0, 0)); sq.alpha_composite(t, (int(S / 2 - ax), int(S / 2 - ay)))
    if ang: sq = sq.rotate(ang, resample=Image.BICUBIC, center=(S / 2, S / 2))
    c.im.alpha_composite(sq, (int(round(target[0] * K - S / 2)), int(round(target[1] * K - S / 2))))
class Skin(RC):
    def out(s):
        base = s.under.copy(); base.alpha_composite(s.im); return base.resize((FW, FH), Image.LANCZOS)
    def __init__(s, view): super().__init__(); s.view = view; s.tx = TXV[view]; s.legcount = 0; s.armcount = 0; s.lastfore = None; s.torso_done = False; s.head_done = False; s.under = Image.new("RGBA", s.im.size, (0, 0, 0, 0)); s.vn = {"down": "F", "up": "B", "left": "S"}[view]
    def cap(s, a, b, w, fill, ow=1.1):
        far = fill in (ns["TROUSER_FAR"], ns["BOOT_FAR"], ns["CLOTH_FAR"], ns["SKIN_FAR"]); f = (1.0 if (s.view != "left" and CUR.get("lvl")) else (0.93 if s.view != "left" else 0.80)) if far else 1.0
        if fill in (ns["TROUSER"], ns["TROUSER_FAR"]):
            if w >= 9.4:   # thigh: a = hip, b = knee
                s.leg_i = 0 if s.view != "left" and a[0] < PX else (1 if s.view != "left" else 0); idx = min(s.leg_i, len(s.tx["leg"]) - 1); sh, sk, bt = leg_parts(s.tx["leg"][idx]); sk = rows(sk, 0.18, 0.82); L = math.hypot(b[0] - a[0], b[1] - a[1])
                s.cur_leg = (idx, sh, sk, bt); hs = min(L * 0.62 + 1.0, 13.5) if s.view != "left" else min(L * 0.88 + 1.0, 17.0); comp = Image.new("RGBA", (int(13.5 * K), int((L + 3) * K)), (0, 0, 0, 0))
                comp.alpha_composite(sk.resize((int(9.0 * K), int((L + 3 - hs + 2) * K)), Image.LANCZOS), (int(2.25 * K), int((hs - 2) * K))); comp.alpha_composite(sh.resize((int(13.5 * K), int(hs * K)), Image.LANCZOS), (0, 0))
                paste_axis(s, comp, a, b, 13.5, f, pad=3.0) if False else s._stack(comp, a, b, f)
                if s.view == "left":
                    s.th_ang = getattr(s, "th_ang", []) + [math.degrees(math.atan2(b[0] - a[0], b[1] - a[1]))]
                    if len(s.th_ang) == 2:
                        iw, ih = sh.size; core = sh.crop((int(iw * .2), int(ih * .18), int(iw * .8), int(ih * .78)))
                        paste_at(s, core, (0.5, 0.0), (a[0], a[1] - 4.2), 11.0, 9.0, ang=sum(s.th_ang) / 2.0 * 0.6)
            else:          # shin: a = knee, b = foot (ankle)
                sh, sk, bt = s.cur_leg[1:]; q_ = (b[0], b[1] + 4.7 - 0.95 * 17.0); s.shin = (a, b); paste_axis(s, sk, a, q_, 8.6, f, pad=4.0)
                if s.view == "left":   # rounded knee: skin disc over the joint hides the squared thigh end and shin top
                    sk_ = np.asarray(sk)[:max(3, int(sk.height * .3))]; a_ = sk_[..., 3] > 200; col = tuple(int(v * f) for v in np.median(sk_[a_][:, :3], 0)) + (255,); r = 4.4; ImageDraw.Draw(s.im).ellipse([(a[0] - r) * K, (a[1] - r) * K, (a[0] + r) * K, (a[1] + r) * K], fill=col)
            return
        if fill in (ns["BOOT"], ns["BOOT_FAR"]):
            if w >= 7.3:
                sh, sk, bt = s.cur_leg[1:]
                if s.view != "left": bt = sym_boot(bt, "F" if s.view == "down" else "B")
                bh = 17.0; bw = min(bh * bt.width / bt.height, 16.0); sa, sb = s.shin; th = math.degrees(math.atan2(sb[0] - sa[0], sb[1] - sa[1]))
                lift = (PY - 4.7) - b[1]; wt = max(0.0, min(1.0, lift / 4.0)) * 0.85; ang = max(-35.0, min(35.0, th * wt)); sole = b[1] + 4.7
                q = (b[0], sole - 0.95 * bh)    # opening centre = where the shin ends; the boot hangs from it (rotates about it), sole stays on the pivot line
                paste_at(s, bt, (open_x(bt), 0.05), q, bw, bh, ang=ang, f=f)
            return
        if fill in (ns["CLOTH"], ns["CLOTH_FAR"]):     # sleeve = upper arm
            idx = min(s.armcount, len(s.tx["arm"]) - 1); up, fo, mi = arm_parts(s.tx["arm"][idx]); s.cur_arm = (up, fo, mi)
            side_ = -1 if s.armcount == 0 else 1
            if s.view != "left": a = (a[0] - side_ * 1.2, a[1] + 0.5)   # rev 6: shoulder slightly in; shoulder top is covered by the tunic (feathered), see head()
            if s.view != "left" and AMP > 0:   # REV 3: relaxed front/back arms (replaces the v6 mannequin's punch-like arm path); sagittal swing shown as small vertical / inward hand motion
                side = -1 if s.armcount == 0 else 1; ph = (CUR["phi"] + (0.0 if s.armcount == 0 else 0.5)) % 1.0; fw = math.sin(2 * math.pi * ph)
                dy = -AMP * fw * (1.0 if fw > 0 else 0.6); dx = -side * (0.8 * AMP / 3.0 * max(fw, 0.0) + 0.5 * max(-fw, 0.0))
                el = (a[0] + side * 0.6, a[1] + 14.5 + dy * 0.45); ha = (el[0] + side * 0.3 + dx, el[1] + 13.0 + dy * 0.55); s.myarm = (el, ha); b = el
            paste_axis(s, up, a, b, 8.6, f, pad=3.0 if s.view != "left" else 2.0)
            s.armcount += 1; return
        if fill in (ns["SKIN"], ns["SKIN_FAR"]) and w == 7.0:     # forearm
            up, fo, mi = s.cur_arm
            if s.view != "left" and AMP > 0: a, b = s.myarm
            paste_axis(s, fo, a, b, 7.4, f, pad=1.5); s.lastfore = (a, b, f); return
    def _stack(s, comp, a, b, f):
        L = math.hypot(b[0] - a[0], b[1] - a[1]) + 3; t = shade(comp, f); S = int(max(t.size) * 2) // 2 * 2; sq = Image.new("RGBA", (S, S), (0, 0, 0, 0)); sq.alpha_composite(t, (S // 2 - t.width // 2, S // 2 - int(1.5 * K)))
        sq = sq.rotate(math.degrees(math.atan2(b[0] - a[0], b[1] - a[1])), resample=Image.BICUBIC, center=(S // 2, S // 2)); s.im.alpha_composite(sq, (int(round(a[0] * K - S / 2)), int(round(a[1] * K - S / 2))))
    def ell(s, cx, cy, rx, ry, fill, ow=1.1):
        if fill in (ns["SKIN"], ns["SKIN_FAR"]) and abs(rx - 3.8) < .01 and s.lastfore:        # hand -> mitten
            a, b, f = s.lastfore; up, fo, mi = s.cur_arm
            if s.view != "left" and AMP > 0: cx, cy = b[0], b[1] - 1.5
            th = math.degrees(math.atan2(b[0] - a[0], b[1] - a[1])); mh = 11.0; mw = min(mh * mi.width / mi.height, 10.5)
            if s.view != "left": cx, cy = b[0], b[1] - 1.5
            paste_at(s, mi, (open_x(mi), 0.15), (cx, cy - 1.2), mw, mh, ang=th, f=f); return
        if fill == ns["SKIN"] and abs(rx - 12.5) < .01 and not s.head_done:                      # head
            s.head_done = True; h = s.tx["head"]
            if s.view != "left" and getattr(s, "tor", None):
                t_, pos_, w_, h_ = s.tor; keep = s.im; s.im = Image.new("RGBA", keep.size, (0, 0, 0, 0)); paste_at(s, t_, (0.5, 0.0), pos_, w_, h_); lay = s.im; s.im = keep
                al = np.asarray(lay)[..., 3].astype(np.float32); y_end = (pos_[1] + SHOULDER_H) * K; ys = np.arange(al.shape[0], dtype=np.float32)[:, None]
                ramp = np.clip((y_end - ys) / (3.0 * K), 0.0, 1.0); lay = np.asarray(lay).copy(); lay[..., 3] = (al * ramp).astype(np.uint8); s.im.alpha_composite(Image.fromarray(lay, "RGBA"))
            sc = 0.086; hw, hh_ = h.width * sc, h.height * sc
            nx = CUR["hx0"]; paste_at(s, h, (botc(h), 0.0 if False else 1.0), (nx, CUR["sy"] + 3.5), hw, hh_)
            return
    def poly(s, pts, fill, ow=1.1):
        if fill == ns["CLOTH"] and not s.torso_done:
            s.torso_done = True; xs = [p[0] for p in pts]; ys = [p[1] for p in pts]; x0, x1, y0, y1 = min(xs), max(xs), min(ys) - 3.0, max(ys); t = s.tx["torso"]
            wid = (x1 - x0) * (1.18 if s.view == "left" else 1.12); cxm = (x0 + x1) / 2
            s.tor = (t, (cxm + (1.7 if s.view == "left" else 0.0), y0), wid, y1 - y0); paste_at(s, t, (0.5, 0.0), s.tor[1], wid, y1 - y0)
def botc(h):
    a = np.asarray(h)[..., 3] > 40; ys, xs = np.where(a[-8:]); return float(xs.mean()) / h.width if len(xs) else 0.5
orig_build = ns["build"]; orig_Cv = ns["Cv"]
def build_skinned(view, P, extra):
    if view != "left" and os.environ.get("STILL"):   # front/back: upper body held still, only arms and legs move
        hs = [ns["hip_h"](i / 8.0) for i in range(8)]   # tiny bob (BOB px), in step with the legs
        up = 0.0 if P.get("armgain", 1.0) == 0.0 else float(os.environ.get("BOB", "1")) * max(0.0, min(1.0, (ns["hip_h"](P["phi"]) - min(hs)) / (max(hs) - min(hs))))
        P = dict(P, sway=0.0, sh_tilt=0.0, hip_tilt=0.0, bob=0.0, hip_y=ns["PY"] - ns["HI"] - up)
    if view == "left" and tuple(P["feet_raw"]["near"]) == (3.0, 0.0) and tuple(P["feet_raw"]["far"]) == (-3.0, 0.0): P = dict(P, feet_raw={"near": (1.3, 0.0), "far": (-1.3, 0.0)})   # rev 7: idle side stance, far boot tucked behind the near boot
    CUR["phi"] = P["phi"]; fr_ = P["feet_raw"]; CUR["lvl"] = abs(fr_["near"][0] - fr_["far"][0]) < 0.6 and abs(fr_["near"][1] - fr_["far"][1]) < 0.6
    CUR["hx0"] = (PX + P["sway"]) + ((-1 if view == "left" else 1) * P["lean"] if view == "left" else 0); CUR["sy"] = P["hip_y"] - 34 - 0.4 * P["bob"]
    ns["Cv"] = lambda: Skin(view)
    try: return orig_build(view, P, extra)
    finally: ns["Cv"] = orig_Cv
ns["build"] = build_skinned
VIEWS = ["down", "up", "left", "right"]; NW, NI = 8, 6; NC = NI + NW + 2
sheet = Image.new("RGBA", (FW * NC, FH * 4))
for r, v in enumerate(VIEWS):
    s_ = "left" if v == "right" else v; w_, _ = ns["frames"](s_, "walk"); i_, _ = ns["frames"](s_, "idle")
    seq = i_ + w_ + [ns["special"](s_, "stop", {"tail": (0, 0), "pack": (0, 0)}), ns["special"](s_, "start", {"tail": (-0.6, 0.3), "pack": (0, 0.2)})]
    for c_, im in enumerate(seq):
        if v == "right": im = im.transpose(Image.FLIP_LEFT_RIGHT)
        sheet.alpha_composite(im, (c_ * FW, r * FH))
sheet.save(f"{OUTP}/tamer_m_skinned_v6_sheet.png")
live = Image.open(os.environ.get("LIVE", HERE + "/../../public/assets/world/placeholder/world_ph__tamer_sheet_v4.png")).convert("RGBA")
bg = (126, 150, 112, 255); fr = []
for k in range(24):
    cv = Image.new("RGBA", (FW * 8 + 70, FH + 10), bg)
    for j, v in enumerate(VIEWS): cv.alpha_composite(sheet.crop(((NI + k % NW) * FW, j * FH, (NI + k % NW + 1) * FW, (j + 1) * FH)), (j * (FW + 10), 5))
    for j, v in enumerate(VIEWS): cv.alpha_composite(live.crop(((NI + k % NW) * FW, j * FH, (NI + k % NW + 1) * FW, (j + 1) * FH)), ((j + 4) * (FW + 10) + 20, 5))
    fr.append(cv.resize((cv.width * 2, cv.height * 2), Image.LANCZOS).convert("P", palette=Image.ADAPTIVE))
fr[0].save(f"{OUTP}/skinned_vs_live_4dir.gif", save_all=True, append_images=fr[1:], duration=int(os.environ.get("MS", "52")), loop=0, disposal=2)
cs = Image.new("RGBA", (FW * 12, FH * 2), bg)
for ci, (v, c) in enumerate([(v, c) for v in VIEWS for c in (0, NI + 1, NI + 5)]):
    cs.alpha_composite(sheet.crop((c * FW, VIEWS.index(v) * FH, (c + 1) * FW, VIEWS.index(v) * FH + FH)), (ci * FW, 0)); cs.alpha_composite(live.crop((c * FW, VIEWS.index(v) * FH, (c + 1) * FW, VIEWS.index(v) * FH + FH)), (ci * FW, FH))
cs.convert("RGB").resize((cs.width * 2, cs.height * 2), Image.LANCZOS).save(f"{OUTP}/contact_skinned_top_live_bottom.png"); print("ok")
