import math
from PIL import Image, ImageDraw, ImageChops
import numpy as np
S = Image.open('side.png').convert('RGBA'); W, H = S.size
def pmask(pts):
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon(pts, fill=255); return m
def cut(m):
    o = S.copy(); o.putalpha(ImageChops.multiply(S.getchannel('A'), m)); return o
d = lambda x, y: (x / 2, 320 + y / 2)
head_m = pmask([(0, 0), (450, 0), (450, 379), (252, 379), (244, 356), (188, 356), (170, 372), (0, 372)])
arm_m = pmask([d(*p) for p in [(333,232),(350,203),(400,187),(450,202),(476,255),(470,320),(449,430),(450,505),(455,568),(496,632),(486,670),(460,674),(444,708),(392,728),(343,704),(322,645),(315,510),(326,500),(327,300)]])
torso_m = pmask([(0, 376), (185, 376), (255, 379), (330, 388), (330, 655), (296, 668), (300, 668), (130, 660), (100, 640), (100, 500), (150, 440)])
head, arm = cut(head_m), cut(arm_m)
# tunic behind the arm: copy each row from the cloth beside it
t = np.array(cut(torso_m)); am = np.array(arm_m.filter(__import__('PIL.ImageFilter').ImageFilter.MaxFilter(7))) > 0; src = np.array(S)
for y in range(376, 668):
    xs = np.where(am[y])[0]
    if not len(xs): continue
    left = 545 <= y <= 640
    for x in xs:
        if src[y, x, 3] < 30: continue
        if left and x < 190: ref = xs.min() - 5
        else: ref = xs.max() + 7
        t[y, x] = src[y, ref] if src[y, ref, 3] > 200 else (46, 90, 90, 255)
torso = Image.fromarray(t)
shorts = cut(pmask([(150, 652), (292, 652), (283, 726), (150, 718)]))
shin = cut(pmask([(160, 724), (262, 724), (250, 812), (148, 812)]))
boot = cut(pmask([(128, 793), (250, 793), (262, 835), (312, 860), (312, 938), (128, 938)]))
HIP, KNEE, ANK, SHO = (218, 668), (207, 742), (197, 806), (200, 437)
K = 8; k = 115 * K / 906.0; CW, CH = 96 * K, 144 * K
def rot(v, a):   # positive angle swings the lower end forward (+x)
    r = math.radians(a); return (v[0] * math.cos(r) + v[1] * math.sin(r), -v[0] * math.sin(r) + v[1] * math.cos(r))
def place(dst, piece, pivot, at, ang, shade=1.0):
    p = piece
    if shade != 1.0:
        r, g, b, a = p.split(); p = Image.merge('RGBA', [c.point(lambda v: int(v * shade)) for c in (r, g, b)] + [a])
    big = Image.new('RGBA', (W * 3, H * 2)); big.paste(p, (W, H // 2)); c = (pivot[0] + W, pivot[1] + H // 2)
    big = big.rotate(ang, center=c, resample=Image.BICUBIC)
    big = big.resize((round(big.width * k), round(big.height * k)), Image.LANCZOS)
    layer = Image.new('RGBA', (CW, CH)); layer.paste(big, (round(at[0] - c[0] * k), round(at[1] - c[1] * k))); dst.alpha_composite(layer)
def joints(th, bend):
    u = rot((KNEE[0] - HIP[0], KNEE[1] - HIP[1]), th); knee = (HIP[0] + u[0], HIP[1] + u[1])
    w = rot((ANK[0] - KNEE[0], ANK[1] - KNEE[1]), th - bend); return knee, (knee[0] + w[0], knee[1] + w[1])
def boot_low(ank, ang):
    return ank[1] + max(rot((x - ANK[0], 930 - ANK[1]), ang)[1] for x in (140, 195, 300))
THIGH = [36, 19, 0, -19, -33, -12, 17, 36]
BEND  = [2, 8, 3, 4, 14, 58, 52, 16]
FOOT  = [12, 0, 0, -4, -22, -34, -8, 10]
def frame(th, bn, ft, th2, bn2, ft2, arm_a, breathe=0):
    im = Image.new('RGBA', (CW, CH))
    n, f = joints(th, bn), joints(th2, bn2)
    drop = 930 - max(boot_low(n[1], ft), boot_low(f[1], ft2))          # stance sole stays on the baseline
    at = lambda p: (CW / 2 + (p[0] - HIP[0]) * k, 128 * K + (p[1] + drop - 930) * k)
    def leg(j, a, b, c, shade):
        knee, ank = j
        place(im, shin, KNEE, at(knee), a - b, shade)
        place(im, boot, ANK, at(ank), c, shade)
        place(im, shorts, HIP, at(HIP), a * 0.8, shade)
    place(im, arm, SHO, at(SHO), -arm_a, 0.72)
    leg(f, th2, bn2, ft2, 0.74); leg(n, th, bn, ft, 1.0)
    place(im, torso, HIP, at(HIP), 0)
    up = (SHO[0], SHO[1] + breathe)
    place(im, head, HIP, at((HIP[0], HIP[1] + 22 + breathe)), 0)
    place(im, arm, SHO, at(up), arm_a)
    return im.resize((96, 144), Image.LANCZOS)
idle = [frame(0, 0, 0, 0, 0, 0, 0, b) for b in (0, 0, 4, 7, 7, 3)]
walk = []
for i in range(8):
    j = (i + 4) % 8
    walk.append(frame(THIGH[i], BEND[i], FOOT[i], THIGH[j], BEND[j], FOOT[j], -28 * math.cos(2 * math.pi * i / 8)))
right = idle + walk + [frame(8, 4, 0, -8, 4, 0, -6), frame(12, 14, 0, -6, 4, 0, -10)]
base = Image.open('../fb/redraw_sheet.png').convert('RGBA'); sheet = base.copy()
sheet.paste((0, 0, 0, 0), (0, 288, 1536, 576))
for c, im in enumerate(right):
    sheet.alpha_composite(im.transpose(Image.FLIP_LEFT_RIGHT), (c * 96, 288)); sheet.alpha_composite(im, (c * 96, 432))
sheet.save('sheet.png')
al = sheet.getchannel('A').point(lambda v: 255 if v > 40 else 0)
for r in range(4):
    b = [al.crop((c * 96, r * 144, (c + 1) * 96, (r + 1) * 144)).getbbox() for c in range(16)]
    print('row', r, 'sole', sorted({x[3] - 1 for x in b}), 'height', min(x[3]-x[1] for x in b), max(x[3]-x[1] for x in b), 'x', min(x[0] for x in b), max(x[2] for x in b))
o = Image.new('RGBA', (96 * 5, 144), (127, 150, 112, 255))
for i, c in enumerate((0, 6, 8, 11, 12)): o.alpha_composite(sheet.crop((c * 96, 432, (c + 1) * 96, 576)), (i * 96, 0))
o.resize((o.width * 5, o.height * 5), Image.LANCZOS).save('check.png')
