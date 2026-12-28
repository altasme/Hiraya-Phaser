// Starts a REAL local backend (throwaway Postgres database, API, realtime) from the pinned checkout in .backend/. Used by the integration tests, the browser tests and `npm run stack`.
// Needs Postgres (TEST_DATABASE_URL = superuser URL). Demo environment only: HIRAYA_ENV=demo, never production. Nothing here is a mock: these are the server's own entry points.
import { spawn, type ChildProcess } from "node:child_process";
import { createWriteStream, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const BACKEND = join(root, ".backend");
export interface Stack { api: string; ws: string; dbUrl: string; stop(): Promise<void> }
export interface StackOptions { demoTaming?: boolean; /** Guest registration (backend switch S-2): on by default here because this stack is a throwaway test environment. */ guestRegistration?: boolean; apiPort?: number; logDir?: string; env?: "demo" | "test"; /** TEST ONLY: the sandbox payment provider (fake, local). Never set outside throwaway test databases. */ sandboxPayments?: boolean }

async function waitHealthy(url: string, ms = 60000): Promise<void> {
  const end = Date.now() + ms;
  while (Date.now() < end) { try { if ((await fetch(url)).ok) return; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 250)); }
  throw new Error(`not healthy: ${url}`);
}

export async function startStack(o: StackOptions = {}): Promise<Stack> {
  if (!existsSync(join(BACKEND, "server"))) throw new Error("run `npm run backend:fetch` first");
  const admin = process.env["TEST_DATABASE_URL"];
  if (!admin) throw new Error("set TEST_DATABASE_URL to a superuser postgres URL");
  // STACK_REUSE_DB=<existing database name>: keep and reuse that database (playtest link: accounts survive a restart of this machine); it is never created or dropped here.
  const reuse = process.env["STACK_REUSE_DB"]; if (reuse && !/^[A-Za-z0-9_]+$/.test(reuse)) throw new Error("STACK_REUSE_DB must be a plain database name");
  const dbName = reuse ?? `hiraya_phaser_${process.pid}_${Math.floor(Math.random() * 1e6)}`;
  if (!reuse) { const c = new pg.Client({ connectionString: admin }); await c.connect(); await c.query(`CREATE DATABASE ${dbName}`); await c.end(); }
  const u = new URL(admin); u.pathname = `/${dbName}`; const dbUrl = u.toString();
  const apiPort = o.apiPort ?? 20000 + Math.floor(Math.random() * 20000), wsPort = apiPort + 1;
  const env = { ...process.env, DATABASE_URL: dbUrl, ACCESS_TOKEN_SECRET: "phaser-test-secret-phaser-test-secret-00", SANDBOX_WEBHOOK_SECRET: "phaser-sandbox-secret-phaser-sandbox-00", HIRAYA_ENV: o.env ?? "demo", NODE_ENV: o.env ?? "demo", DEMO_TAMING: o.demoTaming === false ? "0" : "1", TEST_TOOLS: "1", GUEST_REGISTRATION: o.guestRegistration === false ? "0" : "1", ...(o.sandboxPayments ? { SANDBOX_PAYMENTS: "1" } : {}) };
  const run = (script: string, port: number, tag: string): ChildProcess => {
    const p = spawn(process.execPath, [join(BACKEND, script)], { cwd: BACKEND, env: { ...env, PORT: String(port) }, stdio: ["ignore", "pipe", "pipe"] });
    if (o.logDir) { const s = createWriteStream(join(o.logDir, `${tag}.log`)); p.stdout!.pipe(s); p.stderr!.pipe(s); } else { p.stdout!.resume(); p.stderr!.resume(); }
    return p;
  };
  await new Promise<void>((res, rej) => { const m = spawn(process.execPath, [join(BACKEND, "server/db/migrate.ts")], { cwd: BACKEND, env, stdio: "ignore" }); m.on("exit", (code) => (code === 0 ? res() : rej(new Error(`migrate exited ${code}`)))); });
  const api = run("server/apps/api/src/main.ts", apiPort, "api"), rt = run("server/apps/realtime/src/main.ts", wsPort, "realtime");
  try { await waitHealthy(`http://127.0.0.1:${apiPort}/health`); await waitHealthy(`http://127.0.0.1:${wsPort}/health`); }
  catch (e) { api.kill(); rt.kill(); throw e; }
  return {
    api: `http://127.0.0.1:${apiPort}`, ws: `ws://127.0.0.1:${wsPort}/ws`, dbUrl,
    async stop() {
      api.kill(); rt.kill(); await new Promise((r) => setTimeout(r, 300));
      if (reuse) return;
      const a = new pg.Client({ connectionString: admin }); await a.connect(); await a.query(`DROP DATABASE IF EXISTS ${dbName} WITH (FORCE)`).catch(() => undefined); await a.end();
    },
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const s = await startStack({ logDir: process.env["STACK_LOG_DIR"] });
  console.log(`HIRAYA_API_URL=${s.api}\nHIRAYA_WS_URL=${s.ws}`);
  process.on("SIGINT", () => void s.stop().then(() => process.exit(0))); process.on("SIGTERM", () => void s.stop().then(() => process.exit(0)));
  setInterval(() => undefined, 1 << 30);
}
