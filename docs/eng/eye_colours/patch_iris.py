# ENG: port ART's male iris fix (art/tamer-options-v1 @2a4af87, round2/layers_male_iris_fix) to every male layer file the game loads, WITHOUT taking ART's other changes in that rest layer
# (their patched rest also carries a re-drawn hair/brow, which is not approved): only the ~30 iris pixels per frame are taken (rest -> neutral dark, eyes layer -> grey iris), nothing else.
import numpy as np, sys, json
from PIL import Image
P = sys.argv[1]; ART = sys.argv[2]; OUT = sys.argv[3]
D = P + '/public/assets/world/placeholder/'
L = lambda p: np.array(Image.open(p).convert('RGBA')).astype(np.int32)
def save(a, rel):
    import os; os.makedirs(os.path.dirname(OUT + '/' + rel), exist_ok=True); Image.fromarray(a.astype(np.uint8), 'RGBA').save(OUT + '/' + rel, optimize=True)
orr, oe = L(D + 'tamer_layers/male_rest_x2.png'), L(D + 'tamer_layers/male_eyes_ph_01_x2.png')
nr, ne = L(ART + '/male_rest_x2.png'), L(ART + '/male_eyes_ph_01_x2.png')
M = np.abs(oe - ne).sum(2) > 0
assert (np.abs(orr - nr).sum(2)[M] > 0).all() and (nr[M][:, :3] == nr[M][:, :1]).all(), 'iris pixels in the rest layer must become neutral'
assert M.sum() == 634
rest2, eyes2 = orr.copy(), oe.copy(); rest2[M] = nr[M]; eyes2[M] = ne[M]
box = lambda a: np.round(a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, 4).mean((1, 3))).astype(np.int32)
T = M.reshape(M.shape[0] // 2, 2, M.shape[1] // 2, 2).any((1, 3))   # touched 1x pixels (walk sheet)
log = {}
def patch1x(old_rest1, old_eyes1):
    r1, e1 = old_rest1.copy(), old_eyes1.copy(); r1[T] = box(rest2)[T]; e1[T] = box(eyes2)[T]; return r1, e1
# 1) walk x2
save(rest2, 'tamer_layers/male_rest_x2.png'); save(eyes2, 'tamer_layers/male_eyes_ph_01_x2.png')
# 2) walk 1x
w1r, w1e = L(D + 'tamer_layers/male_rest.png'), L(D + 'tamer_layers/male_eyes_ph_01.png')
p1r, p1e = patch1x(w1r, w1e); save(p1r, 'tamer_layers/male_rest.png'); save(p1e, 'tamer_layers/male_eyes_ph_01.png')
# 3) hair 2 (male side-swept hair): its own rest; the eye area must be identical to the main rest there
h2x2 = L(D + 'tamer_layers/hair2/male_rest_x2.png'); same = (np.abs(h2x2 - orr).sum(2)[M] == 0).mean(); log['hair2_x2_iris_same_as_main'] = float(same)
h2x2n = h2x2.copy(); h2x2n[M] = nr[M]; save(h2x2n, 'tamer_layers/hair2/male_rest_x2.png')
h21 = L(D + 'tamer_layers/hair2/male_rest.png'); h21n = h21.copy(); h21n[T] = box(h2x2n)[T]; save(h21n, 'tamer_layers/hair2/male_rest.png')
# 4) run sheet 1x: columns 0-5, 14, 15 equal the walk sheet; columns 6-13 are other poses: find the iris by shifting the walk template and scoring orange-ness
R = D + 'tamer_layers_run/'
r1r, r1e = L(R + 'male_rest.png'), L(R + 'male_eyes_ph_01.png'); h2r = L(R + 'hair2/male_rest.png')
FW, FH = 96, 144
def tpl(row):   # touched pixels of a walk frame (col 0), with their new values
    sl = (slice(row * FH, (row + 1) * FH), slice(0, FW)); ys, xs = np.nonzero(T[sl]); return ys, xs, p1r[sl][ys, xs], p1e[sl][ys, xs]
orangeish = lambda px: (px[..., 0] >= 45) & (px[..., 0] - px[..., 2] >= 25) & (px[..., 3] == 255)
nr_, ne_, nh_ = r1r.copy(), r1e.copy(), h2r.copy(); score = {}
for row in range(4):
    ys, xs, vr, ve = tpl(row)
    if len(ys) == 0: continue
    for col in range(16):
        sl = (slice(row * FH, (row + 1) * FH), slice(col * FW, (col + 1) * FW))
        if col in (0, 1, 2, 3, 4, 5, 14, 15):
            if not (np.abs(r1r[sl] - w1r[sl]).sum() == 0): log[f'WARN run col {col} row {row} differs from walk']= 1
            nr_[sl][ys, xs] = vr; ne_[sl][ys, xs] = ve; nh_[sl][ys, xs] = vr; continue
        best = None   # find this run frame's eye: the eye area (template box + 5 px) of the walk frame is searched in the run frame at every shift, smallest mean pixel difference wins (same sprite, shifted by the run bob)
        wf = w1r[row * FH:(row + 1) * FH, 0:FW]; y0, y1, x0, x1 = ys.min() - 5, ys.max() + 6, xs.min() - 5, xs.max() + 6; ref = wf[y0:y1, x0:x1]
        for dy in range(-12, 13):
            for dx in range(-8, 9):
                if y0 + dy < 0 or y1 + dy > FH or x0 + dx < 0 or x1 + dx > FW: continue
                d = np.abs(r1r[sl][y0 + dy:y1 + dy, x0 + dx:x1 + dx] - ref).mean()
                if best is None or d < best[0] - 1e-9 or (abs(d - best[0]) < 1e-9 and abs(dy) + abs(dx) < abs(best[1]) + abs(best[2])): best = (d, dy, dx)
        d, dy, dx = best; y, x = ys + dy, xs + dx
        best = (int(orangeish(r1r[sl][y, x]).sum()) if d < 12 else 0, dy, dx, round(float(d), 1))
        s, dy, dx, hd = best; score[f'{row},{col}'] = [int(s), len(ys), dy, dx, hd]
        if s > 0:
            y, x = ys + dy, xs + dx; nr_[sl][y, x] = vr; ne_[sl][y, x] = ve; nh_[sl][y, x] = vr
        else: log[f'SKIPPED run frame {row},{col}'] = [int(s), len(ys), hd]
save(nr_, 'tamer_layers_run/male_rest.png'); save(ne_, 'tamer_layers_run/male_eyes_ph_01.png'); save(nh_, 'tamer_layers_run/hair2/male_rest.png')
log['run_scores_[orange,template,dy,dx]'] = score
print(json.dumps({k: v for k, v in log.items() if k != 'run_scores_[orange,template,dy,dx]'})); print('run frames [orange hits, template px, dy, dx, head diff]:'); [print(' ', k, v) for k, v in score.items()]
