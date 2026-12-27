# PH_ audio proposal (Hiraya - Audio, 2026-12-27)

Requested by the Director through QA: immersive music and effects, free and royalty-free, existing files unless ours would be better. **Proposal only.** Nothing is wired into the game, nothing shipped, nothing spent. Cue list and playback rules: `docs/AUDIO_LIST.md`.

## How far to trust this
- **No licence page has been read.** Everything about third-party files comes from web search summaries. All of it is `[VERIFY]`.
- kenney.nl and opengameart.org returned 403 to the page reader. freesound.org's robots file disallows Claude's crawler, so it was not used (one search page was fetched before that was checked; nothing from it is used). pixabay.com returned 403. Auto mode then blocked a check of other hosts and a GitHub search for Kenney copies; that was not retried.
- **Nobody has listened to anything.** Candidates were picked from titles and descriptions. The drafts were checked for length and loudness only.
- Preview = open the linked page in a browser. No link given means the search did not return a clear one.

## Style (Director, 2026-12-27: "more pokemon-like")
Drafts redone in a handheld style: square-wave tunes, triangle bass, fast broken chords, short fanfares, quiet ambience and footsteps under the music. All melodies are original; nothing is taken from Pokemon. The earlier soft-synth drafts are in commit 516c8db. Among existing files, "8-Bit Battle Loop" (Wolfgang_, [page](https://opengameart.org/content/8-bit-battle-loop), CC0 per search summary, `[VERIFY]`) matches this style better than the rock or orchestral candidates below.

## Immersion by area
| Area | Music | Bed | Detail |
|---|---|---|---|
| Plaza | bright march, 116 bpm | breeze, fountain, chimes | stone steps, UI, heal |
| Forest | walking route tune, 128 bpm | leaves, repeating bird calls | grass steps |
| River and lake | forest loop, shared | running water | wood steps on footbridge |
| Cave | thin, echoing lead, 84 bpm | low air, echoing drips | stone steps, gate |
| Battle | fast minor-key, 176 bpm | none, so hits stay clear | cards, hits, capture, level-up |

Cross-fade music and bed about 1.5 s at area borders; lower music about 6 dB under stings and level-up.

## Effects: use ours
| Cues | Draft (`drafts/PH_*.m4a`) | Existing alternative `[VERIFY]` | Why ours |
|---|---|---|---|
| ui_click, confirm, cancel, open, close, toast | sfx_ui_*, sfx_toast_* | Interface Sounds, Kenney, [page](https://kenney.nl/assets/interface-sounds), CC0 | one consistent palette, tiny, no third-party licence |
| encounter, hit_*, card_play, guard, buff, debuff, heal, flee, faint | sfx_* | RPG Audio, Kenney, [page](https://kenney.nl/assets/rpg-audio), CC0 | cut to our timing, can be retuned on request |
| capsule_*, levelup, gate_open | sfx_capsule_*, sfx_levelup, sfx_gate_open | none found | game-specific |
| step_grass, stone, wood (4 each) | step_* | "Fantozzi's Footsteps (Grass/Sand & Stone)", CC0, OpenGameArt; author taken to be Fantozzi, no link | ready now; **swap to recordings if they sound synthetic** |

No sand draft: sand in the game is still unconfirmed.

## Music: existing first, ours as stand-in
Our loops are simple synth sketches. A composed track is likely richer, if it passes the licence read and a listen.

| Cue | Existing candidate `[VERIFY]` | Licence per search summary | Attribution | Our sketch |
|---|---|---|---|---|
| plaza | "Town Theme RPG", cynicmusic, [page](https://opengameart.org/content/town-theme-rpg). Alternative: "Quaint Town", neonarkade, no link | CC0 both | no | mus_plaza |
| forest / river | none confirmed | - | - | mus_wilds (recommended until one is found) |
| cave | "Cave Theme", Brandon75689, no link | listed as OGA-BY 3.0 and CC0 | only if used under OGA-BY | mus_cave |
| battle | "JRPG Epic Rock Battle Theme #1", HydroGene, [page](https://opengameart.org/content/jrpg-epic-rock-battle-theme-1). Alternative: "RPG Battle Loop", iamoneabe, [page](https://opengameart.org/content/rpg-battle-loop) | CC0 both | no | mus_battle |
| victory | "Victory Theme for RPG", cynicmusic: **avoid**, the page is reported to ask for permission despite a CC0 label | unclear | - | mus_victory (use ours) |
| defeat | none found | - | - | mus_defeat (use ours) |

## Ambience: recordings preferred, ours playable now
| Bed | Existing candidate `[VERIFY]` | Licence per search summary | Attribution | Our draft |
|---|---|---|---|---|
| forest | "Forest Ambience", TinyWorlds, [page](https://opengameart.org/content/forest-ambience) (short, not a seamless loop). Also "Birds and Wind", Spring Spring, no link | CC0 both | no | amb_forest |
| river | none found | - | - | amb_water |
| cave | "Dripping water loop", OpenGameArt, author unknown, no link | not shown | unknown | amb_cave |
| plaza | none searched | - | - | amb_plaza |

## Listen first
`drafts/PH_reel_1_plaza`, `_2_forest`, `_3_river`, `_4_cave`, `_5_battle` (20 s each, all our own drafts).

## Provenance and engineering notes
- Drafts are generated by `drafts/make_drafts.py` (numpy, ffmpeg); no samples. Project-owned; needs a `_licenses.md` row only if shipped.
- Mono AAC 96 kbps. AAC padding can click at a loop point: ENG to set loop points on the decoded buffer and test on phones.

## To decide
1. Are the effect drafts good enough, and which need another pass?
2. Music: should someone open the linked pages to check licence and sound, or should we develop our own loops further?
3. To let Audio read the licence pages itself, the sites must allow it; otherwise a person has to read and record them.
