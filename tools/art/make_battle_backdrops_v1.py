#!/usr/bin/env python3
"""Battle backdrops v1 for hab_cave and hab_river_lake (ART, 2026-12-25). PROCEDURAL INTERIM, zero credits, NOT painted art: layered gradients, value noise, silhouettes and additive glows.
Same format as battle_bg__hab_forest_v0.png: 1920x1080, horizon at 0.47 of the height (BACKDROP_HORIZON), open ground below it for the formation. Run: OUT=<dir> python3 tools/art/make_battle_backdrops_v1.py"""
import os, math
import numpy as np
from PIL import Image, ImageFilter
W, H = 1920, 1080; HZ = int(H * 0.47)
rng = np.random.default_rng(1225)
def noise(h, w, cell, seed_off=0):
    r = np.random.default_rng(1225 + seed_off + cell); g = r.random((h // cell + 3, w // cell + 3)).astype(np.float32)
    im = Image.fromarray((g * 255).astype(np.uint8)).resize((w + 2 * cell, h + 2 * cell), Image.BICUBIC); return np.asarray(im, dtype=np.float32)[:h, :w] / 255.0
def fbm(h, w, base=256, oct=5, off=0):
    a = np.zeros((h, w), np.float32); amp, tot, c = 1.0, 0.0, base
    for i in range(oct): a += amp * noise(h, w, max(2, c), off + i); tot += amp; amp *= .5; c //= 2
    return a / tot
def lerp(a, b, t): return a + (b - a) * t[..., None]
def vgrad(h, w, top, bot):
    t = np.linspace(0, 1, h, dtype=np.float32)[:, None].repeat(w, 1); return lerp(np.array(top, np.float32), np.array(bot, np.float32), t)
def glow(img, cx, cy, rx, ry, col, k=1.0):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); d = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2; m = np.exp(-d * 2.2) * k
    img += m[..., None] * np.array(col, np.float32)
def silhouette(h, w, y0, amp, base, off, col, img, fog=0.0, rough=3):
    prof = (fbm(1, w, base, rough, off)[0] - .5) * 2 * amp; ys = np.arange(h)[:, None]; mask = (ys > (y0 + prof)[None, :]).astype(np.float32)[..., None]
    c = np.array(col, np.float32); img[:] = img * (1 - mask) + (c * (1 - fog) + img * fog) * mask
def finish(img, vig=0.42):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); d = np.sqrt(((xx - W / 2) / (W * .62)) ** 2 + ((yy - H * .55) / (H * .75)) ** 2); img *= (1 - vig * np.clip(d - .35, 0, 1) ** 1.4)[..., None]
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).convert("RGB")
def cave():
    img = vgrad(H, W, (20, 16, 36), (44, 36, 66)).astype(np.float32)
    # back wall: three rock layers, lighter and bluer with distance
    n = fbm(H, W, 220, 5, 10); img += (n[..., None] - .5) * 26
    for i, (y0, a, col, fog) in enumerate([(HZ - 250, 90, (54, 46, 86), .35), (HZ - 150, 70, (42, 35, 70), .2), (HZ - 70, 40, (30, 25, 52), .0)]): silhouette(H, W, y0, a, 240 - i * 60, 30 + i, col, img, fog)
    # stalactites from the ceiling
    ys = np.arange(H)[:, None].astype(np.float32); xs = np.arange(W)[None, :].astype(np.float32); m = np.zeros((H, W), np.float32)
    for k in range(34):
        cx = rng.uniform(-40, W + 40); ln = rng.uniform(70, 330) * (1.2 if k % 4 == 0 else 1.0); wd = rng.uniform(26, 70); m = np.maximum(m, ((ys < ln * (1 - np.abs(xs - cx) / wd)) & (np.abs(xs - cx) < wd)).astype(np.float32))
    mm = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), np.float32)[..., None] / 255; img = img * (1 - mm) + np.array((22, 18, 36), np.float32) * mm
    # distant glowing gap + crystal clusters (the Hollow's teal and violet)
    glow(img, W * .5, HZ - 120, 420, 150, (70, 120, 150), .55)
    for cx, col in [(250, (60, 220, 190)), (1560, (150, 100, 255)), (820, (80, 200, 255)), (1250, (70, 230, 190)), (80, (150, 100, 255)), (1840, (60, 220, 190))]:
        glow(img, cx, HZ - 40, 230, 120, col, .55)
        for j in range(5):
            bx = cx + rng.uniform(-60, 60); hgt = rng.uniform(40, 120) * (1.4 if abs(cx - W / 2) > 700 else 1.0); by = HZ + rng.uniform(-10, 20)
            im = Image.fromarray(np.zeros((H, W, 3), np.uint8)); 
            from PIL import ImageDraw
            d = ImageDraw.Draw(im); lean = rng.uniform(-.25, .25); pts = [(bx - 13, by), (bx + 13, by), (bx + lean * hgt + 3, by - hgt), (bx + lean * hgt - 3, by - hgt)]
            body = tuple(int(c * .55) for c in col); d.polygon(pts, fill=body); d.polygon([(bx - 2, by), (bx + 13, by), (bx + lean * hgt + 3, by - hgt), (bx + lean * hgt, by - hgt)], fill=tuple(min(255, int(c * .9)) for c in col))
            a = np.asarray(im, np.float32); mk = (a.sum(2) > 0)[..., None]; img = np.where(mk, a, img)
    # floor: dark stone, lit by pools of crystal light, wet sheen
    fl = vgrad(H - HZ, W, (60, 52, 80), (30, 25, 44)).astype(np.float32); t = fbm(H - HZ, W, 160, 5, 40); fl += (t[..., None] - .5) * 36
    cr = fbm(H - HZ, W, 24, 3, 50); fl *= (1 - .18 * (cr[..., None] > .62))
    img[HZ:] = fl
    for cx, cy, col, rx in [(380, HZ + 120, (60, 200, 180), 520), (1540, HZ + 160, (140, 100, 240), 560), (960, HZ + 300, (70, 120, 170), 760)]: glow(img, cx, cy, rx, rx * .32, col, .30)
    # soft horizon blend, pebbles
    band = np.exp(-((np.arange(H) - HZ) / 38.0) ** 2)[:, None, None].astype(np.float32); img = img * (1 - .75 * band) + np.array((58, 50, 88), np.float32) * .75 * band
    for _ in range(260):
        px, py = rng.uniform(0, W), rng.uniform(HZ + 20, H); r = rng.uniform(2, 9) * (0.5 + (py - HZ) / (H - HZ)); yy, xx = int(py), int(px)
        y0, y1, x0, x1 = max(0, yy - int(r * .6)), min(H, yy + int(r * .6) + 1), max(0, xx - int(r)), min(W, xx + int(r) + 1); img[y0:y1, x0:x1] *= .72
    return finish(img, .5)
def river():
    img = vgrad(H, W, (150, 196, 200), (200, 224, 204)).astype(np.float32)
    n = fbm(H, W, 300, 4, 70); img += (n[..., None] - .5) * 18
    for i, (y0, a, col, fog) in enumerate([(HZ - 330, 110, (120, 168, 168), .55), (HZ - 220, 90, (92, 140, 140), .45), (HZ - 120, 70, (64, 110, 102), .30), (HZ - 56, 40, (46, 92, 76), .10)]): silhouette(H, W, y0, a, 200 - i * 30, 80 + i, col, img, fog, 4)
    # tree trunks and canopy blobs along the bank
    from PIL import ImageDraw
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for k in range(16):
        cx = rng.uniform(-30, W + 30); wd = rng.uniform(26, 60); top = rng.uniform(40, 220); d.rectangle([cx - wd / 2, top, cx + wd / 2, HZ + 10], fill=(52, 70, 56, 255))
        for j in range(5):
            ex, ey = cx + rng.uniform(-110, 110), top + rng.uniform(-110, 40); d.ellipse([ex - 90, ey - 70, ex + 90, ey + 70], fill=(70, 120, 84, 235))
    im = im.filter(ImageFilter.GaussianBlur(2.2)); a = np.asarray(im, np.float32); al = a[..., 3:4] / 255 * .92; img = img * (1 - al) + a[..., :3] * al
    # river behind the formation (the horizon band) with sun glints
    ry0, ry1 = HZ - 70, HZ + 8; band = vgrad(ry1 - ry0, W, (110, 168, 190), (70, 130, 160)).astype(np.float32); wv = fbm(ry1 - ry0, W, 90, 3, 90); band += (wv[..., None] - .5) * 30
    img[ry0:ry1] = band
    for _ in range(170): gx, gy = rng.uniform(0, W), rng.uniform(ry0 + 6, ry1 - 4); L = rng.uniform(16, 60); img[int(gy):int(gy) + 2, int(gx):int(min(W, gx + L))] += 80
    glow(img, W * .30, HZ - 260, 560, 300, (255, 240, 180), .45)
    # bank ground: wet earth and grass, pebbles, a darker shoreline
    fl = vgrad(H - HZ - 8, W, (104, 136, 82), (62, 92, 54)).astype(np.float32); t = fbm(H - HZ - 8, W, 140, 5, 110); fl += (t[..., None] - .5) * 40
    sand = fbm(H - HZ - 8, W, 260, 3, 120); mk = (sand > .56)[..., None]; fl = np.where(mk, fl * .8 + np.array((132, 124, 86), np.float32) * .2, fl)
    img[HZ + 8:] = fl
    sh = np.exp(-((np.arange(H) - (HZ + 8)) / 14.0) ** 2)[:, None, None].astype(np.float32); img *= (1 - .35 * sh)
    for _ in range(300):
        px, py = rng.uniform(0, W), rng.uniform(HZ + 30, H); r = rng.uniform(2, 8) * (0.5 + (py - HZ) / (H - HZ)); yy, xx = int(py), int(px)
        y0, y1, x0, x1 = max(0, yy - int(r * .55)), min(H, yy + int(r * .55) + 1), max(0, xx - int(r)), min(W, xx + int(r) + 1); img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * .7 + np.array((140, 140, 130), np.float32) * .3
    for sx in (90, 1830, 560, 1380):   # reeds at the water's edge
        for j in range(16):
            bx = sx + rng.uniform(-70, 70); by = HZ + rng.uniform(4, 40); hh = rng.uniform(60, 130)
            for k in range(int(hh)):
                yy = int(by - k); xx = int(bx + math.sin(k / 28.0 + j) * 5 * (k / hh))
                if 0 <= yy < H and 1 <= xx < W - 1: img[yy, xx - 1:xx + 2] = (58, 110, 62)
    return finish(img, .30)
if __name__ == "__main__":
    out = os.environ.get("OUT", "backdrops"); os.makedirs(out, exist_ok=True)
    cave().save(f"{out}/battle_bg__hab_cave_v0.png", optimize=True); river().save(f"{out}/battle_bg__hab_river_lake_v0.png", optimize=True); print("ok")
