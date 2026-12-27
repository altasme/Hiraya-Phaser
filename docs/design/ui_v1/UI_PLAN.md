# Hiraya Wildlands UI plan, v1 (QA with ART, 2026-12-27)

Director: a full game UI, modern, pokemon-like, professionally made; practise free first, use credits only when it is good. **No credits are approved.**

## Direction: "Lantern & Leaf" (original; no franchise assets or layouts copied)
- The painted world and Beasts are the stars; UI frames them and never competes.
- Deep teal glass for HUD; cream paper for reading; lantern amber for the main action; one colour per element, always with an icon.
- Leaf-cut corners (two large, two small), dark outline, solid drop shadow, chunky press-down buttons.
- Fredoka headings, Nunito body (both SIL OFL). Text is always real text, never painted.
- Art is the approved Beast Batch 1 (`public/assets/beasts_approved`) only, and always the latest approved set (Director, 2026-12-27).

## Mockups (static HTML at 844x390 @2x, not yet in the game)
`ui_overview.png`, `1_world.png`, `2_menu.png`, `3_battle.png`, `4_beasts.png`; source `build.py` (needs a world screenshot and the fonts beside it). Sample values (name, stats, quest text) are illustrative.

## Screens still to design
Creation, starter pick, dialogue, battle result and taming, Party, Tamer Center, Quests, Wallet, Harvest confirm, Settings, sign-in, loading/transition, toasts and errors, desktop and portrait layouts.

## Order of work
| Phase | Work | Cost |
|---|---|---|
| 1 | Director picks or corrects the direction on these four screens | free |
| 2 | Mock the remaining screens; ART reviews | free |
| 3 | ENG: tokens + kit first (every screen inherits), then HUD, battle, Beasts, menu, the rest, behind `?ui=test`; default unchanged | free |
| 4 | Motion and feel: press, screen slides, HP drain, hit flash, tame sequence; wire sounds | free |
| 5 | ART paints ornament and icons on the proven layout | credits, separate typed approval in ART session |

ART's rough estimate for phase 5: 10-14 image sheets (frames, element and status icons, item/currency icons, bars, tab icons, battle plates, logo plate, ornament). Frames and bars may be done free by code first.

## Gate per screen
Real art at phone size; touch targets 44 px or more; text 10 px floor in the mockup (raise small labels to 11-12 on device); contrast 4.5:1; element never shown by colour alone; no overlap at 844x390, 820x360, 1280x720 and portrait; safe areas; 3v3 battle with the largest Beasts; checked in the running game on a real phone before default.

## Chosen direction (2026-12-27)
Director: "I want A but with making art more visible". **A, art first** (`a_art_first_overview.png`, `a2_*.png`, `a2.py`): same Lantern & Leaf language; nameplates about 40% smaller, cards cut to half height, see-through glass and d-pad, the menu as a side rail over the world, Beast view full-bleed. Controls stay at 44 px or more (cost badges are labels, not targets). B is not pursued.

### Approved 2026-12-27; battle positioning is the wide V
Direction A art-first approved. QA wrongly replaced the formation with a straight row; the Director: "Dude that's not our latest agreed upon battle positioning". The row rule is withdrawn.
- Positioning is the **wide V** in `src/art/battle_layout.ts` (frozen baseline, `docs/DES_PRESENTATION_RECOVERY_ACCEPTANCE.md`): front Beast is the apex near the centre; wings behind it, one higher and one lower; one shared scale, natural species sizes.
- It must keep its depth on phones. Today's phone battle shows it almost flat because the card dock takes about 40% of the height; A's half-height cards give that height back.
- Nothing overlaps a Beast or nameplate. Mockup positions come from the game's own layout (`vee_layout.mts`, `vee.json`).

**Scale chosen by the Director (2026-12-27):** `a2_battle.png`, "This visualization is a better scale". At 844x390 the shared Beast scale is about 0.26 (stage 328 px), each art kept in its own proportions. The layout there is fed the bounds of the Beast actually in each row, not the team maximum the game uses today (which gives about 0.21). Engineering must keep replacements fitting while matching this scale.
