import sys, numpy as np
from PIL import Image
M = np.array([255, 0, 255], np.float32)
def key(src, dst):
    a = np.asarray(Image.open(src).convert("RGB"), np.float32)
    mg = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]                      # magenta-ness: high for background and for blended edge pixels
    al = np.clip(1 - (mg - 30) / 190, 0, 1)                                # alpha from magenta-ness (255 -> 0, <=30 -> 1)
    al = np.where(mg < 30, 1.0, al)
    sa = np.maximum(al, 1e-3)[..., None]
    col = np.clip((a - (1 - al)[..., None] * M) / sa, 0, 255)               # un-mix the magenta from partially transparent pixels
    spill = np.minimum(col[..., 0], col[..., 2]) - col[..., 1]; sp = np.clip(spill - 40, 0, None) * (al < 1)  # residual spill on soft edges only
    col[..., 0] -= sp * .6; col[..., 2] -= sp * .6
    from PIL import ImageFilter
    band = np.asarray(Image.fromarray(((al < .98) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.5)), np.float32)[..., None] / 255   # soft 3 px band around every edge
    g_ = col[..., 1]; cb = np.minimum(col[..., 2], g_ * .80 + 4); cr = np.minimum(col[..., 0], g_ * 1.45 + 14)               # clamp residual magenta (skin/hair/outline never have B>G)
    col[..., 2] = col[..., 2] * (1 - band[..., 0]) + cb * band[..., 0]; col[..., 0] = col[..., 0] * (1 - band[..., 0]) + cr * band[..., 0]
    im = Image.fromarray(np.dstack([np.clip(col, 0, 255), al * 255]).astype(np.uint8), "RGBA"); im.save(dst); return im
if __name__ == "__main__":
    im = key(sys.argv[1], sys.argv[2]); a = np.asarray(im)[..., 3]; print("transparent", (a < 10).mean().round(3), "opaque", (a > 245).mean().round(3), "partial", ((a >= 10) & (a <= 245)).mean().round(4))
