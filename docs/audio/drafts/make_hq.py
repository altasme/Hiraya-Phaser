#!/usr/bin/env python3
"""PH_ audio, high-quality pass (Hiraya - Audio). Same tunes and cue names, played by recorded instruments.
Sources: VSCO 2 Community Edition (CC0, https://github.com/sgossner/VSCO-2-CE), MuseScore General soundfont (MIT; guitar, bass,
piano, kit, choir, pad), filtered noise for whooshes and water. Usage: python3 make_hq.py /path/to/VSCO-2-CE  -> writes ./hq/."""
import glob, re, subprocess, sys, wave
from pathlib import Path
import numpy as np
import make_drafts as base
import make_modern as m
from make_drafts import SR, noise, env

VSCO = Path(sys.argv[1])
OUT = Path(__file__).resolve().parent / "hq"
m.SF2 = "/usr/share/sounds/sf2/MuseScore_General_Full.sf2"
rng = np.random.default_rng(5)
NOTE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
cache = {}


# ---------------- sample library ----------------
def read(path):
    if path not in cache:
        data = Path(path).read_bytes()
        pos, fmt, raw = 12, None, None
        while pos + 8 <= len(data):
            tag, size = data[pos:pos+4], int.from_bytes(data[pos+4:pos+8], "little")
            if tag == b"fmt ": fmt = data[pos+8:pos+8+size]
            if tag == b"data": raw = data[pos+8:pos+8+size]
            pos += 8 + size + (size & 1)
        kind, ch, sr = int.from_bytes(fmt[0:2], "little"), int.from_bytes(fmt[2:4], "little"), int.from_bytes(fmt[4:8], "little")
        bits = int.from_bytes(fmt[14:16], "little")
        if bits == 24:
            a = np.frombuffer(raw[:len(raw)//3*3], np.uint8).reshape(-1, 3).astype(np.int32)
            x = ((a[:, 0] << 8) | (a[:, 1] << 16) | (a[:, 2] << 24)) / 2147483648.0
        elif bits == 16: x = np.frombuffer(raw, "<i2") / 32768.0
        elif kind == 3 or kind == 0xFFFE and bits == 32: x = np.frombuffer(raw, "<f4").astype(float)
        else: x = np.frombuffer(raw, "<i4") / 2147483648.0
        x = x[:len(x)//ch*ch].reshape(-1, ch)
        x = np.column_stack([x[:, 0], x[:, min(1, ch-1)]])
        level = np.abs(x).max(axis=1)
        on = max(0, int(np.argmax(level > 0.04*level.max())) - int(0.003*sr))
        x = x[on:on + int(9*sr)]
        if sr != SR: x = resample(x, sr/SR)
        cache[path] = x
    return cache[path]


def resample(x, ratio):
    pos = np.arange(0, len(x)-1, ratio)
    return np.column_stack([np.interp(pos, np.arange(len(x)), x[:, c]) for c in (0, 1)])


def pcm(rel, ratio=1.0):
    x = read(str(VSCO/rel))
    return resample(x, ratio) if abs(ratio-1) > 1e-4 else x


def unit(x, secs=0.5):
    """Level by loudness of the first part, so instruments and layers balance."""
    return x / (np.sqrt(np.mean(x[:int(secs*SR)]**2)) + 1e-6) * 0.1


ZONES = {}


def zones(folder, offset=12):
    if folder not in ZONES:
        out = []
        for f in sorted(glob.glob(str(VSCO/folder/"*.wav"))):
            g = re.search(r"(?<![A-Za-z])([A-G])(#?)(\d)(?![a-z\d])", Path(f).name)
            if g: out.append((12*(int(g[3])+1) + NOTE[g[1]] + bool(g[2]) + offset, f))
        assert out, folder
        ZONES[folder] = out
    return ZONES[folder]


def sample(folder, note, vel, offset=12):
    z = zones(folder, offset)
    best = min(abs(p - note) for p, _ in z)
    near = sorted((f for p, f in z if abs(p - note) == best), key=lambda f: (re.findall(r"_(v\d|pp|p|mf|f|ff)(?=[_.])", f) or [""])[0])
    root = next(p for p, f in z if f == near[0])
    third = max(1, len(near)//3)
    pool = near[-third:] if vel > 100 else near[:third] if vel < 62 else near[third:-third] or near
    x = read(pool[int(rng.integers(len(pool)))])
    return resample(x, 2**((note-root)/12)) if note != root else x


S, B, W = "Strings/", "Brass/", "Woodwinds/"
# program -> (long folder, short folder, gain, release seconds)
INST = {
    73: (W+"Flute/susvib", W+"Flute/stac", 1.0, .15), 68: (W+"Oboe/Vib", W+"Oboe/Stacc", .9, .15),
    56: (B+"Trumpet/susvib", B+"Trumpet/stac", .95, .12), 60: (B+"F Horn/sus", B+"F Horn/stac", .9, .25),
    57: (B+"Tenor Trombone/sus", B+"Tenor Trombone/stac", .9, .2), 40: (S+"Solo Violin/Arco Vib", S+"Solo Violin/spic", .85, .15),
    43: (S+"Solo Contrabass/SusVib", S+"Solo Contrabass/Spic", 1.0, .25),
}


def pick_voice(program, note, short):
    if program in (48, 61, 44, 45, 81, 29):
        if program == 61:
            folder = B+"Trumpet/" if note >= 67 else B+"F Horn/" if note >= 55 else B+"Tenor Trombone/"
            return folder + ("stac" if short else "sus"), .75, .15, 12
        sec = "Cello Section/" if note < 55 else "Viola Section/" if note < 67 else "Violin Section/"
        cello, viola = sec.startswith("Cello"), sec.startswith("Viola")
        if program == 45: art = "pizzT" if cello else "pizz" if viola else "Pizz"
        elif program == 44: art = "trem" if cello or viola else "Trem"
        elif short or program == 29: art = "spic" if cello or viola else "Spic"
        else: art = "susvib" if cello or viola else "susVib"
        return S+sec+art, .8, .3, 12
    if program == 46: return S+"Harp", .9, .6, 0
    if program == 9: return "Percussion/Glock", .45, .8, 12
    if program == 47: return None
    if program in INST:
        long, stac, gain, rel = INST[program]
        return stac if short else long, gain, rel, 0 if "Solo Violin" in long else 12


def timpani(vel):
    files = sorted(glob.glob(str(VSCO/"Percussion/Timpani/Timpani*_Hit_v*.wav")))
    files = [f for f in files if ("_v4" in f or "_v3" in f) == (vel > 80)] or files
    return read(files[int(rng.integers(len(files)))])


def shape(x, dur, release, vel, gain):
    n = min(len(x), int((dur + release)*SR))
    y = unit(x)[:n] * gain * (vel/100)**1.5
    r = min(n, int(release*SR))
    y[-r:] *= np.linspace(1, 0, r)[:, None]**2
    a = min(n, int(0.004*SR))
    y[:a] *= np.linspace(0, 1, a)[:, None]
    return y


def put(buf, x, at, gain=1.0):
    i = int(at*SR)
    if i >= len(buf): return
    x = x[:len(buf)-i]
    buf[i:i+len(x)] += x*gain


def hall(x, secs, wet, pre=0.018):
    """Convolution reverb with a generated, decorrelated stereo tail."""
    n = int(secs*SR)
    size = 1 << int(np.ceil(np.log2(len(x)+n)))
    r = np.random.default_rng(99)
    out = x.copy()
    for c in (0, 1):
        t = np.arange(n)/SR
        ir = r.standard_normal(n)*np.exp(-6.9*t/secs)
        ir = np.convolve(ir, np.ones(5)/5, "same")
        ir[:int(pre*SR)] = 0
        ir /= np.sqrt(np.sum(ir**2))
        out[:, c] += wet*np.fft.irfft(np.fft.rfft(x[:, c], size)*np.fft.rfft(ir, size), size)[:len(x)]
    return out


class HQSong(m.Song):
    """Same interface as make_modern.Song: orchestral parts use recordings, the rest the soundfont."""
    room = (1.8, 0.22)

    def __init__(self, bpm):
        super().__init__(bpm)
        self.parts, self.sf = {}, m.Song.__mro__[0]
        self.sampled = []

    def part(self, program, vol=100, pan=64, reverb=50, drums=False):
        c = super().part(program, vol, pan, 0, drums)
        if not drums and (program == 47 or pick_voice(program, 60, False)):
            key = ("s", len(self.parts))
            self.parts[key] = (program, vol, pan)
            return key
        return c

    def note(self, c, beat, note, dur, vel=90):
        if isinstance(c, tuple): self.sampled.append((c, beat, note, dur, vel))
        else: super().note(c, beat, note, dur, vel)

    def render(self, seconds, loop=False):
        n, spb = int(round(seconds*SR)), 60/self.bpm
        room_s, wet = self.room
        buf = np.zeros((n + int((room_s+1.5)*SR), 2))
        soft = super().render(seconds + room_s + 1.5)
        buf[:len(soft)] += soft[:len(buf)]*0.9
        for key, beat, note, dur, vel in self.sampled:
            program, vol, pan = self.parts[key]
            d = dur*spb
            if program == 47: y = shape(timpani(vel), max(d, .8), .4, vel, .9)
            else:
                folder, gain, rel, off = pick_voice(program, note, d < 0.32)
                y = shape(sample(folder, note, vel, off), d, rel, vel, gain)
            p = (pan-64)/64
            y = y*np.array([min(1, 1-p*0.7), min(1, 1+p*0.7)])*(vol/100)
            put(buf, y, max(0, beat*spb + float(rng.uniform(-0.006, 0.006))), 0.75)
        buf = hall(buf, room_s, wet)
        out = buf[:n].copy()
        if loop:
            tail = buf[n:2*n]
            out[:len(tail)] += tail
        return out


m.Song = HQSong


def with_room(fn, secs, wet, *a):
    HQSong.room = (secs, wet)
    return fn(*a)


def original_battle():
    """The first modern battle theme (commit d8ec2ff), the second entry in the game's battle slot."""
    src = subprocess.run(["git", "show", "d8ec2ff:docs/audio/drafts/make_modern.py"], capture_output=True, text=True, check=True, cwd=OUT.parent).stdout
    code = src[src.index("def battle():"):src.index("def fanfare(")]
    space = dict(vars(m))
    exec(code, space)
    return space["battle"]()


# ---------------- effects from recordings ----------------
def perc(rel, vel=1.0, pitch=1.0, length=None, fade=0.08):
    x = pcm(rel, pitch)
    x = x/(np.abs(x).max()+1e-9)*vel
    if length:
        x = x[:int(length*SR)].copy()
        f = min(len(x), int(fade*SR))
        x[-f:] *= np.linspace(1, 0, f)[:, None]**2
    return x


def note(program, midi, dur, vel=95):
    if program == 47: return shape(timpani(vel), dur, .5, vel, 1)*2.5
    folder, gain, rel, off = pick_voice(program, midi, dur < 0.32)
    return shape(sample(folder, midi, vel, off), dur, rel, vel, gain)*2.5


def whoosh(d, lo, hi, peak=0.6):
    return np.column_stack([m.whoosh(d, lo, hi, peak), m.whoosh(d, lo, hi, peak)])


def thump(f0, f1, d, decay):
    x = base.tone(f0, f1, d, decay)
    return np.column_stack([x, x])


def lay(total, parts, room=0.8, wet=0.12):
    buf = np.zeros((int(total*SR), 2))
    for at, x, g in parts: put(buf, x, at, g)
    buf = hall(buf, room, wet, 0.008)
    f = int(min(0.12, total/3)*SR)
    buf[-f:] *= np.linspace(1, 0, f)[:, None]
    return buf


def seqn(program, notes, step, dur, vel=90, gain=1.0, at=0.0):
    return [(at+i*step, note(program, n, dur, vel), gain) for i, n in enumerate(notes)]


V, P = "VSCO 1 Percussion/", "Percussion/"


def files(pattern): return sorted(str(Path(f).relative_to(VSCO)) for f in glob.glob(str(VSCO/pattern)))


def one(pattern, i=0):
    f = files(pattern)
    assert f, pattern
    return f[i % len(f)]


def effects():
    wood = lambda i, p=1.0, v=1.0: perc(one(V+"varWood/wood_click*.wav", i), v, p, .18)
    clave = lambda p=1.0, v=1.0: perc(one(V+"varWood/claves_mf*.wav"), v, p, .2)
    tri = lambda i=0, v=.6, ln=.8: perc(one(P+"Triangle3-Hit_v*.wav", i), v, 1, ln, .4)
    crash = lambda v=.6, ln=1.4: perc(one(V+"varMetal/Cymbals/**/*crash1_mf*.wav") if files(V+"varMetal/Cymbals/**/*crash1_mf*.wav") else one(P+"*crash1_mf*.wav"), v, 1, ln, .7)
    bass = lambda v=1.0, p=1.0: perc(one(P+"BDrumNewhit_v6*.wav"), v, p, .9, .5)
    snare = lambda v=1.0, p=1.0: perc(one(P+"Snare2-HitSN_v7*.wav"), v, p, .35)
    conga = lambda v=1.0, p=1.0, i=0: perc(one(P+"Conga-HitN_v3*.wav", i), v, p, .3)
    anvil = lambda v=.6, p=1.0: perc(one(P+"Anvil_Hit1_v2*.wav"), v, p, .8, .4)
    brake = lambda v=.6, p=1.0: perc(one(P+"BrakeDrum1_Hammer_v2*.wav"), v, p, .7, .35)
    bells = lambda i=0, v=.5: perc(one(P+"BellTree_Stroke*.wav", i), v, 1, 1.4, .7)
    log = lambda v=1.0, p=1.0, hi=True: perc(one(P+f"LogDrum{'Hi' if hi else 'Lo'}_MedM_v2*.wav"), v, p, .35)
    e = {
        "ui_click": lay(.16, [(0, wood(0, 1.5, .8), 1)], .3, .08),
        "ui_confirm": lay(.55, seqn(9, [84, 91], .07, .25, 85, .7) + [(0, wood(0, 1.6, .25), 1)], .6, .15),
        "ui_cancel": lay(.5, seqn(9, [86, 79], .08, .2, 72, .55) + [(0, wood(1, .9, .3), 1)], .5, .12),
        "ui_open": lay(.8, seqn(46, [72, 76, 79, 84], .035, .4, 85, .9), .8, .18),
        "ui_close": lay(.7, seqn(46, [84, 79, 76, 72], .035, .3, 75, .8), .7, .15),
        "toast_ok": lay(1.0, seqn(9, [84, 88, 91], .08, .4, 80, .7), 1.0, .2),
        "toast_error": lay(.6, [(0, log(.9, .8, False), 1), (.17, log(.9, .72, False), 1)], .4, .1),
        "encounter": lay(2.3, seqn(44, [57, 60, 63, 66, 69, 72, 75, 78], .1, .2, 105, .55) + [(.45, whoosh(.45, 800, 10000, .98), .35)]
                         + [(.9, note(61, n, .9, 112), .55) for n in (57, 64, 69, 76)] + [(.9, note(47, 45, 1.0, 120), .7), (.9, bass(), .9), (.9, crash(.6), 1)], 1.6, .22),
        "card_play": lay(.45, [(0, whoosh(.17, 1500, 11000, .8), .55), (.13, clave(1.3, .55), 1)], .4, .1),
        "hit_light": lay(.4, [(0, snare(.55, 1.45), 1), (0, conga(.9, 1.15), 1), (0, thump(220, 90, .12, .03), .45)], .4, .1),
        "hit_heavy": lay(.9, [(0, bass(1.0, 1.25), 1), (0, snare(.7, .85), 1), (0, conga(.8, .6, 1), 1), (0, thump(130, 40, .4, .11), .7)], .9, .16),
        "hit_crit": lay(1.6, [(0, whoosh(.09, 2500, 12000), .3), (.08, bass(1.0, 1.1), 1), (.08, snare(.9, 1.0), 1), (.08, anvil(.35, .8), 1),
                              (.08, crash(.55, 1.0), 1), (.08, thump(160, 34, .55, .15), .8), (.19, conga(.6, .55), 1)], 1.3, .18),
        "guard": lay(1.2, [(0, brake(.8, 1.1), 1), (0, anvil(.3, 1.35), 1), (0, tri(1, .35), 1), (0, bass(.45, 1.5), 1)], 1.0, .18),
        "buff": lay(1.7, seqn(46, [60, 64, 67, 72, 76, 79, 84], .055, .6, 92, .8) + [(0, note(48, 64, .9, 72), .45), (0, note(48, 72, .9, 72), .45), (.3, bells(1, .4), 1)], 1.4, .25),
        "debuff": lay(1.5, [(0, note(57, 55, .2, 95), .7), (.18, note(57, 52, .2, 90), .7), (.36, note(57, 48, .7, 85), .7), (0, note(44, 46, .9, 90), .5),
                            (0, note(44, 49, .9, 90), .5), (0, perc(one(V+"varMetal/Cymbals/**/susp_FX_scrape_1.wav"), .18, .8, 1.0, .5), 1)], 1.2, .2),
        "heal": lay(2.6, seqn(46, [59, 62, 67, 71, 74, 79], .09, .9, 78, .7) + seqn(9, [83, 86, 91], .2, .5, 78, .55, .35)
                    + [(.1, note(73, 79, .9, 80), .45), (.1, note(48, 67, 1.4, 65), .4), (.1, note(48, 74, 1.4, 65), .4), (.8, bells(2, .25), 1)], 1.8, .3),
        "flee": lay(.8, [(i*.085, conga(.8 - i*.12, 1.3, i % 2), 1) for i in range(5)] + [(.2, whoosh(.35, 800, 8000, .5), .55)], .5, .12),
        "faint": lay(1.8, [(0, note(60, 62, .22, 92), .7), (.2, note(60, 58, .22, 88), .7), (.4, note(60, 53, .8, 82), .7), (.4, note(43, 41, .9, 90), .6),
                           (.85, bass(.55, .85), 1), (.85, conga(.4, .5), 1)], 1.4, .22),
        "capsule_throw": lay(.7, [(0, whoosh(.45, 700, 9000, .6), .75), (0, perc(one(V+"varWood/maraca_shake.wav"), .2, 1.3, .45, .2), 1)], .6, .12),
        "capsule_shake": lay(.6, [(0, log(.85, 1.25), 1), (0, clave(.8, .25), 1), (.17, log(.7, 1.05), 1), (.17, clave(.7, .2), 1)], .4, .1),
        "capsule_success": lay(3.0, [(0, clave(1.15, .9), 1), (0, tri(0, .5), 1)]
                               + [(at, note(56, n, d, 108), .65) for at, n, d in ((.35, 72, .14), (.52, 72, .14), (.69, 72, .14), (.86, 79, 1.0))]
                               + [(.86, note(61, n, 1.0, 92), .4) for n in (60, 67, 76)] + [(.86, note(47, 36+12, 1.0, 100), .5), (.86, crash(.4, 1.6), 1)]
                               + seqn(9, [84, 88, 91, 96], .09, .4, 85, .5, .9), 1.7, .25),
        "capsule_fail": lay(1.1, [(0, snare(.8, 1.2), 1), (0, crash(.35, .5), 1), (.08, note(45, 55, .15, 95), 1), (.24, note(45, 49, .3, 95), 1)], .8, .16),
        "levelup": lay(3.0, seqn(46, [55, 60, 64, 67, 72, 76, 79, 84], .045, .8, 85, .55) + [(.38, note(56, 76, .14, 100), .65), (.54, note(56, 79, .14, 100), .65), (.70, note(56, 84, 1.2, 112), .65)]
                       + [(.70, note(61, n, 1.2, 92), .45) for n in (60, 64, 72)] + [(.70, note(47, 48, 1.0, 110), .6), (.70, crash(.4, 1.8), 1), (.75, bells(0, .25), 1)], 1.8, .24),
        "gate_open": lay(3.6, [(i*.16, note(47, 41, .3, 55 + i*6), .5) for i in range(9)] + [(0, perc(one(P+"bassdrum_rub1*.wav") if files(P+"bassdrum_rub1*.wav") else one(V+"drums/**/*rub1*.wav"), .6, .8, 1.8, .6), 1)]
                         + [(1.5, bass(1.0, .8), 1), (1.5, brake(.5, .6), 1), (1.5, crash(.35, 2.0), 1)] + [(1.5, note(60, n, 1.4, 100), .55) for n in (60, 67)]
                         + [(1.5, note(57, 48, 1.4, 100), .55), (1.65, bells(3, .35), 1)], 2.0, .28),
        "amb_dummy": np.zeros((10, 2)),
    }
    del e["amb_dummy"]
    for kind in ("grass", "stone", "wood"):
        for v in range(4):
            j = 1 + .07*(v-1.5)
            if kind == "grass":
                grains = [(float(rng.uniform(0, .06)), np.column_stack([base.burst(.022, 2500*j, 9000, .006)]*2), .45) for _ in range(8)]
                grains += [(0, np.column_stack([base.burst(.12, 500, 2800*j, .03, .015)]*2), .6), (0, thump(110*j, 70, .06, .018), .25)]
            elif kind == "stone":
                grains = [(0, wood(v, .62*j, .35), 1), (0, np.column_stack([base.burst(.035, 1200*j, 7000, .007)]*2), .6), (0, thump(160*j, 80, .07, .016), .5),
                          (.025, np.column_stack([base.burst(.06, 2500, 8000, .02)]*2), .15)]
            else:
                grains = [(0, log(.55, .55*j, False)[:int(.14*SR)], 1), (0, thump(120*j, 85, .12, .03), .5), (.01, np.column_stack([base.burst(.04, 400, 2200, .01)]*2), .35)]
            e[f"step_{kind}_{v+1}"] = lay(.22, grains, .25, .07)
    return e


# ---------------- mastering ----------------
def encode(name, x, peak_db, lufs=None, loop=False, chain=None):
    x = x / (np.abs(x).max()+1e-9) * 10**(-6/20)
    raw = ["-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-"]
    if chain:                                   # loops are processed twice through so the seam matches
        data = np.vstack([x, x]) if loop else x
        r = subprocess.run(["ffmpeg", "-v", "error", *raw, "-af", chain, "-f", "f32le", "-ar", str(SR), "-"], input=data.astype("<f4").tobytes(), capture_output=True, check=True)
        y = np.frombuffer(r.stdout, "<f4").reshape(-1, 2).astype(float)
        x = y[len(x):2*len(x)] if loop else y[:len(x)]
    x = x / (np.abs(x).max()+1e-9) * 10**(peak_db/20)
    if lufs is not None:
        probe = subprocess.run(["ffmpeg", *raw, "-af", "ebur128", "-f", "null", "-"], input=x.astype("<f4").tobytes(), capture_output=True).stderr.decode()
        x = x * 10**((lufs - float(probe.rsplit("I:", 1)[1].split()[0]))/20)
        over = np.abs(x).max()
        if over > 0.89: x = np.tanh(x/0.89)*0.89
    subprocess.run(["ffmpeg", "-v", "error", "-y", *raw, "-c:a", "aac", "-b:a", "160k", str(OUT/f"PH_{name}.m4a")], input=x.astype("<f4").tobytes(), check=True)
    return x


MASTER = "highpass=f=30,bass=g=1.5:f=110,equalizer=f=350:t=q:w=1:g=-2,treble=g=2.5:f=7500,acompressor=threshold=0.12:ratio=2:attack=20:release=220"


def main():
    OUT.mkdir(exist_ok=True)
    fx = effects()
    for k, x in fx.items():
        step = k.startswith("step_")
        fx[k] = encode(k if step else f"sfx_{k}", x, -10 if step else -3, chain="highpass=f=45,treble=g=2:f=8000")
    amb = {}
    for name, f, secs in (("amb_plaza", base.amb_plaza, 1.2), ("amb_forest", base.amb_forest, 1.8), ("amb_water", base.amb_water, 1.0), ("amb_cave", base.amb_cave, 3.5)):
        a = np.column_stack([f(), f()])
        wet = hall(np.vstack([a, a]), secs, .5 if name == "amb_cave" else .3)[len(a):]
        amb[name] = encode(name, wet, -8, -26, loop=True, chain="highpass=f=50,treble=g=-4:f=6000")
    music = {
        "mus_plaza": with_room(m.plaza, 1.6, .2), "mus_wilds": with_room(m.wilds, 2.0, .24), "mus_cave": with_room(m.cave, 3.5, .4),
        "mus_battle_a": with_room(original_battle, 1.3, .15), "mus_battle_b": with_room(m.battle, 1.3, .15),
        "mus_victory": with_room(m.fanfare, 2.0, .25, 132, 4.2, True), "mus_defeat": with_room(m.fanfare, 2.2, .28, 84, 4.6, False),
    }
    for name, x in music.items():
        sting = name in ("mus_victory", "mus_defeat")
        music[name] = encode(name, x, -2, -15 if "battle" in name else -17, loop=not sting, chain=MASTER)

    def reel(name, mus, am, cues, d=24.0, surface=None):
        buf = np.zeros((int(d*SR), 2))
        for src, g in ((mus, .75), (am, .5)):
            if src is None: continue
            buf += np.tile(src, (int(np.ceil(len(buf)/len(src))), 1))[:len(buf)]*g
        for at, c in cues: put(buf, fx[c], at, .8)
        if surface:
            for i in range(16): put(buf, fx[f"step_{surface}_{i % 4+1}"], 5 + i*.375, .7)
        buf *= env(len(buf), .3, 1.5)[:, None]
        encode(name, buf, -1.5)

    reel("reel_1_plaza", music["mus_plaza"], amb["amb_plaza"], [(13, "ui_open"), (14.2, "ui_click"), (15, "ui_confirm"), (17.5, "heal")], surface="stone")
    reel("reel_2_forest", music["mus_wilds"], amb["amb_forest"], [(13, "encounter")], surface="grass")
    reel("reel_3_cave", music["mus_cave"], amb["amb_cave"], [(14, "gate_open")], surface="stone")
    reel("reel_4_battle", music["mus_battle_b"], None, [(2, "card_play"), (2.4, "hit_light"), (4.5, "card_play"), (4.9, "hit_crit"), (7, "guard"), (9, "debuff"), (11, "hit_heavy"),
         (13, "capsule_throw"), (13.7, "capsule_shake"), (14.6, "capsule_shake"), (15.5, "capsule_shake"), (16.4, "capsule_success"), (20, "levelup")])
    items, at = [], .3
    for c in ("ui_click ui_confirm ui_cancel ui_open ui_close toast_ok toast_error encounter card_play hit_light hit_heavy hit_crit guard buff debuff heal flee faint "
              "capsule_throw capsule_shake capsule_success capsule_fail levelup gate_open").split():
        items.append((at, c))
        at += len(fx[c])/SR + .35
    buf = np.zeros((int((at+.5)*SR), 2))
    for t, c in items: put(buf, fx[c], t)
    encode("reel_5_all_effects", buf, -1.5)
    print(", ".join(f"{int(t//60)}:{t % 60:04.1f} {c}" for t, c in items))


if __name__ == "__main__":
    main()
