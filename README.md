# Hiraya Wildlands (Phaser client, ART-owned visuals)

Phaser 3 + TypeScript + Vite. Presentation only: rules live on the server (see the Godot repo's `server/packages/core`).

```bash
npm install
npm run dev        # http://localhost:5173
npx vite build && npx vite preview --port 4173
```
QA flags (query string): `?at=x,y`, `?gate=open`, `?hud=0`, `?tile=N`, `?scene=battle&demo=1`, `?scene=ui&screen=login|register|creation|starter|collection|formation|tamercenter|wallet|harvest|result|dialogue|quest|hub`.
Tools: `tools/migrate_assets.py` (asset copy from the Godot repo), `tools/shot.mjs` (screenshot), `tools/record.mjs` (video), `tools/perf.mjs` (load probe). Report: `docs/art/MIGRATION_REPORT.md`.
