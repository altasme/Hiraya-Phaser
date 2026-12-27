#!/usr/bin/env python3
"""Free anatomy checks (guide section 4/9) that the landmark gate does not do.  python3 tamer_part_checks.py <male_sheet.png> <female_sheet.png> <scale 1|2> [cols]
Each check is measured on BOTH sheets for every frame column given (default 0,6..13) and the female is flagged when it is worse than the male by more than the tolerance.
 1 NAPE RING   (back row): skin pixels in the head band between the ears and the collar, outside the neck patch  -> a skin ring around the nape
 2 GLOVE CROSS (front/back rows): garment-bottom colour (the male shorts colour at default) touching or inside the dilated glove pixels -> a skirt/short line crossing or sticking out below a hand
 3 ARM HOLES   (front/back rows): transparent pixels fully enclosed by the figure between shoulders and belt (background holes between arm and torso)
Sheets must be default-colour composites (live_check.png or compose_eng at default tints).  These are screening checks: a flag means look at the frame, no flag does not replace the eye gate."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
M, F, SC = sys.argv[1], sys.argv[2], int(sys.argv[3]); COLS = [int(c) for c in sys.argv[4].split(",")] if len(sys.argv) > 4 else [0] + list(range(6, 14))
FW, FH = 96 * SC, 144 * SC
def arr(p): return np.asarray(Image.open(p).convert("RGBA")).astype(int)
def skin(a): r, g, b = a[..., 0], a[..., 1], a[..., 2]; return (a[..., 3] > 200) & (r > 175) & (r - b > 60) & (g > 100) & (g < 215) & (r - g > 25)
def teal(a): r, g, b = a[..., 0], a[..., 1], a[..., 2]; return (a[..., 3] > 200) & (b > r + 20) & (g > r + 10)
def glove(a): r, g, b = a[..., 0], a[..., 1], a[..., 2]; return (a[..., 3] > 200) & (r > 70) & (r < 135) & (g > 35) & (g < 85) & (b > 25) & (b < 75) & (r - b > 30)
m, f = arr(M), arr(F)
ref = m[80 * SC:90 * SC, 40 * SC:56 * SC].reshape(-1, 4); ref = ref[ref[:, 3] > 200]; SHORT = np.median(ref[:, :3], 0)   # male shorts colour (front frame)
def garment(a): return (a[..., 3] > 200) & (np.abs(a[..., :3] - SHORT).max(-1) < 14)
def checks(fr, row):
    out = {}; t = teal(fr); ty = np.where(t.any(1))[0]; ty0 = int(ty.min()) if len(ty) else 38 * SC
    if row == 1:
        s = skin(fr); band = s[:ty0 + 2 * SC].copy(); cx = FW // 2; band[:, cx - 8 * SC:cx + 8 * SC] = False
        ys, xs = np.where(s[:ty0 + 2 * SC]); er = (np.where(s[:ty0 + 2 * SC, :cx - 14 * SC].any(1))[0]); er2 = (np.where(s[:ty0 + 2 * SC, cx + 14 * SC:].any(1))[0])
        ear_end = max([r for r in (er.max() if len(er) else 0, er2.max() if len(er2) else 0)])
        ring = band.copy(); ring[:ear_end + 1] = False; ring[:, :cx - 14 * SC] = False; ring[:, cx + 14 * SC:] = False; out["nape_ring_px"] = int(ring.sum() / SC ** 2)
    if row in (0, 1):
        g = glove(fr); gd = ndi.binary_dilation(g, iterations=max(1, SC)); out["glove_cross_px"] = int((garment(fr) & gd).sum() / SC ** 2)
        al = fr[..., 3] > 128; holes = ndi.binary_fill_holes(al) & ~al; holes[:ty0 + 3 * SC] = False; holes[ty0 + 30 * SC:] = False; out["arm_hole_px"] = int(holes.sum() / SC ** 2)
    return out
tol = {"nape_ring_px": 6, "glove_cross_px": 3, "arm_hole_px": 2}; flags = []
for row, nm in ((0, "front"), (1, "back")):
    worst = {}
    for c in COLS:
        a = checks(m[row * FH:(row + 1) * FH, c * FW:(c + 1) * FW], row); b = checks(f[row * FH:(row + 1) * FH, c * FW:(c + 1) * FW], row)
        for k in b:
            worst[k] = max(worst.get(k, (-99, 0, 0)), (b[k] - a[k], a[k], b[k]), key=lambda z: z[0])
            if b[k] - a[k] > tol[k]: flags.append(f"{nm:5s} col{c:2d} {k:15s} male {a[k]} female {b[k]}  FLAG (worse by {b[k]-a[k]} px, tolerance {tol[k]})")
    print(nm, {k: f"worst female-male {v[0]} (male {v[1]}, female {v[2]})" for k, v in worst.items()})
print("\n".join(flags) if flags else "no frame flagged"); print(f"PART CHECKS: {len(flags)} flagged frame checks over columns {COLS} (screening only)")
