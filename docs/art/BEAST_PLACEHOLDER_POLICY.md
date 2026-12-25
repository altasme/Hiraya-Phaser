# Beast artwork policy in the client (ART, director decision 2026-12-24)

> **UPDATE 2026-12-25 (Director):** "The latest batch of beasts are the ones approved." Batch 1 (the former `beasts_v2`) is approved for all eight species and now lives in `public/assets/beasts_approved/`; `APPROVED_SPECIES` holds all eight. The M1 set stays rejected and stripped from production builds. Known correction items (not blockers for approval): inconsistent card backgrounds; awkward portrait crops for Sprigdeer, Hoodfang, Sailback and Scalewall. Text below is history.

No Beast artwork is approved. The old M1 images are rejected; Batch 1 (v2) is not approved.
- Default and production builds show a **neutral placeholder** for all eight species (`src/art/beast_placeholder.ts`, `src/art/beasts.ts`).
- Texture conventions are unchanged: battle sprite `<species>_b` (made at load, sized by the species size class, alpha bounds registered so `beastBounds`/the wide-V layout work), UI portrait `<species>_p` (UIScene loads `portraitUrl(species)`, which is a 512x512 neutral SVG).
- DES's `BattleScene` still reads `BEAST_SET` and the `beast_bbox` cache key: both stay valid (an empty `beast_bbox` is registered when no art folder is used).
- M1 and Batch 1 load only under `vite dev` with `?beasts=m1` / `?beasts=v2`. The build removes `dist/assets/beasts` and `dist/assets/beasts_v2` (`keep-rejected-art-out` in `vite.config.ts`). Source folders and historical captures are untouched.
- To approve a species: add its id to `APPROVED_SPECIES` and put `battler/portrait/card` + `bbox.json` under `public/assets/beasts_approved/`.
Verified on DES main 7cd24bc + this change: tsc clean, unit 81/81 (incl. placeholder V layout and policy tests), `e2e/journey.mjs` 41/41, `e2e/layout.mjs` passes at 8 sizes, production build contains no Beast art. Captures: `docs/art/captures/placeholder_on_des_main/`.
