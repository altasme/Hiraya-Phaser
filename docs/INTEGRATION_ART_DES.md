# ART / DES integration accounting

ENG is the technical integration lead; ART and DES own their content. Interfaces are defined here so they can work in parallel; **nothing below was edited in the Hiraya Wildlands (Godot) repository**.

## ART (art, animation, world look)
| ART deliverable (Godot repo) | Phaser status | Interface for ART |
|---|---|---|
| World art layer v2 (ground tiles, 3 overlay layers, 1,200 props, landmarks, NPC sprites) | **Integrated** (`world/art.ts`), same prop-visibility rules as `town_art.gd` | Replace files in the Godot repo → bump `backend.lock` → `node tools/sync_assets.ts`. |
| Tamer sheet v3 (16×4, distance-locked walk cycle) | **Integrated** (idle 6 fps, walk 8 frames, start/stop poses, 64/40 px per cycle) | same |
| Painted Town v2: Tamer Center building (7 layers), sign, lamps ×3 + shadows, glow, overhead band | **Integrated** with ART's offsets/sort keys | same |
| Painted Town v2 **ground shader** (paver/grass blend, road auto-tiling, edge scatter) | **NOT ported** (Known limitation 5). Placeholder ground is drawn. | ART to supply a baked ground texture or approve a Phaser-side implementation; `buildWorld` takes one `ground` source. |
| 8 Beast battlers, portraits, cards | battlers + portraits integrated (all 8 battlers loaded for battle, portraits for starter/collection) | card art (`__card.png`) synced, unused in VS-1 UI as in Godot |
| Forest battle backdrop | integrated; reused for river/cave | ART: river and cave backdrops |
| VFX textures + frozen sequence fixture | textures synced; **sequencer not ported** | ART/ENG follow-up |
| `art_payload_opt` lossless PNG re-encode (ART's branch) | not reviewed here (Godot-side); the Phaser build benefits automatically once merged and pinned | review remains ART/ENG item |
**ART visual acceptance of the Phaser world and battle screens is outstanding.** Evidence screenshots: `docs/evidence/`.

## DES (design, copy, rules data)
| DES deliverable | Phaser status |
|---|---|
| Reason-code texts R-ENG-014/016 (D-DES-045) | verbatim in `util/errors.ts` (+ unit test) |
| Result strings incl. `ui.result.draw` (D-DES-091), round-30 hint, starter notice, objective ladder | ported, unit-tested |
| Formation setup UX (U2/U3/U6 copy, locked positions, correction note) | ported (PreBattle + Formation) |
| Tamer Center spec TC-F1..F5 | ported (recover all/one, potions, server timers, Candy "not available") |
| Combat/economy/world data (`data/`) | **used only by the server**; the client never reads rules data except display names/card FX/region JSON for presentation |
| Gameplay values (capsule counts, Warden balance, starter kits, 40-round cap) | **untouched** (served by the pinned backend; the starter notice in the E2E screenshot shows the server's own demo kit; the client renders the `draw` outcome but its 40-round behaviour is the server's and is covered by the backend's own tests) |
**DES feature acceptance of the Phaser build is outstanding**; DES can use the E2E journeys as the reference walkthrough.
