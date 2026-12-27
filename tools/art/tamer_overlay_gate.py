#!/usr/bin/env python3
"""Male-vs-female landmark gate + 50% overlay.  python3 tamer_overlay_gate.py <male_sheet.png> <female_sheet.png> <scale 1|2> <out_prefix> [cols]
Sheets are the composited 16x4 sheets (96x144 frames x scale; rows down,up,left,right).  For each direction and frame column the landmarks are measured by colour on BOTH sheets
(head top, head/ear extent, ear rows, chin or nape row, eye-white row, shoulder top and width, collar box, glove box) and every difference > 1 px (at 96x144 scale) is listed.
Writes <out_prefix>_overlay_<dir>.png (50% blend, enlarged) for column 0 of each direction.  Exit code 0 always; read the printed table."""
import sys, numpy as np
from PIL import Image
M, F, SC, PRE = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]; COLS = [int(c) for c in sys.argv[5].split(",")] if len(sys.argv) > 5 else [0, 9]
FW, FH = 96 * SC, 144 * SC; DIRS = ("down", "up", "left", "right")
def arr(p): return np.asarray(Image.open(p).convert("RGBA")).astype(int)
def skin(a): r, g, b = a[..., 0], a[..., 1], a[..., 2]; return (a[..., 3] > 200) & (r > 175) & (r - b > 60) & (g > 100) & (g < 215) & (r - g > 25)
def teal(a): r, g, b = a[..., 0], a[..., 1], a[..., 2]; return (a[..., 3] > 200) & (b > r + 20) & (g > r + 10)
def cream(a): return (a[..., 3] > 200) & (a[..., 0] > 225) & (a[..., 1] > 215) & (a[..., 2] > 185)
def glove(a): r, g, b = a[..., 0], a[..., 1], a[..., 2]; return (a[..., 3] > 200) & (r > 70) & (r < 135) & (g > 35) & (g < 85) & (b > 25) & (b < 75) & (r - b > 30)
def rng(m, axis):
    ys, xs = np.where(m); 
    if not len(ys): return (None, None)
    v = ys if axis == 0 else xs; return (int(v.min()), int(v.max()))
def lm(f):
    out = {}; al = f[..., 3] > 128; t = teal(f); c = cream(f); s = skin(f); gl = glove(f)
    out["head_top"] = rng(al, 0)[0]; sh = rng(t, 0)[0]; out["shoulder_top"] = sh
    if sh is None: return out
    row = t[sh + 6 * SC]; xs = np.where(row)[0]; out["shoulder_L"], out["shoulder_R"] = (int(xs.min()), int(xs.max())) if len(xs) else (None, None)
    cm = c.copy(); cm[:max(0, sh - 8 * SC)] = False; cm[sh + 14 * SC:] = False
    out["collar_rows"] = rng(cm, 0); out["collar_cols"] = rng(cm, 1)
    ct = out["collar_rows"][0] if out["collar_rows"][0] is not None else sh
    head = s.copy(); head[ct - 2 * SC:] = False; out["head_cols"] = rng(al[:ct], 1)
    hx = np.where(head.any(0))[0]
    if len(hx):
        wide = head[:, :].copy(); mid = (hx.min() + hx.max()) / 2; hw = (hx.max() - hx.min()) / 2
        e = np.zeros_like(head); e[:, :int(mid - 0.78 * hw)] = head[:, :int(mid - 0.78 * hw)]; e[:, int(mid + 0.78 * hw):] = head[:, int(mid + 0.78 * hw):]; out["ear_rows"] = rng(e, 0)
    rows = np.where(head.sum(1) > 0)[0]
    if len(rows):
        w = head.sum(1); out["skin_rows"] = (int(rows.min()), int(rows.max())); fr = np.where(w >= 0.5 * w.max())[0]; out["chin_row"] = int(fr.max())
    wh = (f[..., 3] > 200) & (f[..., 0] > 232) & (f[..., 1] > 225) & (f[..., 2] > 215); wh[ct - 2 * SC:] = False; ey = np.where(wh.any(1))[0]; out["eye_white_rows"] = (int(ey.min()), int(ey.max())) if len(ey) else (None, None)
    g = gl.copy(); g[:sh + 10 * SC] = False; out["glove_rows"] = rng(g, 0); out["glove_cols"] = rng(g, 1)
    cx = (out["shoulder_L"] + out["shoulder_R"]) // 2 if out.get("shoulder_L") is not None else FW // 2
    band = s[:ct + 4 * SC, cx - 6 * SC:cx + 6 * SC]; hair_to_skin = None
    r_ = np.where(band.sum(1) >= 3)[0]; out["neck_first_skin_row_centre"] = int(r_.max()) if len(r_) else None
    return out
m, f = arr(M), arr(F); bad = 0; lines = []
for r, d in enumerate(DIRS):
    for c in COLS:
        a = lm(m[r * FH:(r + 1) * FH, c * FW:(c + 1) * FW]); b = lm(f[r * FH:(r + 1) * FH, c * FW:(c + 1) * FW])
        for k in a:
            va, vb = a[k], b.get(k)
            if va is None or vb is None: lines.append(f"{d:5s} col{c:2d} {k:28s} male {va} female {vb}  (not measurable)"); continue
            pa = np.array(va if isinstance(va, tuple) else (va,), float) / SC; pb = np.array(vb if isinstance(vb, tuple) else (vb,), float) / SC
            if any(x is None for x in (pa, pb)): continue
            dif = np.abs(pa - pb).max()
            if dif > 1.0: bad += 1; lines.append(f"{d:5s} col{c:2d} {k:28s} male {tuple(np.round(pa,1))} female {tuple(np.round(pb,1))}  DIFF {dif:.1f}px")
    mm = Image.fromarray(m[r * FH:(r + 1) * FH, 0:FW].astype(np.uint8), "RGBA"); ff = Image.fromarray(f[r * FH:(r + 1) * FH, 0:FW].astype(np.uint8), "RGBA")
    bg = Image.new("RGBA", mm.size, (126, 150, 112, 255)); bg.alpha_composite(Image.blend(mm, ff, 0.5)); bg.resize((FW * 3 // SC * 2, FH * 3 // SC * 2), Image.LANCZOS).save(f"{PRE}_overlay_{d}.png")
print("\n".join(lines) if lines else "no landmark differs by more than 1 px"); print(f"GATE: {len(lines)} listed differences (>1 px at 96x144 scale); frames checked: columns {COLS}, all 4 directions")
