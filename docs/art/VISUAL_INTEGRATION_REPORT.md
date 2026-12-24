# Visual integration report: ART into DES's live gameplay client (Phaser repo)

Branch `art/phaser-migration` (merged with DES `main` fd3fca8). Supersedes the "sample-data" screens of `MIGRATION_REPORT.md` (those Phaser-drawn UI screens were removed; the real panels are DES's DOM panels, restyled).

## 1. What was integrated (and who owns what)
| Area | Owner of behaviour | ART contribution |
|---|---|---|
| World movement, NPC/POI interaction, gate state, server sync | DES (`src/world/*`, `scenes/world.ts`) | `src/art/WorldArt.ts`: Town v2 painted world (baked ground, water, y-sorted props, landmarks, lamps, both gate variants), Tamer animation driven by DES's tile glide (`TamerAnim`), NPC sprites, "!" markers where the server says an NPC/POI is available. Camera zoom fitted to the window. Tile size now 64. |
| Battle rules, events, action bar, targets, capsule/flee | DES (`battle/*`, `scenes/battle.ts`) | `src/art/BattleArt.ts` renders the live `BattleModel`; `src/art/battle_layout.ts` computes the wide-V formation; animations play from the real `BattleEvent`s (card, damage with Strong/Resisted, DoT, heal, status, defend, faint, capture, flee, end). The DOM action bar is kept; it is restyled as a card dock (`src/art/theme.ts`). |
| Panels (auth, starter, party, collection, Tamer Center, wallet, harvest, result) | DES | CSS theme in `index.html`; Beast portraits and logo added to panels (additive edits to `panels.ts`). |
| Loading | ART | `PreloadScene` with progress bar. |

No gameplay logic was changed and **no sample data is used** anywhere: everything on screen comes from the server snapshot/events. DES's own browser journey (`e2e/journey.mjs`, real Chromium, real stack) passes **27/27** on this branch at the final commit (unit suite 64/64: DES's 38 + 26 layout tests).

## 2. Battle formation (correction 1)
Wide V on both teams: the front Beast is the apex (slightly forward, nearest the centre line), the other two spread behind it left and right (upper wing smaller/further, lower wing larger/nearer), three distinct positions per team, player left, enemy right (mirrored). Layout is computed from each sprite's **real alpha bounds** and each nameplate's size, over a grid of scale/depth/spread candidates, rejecting any overlap of sprites, plates or the dock, and shrinking plates on tiny screens. The stage is the canvas area above the reserved dock height, so the card dock is never covered. Slot bounds use the largest Beast the side can field, so replacements and switches fit.

Evidence:
- Unit tests `tests/unit/battle_layout.test.ts`: 26 tests, 12 screens (1280x720, 1366x768, 1600x720, 1640x720, 1920x1080, 2400x1080, 2560x1440, 1024x600, 844x390, 3440x1440 and two dock sizes) x 6 worst-case rosters (all-large, mixed, widest silhouettes), asserting inside-stage, team on its half, no sprite/plate overlaps, apex ahead and between wings.
- Live-backend browser captures (real server, real Tamer battle vs the Cave Prospector, Beasts from the real database): `docs/art/captures/integration/formation_{844x390,1280x720,1366x768,1640x720,1920x1080,2400x1080}.png`, contact sheet `formation_contact_sheet.png`, mid-turn frames `turn*_*.png`.
- Honest limitation: the smallest formation scale for worst-case rosters is 0.32 at 1280x720 and 0.21 at 844x390 (Beasts are small on 720p-class and phone-landscape screens with the widest rosters). It is legible but a candidate for a later tuning pass.
- Browser capture used software WebGL (SwiftShader). **No performance claim is made from these captures.**

## 3. Beast artwork (correction 2)
See `BEAST_ARTWORK_AUDIT.md`. Summary: the old Phaser build showed the M1 masters (identical to Godot production files); the director-selected newer designs (Batch 1) were never imported. Per the director's directive (2026-12-24) the default is the approved **M1** set; Batch 1 (v2) is NOT approved and is reachable only via `?beasts=v2` for comparison. Species ids map 1:1 to the server's `species` field. Captures taken before 2026-12-24 in `captures/integration/` show v2; they are superseded by the `m1_` captures.

## 4. Missing assets (correction 3)
See `ASSET_CREDIT_PROPOSAL.md`. Cave and river battle backdrops and the Essence Capsule art do not exist as approved assets. Every habitat currently uses the forest Tier 0 stand-in backdrop and the capture animation uses a code-drawn placeholder vial. **Nothing was generated; no credits spent.**

## 5. Responsive verification
Canvas fills the window (Phaser RESIZE); world zoom, battle layout and DOM theme (clamp()-based type, min 44 px touch targets, panels scroll) adapt. Captured with live data: world at 1920x1080, 2400x1080, 844x390; battle at six sizes; panels at 1280x720 and 844x390 (`panel_*.png`, `world_*.png`). A 844x390 dock fix (compact tiles, info row hidden) was made after the first capture showed clipping. Not captured: touch-device emulation, portrait orientation (portrait is not a target; landscape only), ultra-wide beyond 2400x1080 (covered by unit tests up to 3440x1440).

## 6. How to run / reproduce
```
# stack (needs Postgres + Node 24): PATH=/opt/node24/bin:$PATH WILDLANDS_DIR=<Godot repo> node scripts/stack.mjs
# client: HIRAYA_API_TARGET=... HIRAYA_WS_TARGET=... npx vite preview --port 5199
node tools/live.mjs out.png 1920x1080 click:menu-collection     # world / panel capture
DB=postgres://... node tools/live_battle.mjs                      # fixture party (test-only DB rows) + real Tamer battle + captures
```
URL flags: `?guest=1`, `?fast=1` (no animation delays), `?beasts=v2` (comparison only), `?tile=N` (QA zoom).
`tools/live_battle.mjs` inserts test Beasts directly into the throwaway stack database to build a 3-Beast party; this never touches gameplay code.

## 7. NOT done
- Cave/river backdrops, capsule art, Tamer customisation, authored Beast animation (see proposal; no credits authorised).
- Screen recording of a live battle (earlier recordings in `docs/art/recordings/` are of the superseded sample-data build).
- Performance measurement on real hardware (only software rendering available here).
- Wild habitat encounter capture (the live captures used a Tamer battle; DES's e2e covers wild battles functionally).
- ENG's parallel client (`origin/claude/vibrant-allen-93uzbr`) not reconciled; awaiting ENG's answer on which client is the base.
- `MIGRATION_REPORT.md` still describes the first migration; read this report first.
- Old captures in `docs/art/captures/ui/` show the superseded Phaser-drawn UI.
