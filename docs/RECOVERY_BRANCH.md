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
