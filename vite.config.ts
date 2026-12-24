import { defineConfig } from "vite";
// Same-origin dev/preview: /api -> API (prefix stripped), /ws -> realtime. Matches the hosted layout (tools/serve.ts and deploy/nginx.conf do the same in production).
const api = process.env["HIRAYA_API_TARGET"] ?? "http://127.0.0.1:3000";
const ws = process.env["HIRAYA_WS_TARGET"] ?? "http://127.0.0.1:3001";
const proxy = { "/api": { target: api, rewrite: (p: string) => p.replace(/^\/api/, "") }, "/ws": { target: ws, ws: true } };
// Production build (ENG): hashed assets (immutable cache), Phaser in its own chunk (cached across releases), no source maps in dist.
export default defineConfig({
  base: "./",
  build: { target: "es2022", sourcemap: false, assetsDir: "app", chunkSizeWarningLimit: 2000, rollupOptions: { output: { manualChunks: (id) => (id.includes("node_modules/phaser") ? "phaser" : undefined) } } },
  server: { host: "0.0.0.0", port: 5173, proxy }, preview: { host: "0.0.0.0", port: 5173, proxy },
});
