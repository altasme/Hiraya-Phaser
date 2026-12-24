# DES review of the integration candidate `des/integration-on-main`
Repository https://github.com/altasme/hiraya-phaser · branch `des/integration-on-main` · base canonical `main` 7cd24bc · this file is committed in the branch tip reported in the handoff. Status: CANDIDATE, not accepted, not merged. VS-1 is NOT accepted.

## Who ran what
| Check | Result | Run by |
|---|---|---|
| Typecheck | clean | **DES** (this container) |
| Production build + `npm run gate` | pass; dist has no `assets/beasts*`, no sample route/data, no demo-tame | **DES**; also ENG (scratch worktree at ece78da) |
| Unit tests | 137 pass (no `dist/` needed: `production_build.test.ts` builds its own production bundle) | **DES**; ENG 138 at ece78da |
| Real-server integration | 42 pass, 3 of 3 runs | **DES**; ENG 42/42 |
| Browser journey (real server, headless Chromium, TEST-TOOLS build in `dist-e2e/`) | 50/50 steps (adds the Gate Warden fight and the cave gate opening) | **DES only** |
| Formation button overlap at 1280x720, 1024x600, 844x390, 932x430, 720x1280 | pass; the same check FAILS without the fix (remove overlaps cancel at 4 sizes) | **DES** |
| Card dock layout, 8 sizes | pass | **DES** |
| Placement: 8 species x front/mid/back x 4 sizes, backdrop beneath the dock | pass | **DES** (ART reports its own 118 unit tests, not re-run by DES) |
| CSP check on the production build served by `tools/serve.ts` | 5 PASS | **DES**; ENG pass |
| Clean-checkout build and 173 tests | pass at 03552fa (before ENG's later commits) | **DES** (a symlinked `.backend` fails; copy it) |
| GitHub CI | RED at ece78da: `npm test` ran before `npm run build`; fixed here by making the test self-sufficient | **ENG reported** (run 51520713282); DES has not seen CI re-run |
| Statements about ENG's 8 CI runs, perf measurements, security plan | not verified | ENG reported |
| ART's captures and `docs/art/...` reports | not verified beyond the checks above | ART reported |

## Findings and status
- Formation overlap (DES): fixed (`by = min(0.36h, h/2 - 111k)`), regression in the journey at 5 sizes.
- Four release-gate violations (sample route, sample data, demo-tame call, label): all fixed; gate green. Test tools exist only in `vite dev` and the e2e build (`src/test_tools.ts`).
- CI red (A1): fixed by the self-building test; **CI must be re-run on the new tip** (DES cannot trigger it).
- Stalemate test (A3): retry now only for the proven stun-lock case (Sparkeel L7, defeat at round 36 or later, wipe, settlement defeat, no divergence) and logs a warning; any other non-draw fails.
- Wide-V and ART placement preserved unchanged (7b18c81 merged without edits).
- Open, not DES: ENG's security items (refresh token in localStorage, CSP in index.html, guest default, S-1 RNG leak), Redmi 14C, human playtest.

## Remaining gameplay/UI blockers
See docs/VS1_INVENTORY.md: browser coverage is missing for Tamer creation/starter choice, river/cave habitats, entering the cave, Eel Pool, defeat screen, Tamer Center actions, Tame purchase and harvest. They are server-verified, not client-verified. No Beast art is approved.
