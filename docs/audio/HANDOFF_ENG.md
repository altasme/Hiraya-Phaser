# Audio hand-off for Engineering (Hiraya - Audio, 2026-12-27)

Director, in the Audio session: "Use all modern audios. If there are 2 audios for 1 instance where that music is played, play it random."

## Take these files
**Updated 2026-12-27: the Director chose effects set C ("use C").** All `PH_sfx_*` and `PH_step_*` files are now set C; names and code are unchanged, so re-take the folder if you took 14cfdde.

From `claude/admiring-ritchie-m5h5qi`: `public/assets/audio/` (47 .m4a and the licence notice) and `src/audio/audio.ts`.

    git checkout origin/claude/admiring-ritchie-m5h5qi -- public/assets/audio src/audio

## Random pick
`MUSIC` and `AMBIENCE` in `audio.ts` list the variants per slot. One is picked at random each time the slot starts (repeats possible). Only battle has two today (`battle_a` original, `battle_b` intense). A new variant is one new entry.

## Hooks
| When | Call |
|---|---|
| Boot | `const audio = new GameAudio(); audio.install();` (set `base` if assets are not at `assets/audio/`) |
| Sign-in, starter, creation | `playMusic('login')` |
| World position changes | `habitatAt(...)`: `hab_dense_forest` forest, `hab_river_lake` river, `hab_cave` cave, otherwise plaza; call `playMusic(area)` and `playAmbience(area)` |
| Battle starts (wild or NPC) | `sfx('encounter')`, `playMusic('battle')`, `playAmbience('battle')` (silences the bed) |
| Battle result | `sting('victory' | 'defeat')`, then `playMusic(area)` on return |
| Battle events | `sfx('hit_light' | 'hit_heavy' | 'hit_crit' | 'card_play' | 'guard' | 'buff' | 'debuff' | 'heal' | 'faint' | 'flee' | 'capsule_*' | 'levelup')` |
| Walk phase 0 and 0.5 | `step('grass' | 'stone' | 'wood')`; needs a tile-to-surface lookup |
| Menus, toasts, gate | `sfx('ui_*')`, `sfx('toast_ok' | 'toast_error')`, `sfx('gate_open')` |
| Settings | `setVolumes({ master, music, sfx, muted })`; sliders and a mute toggle are still to be built |

## Tested
`tsc --strict` on `audio.ts`; in Chromium, all 47 files decode, loop lengths fit, and 40 battle starts picked both themes (15 / 25). **Not tested:** inside the game, on iPhone or Android, or by ear for loop seams.

## Also needed
- A `public/assets/_licenses.md` row (ART owns it): `audio/*.m4a`; made by Hiraya - Audio with `docs/audio/drafts/make_modern.py`; instruments FluidR3 GM soundfont, Frank Wen, MIT (licence text read 2026-12-27, copy in `audio/LICENSE-FluidR3.txt`); ambience and all effects and footsteps (option C, `drafts/make_sfx_c.py`) are synthesised, no soundfont.
- If a service worker precaches assets, check the size: 4.2 MB.
