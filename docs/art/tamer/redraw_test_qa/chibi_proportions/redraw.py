import os, sys, math
from PIL import Image, ImageDraw, ImageFilter, ImageChops
W = sys.argv[1]; ART = W + "/tools/art"
sk = open(ART + "/make_tamer_skinned_v6.py").read(); sk = sk[:sk.index("# ---------- recording canvas")]
g = {"__file__": ART + "/make_tamer_skinned_v6.py", "__name__": "sk"}; os.environ["SRC"] = W + "/docs/art/tamer/male_walk_test/pieces"; os.environ["OUT"] = "rd_out"; exec(sk, g)
ns, TXV = g["ns"], g["TXV"]; FW, FH, PX, PY, K = ns["FW"], ns["FH"], ns["PX"], ns["PY"], ns["K"]
OUT = (62, 36, 28, 255); SKIN = (226, 158, 111); TUNIC = (41, 98, 112); SHORT = (158, 124, 84); BOOT = (96, 57, 41); GLOVE = (102, 52, 38)
TOPKIND = "vest"; ROPE = (214, 160, 80); STRAP = (122, 74, 48); CREAM = (244, 232, 208)
S = (FW * K, FH * K)
def mask(): return Image.new("L", S, 0)
def k(p): return (p[0] * K, p[1] * K)
def tube(m, a, b, wa, wb):
    d = ImageDraw.Draw(m); dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1; nx, ny = -dy / L, dx / L
    d.polygon([k((a[0] + nx * wa / 2, a[1] + ny * wa / 2)), k((b[0] + nx * wb / 2, b[1] + ny * wb / 2)), k((b[0] - nx * wb / 2, b[1] - ny * wb / 2)), k((a[0] - nx * wa / 2, a[1] - ny * wa / 2))], fill=255)
    for p, w in ((a, wa), (b, wb)): d.ellipse([k((p[0] - w / 2, p[1] - w / 2)), k((p[0] + w / 2, p[1] + w / 2))], fill=255)
def poly(m, pts): ImageDraw.Draw(m).polygon([k(p) for p in pts], fill=255)
def ell(m, c, rx, ry): ImageDraw.Draw(m).ellipse([k((c[0] - rx, c[1] - ry)), k((c[0] + rx, c[1] + ry))], fill=255)
def dil(m, r): return m.filter(ImageFilter.MaxFilter(2 * r + 1))
def put(im, m, col, f=1.0, outline=True, shade=True):
    c = tuple(int(v * f) for v in col)
    if outline:
        o = Image.new("RGBA", S, (0, 0, 0, 0)); o.paste(OUT, (0, 0), dil(m, int(0.9 * K))); im.alpha_composite(o)
    l = Image.new("RGBA", S, (0, 0, 0, 0)); l.paste(c + (255,), (0, 0), m)
    if shade:   # light from the upper left: darken the lower right rim
        rim = ImageChops.subtract(m, ImageChops.offset(m, -int(2.2 * K), -int(1.6 * K)))
        l.paste(tuple(int(v * 0.82) for v in c) + (255,), (0, 0), rim)
    im.alpha_composite(l)
def detail(im, clip, pts, col, w):
    l = Image.new("RGBA", S, (0, 0, 0, 0)); ImageDraw.Draw(l).line([k(p) for p in pts], fill=col + (255,), width=int(w * K), joint="curve")
    if clip is not None: l.putalpha(ImageChops.multiply(l.getchannel("A"), clip))
    im.alpha_composite(l)
def boot(im, view, foot, ang, f):
    x, y = foot; m = mask()
    if view == "left":
        tube(m, (x + 0.2, y - 7), (x, y - 2.0), 10, 10); tube(m, (x + 0.5, y - 0.6), (x - 5.0, y - 0.1), 7.4, 6.2)
    else:
        tube(m, (x, y - 7), (x, y - 1), 10, 10.4); ell(m, (x, y - 1.0), 6.0, 3.8)
    if ang: m = m.rotate(ang, center=k((x, y - 4)), resample=Image.BICUBIC)
    put(im, m, BOOT, f)
    if ang == 0:
        if view == "down": detail(im, m, [(x - 4.6, y - 0.6), (x - 2, y - 2.6), (x + 2, y - 2.6), (x + 4.6, y - 0.6)], (66, 38, 28), 0.9)
        if view == "up": detail(im, m, [(x, y - 7), (x, y + 2)], (66, 38, 28), 0.9)
    detail(im, m, [(x - 8, y - 6.6), (x + 8, y - 6.6)], (146, 98, 70), 1.6) if ang == 0 else None
def head_on(im, view, cx, sy):
    vn = {"down": "down", "up": "up", "left": "left"}[view]; h = TXV[vn]["head"]; sc = 0.108
    a = h.getchannel("A").point(lambda v: 255 if v > 40 else 0); box = a.crop((0, h.height - 8, h.width, h.height)).getbbox(); ax = (box[0] + box[2]) / 2 / h.width if box else 0.5
    w, hh = h.width * sc, h.height * sc; t = h.resize((round(w * K), round(hh * K)), Image.LANCZOS)
    im.alpha_composite(t, (int(round((cx - ax * w) * K)), max(0, int(round((sy + (8.0 if view == "left" else 5.0) - hh) * K)))))
WIDE, HIPH = 1.14, 41.0
def chibi(view, P, legs, arms):
    LS = HIPH / ns["HI"]; XS = (0.78 if view == "left" else 1.28) / WIDE
    f = lambda q: (PX + (q[0] - PX) * XS, PY - (PY - q[1]) * LS if q[1] < PY - 12 else q[1] - 0.0)
    g = lambda q: (PX + (q[0] - PX) * XS, q[1] if q[1] > PY - 7 else PY - 4.7 - (PY - 4.7 - q[1]) * LS)
    legs = {n: (g(h), g(k_), g(ft)) for n, (h, k_, ft) in legs.items()}
    hy = PY - 4.7 - (PY - 4.7 - P["hip_y"]) * LS; sy = hy - 31
    if arms:
        out = {}
        for n, (sh, el, ha) in arms.items():
            o = (PX + (0.8 if n == "near" else -0.8), sy + 11.5)
            out[n] = (o, (o[0] + (el[0] - sh[0]) * 0.95, o[1] + (el[1] - sh[1]) * 0.95), (o[0] + (ha[0] - sh[0]) * 0.95, o[1] + (ha[1] - sh[1]) * 0.95))
        arms = out
    return dict(P, hip_y=hy), legs, arms
def render(view, P, legs, arms):
    P, legs, arms = chibi(view, P, legs, arms)
    im = Image.new("RGBA", S, (0, 0, 0, 0)); d = -1 if view == "left" else 1
    cx = PX + P["sway"]; hy = P["hip_y"]; sy = hy - 31; side = view == "left"
    order = ["far", "near"] if side else sorted(("near", "far"), key=lambda n: legs[n][2][1] * (1 if view == "down" else -1))
    lifted = {n: max(0.0, (PY - 4.7) - legs[n][2][1]) for n in order}
    def shade_of(n): return 0.84 if (side and n == "far") else (0.93 if (not side and lifted[n] > 1.5) else 1.0)
    def arm_front(n):
        s = 1 if n == "near" else -1; ph = (P["phi"] + (0.5 if n == "near" else 0.0)) % 1.0; fw = (math.cos(2 * math.pi * (P["phi"] + (0.0 if n == "far" else 0.5) - 0.06)) if "phi" in P else 0.0) * P.get("armgain", 1.0)
        g_ = fw * (1 if view == "down" else -1); dy = 1.5 * max(g_, 0) - 6.0 * max(-g_, 0); dx = -s * (3.2 * max(g_, 0) + 2.6 * max(-g_, 0))
        sh = (cx + s * 10.0, sy + 7.5); el = (cx + s * 16.0, sy + 17.5 + dy * 0.45); ha = (cx + s * 16.6 + dx, sy + 29.0 + dy); return sh, el, ha
    def draw_arm(sh, el, ha, f):
        m = mask(); tube(m, sh, el, 8.2, 7.0); tube(m, el, ha, 7.0, 6.0); put(im, m, SKIN, f)
        m = mask(); ux, uy = ha[0] - el[0], ha[1] - el[1]; L = math.hypot(ux, uy) or 1; ux /= L; uy /= L
        tube(m, (ha[0] - ux * 2.5, ha[1] - uy * 2.5), (ha[0] + ux * 2.6, ha[1] + uy * 2.6), 7.2, 8.0); put(im, m, GLOVE, f)
    if side: draw_arm(*arms["far"], 0.84)
    else:
        for n in ("far", "near"): draw_arm(*arm_front(n), 1.0)      # shoulders end up under the tunic
    for n in order:
        hip, knee, foot = legs[n]; f = shade_of(n)
        m = mask(); ank = (foot[0], foot[1] - 4)
        if side:
            calf = (knee[0] + (ank[0] - knee[0]) * 0.32 + 0.9, knee[1] + (ank[1] - knee[1]) * 0.32)
            tube(m, hip, knee, 12.0, 8.4); tube(m, knee, calf, 8.4, 10.0); tube(m, calf, ank, 10.0, 6.6)
        else: tube(m, hip, knee, 10.8, 9.2); tube(m, knee, ank, 9.2, 7.6)
        put(im, m, SKIN, f)
        w0 = (knee[0] + (ank[0] - knee[0]) * 0.08, knee[1] + (ank[1] - knee[1]) * 0.08); w1 = (knee[0] + (ank[0] - knee[0]) * 0.20, knee[1] + (ank[1] - knee[1]) * 0.20)
        wm = mask(); tube(wm, w0, w1, 8.8, 8.8); put(im, wm, CREAM, f)
        detail(im, wm, [((w0[0] + w1[0]) / 2 - 7, (w0[1] + w1[1]) / 2 + 0.6), ((w0[0] + w1[0]) / 2 + 7, (w0[1] + w1[1]) / 2 - 0.6)], (186, 164, 132), 0.9)
        ang = 0.0
        if side and "ang" in P: ang = P["ang"][n]
        elif side and lifted[n] > 0.3:
            th = math.degrees(math.atan2(foot[0] - knee[0], foot[1] - knee[1])); ang = max(-32.0, min(32.0, th * min(1.0, lifted[n] / 4.0)))
        if not side and "zz" in P:
            z_, up_ = P["zz"][n]; k_ = 1.0 + (0.11 if view == "down" else 0.0) * z_
            tmp = Image.new("RGBA", S, (0, 0, 0, 0)); boot(tmp, view, foot, 0, f * (1.0 + (0.07 if view == "down" else 0.0) * min(0.0, z_)))
            if False:
                m2 = mask(); ell(m2, (foot[0], foot[1] + 0.6), 4.6, 2.7); put(tmp, m2, (188, 134, 90), 1.0)
            box = (int((foot[0] - 14) * K), int((foot[1] - 14) * K), int((foot[0] + 14) * K), int((foot[1] + 12) * K))
            cr = tmp.crop(box); cr = cr.resize((round(cr.width * k_), round(cr.height * k_)), Image.LANCZOS)
            im.alpha_composite(cr, (int(foot[0] * K - (foot[0] * K - box[0]) * k_), int(foot[1] * K - (foot[1] * K - box[1]) * k_)))
        else: boot(im, view, foot, ang, f)
        def thigh(mm): tube(mm, (hip[0], hip[1]), (hip[0] + (knee[0] - hip[0]) * (0.54 if side else 0.56), hip[1] + (knee[1] - hip[1]) * (0.54 if side else 0.56)), 13.0, 12.2)
        if side and n == "far": m = mask(); thigh(m); put(im, m, SHORT, f)
    m = mask()   # one shorts shape: seat plus both thighs, so there is no seam
    half = 6.5 if side else 11.8
    poly(m, [(cx - half, hy - 5), (cx + half, hy - 5), (cx + half, hy + 3), (cx - half, hy + 3)])
    for n in (["near"] if side else order):
        hip, knee, foot = legs[n]; tube(m, hip, (hip[0] + (knee[0] - hip[0]) * (0.54 if side else 0.56), hip[1] + (knee[1] - hip[1]) * (0.54 if side else 0.56)), 13.0, 12.2)
    put(im, m, SHORT)
    if not side: detail(im, m, [(cx, hy + 3), (cx, hy + 14)], (104, 78, 52), 1.0)
    m = mask(); ell(m, (cx + (d * 1.0 if side else 0), sy + 1), 3.8, 5.0); put(im, m, SKIN, 0.92)
    t = mask()
    if side:
        x = cx + d * 0.4
        ell(t, (x + 0.6, sy + 9.5), 9.6, 8.5)
        poly(t, [(x - 9.0, sy + 9), (x + 10.2, sy + 9), (x + 8.6, sy + 21), (x + 10.4, hy + 5), (x - 10.4, hy + 5), (x - 8.8, sy + 21)])
    else:
        poly(t, [(cx - 8, sy + 0.5), (cx + 8, sy + 0.5), (cx + 14.2, sy + 4.5), (cx + 12.2, sy + 12), (cx + 11.4, sy + 22), (cx + 13.6, hy + 6 + 1.4 * P.get("zz", {}).get("near", (0, 0))[0]), (cx - 13.6, hy + 6 + 1.4 * P.get("zz", {}).get("far", (0, 0))[0]), (cx - 11.4, sy + 22), (cx - 12.2, sy + 12), (cx - 14.2, sy + 4.5)])
    put(im, t, TUNIC)
    by = hy - 5.0
    detail(im, t, [(cx - 18, by), (cx + 18, by)], ROPE, 3.0)
    if view == "down":
        m = mask(); poly(m, [(cx - 7, sy + 0.5), (cx, sy + 11), (cx + 7, sy + 0.5)]); put(im, m, CREAM, shade=False)
        m = mask(); poly(m, [(cx - 3.8, sy + 0.5), (cx, sy + 7), (cx + 3.8, sy + 0.5)]); put(im, m, SKIN, 0.92, shade=False)
        detail(im, t, [(cx - 10, sy + 3), (cx + 10, hy - 6)], STRAP, 3.0)
        detail(im, t, [(cx - 6.4, by), (cx - 8.2, by + 7.5)], ROPE, 2.0); detail(im, t, [(cx - 6.0, by), (cx - 4.6, by + 7.5)], ROPE, 2.0); m = mask(); ell(m, (cx - 6.2, by), 2.6, 2.4); put(im, m, ROPE)
        pouch = (cx + 11.0, hy - 2)
    elif view == "up":
        detail(im, t, [(cx - 8, sy + 1.6), (cx, sy + 3.2), (cx + 8, sy + 1.6)], CREAM, 2.6)
        detail(im, t, [(cx + 10, sy + 3), (cx - 10, hy - 6)], STRAP, 3.0); pouch = (cx - 11.0, hy - 2)
    else:
        pouch = (cx - d * 8.0, hy - 2)
    m = mask(); tube(m, (pouch[0], pouch[1] - 1.4), (pouch[0], pouch[1] + 1.4), 6.4, 6.8); put(im, m, STRAP)
    detail(im, m, [(pouch[0] - 4, pouch[1] - 1.6), (pouch[0] + 4, pouch[1] - 1.6)], (86, 50, 32), 1.0)
    if side:
        sh, el, ha = arms["near"]
        detail(im, t, [(cx - 4, sy + 7), (pouch[0] - 1, pouch[1] - 3)], STRAP, 2.6)
        detail(im, t, [(cx - 7.2, by + 0.5), (cx - 7.8, by + 7)], ROPE, 2.2); m = mask(); ell(m, (cx - 7.0, by), 2.4, 2.4); put(im, m, ROPE)
        m = mask(); ell(m, (sh[0] + 0.3, sh[1] + 0.6), 6.0, 6.0); put(im, m, TUNIC, 0.8, outline=False)
        draw_arm(sh, el, ha, 1.0)
    body = im.resize((round(im.width * WIDE), im.height), Image.LANCZOS)
    im = Image.new("RGBA", S, (0, 0, 0, 0)); ox = int(round(cx * K * (WIDE - 1)))
    im.alpha_composite(body.crop((ox, 0, ox + S[0], S[1])))
    head_on(im, view, cx + (d * P["lean"] if side else 0), sy)
    if side:
        hx = cx + d * P["lean"]
        m = mask(); poly(m, [(hx - 6.0, sy + 4.2), (hx - 1.0, sy + 4.6), (hx + 3.0, sy + 3.0), (hx + 6.2, sy + 2.6), (hx + 7.2, sy + 7.4), (hx + 2.0, sy + 8.4), (hx - 3.6, sy + 9.4)]); put(im, m, CREAM)
    return im.resize((FW, FH), Image.LANCZOS)
def lerp_tab(tab, p):
    n = len(tab); x = (p % 1.0) * n; i = int(x) % n; t = x - int(x); return tab[i] * (1 - t) + tab[(i + 1) % n] * t
ANG = [-14, 0, 0, 9, 22, 30, 8, -10]      # side boot: heel strike, flat, heel raise, toe off, swing
def leg_state(p):
    p %= 1.0
    if p < 0.5: return 1.0 - 4.0 * p, 0.0                      # planted: moves back at ground speed
    u = (p - 0.5) * 2; e = 0.5 - 0.5 * math.cos(math.pi * u); return -1.0 + 2.0 * (0.35 * u + 0.65 * e), math.sin(math.pi * u ** 0.85)
def ik2(h, f, L, d):
    dx, dy = f[0] - h[0], f[1] - h[1]; D = math.hypot(dx, dy) or 1
    if D >= 2 * L: return ((h[0] + f[0]) / 2, (h[1] + f[1]) / 2), f
    off = math.sqrt(L * L - D * D / 4); nx, ny = dy / D, -dx / D
    if (nx > 0) != (d > 0): nx, ny = -nx, -ny
    return ((h[0] + f[0]) / 2 + nx * off, (h[1] + f[1]) / 2 + ny * off), f
def polished(view, P):
    phi = P["phi"]; side = view == "left"; rise = 0.5 - 0.5 * math.cos(4 * math.pi * phi)      # 0 at contact, 1 at passing
    hy = PY - ns["HI"] + 1.6 - 2.6 * rise if side else PY - ns["HI"] + 1.0 - 2.4 * rise
    P = dict(P, hip_y=hy, bob=0.0, sway=0.0, sh_tilt=0.0, hip_tilt=0.0, ang={})
    legs, arms = {}, {}; cx = PX
    for n, off in (("near", 0.0), ("far", 0.5)):
        p = (phi + off) % 1.0; z, up = leg_state(p)
        if side:
            a = lerp_tab(ANG, p); heel = max(0.0, 5.5 * math.sin(math.radians(a))) if p < 0.55 else 0.0
            foot = (PX - 22.5 * z, PY - 5.7 - 7.5 * up - heel); hip = (cx + (0.6 if n == "near" else -0.6), hy)
            dx, dy = foot[0] - hip[0], foot[1] - hip[1]; D = math.hypot(dx, dy) or 1
            bend = 1.2 if p < 0.5 else 1.2 + 7.5 * math.sin(math.pi * min(1.0, (p - 0.5) * 2.1)) ** 1.0
            knee = ((hip[0] + foot[0]) / 2 - dy / D * bend, (hip[1] + foot[1]) / 2 + dx / D * bend); P["ang"][n] = a
        else:
            s_ = 1 if n == "near" else -1; v = 1 if view == "down" else -1
            foot = (cx + s_ * (7.2 - 0.8 * up), PY - 7.4 + v * (3.4 if v > 0 else 2.2) * z - (5.0 if v > 0 else 3.8) * up); hip = (cx + s_ * 6.2, hy); P.setdefault("zz", {})[n] = (v * z, up)
            knee = (cx + s_ * (6.2 + 0.5 * up), (hip[1] + foot[1]) / 2 - 1.2 * up)
        legs[n] = (hip, knee, foot)
    if side:
        sy = hy - 34
        for n, off in (("near", 0.0), ("far", 0.5)):
            c = math.cos(2 * math.pi * (phi + off - 0.06)); th = math.radians(-27.0 * c + 3); bend = math.radians(14 + 20 * max(0.0, -c))
            sh = (cx + (1.0 if n == "near" else -1.0), sy + 16.0); el = (sh[0] - 10.0 * math.sin(th), sh[1] + 10.0 * math.cos(th))
            arms[n] = (sh, el, (el[0] - 10.5 * math.sin(th + bend), el[1] + 10.5 * math.cos(th + bend)))
    return P, legs, arms
orig_build, Cv = ns["build"], ns["Cv"]
class Rec(Cv):
    def __init__(s): super().__init__(); s.caps = []
    def cap(s, a, b, w, fill, ow=1.1): s.caps.append((a, b, w, fill))
    def ell(s, *a, **kw): pass
    def poly(s, *a, **kw): pass
def build(view, P, extra):
    if view != "left" and P.get("armgain", 1.0) != 0.0 and "phi" in P:
        P2, legs, arms = polished(view, P); return render(view, P2, legs, arms), legs
    if view != "left":
        hs = [ns["hip_h"](i / 8.0) for i in range(8)]
        up = 0.0 if P.get("armgain", 1.0) == 0.0 else max(0.0, min(1.0, (ns["hip_h"](P["phi"]) - min(hs)) / (max(hs) - min(hs))))
        P = dict(P, sway=0.0, sh_tilt=0.0, hip_tilt=0.0, bob=0.0, hip_y=PY - ns["HI"] - up)
    rec = Rec(); ns["Cv"] = lambda: rec
    try: _, legs = orig_build(view, P, extra)
    finally: ns["Cv"] = Cv
    arms = {}
    if view == "left":
        for n, cl, sk_ in (("far", ns["CLOTH_FAR"], ns["SKIN_FAR"]), ("near", ns["CLOTH"], ns["SKIN"])):
            u = [c for c in rec.caps if c[3] == cl and c[2] == 8.0][0]; fo = [c for c in rec.caps if c[3] == sk_ and c[2] == 7.0 and c[0] == u[1]][0]
            sh, el, ha = u[0], u[1], fo[1]; dy_ = (P["hip_y"] - 34 - 0.4 * P["bob"] + 9.5) - sh[1]; dx_ = PX + P["sway"] + (0.8 if n == "near" else -0.8) - sh[0]
            arms[n] = tuple((q[0] + dx_, q[1] + dy_) for q in (sh, el, ha))
    return render(view, P, legs, arms), legs
ns["build"] = build
NW, NI = 8, 6; NC = NI + NW + 2; sheet = Image.new("RGBA", (FW * NC, FH * 4))
for r, v in enumerate(("down", "up", "left", "right")):
    s_ = "left" if v == "right" else v; w_, _ = ns["frames"](s_, "walk"); i_, _ = ns["frames"](s_, "idle")
    seq = i_ + w_ + [ns["special"](s_, "stop", {"tail": (0, 0), "pack": (0, 0)}), ns["special"](s_, "start", {"tail": (-0.6, 0.3), "pack": (0, 0.2)})]
    for c, im in enumerate(seq):
        if v == "right": im = im.transpose(Image.FLIP_LEFT_RIGHT)
        sheet.alpha_composite(im, (c * FW, r * FH))
sheet.save("redraw_sheet.png")
fr = []
for i in range(8):
    cv = Image.new("RGBA", (FW * 4, FH + 6), (126, 150, 112, 255))
    for j in range(4): cv.alpha_composite(sheet.crop(((NI + i) * FW, j * FH, (NI + i + 1) * FW, (j + 1) * FH)), (j * FW, 3))
    fr.append(cv.resize((cv.width * 3, cv.height * 3), Image.LANCZOS).convert("P", palette=Image.ADAPTIVE))
fr[0].save("redraw_walk.gif", save_all=True, append_images=fr[1:], duration=50, loop=0)
out = Image.new("RGBA", (FW * 4, FH * 3), (120, 150, 110, 255))
for r in range(3):
    for i, c in enumerate((0, 6, 8, 10)): out.alpha_composite(sheet.crop((c * FW, r * FH, (c + 1) * FW, (r + 1) * FH)), (i * FW, r * FH))
out.resize((out.width * 4, out.height * 4), Image.LANCZOS).save("redraw_still.png")
print("top rows", [min(sheet.crop((c*FW, r*FH, (c+1)*FW, (r+1)*FH)).getbbox()[1] for c in range(NC)) for r in range(4)], "sole", [max(sheet.crop((c*FW, r*FH, (c+1)*FW, (r+1)*FH)).getbbox()[3] for c in range(NC)) - 1 for r in range(4)])
