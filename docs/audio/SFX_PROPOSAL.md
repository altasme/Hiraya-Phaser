# PH_ SFX proposal (Hiraya - Audio, 2026-12-27)

## Option C: modern creature-battle style (Director, 2026-12-27: "Sfx must also be modern and pokemon-like")

**Chosen by the Director on 2026-12-27 ("use C"); now in `public/assets/audio/`.** The "not in the Engineering package" and "nothing wired in" notes below are superseded for C.

One cohesive set: bright digital tones, layered punchy hits, short sparkling jingles. Original designs, nothing taken from Pokemon. Files in `drafts/sfx_c/`, generator `drafts/make_sfx_c.py` (synthesis only for the sounds; FluidR3 is not used in them). Not listened to; not in the Engineering package. A and B below are kept for comparison.

`PH_sfxC_1_menus.m4a`: 0:00.3 ui_click; 0:01.0 ui_confirm; 0:02.1 ui_cancel; 0:03.0 ui_open; 0:04.2 ui_close; 0:05.3 toast_ok; 0:06.8 toast_error

`PH_sfxC_2_battle.m4a`: 0:00.3 encounter; 0:03.4 card_play; 0:04.6 hit_light; 0:05.6 hit_heavy; 0:07.1 hit_crit; 0:09.3 guard; 0:11.1 buff; 0:13.3 debuff; 0:15.5 heal; 0:18.6 flee; 0:20.0 faint

`PH_sfxC_3_capture_rewards.m4a`: 0:00.3 capsule_throw; 0:01.7 capsule_shake; 0:03.0 capsule_shake; 0:04.3 capsule_shake; 0:05.6 capsule_success; 0:09.0 capsule_fail; 0:10.7 levelup; 0:13.8 gate_open

`PH_sfxC_4_footsteps.m4a`: 0:00.3 step_grass; 0:04.1 step_stone; 0:07.9 step_wood

Each cue has option **A** (the set now packaged for Engineering) and **B** (a new take). Pick per cue, e.g. "battle: all B, except guard A". Nothing from this proposal is wired in.

Note: the package at 14cfdde already holds the A effects and `audio.ts`; ENG should not treat A as picked.

All own-made: synthesis plus FluidR3 GM soundfont (Frank Wen, MIT, licence text read 2026-12-27). No third-party recordings. Nobody has listened to these yet.

Files are in `drafts/sfx_options/` (B singles and reels) and `drafts/modern/` (A singles). Status effects (incl. poison) use buff / debuff.

## 1. Menus and notices: `PH_sfxreel_1_menus.m4a`

| Time | Cue |
|---|---|
| 0:00.3 | ui_click A |
| 0:00.9 | ui_click B |
| 0:02.1 | ui_confirm A |
| 0:03.0 | ui_confirm B |
| 0:04.4 | ui_cancel A |
| 0:05.3 | ui_cancel B |
| 0:06.7 | ui_open A |
| 0:07.7 | ui_open B |
| 0:09.2 | ui_close A |
| 0:10.1 | ui_close B |
| 0:11.5 | toast_ok A |
| 0:12.8 | toast_ok B |
| 0:14.8 | toast_error A |
| 0:15.8 | toast_error B |

## 2. Battle: `PH_sfxreel_2_battle.m4a`

| Time | Cue |
|---|---|
| 0:00.3 | encounter A |
| 0:02.4 | encounter B |
| 0:05.3 | card_play A |
| 0:06.1 | card_play B |
| 0:07.7 | hit_light A |
| 0:08.5 | hit_light B |
| 0:09.9 | hit_heavy A |
| 0:11.0 | hit_heavy B |
| 0:12.9 | hit_crit A |
| 0:14.4 | hit_crit B |
| 0:16.8 | guard A |
| 0:18.1 | guard B |
| 0:20.1 | faint A |
| 0:21.9 | faint B |

## 3. Status, heal, flee: `PH_sfxreel_3_status_support.m4a`

| Time | Cue |
|---|---|
| 0:00.3 | buff A |
| 0:01.8 | buff B |
| 0:04.0 | debuff A |
| 0:05.4 | debuff B |
| 0:07.6 | heal A |
| 0:10.1 | heal B |
| 0:13.0 | flee A |
| 0:13.9 | flee B |

## 4. Capture: `PH_sfxreel_4_capture.m4a`

| Time | Cue |
|---|---|
| 0:00.3 | capsule_throw A |
| 0:01.2 | capsule_throw B |
| 0:02.9 | capsule_shake A |
| 0:03.8 | capsule_shake B |
| 0:05.3 | capsule_success A |
| 0:07.8 | capsule_success B |
| 0:11.1 | capsule_fail A |
| 0:12.3 | capsule_fail B |

## 5. Level-up and gate: `PH_sfxreel_5_rewards_world.m4a`

| Time | Cue |
|---|---|
| 0:00.3 | levelup A |
| 0:03.0 | levelup B |
| 0:06.5 | gate_open A |
| 0:09.7 | gate_open B |

## 6. Footsteps (walk-phase timing: every 48 px): `PH_sfxreel_6_footsteps.m4a`

| Time | Cue |
|---|---|
| 0:00.3 | step_grass A at 2 tiles/s |
| 0:04.2 | step_grass A at 3.6 tiles/s |
| 0:06.8 | step_grass B at 2 tiles/s |
| 0:10.7 | step_grass B at 3.6 tiles/s |
| 0:13.2 | step_stone A at 2 tiles/s |
| 0:17.1 | step_stone A at 3.6 tiles/s |
| 0:19.7 | step_stone B at 2 tiles/s |
| 0:23.6 | step_stone B at 3.6 tiles/s |
| 0:26.2 | step_wood A at 2 tiles/s |
| 0:30.1 | step_wood A at 3.6 tiles/s |
| 0:32.6 | step_wood B at 2 tiles/s |
| 0:36.5 | step_wood B at 3.6 tiles/s |
