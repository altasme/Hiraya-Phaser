#!/usr/bin/env python3
"""NPC figures v2 (ART, procedural colour pass, 0 credits, NOT painted art): same ids, 96x128 canvas and feet anchor (48,122) as the PH_ NPC images, same style as the Tamer sheet v4 (outline, face, boots).
Run: OUT=<dir> python3 tools/art/make_npc_figures_v2.py  ->  world_ph__npc_{player,angler,prospector,scout,warden}.png (+ preview)."""
import os, math
from PIL import Image, ImageDraw
W, H, K = 96, 128, 4; OUT = (34, 24, 24, 255); FEET = 121.0
class Cv:
    def __init__(s): s.im = Image.new("RGBA", (W * K, H * K), (0, 0, 0, 0)); s.d = ImageDraw.Draw(s.im)
    def P(s, pts): return [(x * K, y * K) for x, y in pts]
    def cap(s, a, b, w, fill, ow=1.1):
        for col, ww in ((OUT, w + 2 * ow), (fill, w)):
            s.d.line(s.P([a, b]), fill=col, width=int(ww * K)); r = ww / 2
            for p in (a, b): s.d.ellipse([(p[0] - r) * K, (p[1] - r) * K, (p[0] + r) * K, (p[1] + r) * K], fill=col)
    def ell(s, cx, cy, rx, ry, fill, ow=1.1):
        if ow: s.d.ellipse([(cx - rx - ow) * K, (cy - ry - ow) * K, (cx + rx + ow) * K, (cy + ry + ow) * K], fill=OUT)
        s.d.ellipse([(cx - rx) * K, (cy - ry) * K, (cx + rx) * K, (cy + ry) * K], fill=fill)
    def poly(s, pts, fill, ow=1.1):
        n = len(pts)
        for i in range(n): s.d.line(s.P([pts[i], pts[(i + 1) % n]]), fill=OUT, width=int(ow * 2 * K))
        s.d.polygon(s.P(pts), fill=fill)
def dark(c, f=0.74): return (int(c[0] * f), int(c[1] * f), int(c[2] * f), 255)
def lite(c, f=1.18): return (min(255, int(c[0] * f)), min(255, int(c[1] * f)), min(255, int(c[2] * f)), 255)
def figure(skin, hair, shirt, trouser, boot, robe=None, back=None, hat=None, props=(), sash=None, bare_arm=False):
    c = Cv(); hy = FEET - 52; sy = hy - 34; cx = 48
    c.ell(cx, FEET + 1, 22, 4.5, (0, 0, 0, 70), ow=0)                                        # ground shadow
    if back: back(c, cx, sy, hy)
    if robe is None:
        for side in (-1, 1):
            hip = (cx + side * 6, hy); foot = (cx + side * 7.5, FEET - 4.7); kn = ((hip[0] + foot[0]) / 2 + side * 0.8, (hip[1] + foot[1]) / 2 - 1.5)
            c.cap(hip, kn, 10, trouser); c.cap(kn, foot, 8.2, trouser); c.cap((foot[0], foot[1] - 5), (foot[0], foot[1] - .5), 7.4, boot); c.cap((foot[0], foot[1] - .8), (foot[0], foot[1] + .4), 6.4, boot)
    else:
        for side in (-1, 1): c.cap((cx + side * 6, FEET - 8), (cx + side * 7.5, FEET - 4.7), 7.4, boot)
        c.poly([(cx - 13, hy - 2), (cx + 13, hy - 2), (cx + 21, FEET - 5), (cx - 21, FEET - 5)], robe); c.poly([(cx - 21, FEET - 9), (cx + 21, FEET - 9), (cx + 21.5, FEET - 5), (cx - 21.5, FEET - 5)], dark(robe))
    for side in (-1, 1):                                                                      # arms (relaxed)
        sh = (cx + side * 14.5, sy + 3); el = (sh[0] + side * 1.6, sh[1] + 15); ha = (el[0] + side * .8, el[1] + 13)
        c.cap(sh, el, 8, shirt); c.cap(el, ha, 7, skin); c.ell(ha[0], ha[1] + 1.5, 3.8, 3.8, skin)
    c.poly([(cx - 15, sy), (cx + 15, sy), (cx + 12.5, hy + 4), (cx - 12.5, hy + 4)], shirt); c.poly([(cx - 12.5, hy - 3), (cx + 12.5, hy - 3), (cx + 12.5, hy + 4), (cx - 12.5, hy + 4)], dark(shirt))
    if sash: sash(c, cx, sy, hy)
    c.cap((cx, sy + 1), (cx, sy - 5), 6, skin); hy0 = sy - 15
    c.ell(cx, hy0, 12.5, 13, skin)
    c.d.pieslice([(cx - 12.8) * K, (hy0 - 13.2) * K, (cx + 12.8) * K, (hy0 + 12.6) * K], 180, 360, fill=hair)
    for ex in (-4.6, 4.6): c.ell(cx + ex, hy0 + 3.2, 1.7, 2.1, (30, 22, 24, 255), ow=0); c.ell(cx + ex + .5, hy0 + 2.5, .6, .6, (255, 255, 255, 255), ow=0)
    c.d.line(c.P([(cx - 2, hy0 + 8.2), (cx + 2, hy0 + 8.2)]), fill=(150, 96, 84, 255), width=int(.9 * K))
    c.ell(cx - 7.4, hy0 + 6.4, 2, 1.2, (236, 140, 120, 255), ow=0); c.ell(cx + 7.4, hy0 + 6.4, 2, 1.2, (236, 140, 120, 255), ow=0)
    if hat: hat(c, cx, hy0)
    for pr in props: pr(c, cx, sy, hy, hy0)
    return c.im.resize((W, H), Image.LANCZOS)
def straw(c, cx, hy0):
    S = (236, 204, 110, 255); c.ell(cx, hy0 - 7, 25, 5.5, S); c.ell(cx, hy0 - 10, 12.5, 7.5, S); c.d.rectangle([(cx - 12.5) * K, (hy0 - 8.5) * K, (cx + 12.5) * K, (hy0 - 5.5) * K], fill=(200, 60, 52, 255)); c.ell(cx - 4, hy0 - 13, 4, 2.2, lite(S), ow=0)
def hardhat(c, cx, hy0):
    Y = (244, 200, 62, 255); c.ell(cx, hy0 - 8, 15.5, 4.2, dark(Y, .85)); c.ell(cx, hy0 - 10, 12.5, 8, Y); c.ell(cx, hy0 - 12, 3.8, 3.2, (255, 250, 214, 255)); c.ell(cx - 5, hy0 - 13, 4, 2.2, lite(Y), ow=0)
def scouthat(c, cx, hy0):
    G = (104, 170, 90, 255); c.ell(cx, hy0 - 7.5, 19, 4.6, dark(G, .85)); c.ell(cx, hy0 - 10, 11.5, 7.5, G); c.ell(cx - 4.5, hy0 - 13, 3.6, 2, lite(G), ow=0); c.cap((cx + 8, hy0 - 11), (cx + 15, hy0 - 19), 2.6, (236, 232, 216, 255), ow=.9)
def wardenhelm(c, cx, hy0):
    B = (104, 116, 160, 255); c.ell(cx, hy0 - 8, 17.5, 4.2, dark(B)); c.ell(cx, hy0 - 10.5, 13.5, 8, B); c.d.rectangle([(cx - 14) * K, (hy0 - 8.2) * K, (cx + 14) * K, (hy0 - 6) * K], fill=dark(B, .82)); c.ell(cx - 5, hy0 - 13.5, 4, 2.2, lite(B), ow=0)
def rod(c, cx, sy, hy, hy0):
    c.cap((cx + 18, hy - 2), (cx + 36, sy - 24), 2.4, (120, 82, 50, 255), ow=.9); c.d.line(c.P([(cx + 36, sy - 24), (cx + 37, sy + 8)]), fill=(226, 226, 226, 255), width=int(.7 * K)); c.ell(cx + 37, sy + 10, 2.2, 2.2, (214, 60, 52, 255), ow=.8)
def pick(c, cx, sy, hy, hy0):
    c.cap((cx + 19, hy + 2), (cx + 32, sy - 14), 2.6, (120, 82, 50, 255), ow=.9); c.poly([(cx + 26, sy - 20), (cx + 40, sy - 18), (cx + 41, sy - 15), (cx + 31, sy - 13)], (176, 182, 196, 255), ow=.9)
def staff(c, cx, sy, hy, hy0):
    c.cap((cx + 24, FEET - 5), (cx + 25, sy - 24), 2.8, (110, 76, 46, 255), ow=.9); c.ell(cx + 25, sy - 28, 5.4, 5.4, (110, 190, 238, 255)); c.ell(cx + 23.5, sy - 30, 1.7, 1.7, (230, 246, 255, 255), ow=0)
def pack_back(c, cx, sy, hy):
    c.poly([(cx - 21, sy + 2), (cx - 12, sy + 2), (cx - 12, hy - 2), (cx - 21, hy - 2)], (150, 100, 52, 255)); c.poly([(cx + 12, sy + 2), (cx + 21, sy + 2), (cx + 21, hy - 2), (cx + 12, hy - 2)], (150, 100, 52, 255))
def strap(c, cx, sy, hy):
    c.cap((cx - 13, sy + 1), (cx + 12, hy + 2), 3.4, (130, 86, 46, 255), ow=.9); c.poly([(cx + 10, hy - 2), (cx + 24, hy - 2), (cx + 24, hy + 14), (cx + 10, hy + 14)], (150, 100, 52, 255)); c.d.line(c.P([(cx + 10, hy + 3), (cx + 24, hy + 3)]), fill=(104, 70, 38, 255), width=int(1.2 * K))
def breastplate(c, cx, sy, hy):
    c.poly([(cx - 9, sy + 5), (cx + 9, sy + 5), (cx + 8, hy - 2), (cx - 8, hy - 2)], (196, 202, 220, 255), ow=.9)
NPCS = {
 "angler": dict(skin=(222, 172, 128, 255), hair=(70, 48, 36, 255), shirt=(70, 128, 180, 255), trouser=(116, 104, 72, 255), boot=(92, 62, 40, 255), hat=straw, props=(rod,)),
 "prospector": dict(skin=(196, 142, 100, 255), hair=(52, 36, 30, 255), shirt=(222, 144, 66, 255), trouser=(84, 72, 108, 255), boot=(84, 56, 36, 255), hat=hardhat, back=pack_back, props=(pick,)),
 "scout": dict(skin=(234, 190, 156, 255), hair=(96, 62, 38, 255), shirt=(92, 154, 82, 255), trouser=(160, 132, 84, 255), boot=(96, 66, 42, 255), hat=scouthat, sash=strap),
 "warden": dict(skin=(214, 166, 126, 255), hair=(150, 150, 160, 255), shirt=(124, 98, 150, 255), trouser=(0, 0, 0, 255), boot=(80, 54, 34, 255), robe=(128, 98, 70, 255), hat=wardenhelm, props=(staff,), sash=breastplate),
}
if __name__ == "__main__":
    out = os.environ.get("OUT", "npc_v2"); os.makedirs(out, exist_ok=True); sheet = os.environ.get("TAMER_SHEET")
    ims = {n: figure(**kw) for n, kw in NPCS.items()}
    if sheet:                                                                                 # player (other Tamers): the Tamer idle front frame, moved so the sole sits on row 121
        t = Image.open(sheet).convert("RGBA").crop((0, 0, 96, 144)); p = Image.new("RGBA", (W, H), (0, 0, 0, 0)); p.alpha_composite(Image.new("RGBA", (W, H), (0, 0, 0, 0))); sh = Cv(); sh.ell(48, FEET + 1, 22, 4.5, (0, 0, 0, 70), ow=0)
        p = sh.im.resize((W, H), Image.LANCZOS); p.alpha_composite(t, (0, int(FEET + 1 - 128))); ims["player"] = p.crop((0, 0, W, H))
    for n, im in ims.items(): im.save(f"{out}/world_ph__npc_{n}.png", optimize=True)
    pv = Image.new("RGBA", (W * 5 * 2, H * 2), (110, 140, 100, 255))
    for i, n in enumerate(["player", "angler", "prospector", "scout", "warden"]):
        if n in ims: pv.alpha_composite(ims[n].resize((W * 2, H * 2), Image.NEAREST), (i * W * 2, 0))
    pv.save(f"{out}/preview.png"); print("ok")
