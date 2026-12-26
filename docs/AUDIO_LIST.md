# VS-1 audio list (QA directive B4) — PROPOSED, awaiting Director approval

Updated by Hiraya - Audio on 2026-12-26. QA accepted the changes as the **working proposal**; the Director has not approved them, and production is on hold until the Director lifts "audio for later" (2026-12-25). Copied from `recovery/vs1-integrated` at b1a523c.

Status: **document only.** No audio file is in the repo (checked: `public/assets` has no audio) and none is chosen. Nothing here costs credits or money. Per CLAUDE.md, source and licence of every file are `[VERIFY]` until a real file is picked: no licence is claimed below. Placeholder names use `PH_`.

## Source options (Director picks one per group)
| Option | What | Cost | Licence risk |
|---|---|---|---|
| S1 | **Procedural** UI/combat sounds synthesised in-engine (WebAudio, seeded, no files) | none | none (original) |
| S2 | **CC0** packs (public-domain dedication) for SFX and ambience | none | low: verify each file's page says CC0 and record URL + date |
| S3 | Commissioned or generated original music | credits / money | needs Director approval |

Recommendation (cost 0 except S3):
- UI, combat, capture, level-up, toast, result stings: S1.
- Footsteps, gate: S1 first; S2 only if the Director finds them thin.
- Ambience: S2, with S1 drafts as fallback.
- Music loops: S2 first; S3 only if nothing fits. No S3 price has been checked; quote before asking.

Licences `[VERIFY]`: on 2026-12-26 the Kenney and OpenGameArt asset pages returned 403 to the page reader. No third-party file ships until its licence page has been read.

## Music (loops, phased)
| ID | Where | Mood | Source (PROPOSED) | Phase |
|---|---|---|---|---|
| PH_mus_login | Sign-in, starter, creation | warm, inviting | S3 or S2 `[VERIFY]` | 2 (phase 1 reuses plaza) |
| PH_mus_plaza | Tamer Center plaza | lively, safe | S3 or S2 `[VERIFY]` | 1 |
| PH_mus_forest | Forest | calm, airy | S3 or S2 `[VERIFY]` | 1 (wilds loop, also river) |
| PH_mus_river | River and lake | flowing, gentle | S3 or S2 `[VERIFY]` | 2 |
| PH_mus_hollow | Cave, Glimmer Hollow | mysterious, soft | S3 or S2 `[VERIFY]` | 1 |
| PH_mus_battle_wild | Wild battle | tense, driving | S3 or S2 `[VERIFY]` | 1 (also Tamer / Warden) |
| PH_mus_battle_npc | Tamer / Warden battle | heavier | S3 or S2 `[VERIFY]` | 2 |
| PH_mus_victory, PH_mus_defeat | Result screen | short sting, 2-4 s | S1 | 1 |

## Sound effects
| ID | Trigger | Source (PROPOSED) |
|---|---|---|
| PH_sfx_ui_click, _confirm, _cancel, _open, _close | buttons, menus, panels | S1 |
| PH_sfx_step_grass, _stone, _wood (footbridge), _sand `[VERIFY sand exists]` | Tamer footsteps, on walk phase 0 and 0.5 | S1, then S2 |
| PH_sfx_encounter | Canopy Iris transition start | S1 |
| PH_sfx_hit_light, _hit_heavy, _hit_crit | damage dealt | S1 |
| PH_sfx_buff, _debuff | buff / debuff (incl. poison) applied | S1 |
| PH_sfx_card_play | card played | S1 |
| PH_sfx_guard | defend / guard | S1 |
| PH_sfx_heal | healing item, rest at Tamer Center | S1 |
| PH_sfx_flee | flee attempt | S1 |
| PH_sfx_faint | Beast faints | S1 |
| PH_sfx_capsule_throw, _shake, _success, _fail | capture | S1 |
| PH_sfx_levelup | level reached | S1 |
| PH_sfx_gate_open | Cave Gate opens | S1, then S2 |
| PH_sfx_toast_ok, _toast_error | notifications | S1 |

## Ambience (loops, optional)
PH_amb_forest (birds, leaves), PH_amb_water (stream), PH_amb_cave (drip, low air): S2 `[VERIFY]`.

## Footstep timing and surfaces (for ENG)
- Fire on walk phase 0 and 0.5 (every 48 ground px, two per 96 px cycle), never on a timer. Assuming 64 px tiles: about 2.7 steps/s at 2 tiles/s, 4.8 at 3.6.
- 4-6 pitch/volume variants per surface, quiet.
- Surface: `region_ph_01` showed no surface tags; ENG to provide a tile-to-surface lookup.

## Rules for playback (for B5, ENG)
- Master, music and SFX volume sliders and a mute toggle; settings persisted locally and restored after reload.
- Browsers block audio before a first input: start on the first click or key, never autoplay.
- No sudden loud stings; SFX normalised to one target (below).
- Mute while the tab is hidden.
- Test on a real iPhone and a real Android phone.
- Format: .m4a (or .mp3), not .ogg alone (iPhone support). Music streamed, SFX preloaded.
- Proposed targets, untested: SFX peak -3 dBFS, music about -18 LUFS, ambience about -24 LUFS, total audio under 6 MB.
- Every shipped file gets a row in `public/assets/_licenses.md` (source URL, licence, date checked) before the release gate may pass.

## Decisions needed from the Director
0. Whether "audio for later" (2026-12-25) is lifted (QA is asking).
1. Source option per group (S1 / S2 / S3) and whether any music budget exists.
2. Whether footsteps and ambience are in VS-1 scope.
