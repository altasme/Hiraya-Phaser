#!/usr/bin/env python3
"""Reference compositor for tamer_layers_v1 output.  rgb = rest + sum(layer_s * new_s / default_s), alpha = rest.alpha.
Usage as a module: compose(dir, {"skin": (r,g,b), "hair": ..., "eyes": ..., "top": ..., "pants": ..., "shoes": ...}) -> RGBA PIL image (missing slots stay default)."""
import json, numpy as np
from PIL import Image
PAL = {
 "skin": {"s1": (244, 206, 172), "s2": (238, 188, 146), "s3": (226, 158, 111), "s4": (196, 130, 90), "s5": (150, 98, 64), "s6": (104, 68, 46)},
 "hair": {"brown": None, "black": (44, 38, 40), "auburn": (128, 56, 34), "ginger": (190, 92, 40), "blond": (214, 176, 96), "grey": (150, 150, 156)},
 "eyes": {"brown": None, "blue": (40, 90, 170), "green": (50, 130, 70), "violet": (110, 70, 160)},
 "top": {"teal": None, "crimson": (168, 62, 54), "green": (60, 120, 70)},
 "pants": {"tan": None, "navy": (62, 70, 96), "charcoal": (70, 70, 76)},
 "shoes": {"brown": None, "slate": (52, 58, 74), "sand": (150, 110, 70)},
}
def compose(d, colours=None):
    meta = json.load(open(d + "/layers.json")); R = np.asarray(Image.open(d + "/rest.png")).astype(np.float32); rgb = R[..., :3].copy()
    for s in meta["slots"]:
        L = np.asarray(Image.open(f"{d}/layer_{s}.png")).astype(np.float32)[..., :3]; dflt = np.array(meta["default"][s], np.float32)
        new = np.array((colours or {}).get(s) or dflt, np.float32); rgb += L * (new / dflt)
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), R[..., 3]]).astype(np.uint8), "RGBA")

def compose_eng(d, gender, tints=None, suffix=""):
    """ENG package compositor: out.rgb = rest + sum(grey/255 * gain * tint), alpha = rest.alpha.  tints: {slot: '#RRGGBB' or (r,g,b)}; missing slots use default_tint."""
    man = json.load(open(f"{d}/{gender}_manifest{suffix}.json")); rest = np.asarray(Image.open(f"{d}/{man['rest']['file']}")).astype(np.float32); rgb = rest[..., :3].copy()
    def rgbof(c):
        if isinstance(c, str): c = c.lstrip("#"); return np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)], np.float32)
        return np.array(c, np.float32)
    for L in man["layers"]:
        g = np.asarray(Image.open(f"{d}/{L['file']}")).astype(np.float32)[..., :1] / 255.0
        rgb += g * L["gain"] * rgbof((tints or {}).get(L["slot"]) or L["default_tint"])
    return Image.fromarray(np.dstack([np.clip(np.rint(rgb), 0, 255), rest[..., 3]]).astype(np.uint8), "RGBA")
