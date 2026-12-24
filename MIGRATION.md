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

## Layout
| Path | What |
|---|---|
| `src/net/` | `api.ts` REST client, `realtime.ts` WebSocket client with the retry contract (same seq resent after reconnect), `protocol.ts` wire types |
| `src/world/` | region rules the client may predict (`region.ts`), server-confirmed movement (`controller.ts`), approved reason texts (`reasons.ts`), objective strip (`objective.ts`) |
| `src/battle/` | display model (`model.ts`), pre-battle/battle flow (`flow.ts`) |
| `src/collection/formation_model.ts` | editable formation (parity with `formation_model.gd`) |
| `src/scenes/` | Phaser scenes: boot (session, guest entry), world, battle |
| `src/ui/panels.ts` | party, collection (cards, taming, harvest), Tamer Center, wallet, account entry, starter choice |
| `tests/unit`, `tests/integration`, `e2e/` | the three test levels |

## Parity (Godot to Phaser), proof level in brackets: U unit, I real-server integration, E real-browser e2e
Free starter, one only, never harvestable [I]. Movement, collision, gate, NPC reach, throttle, persistence [U,I,E]. Wild encounters, confirm / not now / resume [I,E]. Combat: cards, AP, elements, defend, statuses, capsule, flee, switch, move, log, results incl. draw [U,I,E partly]. Capture, taming (demo + sandbox paid), harvest [I,E partly]. EXP/levels/cards/equip [U,I]. Formation and party [U,I,E]. Recovery and potions [I,E]. Wallet [I,E]. Reconnect, refresh restore [I,E].

## Known limitations
* No quest system exists in the approved Godot data or server; only the PROPOSED objective strip is built (behind `?proposed=1`), and two of its inputs are not exposed by the server.
* Visuals are programmer placeholders (ART owns art). No audio.
* Touch D-pad built, not verified on a device. Redmi 14C Android and human playtest are NOT done.
* Referral genealogy has no client surface here (no player-facing server endpoint was found).
* Round-40 draw is proven against the server (integration) and unit-tested in the display model; not reached in the browser. One intermittent failure of the stalemate integration test was seen in one of ~8 full runs (diagnostics added, cause not identified).
* Paid taming / payments only against the sandbox provider.
