# ART visual review of the official base (DES `main` 21a3b26): proposed corrections

Status: **PROPOSAL ONLY. Nothing implemented, no shared scene touched, no credits spent.** Town v2 ground art and overrides are untouched (frozen) and none of the proposals change them.
Method: DES `main` 21a3b26 built as-is (worktree), real server stack, real Tamer battle vs the Cave Prospector with a 3-Beast party (test fixture rows in a throwaway DB), M1 Beasts via `?beasts=m1`, **fresh page load at each size** (live resizing is not how the window is used). Chromium, software WebGL: judged for layout and legibility only, not performance. Screenshots: `docs/art/review/img/`.

## P0. Beast set default contradicts the directive
`src/art/beasts.ts` on 21a3b26 still defaults to Batch 1 (v2): `=== 'm1' ? 'beasts' : 'beasts_v2'`. Directive: M1 only; Batch 1 not approved. Players currently get the v2 Scalewall (siege-engine mech) instead of the approved tortoise-like master.
**Fix:** one line, default `beasts`, v2 only via `?beasts=v2`. Scope: 1 file (`src/art/beasts.ts`, ART-owned), no behaviour change, plus the portrait path stays valid for both sets. Needs your OK because it ships to the shared client.

## 1. Beast scale and readability across resolutions
Evidence: `battle_1920x1080`, `battle_1280x720`, `battle_1640x720`, `battle_2400x1080`, `battle_844x390`.
- **Formation is correct at every size tested**: wide V on both teams, six Beasts visible, no sprite or plate overlap, nothing under the dock (1920x1080, 1366x768, 1280x720, 1640x720, 2400x1080, 844x390). The V logic from my `battle_layout.ts` is intact in the base.
- **Readability findings:**
  1. Nameplates and HP text are small below ~1080p (name ~9 px, HP figures ~7 px at 1280x720, smaller at 844x390). Fonts scale with the plate, which scales with the formation.
  2. Beasts are modest at 720p-class sizes with worst-case wide rosters (formation scale ~0.32 at 1280x720, ~0.21 at 844x390). The empty centre of the stage is wasted space.
  3. No element colour/icon on nameplates beyond a thin left stripe.
- **Proposal A:** set a minimum on-screen text size for plates (name >= 12 px, HP >= 10 px) and let plates grow into the empty centre (layout already supports plate scale; raise the floor and re-run the 26 layout tests with the new floor). Add an element chip. Optionally give the layout a "large Beasts" mode that crops the 12 px foot margin and lets wings overlap the backdrop edges.
- **Scope:** `src/art/battle_layout.ts`, `src/art/BattleArt.ts` (plate builder), `tests/unit/battle_layout.test.ts`. ~2 files + 1 test. Does not change the V rule. Shared scene impact: none beyond renderer (BattleScene calls are unchanged).

## 2. World scene: canopy visibility and player obstruction
Evidence: `world_1920x1080_a` (48,55), `world_1920x1080_b` (44,55), `world_1280x720_a` (52,56), `world_1280x720_b`, `world_844x390`.
- **Finding (confirmed, serious):** tall tree canopies are y-sorted in front of the Tamer, so on forest-edge tiles the Tamer's torso or whole body is hidden behind foliage (at (44,55) only the head is visible; at (52,56) the Tamer is almost entirely covered). The player can lose their character while walking, and NPC/POI "!" markers can be hidden the same way.
- Not a bug in sorting: the same y-sort is what makes trees look right when the Tamer walks behind a trunk. It needs a visibility aid, not a sort change.
- **Proposal B (recommended):** canopy fade: for any prop drawn in front of the Tamer whose canopy rectangle overlaps the Tamer's body box, tween that prop's alpha to ~0.45 (and back, 150 ms), with a minimum-size check so only tall canopies (trees) fade, not lamps or rocks. Cost: a small per-frame overlap test against ~20 visible props; zero art. Alternative B2: a soft outline/silhouette of the Tamer drawn over props (cheaper to build, looks more "gamey").
- **Scope:** `src/art/WorldArt.ts` (a `fadeOccluders(tamerBox)` step called from `update`), 1 file; `WorldScene.ts` is untouched if `update` already calls the art layer (in 21a3b26 WorldScene still contains its own draw code, so this needs DES to confirm which path is live before I change either). **Shared scene impact: yes (WorldScene), so awaiting approval.**
- Ground art, overrides and baked layers are not touched.

## 3. Battle card readability and hierarchy
Evidence: `battle_1920x1080`, `battle_1280x720`, `battle_844x390`.
- **Findings:**
  1. Cards are tall narrow tiles with tiny type: the name wraps into a two-line chip, the description is unreadable at 1280x720 (about 7 px effective).
  2. Visual hierarchy is inverted: Basic Attack and Defend are large, high-contrast buttons on the far right, while the cards (the actual decisions) are small and centred. The AP pips are clear but far from the cards.
  3. **844x390 is broken:** card text overlaps, AP pips sit on top of the cards, and the cards are clipped by the bottom of the screen (`battle_844x390`).
  4. All cards have the same purple frame, so element is not readable at a glance; no Strong/Resisted hint before choosing.
- **Proposal C:** (a) card tile = element-coloured frame + cost gem + name on one line + one stat line (power/category); the description moves to a tooltip/long-press panel and is hidden below 720 px height; (b) dock height reserved from screen height (about 21% of height, min 92 px), cards sized from it so nothing can clip; (c) AP pips move onto the left of the card row, Basic Attack/Defend become a smaller secondary pair under the cards, Capsule/Switch/Flee grouped with them; (d) Strong/Resisted badge when the server's matchup data is available for the chosen target (display only, from existing `elementMod`/card element data, no rules in the client).
  These are the same ideas already proven in my DOM dock (`docs/art/captures/integration/m1_formation_*.png`), reimplemented on canvas to match the selected UI.
- **Scope:** `src/ui/` card dock drawing (the part of `UIScene` that draws the battle dock) and `BattleScene` dock-height constant. 2 files + the e2e object names (`card-*`, `action-*`) must stay exactly as DES's e2e expects. **Shared scene impact: yes**, so needs approval and DES review. Estimate: medium (about one working session including 6-resolution captures).

## 4. Remaining missing assets (inventory only: nothing generated, no credits)
| Asset | Approved version exists? | Today | Credit estimate (unchanged, proposal only) |
|---|---|---|---|
| Cave battle backdrop | No | forest stand-in (Tier 0) used for every habitat | 1 / 2 / 3 credits (first / expected / max) |
| River battle backdrop | No | same stand-in | 1 / 2 / 3 |
| Essence Capsule art (hero + states + icon) | No | code-drawn placeholder vial in the capture animation; no inventory/shop icon | 2 / 4 / 6 |
| Tamer customisation layers | No | not in VS-1 flow | separate proposal |
| Authored Beast animation | No | procedural idle/lunge/knockback/faint only | separate proposal |
| Move/card illustrations (24 cards) | Zero-credit look proposed earlier (Option A), not produced | cards show text only | 0 credits (procedural) |
| Other habitats beyond forest/cave/river | No | n/a in VS-1 | not estimated |
Full specs: `docs/art/ASSET_CREDIT_PROPOSAL.md`. **Not authorised; no work done.**

## Recommended order if approved
P0 (1 line) → C (cards, fixes the broken 844x390 dock) → B (canopy fade) → A (plate text). Each as its own commit on a branch off 21a3b26, with 6-resolution live captures before/after, DES review before merge, merged only through ENG's integration branch.

**Decisions needed:** approve P0; approve B (recommended) or B2; approve C; approve A.
