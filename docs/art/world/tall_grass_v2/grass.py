"""Script-drawn tall grass (ART, original, free). Cells are 64 wide, seamless in x; tile occupies the bottom 64 px of the 148 px cell.
Back layer: tall blades (waist high) drawn behind the Tamer. Front layer: short blades (knee/shin) drawn in front. 3 sway frames."""
import math, random, os, sys
import numpy as np
from PIL import Image, ImageDraw
W, H, TILE_TOP = 64, 148, 84
SS = 4
def lerp(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
BASE = (52, 120, 62); MID = (66, 154, 68); TIP = (206, 238, 120)
def blade(d, x0, y0, h, lean, bw, sway, hue, shade):
    n = 14; pts = []
    for i in range(n + 1):
        t = i / n
        cx = x0 + lean * t ** 1.5 + sway * t ** 2
        cy = y0 - h * t
        w = bw / 2 * (1 - t) ** 0.7 + 0.15
        pts.append((cx, cy, w, t))
    for i in range(n):
        (x1, y1, w1, t1), (x2, y2, w2, t2) = pts[i], pts[i + 1]
        t = (t1 + t2) / 2
        c = lerp(BASE, MID, min(1, t / 0.30)) if t < 0.30 else lerp(MID, TIP, (t - 0.30) / 0.70)
        c = (c[0] + hue[0], c[1] + hue[1], c[2] + hue[2])
        L = tuple(int(max(0, min(255, v * shade * 1.08))) for v in c); R = tuple(int(max(0, min(255, v * shade * 0.80))) for v in c)
        d.polygon([(x1 * SS, y1 * SS), (x2 * SS, y2 * SS), (x2 * SS - 0 + 0, y2 * SS), ((x1) * SS, y1 * SS)], fill=L)
        d.polygon([((x1 - w1) * SS, y1 * SS), ((x2 - w2) * SS, y2 * SS), (x2 * SS, y2 * SS), (x1 * SS, y1 * SS)], fill=L + (255,))
        d.polygon([(x1 * SS, y1 * SS), (x2 * SS, y2 * SS), ((x2 + w2) * SS, y2 * SS), ((x1 + w1) * SS, y1 * SS)], fill=R + (255,))
def make_blades(seed, layer, edge=None):
    r = random.Random(seed); bl = []
    if layer == 'back':
        n = 120; ys = (TILE_TOP + 0, TILE_TOP + 50); hs = (50, 92); bws = (2.8, 4.0)
    else:
        n = 64; ys = (TILE_TOP + 30, TILE_TOP + 63); hs = (12, 52); bws = (2.8, 3.8)
    for i in range(n):
        x = r.uniform(0, W)
        if edge:
            f = x / 52.0 if edge == 'w' else (W - x) / 52.0
            if r.random() > max(0.0, min(1.0, f)) ** 1.3: continue
        y = r.uniform(*ys); h = r.uniform(*hs); lean = r.uniform(-9, 9) * (h / 60)
        bl.append(dict(x=x, y=y, h=h, lean=lean, bw=r.uniform(*bws), ph=2 * math.pi * x / W + r.uniform(-0.6, 0.6),
                       hue=(r.uniform(-8, 10), r.uniform(-10, 8), r.uniform(-8, 6)), shade=r.uniform(0.88, 1.08)))
    return sorted(bl, key=lambda b: b['y'])
def render(seed, layer, frame, edge=None):
    img = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(img, 'RGBA')
    for b in make_blades(seed, layer, edge):
        s = 4.0 * math.sin(b['ph'] + 2 * math.pi * frame / 3) * (b['h'] / 60)
        for dx in (-W, 0, W):
            blade(d, b['x'] + dx, b['y'], b['h'], b['lean'], b['bw'], s, b['hue'], b['shade'])
    out = img.resize((W, H), Image.LANCZOS)
    a = np.asarray(out).astype(np.float32)
    # thin dark outline: darken pixels on the alpha edge
    al = a[..., 3] / 255.0
    from scipy import ndimage as ndi
    edge = (al > 0.55) & (ndi.minimum_filter(al, size=3) < 0.35)
    a[..., :3] = np.where(edge[..., None], a[..., :3] * 0.72, a[..., :3])
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for v in range(2):
      for edge in (None, 'w', 'e'):
        for layer in ('back', 'front'):
            sheet = Image.new('RGBA', (W * 3, H), (0, 0, 0, 0))
            for f in range(3): sheet.alpha_composite(render(100 + v * 7 + (0 if layer == 'back' else 3), layer, f, edge), (f * W, 0))
            sheet.save(f'{out}/world_decal__tallgrass_v{v}{"_edge_" + edge if edge else ""}_{layer}.png')
    print('ok')
