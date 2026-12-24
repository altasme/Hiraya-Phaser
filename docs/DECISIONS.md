# Decision log (Phaser migration, ENG)

| ID | Decision | Why / consequence |
|---|---|---|
| D-PH-001 | **The backend is pinned, not copied** (`backend.lock` + sparse checkout into `.backend/`). | Director rule: reuse existing services/contracts, "no duplicate authorities". A copy would fork the rules. Cost: CI needs read access to the Hiraya Wildlands repo. |
| D-PH-002 | Art and client data are **synced from the same pin** into gitignored `public/` with a SHA-256 manifest. | ART keeps ownership of the masters; no binary duplication in git; builds are reproducible (identical tarball hash on two builds). |
| D-PH-003 | Phaser 4.3 + TypeScript 7 strict + Vite 8; Node 26 runs tools as `.ts` (type stripping). | Latest stable at migration; one language for client and tools; zero runtime dependencies besides Phaser. |
| D-PH-004 | Design space 1280×720, Scale FIT; HTML inputs via Phaser DOM for forms. | Works on desktop and phones (landscape), real mobile keyboards/password managers. |
| D-PH-005 | Same-origin deployment (`/api`, `/ws`) with a reference server; no hosting provider chosen. | Director rule: no paid infrastructure without approval; also removes CORS and needs one certificate. |
| D-PH-006 | Realtime protocol and command-retry contract reproduced exactly (same seq, byte-identical resend, 4001/4003 final, backoff 1-15 s). | Server contract (D-ENG-041/KI-ENG-045 of the Godot repo). |
| D-PH-007 | Multiplayer: implement transport robustness only; **do not invent presence/PvP/chat**. | GDD §2.2/§13/§15: M3+, TBD, server has none. Reported as scope gap, not silently dropped. |
| D-PH-008 | Player-facing texts are ported verbatim from DES-approved tables (reason codes, result lines, objective, starter notice). | Parity with the approved Godot client; unknown codes show a neutral fallback, never a raw code. |
| D-PH-009 | Guest entry stays opt-in (`?guest=1` / page config), off by default. | Prototype convenience (D-ENG-064) must not ship to a public build by accident. |
| D-PH-010 | Strict CSP (no inline script, no eval) and verified under it in a real browser. | Refresh token lives in localStorage (S-2); CSP is the main mitigation. |
| D-PH-011 | Browser E2E hooks (`window.__hiraya`, `__registry`) exist only with `?debug=1`/`HIRAYA_CONFIG.debug`. | Tests drive the real UI against the real backend without mocks. |
| D-PH-012 | Test shortcuts that touch the database (teleporting the Tamer to a habitat, healing between loop iterations) are used **only in tests** and are marked in the code. | Server RNG decides when an encounter happens; tests would otherwise take minutes per habitat. |
| D-PH-013 | The migration is developed on branch `claude/vibrant-allen-93uzbr` of the new repository (it had no commits/branches). **`main` must be created/protected by the director or on request.** | No push to a default branch without approval. |

## Integration decisions (ENG, 2026-12-24)
- **D-PH-014 One app, base = DES+ART `main`.** DES and ART had already integrated; ENG's stand-alone client duplicated its screens, so ENG screens were retired (history kept) and ENG's value was layered on: net fix, tests, build, CI, deploy. Rationale: "no competing versions of the same production screen" and "do not overwrite completed department work".
- **D-PH-015 Single-flight refresh in `ApiClient`.** Finding I-1 (server rotates refresh tokens, replay revokes the family). Test: `tests/unit/net.test.ts`, `tests/integration/security_scope.test.ts`.
- **D-PH-016 Toolchain pinned exactly** (TS 7.1.2, Vite 8.4.5, Vitest 5.1.2, Phaser 3.90.0); `noUncheckedIndexedAccess` off (department code is written without it).
- **D-PH-017 Tracked `public/`** (approved art + data copy); CI checks `public/data` against the pinned backend.
- **D-PH-018 No client-side sandbox/payment flag.** The sandbox purchase appears only if the server answers it (server feature flags are the control). DES agrees.
