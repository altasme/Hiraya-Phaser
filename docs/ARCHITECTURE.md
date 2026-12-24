# Architecture (integrated app)

```
browser ── static files (dist/, brotli) ───────────────┐
   │                                                   │  one origin (tools/serve.ts or nginx)
   ├─ HTTPS /api/*  ──────────► REST API  (server/apps/api)       ──┐
   └─ WSS   /ws     ──────────► Realtime  (server/apps/realtime)  ──┼─► PostgreSQL (ledgers, beasts, battles, tamers)
                                 rules: server/packages/core (pure, seeded RNG, integer math)
```
The client is presentation plus click-to-walk prediction. Nothing here decides a rule outcome. Ownership of each folder: [INTEGRATION_ART_DES](INTEGRATION_ART_DES.md).

| Folder | Layer |
|---|---|
| `src/net/` | ENG. `api.ts` REST client (single-flight refresh), `realtime.ts` WebSocket client (auth first, backoff, 4001/4003 final), `protocol.ts` wire types |
| `src/services.ts` | DES. The one `api` + `rt` instance, session restore, guest entry |
| `src/world/`, `src/battle/`, `src/collection/`, `src/data/` | DES. World controller (server-confirmed steps), battle flow/model/live binding, formation model, game-data loader, reason texts |
| `src/art/` | ART. `WorldArt`, `BattleArt` (wide-V layout), theme, Beast art loading, Tamer sprite. Take view-models, no network |
| `src/scenes/`, `src/ui/` | Boot, World scene, `UIScene` (screens driven by live server data), kit |
| `tools/`, `scripts/` | ENG: `fetch_backend`, `stack`, `serve`, `compress`, `package_release`; DES: `scripts/stack.mjs`, `scripts/sync_data.mjs` |
| `public/` | Tracked approved art (`assets/`) and a copy of approved game data (`data/`); CI fails if `data/` drifts from the pinned backend |

Authority boundaries: position = `move_step` -> `move_ok`/`move_reject` (the Tamer moves only after `move_ok`, `world_state` always wins); encounters, NPCs and POIs are decided by the server; a battle is driven by the view's `legal[]` list and `seq`, events animate, the snapshot replaces the display; economy/recovery/formation are REST calls re-read from the server. Payments, harvest and withdrawals are available only if the server enables them (feature flags); the client never assumes a BC/PHP rate.
Errors: every REST call returns `{ok, data, code, message}` and never throws; player text comes from the approved reason table (`src/world/reasons.ts`).
