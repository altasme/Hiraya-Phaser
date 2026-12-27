import sys, math
from PIL import Image, ImageDraw, ImageFont
walk_p, run_p, out = sys.argv[1], sys.argv[2], sys.argv[3]
FW, FH = 96, 144; Z = 2; V = 230.4
walk = Image.open(walk_p).convert("RGBA"); run = Image.open(run_p).convert("RGBA")
try: F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 13)
except Exception: F = ImageFont.load_default()
def fr(sheet, row, i): c = 6 + (i % 8); return sheet.crop((c * FW, row * FH, (c + 1) * FW, (row + 1) * FH))
PW, PH = 128, 176
def panel(sheet, row, t, perc):
    im = Image.new("RGBA", (PW, PH), (108, 138, 98, 255)); d = ImageDraw.Draw(im); gy = 152   # frame y=128 ground => offset 24
    d.rectangle([0, gy, PW, PH], fill=(84, 112, 74, 255))
    dist = V * t
    if row in (2, 3):
        sgn = 1 if row == 2 else -1     # facing left: ground moves right
        for k in range(-2, 8):
            x = (k * 32 + sgn * dist) % (PW + 64) - 32; d.rectangle([x, gy, x + 3, gy + 8], fill=(60, 84, 54, 255))
    else:
        sgn = -1 if row == 0 else 1     # walking toward the camera: ground moves up
        for k in range(-2, 8):
            y = gy + 2 + ((k * 12 + sgn * dist * 0.4) % 24); d.rectangle([20, y, PW - 20, y + 1], fill=(60, 84, 54, 255))
    f = fr(sheet, row, int((dist / perc) % 1.0 * 8)); im.alpha_composite(f, ((PW - FW) // 2, gy - 128))
    return im
frames = []; N = 125
for n in range(N):
    t = n / 25.0
    sheet_im = Image.new("RGBA", (PW * 4, PH * 2 + 20), (20, 36, 40, 255)); d = ImageDraw.Draw(sheet_im)
    for ri, (sh, per, lab) in enumerate(((walk, 96.0, "TODAY: walk sped up to 3.6 tiles/s (2.4 cycles/s)"), (run, 128.0, "RUN cycle, same ground speed (1.8 cycles/s)"))):
        d.text((6, ri * (PH + 10) + 2), lab, fill=(255, 220, 120), font=F)
        for ci, row in enumerate((0, 1, 2, 3)): sheet_im.alpha_composite(panel(sh, row, t, per), (ci * PW, ri * (PH + 10) + 16))
    frames.append(sheet_im.resize((sheet_im.width * Z // 1, sheet_im.height * Z // 1), Image.NEAREST).convert("RGB").convert("P", palette=Image.ADAPTIVE, colors=64))
frames[0].save(out, save_all=True, append_images=frames[1:], duration=40, loop=0, optimize=True)
print(out, frames[0].size)
