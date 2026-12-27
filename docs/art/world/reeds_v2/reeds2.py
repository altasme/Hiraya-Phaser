"""River reeds v2 (ART, free): built from the game's existing PAINTED reed/cattail clump props (x_reeds_a/b/c in world_ph__props_atlas.png), scaled up and layered
into walk-through patches. Same cell format as grass v3: 64 x 204 px, tile top y=140, 3 sway frames, 16 neighbour masks, back/front layers."""
import math, random, os, sys
import numpy as np
from PIL import Image
W, H, TOP = 64, 204, 140
RW = '/tmp/claude-0/s/831887272466/scratchpad/rw/'
atl = Image.open(RW + 'public/assets/world/placeholder/world_ph__props_atlas.png').convert('RGBA')
import json
FR = json.load(open(RW + 'public/assets/data/world_ph__art_layer_v2.json'))['props_atlas']['frames']
SPR = {k: atl.crop((FR[k]['x'], FR[k]['y'], FR[k]['x'] + FR[k]['w'], FR[k]['y'] + FR[k]['h'])) for k in ('x_reeds_a', 'x_reeds_b', 'x_reeds_c')}
def clumps(seed, layer):
    r = random.Random(seed); T = []
    if layer == 'back': rows = [(4, 120, 136), (21, 118, 134), (38, 114, 130)]; sp = 30
    else: rows = [(36, 98, 108), (47, 96, 106), (58, 94, 104)]; sp = 26
    for ri, (yo, h0, h1) in enumerate(rows):
        cnt = int(round(W / sp)); off = (sp / 2) * (ri % 2)
        for k in range(cnt):
            T.append(dict(x=(k * W / cnt + off + r.uniform(-3, 3)) % W, yo=yo + r.uniform(-2, 2), h=r.uniform(h0, h1), spr=r.choice(list(SPR)),
                          flip=r.random() < 0.5, key=r.random(), j=r.uniform(0, 8), tint=r.uniform(0.92, 1.06)))
    return sorted(T, key=lambda t: t['yo'])
def fade(dist, j, R=26.0): return max(0.0, min(1.0, (dist - j) / R))
def sprite(t, hh, shear, frame_sway):
    s = SPR[t['spr']]; sc = hh / s.height; im = s.resize((max(1, int(s.width * sc)), int(hh)), Image.LANCZOS)
    if t['flip']: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    a = np.asarray(im).astype(np.float32); a[..., :3] *= t['tint']
    r_, g_, b_ = a[..., 0], a[..., 1], a[..., 2]; orange = np.clip((r_ - g_) / 90.0, 0, 1) * np.clip((g_ - b_) / 40.0, 0, 1)   # warm saturated pixels only
    lum = (r_ * .3 + g_ * .55 + b_ * .15)[..., None]; k = (orange * 0.55)[..., None]
    a[..., :3] = (a[..., :3] * (1 - k) + (lum * np.array([0.92, 0.74, 0.50])) * k) * (1 - 0.18 * k); im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
    k = frame_sway / hh   # x shift at the top = frame_sway px
    return im.transform(im.size, Image.AFFINE, (1, k, -k * (im.height - 6) * 0 + 0, 0, 1, 0), Image.BICUBIC) if False else shear_img(im, frame_sway)
def shear_img(im, amp):
    a = np.asarray(im); h, w = a.shape[:2]; out = np.zeros((h, w + 2 * int(abs(amp)) + 4, 4), np.uint8); pad = int(abs(amp)) + 2
    for y in range(h):
        u = (1 - y / max(1, h - 1)) ** 2; sh = amp * u; i = int(math.floor(sh)); f = sh - i
        row = a[y].astype(np.float32); line = np.zeros((out.shape[1], 4), np.float32)
        line[pad + i:pad + i + w] += row * (1 - f); line[pad + i + 1:pad + i + 1 + w] += row * f
        out[y] = np.clip(line, 0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGBA'), pad
def render(seed, layer, frame, mask):
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for t in clumps(seed, layer):
        f = 1.0
        if mask & 1: f *= fade(t['yo'] - 2, t['j'])
        if mask & 4: f *= fade(64 - t['yo'] - 2, t['j'])
        if mask & 8: f *= fade(t['x'], t['j'])
        if mask & 2: f *= fade(W - t['x'], t['j'])
        if t['key'] > f ** 0.8 or f <= 0.02: continue
        hh = t['h'] * (0.55 + 0.45 * f ** 0.6); sway = 3.2 * math.sin(2 * math.pi * t['x'] / W + 0.7 * t['yo'] / 20 + 2 * math.pi * frame / 3)
        sp, pad = sprite(t, hh, 0, sway)
        for dx in (-W, 0, W):
            if (dx == -W and mask & 8) or (dx == W and mask & 2): continue
            img.alpha_composite(sp, (int(t['x'] + dx - sp.width / 2), int(TOP + t['yo'] - sp.height + 6))) if -sp.width < t['x'] + dx < W + sp.width else None
    return img
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for v in range(2):
        for m in range(16):
            for layer in ('back', 'front'):
                sh = Image.new('RGBA', (W * 3, H), (0, 0, 0, 0))
                for f in range(3): sh.alpha_composite(render(700 + v * 13 + (0 if layer == 'back' else 3), layer, f, m), (f * W, 0))
                sh.save(f'{out}/world_decal__reeds3_v{v}_m{m:02d}_{layer}.png')
    print('ok')
