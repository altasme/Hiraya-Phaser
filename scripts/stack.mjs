// Starts a REAL Hiraya server stack (throwaway Postgres database + API + realtime) from the Hiraya Wildlands server code, for integration and browser tests.
// The server is the authority for every rule; this repo contains none of it. Needs: WILDLANDS_DIR (default /home/user/Hiraya-Wildlands), a running Postgres
// superuser URL in TEST_DATABASE_URL (default postgres://postgres:postgres@localhost:5432/postgres), psql, node 26.
// Library: `const s = await startStack(); ... await s.stop()`. CLI: `node scripts/stack.mjs` keeps it running and prints the ports.
import { spawn, execFileSync } from "node:child_process";
import { createServer } from "node:net";

const freePort = () => new Promise((res) => { const s = createServer(); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => res(p)); }); });
const until = async (fn, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await fn()) return true; } catch { /* retry */ } await new Promise((r) => setTimeout(r, 250)); } return false; };

export async function startStack(opts = {}) {
  const root = opts.wildlandsDir ?? process.env.WILDLANDS_DIR ?? "/home/user/Hiraya-Wildlands";
  const admin = opts.adminUrl ?? process.env.TEST_DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/postgres";
  const db = `hiraya_phaser_${process.pid}_${Date.now() % 100000}`;
  execFileSync("psql", [admin, "-qc", `CREATE DATABASE ${db}`]);
  const u = new URL(admin); u.pathname = "/" + db; const databaseUrl = u.toString();
  const env = { ...process.env, DATABASE_URL: databaseUrl, ACCESS_TOKEN_SECRET: "phaser-secret-phaser-secret-phaser-0000", SANDBOX_WEBHOOK_SECRET: "phaser-sandbox-secret-phaser-sandbox-00", TRUST_PROXY: "0", HIRAYA_ENV: "test", TEST_TOOLS: "1", DEMO_TAMING: opts.demoTaming === false ? "0" : "1", GUEST_REGISTRATION: opts.guestRegistration === false ? "0" : "1", SANDBOX_PAYMENTS: "1" };
  execFileSync("node", ["server/db/migrate.ts"], { cwd: root, env, stdio: "ignore" });
  const apiPort = opts.apiPort ?? await freePort(), wsPort = opts.wsPort ?? await freePort();
  const procs = [];
  const run = (script, port) => { const p = spawn("node", [script], { cwd: root, env: { ...env, PORT: String(port) }, stdio: opts.verbose ? "inherit" : "ignore" }); procs.push(p); return p; };
  run("server/apps/api/src/main.ts", apiPort); run("server/apps/realtime/src/main.ts", wsPort);
  const ok = await until(async () => (await fetch(`http://127.0.0.1:${apiPort}/health`)).ok && (await fetch(`http://127.0.0.1:${wsPort}/health`)).ok);
  const stop = async () => { for (const p of procs) p.kill("SIGTERM"); await new Promise((r) => setTimeout(r, 400)); try { execFileSync("psql", [admin, "-qc", `DROP DATABASE IF EXISTS ${db} WITH (FORCE)`], { stdio: "ignore" }); } catch { /* best effort */ } };
  if (!ok) { await stop(); throw new Error("stack did not become healthy"); }
  const sql = (q) => execFileSync("psql", [databaseUrl, "-Atqc", q]).toString().trim();
  return { apiUrl: `http://127.0.0.1:${apiPort}`, wsUrl: `ws://127.0.0.1:${wsPort}/ws`, apiPort, wsPort, databaseUrl, sql, stop };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const s = await startStack({ verbose: false });
  console.log(JSON.stringify({ apiPort: s.apiPort, wsPort: s.wsPort, db: s.databaseUrl }));
  const bye = async () => { await s.stop(); process.exit(0); };
  process.on("SIGINT", bye); process.on("SIGTERM", bye);
  setInterval(() => {}, 1 << 30);
}
