#!/usr/bin/env python3
"""PH_ audio drafts for Director review (Hiraya - Audio). Original, synthesised from code: no third-party samples.
Run from any folder: python3 make_drafts.py  -> writes .m4a files next to this script (needs numpy and ffmpeg)."""
import subprocess
from pathlib import Path
import numpy as np

SR = 44100
OUT = Path(__file__).resolve().parent
rng = np.random.default_rng(7)


def t(d): return np.arange(int(d * SR)) / SR
def hz(midi): return 440.0 * 2 ** ((midi - 69) / 12)


def env(n, a=0.005, r=0.05, decay=0.0):
    """Attack / release ramps with optional exponential decay (decay = time constant in s)."""
    e = np.ones(n)
    na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    if na: e[:na] *= np.linspace(0, 1, na)
    if decay: e *= np.exp(-np.arange(n) / SR / decay)
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e


def noise(d, lo=20, hi=16000, soft=0.3):
    """Band-limited noise made in the frequency domain, so it repeats without a seam."""
    n = int(d * SR)
    f = np.fft.rfftfreq(n, 1 / SR)
    g = 1 / (1 + np.exp(-(f - lo) / (lo * soft + 1))) / (1 + np.exp((f - hi) / (hi * soft + 1)))
    x = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * g, n)
    return x / (np.abs(x).max() + 1e-9)


def sweep(f0, f1, d, shape="sine"):
    f = f0 * (f1 / f0) ** (t(d) / d)
    p = 2 * np.pi * np.cumsum(f) / SR
    if shape == "tri": return 2 / np.pi * np.arcsin(np.sin(p))
    return np.sin(p)


def add(buf, x, at, gain=1.0):
    """Mix x into buf at time `at`, wrapping past the end so loops stay seamless."""
    i = int(at * SR) % len(buf)
    idx = (i + np.arange(len(x))) % len(buf)
    np.add.at(buf, idx, x * gain)


def seq(total, events):
    """One-shot: events = [(time, signal, gain)]."""
    buf = np.zeros(int(total * SR))
    for at, x, g in events:
        i = int(at * SR)
        x = x[: len(buf) - i]
        buf[i:i + len(x)] += x * g
    return buf


def echo(x, delay, fb, taps=5, wrap=True):
    y = x.copy()
    for k in range(1, taps + 1):
        s = int(k * delay * SR)
        if wrap: y += np.roll(x, s) * fb ** k
        else: y[s:] += x[:-s] * fb ** k
    return y


# ---------------- instruments ----------------
def bell(m, d=0.9):
    f, x = hz(m), t(d)
    y = np.sin(2*np.pi*f*x) + 0.4*np.sin(2*np.pi*2*f*x)*np.exp(-x/0.15) + 0.2*np.sin(2*np.pi*3.01*f*x)*np.exp(-x/0.08)
    return y * env(len(x), 0.003, 0.08, d / 3)


def pluck(m, d=0.6):
    f, x = hz(m), t(d)
    y = sum(np.sin(2*np.pi*f*k*x) / k**1.6 * np.exp(-x*k/(d*0.6)) for k in range(1, 7))
    return y * env(len(x), 0.004, 0.05)


def flute(m, d):
    f, x = hz(m), t(d)
    vib = 0.004 * np.sin(2*np.pi*5*x) * np.clip(x / 0.3, 0, 1)
    p = 2*np.pi*f*(x + vib / (2*np.pi*5))
    return (np.sin(p) + 0.18*np.sin(2*p) + 0.06*np.sin(3*p)) * env(len(x), 0.07, 0.18)


def pad(notes, d):
    x = t(d)
    y = sum(np.sin(2*np.pi*hz(m)*(1+dt)*x) + 0.25*np.sin(4*np.pi*hz(m)*(1+dt)*x) for m in notes for dt in (-0.002, 0.002))
    return y / (2*len(notes)) * env(len(x), min(0.6, d/3), min(0.8, d/3))


def bass(m, d=0.4):
    f, x = hz(m), t(d)
    return (np.sin(2*np.pi*f*x) + 0.3*np.sin(4*np.pi*f*x)) * env(len(x), 0.008, 0.06, d)


def brass(m, d):
    f, x = hz(m), t(d)
    y = sum(np.sin(2*np.pi*f*k*x) / k for k in range(1, 9))
    return y * 0.6 * env(len(x), 0.03, 0.1)


def kick():
    return sweep(120, 45, 0.18) * env(int(0.18*SR), 0.001, 0.02, 0.06)


def snare():
    return (noise(0.16, 900, 7000) + 0.5*sweep(220, 160, 0.16)) * env(int(0.16*SR), 0.001, 0.02, 0.05)


def hat(d=0.05):
    return noise(d, 7000, 15000) * env(int(d*SR), 0.001, 0.01, d/3)


# ---------------- effects ----------------
def burst(d, lo, hi, decay, a=0.002):
    return noise(d, lo, hi) * env(int(d*SR), a, min(0.04, d/3), decay)


def tone(f0, f1, d, decay, shape="sine", a=0.003):
    return sweep(f0, f1, d, shape) * env(int(d*SR), a, min(0.04, d/3), decay)


def chime(notes, step, d=0.5, total=None):
    return seq(total or step*len(notes)+d, [(i*step, bell(m, d), 0.6) for i, m in enumerate(notes)])


def step(kind, v):
    j = 1 + 0.06*(v - 1.5)
    if kind == "grass":
        return seq(0.18, [(0, burst(0.14, 1500*j, 7000, 0.035, 0.012), 0.8), (0.025, burst(0.1, 2500, 9000*j, 0.025), 0.5), (0, tone(140*j, 80, 0.07, 0.02), 0.35)])
    if kind == "stone":
        return seq(0.14, [(0, burst(0.04, 1800*j, 6000, 0.008), 0.9), (0, tone(220*j, 110, 0.07, 0.018), 0.6), (0.03, burst(0.07, 800, 3000*j, 0.02), 0.25)])
    return seq(0.22, [(0, tone(190*j, 150*j, 0.18, 0.04), 0.8), (0, tone(410*j, 380*j, 0.12, 0.025), 0.35), (0, burst(0.03, 500, 2500, 0.008), 0.5)])


def effects():
    e = {
        "ui_click": tone(900, 700, 0.05, 0.015),
        "ui_confirm": chime([76, 83], 0.07, 0.25),
        "ui_cancel": seq(0.22, [(0, tone(520, 440, 0.1, 0.04), 0.8), (0.08, tone(390, 300, 0.12, 0.05), 0.8)]),
        "ui_open": seq(0.2, [(0, tone(300, 750, 0.14, 0.07), 0.6), (0, burst(0.16, 2000, 8000, 0.05, 0.03), 0.2)]),
        "ui_close": seq(0.2, [(0, tone(750, 300, 0.14, 0.07), 0.6), (0, burst(0.14, 1500, 6000, 0.04), 0.2)]),
        "toast_ok": chime([79, 86], 0.09, 0.4),
        "toast_error": seq(0.34, [(0, tone(200, 190, 0.13, 0.09, "tri"), 1), (0.16, tone(170, 160, 0.16, 0.09, "tri"), 1)]),
        "encounter": seq(1.1, [(0, burst(0.8, 300, 5000, 0, 0.7), 0.5), (0, tone(180, 900, 0.7, 0, "tri", 0.4), 0.4), (0.7, kick(), 1), (0.7, pad([57, 63, 69], 0.4), 0.9)]),
        "hit_light": seq(0.16, [(0, burst(0.08, 700, 5000, 0.02), 0.8), (0, tone(260, 90, 0.1, 0.035), 0.8)]),
        "hit_heavy": seq(0.35, [(0, burst(0.2, 150, 3000, 0.05), 0.9), (0, tone(150, 40, 0.3, 0.09), 1)]),
        "hit_crit": seq(0.5, [(0, burst(0.25, 400, 9000, 0.05), 1), (0, tone(160, 38, 0.32, 0.1), 1), (0.03, bell(91, 0.4), 0.35)]),
        "card_play": seq(0.22, [(0, burst(0.16, 1200, 9000, 0.05, 0.06), 0.7), (0.12, burst(0.05, 2000, 6000, 0.01), 0.8)]),
        "guard": seq(0.5, [(0, burst(0.06, 800, 5000, 0.015), 0.5), (0, bell(57, 0.45), 0.6), (0, bell(64.2, 0.4), 0.4)]),
        "buff": chime([67, 71, 74, 79], 0.06, 0.35),
        "debuff": seq(0.55, [(0, tone(520, 180, 0.5, 0.25, "tri"), 0.6), (0, tone(548, 190, 0.5, 0.25), 0.4)]),
        "heal": seq(1.1, [(i*0.1, bell(m, 0.6), 0.5) for i, m in enumerate([72, 76, 79, 84])] + [(0, pad([60, 64, 67], 1.1), 0.5)]),
        "flee": seq(0.45, [(i*0.09, burst(0.08, 900, 6000, 0.025), 0.8 - i*0.15) for i in range(4)]),
        "faint": seq(0.9, [(0, tone(500, 90, 0.7, 0.35, "tri"), 0.7), (0.62, kick(), 0.7), (0.62, burst(0.25, 100, 1200, 0.07), 0.4)]),
        "capsule_throw": seq(0.4, [(0, burst(0.36, 600, 4000, 0, 0.2), 0.7), (0, tone(400, 800, 0.3, 0.2), 0.25)]),
        "capsule_shake": seq(0.35, [(0, tone(330, 260, 0.08, 0.025), 1), (0.14, tone(300, 240, 0.08, 0.025), 0.7), (0, burst(0.04, 1500, 5000, 0.008), 0.4)]),
        "capsule_success": chime([72, 76, 79, 84, 88], 0.1, 0.7),
        "capsule_fail": seq(0.6, [(0, burst(0.15, 500, 7000, 0.04), 0.8), (0.08, tone(420, 160, 0.4, 0.2, "tri"), 0.7)]),
        "levelup": seq(1.3, [(i*0.11, brass(m, 0.14), 0.4) for i, m in enumerate([67, 72, 76])] + [(0.33, brass(79, 0.8), 0.45), (0.33, bell(91, 0.9), 0.3), (0.33, pad([60, 64, 67], 0.9), 0.6)]),
        "gate_open": seq(2.0, [(0, noise(1.6, 60, 500) * env(int(1.6*SR), 0.2, 0.4), 0.9), (0.1, burst(0.1, 300, 2000, 0.03), 0.6), (1.45, kick(), 1), (1.5, chime([64, 71, 76], 0.08, 0.4), 0.4)]),
    }
    for kind in ("grass", "stone", "wood"):
        for v in range(4):
            e[f"step_{kind}_{v+1}"] = step(kind, v)
    return e


# ---------------- ambience (seamless) ----------------
def swell(d, cycles, phase):
    return 0.6 + 0.4*np.sin(2*np.pi*(cycles*t(d)/d + phase))


def chirp(base):
    notes = []
    at = 0.0
    for _ in range(rng.integers(2, 6)):
        d = rng.uniform(0.05, 0.12)
        f0 = base*rng.uniform(0.85, 1.2)
        notes.append((at, sweep(f0, f0*rng.uniform(0.7, 1.4), d) * env(int(d*SR), 0.015, 0.03), 1))
        at += d + rng.uniform(0.02, 0.07)
    return seq(at + 0.05, notes)


def drip():
    f = rng.uniform(700, 1500)
    return tone(f, f*1.8, 0.09, 0.025)


def amb_forest(d=24):
    b = noise(d, 150, 1400)*swell(d, 3, 0.1)*0.16 + noise(d, 2500, 8000)*swell(d, 5, 0.6)*0.05
    for base, n, g in ((3200, 7, 0.14), (4400, 6, 0.08), (2300, 4, 0.11)):
        call = chirp(base)                       # one bird repeats its own call, which reads as a living place
        for k in range(n):
            add(b, call, (k + rng.uniform(0.1, 0.9))*d/n, g*rng.uniform(0.5, 1))
    return b


def amb_water(d=20):
    b = noise(d, 300, 2500)*swell(d, 7, 0)*0.22 + noise(d, 2500, 9000)*swell(d, 11, 0.3)*0.08 + noise(d, 60, 300)*0.1
    for _ in range(260):
        f = rng.uniform(400, 1400)
        add(b, tone(f, f*rng.uniform(1.3, 2.2), 0.05, 0.015), rng.uniform(0, d), rng.uniform(0.02, 0.08))
    return b


def amb_cave(d=24):
    air = noise(d, 40, 260)*swell(d, 2, 0.2)*0.22
    drops = np.zeros(int(d*SR))
    for _ in range(22):
        add(drops, drip(), rng.uniform(0, d), rng.uniform(0.1, 0.35))
    return air + echo(drops, 0.29, 0.5, 6)


def amb_plaza(d=24):
    b = noise(d, 200, 1000)*swell(d, 4, 0.4)*0.07
    fountain = noise(d, 1500, 7000)*swell(d, 13, 0)*0.035
    b += fountain
    call = chirp(3600)
    for k in range(5):
        add(b, call, (k + 0.3)*d/5, 0.07)
    chimes = np.zeros(int(d*SR))
    for _ in range(7):
        add(chimes, bell(int(rng.choice([84, 86, 88, 91, 93])), 1.6), rng.uniform(0, d), 0.05)
    return b + echo(chimes, 0.4, 0.35)


# ---------------- music (seamless loops, stings) ----------------
def score(bpm, chords, melody, parts):
    """chords: one per bar, (bass_midi, [pad notes]). melody: (beat, midi, beats). parts: style switches."""
    beat = 60/bpm
    total = len(chords)*4*beat
    b = np.zeros(int(round(total*SR)))
    lead = np.zeros_like(b)
    for i, (root, notes) in enumerate(chords):
        s = i*4*beat
        add(b, pad(notes, 4*beat + 0.5), s, parts.get("pad", 0.2))
        for k, o in enumerate(parts.get("arp", [])):
            if o is not None:
                add(b, pluck(notes[o % len(notes)] + 12, 0.5), s + k*beat/2, parts.get("arp_gain", 0.1))
        for k in parts.get("bass", [0, 2]):
            add(b, bass(root + (7 if parts.get("walk") and k % 1 else 0), beat*0.9), s + k*beat, parts.get("bass_gain", 0.25))
        for k in parts.get("kick", []): add(b, kick(), s + k*beat, 0.45)
        for k in parts.get("snare", []): add(b, snare(), s + k*beat, 0.2)
        for k in parts.get("hat", []): add(b, hat(), s + k*beat, parts.get("hat_gain", 0.06))
    inst = {"flute": flute, "bell": lambda m, d: bell(m, max(d, 1.2)), "brass": brass}[parts.get("lead", "flute")]
    for at, m, ln in melody:
        add(lead, inst(m, ln*beat), at*beat, parts.get("lead_gain", 0.2))
    return b + echo(lead, beat*0.75, parts.get("echo", 0.25), 3)


def line(bars):
    """bars: list of bars, each [(midi or None, beats)] -> [(beat, midi, beats)]."""
    out = []
    for i, bar in enumerate(bars):
        at = i*4
        for m, ln in bar:
            if m is not None: out.append((at, m, ln))
            at += ln
    return out


C, Am, F, G = (36, [60, 64, 67]), (33, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62])
Dm, Em, Bb, E = (38, [57, 62, 65]), (40, [55, 59, 64]), (34, [58, 62, 65]), (40, [56, 59, 64])


def music():
    eight = [k*0.5 for k in range(8)]
    plaza = score(104, [C, G, Am, F, C, G, F, C],
        line([[(76, 1), (79, 1), (84, 1.5), (79, .5)], [(74, 1), (79, 1), (83, 2)], [(81, 1), (84, .5), (81, .5), (76, 2)], [(77, 1), (81, 1), (79, 2)],
              [(76, 1), (79, 1), (84, 1), (86, 1)], [(83, 1.5), (79, .5), (74, 2)], [(77, .5), (79, .5), (81, 1), (79, 1), (74, 1)], [(72, 3), (None, 1)]]),
        dict(arp=[0, 1, 2, 1, 0, 1, 2, 1], bass=[0, 2], hat=[0.5, 1.5, 2.5, 3.5], kick=[0, 2]))
    wilds = score(84, [F, C, Dm, Bb, F, C, Bb, F],
        line([[(None, 1), (81, 2), (84, 1)], [(79, 3), (76, 1)], [(77, 1.5), (74, .5), (81, 2)], [(77, 4)],
              [(None, 1), (84, 1), (86, 1), (84, 1)], [(79, 4)], [(74, 1), (77, 1), (82, 2)], [(81, 3), (None, 1)]]),
        dict(arp=[0, None, 2, None, 1, None, 2, None], arp_gain=0.08, bass=[0], pad=0.26, lead_gain=0.16, echo=0.35))
    cave = score(66, [Am, F, Am, E, Am, Dm, F, E],
        line([[(None, 2), (88, 2)], [(84, 3), (None, 1)], [(None, 1), (81, 1), (83, 2)], [(80, 4)],
              [(None, 2), (88, 1), (91, 1)], [(89, 3), (None, 1)], [(None, 1), (84, 1), (81, 2)], [(83, 2), (80, 2)]]),
        dict(lead="bell", lead_gain=0.12, echo=0.5, pad=0.22, bass=[0], bass_gain=0.18))
    battle = score(144, [Am, Am, F, G, Am, Am, Dm, E],
        line([[(81, .5), (84, .5), (88, 1), (86, .5), (84, .5), (81, 1)], [(83, .5), (84, .5), (81, 2), (None, 1)], [(81, 1), (84, 1), (89, 1.5), (88, .5)], [(86, 1), (83, 1), (79, 2)],
              [(88, 1), (93, 1), (91, .5), (88, .5), (84, 1)], [(86, .5), (84, .5), (83, .5), (84, .5), (81, 2)], [(86, 1), (89, 1), (93, 2)], [(92, 1.5), (88, .5), (83, 1), (80, 1)]]),
        dict(lead="brass", lead_gain=0.11, echo=0.15, pad=0.14, arp=[0, 2, 1, 2, 0, 2, 1, 2], arp_gain=0.09, walk=True,
             bass=eight, bass_gain=0.2, kick=[0, 1.5, 2], snare=[1, 3], hat=eight))
    win = seq(3.6, [(0, brass(72, .18), .4), (.18, brass(72, .18), .4), (.36, brass(72, .18), .4), (.54, brass(76, .5), .45), (1.05, brass(74, .3), .4),
                    (1.38, brass(79, 1.9), .45), (1.38, pad([60, 64, 67, 72], 2.2), .8), (1.38, bell(96, 1.6), .2), (0, kick(), .8), (1.38, kick(), .8)])
    lose = seq(3.6, [(0, flute(76, .55), .4), (.6, flute(74, .55), .4), (1.2, flute(72, .55), .4), (1.8, flute(69, 1.7), .4),
                     (0, pad([57, 60, 64], 1.8), .6), (1.8, pad([53, 57, 64], 1.8), .6)])
    return {"mus_plaza": plaza, "mus_wilds": wilds, "mus_cave": cave, "mus_battle": battle, "mus_victory": win, "mus_defeat": lose}


# ---------------- output ----------------
def save(name, x, peak_db, lufs=None):
    x = np.tanh(x / (np.abs(x).max() + 1e-9) * 1.1) / np.tanh(1.1) * 10 ** (peak_db / 20)
    pcm = (x * 32767).astype("<i2").tobytes()
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-"]
    if lufs is not None:
        probe = subprocess.run(["ffmpeg", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "ebur128", "-f", "null", "-"],
                               input=pcm, capture_output=True).stderr.decode()
        now = float(probe.rsplit("I:", 1)[1].split()[0])
        cmd += ["-af", f"volume={min(lufs - now, -1 - peak_db):.2f}dB"]
    subprocess.run(cmd + ["-c:a", "aac", "-b:a", "96k", str(OUT / f"PH_{name}.m4a")], input=pcm, check=True)


def main():
    fx = effects()
    for name, x in fx.items():
        kind = "step" if name.startswith("step_") else "sfx"
        save(f"{kind}_{name[5:] if kind == 'step' else name}", x, -9 if kind == "step" else -4)
    amb = {"amb_plaza": amb_plaza(), "amb_forest": amb_forest(), "amb_water": amb_water(), "amb_cave": amb_cave()}
    for name, x in amb.items():
        save(name, x, -8, -24)
    mus = music()
    for name, x in mus.items():
        save(name, x, -4, -18)

    # Listening reels: how each area would sound, music + ambience + footsteps + a few cues.
    def norm(x, g): return x / np.abs(x).max() * g

    def reel(name, m, a, surface, cues, d=20.0):
        buf = np.zeros(int(d*SR))
        for src, g in ((m, 0.45), (a, 0.3)):
            if src is None: continue
            y = norm(np.tile(src, int(np.ceil(len(buf)/len(src))))[:len(buf)], g)
            buf += y
        if surface:
            for i in range(int(6.0 / 0.375)):
                add(buf, norm(fx[f"step_{surface}_{i % 4 + 1}"], 0.2), 4 + i*0.375)
        for at, cue in cues:
            add(buf, norm(fx[cue], 0.6), at)
        buf *= env(len(buf), 0.5, 1.5)
        save(name, buf, -3)

    reel("reel_1_plaza", mus["mus_plaza"], amb["amb_plaza"], "stone", [(12, "ui_open"), (13.2, "ui_click"), (14, "ui_confirm"), (16, "heal")])
    reel("reel_2_forest", mus["mus_wilds"], amb["amb_forest"], "grass", [(12, "encounter")])
    reel("reel_3_river", mus["mus_wilds"], amb["amb_water"], "wood", [(12, "toast_ok")])
    reel("reel_4_cave", mus["mus_cave"], amb["amb_cave"], "stone", [(13, "gate_open")])
    reel("reel_5_battle", mus["mus_battle"], None, None,
         [(2, "card_play"), (2.4, "hit_light"), (4, "card_play"), (4.4, "hit_crit"), (6, "guard"), (7.5, "debuff"), (9, "hit_heavy"),
          (11, "capsule_throw"), (11.6, "capsule_shake"), (12.4, "capsule_shake"), (13.2, "capsule_shake"), (14.2, "capsule_success"), (16.5, "levelup")])


if __name__ == "__main__":
    main()
