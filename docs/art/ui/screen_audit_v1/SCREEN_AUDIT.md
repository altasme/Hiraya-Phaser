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

## Rev 2 corrections (QA, 2026-12-27)
- Formation is a MENU screen (Back/Mid/Front slots, Reserve list, To reserve / Remove, Cancel / Save). The pre-battle "Start battle / Wild Beast ahead" screen no longer exists (encounters go straight into battle). The first Formation mock is withdrawn and replaced by `mock/m_formation2_*`.
- My Creator row below was wrong: it was based on old captures. The live Creator (`claude/sleepy-johnson-94tfy2`, `docs/design/live_shots_621ba29/creator.png`) HAS a Tamer preview, tabs and no "Option 1". The new Creator mock keeps those and only enlarges the preview, turns the options into swatches/segmented buttons and makes every control 44 px.
- The live UI is already teal Lantern & Leaf. Remaining live problems seen in `live_shots_621ba29`: 11 px text in Collection/Tamer Center/Formation/Wallet, minimap about 84 px (too small), d-pad too large and opaque, battle "YOUR TURN" caption and move card small, Wallet notes overlap ("BE activity"), empty space in Tamer Center and Formation.

## Audit, worst first
| # | Screen | Evidence | Problems found | Fix (spec) | Mockup |
|---|---|---|---|---|---|
| 1 | Starter pick | 844x390 capture | Beasts are cropped to tiny head icons in a small box; 11 px description text; whole card is mostly text; only a small CTA | 3 tall cards, full-body art 45 percent of card height, name, element chip, 3 stat bars (HP/ATK/SPD), selected card scales 1.04 with amber glow; ONE short trait line max (move long lore to a "details" tap); CTA 44 high amber | `mock/m_starter_844.png`, `_1280.png` |
| 2 | Collection ("Your Beasts") | 1920x1080 capture | Detail art is a head crop in a flat box; stats are one run-on 14 px line; list row text small; 45 percent empty space; buttons low-contrast | list left (62 px rows: portrait, name, level badge, HP bar, state), detail right (full-body art, name, chips, five stat bars, buttons 44 high); close 44x44 top right; count badge 3/40 | `mock/m_collection_*` |
| 3 | Tamer Center | 1920x1080 capture | Recover and Use Healing Potion buttons OVERLAP; tiny 11-13 px recovery text; empty middle; serif headings | row = portrait, name, level, state, HP bar + numbers, two separate 44-high buttons with 8 px gap; "Recover all" amber 44 high on top; footer chips for potions and candy | `mock/m_center_*` |
| 4 | Formation (menu) | live 844x390 shot | head crops, empty slots are blank boxes with 9 px text, reserve controls tiny | three slots Back/Mid/Front with full-body art or a dashed "+" slot, Reserve list with count, To reserve / Remove 44 high, Cancel and Save 44 high | `mock/m_formation2_*` |
| 5 | Creator | live 844x390 shot | preview is small, colour options are a tiny swatch with < > arrows, bottom row crowded | big preview with turn arrows on it, tabs 44 high, gender as segmented buttons, skin/hair colours as 40 px swatches, name + Randomise + Sign out + Create in one 44 px row | `mock/m_creator_*` |
| 6 | World HUD + minimap | live 844x390 shot | minimap about 84 px, d-pad large and opaque, no quest hint | minimap 124 px circle (about 32 percent of height) with amber ring and tap to expand, compact name plate with AP pips, Menu 44 high, quest chip, see-through 44 px d-pad, Run 66 px | `mock/m_hud_*` |
| 7 | Menu rail | live 844x390 shot | five plain text buttons, no icons, sound row cramped | right-edge rail over the dimmed world: icon + label buttons 44 high, sound row, amber Back to the world | `mock/m_rail_*` |
| 8 | Wallet | live 844x390 shot | 9-11 px text, overlapping "BE activity" labels, empty panel | two currency cards with coin badge, 32 px number, 12 px note; one footer line and a disabled amber Withdraw | `mock/m_wallet_*` |
| 9 | Dialogue | 1920x1080 capture | box is wide and low; speaker tab small; choices about 36 px | NPC portrait standing out of the box on the left, 16 px text, name tab 14 px, choices 44 high stacked on the right | `mock/m_dialogue_*` (NPC portrait is a placeholder: a Tamer concept) |
| 10 | Battle, result, taming | live battle + defeat shots 844x390 | move card and Basic Attack/Defend crowd the bottom 25 percent; "YOUR TURN" caption about 9 px; defeat dialog text small | battle: the Director-approved scale mock `mock/a2_battle_approved_reference.png`; follow the approved A art-first battle spec (`docs/design/ui_v1/UI_PLAN.md`); result = full-width banner "Victory" 28 px, Beast rewards as cards with full-body art, EXP bar animates, amber Continue; taming = capsule meter with large amber Throw | spec only |
| 11 | Loading | new key art | old loading is plain | new key art + bar + tip (`docs/art/ui/loading_v1/keyart_stage1/`) | done separately |
| 12 | Quests, Harvest confirm, login/register | captures exist, not reviewed in detail | same kit problems | adopt the kit; confirm dialogs: title 20, body 14, two 44-high buttons, danger in coral | spec only |

## What ENG builds, in order
1. `tokens.ts` + `kit.ts` default to the Lantern & Leaf set (not behind `?ui=test`) once approved; min font 12 px; 44 px control height; all sizes via u = height/390.
2. A shared `BeastArt` component that always shows full-body battler art with an element glow (fixes starter, Collection, Formation, Tamer Center at once).
3. Screens in the table order (1 to 5), then the rail and wallet, then dialogue, result, taming.
4. Check every screen at 844x390, 820x360, 1280x720 and portrait; a screenshot test per screen.

## NOT done
Mockups (844x390 and 1280x720): starter, Collection, Tamer Center, Formation (menu), Creator, menu rail, Wallet, Dialogue, World HUD + minimap; battle = the already approved reference mock. NO new mock for result/defeat, taming, quests, harvest confirm, login/register, Discovery, toasts. The world backgrounds in the rail/dialogue/HUD mocks come from an earlier retouched render and show smears at the left edge (mockup only). Nothing is in the game. Beast stat values and the "3 / 40" count in the mockups are illustrative. Portrait layout and 820x360 not mocked. Static renders only; real phone not tested.

## Rev 3 (QA: Director approved the mockup style; ENG builds from 98c6b95): remaining screens, free
New mocks in `mock/` at 844x390 and 1280x720: `m_result_*` (victory), `m_defeat_*`, `m_taming_*`, `m_quests_*`, `m_discovery_*`, `m_harvest_*`, `m_toasts_*`. Specs for ENG:
- Victory: title 36 px amber "VICTORY!", one card per party Beast (full-body art, name, level badge, EXP bar animating 300 ms, "+EXP" label), "LEVEL UP!" tag on a card that levelled, reward chips (BC, items) in one row, amber Continue 44 high. Cards stay equal width, art never cropped.
- Defeat: dark panel, coral title 30 px, fainted Beasts shown greyscale, one 12 px line ("Fainted Beasts recover at the Tamer Center. It is free."), amber Continue.
- Taming: left panel (320 px): capture chance in 40 px amber, gradient bar, one hint line, capsule count chip, big amber "Throw capsule" 56 high, ghost "Back to battle" 44 high; wild Beast large on the right with name/level/HP bar on top. Capture chance value comes from the server; 62 percent is illustrative.
- Journal: one panel with Quests / Discovery tabs (40 high), rows 58+ px with icon tile, title 15, sub-line 12, status chip, optional progress bar. Discovery shows Hidden / Locked / Found with the reason line.
- Harvest confirm: coral-edged dialog, full-body art, one irreversible-warning line, BE amount shown by the server before confirming (NO rate invented here), Keep it (ghost) and Harvest (coral) both 44 high; Harvest never the default focus.
- Toasts: 44 high pills, top-centre, 8 px colour edge by type (green success, amber quest, cyan discovery, coral error), icon + 15 px text, auto-dismiss 3 s, max 3 stacked, slide down 160 ms.
Weak points: backgrounds are placeholder (blurred forest or a retouched world render with smears; the taming mock should sit on the real battle plate); numbers are illustrative; static, not wired; defeat/quest/discovery copy is sample text (DES owns it); capsule icon is the existing HUD glyph.
