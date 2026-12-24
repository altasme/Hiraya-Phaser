# Hiraya Wildlands: Godot to Phaser gameplay migration (DES-owned scope)

Branch `claude/des-phaser-migration`. Source of truth for rules is the server (Hiraya Wildlands repo, `server/`); this client sends commands and renders results.
`scripts/sync_data.mjs` copies the approved `data/` (read-only) and records the source commit in `public/data/index.json`.

## Run
```bash
npm install
node scripts/sync_data.mjs            # approved data from the Hiraya Wildlands repo (WILDLANDS_DIR)
npm run typecheck && npm test         # unit tests (no network)
npm run test:integration              # REAL server: starts Postgres DB + API + realtime from WILDLANDS_DIR (needs a running Postgres, TEST_DATABASE_URL)
node e2e/journey.mjs                  # REAL browser journey: production build in Chromium against a real stack; evidence in e2e/out
npm run dev                           # vite dev server, /api and /ws proxied to HIRAYA_API_TARGET / HIRAYA_WS_TARGET (guest entry: /?guest=1)
```

## Integrated architecture (DES gameplay + ART visuals), one Phaser app
Branch `integration/des-art`. ART's scenes draw; DES's layer decides. ART's work is merged, not rewritten.

| Path | Owner | What |
|---|---|---|
| `src/net/` | DES/ENG | REST client, WebSocket client (same `seq` resent after reconnect), wire types. Unchanged by the integration |
| `src/services.ts` | DES | One session: API, realtime, game data, `WorldController` (`ctl`), `BattleFlow` (`flow`). Scenes only read these |
| `src/world/` | DES | region rules, server-confirmed movement (`controller.ts`), reason texts, objective strip |
| `src/battle/model.ts`, `flow.ts` | DES | display model and pre-battle/battle flow |
| `src/battle/adapter.ts` | DES (new) | pure: server `BattleView`/`BattleEvent` to ART's presentation view and event script (unit and integration tested) |
| `src/battle/live.ts` | DES (new) | binds ART's `BattleScene` to the server: offers only the server's legal actions, sends commands with the current `seq`, snaps the screen to the server snapshot after every batch |
| `src/battle/BattleScene.ts`, `presentation.ts` | ART, extended by DES | presentation: Beasts, plates, VFX, dock. Gained a live API (`sync`, `setActions`, `pickTarget`, `rendered`) |
| `src/art/` | ART | `battle_layout.ts` (the wide V, a pure function), `beasts.ts` (Beast set `beasts_v2`), Town v2 renderers, theme |
| `src/scenes/BootScene.ts`, `WorldScene.ts` | ART, driven by DES | boot: data, session, login/creation/starter routing; world: Town v2 drawn at the server's tile |
| `src/ui/UIScene.ts`, `kit.ts` | ART look, DES data | every screen reads live server data (no sample data). `window.__hirayaUI` exposes the drawn texts for tests |
| `tests/unit`, `tests/integration`, `e2e/` | DES | see below |

What was reconciled: both departments had merged independently (DES `fd3fca8`, ART `d5734e9`, later ART `1943765` which already merged `fd3fca8`). ART's later renderers and Beast set were merged in; where ART's scene shells and DES's scenes overlapped, the live DES-driven shells were kept (ART's `src/art` renderers, `beasts_v2`, `battle_layout` and its 26 tests are in use). The old DES DOM panels and scenes are retired because every screen now exists in ART's Phaser UI with live data.

## Test levels
* Unit (`npm test`): 65. Real-server integration (`npm run test:integration`): 28, including `presentation.test.ts` that compares the adapter's output with the server's numbers for every snapshot and event batch of real battles.
* Browser e2e (`node e2e/journey.mjs`): 41 steps in Chromium, plus `node e2e/layout.mjs` (card layout at 8 screen sizes) on a production build against a real stack, reading the drawn Phaser objects back and comparing them with the server (rows, names, levels, HP text, card count, wide-V geometry, screen texts in Wallet, Tamer Center, Collection, Formation, result). Screenshots in `e2e/out`.

## Parity (Godot to Phaser), proof level in brackets: U unit, I real-server integration, E real-browser e2e
Free starter, one only, never harvestable [I]. Movement, collision, gate, NPC reach, throttle, persistence [U,I,E]. Wild encounters, confirm / not now / resume [I,E]. Combat: cards, AP, elements, defend, statuses, capsule, flee, switch, move, log, results incl. draw [U,I,E partly]. Capture, taming (demo + sandbox paid), harvest [I,E partly]. EXP/levels/cards/equip [U,I]. Formation and party [U,I,E]. Recovery and potions [I,E]. Wallet [I,E]. Reconnect, refresh restore [I,E].

## Known limitations
* No quest system exists in the approved Godot data or server; only the PROPOSED objective strip is built (behind `?proposed=1`), and two of its inputs are not exposed by the server.
* Art gaps (ART's list): only the forest battle backdrop exists; capsule is procedural; Beast motion is procedural tweens; no Tamer customisation art (creation asks for a name only); no audio.
* `tsconfig.json` relaxes `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`, because ART's scenes were written without them. DES modules still typecheck under the relaxed settings.
* The wide V is ART's `battle_layout` (screen-size aware). It was not found written in the Wildlands docs, so ART's geometry is taken as the spec.
* Touch D-pad built, not verified on a device. Redmi 14C Android and human playtest are NOT done.
* Referral genealogy has no client surface here (no player-facing server endpoint was found).
* Round-40 draw is proven against the server (integration) and unit-tested in the display model; not reached in the browser. One intermittent failure of the stalemate integration test was seen in one of ~8 full runs (diagnostics added, cause not identified).
* Paid taming / payments only against the sandbox provider.
