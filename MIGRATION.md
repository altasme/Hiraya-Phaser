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

See the end-of-session report for the parity table and known limitations (kept here so the repo carries it).
