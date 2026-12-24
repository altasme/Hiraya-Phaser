# Performance measurements
> Status: measured on ENG's earlier stand-alone client (retired, see INTEGRATION_ART_DES.md). Numbers are NOT valid for the integrated build; re-measure with `tools/perf.mjs` (ART) on real hardware.

Measured with `node tools/perf.ts` (raw data: `docs/measurements/perf.json`) and `tools/perf_ab.ts`, production build served by `tools/serve.ts` (brotli), real backend, headless Chromium in a container (**software WebGL via SwiftShader, no GPU**). Load/transfer numbers are real; **frame rates are a lower bound and say nothing reliable about a phone or a desktop GPU**.

## Bundle
| Part | Raw | gzip | brotli |
|---|---|---|---|
| `app/index-*.js` (game code) | 61.9 kB | 22.1 kB | — |
| `app/phaser-*.js` (engine, own chunk, cached across releases) | 1,548 kB | 412.7 kB | (in the 0.38 MB total below) |
| All text assets in `dist/` (JS/CSS/JSON/HTML/TTF) | 1.83 MB | — | **0.38 MB** |
| Art in `dist/assets` (PNG, all) | ≈ 26 MB on disk | | |
Only what a session needs is downloaded: first load ≈ **5.7 MB** (world atlases, Town v2 pieces, tamer sheet, 3 starter portraits + the logo); battlers (8) and portraits load lazily on first use.

## Load (guest entry → interactive world, cold cache unless noted)
| Network profile | Time to interactive world | Transferred | Requests |
|---|---|---|---|
| unthrottled (localhost) | 1.8 s | 5.7 MB | 70 |
| "4G" 9 Mbps / 40 ms | 6.7–6.8 s | 5.7 MB | 70 |
| "slow 3G" 1.6 Mbps / 300 ms | 32 s | 5.7 MB | 70 |
| **4G, warm HTTP cache** (second visit) | **1.9 s** | **7 KB** | 68 (revalidation/304 + cache) |
Cache strategy verified: hashed bundles `immutable`, art 1 day + SWR, `index.html`/`data/` ETag revalidation (see `tests/serve.test.ts`).

## Runtime
| Metric | Result |
|---|---|
| JS heap after load (world) | 28.8 MB |
| Phaser textures in cache | 38 |
| Frame rate in the world, SwiftShader | 10.7 fps avg (p5 8.6) — **not representative** |
| A/B (software GL): baseline 11.5 fps → tilemaps hidden 17 → tilemaps+images hidden 54.5 → nothing drawn 60.5 | cost is fill-rate of ~88 visible overlapping sprites + 4 tilemap layers at 1280×720 under CPU rasterisation |

## Optimisations done
Pre-compressed brotli/gzip, Phaser in its own long-cached chunk, lazy battler/portrait loading, camera culling for 1,129 world sprites (88 visible), water animation limited to 5 fps tile swaps, fixed 1280×720 canvas (CSS-scaled) so GPU fill-rate does not grow with screen size. (Not profiled for per-frame allocations.)

## NOT measured / open
Real GPU and real phone frame rate (the Redmi 14C gate stays open), battery, long-session memory growth beyond 20 min, 3G first-load (32 s is high: a loading screen shows progress, but a smaller first-load art set is recommended if low-bandwidth players matter; options: WebP/atlas-packing of the Town v2 layers — an ART task, the PNGs are ART's masters).
