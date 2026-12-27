#!/usr/bin/env python3
"""PH_ audio drafts, version 3 (Hiraya - Audio): modern, orchestral-band style. Original tunes.
Instruments: FluidR3 GM soundfont (Frank Wen, MIT) rendered with fluidsynth; whooshes, impacts and ambience are synthesised.
Needs: numpy, ffmpeg, fluidsynth, fluid-soundfont-gm. Writes to ./modern/."""
import subprocess, struct, tempfile, wave
from pathlib import Path
import numpy as np
import make_drafts as base
from make_drafts import SR, line, noise, burst, tone, sweep, env, add

SF2 = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
OUT = Path(__file__).resolve().parent / "modern"
DRUMS = 9


# ---------------- soundfont rendering ----------------
def vlq(n):
    out = [n & 0x7F]
    while n > 0x7F:
        n >>= 7
        out.append((n & 0x7F) | 0x80)
    return bytes(reversed(out))


class Song:
    def __init__(self, bpm):
        self.bpm, self.ev, self.ch = bpm, [], 0

    def part(self, program, vol=100, pan=64, reverb=50, drums=False):
        if drums: c = DRUMS
        else:
            c = self.ch
            self.ch += 1 if self.ch != DRUMS - 1 else 2
        self.ev += [(0, 0, bytes([0xC0 | c, program])), (0, 0, bytes([0xB0 | c, 7, vol])),
                    (0, 0, bytes([0xB0 | c, 10, pan])), (0, 0, bytes([0xB0 | c, 91, reverb]))]
        return c

    def note(self, c, beat, m, dur, vel=90):
        a, b = int(round(beat*480)), int(round((beat + dur)*480))
        self.ev += [(a, 2, bytes([0x90 | c, int(m), int(max(1, min(127, vel)))])), (max(b, a + 1), 1, bytes([0x80 | c, int(m), 0]))]

    def render(self, seconds, loop=False):
        """Returns float stereo (n, 2). loop=True folds the reverb tail back onto the start."""
        data, last = bytearray(), 0
        tempo = int(60e6/self.bpm)
        data += b"\x00\xff\x51\x03" + tempo.to_bytes(3, "big")
        for tick, _, msg in sorted(self.ev, key=lambda e: (e[0], e[1])):
            data += vlq(tick - last) + msg
            last = tick
        data += vlq(int((seconds + 3)*self.bpm/60*480) - last if int((seconds + 3)*self.bpm/60*480) > last else 480) + b"\xff\x2f\x00"
        mid = b"MThd" + struct.pack(">IHHH", 6, 0, 1, 480) + b"MTrk" + struct.pack(">I", len(data)) + bytes(data)
        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp)/"a.mid").write_bytes(mid)
            subprocess.run(["fluidsynth", "-ni", "-q", "-g", "0.5", "-r", str(SR), "-F", f"{tmp}/a.wav", SF2, f"{tmp}/a.mid"], check=True, capture_output=True)
            with wave.open(f"{tmp}/a.wav") as w:
                x = np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, 2).astype(float) / 32768
        n = int(round(seconds*SR))
        out = np.zeros((n, 2))
        out[:min(n, len(x))] = x[:n]
        if loop:
            tail = x[n:2*n]
            out[:len(tail)] += tail
        return out


# ---------------- music ----------------
CH = base.CH


def chords(s): return [CH[c] for c in s.split()]


def melody(song, c, notes, vel=90, octave=0, only=None):
    for at, m, ln in notes:
        if only is None or only(at): song.note(c, at, m + 12*octave, ln*0.95, vel)


def pads(song, c, prog, vel=60, voicing=(0, 1, 2)):
    for i, (_, notes) in enumerate(prog):
        for v in voicing: song.note(c, i*4, notes[v], 3.95, vel)


PLAZA_CH = "C G Am F C G F G F C Dm Am F C Dm G"
PLAZA = ("E5:.5 G5:.5 C6:1 B5:.5 C6:.5 G5:1 | D5:.5 G5:.5 B5:1 A5:.5 B5:.5 G5:1 | C6:.75 B5:.25 A5:1 E5:.5 A5:.5 C6:1 | A5:.5 G5:.5 F5:1 A5:1 C6:1 |"
         "E6:1 C6:.5 G5:.5 E5:.5 G5:.5 C6:1 | D6:1 B5:.5 G5:.5 D5:.5 G5:.5 B5:1 | A5:.5 C6:.5 F6:1 E6:.5 D6:.5 C6:1 | D6:1.5 B5:.5 G5:1 -:1 |"
         "A5:1.5 C6:.5 F6:1 E6:1 | E6:.5 D6:.5 C6:2 G5:1 | F5:.5 A5:.5 D6:1 C6:.5 D6:.5 A5:1 | C6:1.5 A5:.5 E5:2 |"
         "F5:.5 A5:.5 C6:.5 F6:.5 E6:1 C6:1 | G5:.5 C6:.5 E6:1 D6:.5 C6:.5 G5:1 | A5:1 D6:1 F6:1 E6:.5 D6:.5 | G5:.5 A5:.5 B5:.5 C6:.5 D6:1 G6:1")
WILDS_CH = "F C Bb C F Am Bb C Dm Am Bb F Dm Am Bb C"
WILDS = ("C5:.5 F5:.5 A5:1.5 G5:.5 F5:.5 A5:.5 | G5:2 E5:.5 G5:.5 C6:1 | D6:1.5 C6:.5 Bb5:.5 A5:.5 Bb5:1 | C6:3 -:1 |"
         "C5:.5 F5:.5 A5:1 C6:.5 F6:1.5 | E6:1 C6:.5 A5:.5 E5:1 A5:1 | Bb5:.5 C6:.5 D6:1 F6:1 D6:1 | E6:1 C6:1 G5:1 -:1 |"
         "D6:1.5 E6:.5 F6:1 D6:1 | C6:1.5 B5:.5 A5:2 | Bb5:1 D6:1 F6:1.5 E6:.5 | C6:3 A5:1 |"
         "D6:.5 -:.5 D6:.5 E6:.5 F6:1 A6:1 | E6:1.5 C6:.5 A5:2 | D6:1 F6:1 Bb5:1 D6:1 | E6:.5 F6:.5 G6:2 -:1")
CAVE_CH = "Am Am F E Am Dm F E"
CAVE = ("-:1 A5:.5 C6:.5 E6:2 | -:2 D6:1 B5:1 | C6:1.5 A5:.5 F5:2 | G#5:3 -:1 |"
        "-:1 E6:.5 G6:.5 A6:2 | F6:1.5 E6:.5 D6:2 | C6:1 A5:1 F5:1 A5:1 | B5:2 G#5:2")
BATTLE_CH = "Am Am F E Am Am F E Dm Am E Am F G E E"
BATTLE = ("A5:.5 G#5:.5 A5:.5 C6:.5 E6:1 D6:.5 C6:.5 | B5:.5 C6:.5 A5:1.5 -:.5 E5:.5 A5:.5 | F5:.5 A5:.5 C6:.5 F6:1 E6:.5 C6:1 | B5:1 G#5:1 E5:.5 G#5:.5 B5:1 |"
          "E6:1.5 D6:.5 C6:.5 B5:.5 A5:1 | C6:.5 D6:.5 E6:1.5 A6:.5 G6:.5 E6:.5 | F6:1 E6:.5 D6:.5 C6:.5 A5:.5 F5:1 | G#5:.5 B5:.5 E6:2 -:1 |"
          "D6:1 F6:1 A6:1.5 G6:.5 | E6:1.5 C6:.5 A5:2 | B5:.5 C6:.5 D6:.5 E6:.5 F6:1 E6:.5 D6:.5 | E6:1.5 C6:.5 A5:2 |"
          "C6:.5 C6:.5 F6:1 A6:1 F6:1 | D6:.5 D6:.5 G6:1 B6:1 G6:1 | G#6:1 E6:1 B5:1 G#5:1 | E5:.25 F#5:.25 G#5:.25 A5:.25 B5:.25 C6:.25 D6:.25 D#6:.25 E6:1 -:1")


def loop_len(prog, bpm): return len(prog)*4*60/bpm


def plaza():
    s, prog, mel = Song(112), chords(PLAZA_CH), line(PLAZA)
    piano, gtr, bass = s.part(0, 85, 52), s.part(24, 80, 84), s.part(32, 100, 64, 25)
    strings, flute, trumpet, glock = s.part(48, 70, 64, 80), s.part(73, 100, 58, 70), s.part(56, 72, 74, 70), s.part(9, 60, 40, 70)
    kit = s.part(0, 85, 64, 35, drums=True)
    pads(s, strings, prog, 48)
    for i, (root, n) in enumerate(prog):
        b = i*4
        for k in (1, 3):
            for m in n: s.note(piano, b + k, m, 0.6, 58)
        for k, idx in enumerate((0, 1, 2, 1, 0, 1, 2, 1)): s.note(gtr, b + k*0.5, n[idx] - (12 if idx == 0 else 0), 0.7, 62 if k % 2 else 74)
        for k, m in ((0, root), (1.5, root + 7), (2, root + 12), (3.5, root + 7)): s.note(bass, b + k, m, 0.45, 86)
        for k in (0, 2): s.note(kit, b + k, 36, 0.2, 70)
        for k in (1, 3): s.note(kit, b + k, 37, 0.2, 72)
        for k in range(8): s.note(kit, b + k*0.5, 70, 0.2, 58 if k % 2 else 36)
    melody(s, flute, mel, 92, only=lambda at: at < 32)
    melody(s, trumpet, mel, 84, only=lambda at: at >= 32)
    melody(s, flute, mel, 66, only=lambda at: at >= 32)
    melody(s, glock, mel, 56, only=lambda at: at >= 32)
    return s.render(loop_len(prog, 112), loop=True)


def wilds():
    s, prog, mel = Song(124), chords(WILDS_CH), line(WILDS)
    strings, pizz, gtr, bass = s.part(48, 80, 64, 80), s.part(45, 80, 86, 60), s.part(25, 72, 40), s.part(33, 96, 64, 20)
    oboe, horn, violin, flute = s.part(68, 88, 56, 70), s.part(60, 90, 80, 75), s.part(40, 82, 48, 75), s.part(73, 84, 70, 70)
    kit = s.part(0, 88, 64, 40, drums=True)
    pads(s, strings, prog, 56)
    for i, (root, n) in enumerate(prog):
        b = i*4
        for k in (0, 1, 1.5, 2.5, 3, 3.5):
            for j, m in enumerate(n): s.note(gtr, b + k + j*0.012, m, 0.4, 60 if k % 1 else 72)
        for k in (0.5, 1.5, 2.5, 3.5): s.note(pizz, b + k, n[2] if k < 2 else n[1], 0.3, 66)
        for k, m in ((0, root), (1, root), (1.5, root + 7), (2.5, root + 12), (3, root + 7)): s.note(bass, b + k, m, 0.4, 88)
        for k in (0, 1.5, 2): s.note(kit, b + k, 36, 0.2, 82)
        for k in (1, 3): s.note(kit, b + k, 38, 0.2, 70)
        for k in range(8): s.note(kit, b + k*0.5, 42, 0.1, 54 if k % 2 == 0 else 38)
        for k in range(4): s.note(kit, b + k + 0.5, 54, 0.1, 40)
        if i % 8 == 0: s.note(kit, b, 49, 1.0, 62)
    melody(s, oboe, mel, 90, only=lambda at: at < 32)
    melody(s, violin, mel, 88, only=lambda at: at >= 32)
    melody(s, flute, mel, 68, only=lambda at: at >= 32)
    for i, (_, n) in enumerate(prog[8:], 8): s.note(horn, i*4, n[0] - 12, 3.8, 66)
    return s.render(loop_len(prog, 124), loop=True)


def cave():
    s, prog, mel = Song(80), chords(CAVE_CH), line(CAVE)
    pad, choir, harp = s.part(89, 75, 64, 90), s.part(52, 50, 64, 110), s.part(46, 78, 44, 100)
    celesta, vibes, low = s.part(8, 92, 72, 115), s.part(11, 60, 88, 110), s.part(43, 70, 64, 60)
    kit = s.part(0, 70, 64, 110, drums=True)
    pads(s, pad, prog, 56)
    pads(s, choir, prog, 42, (0, 2))
    for i, (root, n) in enumerate(prog):
        b = i*4
        s.note(low, b, root, 3.8, 52)
        for k, m in enumerate((n[0], n[2], n[1] + 12, n[2] + 12)): s.note(harp, b + k*0.75, m, 1.5, 58 - k*4)
        s.note(vibes, b + 3, n[1] + 12, 1.0, 44)
        if i % 2: s.note(kit, b + 2.5, 81, 1.0, 34)
    melody(s, celesta, mel, 82)
    return s.render(loop_len(prog, 80), loop=True)


def battle():
    """Intense version: faster, double-time strings, low brass, choir, chugging guitar, heavier kit."""
    bpm = 186
    s, prog, mel = Song(bpm), chords(BATTLE_CH), line(BATTLE)
    strings, brass, bass = s.part(48, 105, 40, 40), s.part(61, 104, 82, 45), s.part(34, 108, 64, 5)
    trumpet, lead, high = s.part(56, 112, 68, 50), s.part(81, 70, 56, 35), s.part(40, 92, 46, 50)
    low, choir, timp = s.part(57, 100, 72, 45), s.part(52, 92, 64, 80), s.part(47, 118, 64, 55)
    chug, gtr, hit = s.part(29, 74, 24, 15), s.part(30, 70, 104, 25), s.part(55, 92, 64, 45)
    kit = s.part(0, 120, 64, 25, drums=True)
    for i, (root, n) in enumerate(prog):
        b, late = i*4, i >= 8
        for k in range(16):                                      # sixteenth-note string drive
            s.note(strings, b + k*0.25, n[(0, 2, 1, 2)[k % 4]] + (12 if late and k % 8 >= 4 else 0), 0.18, 108 if k % 4 == 0 else 74)
        for k in (0, 0.75, 1.5, 2.5, 3, 3.5):
            for m in n: s.note(brass, b + k, m, 0.22, 104 if k in (0, 1.5, 3) else 88)
        s.note(low, b, root + 12, 1.4, 108)
        s.note(low, b + 1.5, root + 12, 1.4, 100)
        s.note(low, b + 3, root + 11 if i % 4 == 3 else root + 19, 0.9, 104)
        for k in range(16): s.note(bass, b + k*0.25, root + (12 if k % 8 == 6 else 0), 0.2, 112 if k % 4 == 0 else 90)
        for k in range(8):
            for m in (root + 12, root + 19): s.note(chug, b + k*0.5, m, 0.22, 104 if k % 2 == 0 else 78)
        for k in (0, 0.5, 0.75, 1.5, 2, 2.5, 2.75, 3.5): s.note(kit, b + k, 36, 0.12, 122)
        for k in (1, 3):
            s.note(kit, b + k, 38, 0.15, 127)
            s.note(kit, b + k, 40, 0.15, 96)
        for k in range(16): s.note(kit, b + k*0.25, 51 if late else 42, 0.08, 78 if k % 4 == 0 else 46)
        if i % 2 == 0: s.note(kit, b, 49, 1.5, 108)
        for k, v in ((0, 118), (1.5, 96), (2.5, 84)): s.note(timp, b + k, root, 0.6, v)
        if i % 4 == 0: s.note(hit, b, root + 24, 0.5, 112)
        if i % 4 == 3:
            for k in range(8): s.note(kit, b + 2 + k*0.25, (50, 50, 48, 48, 45, 45, 43, 41)[k], 0.2, 92 + k*5)
            for k in range(8): s.note(timp, b + 2 + k*0.25, root, 0.2, 70 + k*8)
        if late:
            for m in n: s.note(choir, b, m + 12, 3.9, 100)
            for m in (root + 12, root + 19): s.note(gtr, b, m, 3.8, 92)
    melody(s, trumpet, mel, 118)
    melody(s, lead, mel, 84, octave=-1)
    melody(s, high, mel, 90, only=lambda at: at >= 32)
    return s.render(loop_len(prog, bpm), loop=True)


def fanfare(bpm, seconds, win):
    s = Song(bpm)
    brass, trumpet, strings, timp, glock = s.part(61, 105), s.part(56, 100), s.part(48, 90, 64, 90), s.part(47, 105), s.part(9, 75)
    oboe, low = s.part(68, 95, 60, 90), s.part(43, 80)
    kit = s.part(0, 95, drums=True)
    if win:
        for at, m, ln in ((0, 67, .3), (.33, 67, .3), (.66, 67, .3), (1, 72, .9), (2, 70, .45), (2.5, 71, .45), (3, 72, .45), (3.5, 76, 3)):
            s.note(trumpet, at, m + 12, ln, 108)
            for h in (m, m - 5): s.note(brass, at, h, ln, 88)
        for at, root, ln in ((0, 48, 1), (1, 53, 1), (2, 55, 1.5), (3.5, 48, 3)):
            s.note(timp, at, root - 12, ln, 100)
            for m in (root + 12, root + 16, root + 19): s.note(strings, at, m, ln, 72)
        s.note(kit, 3.5, 49, 2, 100)
        for k, m in enumerate((84, 88, 91, 96)): s.note(glock, 3.5 + k*.12, m, .6, 70)
    else:
        for at, m, ln in ((0, 76, .9), (1, 74, .9), (2, 71, .9), (3, 69, 2.5)): s.note(oboe, at, m, ln, 88)
        for at, ns, ln in ((0, (57, 60, 64), 2), (2, (52, 56, 59), 1), (3, (57, 60, 64), 2.5)):
            for m in ns: s.note(strings, at, m, ln, 66)
            s.note(low, at, ns[0] - 24, ln, 70)
    return s.render(seconds)


# ---------------- effects ----------------
def stereo(x): return np.column_stack([x, x])


def mix(total, parts):
    """parts: (time, stereo or mono signal, gain)."""
    buf = np.zeros((int(total*SR), 2))
    for at, x, g in parts:
        if x.ndim == 1: x = stereo(x)
        i = int(at*SR)
        x = x[:len(buf) - i]
        buf[i:i + len(x)] += x*g
    fade = int(0.02*SR)
    buf[-fade:] *= np.linspace(1, 0, fade)[:, None]
    return buf


def inst(total, parts, reverb=50):
    """parts: (program, [(time_s, note, dur_s, vel)]). At 60 bpm a beat is a second."""
    s = Song(60)
    for prog, notes in parts:
        c = s.part(prog, 110, 64, reverb)
        for at, m, d, v in notes: s.note(c, at, m, d, v)
    return s.render(total)


def arp(notes, step, d=0.5, vel=90, at=0.0): return [(at + i*step, m, d, vel) for i, m in enumerate(notes)]


def step(kind, v):
    j = 1 + 0.06*(v - 1.5)
    if kind == "grass":
        return base.seq(0.18, [(0, burst(0.14, 1500*j, 7000, 0.035, 0.012), 0.8), (0.025, burst(0.1, 2500, 9000*j, 0.025), 0.5), (0, tone(140*j, 80, 0.07, 0.02), 0.35)])
    if kind == "stone":
        return base.seq(0.14, [(0, burst(0.04, 1800*j, 6000, 0.008), 0.9), (0, tone(220*j, 110, 0.07, 0.018), 0.6), (0.03, burst(0.07, 800, 3000*j, 0.02), 0.25)])
    return base.seq(0.22, [(0, tone(190*j, 150*j, 0.18, 0.04), 0.8), (0, tone(410*j, 380*j, 0.12, 0.025), 0.35), (0, burst(0.03, 500, 2500, 0.008), 0.5)])


def whoosh(d, lo, hi, peak=0.6): return noise(d, lo, hi) * np.interp(np.linspace(0, 1, int(d*SR)), [0, peak, 1], [0, 1, 0])**2


def thud(f0, f1, d, decay): return tone(f0, f1, d, decay)


def effects():
    e = {
        "ui_click": inst(0.18, [(12, [(0, 84, .08, 80)])], 20),
        "ui_confirm": inst(0.5, [(8, [(0, 79, .1, 90), (.07, 86, .3, 95)])]),
        "ui_cancel": inst(0.45, [(8, [(0, 79, .1, 85), (.08, 72, .25, 80)])]),
        "ui_open": inst(0.6, [(46, arp([72, 76, 79, 84], .04, .4, 80))]),
        "ui_close": inst(0.5, [(46, arp([84, 79, 76, 72], .04, .3, 70))]),
        "toast_ok": inst(0.8, [(9, [(0, 84, .2, 80), (.1, 91, .5, 85)])]),
        "toast_error": inst(0.55, [(12, [(0, 50, .15, 100), (.16, 49, .25, 100)])], 25),
        "encounter": mix(1.6, [(0, inst(1.6, [(55, [(0, 57, .25, 115), (.95, 69, .5, 120)]), (44, arp([64, 67, 70, 73, 76, 79], .15, .2, 100))]), 1),
                               (0, whoosh(0.95, 500, 9000, 0.95), 0.35), (0.95, thud(120, 40, 0.5, 0.15), 0.6), (0.95, burst(0.6, 3000, 14000, 0.15), 0.25)]),
        "hit_light": mix(0.3, [(0, burst(0.12, 900, 8000, 0.02), 0.5), (0, thud(240, 80, 0.12, 0.035), 0.6), (0, inst(0.3, [(115, [(0, 76, .1, 90)])], 25), 0.8)]),
        "hit_heavy": mix(0.7, [(0, burst(0.25, 200, 5000, 0.05), 0.6), (0, thud(150, 36, 0.45, 0.12), 0.9), (0, inst(0.7, [(116, [(0, 40, .4, 120)])], 60), 0.9)]),
        "hit_crit": mix(1.0, [(0, whoosh(0.08, 2000, 12000), 0.4), (0.07, burst(0.3, 300, 12000, 0.06), 0.7), (0.07, thud(170, 34, 0.5, 0.14), 1),
                              (0.07, inst(0.9, [(116, [(0, 36, .5, 127)]), (9, [(0, 96, .5, 100)])], 70), 0.9)]),
        "card_play": mix(0.35, [(0, whoosh(0.16, 1500, 11000, 0.7), 0.7), (0.13, burst(0.06, 2500, 8000, 0.012), 0.5), (0.13, inst(0.2, [(12, [(0, 91, .06, 60)])], 20), 0.5)]),
        "guard": inst(0.9, [(14, [(0, 55, .5, 100)]), (61, [(0, 55, .25, 80), (0, 62, .25, 80)])], 60),
        "buff": inst(1.0, [(46, arp([60, 64, 67, 72, 76, 79, 84], .05, .5, 90)), (48, [(0, 72, .6, 70), (0, 76, .6, 70)])], 70),
        "debuff": inst(1.0, [(11, arp([79, 75, 72, 69, 66], .08, .4, 95)), (44, [(.1, 48, .6, 80), (.1, 54, .6, 80)])], 70),
        "heal": inst(2.0, [(8, arp([83, 83, 79, 86], .16, .5, 95)), (46, arp([59, 62, 67, 71, 74], .09, .8, 70, .6)), (48, [(.6, 67, 1.0, 60), (.6, 74, 1.0, 60)])], 90),
        "flee": mix(0.5, [(i*0.09, whoosh(0.09, 900, 7000), 0.8 - i*0.15) for i in range(4)]),
        "faint": mix(1.3, [(0, inst(1.3, [(71, arp([72, 68, 65, 60], .14, .2, 90))], 70), 1), (0.62, thud(110, 35, 0.4, 0.12), 0.7), (0.62, burst(0.3, 100, 1500, 0.08), 0.4)]),
        "capsule_throw": mix(0.5, [(0, whoosh(0.42, 700, 6000, 0.55), 0.8), (0, sweep(500, 900, 0.3)*env(int(.3*SR), 0.1, 0.1), 0.12)]),
        "capsule_shake": mix(0.4, [(0, inst(0.3, [(115, [(0, 72, .08, 90)])], 20), 1), (0.13, inst(0.25, [(115, [(0, 67, .08, 80)])], 20), 1), (0, burst(0.04, 1500, 6000, 0.008), 0.25)]),
        "capsule_success": mix(2.0, [(0, burst(0.05, 3000, 9000, 0.01), 0.4), (0.2, inst(1.8, [(56, [(0, 72, .12, 100), (.15, 72, .12, 100), (.3, 72, .12, 100), (.45, 79, .8, 110)]),
                                     (48, [(.45, 64, .8, 70), (.45, 72, .8, 70)]), (9, arp([84, 88, 91, 96], .09, .4, 80, .45))], 70), 1)]),
        "capsule_fail": mix(0.8, [(0, burst(0.18, 800, 11000, 0.04), 0.7), (0.05, inst(0.7, [(57, [(0, 55, .18, 90), (.18, 50, .3, 90)])], 40), 0.9)]),
        "levelup": inst(2.2, [(46, arp([55, 60, 64, 67, 72, 76, 79, 84], .045, .6, 80)), (56, [(.36, 76, .12, 100), (.5, 79, .12, 100), (.64, 84, .9, 112)]),
                              (61, [(.64, 64, .9, 85), (.64, 72, .9, 85)]), (47, [(.64, 36, .7, 100)]), (9, [(.64, 96, .8, 80)])], 75),
        "gate_open": mix(2.8, [(0, noise(1.8, 50, 400)*env(int(1.8*SR), 0.3, 0.5), 0.6), (0, inst(2.8, [(47, [(0, 36, .3, 70), (.4, 36, .3, 85), (.8, 36, .3, 100), (1.6, 41, .8, 120)]),
                                       (14, [(1.6, 60, 1.0, 90)]), (61, [(1.6, 60, .9, 85), (1.6, 67, .9, 85), (1.6, 72, .9, 85)])], 90), 1)]),
    }
    for kind in ("grass", "stone", "wood"):
        for v in range(4):
            e[f"step_{kind}_{v+1}"] = stereo(step(kind, v))
    return e


# ---------------- output ----------------
def save(name, x, peak_db, lufs=None):
    if x.ndim == 1: x = stereo(x)
    x = x / (np.abs(x).max() + 1e-9) * 10 ** (peak_db / 20)
    raw = ["-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-"]
    pcm = (x * 32767).astype("<i2").tobytes()
    cmd = ["ffmpeg", "-v", "error", "-y", *raw]
    if lufs is not None:
        probe = subprocess.run(["ffmpeg", *raw, "-af", "ebur128", "-f", "null", "-"], input=pcm, capture_output=True).stderr.decode()
        now = float(probe.rsplit("I:", 1)[1].split()[0])
        cmd += ["-af", f"volume={lufs - now:.2f}dB,alimiter=limit=0.84:level=false"]
    subprocess.run(cmd + ["-c:a", "aac", "-b:a", "128k", str(OUT / f"PH_{name}.m4a")], input=pcm, check=True)


def main():
    OUT.mkdir(exist_ok=True)
    fx = effects()
    for name, x in fx.items():
        is_step = name.startswith("step_")
        save(name if is_step else f"sfx_{name}", x, -9 if is_step else -4)
    amb = {}
    for n, f in (("amb_plaza", base.amb_plaza), ("amb_forest", base.amb_forest), ("amb_water", base.amb_water), ("amb_cave", base.amb_cave)):
        amb[n] = np.column_stack([f(), f()])          # two takes make a wide stereo bed
        save(n, amb[n], -8, -24)
    mus = {"mus_plaza": plaza(), "mus_wilds": wilds(), "mus_cave": cave(), "mus_battle": battle(),
           "mus_victory": fanfare(132, 4.2, True), "mus_defeat": fanfare(84, 4.6, False)}
    for name, x in mus.items():
        save(name, x, -3, -15 if name == "mus_battle" else -17)

    def norm(x, g): return x / np.abs(x).max() * g

    def reel(name, m, a, surface, cues, d=24.0):
        buf = np.zeros((int(d*SR), 2))
        for src, g in ((m, 0.6), (a, 0.16)):
            if src is None: continue
            buf += norm(np.tile(src, (int(np.ceil(len(buf)/len(src))), 1))[:len(buf)], g)
        pieces = [(at, norm(fx[c], 0.45)) for at, c in cues]
        if surface:
            pieces += [(5 + i*0.375, norm(fx[f"step_{surface}_{i % 4 + 1}"], 0.14)) for i in range(16)]
        for at, x in pieces:
            i = int(at*SR)
            buf[i:i + len(x)] += x[:len(buf) - i]
        buf *= env(len(buf), 0.3, 1.5)[:, None]
        save(name, buf, -2)

    reel("reel_1_plaza", mus["mus_plaza"], amb["amb_plaza"], "stone", [(13, "ui_open"), (14.2, "ui_click"), (15, "ui_confirm"), (18, "heal")])
    reel("reel_2_forest", mus["mus_wilds"], amb["amb_forest"], "grass", [(13, "encounter")])
    reel("reel_3_river", mus["mus_wilds"][int(len(mus["mus_wilds"])/2):], amb["amb_water"], "wood", [(14, "toast_ok")])
    reel("reel_4_cave", mus["mus_cave"], amb["amb_cave"], "stone", [(15, "gate_open")])
    reel("reel_5_battle", mus["mus_battle"], None, None,
         [(2, "card_play"), (2.4, "hit_light"), (4.5, "card_play"), (4.9, "hit_crit"), (7, "guard"), (9, "debuff"), (11, "hit_heavy"),
          (13, "capsule_throw"), (13.6, "capsule_shake"), (14.5, "capsule_shake"), (15.4, "capsule_shake"), (16.4, "capsule_success"), (20, "levelup")])


if __name__ == "__main__":
    main()
