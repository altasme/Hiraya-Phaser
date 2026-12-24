# Consolidated blocker list (ENG, 2026-12-24)
Candidate integration branch: `des/integration-on-main` @ `ece78da` (DES-owned). `main` stays at 7cd24bc. Nothing merged. Retained by Director: wide-V formation, `art/ground-placement` 7b18c81 frozen, no change to `BattleScene.ts` / `battle_layout.ts` from the unverified staged-composition request. VS-1 is NOT accepted. Status words: OPEN / PARTIAL / VERIFIED-BY-ENG (scratch run, not a human or device result).
Owners: ENG = shared architecture, networking, persistence, security, release integration; DES = gameplay, UI, battle presentation, tests it owns; ART = art assets; DIR = Director decision; SERVER = Godot-repo server code (changes need Director approval; repo untouched by standing order).

## A. Blocks the candidate from being merge-ready
| # | Blocker | Owner | Status | Acceptance test |
|---|---|---|---|---|
| A1 | **GitHub CI is RED on `ece78da`** (and 03552fa). Cause (log of run 51520713282): the `npm test` step runs BEFORE `npm run build`, and DES's `tests/unit/production_build.test.ts` needs `dist/` (3 failures, 135 pass). ENG fix proposal: move `npm run build` before `npm test` in `.github/workflows/ci.yml` (shared file, ENG-owned; one-line move). Not applied: it is DES's branch. | ENG proposes, DES applies on its branch | OPEN | CI run on the candidate tip is fully green, every step including gate, integration, journey, csp, release |
| A2 | Release gate green on the final `dist` | DES (fixed) / ENG (gate) | VERIFIED-BY-ENG at ece78da (`npm run build && npm run gate`) | CI step "Release gate" green; gate unit tests (6) green |
| A3 | Flaky tests fixed, not masked: stalemate test now has a retry loop; canopy fade now time-based | DES | PARTIAL: ENG has not reviewed the retry loop; a retry can hide a real server regression | 30 consecutive full-suite runs, 0 flakes; retry loop only retries on the proven stun-lock case and logs it |
| A4 | Final diff verified against the Director's rules (server authority, wide-V, Town v2, no rejected Beast art, no gameplay value changes) | DES + ENG | OPEN | ENG reads `git diff main..ece78da` for src/ and data/; DES attaches `approved_values.json` check; both written |
| A5 | Director approval of the merge route (DES branch vs carry-over-first) | DIR | OPEN | written approval naming branch and commit |

## B. Player journey and devices (not done; cannot be done in this container)
| # | Blocker | Owner | Status | Acceptance test |
|---|---|---|---|---|
| B1 | Human end-to-end journey: register/guest -> world -> NPC/POI -> wild battle won -> capture -> collection -> reload keeps state | DIR/human tester + DES | OPEN (only automated journey 41-43 steps, headless Chromium) | tester follows a written script on the candidate build; evidence = screen recording + server logs; zero blocker defects |
| B2 | Redmi 14C physical test (Android Chrome, landscape) | DIR/tester + ENG protocol | OPEN, no device here | device report: loads over LAN HTTPS, touch/D-pad usable, battle readable at the device resolution, no crash in 15 min |
| B3 | Performance measurements on that device | ENG protocol / tester | OPEN | recorded: first-load bytes/time, time to `world_state`, p95 frame time in world and 3v3 battle (target >= 30 fps, to be confirmed by DIR), JS heap after 10 battles, thermal after 15 min; extra `bgFill` draw measured with and without |
| B4 | Persistence and reconnect behaviour | ENG | PARTIAL: server-side session/refresh and cut-socket reconnect verified in integration tests | manual: airplane-mode 30 s mid-battle resumes the same battle; reload mid-battle resumes (`battle_resume`); token expiry mid-session refreshes without logout; second tab replaces first (close 4001) |
| B5 | Browser compatibility: Firefox, Safari (macOS, iOS), Android Chrome | ENG + tester | OPEN: only Chromium available here | journey + CSP check + WebSocket reconnect pass on each; Safari `connect-src ws:` verified |

## C. Security and release (all OPEN; passing tests do not close them; detail in `SECURITY_REMEDIATION_PLAN.md`)
| # | Issue | Severity | Owner | Acceptance test |
|---|---|---|---|---|
| C1 | Refresh token (30 days) in `localStorage` | High | SERVER + DES + ENG; DIR approval for server change | no token in web storage (browser test); cross-site refresh rejected |
| C2 | CSP only in `serve.ts`/nginx, none in `index.html`; `connect-src ws: wss:` broad; `style-src 'unsafe-inline'` | Medium | ENG | CSP header on every production response and meta fallback; `csp_check` covers battle and collection screens too |
| C3 | Guest entry on by default; server accepts guest registration unconditionally | Medium | SERVER + DES; DIR approval | production-mode server rejects `guest:true` by default; production client hides it |
| C4 | Demo-tame | Low | DES (client removed in prod, DES says) | gate passes; server refuses in production (existing test) |
| C5 | S-1: RNG streams in battle views | High (exploit not demonstrated) | SERVER; DIR approval | integration test: no `rng` key in any REST/WS battle payload |
| C6 | Sample route / rejected art in production | Low / Director | DES + ART + ENG | release gate green (A2) |
| C7 | Dev-only audit advisories (vitest 3 / tinypool) | Low | DES (shared dev dependency) | `npm audit` clean after vitest bump; CI audit stays `--omit=dev` |

## D. Deployment readiness (nothing chosen yet; no paid infrastructure without Director approval)
| # | Blocker | Owner | Acceptance test |
|---|---|---|---|
| D1 | Production host/TLS/domain decision | DIR | written decision and budget |
| D2 | nginx config under real TLS: headers, brotli, WebSocket upgrade, timeouts | ENG | `curl -I` and a browser run against the staging host show CSP, HSTS, cache headers; WS survives idle 5 min |
| D3 | Production env: `NODE_ENV=production`, payments/withdrawals/referrals flags OFF, guest switch, secrets handling | ENG + SERVER | startup check fails the deploy if a flag is unsafe; documented env table |
| D4 | Database backup/restore and migration run on a copy | ENG | restore drill documented; append-only ledger triggers intact (never disabled) |
| D5 | Rollback: deterministic release tarball with SHA256SUMS | ENG | two builds of one commit and pin give the same hash (`package_release`); rollback rehearsed |
| D6 | Branch hygiene: stale branches (`integration/phaser-unified`, `des/carryover-on-unified`, `des/placeholder-on-main`, `claude/*`) | DIR (deletion needs authorization) | list reviewed; deletions only on written approval |

## E. Decisions only the Director can make
Merge route (A5); server-repo changes for C1/C3/C5; production host (D1); frame-rate target (B3); the Beast art source (current default: neutral placeholders; M1 rejected, Batch 1 unapproved); whether a staged battle composition ever supersedes the wide-V (unverified request; no one has produced the reference).

## F. Not blockers for integration but not to be forgotten
`BattleArt.ts` is dead code on main (ART suggests removal later); two journey runs of this list's evidence are headless software-GL only; Godot repo remains untouched with four ENG drafts and review logs uncommitted by order.
