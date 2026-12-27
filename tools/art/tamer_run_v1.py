#!/usr/bin/env python3
"""Tamer recolourable layers v1 (ART, 2026-12-26, 0 credits).  Base = QA's live Tamer, walk_natural/redraw.py (kept byte-for-byte in redraw_base/redraw_walk_natural.py).
Outputs, same 16x4 / 96x144 layout as the live sheet:
  rest.png        everything that is not tintable (outline, belt, strap, gloves, collar, eye whites, brows, mouth) + the ALPHA of the sheet
  layer_<slot>.png  the part of the final pixel that belongs to the slot, at DEFAULT colour (RGB; alpha = sheet alpha), slots: skin hair eyes top pants shoes
  layers.json     default colour of each slot and the palettes
Composite:  rgb = rest + sum_s layer_s * (new_colour_s / default_colour_s)   (per channel, clamp 0..255), alpha = rest.alpha.   At default colours this equals the live sheet exactly.
Method: the layers are measured from the real renderer: each slot colour is scaled to 25% in one extra render and the difference to the default render is the slot's share (the renderer is linear in colour).
Usage: python3 tamer_layers_v1.py <W> <OUT> [male|female]   (W as for redraw.py; female needs CONCEPT_F=<tamer_f_turn_b.png of art/tamer-concept-prompts>)"""
import os, sys, json, math
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
W, OUT = sys.argv[1], sys.argv[2]; MODE = sys.argv[3] if len(sys.argv) > 3 else "male"; FEM = MODE == "female"; CB = os.environ.get("CONCEPT_F", "")
os.makedirs(OUT, exist_ok=True); HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.abspath(OUT)
src = open(HERE + "/redraw_base/redraw_walk_natural.py").read(); cut = src.index("NW, NI = 8, 6; NC = NI + NW + 2")
RUN_CODE = r"""
# ===== RUN CYCLE (free): replaces polished() (walk) with a real run: lean, bent pumping arms, flight phase, small bob, narrow legs. 128 ground px per cycle (2 tiles), stance 40 percent, foot excursion +-25.6 px => planted foot moves at ground speed, no sliding.
RUN_S = 0.40; RUN_AMP = 25.6; RUN_LEAN = float(os.environ.get("RUN_LEAN", "0.13"))
def run_leg(p):
    p %= 1.0
    if p < RUN_S:
        t = p / RUN_S; z = 1.0 - 2.0 * t; up = 0.0
        a = -10.0 * max(0.0, 1.0 - t / 0.35) + 26.0 * max(0.0, (t - 0.6) / 0.4)
    else:
        u = (p - RUN_S) / (1.0 - RUN_S); z = -1.0 + 2.0 * (0.5 - 0.5 * math.cos(math.pi * u)); up = math.sin(math.pi * u ** 0.75); a = 28.0 - 38.0 * u
    return z, up, a
def run_hip(phi):      # lowest at mid stance, highest in flight: 2.8 px total
    q = (phi % 0.5) / 0.5; s_ = RUN_S
    if q < s_: return 1.4 * math.sin(math.pi * q / s_)
    return -1.4 * math.sin(math.pi * (q - s_) / (1 - s_))
def polished(view, P):
    phi = P["phi"]; side = view == "left"; hy0 = PY - ns["HI"] + (1.6 if side else 1.0); hy = hy0 + run_hip(phi)
    P = dict(P, hip_y=hy, bob=0.0, sway=0.0, sh_tilt=0.0, hip_tilt=0.0, ang={}, lean=0.0, run=True, armgain=1.0, shear=RUN_LEAN if side else 0.0)
    legs, arms = {}, {}; cx = PX
    V0 = PY - 5.7 - hy0; Lseg = (V0 + 1.5) / 2.0
    for n, off in (("near", 0.0), ("far", 0.5)):
        z, up, a = run_leg(phi + off)
        if side:
            foot = (PX - RUN_AMP * z, PY - 5.7 - 10.0 * up); hip = (cx + (0.6 if n == "near" else -0.6), hy)
            knee, _ = ik2(hip, foot, Lseg, -1); P["ang"][n] = a
        else:
            s_ = 1 if n == "near" else -1; v = 1 if view == "down" else -1
            foot = (cx + s_ * (6.6 - 0.6 * up), PY - 7.4 + v * (5.4 if v > 0 else 3.6) * z - (14.0 if v > 0 else 10.0) * up); hip = (cx + s_ * 6.2, hy); P.setdefault("zz", {})[n] = (v * z, up)
            knee = (cx + s_ * (6.2 + 0.4 * up), (hip[1] + foot[1]) / 2 - 4.0 * up)
        legs[n] = (hip, knee, foot)
    if side:
        sy = hy - 34
        for n, off in (("near", 0.0), ("far", 0.5)):
            c = math.cos(2 * math.pi * (phi + off - 0.06)); th = math.radians(-47.0 * c - 5.0); bend = math.radians(87.5 - 12.5 * c)
            sh = (cx + (1.0 if n == "near" else -1.0), sy + 12.0); el = (sh[0] - 10.0 * math.sin(th), sh[1] + 10.0 * math.cos(th))
            arms[n] = (sh, el, (el[0] - 10.5 * math.sin(th + bend), el[1] + 10.5 * math.cos(th + bend)))
    return P, legs, arms
_render0 = render
def render(view, P, legs, arms):
    im = _render0(view, P, legs, arms); f = P.get("shear", 0.0)
    if view != "left" or not f: return im
    sc = im.width / FW; yw = (P["hip_y"] - 5.0) * sc; W_, H_ = im.size; top = im.crop((0, 0, W_, int(yw))); bot = im.crop((0, int(yw), W_, H_))
    # shear the part above the waist forward (to the left in the left-facing row) about the belt line
    top = top.transform(top.size, Image.AFFINE, (1, -f, f * top.height, 0, 1, 0), resample=Image.BICUBIC)
    out = Image.new("RGBA", im.size, (0, 0, 0, 0)); out.alpha_composite(top, (0, 0)); out.alpha_composite(bot, (0, int(yw))); return out
"""
assert src.count('orig_build, Cv = ns["build"], ns["Cv"]')==1
src = src.replace('orig_build, Cv = ns["build"], ns["Cv"]', RUN_CODE + 'orig_build, Cv = ns["build"], ns["Cv"]')

_a1 = '    else:\n        for n in ("far", "near"):\n            a_ = arm_front(n);'
assert src.count(_a1) == 1
src = src.replace(_a1, '    else:\n        for n in ("far", "near"):\n            a_ = run_arm(n) if P.get("run") else arm_front(n);')
_a2 = '    if not side: head_on(im, view, cx, sy)'
assert src.count(_a2) == 1
src = src.replace(_a2, '    if P.get("run") and view == "down":\n        for n in ("far", "near"): draw_arm(*run_arm(n), 1.0)\n' + _a2)
_a3 = '    def draw_arm(sh, el, ha, f, gs=1.0):'
assert src.count(_a3) == 1
src = src.replace(_a3, """    def run_arm(n):
        s_ = 1 if n == "near" else -1; c_ = math.cos(2 * math.pi * (P["phi"] + (0.0 if n == "near" else 0.5) - 0.06)); t_ = (1 - c_) / 2.0    # 1 = arm forward
        sh_ = (cx + s_ * 10.0, sy + 7.5); el_ = (cx + s_ * (16.6 + 1.2 * t_), sy + 19.0 - 2.5 * t_); ha_ = (cx + s_ * (17.5 - 10.0 * t_), sy + 30.0 - 21.0 * t_); return sh_, el_, ha_
""" + _a3)
cut = src.index("NW, NI = 8, 6; NC = NI + NW + 2")
g = {"__file__": HERE + "/redraw_base/redraw_walk_natural.py", "__name__": "rd", "__builtins__": __builtins__}
g["NECKDY"] = {}; g["NECKAX"] = {}

def patch(a, b):
    global src, cut
    assert src.count(a) == 1, (src.count(a), a[:80]); src = src.replace(a, b, 1); cut = src.index("NW, NI = 8, 6; NC = NI + NW + 2")
patch("ax = (box[0] + box[2]) / 2 / h.width if box else 0.5", "ax = NECKAX[view] if view in NECKAX else ((box[0] + box[2]) / 2 / h.width if box else 0.5)")
patch("(8.0 if view == \"left\" else 5.0) - hh)", "(8.0 if view == \"left\" else 5.0 - NECKDY.get(view, 0.0)) - hh)")
if FEM:
    # body: the MALE torso, shoulders, arms and collar exactly (Director: drop the x0.88 shoulders and waist taper)
    FB = os.environ.get("FEM_BOTTOM", "skirt")     # skirt: one clean A-line garment, bare legs below | shorts: plain fitted shorts
    if FB == "skirt":
        patch('    put(im, m, SHORT)\n    if not side: detail(im, m, [(cx, hy + 3), (cx, hy + 14)], (104, 78, 52), 1.0)',
              """    m = mask(); fl = 10.4 if side else 13.6; hm = hy + 19
    poly(m, [(cx - half, hy - 5), (cx + half, hy - 5), (cx + fl, hm - 3), (cx + fl * 0.55, hm - 0.6), (cx, hm + 0.4), (cx - fl * 0.55, hm - 0.6), (cx - fl, hm - 3)])
    put(im, m, SHORT)
    if not side:
        dkc = tuple(int(v * 0.8) for v in SHORT); detail(im, m, [(cx - 5.0, hy + 2), (cx - 7.5, hm - 1)], dkc, 0.9); detail(im, m, [(cx + 5.0, hy + 2), (cx + 7.5, hm - 1)], dkc, 0.9)""")
        patch('        if side and n == "far": m = mask(); thigh(m); put(im, m, SHORT, f)', '        pass')
    else:
        pass    # shorts = the male's shorts exactly

SCALE = int(os.environ.get("SCALE", "1"))      # 2 = 192x288 frames for the creation screen (same render, downsampled by 2 instead of 4)
if SCALE != 1: patch("    return im.resize((FW, FH), Image.LANCZOS)", "    return im.resize((FW * %d, FH * %d), Image.LANCZOS)" % (SCALE, SCALE))
VAR = [x for x in os.environ.get("VARIANT", "").split(",") if x]     # script shape variants: top2 (short-sleeve tee), pants2 (long trousers), shoes2 (low shoes)
if "shoes2" in VAR:
    patch('        tube(m, (x + 0.2, y - 7), (x, y - 2.0), 10, 10); tube(m, (x + 0.5, y - 0.6), (x - 5.0, y - 0.1), 7.4, 6.2)', '        tube(m, (x + 0.2, y - 4.6), (x, y - 2.0), 10, 10); tube(m, (x + 0.5, y - 0.6), (x - 5.0, y - 0.1), 7.4, 6.2)')
    patch('        tube(m, (x, y - 7), (x, y - 1), 10, 10.4); ell(m, (x, y - 1.0), 6.0, 3.8)', '        tube(m, (x, y - 4.6), (x, y - 1), 10, 10.4); ell(m, (x, y - 1.0), 6.0, 3.8)')
    patch('    detail(im, m, [(x - 8, y - 6.6), (x + 8, y - 6.6)], (146, 98, 70), 1.6) if ang == 0 else None', '    detail(im, m, [(x - 8, y - 3.6), (x + 8, y - 3.6)], (240, 232, 214), 1.4) if ang == 0 else None')
if "pants2" in VAR:
    patch('        put(im, m, SKIN, f)\n        ang = 0.0', '        put(im, m, SHORT, f)\n        ang = 0.0')
if "top2" in VAR:
    patch('        m = mask(); tube(m, sh, el, 8.2, 7.0); tube(m, el, ha, 7.0, 6.0); put(im, m, SKIN, f)', '        m = mask(); tube(m, sh, el, 8.2, 7.0); tube(m, el, ha, 7.0, 6.0); put(im, m, SKIN, f)\n        m = mask(); tube(m, sh, (sh[0] + (el[0] - sh[0]) * 0.58, sh[1] + (el[1] - sh[1]) * 0.58), 9.8, 8.8); put(im, m, TUNIC, f)')
    patch('        m = mask(); poly(m, [(cx - 7, sy + 0.5), (cx, sy + 11), (cx + 7, sy + 0.5)]); put(im, m, CREAM, shade=False)\n        m = mask(); poly(m, [(cx - 3.8, sy + 0.5), (cx, sy + 7), (cx + 3.8, sy + 0.5)]); put(im, m, SKIN, 0.92, shade=False)\n        detail(im, t, [(cx - 10, sy + 3), (cx + 10, hy - 6)], STRAP, 3.0)',
          '        m = mask(); ell(m, (cx, sy + 0.8), 6.0, 3.6); put(im, m, SKIN, 0.92, shade=False)\n        detail(im, t, [(cx - 10, sy + 3), (cx + 10, hy - 6)], STRAP, 3.0)')
sys.argv = [sys.argv[0], W]; os.chdir(OUT); exec(src[:cut], g)
FW, FH, ns, TXV, K = g["FW"], g["FH"], g["ns"], g["TXV"], g["K"]

if FEM:
    K_ = np.asarray(Image.open(CB).convert("RGBA")).astype(np.float32); r_, g_, b_ = K_[..., 0], K_[..., 1], K_[..., 2]; mg = np.minimum(r_, b_) - g_
    al = np.clip(1.0 - (mg - 40) / 180.0, 0, 1); rgb = K_[..., :3].copy(); sp = np.clip(mg, 0, 255)
    for c_ in (0, 2): rgb[..., c_] = np.where(sp > 0, np.minimum(rgb[..., c_], np.maximum(g_, rgb[..., c_] - sp * 0.9)), rgb[..., c_])
    keyed = np.dstack([np.clip(rgb, 0, 255), al * 255]).astype(np.uint8)
    cream = (keyed[..., 1] > 175) & (keyed[..., 0].astype(int) - keyed[..., 2].astype(int) < 85) & (np.arange(keyed.shape[0])[:, None] > 395)   # collar bits under the chin / neck
    keyed[..., 3] = np.where(cream, 0, keyed[..., 3]); KI = Image.fromarray(keyed, "RGBA")
    def crop_head(box, q, pad_bottom):
        im = KI.crop(box); im = im.resize((round(im.width * q), round(im.height * q)), Image.LANCZOS)
        out = Image.new("RGBA", (im.width, im.height + pad_bottom), (0, 0, 0, 0)); out.alpha_composite(im, (0, 0)); return out
    FH_Y = int(os.environ.get("FEM_PAD", "6"))
    from scipy.ndimage import map_coordinates
    MALE = {v: TXV[v]["head"].copy() for v in ("down", "up")}
    TOPX = 0     # canvas = the male texture box: the head is bottom-anchored AND clamped at the frame top, so extra canvas above would push the head down; her hair tops out below his anyway
    def sk(x): r, gg, b = x[..., 0], x[..., 1], x[..., 2]; return (x[..., 3] > 200) & (r > 195) & (r - b > 60) & (gg > 120) & (gg < 205) & (r - gg > 28)
    def smooth(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)
    def seat(view, box, src_lm, male_lm, neck_row, neck_cut, ear_dy=0.0, ear_x0=140.0, ear_rows=(230, 400), mirror_ear=None):
        """Female head warped INTO the male head's texture coordinates, so every landmark (dome top, eyes/ears, chin or nape, ear width, centre) lands where the male's is.
        src_lm / male_lm: dict(dome, mid, low, xc, ew)  (mid = eye row front / ear row back, low = chin front / nape back).  Below the chin/nape the male's neck stub is used (recoloured)."""
        im = KI.crop(box)
        if mirror_ear:      # back view: her right ear is hidden by the ponytail in the concept: mirror the visible left ear onto the right side (drawn over the hair)
            a0 = np.asarray(im).astype(np.uint8).copy(); (ex0, ex1, ey0, ey1), xm = mirror_ear; reg = a0[ey0:ey1, ex0:ex1]
            sm = ndi.binary_dilation(sk(reg.astype(np.float32)), iterations=3) & (reg[..., 3] > 128); ear = np.zeros_like(a0); ear[ey0:ey1, ex0:ex1][sm] = reg[sm]
            ear = ear[:, ::-1]; sh_ = xm - (im.width - 1); ear = np.roll(ear, sh_, 1) if sh_ >= 0 else np.roll(ear, sh_, 1)
            ov = Image.fromarray(ear, "RGBA"); im = im.copy(); im.alpha_composite(ov)
        a = np.asarray(im).astype(np.float32); a[..., :3] *= a[..., 3:4] / 255.0          # premultiplied for resampling
        m = MALE[view]; Wo, Ho = m.width, m.height + TOPX
        sx = male_lm["ew"] / src_lm["ew"]
        yo = np.arange(Ho)[:, None].astype(np.float32) - TOPX; xo = np.arange(Wo)[None, :].astype(np.float32)
        bm = [male_lm["dome"], male_lm["mid"], male_lm["low"]]; bf = [src_lm["dome"], src_lm["mid"], src_lm["low"]]
        k1 = (bf[1] - bf[0]) / (bm[1] - bm[0]); k2 = (bf[2] - bf[1]) / (bm[2] - bm[1])
        ys = np.where(yo < bm[1], bf[1] - (bm[1] - yo) * k1, bf[1] + (yo - bm[1]) * k2)
        xs = src_lm["xc"] + (xo - male_lm["xc"]) / sx + 0 * yo
        if ear_dy:
            w = smooth((np.abs(xo - male_lm["xc"]) - ear_x0) / 25.0) * smooth((yo - ear_rows[0]) / 40.0) * smooth((ear_rows[1] - yo) / 40.0)
            ys = ys + ear_dy * w
        out = np.zeros((Ho, Wo, 4), np.float32)
        for c in range(4): out[..., c] = map_coordinates(a[..., c], [ys + 0 * xs, xs + 0 * ys], order=1, mode="constant", cval=0.0)
        out[..., :3] = np.where(out[..., 3:4] > 1, out[..., :3] * 255.0 / np.maximum(out[..., 3:4], 1), 0)
        out[(yo + 0 * xo) > neck_cut] = 0                                                   # nothing of hers below the chin / nape row
        fem = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")
        pa = np.asarray(m).astype(np.float32); ms = pa.copy(); fs = np.asarray(fem).astype(np.float32)
        k = np.median(fs[sk(fs)][:, :3], 0) / np.median(ms[sk(ms)][:, :3], 0)
        pa[..., :3] = np.clip(pa[..., :3] * k, 0, 255); patch = Image.fromarray(pa.astype(np.uint8), "RGBA").crop((0, neck_row, m.width, m.height))
        canvas = Image.new("RGBA", (Wo, Ho), (0, 0, 0, 0)); canvas.alpha_composite(patch, (0, neck_row + TOPX)); canvas.alpha_composite(fem); return canvas
    TXV["down"]["head"] = seat("down", (75, 38, 452, 452), dict(dome=35, mid=319.5, low=408, xc=211, ew=322), dict(dome=39, mid=282, low=383, xc=221, ew=348), 390, 388, ear_dy=-16.0)
    TXV["up"]["head"] = seat("up", (1079, 37, 1464, 452), dict(dome=33, mid=338, low=392, xc=168, ew=328), dict(dome=44, mid=313, low=368, xc=212, ew=331), 372, 372, mirror_ear=((0, 60, 288, 365), 336))
    if os.environ.get("DUMPTEX"): TXV["down"]["head"].save(os.environ["DUMPTEX"]+"_f.png"); TXV["up"]["head"].save(os.environ["DUMPTEX"]+"_b.png")
    SIDE_F = crop_head((511, 49, 970, 450), 0.95, 0).transpose(Image.FLIP_LEFT_RIGHT); SIDE_NOSE = (970 - 930) * 0.95; TXV["left"]["head"] = SIDE_F   # concept side view faces RIGHT; the sheet "left" row faces LEFT, so mirror (ponytail trails behind, to the right)
    sc_ = float(os.environ.get("FEM_SIDE_SC", "0.078"))
    def head_side(im, cx, bottom):
        SF = TXV["left"]["head"]; t = SF.resize((round(SF.width * sc_ * K), round(SF.height * sc_ * K)), Image.LANCZOS)
        nose_x = cx * K + (50 - 198) * sc_ * K + float(os.environ.get("FEM_SIDE_DX", "-2.5")) * K    # nose tip at the same place as the male head (male nose tip x=50 of 396, faces left)
        im.alpha_composite(t, (int(round(nose_x - SIDE_NOSE * sc_ * K)), max(0, int(round(bottom * K - t.height + FH_Y * K * 0 - float(os.environ.get("FEM_SIDE_DY", "1.0")) * K)))))
    g["head_side"] = head_side
NW, NI = 8, 6; NC = NI + NW + 2
def bake():
    sheet = Image.new("RGBA", (FW * SCALE * NC, FH * SCALE * 4))
    for r, v in enumerate(("down", "up", "left", "right")):
        s_ = "left" if v == "right" else v; w_, _ = ns["frames"](s_, "walk"); i_, _ = ns["frames"](s_, "idle")
        seq = i_ + w_ + [ns["special"](s_, "stop", {"tail": (0, 0), "pack": (0, 0)}), ns["special"](s_, "start", {"tail": (-0.6, 0.3), "pack": (0, 0.2)})]
        for c, im in enumerate(seq):
            if v == "right": im = im.transpose(Image.FLIP_LEFT_RIGHT)
            sheet.alpha_composite(im, (c * FW * SCALE, r * FH * SCALE))
    return sheet
# ---- head masks (painted head split by colour) ----
def arr(im): return np.asarray(im.convert("RGBA")).astype(np.float32)
def skin_mask(a):
    r, gg, b = a[..., 0], a[..., 1], a[..., 2]; return (a[..., 3] > 40) & (r > 175) & (r - b > 70) & (gg > 95) & (gg < 205) & (r - gg > 28)
def head_masks(tex):
    a = arr(tex); H_, W_ = a.shape[:2]; r, gg, b = a[..., 0], a[..., 1], a[..., 2]; sk = skin_mask(a)
    scl = (a[..., 3] > 40) & (r > 176) & (gg > 170) & (b > 165) & (np.abs(r - b) < 40); scl[:int(H_ * .3)] = False; scl[int(H_ * .85):] = False
    lab, n = ndi.label(scl); keep = np.zeros_like(scl)
    for i in range(1, n + 1):
        if (lab == i).sum() > 40: keep |= lab == i
    er = ndi.binary_dilation(keep, iterations=16)
    if FEM:
        hair = (a[..., 3] > 40) & (r > 70) & (r < 185) & (r > gg) & (gg > b) & (r - b > 40) & ~sk & ~er & (r - gg > 28)
        hair = ndi.binary_dilation(hair, iterations=1) & (a[..., 3] > 40) & ~sk & ~er
        eyes = er & (a[..., 3] > 40) & ~sk; iris = eyes & (gg > r + 8) & (gg > b + 12)
    else:
        hair = (a[..., 3] > 40) & (r < 125) & (r > 58) & (r > gg) & (gg > b) & (r - b > 25) & ~er
        hair = ndi.binary_dilation(hair, iterations=2) & (a[..., 3] > 40) & ~sk & ~er & (r > 58)
        eyes = er & (a[..., 3] > 40) & ~sk
        iris = eyes & (r < 140) & (r - b > 55) & (r > gg)
    return a, {"skin": sk, "hair": hair, "eyes": iris}
if FEM and os.environ.get("FEMBACK"): TXV["up"]["head"] = Image.open(os.environ["FEMBACK"]).convert("RGBA")      # MOCKUP: symmetric female back head (see docs/art/tamer/neckless_v1/femback_mock)
_NK = os.environ.get("NECK", "1") != "0"
if _NK:
    for _v in ("down", "up"):
        if _v == "up" and FEM and os.environ.get("FEMBACK") and TXV["up"]["head"].height > 416:      # MOCKUP texture is already cropped at the nape and carries a tail hanging below it: keep the nape where the cropped build puts it
            _h = TXV[_v]["head"]; g["NECKAX"][_v] = 212.5 / 434.0; g["NECKDY"][_v] = (416 - _h.height) * 0.086; print("femback mock texture", _h.size, "NECKDY", round(g["NECKDY"][_v], 2)); continue
        _h = TXV[_v]["head"]; _a = np.asarray(_h)[..., 3] > 40; _w = _a.sum(1); _H = len(_w)
        _ab = _h.getchannel("A").point(lambda v: 255 if v > 40 else 0).crop((0, _h.height - 8, _h.width, _h.height)).getbbox(); g["NECKAX"][_v] = (_ab[0] + _ab[2]) / 2 / _h.width if _ab else 0.5      # centring anchor = the ORIGINAL neck stub centre (the cropped bottom rows are off-centre for the female back)
        _pl = float(np.median(_w[_H - 40:_H - 12])); _C = next(y for y in range(_H - 14, 0, -1) if _w[y] > _pl + 6) + 1     # first row above the neck stub (the stub is the constant-width plateau)
        TXV[_v]["head"] = _h.crop((0, 0, _h.width, _C)); g["NECKDY"][_v] = (_H - _C) * 0.086
        print("neck crop", _v, "rows", _H, "->", _C, "px shift", round((_H - _C) * 0.086, 2))
if os.environ.get("DUMPN"):
    for _v in ("down", "up", "left"): TXV[_v]["head"].save(os.environ["DUMPN"] + "_" + _v + ".png")
ORIG = {v: TXV[v]["head"].copy() for v in ("down", "up", "left")}
HM = {v: head_masks(ORIG[v]) for v in ORIG}
def scale_head(slot, f):
    for v in ORIG:
        a, M = HM[v]; b = a.copy(); b[M[slot], :3] *= f; TXV[v]["head"] = Image.fromarray(np.clip(b, 0, 255).astype(np.uint8), "RGBA")
def restore_heads():
    for v in ORIG: TXV[v]["head"] = ORIG[v].copy()
DEF = {"skin": (226, 158, 111), "top": (41, 98, 112), "pants": (158, 124, 84), "shoes": (96, 57, 41)}
if FEM:
    g["SKIN"] = DEF["skin"] = tuple(int(x) for x in np.mean([HM[v][0][HM[v][1]["skin"]][:, :3].mean(0) for v in ORIG], 0))
HAIR_REF = tuple(int(x) for x in np.mean([HM[v][0][HM[v][1]["hair"]][:, :3].mean(0) for v in ORIG], 0))
IRIS_REF = tuple(int(x) for x in np.mean([HM[v][0][HM[v][1]["eyes"]][:, :3].mean(0) for v in ORIG if HM[v][1]["eyes"].any()], 0))
DEF["hair"] = HAIR_REF; DEF["eyes"] = IRIS_REF
GL = {"skin": "SKIN", "top": "TUNIC", "pants": "SHORT", "shoes": "BOOT"}
for k_, n_ in GL.items(): assert tuple(g[n_]) == DEF[k_], (k_, g[n_])
if FEM: print("female default skin", DEF["skin"], "hair", DEF["hair"], "iris", DEF["eyes"])
def npsheet(im): return np.asarray(im).astype(np.float32)
base = bake(); base.save("live_check.png"); B = npsheet(base); print("baked default", flush=True)
if os.environ.get("ONLY_BASE"): sys.exit(0)
SC = 0.25; LAY = {}
def diff_to_layer(R):   # layer = (default - scaled) / (1 - SC)
    return (B[..., :3] - R[..., :3]) / (1.0 - SC)
# script slots: scale the colour constant
for slot in ("skin", "top", "pants", "shoes"):
    n_ = GL[slot]; old = g[n_]; g[n_] = tuple(int(v * SC) for v in old)
    # the head skin is a separate texture: handled below
    R = npsheet(bake()); g[n_] = old; LAY[slot] = diff_to_layer(R); print("layer", slot, flush=True)
# head parts: scale the pixels of the painted head texture
for slot in ("skin", "hair", "eyes"):
    scale_head(slot, SC); R = npsheet(bake()); restore_heads(); d = diff_to_layer(R)
    LAY[slot] = LAY[slot] + d if slot in LAY else d; print("head", slot, flush=True)
A = B[..., 3]; L8 = {}; tot = np.zeros_like(B[..., :3])
for s_, L in LAY.items():
    L = np.clip(np.rint(L), 0, 255); L *= (A > 0)[..., None]; L8[s_] = L; tot += L
rest = np.rint(B[..., :3]) - tot; neg = (rest < 0)
print("negative rest pixels", int(neg.any(-1).sum()), "min", float(rest.min()))
# fix negatives by shrinking the layers at those pixels so that sum <= final (keeps the composite exact)
if neg.any():
    fin = np.rint(B[..., :3]); k = np.where(tot > 0, np.minimum(1.0, fin / np.maximum(tot, 1)), 1.0)
    for s_ in L8: L8[s_] = np.floor(L8[s_] * k)
    tot = sum(L8.values()); rest = np.rint(B[..., :3]) - tot
rest = np.clip(rest, 0, 255)
def save(name, rgb): Image.fromarray(np.dstack([np.clip(rgb, 0, 255), A]).astype(np.uint8), "RGBA").save(name)
save("rest.png", rest)
for s_, L in L8.items(): save(f"layer_{s_}.png", L)
json.dump({"default": {k: list(v) for k, v in DEF.items()}, "slots": list(L8), "size": [FW * NC, FH * 4], "frame": [FW, FH], "composite": "rgb = rest + sum(layer_s * new_s / default_s), clamp, alpha = rest.alpha"}, open("layers.json", "w"), indent=1)
# self check: composite at default
comp = rest + sum(L8.values()); err = np.abs(np.clip(comp, 0, 255) - np.rint(B[..., :3]))
print("default composite max abs diff vs live sheet:", float(err.max()), "pixels differing:", int((err.max(-1) > 0).sum()))

# ================= ENG package: neutral grey layers for multiply tint + manifest =================
PALS = {"skin": ["#F4CEAC", "#EEBC92", "#E29E6F", "#C4825A", "#966240", "#68442E"],
        "hair": ["#6B3F24", "#2C2628", "#803822", "#BE5C28", "#D6B060", "#96969C"],
        "eyes": ["#54280E", "#285AAA", "#328246", "#6E46A0"],
        "top": ["#296270", "#A83E36", "#3C7846"], "pants": ["#9E7C54", "#3E4660", "#46464C"], "shoes": ["#603929", "#343A4A", "#966E46"]}
def hexc(c): return "#%02X%02X%02X" % tuple(int(round(v)) for v in c)
ENG = OUT + "/eng"; os.makedirs(ENG, exist_ok=True)
fin = np.rint(B[..., :3]); greys = {}; clipped = {}; GAIN = {}
cov = A > 128
for s_ in L8:
    gr = (L8[s_] / np.array(DEF[s_], np.float32)).mean(-1); m_ = cov & (L8[s_].sum(-1) > 0)
    GAIN[s_] = next(g_ for g_ in (1.0, 1.25, 1.5, 2.0, 3.0, 4.0) if float((gr[m_] > g_ * 1.02).mean()) < 0.002 or g_ == 4.0)
    clipped[s_] = float((gr[m_] > GAIN[s_] * 1.02).mean()); greys[s_] = np.clip(np.rint(gr / GAIN[s_] * 255), 0, 255)
recon = sum(greys[s_][..., None] / 255.0 * GAIN[s_] * np.array(DEF[s_], np.float32) for s_ in greys)
rest2 = np.clip(np.rint(fin - recon), 0, 255); comp2 = np.clip(rest2 + recon, 0, 255); e2 = np.abs(np.rint(comp2) - fin)
print("ENG grey layers: gains", GAIN, "default composite (alpha>=128 px): max abs diff", float(e2[cov].max()), "mean", float(e2[cov].mean()), "px with diff>4:", int((e2.max(-1)[cov] > 4).sum()), "of", int(cov.sum()), "| all px max", float(e2.max()), "| clipped share", {k: round(v, 4) for k, v in clipped.items()})
def save2(name, rgb): Image.fromarray(np.dstack([rgb, A]).astype(np.uint8), "RGBA").save(ENG + "/" + name)
GENDER = "female" if FEM else "male"; sfx = "" if SCALE == 1 else "_x2"; PX_ = FW * SCALE; PY_ = FH * SCALE
save2(f"{GENDER}_rest{sfx}.png", rest2)
ORDER = ["skin", "eyes", "hair", "pants", "shoes", "top"]       # informational: the composite is additive, so order does not change the result
IDS = {"skin": "skin_ph_01", "hair": "hair_ph_01", "eyes": "eyes_ph_01", "top": "top_ph_01", "pants": "pants_ph_01", "shoes": "shoes_ph_01"}
layers = []
for i, s_ in enumerate(ORDER):
    f = f"{GENDER}_{IDS[s_]}{sfx}.png"; save2(f, np.dstack([greys[s_]] * 3))
    layers.append({"slot": s_, "id": IDS[s_], "file": f, "draw_order": i + 1, "tintable": True, "blend": "add", "gender": GENDER, "default_tint": hexc(DEF[s_]), "gain": GAIN[s_], "palette": s_})
man = {"gender": GENDER, "frame": [PX_, PY_], "sheet": [PX_ * NC, PY_ * 4], "columns": NC, "rows": ["down", "up", "left", "right"], "scale": SCALE,
       "cols": {"idle": [0, 5], "walk": [6, 13], "stop": 14, "start": 15}, "aligned": "full frame, no anchors; pivot (x=frame_w/2, y=frame_h*128/144)",
       "rest": {"file": f"{GENDER}_rest{sfx}.png", "tintable": False, "draw_order": 0, "note": "fixed part (outline, belt, strap, gloves, collar, eye whites, mouth) and the sheet alpha"},
       "layers": layers, "palettes": PALS,
       "composite": "out.rgb = clamp(rest.rgb + sum over layers of (layer.grey/255 * gain * tint.rgb)); out.a = rest.a; tint = chosen palette hex (or default_tint). Layers are ADDITIVE and order-independent: combine once per appearance (canvas ImageData or a shader), not by normal alpha-over stacking.",
       "clothes": "top, pants and shoes are TINTED (3 colours each); gloves, belt, strap, collar are fixed (in rest).",
       "bottom": (os.environ.get("FEM_BOTTOM", "skirt") if FEM else "shorts"), "default_check": {"max_abs_diff_alpha_ge_128": float(e2[cov].max()), "mean_abs_diff_alpha_ge_128": float(e2[cov].mean()), "pixels_diff_gt4_alpha_ge_128": int((e2.max(-1)[cov] > 4).sum()), "clipped_share": clipped}}
json.dump(man, open(f"{ENG}/{GENDER}_manifest{sfx}.json", "w"), indent=1)
