import { defineConfig, type Plugin } from "vite";
import { rmSync } from "node:fs";
import { join } from "node:path";
// Director directive 2026-12-24: the rejected M1 Beast images and the unapproved Batch 1 images must not ship. The source folders stay in public/ (nothing deleted);
// the build drops them from dist/. They load only in `vite dev` behind ?beasts=m1 / ?beasts=v2 (src/art/beasts.ts).
const keepRejectedArtOut = (): Plugin => ({ name: "keep-rejected-art-out", apply: "build", closeBundle() { for (const d of ["beasts", "beasts_v2"]) rmSync(join("dist", "assets", d), { recursive: true, force: true }); } });
// Same-origin dev/preview: /api -> API (prefix stripped), /ws -> realtime. Matches the hosted layout (tools/serve.ts and deploy/nginx.conf do the same in production).
const api = process.env["HIRAYA_API_TARGET"] ?? "http://127.0.0.1:3000";
const ws = process.env["HIRAYA_WS_TARGET"] ?? "http://127.0.0.1:3001";
const proxy = { "/api": { target: api, rewrite: (p: string) => p.replace(/^\/api/, "") }, "/ws": { target: ws, ws: true } };
// Production build (ENG): hashed assets (immutable cache), Phaser in its own chunk (cached across releases), no source maps in dist.
export default defineConfig({
  plugins: [keepRejectedArtOut()], base: "./",
  build: { target: "es2022", sourcemap: false, assetsDir: "app", chunkSizeWarningLimit: 2000, rollupOptions: { output: { manualChunks: (id) => (id.includes("node_modules/phaser") ? "phaser" : undefined) } } },
  server: { host: "0.0.0.0", port: 5173, proxy }, preview: { host: "0.0.0.0", port: 5173, proxy },
});
