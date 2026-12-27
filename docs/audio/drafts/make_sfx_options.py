#!/usr/bin/env python3
"""PH_ SFX proposal: option A (the current modern set) and option B (a second take) per cue, plus labelled reels.
Own-made: synthesis plus FluidR3 GM (Frank Wen, MIT). Writes to ./sfx_options/."""
from pathlib import Path
import numpy as np
import make_modern as m
from make_drafts import SR, noise, burst, tone, sweep, env, seq

OUT = Path(__file__).resolve().parent / "sfx_options"
inst, mix, arp, whoosh, thud = m.inst, m.mix, m.arp, m.whoosh, m.thud


def chip(notes, step=0.05, d=0.12):
    """Glassy digital blip used for the B menu sounds."""
    return seq(step*(len(notes)-1) + d, [(i*step, (tone(440*2**((n-69)/12), 440*2**((n-69)/12), d, d/3) + 0.3*tone(880*2**((n-69)/12), 880*2**((n-69)/12), d, d/6)), 0.7) for i, n in enumerate(notes)])


def sparkle(d, n, lo=2500, hi=7000, seed=3):
    r = np.random.default_rng(seed)
    return seq(d, [(r.uniform(0, d*0.8), tone(f, f*1.01, 0.09, 0.025), 0.3) for f in r.uniform(lo, hi, n)])


def b_effects():
    return {
        "ui_click": chip([96], d=0.07),
        "ui_confirm": chip([84, 91], 0.07, 0.2),
        "ui_cancel": chip([81, 74], 0.08, 0.16),
        "ui_open": mix(0.35, [(0, whoosh(0.18, 2000, 10000, 0.8), 0.4), (0.1, chip([86, 93], 0.05, 0.15), 1)]),
        "ui_close": mix(0.3, [(0, whoosh(0.18, 1200, 7000, 0.2), 0.4), (0, chip([88, 81], 0.05, 0.12), 0.8)]),
        "toast_ok": inst(0.9, [(11, arp([79, 84, 88], .08, .4, 85))], 45),
        "toast_error": inst(0.7, [(57, [(0, 46, .14, 100), (.18, 46, .3, 100)])], 25),
        "encounter": mix(1.9, [(0, inst(1.9, [(48, arp(list(range(69, 81)), .065, .12, 105)), (61, [(.85, 57, .7, 118), (.85, 64, .7, 118), (.85, 69, .7, 118)]), (47, [(.85, 33, .7, 125)])], 70), 1),
                               (0.5, whoosh(0.4, 1000, 12000, 0.95), 0.4), (0.85, burst(0.8, 2500, 15000, 0.2), 0.3)]),
        "card_play": mix(0.5, [(0, whoosh(0.2, 800, 9000, 0.8), 0.8), (0.14, inst(0.35, [(46, arp([84, 91], .02, .2, 80))], 40), 0.8)]),
        "hit_light": mix(0.3, [(0, burst(0.05, 1500, 10000, 0.01), 0.9), (0, thud(420, 120, 0.1, 0.025), 0.7)]),
        "hit_heavy": mix(0.8, [(0, burst(0.08, 800, 9000, 0.015), 0.7), (0.01, thud(110, 30, 0.6, 0.18), 1), (0.01, burst(0.35, 80, 900, 0.1), 0.8)]),
        "hit_crit": mix(1.3, [(0, sweep(2500, 6000, 0.09)*env(int(.09*SR), .02, .02), 0.25), (0.1, burst(0.4, 500, 14000, 0.08), 0.8), (0.1, thud(130, 28, 0.7, 0.2), 1),
                              (0.1, inst(1.2, [(55, [(0, 45, .3, 120)]), (14, [(0, 81, .8, 90)])], 80), 0.8)]),
        "guard": mix(0.9, [(0, burst(0.05, 2000, 9000, 0.012), 0.5), (0, inst(0.9, [(98, [(0, 76, .5, 95)]), (8, [(0, 88, .5, 80)])], 60), 1)]),
        "buff": mix(1.1, [(0, sweep(300, 1200, 0.6)*env(int(.6*SR), .25, .2), 0.2), (0.1, sparkle(0.8, 18), 0.6), (0, inst(1.1, [(89, [(0, 60, .7, 80), (0, 67, .7, 80), (0, 76, .7, 80)])], 70), 0.8)]),
        "debuff": mix(1.1, [(0, (sweep(600, 120, 0.8) + sweep(627, 126, 0.8))*env(int(.8*SR), .05, .2), 0.3), (0, inst(1.1, [(95, [(0, 46, .8, 90), (0, 47, .8, 90)])], 60), 0.8)]),
        "heal": mix(1.8, [(0, inst(1.8, [(73, arp([72, 76, 79, 84], .13, .35, 85)), (52, [(.4, 72, 1.0, 60), (.4, 79, 1.0, 60)])], 90), 1), (0.3, sparkle(1.2, 22, seed=8), 0.4)]),
        "flee": mix(0.7, [(0, whoosh(0.3, 600, 6000, 0.8), 0.6), (0, inst(0.7, [(73, arp([72, 76, 79, 84, 88], .05, .1, 90))], 30), 0.9)]),
        "faint": mix(1.4, [(0, inst(1.4, [(42, [(0, 55, .25, 95), (.25, 51, .25, 90), (.5, 48, .6, 85)])], 70), 1), (0.55, thud(90, 30, 0.5, 0.15), 0.8), (0.55, burst(0.5, 100, 2500, 0.12), 0.35)]),
        "capsule_throw": mix(0.55, [(0, whoosh(0.45, 1200, 10000, 0.6), 0.8), (0, seq(0.45, [(i*0.07, burst(0.03, 3000, 9000, 0.008), 0.5) for i in range(6)]), 0.6)]),
        "capsule_shake": mix(0.45, [(0, thud(300, 180, 0.12, 0.035), 0.8), (0, burst(0.03, 2500, 8000, 0.006), 0.5), (0.16, thud(240, 150, 0.14, 0.04), 0.7), (0.16, burst(0.03, 2500, 8000, 0.006), 0.4)]),
        "capsule_success": mix(2.2, [(0, burst(0.04, 2000, 8000, 0.008), 0.6), (0.15, sparkle(0.6, 14, seed=5), 0.5),
                                     (0.3, inst(1.9, [(73, arp([79, 84, 88], .14, .2, 100)), (61, [(.42, 67, .2, 95), (.62, 72, .9, 108), (.62, 64, .9, 90)]), (9, [(.62, 96, 1.0, 85)]), (47, [(.62, 36, .5, 95)])], 75), 1)]),
        "capsule_fail": mix(0.9, [(0, burst(0.25, 500, 12000, 0.06), 0.8), (0, sweep(1200, 200, 0.4)*env(int(.4*SR), .005, .1), 0.25), (0.1, inst(0.8, [(45, [(0, 55, .12, 100), (.14, 49, .3, 100)])], 40), 1)]),
        "levelup": inst(2.4, [(9, arp([72, 76, 79], .09, .3, 90)), (73, arp([79, 81, 83], .09, .1, 95, .3)), (56, [(.6, 84, 1.1, 110)]),
                              (48, [(.6, 60, 1.2, 80), (.6, 67, 1.2, 80), (.6, 76, 1.2, 80)]), (46, arp([60, 64, 67, 72, 76, 79, 84, 88], .035, .8, 75, .6)), (47, [(.6, 36, .8, 105)])], 80),
        "gate_open": mix(3.0, [(0, noise(2.2, 40, 250)*env(int(2.2*SR), 0.2, 0.6), 0.8), (0, seq(1.8, [(i*0.2, burst(0.08, 400, 3000, 0.02), 0.5) for i in range(8)]), 0.6),
                               (0, thud(70, 30, 0.6, 0.2), 0.9), (1.8, sparkle(1.0, 16, 1500, 4000, seed=11), 0.5), (1.8, inst(1.2, [(52, [(0, 60, .9, 85), (0, 67, .9, 85), (0, 76, .9, 85)]), (46, arp([72, 76, 79, 84], .07, .7, 80))], 90), 1)]),
    }


def b_step(kind, v):
    j = 1 + 0.07*(v - 1.5)
    if kind == "grass":                     # leafy rustle
        r = np.random.default_rng(40 + v)
        return seq(0.18, [(r.uniform(0, 0.07), burst(0.025, 3000*j, 11000, 0.006), 0.5) for _ in range(9)] + [(0, burst(0.12, 800, 3000*j, 0.03, 0.02), 0.35)])
    if kind == "stone":                     # crisp boot tap with grit
        return seq(0.14, [(0, burst(0.02, 2500*j, 10000, 0.004), 1), (0, tone(500*j, 250, 0.04, 0.009), 0.5), (0.02, burst(0.08, 3500, 9000, 0.025), 0.18)])
    return seq(0.25, [(0, tone(130*j, 100*j, 0.2, 0.05), 1), (0, tone(290*j, 270*j, 0.16, 0.035), 0.45), (0.04, burst(0.05, 300, 1500, 0.012), 0.35)])


GROUPS = [
    ("1_menus", ["ui_click", "ui_confirm", "ui_cancel", "ui_open", "ui_close", "toast_ok", "toast_error"]),
    ("2_battle", ["encounter", "card_play", "hit_light", "hit_heavy", "hit_crit", "guard", "faint"]),
    ("3_status_support", ["buff", "debuff", "heal", "flee"]),
    ("4_capture", ["capsule_throw", "capsule_shake", "capsule_success", "capsule_fail"]),
    ("5_rewards_world", ["levelup", "gate_open"]),
]


def main():
    OUT.mkdir(exist_ok=True)
    m.OUT = OUT
    a, b = m.effects(), b_effects()
    b = {k: (m.stereo(x) if x.ndim == 1 else x) for k, x in b.items()}
    for k, x in b.items():
        m.save(f"sfx_{k}_B", x, -4)
    steps_b = {f"step_{s}_{v+1}": m.stereo(b_step(s, v)) for s in ("grass", "stone", "wood") for v in range(4)}
    for k, x in steps_b.items():
        m.save(f"{k}_B", x, -9)

    def level(x, g): return x / np.abs(x).max() * g
    rows = []

    def reel(name, items):
        """items: (label, stereo clip, seconds to hold)."""
        total = sum(hold for _, _, hold in items) + 0.5
        buf, at = np.zeros((int(total*SR), 2)), 0.3
        for label, clip, hold in items:
            i = int(at*SR)
            buf[i:i + len(clip)] += clip[:len(buf) - i]
            if label: rows.append((name, at, label))
            at += hold
        m.save(name, buf, -3)

    for gname, cues in GROUPS:
        items = []
        for c in cues:
            for opt, src in (("A", a), ("B", b)):
                items.append((f"{c} {opt}", level(src[c], 0.8), len(src[c])/SR + (0.45 if opt == "A" else 1.1)))
        reel(f"sfxreel_{gname}", items)

    # footsteps at walk-phase timing: one step every 48 px. 0.375 s at 2 tiles/s, 0.208 s at 3.6 tiles/s.
    items = []
    for surf in ("grass", "stone", "wood"):
        for opt, src, suffix in (("A", a, ""), ("B", steps_b, "")):
            for speed, gap in (("2 tiles/s", 0.375), ("3.6 tiles/s", 0.2083)):
                for i in range(8):
                    clip = level(src[f"step_{surf}_{i % 4 + 1}"], 0.6)
                    last = i == 7
                    items.append((f"step_{surf} {opt} at {speed}" if i == 0 else "", clip, gap + (0.9 if last else 0)))
    reel("sfxreel_6_footsteps", items)

    for name, at, label in rows:
        print(f"{name}\t{int(at//60)}:{at % 60:04.1f}\t{label}")


if __name__ == "__main__":
    main()
