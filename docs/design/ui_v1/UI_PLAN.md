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

### Approved 2026-12-27, with the battle alignment rule
Director: "Approve that but ensure the beasts alignment in battle isnt like this" (bunched, overlapping beasts). Rule, binding for the game at every size:
1. One equal column per Beast, three each side with a clear centre gap. A side with fewer Beasts uses the columns nearest the centre.
2. All feet on one ground line. Each Beast is scaled to fit its column (keep aspect); Beasts never overlap each other.
3. Nameplates in one row at one height, each centred over its own Beast.
4. No button, AP box, card or label covers a Beast or nameplate.
5. Check every species in every column at 740x340, 844x390, 932x430 and 1280x720, by eye as well as by test.
