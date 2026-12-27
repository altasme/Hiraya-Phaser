# Screen audit and UI specs, direction A "Lantern & Leaf" (ART, 2026-12-27). Free. 0 credits.
Director via QA: "fix/optimize all screens professionally as if it's an AAA game". Playtest notes: tiny text in Collection/Tamer Center/Formation, empty space, small minimap, starter cards crop the Beasts.

## Method and honesty
- I cannot run the game here (no backend). Evidence = the repo's captures of the CURRENT (old, serif) UI: `docs/art/captures/ui/ui_*.png` (1920x1080), `docs/art/recovery/starter/starter_844x390_mobile_landscape.png`, `e2e/out/*` (1280x720), the formation 844x390 capture, plus the code tokens (`src/ui/tokens.ts`, `UIScene.ts`). I have NOT seen the minimap, menu rail, battle HUD or taming at 844x390 in a live run; those rows are marked "from code/other captures". QA/DES must confirm them on a device.
- Mockups are static HTML (not the game). Beast art is the approved set (battler art, never head crops).
- Audit finding that applies everywhere: the old UI is dark-timber panels with a serif (Georgia) and 11-13 px body text; the Lantern & Leaf kit (`?ui=test`) exists in `tokens.ts` but the screens do not use it yet.

## Global rules (every screen)
1. Reference size 844x390 (u = 1). Everything scales with u = height/390 (1280x720 -> u 1.85). No fixed pixel sizes.
2. Type (px at u=1, Fredoka headings / Nunito body, both bundled): title 21, name 16, body 14, label 12 (floor 12; the old 11/13 px captions go), numbers 14 bold. Never below 12 on a phone; no text smaller than 12 px anywhere.
3. Touch targets at least 44 px at u=1 (buttons 44 high, close button 44x44, list rows 56-64 high). Gap between adjacent targets 8-10 px (the old Tamer Center buttons overlap).
4. Panels: teal glass, leaf-cut corners (16 / 5), 2.5 px dark outline, solid drop shadow, faint amber inner rule. Main action = lantern amber, positive = leaf green, danger = coral, secondary = dark ghost.
5. Beasts are always shown as full-body battler art on an element-tinted glow, never as a cropped head. Element is a colour chip WITH a shape icon plus the word.
6. Fill the screen: content uses the whole panel (list left, detail right, action bar bottom); no more than 15 percent dead space.
7. Motion (ENG): panel opens with 160 ms scale 0.96 -> 1 + fade; buttons press down 2 px with a 80 ms ease; list selection slides a 120 ms highlight; bars animate 300 ms; screen change cross-fade 200 ms. Respect reduced motion.
8. Safe areas: 12 px inset from every edge at u=1, 24 px on the notch side.

## Audit, worst first
| # | Screen | Evidence | Problems found | Fix (spec) | Mockup |
|---|---|---|---|---|---|
| 1 | Starter pick | 844x390 capture | Beasts are cropped to tiny head icons in a small box; 11 px description text; whole card is mostly text; only a small CTA | 3 tall cards, full-body art 45 percent of card height, name, element chip, 3 stat bars (HP/ATK/SPD), selected card scales 1.04 with amber glow; ONE short trait line max (move long lore to a "details" tap); CTA 44 high amber | `mock/m_starter_844.png`, `_1280.png` |
| 2 | Collection ("Your Beasts") | 1920x1080 capture | Detail art is a head crop in a flat box; stats are one run-on 14 px line; list row text small; 45 percent empty space; buttons low-contrast | list left (62 px rows: portrait, name, level badge, HP bar, state), detail right (full-body art, name, chips, five stat bars, buttons 44 high); close 44x44 top right; count badge 3/40 | `mock/m_collection_*` |
| 3 | Tamer Center | 1920x1080 capture | Recover and Use Healing Potion buttons OVERLAP; tiny 11-13 px recovery text; empty middle; serif headings | row = portrait, name, level, state, HP bar + numbers, two separate 44-high buttons with 8 px gap; "Recover all" amber 44 high on top; footer chips for potions and candy | `mock/m_center_*` |
| 4 | Formation | 844x390 + 1920x1080 captures | Beasts are head crops; slot labels are 12 px serif; big dead gap between slots and the wild Beast; no relation to the real wide-V battle formation | three slots in Back/Mid/Front with full-body art, role chip, name, element + level; wild Beast card on the right in coral; "VS" between; Cancel and Start battle 44 high | `mock/m_formation_*` |
| 5 | Creator | 1920x1080 capture | NO Tamer preview; rows say "Option 1" placeholders; 13 px labels; arrows small; lots of dead space | left half: large live Tamer preview (idle loop, turn buttons); right: 5 rows with swatches or icons instead of "Option N" (skin and hair colours as colour dots, styles as thumbnails), arrows 44x44; name field 44 high; amber Start; sign out ghost | spec only |
| 6 | World HUD + minimap | from code/other captures | Minimap is small; (not seen live at 844x390) | minimap at least 96 px at u=1 (about 25 percent of height), top-right, round-cut with a 2 px outline, tap to expand to a full map; HUD nameplate compact (A art-first); d-pad and action buttons 56 px | HUD v1 already approved |
| 7 | Menu rail | 1920x1080 hub capture | Old hub is a centred column of 5 beige buttons over the world; no icons | side rail (right edge), icon + label buttons 48 px, only icon when collapsed; Collection, Formation, Tamer Center, Wallet, Discovery each have an icon from the approved set | spec only |
| 8 | Wallet | 1920x1080 capture | 12 px footnote text, flat boxes, big empty panel | two currency cards with icons (BC, BE), 28 px numbers, "Withdraw soon" as disabled amber with a short reason line at 12 px; panel sized to content | spec only |
| 9 | Dialogue | 1920x1080 capture | Text 14 px but box is wide and low; speaker tab small; choices small (about 36 px) | portrait of the speaker on the left (NPC art when it exists), 16 px text, name tab 14 px, choices 44 high stacked on the right; tap anywhere to advance | spec only |
| 10 | Battle, result, taming | e2e captures 1280x720 | (not seen at 844x390) cards take about 40 percent of the height; result/taming text not checked | follow the approved A art-first battle spec (`docs/design/ui_v1/UI_PLAN.md`); result = full-width banner "Victory" 28 px, Beast rewards as cards with full-body art, EXP bar animates, amber Continue; taming = capsule meter with large amber Throw | spec only |
| 11 | Loading | new key art | old loading is plain | new key art + bar + tip (`docs/art/ui/loading_v1/keyart_stage1/`) | done separately |
| 12 | Quests, Harvest confirm, login/register | captures exist, not reviewed in detail | same kit problems | adopt the kit; confirm dialogs: title 20, body 14, two 44-high buttons, danger in coral | spec only |

## What ENG builds, in order
1. `tokens.ts` + `kit.ts` default to the Lantern & Leaf set (not behind `?ui=test`) once approved; min font 12 px; 44 px control height; all sizes via u = height/390.
2. A shared `BeastArt` component that always shows full-body battler art with an element glow (fixes starter, Collection, Formation, Tamer Center at once).
3. Screens in the table order (1 to 5), then the rail and wallet, then dialogue, result, taming.
4. Check every screen at 844x390, 820x360, 1280x720 and portrait; a screenshot test per screen.

## NOT done
Mockups exist for screens 1 to 4 only (at 844x390 and 1280x720). Screens 5 to 12 have specs only. Nothing is in the game. Beast stat values and the "3 / 40" count in the mockups are illustrative. Portrait layout and 820x360 not mocked. Static renders only; real phone not tested.
