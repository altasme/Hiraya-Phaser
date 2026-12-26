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
g = {"__file__": HERE + "/redraw_base/redraw_walk_natural.py", "__name__": "rd", "__builtins__": __builtins__}

def patch(a, b):
    global src, cut
    assert src.count(a) == 1, (src.count(a), a[:80]); src = src.replace(a, b, 1); cut = src.index("NW, NI = 8, 6; NC = NI + NW + 2")
if FEM:
    patch('TOPKIND = "vest";', 'FX = 0.88; WA = 0.80; TOPKIND = "vest";')
    # front/back torso: narrower shoulders, waist taper, hips as before
    patch('poly(t, [(cx - 8, sy + 0.5), (cx + 8, sy + 0.5), (cx + 14.2, sy + 4.5), (cx + 12.2, sy + 12), (cx + 11.4, sy + 22), (cx + 13.6, hy + 6 + 1.4 * P.get("zz", {}).get("near", (0, 0))[0]), (cx - 13.6, hy + 6 + 1.4 * P.get("zz", {}).get("far", (0, 0))[0]), (cx - 11.4, sy + 22), (cx - 12.2, sy + 12), (cx - 14.2, sy + 4.5)])',
          'poly(t, [(cx - 8, sy + 0.5), (cx + 8, sy + 0.5), (cx + 14.2 * FX, sy + 4.5), (cx + 12.2 * FX, sy + 12), (cx + 11.4 * FX * WA, sy + 22), (cx + 13.6, hy + 6 + 1.4 * P.get("zz", {}).get("near", (0, 0))[0]), (cx - 13.6, hy + 6 + 1.4 * P.get("zz", {}).get("far", (0, 0))[0]), (cx - 11.4 * FX * WA, sy + 22), (cx - 12.2 * FX, sy + 12), (cx - 14.2 * FX, sy + 4.5)])')
    patch('sh = (cx + s * 10.0, sy + 7.5); el = (cx + s * 16.0, sy + 17.5 + dy * 0.45); ha = (cx + s * 16.6 + dx, sy + 29.0 + dy); return sh, el, ha',
          'sh = (cx + s * 10.0 * FX, sy + 7.5); el = (cx + s * 16.0 * FX, sy + 17.5 + dy * 0.45); ha = (cx + s * 16.6 * FX + dx, sy + 29.0 + dy); return sh, el, ha')
    # skirt: seat plus a flared A-line to mid thigh (pants slot colour)
    patch('    put(im, m, SHORT)\n    if not side: detail(im, m, [(cx, hy + 3), (cx, hy + 14)], (104, 78, 52), 1.0)',
          '    fl = 11.5 if side else 18.5; poly(m, [(cx - half, hy - 5), (cx + half, hy - 5), (cx + fl, hy + 15), (cx - fl, hy + 15)])\n    put(im, m, SHORT)')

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
    cream = (keyed[..., 1] > 190) & (keyed[..., 2] > 150) & (np.arange(keyed.shape[0])[:, None] > 425)   # collar bits under the chin
    keyed[..., 3] = np.where(cream, 0, keyed[..., 3]); KI = Image.fromarray(keyed, "RGBA")
    def crop_head(box, q, pad_bottom):
        im = KI.crop(box); im = im.resize((round(im.width * q), round(im.height * q)), Image.LANCZOS)
        out = Image.new("RGBA", (im.width, im.height + pad_bottom), (0, 0, 0, 0)); out.alpha_composite(im, (0, 0)); return out
    FH_Y = int(os.environ.get("FEM_PAD", "6"))
    TXV["down"]["head"] = crop_head((75, 38, 452, 452), 1.03, FH_Y)
    TXV["up"]["head"] = crop_head((1079, 37, 1464, 452), 1.00, FH_Y)
    SIDE_F = crop_head((511, 49, 970, 450), 0.95, 0); SIDE_NOSE = (930 - 511) * 0.95; TXV["left"]["head"] = SIDE_F
    sc_ = 0.086
    def head_side(im, cx, bottom):
        SF = TXV["left"]["head"]; t = SF.resize((round(SF.width * sc_ * K), round(SF.height * sc_ * K)), Image.LANCZOS)
        nose_x = cx * K + (259 - 198) * sc_ * K    # same face-front position as the male head
        im.alpha_composite(t, (int(round(nose_x - SIDE_NOSE * sc_ * K)), max(0, int(round(bottom * K - t.height + FH_Y * K * 0 - 0)))))
    g["head_side"] = head_side
NW, NI = 8, 6; NC = NI + NW + 2
def bake():
    sheet = Image.new("RGBA", (FW * NC, FH * 4))
    for r, v in enumerate(("down", "up", "left", "right")):
        s_ = "left" if v == "right" else v; w_, _ = ns["frames"](s_, "walk"); i_, _ = ns["frames"](s_, "idle")
        seq = i_ + w_ + [ns["special"](s_, "stop", {"tail": (0, 0), "pack": (0, 0)}), ns["special"](s_, "start", {"tail": (-0.6, 0.3), "pack": (0, 0.2)})]
        for c, im in enumerate(seq):
            if v == "right": im = im.transpose(Image.FLIP_LEFT_RIGHT)
            sheet.alpha_composite(im, (c * FW, r * FH))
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
