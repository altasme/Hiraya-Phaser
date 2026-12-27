#!/usr/bin/env python3
"""PH_ SFX option C: modern creature-battle style (bright FM tones, punchy layered hits, short jingles). Original designs.
Synthesis plus FluidR3 GM (Frank Wen, MIT). Writes to ./sfx_c/."""
from pathlib import Path
import numpy as np
import make_modern as m
from make_drafts import SR, noise, sweep, env

OUT = Path(__file__).resolve().parent / "sfx_c"
rng = np.random.default_rng(21)


def T(d): return np.arange(int(d*SR))/SR
def hz(n): return 440*2**((n-69)/12)


def fm(f0, d, ratio=2.0, index=2.0, f1=None, decay=None, a=0.002, idecay=0.08):
    """Two-operator FM: the glassy, punchy digital colour of current handheld and console games."""
    x = T(d)
    f = f0 * ((f1 or f0)/f0) ** (x/d)
    p = 2*np.pi*np.cumsum(f)/SR
    y = np.sin(p + index*np.exp(-x/idecay)*np.sin(ratio*p))
    return y * env(len(x), a, min(0.03, d/3), decay or d/2.5)


def nz(d, lo, hi, decay, a=0.001): return noise(d, lo, hi) * env(int(d*SR), a, min(0.03, d/3), decay)
def air(d, lo, hi, peak=0.6): return noise(d, lo, hi) * np.interp(np.linspace(0, 1, int(d*SR)), [0, peak, 1], [0, 1, 0])**2
def punch(f0, f1, d, decay, drive=2.5): return np.tanh(drive*sweep(f0, f1, d)) * env(int(d*SR), 0.001, 0.02, decay)


def reverb(x, secs=0.6, wet=0.18):
    n = int(secs*SR)
    out = np.zeros((len(x)+n, 2))
    for ch in range(2):
        ir = rng.standard_normal(n)*np.exp(-np.arange(n)/SR/(secs/6))
        ir = np.convolve(ir, np.ones(6)/6, "same")
        ir[:int(0.012*SR)] = 0
        size = 1 << int(np.ceil(np.log2(len(x)+n)))
        tail = np.fft.irfft(np.fft.rfft(x, size)*np.fft.rfft(ir, size), size)[:len(x)+n]
        tail *= np.abs(x).max()/(np.abs(tail).max()+1e-9)
        out[:, ch] = tail*wet
    out[:len(x)] += x[:, None]
    fade = int(0.05*SR)
    out[-fade:] *= np.linspace(1, 0, fade)[:, None]
    return out


def lay(total, parts):
    buf = np.zeros(int(total*SR))
    for at, x, g in parts:
        i = int(at*SR)
        x = x[:len(buf)-i]
        buf[i:i+len(x)] += x*g
    return buf


def run(notes, step, d, ratio=2.0, index=1.5): return [(i*step, fm(hz(n), d, ratio, index), 0.6) for i, n in enumerate(notes)]


def stars(at, d, n, lo=88, hi=103, g=0.22):
    return [(at + rng.uniform(0, d), fm(hz(rng.integers(lo, hi)), 0.14, 3.0, 1.0), g) for _ in range(n)]


def effects():
    s = {}

    def add(name, total, parts, secs=0.35, wet=0.12): s[name] = reverb(lay(total, parts), secs, wet)

    add("ui_click", .09, [(0, fm(hz(93), .06, 2, 1.2, decay=.018), 1)], .15, .08)
    add("ui_confirm", .22, run([88, 95], .055, .14), .3)
    add("ui_cancel", .2, run([86, 79], .06, .13), .25)
    add("ui_open", .3, run([81, 85, 88, 93], .032, .12) + [(0, air(.18, 3000, 12000, .8), .25)])
    add("ui_close", .28, run([93, 88, 85, 81], .03, .1) + [(0, air(.16, 2000, 9000, .2), .25)])
    add("toast_ok", .5, run([84, 91, 96], .07, .28, 3.0), .5, .18)
    add("toast_error", .45, [(0, fm(hz(52), .14, 1.5, 3, idecay=.5), 1), (.17, fm(hz(49), .2, 1.5, 3, idecay=.5), 1)])
    add("encounter", 1.7, [(i*.055, fm(hz(n), .09, 1.0, 3.0), .5) for i, n in enumerate([64, 70, 65, 71, 66, 72, 67, 73, 68, 74, 69, 75, 70, 76])]
        + [(.35, air(.5, 800, 12000, .97), .5), (.84, punch(130, 38, .6, .18), 1), (.84, nz(.7, 1500, 14000, .18), .5)]
        + [(.84, fm(hz(n), .75, 1.0, 2.5, decay=.3, idecay=.4), .3) for n in (57, 64, 69, 76)], .9, .22)
    add("card_play", .34, [(0, air(.16, 1500, 12000, .8), .8), (.12, fm(hz(91), .14, 2, 2, decay=.04), .7), (.12, nz(.05, 3000, 10000, .01), .5)])
    add("hit_light", .24, [(0, nz(.035, 2000, 12000, .008), 1), (0, punch(520, 140, .09, .025), .7), (0, nz(.1, 500, 4000, .025), .7)], .25)
    add("hit_heavy", .55, [(0, nz(.04, 1500, 11000, .01), 1), (0, punch(180, 42, .4, .11, 3.5), 1), (.005, nz(.3, 120, 2500, .075), .9), (.05, nz(.15, 900, 5000, .04), .4)], .5, .16)
    add("hit_crit", .95, [(0, sweep(1800, 7000, .07)*env(int(.07*SR), .01, .01), .3), (.075, nz(.05, 2500, 15000, .012), 1), (.075, punch(200, 34, .55, .16, 4), 1),
                          (.075, nz(.4, 150, 6000, .09), .9), (.17, punch(120, 40, .25, .07), .6), (.075, fm(hz(96), .45, 3.5, 2.5, decay=.14), .35)], .7, .2)
    add("guard", .7, [(0, nz(.04, 2000, 12000, .008), .7), (0, fm(hz(76), .55, 1.41, 3.0, decay=.18, idecay=.3), .7), (0, fm(hz(88), .45, 2.76, 1.5, decay=.14), .4), (0, punch(300, 180, .08, .02), .5)], .6, .2)
    add("buff", .95, run([72, 76, 79, 84, 88, 91, 96], .05, .2, 2.0, 1.2) + [(0, air(.6, 2000, 11000, .9), .2), (0, fm(hz(60), .7, 1, 1.5, f1=hz(72), decay=.5), .25)] + stars(.3, .35, 8), .8, .25)
    add("debuff", .95, run([87, 83, 80, 75, 71, 68, 63], .06, .2, 1.5, 2.5) + [(0, fm(hz(64), .75, 0.5, 4.0, f1=hz(40), decay=.4, idecay=1), .45)], .7, .2)
    add("heal", 1.6, run([79, 83, 86, 91], .13, .45, 3.0, 1.0) + run([86, 91, 95], .13, .5, 3.0, .8)[0:0]
        + [(.56 + i*.11, fm(hz(n), .6, 3.0, .8), .45) for i, n in enumerate([86, 93, 98])] + stars(.5, .7, 14), 1.0, .28)
    add("flee", .6, [(i*.075, nz(.05, 400, 3500, .014), .9 - i*.1) for i in range(5)] + [(.22, air(.3, 1000, 10000, .5), .6), (0, fm(hz(72), .35, 1, 1.5, f1=hz(91), decay=.2), .3)])
    add("faint", 1.2, [(0, fm(hz(76), .16, 1.0, 3.0, f1=hz(72), idecay=.3), .7), (.17, fm(hz(72), .6, 1.0, 3.0, f1=hz(43), decay=.35, idecay=.6), .7),
                       (.7, punch(100, 34, .35, .1), .9), (.7, nz(.4, 100, 2000, .1), .4)], .8, .2)
    add("capsule_throw", .55, [(0, air(.45, 900, 9000, .55), .7), (0, fm(hz(70), .32, 2, 1, f1=hz(94), decay=.25), .3)] + [(.06*i, nz(.02, 4000, 11000, .005), .35) for i in range(6)])
    add("capsule_shake", .5, [(0, punch(420, 250, .07, .02), .8), (0, nz(.02, 2500, 9000, .004), .7), (0, fm(hz(81), .1, 1.41, 2, decay=.025), .4),
                              (.17, punch(340, 200, .08, .022), .8), (.17, nz(.02, 2500, 9000, .004), .6), (.17, fm(hz(77), .1, 1.41, 2, decay=.025), .35)], .3)
    add("capsule_success", 1.9, [(0, nz(.025, 2000, 12000, .005), 1), (0, punch(700, 350, .06, .015), .8), (0, fm(hz(100), .25, 3, 1.5, decay=.07), .5)]
        + [(at, fm(hz(n), d, 2.0, 1.4, decay=d/1.6), g) for at, n, d, g in ((.35, 79, .13, .6), (.49, 79, .13, .6), (.63, 79, .13, .6), (.77, 84, .9, .65), (.77, 76, .9, .4), (.77, 88, .9, .35), (.77, 60, .9, .35))]
        + stars(.8, .6, 16), 1.0, .22)
    add("capsule_fail", .75, [(0, nz(.25, 800, 13000, .055), .9), (0, punch(600, 200, .1, .03), .7), (.03, fm(hz(84), .4, 1.0, 3.5, f1=hz(58), decay=.2, idecay=.4), .5), (.06, air(.35, 2000, 9000, .15), .4)], .5, .18)
    add("levelup", 1.6, run([72, 76, 79, 84], .07, .16) + [(.3, fm(hz(n), .16, 2, 1.4), .5) for n in (81, 77)] + [(.46, fm(hz(n), .16, 2, 1.4), .5) for n in (83, 79)]
        + [(.62, fm(hz(n), .85, 2, 1.4, decay=.5), g) for n, g in ((88, .55), (84, .4), (79, .35), (60, .4))] + stars(.65, .5, 12), 1.0, .24)
    add("gate_open", 2.6, [(0, air(2.0, 40, 350, .7), 1.0), (0, punch(70, 45, .3, .09), .8)] + [(.15 + i*.2, nz(.07, 300, 2500, .018), .55) for i in range(7)]
        + [(1.55, punch(90, 32, .6, .2), 1)] + [(1.6 + i*.09, fm(hz(n), .8, 2, 1.0, decay=.4), .4) for i, n in enumerate([72, 79, 84, 88])] + stars(1.7, .6, 12), 1.2, .28)
    for kind in ("grass", "stone", "wood"):
        for v in range(4):
            j = 1 + 0.07*(v-1.5)
            if kind == "grass":
                p = [(rng.uniform(0, .05), nz(.022, 3000*j, 11000, .005), .5) for _ in range(7)] + [(0, nz(.1, 900, 3500*j, .025, .012), .5)]
            elif kind == "stone":
                p = [(0, nz(.018, 2500*j, 10000, .004), .9), (0, punch(560*j, 260, .045, .01, 1.5), .5)]
            else:
                p = [(0, punch(170*j, 120*j, .12, .035, 1.5), .8), (0, fm(hz(55)*j, .12, 1.41, 1.2, decay=.03), .4), (0, nz(.03, 600, 3000, .007), .4)]
            s[f"step_{kind}_{v+1}"] = reverb(lay(.17, p), .15, .06)
    return s


def main():
    OUT.mkdir(exist_ok=True)
    m.OUT = OUT
    fx = effects()
    for k, x in fx.items():
        step = k.startswith("step_")
        m.save(k if step else f"sfx_{k}", x, -9 if step else -4)

    def level(x, g): return x/np.abs(x).max()*g

    def reel(name, items):
        buf, at, rows = np.zeros((int((sum(h for *_, h in items)+3)*SR), 2)), 0.3, []
        for label, clip, hold in items:
            i = int(at*SR)
            buf[i:i+len(clip)] += clip
            if label: rows.append((at, label))
            at += hold
        m.save(name, buf[:int((at+1)*SR)], -3)
        print(name + ": " + ", ".join(f"{int(a//60)}:{a % 60:04.1f} {l}" for a, l in rows))

    for gname, cues in (("1_menus", "ui_click ui_confirm ui_cancel ui_open ui_close toast_ok toast_error"), ("2_battle", "encounter card_play hit_light hit_heavy hit_crit guard buff debuff heal flee faint"),
                        ("3_capture_rewards", "capsule_throw capsule_shake capsule_shake capsule_shake capsule_success capsule_fail levelup gate_open")):
        reel(f"sfxC_{gname}", [(c, level(fx[c], 0.8), len(fx[c])/SR + 0.5) for c in cues.split()])
    reel("sfxC_4_footsteps", [(f"step_{s}" if i == 0 else "", level(fx[f"step_{s}_{i % 4+1}"], 0.6), 0.375 + (0.8 if i == 7 else 0)) for s in ("grass", "stone", "wood") for i in range(8)])


if __name__ == "__main__":
    main()
