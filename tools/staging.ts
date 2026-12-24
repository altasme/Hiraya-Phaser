// Controlled STAGING launcher for the external VS-1 web playtest, on ONE machine you already have (director rule: no paid infrastructure is provisioned by this repository).
// Differences from `npm run playtest` (throwaway, demo taming on) and from the CI stack:
//   * PERSISTENT database: DATABASE_URL points at a Postgres database YOU created; migrations are applied idempotently at start; nothing is dropped on stop.
//   * NO default secrets: ACCESS_TOKEN_SECRET (>= 32 chars) and DATABASE_URL are required.
//   * Production client build (`dist/`, no test tools), demo taming OFF, guest registration OFF, payments/withdrawals/referral flags left at the backend defaults (off).
//   * Binds to 127.0.0.1 only: put a TLS tunnel or reverse proxy in front (see docs/WEB_PLAYTEST_RELEASE.md).
// Run:  DATABASE_URL=postgres://owner:pw@127.0.0.1:5432/hiraya_staging ACCESS_TOKEN_SECRET=<random 48+ chars> node tools/staging.ts
import { spawn, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { startServer } from "./serve.ts";

const BACKEND = process.env["WILDLANDS_DIR"] ?? join(process.cwd(), ".backend");
const need = (k: string): string => { const v = process.env[k]; if (!v) { console.error(`staging: ${k} is required`); process.exit(2); } return v; };
const dbUrl = need("DATABASE_URL"), secret = need("ACCESS_TOKEN_SECRET");
if (secret.length < 32 || /test|changeme|secret-phaser/i.test(secret)) { console.error("staging: ACCESS_TOKEN_SECRET must be >= 32 random characters and not a test value"); process.exit(2); }
if (/@(127\.0\.0\.1|localhost)[:/]/.test(dbUrl) === false && process.env["STAGING_ALLOW_REMOTE_DB"] !== "1") { console.error("staging: DATABASE_URL is not local; set STAGING_ALLOW_REMOTE_DB=1 if that is intended"); process.exit(2); }
const dist = process.env["DIST"] ?? "dist";
if (!existsSync(join(dist, "index.html"))) { console.error(`staging: ${dist}/index.html not found: run \`npm run build\` first`); process.exit(2); }
if (!existsSync(join(BACKEND, "server"))) { console.error("staging: backend not fetched: run `npm run backend:fetch` and `npm --prefix .backend ci`"); process.exit(2); }

const apiPort = Number(process.env["API_PORT"] ?? 3000), wsPort = Number(process.env["WS_PORT"] ?? 3001), port = Number(process.env["PORT"] ?? 8080);
// Deliberately NOT inherited from the shell: anything that could switch on test-only behaviour.
const { DEMO_TAMING: _a, GUEST_REGISTRATION: _b, SANDBOX_PAYMENTS: _c, ...clean } = process.env;
const env = { ...clean, DATABASE_URL: dbUrl, ACCESS_TOKEN_SECRET: secret, SANDBOX_WEBHOOK_SECRET: process.env["SANDBOX_WEBHOOK_SECRET"] ?? randomBytes(32).toString("hex"), NODE_ENV: "production", HIRAYA_ENV: "staging", DEMO_TAMING: "0", GUEST_REGISTRATION: "0", BIND_HOST: "127.0.0.1", TRUST_PROXY: process.env["TRUST_PROXY"] ?? "1" };

await new Promise<void>((res, rej) => { const m = spawn(process.execPath, [join(BACKEND, "server/db/migrate.ts")], { cwd: BACKEND, env, stdio: "inherit" }); m.on("exit", (c) => (c === 0 ? res() : rej(new Error(`migrate exited ${c}`)))); });
const run = (script: string, p: number): ChildProcess => spawn(process.execPath, [join(BACKEND, script)], { cwd: BACKEND, env: { ...env, PORT: String(p) }, stdio: "inherit" });
const api = run("server/apps/api/src/main.ts", apiPort), rt = run("server/apps/realtime/src/main.ts", wsPort);
for (const [n, p] of [["api", apiPort], ["realtime", wsPort]] as const) {
  const end = Date.now() + 60000; let ok = false;
  while (Date.now() < end && !ok) { try { ok = (await fetch(`http://127.0.0.1:${p}/health`)).ok; } catch { /* wait */ } if (!ok) await new Promise((r) => setTimeout(r, 250)); }
  if (!ok) { console.error(`staging: ${n} did not become healthy`); api.kill(); rt.kill(); process.exit(1); }
}
const server = await startServer({ port, dist, apiOrigin: `http://127.0.0.1:${apiPort}`, wsOrigin: `http://127.0.0.1:${wsPort}` });
console.log(`VS-1 STAGING ready on http://127.0.0.1:${port}/ (production client, guest registration OFF, demo taming OFF). Put HTTPS in front of it. Data persists in the database.`);
const stop = (): void => { server.close(); api.kill(); rt.kill(); setTimeout(() => { api.kill("SIGKILL"); rt.kill("SIGKILL"); process.exit(0); }, 2500); };   // the realtime server can outlive SIGTERM while sockets are open
process.on("SIGINT", stop); process.on("SIGTERM", stop);
