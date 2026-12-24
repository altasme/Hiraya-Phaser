# Architecture

```
browser ── static files (dist/, brotli) ───────────────┐
   │                                                   │  one origin (tools/serve.ts or nginx)
   ├─ HTTPS /api/*  ──────────► REST API  (server/apps/api)       ──┐
   └─ WSS   /ws     ──────────► Realtime  (server/apps/realtime)  ──┼─► PostgreSQL (ledgers, beasts, battles, tamers)
                                 rules: server/packages/core (pure, seeded RNG, integer math)
```
## Layers (src/)
| Folder | Responsibility |
|---|---|
| `net/http.ts`, `net/api.ts` | REST client. Typed wrappers of the server contract. **Single-flight token refresh** (the server rotates refresh tokens; reuse revokes every session). Network failure → code `network`. |
| `net/realtime.ts` | WebSocket client. Auth as first message, backoff 1/2/4/8/15 s, close 4001 (replaced) / 4003 (unauthorized) are final, the unanswered battle command is resent **byte-identical** (same seq) after a reconnect. Keeps no game state. |
| `state/session.ts` | Account/Tamer summary, saved refresh token (localStorage), guest entry (opt-in), sign-out. One `HttpClient` + one `RealtimeClient` for the whole app. |
| `scenes/` | Phaser scenes: Boot, Auth, Tamer, Starter, World, PreBattle, Battle, Collection, Formation, TamerCenter. Overlay scenes run on top of World and report back through `game.events` (`overlay:closed`). |
| `world/art.ts` | Renders ART's art layer v2 (tilemap layers, y-sorted props, landmarks, NPCs, painted Town v2 building/sign/lamps/glow, animated Tamer sheet with the distance-locked walk cycle). Presentation only. |
| `input/controls.ts` | One "held direction" from keyboard (arrows/WASD) and an on-screen pad for touch. Scenes never read devices directly. |
| `ui/` | Button/panel/toast kit (design space 1280×720, FIT-scaled), formation model + view, overlay helpers. HTML inputs (login, name) use Phaser DOM elements so mobile keyboards and password managers work. |
| `util/` | Display names, DES reason-code texts (verbatim), objective ladder, result lines, logging ring buffer. All ported from the Godot client with the same wording. |
| `tools/` | `fetch_backend`, `sync_assets`, `stack` (real local backend), `serve` (reference production server), `compress`, `package_release`, `perf`. |

## Scene lifecycle
`Boot` (preload shared art/data, restore session) → `Auth` | `Tamer` | `Starter` | `World`. `World` stays alive while overlays (PreBattle, Battle, Collection, Formation, TamerCenter) run above it; it locks input while one is open. Every scene removes its realtime listeners on `shutdown`; the world scene destroys its sprites and controls. Sign-out and "session replaced" stop all scenes and return to `Auth`.

## Authority boundaries
* Position: `move_step` → `move_ok` / `move_reject`; the Tamer is drawn only after `move_ok`; `world_state` always wins (resync).
* Encounters/NPC/POI: server decides; the client opens the screen for the `battle` view it receives (`setup` → PreBattle, `active` → Battle, also after reconnect via `battle_state`).
* Battle: the view's `legal[]` list is the only source of buttons; commands carry the server's `seq`; events animate/log; the snapshot replaces the display at the end of every batch.
* Economy: nothing is computed client-side. Potions, recovery, taming, party and formation are REST calls whose results are re-read from the server.

## Asset loading and caching
Shared art and JSON load once in Boot (progress bar); battlers/portraits lazy-load on first use and stay in Phaser's texture cache; `asset_manifest.json` (path, size, SHA-256) is generated at sync time. HTTP caching: hashed bundles `immutable`, images 1 day + stale-while-revalidate, `index.html` and `data/` revalidate (ETag).

## Error handling and logging
Every REST call returns `{ok:false, code, message}` (never throws). Player-facing text comes from the DES table in `util/errors.ts` (unknown code → neutral fallback, never a raw code). Uncaught errors and unhandled rejections go to a 200-line ring buffer (`window.__hirayaLog()`), no tokens/emails/passwords are logged. A "Reconnecting…" banner shows while the socket is down.

## Memory
Scenes release listeners and display objects on shutdown; overlay scenes are stopped (not hidden). Measured JS heap after load: see [PERFORMANCE](PERFORMANCE.md).
