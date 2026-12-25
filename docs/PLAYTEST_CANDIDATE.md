# VS-1 human playtest candidate (DES)

- **Repo / branch:** https://github.com/altasme/Hiraya-Phaser, `des/integration-on-main`
- **Candidate commit:** `a0496cbfe24b1a84b0e282f616aa7df7c863fae4` (verified as the pushed tip; frozen for testing: nothing may be merged until the Director ends the session)
- **Backend pin:** `backend.lock` = `6ad1fc15bdcc897ebec4544ef2543541baff0563` (Hiraya-Wildlands `eng/security-s1-s2-sand`)
- **Not in the candidate:** all ART proposals (cave corrections, polish v2, Tier 1 production). They were reviewed for placement only; none is integrated.
- **Test build:** `npm run build:playtest` then `npm run playtest` (prerequisites in `tools/playtest.ts`). Prints `VS-1 TEST BUILD ready: http://127.0.0.1:8080/`; guest entry `?guest=1`. Throwaway database; demo taming and guest registration ON only here. Content hash of `dist-playtest/` for this commit (sha256 of the file hashes, first 16): `b9fdf5252878d749`.

## Validation on the exact commit (DES-run, clean clone, backend 6ad1fc1)
| Check | Result |
|---|---|
| Typecheck | clean |
| Unit | 156/156 |
| Real-server integration | 53/53 |
| Production build + release gate | pass |
| `npm audit --omit=dev` | 0 vulnerabilities |
| Browser journey (headless Chromium, e2e/journey.mjs) | 131/131 (one run on this commit; ENG owns the repeatability check) |
| Labelled playtest build check (`npm run e2e:playtest`) | 9/9; the build shows "VS-1 TEST BUILD" |
| GitHub Actions on this commit | not checked by DES |

Automated results are NOT human acceptance. Human desktop playtest, Redmi 14C and a live staging journey have not happened.

## Playable (implemented and automated-tested)
Register or guest entry (test build), Tamer creation, one free starter of three, movement (keyboard, on-screen D-pad on touch), Tamer Center entered by its door, forest and river habitats and the Hollow cave, wild encounters, turn battles with cards, capture, demo taming (test build only), collection and party, formation, level-up and card equipping, NPC Tamers (Scout, Angler, Prospector, Warden) with cooldown/rematch, recovery after defeat, Warden progression opening the Hollow gate, discovery points (Eel Pool, Hollow), reload keeps session and progress.

## Incomplete or not provided
Real payments and withdrawals (off, refused by the server); production guest registration; sound; any content beyond 1 region, 3 habitats, 8 Beasts, 24 cards, 4 NPC Tamers, 2 discovery points, 1 Tamer Center; the ART polish.

## Known limitations and issues
- Formation-screen Cancel overlap: fixed and checked at 5 screen sizes by automated layout test; a human has not confirmed.
- Two Hollow ring stones are walk-through by Director decision.
- Not tested by a human: feel of movement, battle clarity, capture clarity, whether the next step is obvious.
- Not verified on a Redmi 14C; phone emulation is automated only.
- Cooldown (24 h) and recovery timers are tested with moved timestamps, not by waiting; testers will see real timers.
- The headless journey cannot judge looks, readability or enjoyment.
- Tester checklist: `docs/HUMAN_PLAYTEST_CHECKLIST.md`.

---
## Update 2026-12-25 (presentation and gameplay recovery): the candidate above is SUPERSEDED, not approved as a playtest build
The first playtest candidate (`a0496cb`) is withdrawn by the Director. `des/integration-on-main` now also holds ENG's `eng/presentation-movement-battle` @bd69285 (continuous walking, encounter -> Canopy Iris transition -> battle, no pre-battle formation screen; merge commit recorded in git log). NOT in it yet: ART's world art bundle (`art/vs1-integration-bundle`) and the approved Beast art (waiting on the Director's confirmation to DES, runtime captures per species, ENG texture/memory review, Redmi 14C).
DES-run on the merged tip (backend 6ad1fc1): tsc clean, unit 173/173, integration 58/58 (incl. client step prediction equals server rule on every tile), build + gate pass, audit 0; browser journey 133/133 on the ENG branch with DES's updated journey (the 131 old steps adapted to the removed Fight step, plus: no formation screen/Fight button at any of the battle entries, and the battle uses the saved formation); movement_check 6/6 at 0/150/400 ms latency, 3.60 tiles/s.
**Known gap found by DES (e2e/battle_entry_invalid.mjs, FAILS by design, not part of CI):** when no Beast can battle (all fainted), walking in the forest produces no encounter and NO message at all; the player is not told to rest or visit the Tamer Center. The "can't battle" message/formation-menu path for a refused confirm is not exercised (the case with one fainted Beast out of several is not tested). Needs an ENG client message ("Your Beasts need rest. Visit the Tamer Center.").
Still not verified: human feel, Redmi 14C, loss/reconnect mid-walk, diagonal feel, reduce-motion, NPC banner visual, transition recording. Playtest invitations remain suspended.
