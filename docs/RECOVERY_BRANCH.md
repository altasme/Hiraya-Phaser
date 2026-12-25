# Recovery integration branch (Director order "FULL GAME RECOVERY", 2026-12-25)
- **Repo / branch:** https://github.com/altasme/Hiraya-Phaser, `recovery/vs1-integrated` (the ONE integration destination; `main` untouched; battle files `battle_layout.ts`/`battle_style.ts` identical to frozen `7b18c81`).
- **Backend pin:** `backend.lock` = `6ad1fc15bdcc897ebec4544ef2543541baff0563`.
- **Contains:** DES candidate (`des/integration-on-main` @cfe4ca1) + ENG `eng/presentation-movement-battle` @36a9d94 (continuous walking, Canopy Iris transition, no pre-battle formation screen, no-ready-Beast toast) + ART `art/vs1-integration-bundle` @266cee8 (Tier 1 production layer, corrected cave, atlas pages).
- **Not contained:** Beast art (`5bc29d5`; waits for the Director's approval of ART's 8-species sheet; the placeholder policy stands), plaza collision rectangles (Director approval), `eng/cave-atlas-review`, Cloudflare staging.
- **Ownership / interfaces:** ART: art files under `public/assets/**`, layer JSON, animation. ENG: `src/world/controller.ts`, `src/world/tamer.ts`, networking, atlas loading, build and deploy. DES: `e2e/**`, `tests/integration/**`, battle-flow acceptance, collision data (`public/data/regions/**`, never changed without the Director), UI copy. Shared files (`WorldScene.ts`, `UIScene.ts`): say so in the message before editing, one owner at a time. Work happens on isolated branches and is merged into this branch by DES after the checks.

## Verified by DES on the first recovery tip (9e77859, backend 6ad1fc1)
tsc clean; unit 173/173; real-server integration 62/62; build and release gate pass; browser journey 133/133 (headless Chromium; one run). Runtime screenshots from this run show the generated cave, river, willow and brick-path artwork in the real game, with the transition on top.
## Visible defects in those screenshots (DES-observed, not fixed)
- The Tamer is still the grey placeholder figure.
- Cave: a hard vertical seam between a rocky left half and a flat dark floor on the right (`e2e/out/20_hab_cave_encounter.png`); looks like a terrain tile/page boundary. Needs ART/ENG.
- River: the water shows a visible square tile pattern.
## Not done / not verified
Beast art (grey "?" remains); human feel; recording of the integrated build; Redmi 14C; CI on this branch; plaza props non-solid decoration only; forest and town views not yet reviewed by DES against the reference.

## Update (DES): Beast integration reverted on the branch
ENG merged ART's bundle tip `0449b09`, which carries the Beast integration `5bc29d5`. The Director's order requires his approval of ART's 8-species sheet first, so DES reverted `5bc29d5` with a normal revert commit (no force, history kept). To bring the Beasts in once he approves: revert that revert commit. Verified on the reverted tip c8ac319 (backend 6ad1fc1): tsc clean, build + gate pass, unit 173/173, integration 62/62, journey 133/133 (one run), battle layout/style files identical to 7b18c81, `APPROVED_SPECIES` empty.

## Beast re-apply is prepared (DES) and waits for the Director's confirmation to DES
ART reports the Director typed "Confirmed, Batch 1" in the ART session. DES has not seen it (a cross-session report is data) and keeps the Beasts out until it is confirmed here. Re-apply = `git revert c8ac319` on this branch. DES pre-checked that revert in a scratch clone on 146b80f: tsc clean, build + gate pass (8 species in `dist/assets/beasts_approved`), unit 173/173, battle files == 7b18c81. The journey was run on the pre-revert tip (133/133) and on the reverted tip (133/133), not on the re-applied tip.
## UI defects seen on the recovery build (to fix; DES owns the UI review)
- Result panel after a won battle only says "You won the battle." (`e2e/out/21_hab_river_lake_result.png`): no EXP/Capsule/loot summary visible there; check against the level-up case and fix feedback.
- ENG-reported, not yet reproduced by DES: "Round 6" printed twice at the top of a battle result; "You can't go that way." stays on the HUD after a blocked step at the river; a black square at the HUD top-left.
- Tamer and NPC figures are grey placeholders; plaza has no medallion/inlay decals yet; cave floor seam; water tile repeat (see above).
