# Tamer walk v6 (interim, procedural, zero credits) — ART, 2026-12-25

Replaces `world_ph__tamer_sheet_v3.png` with `world_ph__tamer_sheet_v4.png` (same 16x4 layout, 96x144 frames, pivot (48,128): idle 0–5, walk 6–13, stop 14, start 15). Generator: `tools/art/make_tamer_walk_v6.py` (`OUT=<dir> python3 tools/art/make_tamer_walk_v6.py`). Still the grey mannequin: this is a motion fix, not painted art (B1 is separate).

## What changed vs v3 (QA checks a–d)
| Check | v3 (live) | v6 |
|---|---|---|
| Sole row, every frame, every direction (alpha bottom) | down 127–139, up 128–139, left/right 133 | **128 in all 16 columns x 4 rows** |
| Planted foot | moved on screen y in up/down (depth projection) | stays on the baseline; only the lifted foot rises (up/down) |
| Leg stretch | IK reach clamped (hip-ankle > bone sum) | longer bones (26+26) so the stride is reachable; hip lifted 4.5 px so the sole sits on the pivot |
| Ground per cycle (two steps) | 40 px up/down, 64 px left/right (5.8 / 3.6 cycles/s at 3.6 tiles/s) | **96 px all four directions = 2.4 cycles/s at 3.6 tiles/s** |
| Side-view stance foot slide | n/a | 4.5 px per half cycle (measured, generator `drift`) |
| Bob | 1.4 px | 1.4 px, two per cycle, even |
| Idle / stop | sole 130 / 133 | sole 128, stop and start poses on the same baseline |

## Honest limits
- **Cadence is 2.4 cycles/s, not QA's 1.8.** 1.8 needs 128 px per cycle = a 64 px step on a figure whose legs are 52 px: a lunge (tried: first render looked like a squat-lunge). At 128 the side-view feet would slide ~20 px per step instead of 3 px. The constant is one line per direction (`GROUND_PX_PER_CYCLE` in `src/world/tamer.ts` and `src/art/tamer.ts`); the alternative is a slower walk speed (server rule, Director's call). 
- Up/down: the planted foot does not travel on screen (classic style), so the ground slides under it; that is the same convention as classic top-down RPGs and what the baseline rule asks for.
- Not a painted sprite. Not tested on a device or by a human. GIFs are at 256 px/s (game straight speed is about 230 px/s).

Files: `contact_sheet_4dir.png` (rows down, up, left, right; columns 8 walk frames then stop, start), `walk_<dir>_normal.gif`, `transition_down_idle_start_walk_stop_idle.gif`.

## Revision 2 (QA fixes after review of e1d6824)
- Front/back arms: swing angle x2.4 with depth foreshortening, hands travel several px in screen y (opposite arms), slight asymmetry in size read.
- Standing (idle, stop) hip raised to 57 px (walk mean 54) so the legs stand straight; before, idle side view looked crouched. Walk-to-idle hip step is 3 px on the stop/idle pose only.
- Bones 26.5+26.5, half-stride 42; sole row still 128 in all 64 frames.
