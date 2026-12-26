#!/usr/bin/env python3
"""Free appearance test for the skinned v6 rig (ART, 2026-12-26, 0 credits).
Appearance = a directory of keyed piece sheets (k_02_head, k_03_torso, k_04_arms, k_05_legs). This script makes recoloured / mixed piece directories from the existing MALE pieces (skin tone, hair colour, eye colour,
top colour, pants colour, shoe colour) and runs the approved walk script (tools/art/make_tamer_skinned_v6.py, UNCHANGED, AMP=3 STILL=1) on each, so the walk motion cannot differ between appearances.
Usage: python3 tamer_appearance_v1.py <pieces_dir> <out_dir> [parallel jobs]"""
import os, sys, subprocess, json, math
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
SRC, OUT = sys.argv[1], sys.argv[2]; JOBS = int(sys.argv[3]) if len(sys.argv) > 3 else 3; HERE = os.path.dirname(os.path.abspath(__file__)); os.makedirs(OUT, exist_ok=True)
def ld(n): return np.asarray(Image.open(f"{SRC}/k_{n}.png").convert("RGBA")).astype(np.float32)
def sv(a, d, n): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA").save(f"{d}/k_{n}.png")
def rgb(a): return a[..., 0], a[..., 1], a[..., 2]
def skin_mask(a):
    r, g, b = rgb(a); return (a[..., 3] > 40) & (r > 175) & (r - b > 70) & (g > 95) & (g < 205) & (r - g > 28)
def comps(a, v, minsz=800):
    m = a[:, v * 512:(v + 1) * 512, 3] > 40; lab, nc = ndi.label(m); out = []
    for i, o in enumerate(ndi.find_objects(lab)):
        if (lab[o] == i + 1).sum() > minsz: out.append((o[1].start + v * 512, o[0].start, o[1].stop + v * 512, o[0].stop))
    return out
def tint(a, m, target, src=None):
    """scale RGB of masked pixels so their mean colour becomes target (keeps the painted shading)"""
    if m.sum() == 0: return
    s = a[m][:, :3].mean(0) if src is None else np.array(src, np.float32); k = np.array(target, np.float32) / np.maximum(s, 1.0); a[m, :3] = np.clip(a[m, :3] * k, 0, 255)
def hue_rot(a, m, deg, sat=1.0):
    im = Image.fromarray(a[..., :3].astype(np.uint8), "RGB").convert("HSV"); h = np.asarray(im).astype(np.float32); h[m, 0] = (h[m, 0] + deg / 360.0 * 255) % 255; h[m, 1] = np.clip(h[m, 1] * sat, 0, 255)
    rr = np.asarray(Image.fromarray(h.astype(np.uint8), "HSV").convert("RGB")).astype(np.float32); a[m, :3] = rr[m]
SKIN = {"s1": (255, 226, 200), "s2": (242, 196, 156), "s3": (228, 163, 112), "s4": (196, 130, 90), "s5": (150, 98, 64), "s6": (104, 68, 46)}
HAIR = {"black": (44, 38, 40), "brown": (84, 52, 36), "auburn": (128, 56, 34), "blond": (214, 176, 96), "grey": (150, 150, 156), "ginger": (190, 92, 40)}
EYE = {"brown": (84, 40, 14), "blue": (40, 90, 170), "green": (50, 130, 70), "violet": (110, 70, 160)}
def eye_regions(h):
    """near-white sclera components in the face band, dilated: separates iris from hair"""
    r, g, b = rgb(h); scl = (h[..., 3] > 40) & (r > 176) & (g > 170) & (b > 165) & (np.abs(r - b) < 40); scl[:420] = False; scl[640:] = False
    lab, n = ndi.label(scl); keep = np.zeros_like(scl)
    for i in range(1, n + 1):
        if (lab == i).sum() > 40: keep |= lab == i
    return ndi.binary_dilation(keep, iterations=16)
def make(name, skin=None, hair=None, eye=None, top_rot=None, pants_rot=None, shoe_rot=None, shoe_dark=None):
    d = f"{OUT}/pieces_{name}"; os.makedirs(d, exist_ok=True); H, T, A, L = ld("02_head"), ld("03_torso"), ld("04_arms"), ld("05_legs"); H0 = H.copy()
    er = eye_regions(H); hr, hg, hb = rgb(H)
    hair_m = (H[..., 3] > 40) & (hr < 125) & (hr > 45) & (hr > hg) & (hg > hb) & (hr - hb > 25) & ~er; iris_m = (H[..., 3] > 40) & er & (hr < 140) & (hr - hb > 55) & (hr > hg)
    sk_h = skin_mask(H0)
    src_skin, src_hair, src_iris = H0[sk_h][:, :3].mean(0), H0[hair_m][:, :3].mean(0), H0[iris_m][:, :3].mean(0)
    if hair: tint(H, hair_m, HAIR[hair], src_hair)
    if eye: tint(H, iris_m, EYE[eye], src_iris)
    if skin: tint(H, sk_h, SKIN[skin], src_skin)
    for S in (T, A):
        if skin: tint(S, skin_mask(S), SKIN[skin], src_skin)
    if top_rot is not None:
        r, g, b = rgb(T); m = (T[..., 3] > 40) & (b > r + 10) & (g > r + 10); hue_rot(T, m, top_rot)
    for v in range(3):
        for (x0, y0, x1, y1) in comps(L, v, 3000) if True else []:
            hh = y1 - y0; bands = dict(sh=(y0, y0 + int(hh * .24)), sk=(y0 + int(hh * .24), y0 + int(hh * .47)), bt=(y0 + int(hh * .47), y1))
            for key, (ya, yb) in bands.items():
                reg = np.zeros(L.shape[:2], bool); reg[ya:yb, x0:x1] = True; vis = reg & (L[..., 3] > 40) & (L[..., :3].max(-1) > 70)
                if key == "sk" and skin: tint(L, reg & skin_mask(L), SKIN[skin], src_skin)
                if key == "sh" and pants_rot is not None: hue_rot(L, vis, pants_rot)
                if key == "bt" and (shoe_rot is not None or shoe_dark): 
                    if shoe_dark: tint(L, vis, shoe_dark, L[vis][:, :3].mean(0))
                    else: hue_rot(L, vis, shoe_rot)
    # fingers/mitten brown and boots are not skin: untouched unless asked
    for n, a in (("02_head", H), ("03_torso", T), ("04_arms", A), ("05_legs", L)): sv(a, d, n)
    return d
APPS = [("m_default", {}), ("m_skin1_black_brown", dict(skin="s1", hair="black", eye="brown")), ("m_skin2_brown_blue", dict(skin="s2", hair="brown", eye="blue")), ("m_skin3_auburn_green", dict(skin="s3", hair="auburn", eye="green")),
        ("m_skin4_blond_violet", dict(skin="s4", hair="blond", eye="violet")), ("m_skin5_grey_brown", dict(skin="s5", hair="grey", eye="brown")), ("m_skin6_ginger_blue", dict(skin="s6", hair="ginger", eye="blue")),
        ("m_mix_top2_pants2_shoes2", dict(top_rot=-150, pants_rot=120, shoe_dark=(48, 52, 64))), ("m_mix_top1_pants2_shoes2", dict(pants_rot=-60, shoe_dark=(150, 60, 50))),
        ("f_standin_a", dict(skin="s2", hair="blond", eye="green", top_rot=-150, pants_rot=-100)), ("f_standin_b", dict(skin="s5", hair="black", eye="brown", top_rot=60, pants_rot=150, shoe_dark=(60, 40, 70)))]
dirs = [(n, make(n, **kw)) for n, kw in APPS]
env = dict(os.environ, AMP="3", STILL="1", LIVE=os.path.join(HERE, "../../public/assets/world/placeholder/world_ph__tamer_sheet_v4.png")); procs = []
def run(n, d):
    e = dict(env, SRC=d, OUT=f"{OUT}/sheet_{n}"); return subprocess.Popen([sys.executable, HERE + "/make_tamer_skinned_v6.py"], env=e, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, cwd=HERE)
pend = list(dirs); act = []
while pend or act:
    act = [p for p in act if p.poll() is None]
    while pend and len(act) < JOBS: n, d = pend.pop(0); act.append(run(n, d))
    import time; time.sleep(1)
bg = (126, 150, 112, 255); FW, FH = 96, 144; names = [n for n, _ in APPS]
cs = Image.new("RGBA", (FW * len(names), FH * 3), bg)
for i, n in enumerate(names):
    sh = Image.open(f"{OUT}/sheet_{n}/tamer_m_skinned_v6_sheet.png").convert("RGBA")
    for r, (row, col) in enumerate(((0, 1), (1, 1), (2, 9))): cs.alpha_composite(sh.crop((col * FW, row * FH, (col + 1) * FW, (row + 1) * FH)), (i * FW, r * FH))
cs.resize((cs.width * 2, cs.height * 2), Image.LANCZOS).convert("RGB").save(f"{OUT}/contact_appearances.png")
fr = []
for k in range(8):
    cv = Image.new("RGBA", (FW * len(names), FH * 2), bg)
    for i, n in enumerate(names):
        sh = Image.open(f"{OUT}/sheet_{n}/tamer_m_skinned_v6_sheet.png").convert("RGBA")
        for r, row in enumerate((0, 2)): cv.alpha_composite(sh.crop(((6 + k) * FW, row * FH, (7 + k) * FW, (row + 1) * FH)), (i * FW, r * FH))
    fr.append(cv.resize((cv.width * 2, cv.height * 2), Image.LANCZOS).convert("P", palette=Image.ADAPTIVE))
fr[0].save(f"{OUT}/appearances_walk.gif", save_all=True, append_images=fr[1:], duration=52, loop=0, disposal=2); print("ok", names)
