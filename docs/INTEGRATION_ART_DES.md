# Integration: one application, three departments

Branch `integration/phaser-unified` = `main` 21a3b26 (DES gameplay + ART visuals, already integrated by DES/ART) + `art/phaser-migration` 1a05fd0 + the ENG layer below. Every earlier line stays in history (merge commits, no force-push). ENG's earlier stand-alone client (`claude/vibrant-allen-93uzbr` b5e5593 and the merge 2942ed9) is **superseded as a production client**: its screens duplicated DES/ART screens, so they were not carried into the tree. They remain in history.

## Ownership (one production screen = one implementation)
| Area | Owner | Files |
|---|---|---|
| Rules-facing client code, controllers, gameplay tests | DES | `src/world/*`, `src/battle/{flow,model,live,adapter,presentation}.ts`, `src/collection/*`, `src/data/*`, `src/services.ts`, `src/ui/UIScene.ts` (screen logic), `tests/*` gameplay |
| Presentation (renderers, theme, layouts, captures) | ART | `src/art/*`, `src/ui/kit.ts` look, `public/assets`, `docs/art/*` |
| Network layer, auth/session, config, build, CI, deploy, release, security | ENG | `src/net/*`, `vite.config.ts`, `tools/*`, `deploy/`, `.github/`, `backend.lock`, `docs/{ARCHITECTURE,TESTING,DEPLOYMENT,SECURITY,...}` |
Rule: ART code takes view-models and emits intents, it never calls `src/net`. DES controllers own commands. ENG owns the one REST/realtime client (`ApiClient`, `RealtimeClient`) and the wire types (`protocol.ts`); a wire-type change needs an ENG review and the real-server integration tests.

## Shared interfaces
- `services` singleton (`src/services.ts`): `api: ApiClient`, `rt: RealtimeClient`, session restore (refresh token in `localStorage`, see SECURITY).
- `BattleModel` (DES) -> `BattleArt` (ART) through `src/battle/adapter.ts`; world: `WorldController` (DES) -> `WorldArt` (ART).
- Scale: Phaser RESIZE (100% x 100%); the wide-V battle layout and screens adapt to any size (ART).

## What ENG changed in the merged tree (and why)
1. `ApiClient.refresh()` is now **single-flight** and a 401 retries with a token another request already refreshed (finding I-1: the server rotates refresh tokens and revokes the session on replay, so concurrent 401s logged players out). Unit test + real-server test.
2. Tests added on the real stack: backend contract, security scope (cross-account access, reuse of refresh token), world content (all NPC/POI interactions).
3. Build: hashed assets, Phaser chunk, brotli/gzip, no source maps (`vite.config.ts`, `tools/compress.ts`); `tools/serve.ts` (CSP, caching, proxy); `deploy/nginx.conf`; deterministic release package (`tools/package_release.ts`).
4. CI (`.github/workflows/ci.yml`): typecheck, unit, game-data drift vs the pinned backend, build, audit, integration, browser journey, release artifact. **Not yet run on GitHub** (needs the `BACKEND_TOKEN` secret).
5. Toolchain pinned exactly (TypeScript 7.1.2, Vite 8.4.5, Vitest 5.1.2, Phaser 3.90.0).

## Retired duplicates (kept in git history only)
ENG scenes Auth/Tamer/Starter/World/PreBattle/Battle/Collection/Formation/TamerCenter, ENG `src/world/art.ts` world renderer, ENG `src/ui/*`, ENG E2E suite and perf tools (they drove the retired scenes), ART `UIScene` sample screens (already retired by ART), ART stand-alone `WorldScene`/`BattleScene` demo, `tools/migrate_assets.py` (replaced by the tracked `public/assets`).

## Open decisions for the Director (not decided by ENG)
1. **UI technology.** ART reports a Director directive "DOM panels are the official UI, canvas = world/battle". `main` currently implements screens as ART canvas screens (`src/ui/UIScene.ts`). Both cannot be the production UI. ENG has not changed it. DES/ART need one ruling.
2. **Beast set.** ART's latest default is the approved M1 set; the v2 set is behind `?beasts=v2` for comparison only.
3. **`main`.** This branch is NOT merged into `main`. Fast-forwarding `main` to it is the Director's call.
