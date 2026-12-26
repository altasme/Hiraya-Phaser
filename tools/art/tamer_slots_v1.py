#!/usr/bin/env python3
"""Tamer slot system v1 on the approved base (ART, 2026-12-26, 0 credits).
Base = QA's redraw.py @a57158e (script-drawn body + painted head on the approved walk), kept byte-for-byte in redraw_base/. This driver patches its drawing functions with EXACT string replacements,
adds appearance parameters (skin, tops 1-2, bottoms 1-2, shoes 1-2, gender, hair colour, hair style 1-2 (2 = ponytail stand-in), eye colour). Eye SHAPE stand-in was tried and removed: eye positions cannot be found reliably on the baked head, so eye shape stays a painted slot and head layering with stand-in hair/eyes. Default male = approved sheet, pixel-identical.
Usage: python3 tamer_slots_v1.py <W> <OUT>   (W = dir with tools/art/make_tamer_skinned_v6.py (walk_test_qa version), make_tamer_walk_v6.py and docs/art/tamer/male_walk_test/pieces)"""
import os, sys, math, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
W, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True); HERE = os.path.dirname(os.path.abspath(__file__))
src = open(HERE + "/redraw_base/redraw_a57158e.py").read()
def patch(a, b):
    global src
    assert src.count(a) == 1, (src.count(a), a[:80]); src = src.replace(a, b, 1)
# ---- appearance globals (defaults = approved look) ----
patch('ROPE = (214, 160, 80); STRAP = (122, 74, 48); CREAM = (244, 232, 208)',
      'ROPE = (214, 160, 80); STRAP = (122, 74, 48); CREAM = (244, 232, 208)\nGENDER = "m"; TOP = 1; BOT = 1; SHOE = 1; TOPC = TUNIC; TROUS = SHORT; SKIRT = SHORT; SHOEC = BOOT; FX = 1.0; WA = 1.0; DARK = False; HAIRC = (84, 52, 36)')
# ---- shoes: boot (1) or low shoe (2) ----
patch('        tube(m, (x + 0.2, y - 7), (x, y - 2.0), 10, 10); tube(m, (x + 0.5, y - 0.6), (x - 5.0, y - 0.1), 7.4, 6.2)',
      '        hb = 7 if SHOE == 1 else 4.6; tube(m, (x + 0.2, y - hb), (x, y - 2.0), 10, 10); tube(m, (x + 0.5, y - 0.6), (x - 5.0, y - 0.1), 7.4, 6.2)')
patch('        tube(m, (x, y - 7), (x, y - 1), 10, 10.4); ell(m, (x, y - 1.0), 6.0, 3.8)',
      '        hb = 7 if SHOE == 1 else 4.6; tube(m, (x, y - hb), (x, y - 1), 10, 10.4); ell(m, (x, y - 1.0), 6.0, 3.8)')
patch('    put(im, m, BOOT, f)\n    if ang == 0:', '    put(im, m, SHOEC, f)\n    if ang == 0:')
patch('    detail(im, m, [(x - 8, y - 6.6), (x + 8, y - 6.6)], (146, 98, 70), 1.6) if ang == 0 else None',
      '    detail(im, m, [(x - 8, y - 6.6), (x + 8, y - 6.6)], (146, 98, 70), 1.6) if (ang == 0 and SHOE == 1) else None\n    if SHOE == 2 and ang == 0: detail(im, m, [(x - 8, y - 3.4), (x + 8, y - 3.4)], (240, 232, 214), 1.4)')
# ---- legs: trousers (male bottom 2) colour the leg tubes ----
patch('m = mask(); tube(m, hip, knee, 10.8, 9.2); tube(m, knee, (foot[0], foot[1] - 4), 9.2, 7.6); put(im, m, SKIN, f)',
      'm = mask(); tube(m, hip, knee, 10.8, 9.2); tube(m, knee, (foot[0], foot[1] - 4), 9.2, 7.6); put(im, m, (TROUS if (BOT == 2 and GENDER == "m") else SKIN), f)')
# ---- shorts block: shorts / trousers seat / skirt ----
patch('    half = 6.5 if side else 11.8\n', '    half = 6.5 if side else 11.8 * (1.0 if GENDER == "m" else 1.06)\n')
patch('        hip, knee, foot = legs[n]; tube(m, hip, (hip[0] + (knee[0] - hip[0]) * 0.74, hip[1] + (knee[1] - hip[1]) * 0.74), 13.0, 12.2)\n    put(im, m, SHORT)',
      '''        hip, knee, foot = legs[n]
        if not (BOT == 2 and GENDER == "f"): tube(m, hip, (hip[0] + (knee[0] - hip[0]) * 0.74, hip[1] + (knee[1] - hip[1]) * 0.74), 13.0, 12.2)
    if BOT == 2 and GENDER == "f":   # skirt: seat plus a flared trapezoid to mid thigh
        fl = 9.0 if side else 14.5; poly(m, [(cx - half, hy - 5), (cx + half, hy - 5), (cx + fl, hy + 12.5), (cx - fl, hy + 12.5)])
    put(im, m, (SKIRT if (BOT == 2 and GENDER == "f") else (TROUS if BOT == 2 else SHORT)))''')
patch('    if not side: detail(im, m, [(cx, hy + 3), (cx, hy + 14)], (104, 78, 52), 1.0)', '    if not side and not (BOT == 2 and GENDER == "f"): detail(im, m, [(cx, hy + 3), (cx, hy + 14)], (104, 78, 52), 1.0)')
patch('        if side and n == "far": m = mask(); thigh(m); put(im, m, SHORT, f)', '        if side and n == "far" and not (BOT == 2 and GENDER == "f"): m = mask(); thigh(m); put(im, m, (TROUS if BOT == 2 else SHORT), f)')
# ---- torso: colour, female silhouette ----
patch('        poly(t, [(cx - 8, sy + 0.5), (cx + 8, sy + 0.5), (cx + 14.2, sy + 4.5), (cx + 12.2, sy + 12), (cx + 11.4, sy + 22), (cx + 13.6, hy + 6 + 1.4 * P.get("zz", {}).get("near", (0, 0))[0]), (cx - 13.6, hy + 6 + 1.4 * P.get("zz", {}).get("far", (0, 0))[0]), (cx - 11.4, sy + 22), (cx - 12.2, sy + 12), (cx - 14.2, sy + 4.5)])',
      '        poly(t, [(cx - 8, sy + 0.5), (cx + 8, sy + 0.5), (cx + 14.2 * FX, sy + 4.5), (cx + 12.2 * FX, sy + 12), (cx + 11.4 * FX, sy + 22), (cx + 13.6 * (FX if GENDER == "m" else 1.0), hy + 6 + 1.4 * P.get("zz", {}).get("near", (0, 0))[0]), (cx - 13.6 * (FX if GENDER == "m" else 1.0), hy + 6 + 1.4 * P.get("zz", {}).get("far", (0, 0))[0]), (cx - 11.4 * FX, sy + 22), (cx - 12.2 * FX, sy + 12), (cx - 14.2 * FX, sy + 4.5)])')
patch('    put(im, t, TUNIC)\n    by = hy - 5.0', '    put(im, t, TOPC)\n    by = hy - 5.0')
patch('        sh = (cx + s * 10.0, sy + 7.5); el = (cx + s * 16.0, sy + 17.5 + dy * 0.45); ha = (cx + s * 16.6 + dx, sy + 29.0 + dy); return sh, el, ha',
      '        sh = (cx + s * 10.0 * FX, sy + 7.5); el = (cx + s * 16.0 * FX, sy + 17.5 + dy * 0.45); ha = (cx + s * 16.6 * FX + dx, sy + 29.0 + dy); return sh, el, ha')
# ---- tops: tee with short sleeves and round neck (2) ----
patch('        tube(m, (ha[0] - ux * 2.5, ha[1] - uy * 2.5), (ha[0] + ux * 2.6, ha[1] + uy * 2.6), 7.2, 8.0); put(im, m, GLOVE, f)',
      '''        tube(m, (ha[0] - ux * 2.5, ha[1] - uy * 2.5), (ha[0] + ux * 2.6, ha[1] + uy * 2.6), 7.2, 8.0); put(im, m, GLOVE, f)
        if TOP == 2: m = mask(); tube(m, sh, (sh[0] + (el[0] - sh[0]) * 0.55, sh[1] + (el[1] - sh[1]) * 0.55), 9.8, 8.8); put(im, m, TOPC, f)''')
patch('''        m = mask(); poly(m, [(cx - 7, sy + 0.5), (cx, sy + 11), (cx + 7, sy + 0.5)]); put(im, m, CREAM, shade=False)
        m = mask(); poly(m, [(cx - 3.8, sy + 0.5), (cx, sy + 7), (cx + 3.8, sy + 0.5)]); put(im, m, SKIN, 0.92, shade=False)
        detail(im, t, [(cx - 10, sy + 3), (cx + 10, hy - 6)], STRAP, 3.0)''',
'''        if TOP == 1:
            m = mask(); poly(m, [(cx - 7, sy + 0.5), (cx, sy + 11), (cx + 7, sy + 0.5)]); put(im, m, CREAM, shade=False)
            m = mask(); poly(m, [(cx - 3.8, sy + 0.5), (cx, sy + 7), (cx + 3.8, sy + 0.5)]); put(im, m, SKIN, 0.92, shade=False)
            detail(im, t, [(cx - 10, sy + 3), (cx + 10, hy - 6)], STRAP, 3.0)
        else:
            m = mask(); ell(m, (cx, sy + 0.8), 6.0, 3.6); put(im, m, SKIN, 0.92, shade=False)''')
patch('''        detail(im, t, [(cx - 8, sy + 1.6), (cx, sy + 3.2), (cx + 8, sy + 1.6)], CREAM, 2.6)
        detail(im, t, [(cx + 10, sy + 3), (cx - 10, hy - 6)], STRAP, 3.0); pouch = (cx - 11.0, hy - 2)''',
'''        detail(im, t, [(cx - 8, sy + 1.6), (cx, sy + 3.2), (cx + 8, sy + 1.6)], CREAM if TOP == 1 else tuple(int(v * 0.8) for v in TOPC), 2.6)
        if TOP == 1: detail(im, t, [(cx + 10, sy + 3), (cx - 10, hy - 6)], STRAP, 3.0)
        pouch = (cx - 11.0, hy - 2)''')
patch('        detail(im, t, [(cx + d * 6.4 + 0.6, sy + 2), (cx + d * 6.0, sy + 9)], CREAM, 2.4); pouch = (cx - d * 8.0, hy - 2)',
      '        detail(im, t, [(cx + d * 6.4 + 0.6, sy + 2), (cx + d * 6.0, sy + 9)], (CREAM if TOP == 1 else tuple(int(v * 0.8) for v in TOPC)), 2.4); pouch = (cx - d * 8.0, hy - 2)')
# ---- head: use the appearance head texture ----
patch('    vn = {"down": "down", "up": "up", "left": "left"}[view]; h = TXV[vn]["head"]; sc = 0.086', '    vn = {"down": "down", "up": "up", "left": "left"}[view]; h = HEADS[vn] if HEADS else TXV[vn]["head"]; sc = 0.086')
patch('def head_on(im, view, cx, sy):', 'HEADS = None\ndef head_on(im, view, cx, sy):')
patch('put(im, m, TUNIC, outline=False)   # short shoulder cap',
      'put(im, m, TOPC, outline=False)   # short shoulder cap')
patch('(cx + 11.4 * FX, sy + 22), (cx + 13.6 * (FX',
      '(cx + 11.4 * FX * WA, sy + 22), (cx + 13.6 * (FX')
patch('(cx - 11.4 * FX, sy + 22), (cx - 12.2 * FX',
      '(cx - 11.4 * FX * WA, sy + 22), (cx - 12.2 * FX')
patch('fl = 9.0 if side else 14.5; poly(m, [(cx - half, hy - 5), (cx + half, hy - 5), (cx + fl, hy + 12.5), (cx - fl, hy + 12.5)])',
      'fl = 11.5 if side else 18.5; poly(m, [(cx - half, hy - 5), (cx + half, hy - 5), (cx + fl, hy + 15), (cx - fl, hy + 15)])')
patch('    m = mask(); ell(m, (cx + (d * 1.0 if side else 0), sy + 1), 3.8, 5.0); put(im, m, SKIN, 0.92)\n    t = mask()',
      '    def hairmass():\n        if GENDER != "f": return\n        hc = HAIRC; m_ = mask(); dk = tuple(int(v * 0.7) for v in hc)\n        if side:\n            x_ = cx - d * 5.0 + d * P["lean"]; poly(m_, [(x_ - 6, sy - 6), (x_ + 6, sy - 6), (x_ + 7.5, sy + 8), (x_ + 6, sy + 22), (x_ - 6, sy + 22), (x_ - 7.5, sy + 8)]); put(im, m_, hc, 0.9)\n        elif view == "up":\n            poly(m_, [(cx - 12, sy - 6), (cx + 12, sy - 6), (cx + 14.5, sy + 8), (cx + 12.5, sy + 24), (cx - 12.5, sy + 24), (cx - 14.5, sy + 8)]); put(im, m_, hc, 0.9)\n            detail(im, m_, [(cx - 5, sy + 8), (cx - 6, sy + 22)], dk, 1.0); detail(im, m_, [(cx + 5, sy + 8), (cx + 6, sy + 22)], dk, 1.0)\n        else:\n            for sg in (-1, 1):\n                m_ = mask(); poly(m_, [(cx + sg * 7.0, sy - 2), (cx + sg * 11.0, sy - 2), (cx + sg * 12.0, sy + 8), (cx + sg * 10.5, sy + 15), (cx + sg * 7.5, sy + 14)]); put(im, m_, hc, 0.9)\n    if side: hairmass()\n    m = mask(); ell(m, (cx + (d * 1.0 if side else 0), sy + 1), 3.8, 5.0); put(im, m, SKIN, 0.92)\n    t = mask()')
patch('    head_on(im, view, cx + (d * P["lean"] if side else 0), sy)\n    return im.resize',
      '    if not side: hairmass()\n    head_on(im, view, cx + (d * P["lean"] if side else 0), sy)\n    return im.resize')
patch('tube(m, (ha[0] - ux * 2.5, ha[1] - uy * 2.5), (ha[0] + ux * 2.6, ha[1] + uy * 2.6), 7.2, 8.0); put(im, m, GLOVE, f)\n',
      'tube(m, (ha[0] - ux * 2.5, ha[1] - uy * 2.5), (ha[0] + ux * 2.6, ha[1] + uy * 2.6), 7.2, 8.0); put(im, m, GLOVE, f)\n        if DARK: cp = (ha[0] - ux * 2.2, ha[1] - uy * 2.2); detail(im, m, [(cp[0] - uy * 4.2, cp[1] + ux * 4.2), (cp[0] + uy * 4.2, cp[1] - ux * 4.2)], (214, 166, 120), 1.2)\n')
patch('    if SHOE == 2 and ang == 0:',
      '    if DARK: detail(im, m, [(x - 8, y - 6.2), (x + 8, y - 6.2)], (214, 166, 120), 1.3)\n    if SHOE == 2 and ang == 0:')
# cut the sheet building off: the driver does it per appearance
cut = src.index("NW, NI = 8, 6; NC = NI + NW + 2")
g = {"__file__": HERE + "/redraw_base/redraw_a57158e.py", "__name__": "rd", "__builtins__": __builtins__}
sys.argv = [sys.argv[0], W]; os.chdir(OUT)
exec(src[:cut], g)
FW, FH, K = g["FW"], g["FH"], g["K"]; TXV = g["TXV"]; ns = g["ns"]
# ---------------- head layering with stand-in hair and eyes ----------------
def arr(im): return np.asarray(im.convert("RGBA")).astype(np.float32)
def skin_mask(a):
    r, gg, b = a[..., 0], a[..., 1], a[..., 2]; return (a[..., 3] > 40) & (r > 175) & (r - b > 70) & (gg > 95) & (gg < 205) & (r - gg > 28)
def tint(a, m, target, src_=None):
    if m.sum() == 0: return
    s = a[m][:, :3].mean(0) if src_ is None else np.array(src_, np.float32); a[m, :3] = np.clip(a[m, :3] * (np.array(target, np.float32) / np.maximum(s, 1.0)), 0, 255)
def split_head(tex):
    a = arr(tex); H_, W_ = a.shape[:2]; r, gg, b = a[..., 0], a[..., 1], a[..., 2]; sk = skin_mask(a)
    scl = (a[..., 3] > 40) & (r > 176) & (gg > 170) & (b > 165) & (np.abs(r - b) < 40); scl[:int(H_ * .3)] = False; scl[int(H_ * .85):] = False
    lab, n = ndi.label(scl); keep = np.zeros_like(scl); comps = []
    for i in range(1, n + 1):
        if (lab == i).sum() > 40: keep |= lab == i; ys, xs = np.where(lab == i); comps.append((xs.mean(), ys.mean(), xs.max() - xs.min(), ys.max() - ys.min()))
    er = ndi.binary_dilation(keep, iterations=16)
    hair = (a[..., 3] > 40) & (r < 125) & (r > 45) & (r > gg) & (gg > b) & (r - b > 25) & ~er
    hair_d = ndi.binary_dilation(hair, iterations=3) & (a[..., 3] > 40) & ~sk & ~er
    eyes_m = er & (a[..., 3] > 40) & ~sk
    return a, sk, hair_d, eyes_m, comps, er
def build_heads(app):
    """returns the three head textures for this appearance"""
    out = {}
    for vn in ("down", "up", "left"):
        tex = TXV[vn]["head"]; a, sk, hair_m, eyes_m, comps, er = split_head(tex); H_, W_ = a.shape[:2]
        src_skin = a[sk][:, :3].mean(0); src_hair = a[hair_m & (a[..., 0] < 125) & (a[..., 0] > 45)][:, :3].mean(0) if hair_m.sum() else None
        iris = eyes_m & (a[..., 0] < 140) & (a[..., 0] - a[..., 2] > 55) & (a[..., 0] > a[..., 1]); src_iris = a[iris][:, :3].mean(0) if iris.sum() else None
        d = app.get
        plain = (d("hair_style", 1) == 1 and not d("hair") and not d("eye") and not d("skin_head"))
        if plain: out[vn] = tex; continue
        base = a.copy(); fill = src_skin
        # bald stand-in: hair and eye pixels replaced by flat skin inside the skull, removed outside it
        ys, xs = np.where(hair_m); skull = np.zeros_like(hair_m)
        if len(xs):
            x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); cxs = (x0 + x1) / 2; ry = (min(H_ * .72, y1 + 0.10 * H_) - (y0 + 0.14 * (y1 - y0))) / 2; cy = y0 + 0.14 * (y1 - y0) + ry; rx = 0.40 * (x1 - x0)
            yy, xx = np.mgrid[0:H_, 0:W_]; skull = (((xx - cxs) / rx) ** 2 + ((yy - cy) / ry) ** 2) <= 1.0
        rep = hair_m & skull; base[rep, :3] = fill; base[rep, 3] = 255; gone = hair_m & ~skull; base[gone, 3] = 0
        base[eyes_m, :3] = fill; base[eyes_m, 3] = np.where(a[eyes_m, 3] > 40, 255, 0)
        sk2 = skin_mask(base)
        if d("skin_head"): tint(base, sk2, d("skin_head"), (226, 158, 111))
        hair_l = np.zeros_like(a); hair_l[hair_m] = a[hair_m]; eye_l = np.zeros_like(a); eye_l[eyes_m] = a[eyes_m]
        if d("hair") and src_hair is not None: tint(hair_l, hair_m, d("hair"), src_hair)
        if d("eye") and src_iris is not None: tint(eye_l, iris, d("eye"), src_iris)
        outim = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), "RGBA")
        hair_im = Image.fromarray(np.clip(hair_l, 0, 255).astype(np.uint8), "RGBA"); eye_im = Image.fromarray(np.clip(eye_l, 0, 255).astype(np.uint8), "RGBA")
        dr = ImageDraw.Draw(outim)
        if d("hair_style", 1) == 2:   # stand-in hair 2: ponytail (script-drawn, hair colour), two locks in front view
            hc = tuple(int(v) for v in (d("hair") or src_hair)) + (255,); hd = tuple(int(v * 0.55) for v in hc[:3]) + (255,)
            ys, xs = np.where(hair_m); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); lim = H_ - 14
            tail = Image.new("RGBA", outim.size, (0, 0, 0, 0)); dt = ImageDraw.Draw(tail)
            if vn == "left": bx = x1 - 0.06 * (x1 - x0); pts = [(bx - 4, y0 + 0.45 * (y1 - y0)), (bx + 14, y0 + 0.72 * (y1 - y0)), (bx + 6, min(lim, y1 + 40))]
            elif vn == "up": bx = (x0 + x1) / 2; pts = [(bx, y0 + 0.55 * (y1 - y0)), (bx + 10, y0 + 0.85 * (y1 - y0)), (bx, min(lim, y1 + 30))]
            else: bx = None; pts = None
            if pts:
                for (px, py), rr in zip(pts, (20, 24, 16)): dt.ellipse([px - rr - 3, py - rr - 3, px + rr + 3, py + rr + 3], fill=hd)
                for (px, py), rr in zip(pts, (20, 24, 16)): dt.ellipse([px - rr, py - rr, px + rr, py + rr], fill=hc)
                dt.ellipse([pts[0][0] - 10, pts[0][1] - 10, pts[0][0] + 10, pts[0][1] + 10], fill=(214, 90, 90, 255))     # hair tie
            else:   # front: two side locks beside the cheeks
                for sx_ in (x0 + 0.10 * (x1 - x0), x1 - 0.10 * (x1 - x0)):
                    dt.ellipse([sx_ - 24, y0 + 0.62 * (y1 - y0), sx_ + 24, min(lim, y1 + 50)], fill=hd); dt.ellipse([sx_ - 20, y0 + 0.64 * (y1 - y0) + 3, sx_ + 20, min(lim, y1 + 46)], fill=hc)
            # tail goes BEHIND the head in side view, in FRONT in back view; locks in front
            if vn == "left": back = Image.new("RGBA", outim.size, (0, 0, 0, 0)); back.alpha_composite(tail); back.alpha_composite(outim); outim = back
            else: hair_im.alpha_composite(tail) if vn == "down" else hair_im.alpha_composite(tail)
        outim.alpha_composite(eye_im); outim.alpha_composite(hair_im); out[vn] = outim
    return out
# ---------------- appearance -> sheet ----------------
SKINS = {"s1": (244, 206, 172), "s2": (240, 196, 156), "s3": (226, 158, 111), "s4": (196, 130, 90), "s5": (150, 98, 64), "s6": (104, 68, 46)}
HAIRS = {"black": (44, 38, 40), "brown": (84, 52, 36), "auburn": (128, 56, 34), "blond": (214, 176, 96), "ginger": (190, 92, 40)}
EYES = {"brown": (84, 40, 14), "blue": (40, 90, 170), "green": (50, 130, 70), "violet": (110, 70, 160)}
TOPS = {1: {"m": (41, 98, 112), "f": (41, 98, 112)}, 2: {"m": (168, 62, 54), "f": (214, 110, 140)}}
BOTS = {1: {"m": (158, 124, 84), "f": (158, 124, 84)}, 2: {"m": (62, 70, 96), "f": (126, 70, 120)}}
SHOES = {1: (96, 57, 41), 2: (52, 58, 74)}
def set_app(app):
    gd = app.get("gender", "m"); sk = SKINS[app.get("skin", "s3")]
    g.update(DARK=(sum(SKINS[app.get("skin", "s3")]) < 400), WA=(1.0 if gd == "m" else 0.80), HAIRC=HAIRS[app["hair"]] if "hair" in app else (84, 52, 36), GENDER=gd, TOP=app.get("top", 1), BOT=app.get("bottom", 1), SHOE=app.get("shoes", 1), SKIN=sk, FX=(1.0 if gd == "m" else 0.86))
    tc = TOPS[g["TOP"]][gd]; g["TOPC"] = tc; g["TROUS"] = BOTS[g["BOT"]][gd]; g["SKIRT"] = BOTS[g["BOT"]][gd]; g["SHORT"] = BOTS[1][gd] if g["BOT"] == 1 else (158, 124, 84); g["SHOEC"] = SHOES[g["SHOE"]]
    if g["TOP"] == 1: g["TOPC"] = (41, 98, 112)
    d = dict(app)
    if "skin" in app and app["skin"] != "s3": d["skin_head"] = sk
    if "hair" in app: d["hair"] = HAIRS[app["hair"]]
    if "eye" in app: d["eye"] = EYES[app["eye"]]
    g["HEADS"] = build_heads(d) if any(k in d for k in ("skin_head", "hair", "eye", "hair_style")) else None
def bake(app):
    set_app(app); NW, NI = 8, 6; NC = NI + NW + 2; sheet = Image.new("RGBA", (FW * NC, FH * 4))
    for r, v in enumerate(("down", "up", "left", "right")):
        s_ = "left" if v == "right" else v; w_, _ = ns["frames"](s_, "walk"); i_, _ = ns["frames"](s_, "idle")
        seq = i_ + w_ + [ns["special"](s_, "stop", {"tail": (0, 0), "pack": (0, 0)}), ns["special"](s_, "start", {"tail": (-0.6, 0.3), "pack": (0, 0.2)})]
        for c, im in enumerate(seq):
            if v == "right": im = im.transpose(Image.FLIP_LEFT_RIGHT)
            sheet.alpha_composite(im, (c * FW, r * FH))
    return sheet
APPS = json.load(open(os.environ.get("APPS") or (HERE + "/tamer_slots_v1_apps.json"))); ONLY = os.environ.get("ONLY"); APPS = [x for x in APPS if not ONLY or x[0] in ONLY.split(",")]
os.makedirs(OUT + "/sheets", exist_ok=True); res = {}
for name, app in APPS:
    sh = bake(app); sh.save(f"{OUT}/sheets/{name}.png"); res[name] = app; print("baked", name, flush=True)
json.dump(res, open(OUT + "/apps.json", "w"), indent=1)
