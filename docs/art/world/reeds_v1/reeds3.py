"""Tall grass v3 (ART, script-drawn, original, free). Chunky V-shaped tufts in offset rows, back/front layers, 3 sway frames,
16 neighbour-mask variants (N=1,E=2,S=4,W=8 = side has NO grass neighbour) so patches get irregular tapered edges and corners.
Cells 64 wide x 148 high; tile occupies the bottom 64 px (tile top y=84). Variant is chosen per tile ROW so wrap-around tufts line up across tiles."""
import math, random, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
W, H, TOP, SS = 64, 204, 140, 4
BASE = (58, 70, 40); MID = (102, 126, 62); TIP = (190, 196, 114)
def lerp(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
def col(t, hue, shade):
    c = lerp(BASE, MID, t / 0.38) if t < 0.38 else lerp(MID, TIP, ((t - 0.38) / 0.62) ** 0.9)
    return tuple(int(max(0, min(255, (c[i] + hue[i]) * shade))) for i in range(3))
import json
def _load_tufts():
    RW = '/tmp/claude-0/s/831887272466/scratchpad/rw/'
    fr = json.load(open(RW + 'public/assets/data/world_ph__art_layer_v2.json'))['props_atlas']['frames']
    atl = Image.open(RW + 'public/assets/world/placeholder/world_ph__props_atlas.png').convert('RGBA'); L = []
    for k in ('x_tuft_a', 'x_tuft_b'):
        f = fr[k]; im = atl.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h'])); a = np.asarray(im).astype(np.float32); h = a.shape[0]
        rr, gg, bb = a[..., 0], a[..., 1], a[..., 2]
        a[..., 3] = np.where((np.arange(h)[:, None] > h * 0.6) & (rr > gg - 4), 0, a[..., 3])   # drop the pink dirt rim at the base
        a[..., 0] = np.minimum(a[..., 0], a[..., 1] * 0.95)   # kill orange seed tips
        for c, m in enumerate((0.8, 0.84, 0.62)): a[..., c] = np.clip(a[..., c] * m, 0, 255)
        L.append(Image.fromarray(a.astype(np.uint8), 'RGBA'))
    return L
TUFTS = _load_tufts()
def blade(d, x0, y0, h, tipdx, bw, sway, hue, shade):
    n = 12; P = []
    for i in range(n + 1):
        t = i / n
        P.append((x0 + tipdx * t ** 1.6 + sway * t ** 2, y0 - h * t, (bw / 2 * (1 - t) ** 0.65 + 0.2) * min(1.0, 0.03 + t / 0.45), t))
    for i in range(n):
        (x1, y1, w1, t1), (x2, y2, w2, t2) = P[i], P[i + 1]; t = (t1 + t2) / 2
        c = col(t, hue, shade); Lc = tuple(min(255, int(v * 1.10)) for v in c); Rc = tuple(int(v * 0.76) for v in c)
        d.polygon([((x1 - w1) * SS, y1 * SS), ((x2 - w2) * SS, y2 * SS), (x2 * SS, y2 * SS), (x1 * SS, y1 * SS)], fill=Lc + (255,))
        d.polygon([(x1 * SS, y1 * SS), (x2 * SS, y2 * SS), ((x2 + w2) * SS, y2 * SS), ((x1 + w1) * SS, y1 * SS)], fill=Rc + (255,))
def cattail(d, x0, y0, h, sway):
    n = 10; P = [(x0 + sway * (i / n) ** 2 + 1.5 * (i / n) ** 1.5, y0 - h * i / n) for i in range(n + 1)]
    for i in range(n):
        wd = max(1, int((0.25 + 1.65 * min(1.0, (i + 1) / 5.0)) * SS)); d.line([(P[i][0] * SS, P[i][1] * SS), (P[i + 1][0] * SS, P[i + 1][1] * SS)], fill=(92, 98, 52, 255), width=wd)
    cx, cy = P[-1]; hl = 15; hw = 3.4
    for k in range(12):
        t = k / 11; yy = cy + hl * t * 0.15 - hl * (1 - t) * 0.95 + 0; w = hw * math.sin(math.pi * (0.12 + 0.76 * t))
        c = (int(70 + 36 * (1 - t)), int(42 + 20 * (1 - t)), int(26 + 10 * (1 - t)))
        d.ellipse([(cx - w) * SS, (cy - hl * (1 - t) * 0.95 - 1.2) * SS, (cx + w) * SS, (cy - hl * (1 - t) * 0.95 + 1.8) * SS], fill=c + (255,))
    d.ellipse([(cx - hw * 0.55) * SS, (cy - hl - 3.2) * SS, (cx + hw * 0.55) * SS, (cy - hl + 0.2) * SS], fill=(150, 134, 80, 255))
def tufts(seed, layer):
    r = random.Random(seed); T = []
    if layer == 'back': rows = [(4, 104, 134, 4), (21, 108, 138, 4), (38, 104, 134, 4)]; sp = 16
    else: rows = [(36, 86, 106, 5), (47, 84, 104, 5), (58, 82, 102, 5)]; sp = 11
    for ri, (yo, h0, h1, _) in enumerate(rows):
        cnt = int(round(W / sp)); off = (sp / 2) * (ri % 2)
        for k in range(cnt):
            x = (k * W / cnt + off + r.uniform(-2.5, 2.5)) % W
            T.append(dict(x=x, yo=yo + r.uniform(-2, 2), h=r.uniform(h0, h1), nb=r.randint(8, 11), spread=r.uniform(8, 14),
                          hue=(r.uniform(-8, 10), r.uniform(-8, 8), r.uniform(-6, 6)), shade=r.uniform(0.9, 1.06), key=r.random(), j=r.uniform(0, 8), cat=r.random() < (0.045 if layer == "back" else 0.02), ch=r.uniform(8, 16)))
    return sorted(T, key=lambda t: t['yo'])
def fade(dist, j, R=26.0): return max(0.0, min(1.0, (dist - j) / R))
def render(seed, layer, frame, mask):
    img = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(img, 'RGBA')
    for t in tufts(seed, layer):
        f = 1.0
        if mask & 1: f *= fade(t['yo'] - 2, t['j'])
        if mask & 4: f *= fade(64 - t['yo'] - 2, t['j'])
        if mask & 8: f *= fade(t['x'], t['j'])
        if mask & 2: f *= fade(W - t['x'], t['j'])
        if t['key'] > f ** 0.8 or f <= 0.02: continue
        hh = t['h'] * (0.55 + 0.45 * f ** 0.6); base_y = TOP + t['yo']
        rr = random.Random(int(t['x'] * 100 + t['yo'] * 10)); n = t['nb']
        bl = []
        for j in range(n):
            fr = (j - (n - 1) / 2) / ((n - 1) / 2)
            bl.append(dict(fr=fr, h=hh * (1 - 0.38 * abs(fr) ** 1.2) * rr.uniform(0.9, 1.08), tip=fr * t['spread'] * (hh / 90) + rr.uniform(-1.5, 1.5), dy=rr.uniform(-32.0, 3.0), bw=rr.uniform(4.2, 5.8)))
        for b in sorted(bl, key=lambda b: -abs(b['fr'])):
            s = 3.6 * math.sin(2 * math.pi * t['x'] / W + 0.7 * t['yo'] / 20 + 2 * math.pi * frame / 3) * (b['h'] / 100)
            for dx in (-W, 0, W):
                if (dx == -W and mask & 8) or (dx == W and mask & 2): continue
                blade(d, t['x'] + dx + b['fr'] * 3.0, base_y + b['dy'], b['h'] + b['dy'], b['tip'], b['bw'], s, t['hue'], t['shade'])
        if t['cat']:
            sh = 3.0 * math.sin(2 * math.pi * t['x'] / W + 0.7 * t['yo'] / 20 + 2 * math.pi * frame / 3)
            top = min(hh * 1.04 + t['ch'] * 0.0, 108 if layer == 'front' else 150)
            for dx in (-W, 0, W):
                if (dx == -W and mask & 8) or (dx == W and mask & 2): continue
                cattail(d, t['x'] + dx + 1.5, base_y, top, sh)
    out = img.resize((W, H), Image.LANCZOS)
    if layer == 'front' and mask & 4:
        gr = random.Random(seed + 77); n_t = 5
        for k in range(n_t):
            sp = TUFTS[gr.randrange(len(TUFTS))].copy()
            sc = gr.uniform(0.7, 1.15); sp = sp.resize((max(8, int(sp.width * sc)), max(8, int(sp.height * sc))), Image.LANCZOS)
            if gr.random() < 0.5: sp = sp.transpose(Image.FLIP_LEFT_RIGHT)
            gx = (k * W / n_t + gr.uniform(-9, 9)) % W; gy = TOP + 60 + gr.uniform(-2, 9)
            for dx in (-W, 0, W):
                if (dx == -W and mask & 8) or (dx == W and mask & 2): continue
                out.alpha_composite(sp, (int(gx + dx - sp.width / 2), int(gy - sp.height * 0.84)))
    a = np.asarray(out).astype(np.float32)
    al = a[..., 3] / 255.0
    edge = (al > 0.55) & (ndi.minimum_filter(al, size=3) < 0.35); a[..., :3] = np.where(edge[..., None], a[..., :3] * 0.68, a[..., :3])
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for v in range(2):
        for m in range(16):
            for layer in ('back', 'front'):
                sh = Image.new('RGBA', (W * 3, H), (0, 0, 0, 0))
                for f in range(3): sh.alpha_composite(render(500 + v * 11 + (0 if layer == 'back' else 3), layer, f, m), (f * W, 0))
                sh.save(f'{out}/world_decal__reeds3_v{v}_m{m:02d}_{layer}.png')
    print('ok')
