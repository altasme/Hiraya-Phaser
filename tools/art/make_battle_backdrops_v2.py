#!/usr/bin/env python3
"""Battle backdrops v2 (ART, 2026-12-25): cave and river built from the APPROVED painted forest backdrop (battle_bg__hab_forest_v0.png) and painted props from the world atlas (crystals, reeds). Zero credits.
Colour-graded crops/recolours + procedural rock ceiling/water band: closer to the painted forest than v1, still NOT new painted art. Run: OUT=<dir> python3 tools/art/make_battle_backdrops_v2.py"""
import os, json
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
A = ROOT + "/public/assets"; W, H = 1920, 1080; HZ = int(H * 0.47); rng = np.random.default_rng(2512)
forest = Image.open(A + "/environments/battle_bg__hab_forest_v0.png").convert("RGB")
atlas = Image.open(A + "/world/placeholder/world_ph__props_atlas.png").convert("RGBA"); FR = json.load(open(A + "/data/world_ph__art_layer_v2.json"))["props_atlas"]["frames"]
def prop(name, scale):
    f = FR[name]; im = atlas.crop((f["x"], f["y"], f["x"] + f["w"], f["y"] + f["h"])); im = im.resize((int(f["w"] * scale), int(f["h"] * scale)), Image.LANCZOS); return im, (f["anchor"][0] * scale, f["anchor"][1] * scale)
def lum(a): return (a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11) / 255.0
def gradient_map(img, stops):
    a = np.asarray(img, np.float32); l = lum(a); xs = [s[0] for s in stops]; out = np.zeros_like(a)
    for c in range(3): out[..., c] = np.interp(l, xs, [s[1][c] for s in stops])
    return out
def glow(arr, cx, cy, rx, ry, col, k):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); m = np.exp(-(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2) * 2.2) * k; arr += m[..., None] * np.array(col, np.float32)
def vignette(arr, k=.45):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); d = np.sqrt(((xx - W / 2) / (W * .62)) ** 2 + ((yy - H * .55) / (H * .75)) ** 2); arr *= (1 - k * np.clip(d - .35, 0, 1) ** 1.4)[..., None]
def paste(base, im, x, y):
    b = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).convert("RGBA"); b.alpha_composite(im, (int(x), int(y))); return np.asarray(b.convert("RGB"), np.float32)
def noise1d(n, cell, seed):
    r = np.random.default_rng(seed); g = r.random(n // cell + 3); return np.interp(np.arange(n) / cell, np.arange(len(g)), g)
def cave():
    g = gradient_map(forest, [(0, (10, 8, 24)), (.25, (30, 26, 58)), (.55, (70, 62, 108)), (.8, (112, 128, 150)), (1, (170, 214, 214))])
    img = g.copy()
    # rock ceiling: dark mass with a ragged lower edge and stalactites; the trees above fade into it, their trunks read as rock pillars
    edge = 150 + 90 * (noise1d(W, 160, 1) - .5) * 2 + 40 * (noise1d(W, 40, 2) - .5) * 2
    for k in range(30):
        cx = int(rng.uniform(0, W)); ln = rng.uniform(60, 220); wd = rng.uniform(22, 54)
        xs = np.arange(max(0, cx - int(wd)), min(W, cx + int(wd))); edge[xs] = np.maximum(edge[xs], 150 + ln * (1 - np.abs(xs - cx) / wd))
    ys = np.arange(H)[:, None]; mask = np.clip((edge[None, :] - ys) / 6.0, 0, 1)[..., None]
    rock = np.asarray(forest.filter(ImageFilter.GaussianBlur(5)), np.float32); rock = gradient_map(Image.fromarray(rock.astype(np.uint8)), [(0, (8, 6, 18)), (1, (46, 40, 74))])
    fade = np.clip((ys - 120) / 360.0, 0, 1)[..., None] * 0 + np.clip(1 - (ys - 150) / 330.0, 0, 1)[..., None]
    img = img * (1 - fade * .72) + rock * fade * .72; img = img * (1 - mask) + rock * mask
    glow(img, W * .5, HZ - 130, 520, 170, (80, 140, 190), .5)
    # painted crystal clusters standing on the horizon and in the corners
    for cx, name, sc, col in [(150, "cv_crystal_teal_L", 2.3, (60, 220, 190)), (360, "cv_crystal_violet_M", 1.8, (150, 100, 255)), (760, "cv_crystal_blue_M", 1.6, (80, 200, 255)), (1180, "cv_crystal_teal_M", 1.6, (70, 230, 190)), (1560, "cv_crystal_violet_L", 2.2, (150, 100, 255)), (1790, "cv_crystal_blue_L", 2.2, (80, 200, 255))]:
        im, an = prop(name, sc); y = HZ + rng.uniform(0, 20)
        if "violet" in name: bi, ba = prop("cv_boulder_M", sc * 1.15); img = paste(img, bi, cx - ba[0], y - ba[1] + 8)   # the violet frames have no rock base: stand them on a painted boulder
        glow(img, cx, y - im.height * .45, im.width * 1.5, im.height * .8, col, .55); img = paste(img, im, cx - an[0], y - an[1])
    glow(img, 400, HZ + 150, 560, 180, (60, 200, 180), .22); glow(img, 1500, HZ + 190, 600, 190, (140, 100, 240), .22)
    img[HZ:] *= .9; vignette(img, .5)
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
def river():
    g = gradient_map(forest, [(0, (14, 40, 52)), (.3, (40, 92, 98)), (.6, (88, 150, 140)), (.85, (150, 200, 180)), (1, (226, 240, 214))])
    img = .72 * g + .28 * np.asarray(forest, np.float32)             # keep the painted greens, push toward the river's blue-teal
    # painted water: the forest's own mist/ground texture stretched wide and graded blue, with long light streaks
    y0, y1 = HZ - 96, HZ + 22; band = np.asarray(forest.crop((0, int(H * .60), W, int(H * .60) + 220)).resize((W, y1 - y0), Image.LANCZOS), np.float32)
    band = gradient_map(Image.fromarray(band.astype(np.uint8)), [(0, (34, 92, 128)), (.5, (70, 142, 170)), (1, (160, 214, 226))])
    band = np.asarray(Image.fromarray(np.clip(band, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6)), np.float32)
    t = np.linspace(0, 1, y1 - y0)[:, None, None]; edge = np.clip(np.minimum(t, 1 - t) * 14, 0, 1)
    for _ in range(120): yy = int(rng.uniform(8, y1 - y0 - 8)); xx = int(rng.uniform(0, W)); L = int(rng.uniform(60, 220)); band[yy:yy + 2, xx:min(W, xx + L)] += 38
    img[y0:y1] = img[y0:y1] * (1 - edge) + band * edge
    glow(img, W * .5, HZ - 20, 700, 60, (200, 235, 245), .22)
    for cx, name, sc in [(70, "x_reeds_a", 2.0), (330, "x_reeds_c", 1.7), (1010, "x_reeds_b", 1.6), (1590, "x_reeds_a", 1.9), (1860, "x_reeds_c", 2.0)]:
        im, an = prop(name, sc); img = paste(img, im, cx - an[0], HZ + 24 - an[1] + rng.uniform(-6, 10))
    for cx, cy in [(560, HZ - 24), (1330, HZ - 10), (1740, HZ - 36), (900, HZ - 50)]:
        im, an = prop("x_lily", 1.8); img = paste(img, im, cx - an[0], cy - an[1])
    vignette(img, .32)
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
if __name__ == "__main__":
    out = os.environ.get("OUT", "backdrops_v2"); os.makedirs(out, exist_ok=True)
    cave().save(f"{out}/battle_bg__hab_cave_v0.png", optimize=True); river().save(f"{out}/battle_bg__hab_river_lake_v0.png", optimize=True); print("ok")
