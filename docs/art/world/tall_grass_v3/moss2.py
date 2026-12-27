"""Cave moss v2 (ART, script-drawn, original, free). Creeping moss that belongs to rock: 'edge' (grows out of a wall/rock-base line at the TOP edge of the image, tendrils fanning down),
'patch' (small irregular amoeba, low relief), 'crack' (thin branching vein). Muted deep green/teal, faint glow specks, soft edges. Flat decals, non-solid."""
import numpy as np, random, os, sys
from PIL import Image
from scipy import ndimage as ndi
def noise(rng, shape, sig, seed_amp=1.0):
    n = rng.standard_normal(shape); n = ndi.gaussian_filter(n, sig); n = (n - n.min()) / (n.max() - n.min() + 1e-6); return n
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
C0 = np.array([22, 52, 44.]); C1 = np.array([44, 104, 92.]); C2 = np.array([78, 138, 108.]); GL = np.array([150, 255, 232.])
def colourise(rng, alpha, shape, glow_n):
    h, w = shape; low = noise(rng, shape, 5); hi = noise(rng, shape, 1.1); lump = noise(rng, shape, 1.8)
    t = np.clip(0.36 + 0.30 * low + 0.18 * (hi - 0.5) + 0.12 * (lump - 0.5), 0, 1)
    tt = t[..., None]; rgb = np.where(tt < 0.5, C0 + (C1 - C0) * (tt / 0.5), C1 + (C2 - C1) * (np.clip(tt - 0.5, 0, 1) / 0.5))
    # light from upper-left: brighten where lump rises toward the upper-left
    gy, gx = np.gradient(lump); lit = np.clip(-(gx + gy) * 14, -0.25, 0.3); rgb = rgb * (1 + lit[..., None])
    # darker, desaturated rim so it sits in the rock
    rim = smooth(alpha, 0.0, 0.55); rgb = rgb * (0.70 + 0.22 * rim[..., None]); alpha = alpha * 0.93
    out = np.dstack([np.clip(rgb, 0, 255), alpha * 255])
    # faint glow specks: a few lit points + soft halo
    ys, xs = np.where(alpha > 0.8); gl = np.zeros(shape)
    if len(ys):
        for _ in range(glow_n):
            k = rng.integers(len(ys)); gl[ys[k], xs[k]] = 1.0
    halo = ndi.gaussian_filter(gl, 2.2) * 5.0; halo = np.clip(halo, 0, 0.45); core = ndi.maximum_filter(gl, size=2)
    for c in range(3): out[..., c] = np.where(core > 0, GL[c], out[..., c] + (GL[c] - out[..., c]) * halo * (alpha > 0.1))
    out[..., 3] = np.maximum(out[..., 3], np.where(core > 0, 235, halo * 150 * (alpha > 0.05)))
    im = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA')
    from PIL import ImageFilter
    return im.filter(ImageFilter.GaussianBlur(0.55))
def edge(seed, w=132, h=46):
    rng = np.random.default_rng(seed); yy, xx = np.mgrid[0:h, 0:w].astype(float)
    n = noise(rng, (h, w), 3.2); n2 = noise(rng, (h, w), 1.4); lenx = noise(rng, (1, w), 4)[0]; lenx = ndi.gaussian_filter(rng.standard_normal(w), 3.5); lenx = (lenx - lenx.min()) / (lenx.max() - lenx.min())
    reach = 7 + 30 * lenx ** 1.2                      # how far each column creeps out of the wall line
    d = yy / reach[None, :]
    env = np.clip(1 - d, 0, 1)
    v = env * (0.55 + 0.9 * n) + 0.25 * (n2 - 0.5) * env
    alpha = smooth(v, 0.30, 0.42) * smooth(xx, 0, 8) * smooth(w - xx, 0, 8)
    return colourise(rng, alpha, (h, w), 3)
def patch(seed, w=74, h=54):
    rng = np.random.default_rng(seed); yy, xx = np.mgrid[0:h, 0:w].astype(float)
    cx, cy = w / 2 + rng.uniform(-4, 4), h / 2 + rng.uniform(-3, 3); ang = rng.uniform(-0.5, 0.5)
    dx, dy = xx - cx, yy - cy; u = dx * np.cos(ang) + dy * np.sin(ang); v = -dx * np.sin(ang) + dy * np.cos(ang)
    th = np.arctan2(v, u); R = 1 + 0.35 * np.sin(2 * th + rng.uniform(0, 6)) + 0.22 * np.sin(3 * th + rng.uniform(0, 6)) + 0.12 * np.sin(5 * th + rng.uniform(0, 6))
    rr = np.sqrt((u / (w * 0.40)) ** 2 + (v / (h * 0.28)) ** 2) / np.clip(R, 0.5, 2)
    n = noise(rng, (h, w), 2.2); val = (1 - rr) + 0.45 * (n - 0.5)
    alpha = smooth(val, 0.02, 0.2) * (0.9 + 0.1 * n)
    return colourise(rng, alpha, (h, w), 2)
def crack(seed, w=124, h=42):
    rng = np.random.default_rng(seed); m = np.zeros((h, w))
    def walk(x, y, ang, steps, wd):
        for i in range(steps):
            ang += rng.normal(0, 0.35); x += np.cos(ang) * 1.6; y += np.sin(ang) * 1.0
            if not (2 < x < w - 2 and 2 < y < h - 2): return
            m[int(y), int(x)] = max(m[int(y), int(x)], wd)
            if rng.random() < 0.05: walk(x, y, ang + rng.choice([-1, 1]) * rng.uniform(0.5, 1.1), steps // 2, wd * 0.7)
    walk(3, h * rng.uniform(0.35, 0.65), rng.uniform(-0.15, 0.15), 130, 1.0)
    v = ndi.gaussian_filter(m, 1.5) * 4.0; n = noise(rng, (h, w), 1.8); v = v + 0.35 * (n - 0.5) * (v > 0.05)
    # clumps along the vein
    clump = ndi.gaussian_filter((rng.random((h, w)) > 0.985) * (v > 0.1), 3.0) * 20; v = v + clump
    alpha = smooth(v, 0.28, 0.45)
    return colourise(rng, alpha, (h, w), 2)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for i in range(5): edge(10 + i).save(f'{out}/world_decal__moss2_edge_{i}.png')
    for i in range(5): patch(30 + i).save(f'{out}/world_decal__moss2_patch_{i}.png')
    for i in range(3): crack(50 + i).save(f'{out}/world_decal__moss2_crack_{i}.png')
    print('ok')
