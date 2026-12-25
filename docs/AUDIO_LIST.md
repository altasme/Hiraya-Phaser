# VS-1 audio list (QA directive B4) — PROPOSED, awaiting Director approval

Status: **document only.** No audio file is in the repo (checked: `public/assets` has no audio) and none is chosen. Nothing here costs credits or money. Per CLAUDE.md, source and licence of every file are `[VERIFY]` until a real file is picked: no licence is claimed below. Placeholder names use `PH_`.

## Source options (Director picks one per group)
| Option | What | Cost | Licence risk |
|---|---|---|---|
| S1 | **Procedural** UI/combat sounds synthesised in-engine (WebAudio, seeded, no files) | none | none (original) |
| S2 | **CC0** packs (public-domain dedication) for SFX and ambience | none | low: verify each file's page says CC0 and record URL + date |
| S3 | Commissioned or generated original music | credits / money | needs Director approval |

Recommendation: S1 for UI and combat SFX, S2 for ambience loops, music (S3) only if the Director approves a budget. Music is the one group with no free-and-safe default.

## Music (loops, one per area)
| ID | Where | Mood | Source (PROPOSED) |
|---|---|---|---|
| PH_mus_login | Sign-in, starter, creation | warm, inviting | S3 or S2 `[VERIFY]` |
| PH_mus_plaza | Tamer Center plaza | lively, safe | S3 or S2 `[VERIFY]` |
| PH_mus_forest | Forest | calm, airy | S3 or S2 `[VERIFY]` |
| PH_mus_river | River and lake | flowing, gentle | S3 or S2 `[VERIFY]` |
| PH_mus_hollow | Cave, Glimmer Hollow | mysterious, soft | S3 or S2 `[VERIFY]` |
| PH_mus_battle_wild | Wild battle | tense, driving | S3 or S2 `[VERIFY]` |
| PH_mus_battle_npc | Tamer / Warden battle | heavier | S3 or S2 `[VERIFY]` |
| PH_mus_victory, PH_mus_defeat | Result screen | short sting, 2-4 s | S1 or S2 |

## Sound effects
| ID | Trigger | Source (PROPOSED) |
|---|---|---|
| PH_sfx_ui_click, _hover, _confirm, _cancel, _open, _close | buttons, menus, panels | S1 |
| PH_sfx_step_grass, _stone, _sand | Tamer footsteps, tied to walk phase | S1 or S2 |
| PH_sfx_encounter | Canopy Iris transition start | S1 |
| PH_sfx_hit_light, _hit_heavy, _hit_crit | damage dealt | S1 |
| PH_sfx_status | poison / buff / debuff applied | S1 |
| PH_sfx_faint | Beast faints | S1 |
| PH_sfx_capsule_throw, _shake, _success, _fail | capture | S1 |
| PH_sfx_levelup | level reached | S1 |
| PH_sfx_gate_open | Cave Gate opens | S1 or S2 |
| PH_sfx_toast_ok, _toast_error | notifications | S1 |

## Ambience (loops, optional)
PH_amb_forest (birds, leaves), PH_amb_water (stream), PH_amb_cave (drip, low air): S2 `[VERIFY]`.

## Rules for playback (for B5, ENG)
- Master, music and SFX volume sliders and a mute toggle; settings persisted locally and restored after reload.
- Browsers block audio before a first input: start on the first click or key, never autoplay.
- No sudden loud stings; SFX normalised to one loudness target `[TBD]`.
- Mobile payload budget `[TBD]`: compressed .ogg/.m4a, music streamed, SFX preloaded.
- Every shipped file gets a row in `public/assets/_licenses.md` (source URL, licence, date checked) before the release gate may pass.

## Decisions needed from the Director
1. Source option per group (S1 / S2 / S3) and whether any music budget exists.
2. Whether footsteps and ambience are in VS-1 scope.
