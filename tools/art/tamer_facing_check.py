#!/usr/bin/env python3
"""Facing / proportion drift gate for a Tamer 16x4 sheet (96x144 frames; works for x2 with --scale 2).
Row order: down, up, left, right. For the left row the face AND the belt buckle must be on the left of the frame centre, for the right row on the right.
Head facing = skin-colour centroid of the head rows vs the alpha centroid of the head; body facing = centroid of the gold buckle/rope pixels (tolerance 2.5 px).
Also reports per-row head top row, head width and the sole row across the 16 frames (proportion drift).  Usage: python3 tamer_facing_check.py <sheet.png> [scale]"""
import sys, numpy as np
from PIL import Image
im = np.asarray(Image.open(sys.argv[1]).convert("RGBA")).astype(int); sc = int(sys.argv[2]) if len(sys.argv) > 2 else 1; FW, FH = 96 * sc, 144 * sc
bad = 0
def skin(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; return (a[..., 3] > 128) & (r > 190) & (r - b > 60) & (g > 110) & (g < 215)
def gold(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; return (a[..., 3] > 128) & (r > 190) & (g > 135) & (g < 190) & (b < 120)
for row, name in enumerate(("down", "up", "left", "right")):
    tops, widths, soles, face, buck = [], [], [], [], []
    for c in range(16):
        f = im[row * FH:(row + 1) * FH, c * FW:(c + 1) * FW]; al = f[..., 3] > 128; ys, xs = np.where(al)
        soles.append(ys.max()); head = f[:int(46 * sc)]; ha = head[..., 3] > 128; hy, hx = np.where(ha); tops.append(hy.min()); widths.append(hx.max() - hx.min())
        sk = skin(head); fx = np.where(sk)[1].mean() if sk.any() else np.nan; face.append(fx - hx.mean())
        gd = gold(f[int(46 * sc):int(100 * sc)]); bx = np.where(gd)[1].mean() if gd.sum() > 3 else np.nan; buck.append(bx - FW / 2)
    msg = f"{name:5s} head top {min(tops)}-{max(tops)}  head width {min(widths)}-{max(widths)}  sole {min(soles)}-{max(soles)}"
    if name in ("left", "right"):
        sgn = -1 if name == "left" else 1
        fbad = [c for c, v in enumerate(face) if not (sgn * v > 0)]; bbad = [c for c, v in enumerate(buck) if not np.isnan(v) and sgn * v < -2.5 * sc]   # belt line makes the centroid noisy near 0: only a clear opposite offset counts
        msg += f"  | face side {'OK' if not fbad else 'WRONG in frames ' + str(fbad)}  buckle side {'OK' if not bbad else 'WRONG in frames ' + str(bbad)}"; bad += len(fbad) + len(bbad)
    print(msg)
print("FACING GATE:", "PASS" if bad == 0 else f"FAIL ({bad} frame checks)")
