# VS-1 finalization: ENG technical review, reproducibility, phone emulation (ENG)

Candidate reviewed: `altasme/Hiraya-Phaser`, branch `des/integration-on-main`, commit `be561898a85ab33042f521e409d87b194033dcda` (GitHub CI run 51582646914 success). Backend pin: `altasme/Hiraya-Wildlands` branch `eng/security-s1-s2`, commit `7ddeb1663f85f7aa8004f6a9cc2b5bda2d530bdb` (not merged into backend `main`).
This document is on the ENG branch `eng/vs1-finalization` (base be56189, adds this file and `e2e/mobile_emulation.mjs` only). DES's branch is untouched.

## 1. Technical review of the integrated ART world changes (ENG-run unless marked)
| Area | Result |
|---|---|
| Compiles, gate, unit | tsc clean, gate pass, unit 153/153 on be56189 (clean clone) |
| Browser journey | 98/98 on be56189 (clean clone) |
| Marker lifecycle | Defect found on ART 0895f4f (orphaned looping tweens after NPC defeat; banner visible after leaving a habitat); fixed by ART 371ba05, contained in be56189. Check `e2e/marker_check.mjs` (on branch `eng/world-marker-check`): 14/14 on the fixed tip; tween count constant through 9 habitat changes and 3 defeat/restore rounds; no console errors |
| Depth sorting / rendering | Marker depths use the same world-pixel y scale as the existing y-sort. Cosmetic: the Eel Pool ring is a flat translucent shape and slightly overdraws a Tamer standing just north of the pool. No regression seen in the journey |
| Collision | Client region, habitat, NPC and POI data are byte-identical to the pinned backend. ART's change moves art-layer props only; `world_alignment` and `world_reachability` unit tests pass. Server remains the authority |
| Per-frame cost | `syncMarks()` allocates a small Set each frame (4 NPCs, 2 POIs): negligible now; gate it on the existing change signature if the region grows |
| Hard-coded data | `TAMER_CENTER_ENTRANCE` (45,50) is a constant in `src/world/tamercenter.ts`; should become region data before more regions exist (not VS-1 blocking) |

## 2. Reproducibility (ENG-run, fresh clone from GitHub)
- Backend fetched from its pin (`node tools/fetch_backend.ts`): HEAD 7ddeb16, tree clean.
- Two consecutive production builds give the identical file-tree hash (`aea5c15c22514dcf`); two consecutive playtest builds give the identical hash (`4bbdf74eebee6701`).
- Full pipeline from the clean clone: npm ci, backend ci, no data drift, typecheck, build, unit 153/153, prod audit clean, gate pass, integration 44/44, journey 98/98, CSP 5/5, release package (tarballSha256 35add7f18550e7e951caa9ba342843c49b862e9907d8db940b690daa81565e69), playtest build.
- Caveat: reproducible only while the pin's branch exists. Keep `eng/security-s1-s2` until the pin moves to a backend `main` commit.

## 3. Redmi 14C: EMULATION only (this is NOT device validation)
`node e2e/mobile_emulation.mjs` (Chromium, 820x360 CSS landscape at DPR 2, touch + mobile flags, Android user agent, 4x CPU throttle, software GL because there is no GPU in this container): 6/6 steps.
| Measure | Emulated result | Meaning |
|---|---|---|
| Frame pace in the World | avg 20 fps, p50 50 ms, p95 66.7 ms, 36 of 120 frames > 50 ms | Software GL plus 4x throttle is a pessimistic floor, not a device figure. It says nothing about the real GPU or thermals |
| JS heap | 24 MB, 27 MB after a tap | No growth seen in this short run |
| D-pad buttons | 81.9 x 81.9 CSS px | Comfortably above 48 dp |
| Menu button | 132 x 48 CSS px | OK |
| Text size | smallest visible HUD text 12 CSS px ("At (48, 51)." and "Menu") | Readable but small on a 360 px tall screen; judge on the device |
| Touch step | a D-pad tap produced a server-confirmed move | Works |
| Console/page errors | none | |
**Still required on a real Redmi 14C (human, cannot be done here):** touch comfort with thumbs, readability in daylight, sustained frame rate over 10+ minutes in town, forest and battle, device temperature and throttling after 10 and 20 minutes, battery drain, background/foreground and screen-lock recovery, network drop while in battle, memory pressure kill and re-login. Report device model, Android and Chrome versions, build commit, and what was observed.

## 4. Release-blocking defects and open issues
No defect that blocks the closed VS-1 playtest was found by ENG on be56189. Open items:
| # | Item | Blocks | Owner |
|---|---|---|---|
| 1 | Human desktop playtest not done | VS-1 acceptance | Director / DES |
| 2 | Redmi 14C device validation not done (section 3) | VS-1 acceptance | Director + ENG |
| 3 | Backend pin points at unmerged branch `eng/security-s1-s2` | Reproducibility after branch deletion; needs Director merge decision | Director |
| 4 | S-3 (server-side security item) deferred | Public release only | ENG |
| 5 | No production host chosen; no deployment | Public release only | Director |
| 6 | Firefox, Safari, iOS not tested (only Chromium available) | Broader release | ENG |
| 7 | HUD shows raw coordinates text "At (48, 51)." to players | Polish; DES to decide | DES |
| 8 | Playtest build has demo taming and guest registration by design; production gate rejects them | Not a defect: must never be deployed as production | ENG (gate enforces) |
| 9 | Dev-only npm advisories (vitest/tinypool); CI audits production deps only | Not shipped | ENG |
