import { defineConfig } from "vite";
// Same-origin dev/preview: /api -> API (prefix stripped), /ws -> realtime. Matches the hosted layout the Godot web build used.
const api = process.env["HIRAYA_API_TARGET"] ?? "http://127.0.0.1:3000";
const ws = process.env["HIRAYA_WS_TARGET"] ?? "http://127.0.0.1:3001";
const proxy = { "/api": { target: api, rewrite: (p: string) => p.replace(/^\/api/, "") }, "/ws": { target: ws, ws: true } };
export default defineConfig({ server: { host: "0.0.0.0", port: 5173, proxy }, preview: { host: "0.0.0.0", port: 5173, proxy }, build: { chunkSizeWarningLimit: 2000 } });
