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


# ---------------- chip voices (handheld style) ----------------
def pulse(m, d, duty=0.25, a=0.004, r=0.03, decay=0.0, vib=0.0):
    """Band-limited pulse wave; vib adds a late vibrato to held notes."""
    f, x = hz(m), t(d)
    v = vib * np.sin(2*np.pi*5.5*x) * np.clip((x - 0.18) / 0.15, 0, 1) / (2*np.pi*5.5)
    p = 2*np.pi*f*(x + v)
    y = sum(np.sin(np.pi*k*duty) / k * np.cos(k*(p - np.pi*duty)) for k in range(1, max(2, int(min(11000, SR/2) / f) + 1)))
    return y * 0.7 * env(len(x), a, r, decay)


def tri(m, d):
    f, x = hz(m), t(d)
    y = sum((-1)**((k-1)//2) * np.sin(2*np.pi*f*k*x) / k**2 for k in (1, 3, 5, 7, 9))
    return y * 0.8 * env(len(x), 0.003, 0.02)


def jingle(notes, step, duty=0.25, hold=0.45):
    """Rising run with a held last note and a harmony a third-or-so below."""
    ev = []
    for i, m in enumerate(notes):
        d = hold if i == len(notes) - 1 else step
        ev += [(i*step, pulse(m, d, duty, vib=0.006), 0.6), (i*step, pulse(m - 5, d, 0.5), 0.25)]
    return seq(step*(len(notes)-1) + hold, ev)


# ---------------- effects ----------------
def burst(d, lo, hi, decay, a=0.002):
    return noise(d, lo, hi) * env(int(d*SR), a, min(0.04, d/3), decay)


def tone(f0, f1, d, decay, shape="sine", a=0.003):
    return sweep(f0, f1, d, shape) * env(int(d*SR), a, min(0.04, d/3), decay)


def chime(notes, step, d=0.5, total=None):
    return seq(total or step*len(notes)+d, [(i*step, bell(m, d), 0.6) for i, m in enumerate(notes)])


def square(f0, f1, d, decay=0.0):
    """Sweeping square, softened so it does not bite."""
    y = np.tanh(6*sweep(f0, f1, d)) * env(int(d*SR), 0.003, min(0.03, d/3), decay)
    return np.convolve(y, np.ones(5)/5, "same")


def step(kind, v):
    """Soft and short: handheld games keep walking almost silent under the music."""
    j = 1 + 0.06*(v - 1.5)
    if kind == "grass":
        return seq(0.09, [(0, burst(0.08, 2500*j, 9000, 0.022, 0.01), 0.9)])
    if kind == "stone":
        return seq(0.07, [(0, square(230*j, 150*j, 0.05, 0.014), 0.7), (0, burst(0.03, 2000, 6000*j, 0.007), 0.3)])
    return seq(0.11, [(0, square(160*j, 120*j, 0.08, 0.025), 0.8), (0, tone(390*j, 360*j, 0.07, 0.018), 0.4)])


def effects():
    blip = lambda m, d=0.05: pulse(m, d, 0.5, 0.002, 0.012)
    e = {
        "ui_click": blip(88),
        "ui_confirm": seq(0.16, [(0, blip(83), 1), (0.06, blip(88, 0.09), 1)]),
        "ui_cancel": seq(0.16, [(0, blip(76), 1), (0.06, blip(69, 0.09), 1)]),
        "ui_open": seq(0.18, [(i*0.035, blip(m, 0.06), 1) for i, m in enumerate([72, 76, 79, 84])]),
        "ui_close": seq(0.18, [(i*0.035, blip(m, 0.06), 1) for i, m in enumerate([84, 79, 76, 72])]),
        "toast_ok": jingle([79, 84], 0.09, 0.5, 0.2),
        "toast_error": seq(0.3, [(0, pulse(46, 0.11), 1), (0.15, pulse(46, 0.14), 1)]),
        "encounter": seq(1.3, [(i*0.045, pulse(m, 0.06, 0.25), 0.5) for i, m in enumerate([64+ (i % 4)*3 + i//2 for i in range(20)])]
                              + [(0.92, pulse(76, 0.35, 0.125, vib=0.01), 0.6), (0.92, pulse(70, 0.35, 0.5), 0.35), (0.92, burst(0.3, 200, 5000, 0.08), 0.7)]),
        "hit_light": seq(0.16, [(0, burst(0.09, 500, 5000, 0.025), 1), (0, square(300, 100, 0.09, 0.03), 0.5)]),
        "hit_heavy": seq(0.34, [(0, burst(0.22, 120, 2500, 0.06), 1), (0, square(180, 40, 0.28, 0.08), 0.6)]),
        "hit_crit": seq(0.45, [(0, burst(0.1, 600, 9000, 0.025), 1), (0.09, burst(0.25, 150, 4000, 0.06), 1), (0.09, square(220, 40, 0.3, 0.09), 0.6), (0, pulse(96, 0.07, 0.125), 0.4)]),
        "card_play": seq(0.18, [(0, burst(0.12, 1800, 9000, 0.04, 0.05), 0.6), (0.09, blip(81, 0.07), 0.6)]),
        "guard": seq(0.3, [(0, pulse(64, 0.28, 0.125, decay=0.08), 0.8), (0, pulse(71.2, 0.28, 0.125, decay=0.07), 0.6), (0, burst(0.04, 1000, 6000, 0.01), 0.6)]),
        "buff": seq(0.55, [(i*0.045, blip(m, 0.07), 0.8) for i, m in enumerate([60, 64, 67, 72, 64, 67, 72, 76, 79, 84])]),
        "debuff": seq(0.55, [(i*0.045, blip(m, 0.07), 0.8) for i, m in enumerate([79, 76, 73, 70, 74, 71, 68, 65, 62, 59])]),
        "heal": seq(1.5, [(i*0.14, bell(m, 0.5), 0.6) for i, m in enumerate([83, 83, 79, 86])] + [(0.6, pulse(91, 0.6, 0.5, vib=0.008), 0.25), (0.6, pulse(84, 0.6, 0.5), 0.2)]),
        "flee": seq(0.4, [(i*0.08, square(500 + i*90, 900 + i*90, 0.05), 0.7 - i*0.12) for i in range(4)]),
        "faint": seq(0.85, [(0, square(700, 70, 0.65), 0.6), (0.62, burst(0.22, 80, 1500, 0.07), 1)]),
        "capsule_throw": seq(0.34, [(0, square(300, 1100, 0.22), 0.4), (0.18, burst(0.15, 1500, 8000, 0.04), 0.6)]),
        "capsule_shake": seq(0.34, [(0, square(520, 380, 0.05, 0.02), 0.9), (0.11, square(430, 300, 0.07, 0.025), 0.9)]),
        "capsule_success": seq(1.5, [(0, blip(84, 0.05), 1), (0.22, jingle([72, 72, 72, 77, 76, 79, 84], 0.11, 0.25, 0.55), 1)]),
        "capsule_fail": seq(0.5, [(0, burst(0.14, 700, 9000, 0.035), 1), (0.05, square(900, 180, 0.3, 0.14), 0.5)]),
        "levelup": jingle([67, 72, 76, 79, 76, 79, 84], 0.085, 0.25, 0.7),
        "gate_open": seq(2.0, [(0, noise(1.5, 60, 600) * env(int(1.5*SR), 0.1, 0.3), 0.8)] + [(0.1+i*0.22, square(90, 70, 0.1, 0.04), 0.5) for i in range(6)]
                              + [(1.45, jingle([72, 76, 79, 84], 0.08, 0.25, 0.3), 0.9)]),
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


# ---------------- music (original tunes, handheld style; seamless loops) ----------------
NOTE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def midi(n):
    acc = n[1:-1].count("#") - n[1:-1].count("b")
    return 12*(int(n[-1]) + 1) + NOTE[n[0]] + acc


def line(bars):
    """bars separated by "|", tokens NOTE:beats ("-" rests). Each bar must be 4 beats."""
    out = []
    for i, bar in enumerate(bars.split("|")):
        at = 0.0
        for tok in bar.split():
            n, ln = tok.split(":")
            if n != "-": out.append((i*4 + at, midi(n), float(ln)))
            at += float(ln)
        assert at == 4, f"bar {i+1} has {at} beats: {bar}"
    return out


CH = {"C": (36, [60, 64, 67]), "Dm": (38, [62, 65, 69]), "Em": (40, [59, 64, 67]), "F": (41, [60, 65, 69]), "G": (43, [59, 62, 67]),
      "Am": (45, [60, 64, 69]), "Bb": (46, [58, 62, 65]), "E": (40, [59, 64, 68])}


def score(bpm, chords, melody, duty=0.25, bass_beats=(0, 1, 2, 3), bass_walk=(0, 7, 12, 7), arp=4, arp_gain=0.055,
          drums="march", lead_gain=0.2, echo_gain=0.12):
    beat = 60/bpm
    chords = [CH[c] for c in chords.split()]
    b = np.zeros(int(round(len(chords)*4*beat*SR)))
    lead = np.zeros_like(b)
    for i, (root, notes) in enumerate(chords):
        s = i*4*beat
        for n, k in enumerate(bass_beats):
            add(b, tri(root + bass_walk[n % len(bass_walk)], beat*0.45), s + k*beat, 0.34)
        for k in range(4*arp):                                   # fast broken chords, the handheld "shimmer"
            add(b, pulse(notes[(0, 1, 2, 1)[k % 4]], beat/arp*0.85, 0.125), s + k*beat/arp, arp_gain)
        if drums == "march":
            for k in (0, 2): add(b, kick(), s + k*beat, 0.35)
            for k in (1, 3, 3.5): add(b, snare(), s + k*beat, 0.11 if k != 3.5 else 0.06)
            for k in range(8): add(b, hat(0.03), s + k*beat/2, 0.04)
        elif drums == "battle":
            for k in (0, 0.75, 1.5, 2, 2.75): add(b, kick(), s + k*beat, 0.38)
            for k in (1, 3): add(b, snare(), s + k*beat, 0.2)
            for k in range(16): add(b, hat(0.025), s + k*beat/4, 0.035)
            if i % 4 == 3:
                for k in (3.25, 3.5, 3.75): add(b, snare(), s + k*beat, 0.13)
    for at, m, ln in melody:
        add(lead, pulse(m, ln*beat*0.92, duty, vib=0.007), at*beat, lead_gain)
    return b + echo(lead, beat*0.5, echo_gain, 2)


def music():
    plaza = score(116, "C G Am F C G F G  F C Dm Am F C Dm G", line(
        "E5:.5 G5:.5 C6:1 B5:.5 C6:.5 G5:1 | D5:.5 G5:.5 B5:1 A5:.5 B5:.5 G5:1 | C6:.75 B5:.25 A5:1 E5:.5 A5:.5 C6:1 | A5:.5 G5:.5 F5:1 A5:1 C6:1 |"
        "E6:1 C6:.5 G5:.5 E5:.5 G5:.5 C6:1 | D6:1 B5:.5 G5:.5 D5:.5 G5:.5 B5:1 | A5:.5 C6:.5 F6:1 E6:.5 D6:.5 C6:1 | D6:1.5 B5:.5 G5:1 -:1 |"
        "A5:1.5 C6:.5 F6:1 E6:1 | E6:.5 D6:.5 C6:2 G5:1 | F5:.5 A5:.5 D6:1 C6:.5 D6:.5 A5:1 | C6:1.5 A5:.5 E5:2 |"
        "F5:.5 A5:.5 C6:.5 F6:.5 E6:1 C6:1 | G5:.5 C6:.5 E6:1 D6:.5 C6:.5 G5:1 | A5:1 D6:1 F6:1 E6:.5 D6:.5 | G5:.5 A5:.5 B5:.5 C6:.5 D6:1 G6:1"),
        arp=2, arp_gain=0.06)
    wilds = score(128, "F C Bb C F Am Bb C  Dm Am Bb F Dm Am Bb C", line(
        "C5:.5 F5:.5 A5:1.5 G5:.5 F5:.5 A5:.5 | G5:2 E5:.5 G5:.5 C6:1 | D6:1.5 C6:.5 Bb5:.5 A5:.5 Bb5:1 | C6:3 -:1 |"
        "C5:.5 F5:.5 A5:1 C6:.5 F6:1.5 | E6:1 C6:.5 A5:.5 E5:1 A5:1 | Bb5:.5 C6:.5 D6:1 F6:1 D6:1 | E6:1 C6:1 G5:1 -:1 |"
        "D6:1.5 E6:.5 F6:1 D6:1 | C6:1.5 B5:.5 A5:2 | Bb5:1 D6:1 F6:1.5 E6:.5 | C6:3 A5:1 |"
        "D6:.5 -:.5 D6:.5 E6:.5 F6:1 A6:1 | E6:1.5 C6:.5 A5:2 | D6:1 F6:1 Bb5:1 D6:1 | E6:.5 F6:.5 G6:2 -:1"),
        duty=0.25, bass_beats=(0, 1.5, 2, 3), arp=4, arp_gain=0.04)
    cave = score(84, "Am Am F E Am Dm F E", line(
        "-:1 A5:.5 C6:.5 E6:2 | -:2 D6:1 B5:1 | C6:1.5 A5:.5 F5:2 | G#5:3 -:1 |"
        "-:1 E6:.5 G6:.5 A6:2 | F6:1.5 E6:.5 D6:2 | C6:1 A5:1 F5:1 A5:1 | B5:2 G#5:2"),
        duty=0.125, bass_beats=(0, 2.5), bass_walk=(0, 7), arp=2, arp_gain=0.045, drums=None, lead_gain=0.13, echo_gain=0.5)
    battle = score(176, "Am Am F E Am Am F E  Dm Am E Am F G E E", line(
        "A5:.5 G#5:.5 A5:.5 C6:.5 E6:1 D6:.5 C6:.5 | B5:.5 C6:.5 A5:1.5 -:.5 E5:.5 A5:.5 | F5:.5 A5:.5 C6:.5 F6:1 E6:.5 C6:1 | B5:1 G#5:1 E5:.5 G#5:.5 B5:1 |"
        "E6:1.5 D6:.5 C6:.5 B5:.5 A5:1 | C6:.5 D6:.5 E6:1.5 A6:.5 G6:.5 E6:.5 | F6:1 E6:.5 D6:.5 C6:.5 A5:.5 F5:1 | G#5:.5 B5:.5 E6:2 -:1 |"
        "D6:1 F6:1 A6:1.5 G6:.5 | E6:1.5 C6:.5 A5:2 | B5:.5 C6:.5 D6:.5 E6:.5 F6:1 E6:.5 D6:.5 | E6:1.5 C6:.5 A5:2 |"
        "C6:.5 C6:.5 F6:1 A6:1 F6:1 | D6:.5 D6:.5 G6:1 B6:1 G6:1 | G#6:1 E6:1 B5:1 G#5:1 | E5:.25 F#5:.25 G#5:.25 A5:.25 B5:.25 C6:.25 D6:.25 D#6:.25 E6:1 -:1"),
        duty=0.25, bass_beats=(0, .5, 1, 1.5, 2, 2.5, 3, 3.5), bass_walk=(0, 0, 12, 0, 0, 0, 7, 10), arp=4, arp_gain=0.035,
        drums="battle", lead_gain=0.19)

    def fanfare(total, lead, bass_notes):
        ev = []
        for at, m, ln in lead:
            ev += [(at, pulse(m, ln, 0.25, vib=0.007), 0.4), (at, pulse(m - 5, ln, 0.5), 0.18)]
        ev += [(at, tri(m, ln), 0.5) for at, m, ln in bass_notes]
        return seq(total, ev)

    win = fanfare(3.6, [(0, 79, .13), (.14, 79, .13), (.28, 79, .13), (.42, 84, .5), (.98, 81, .2), (1.2, 83, .2), (1.42, 84, .2), (1.66, 88, 1.7)],
                  [(0, 48, .4), (.42, 53, .5), (.98, 55, .6), (1.66, 48, 1.7)])
    lose = fanfare(3.6, [(0, 76, .5), (.55, 74, .5), (1.1, 71, .5), (1.7, 69, 1.8)], [(0, 45, 1.0), (1.1, 40, .55), (1.7, 45, 1.8)])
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
        for src, g in ((m, 0.55), (a, 0.12)):
            if src is None: continue
            y = norm(np.tile(src, int(np.ceil(len(buf)/len(src))))[:len(buf)], g)
            buf += y
        if surface:
            for i in range(int(6.0 / 0.375)):
                add(buf, norm(fx[f"step_{surface}_{i % 4 + 1}"], 0.12), 4 + i*0.375)
        for at, cue in cues:
            add(buf, norm(fx[cue], 0.45), at)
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
