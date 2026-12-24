// One command for the closed VS-1 playtest on ONE machine: a throwaway Postgres database + API + realtime (backend pinned in backend.lock) with
// demo taming and guest registration ON (isolated test environment only, HIRAYA_ENV=demo), plus the labelled test build served with the production CSP.
// Prereqs: `npm run backend:fetch`, `npm --prefix .backend ci`, `npm run build:playtest`, TEST_DATABASE_URL (a Postgres superuser URL). Nothing is deployed; nothing is paid.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { startServer } from "./serve.ts";
import { startStack } from "./stack.ts";

const dist = process.env["DIST"] ?? "dist-playtest";
if (!existsSync(join(dist, "index.html"))) { console.error(`${dist}/index.html not found: run \`npm run build:playtest\` first`); process.exit(1); }
const stack = await startStack({ demoTaming: true, guestRegistration: true, env: "demo", logDir: process.env["STACK_LOG_DIR"] });
const port = Number(process.env["PORT"] ?? 8080);
const server = await startServer({ port, dist, apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
console.log(`VS-1 TEST BUILD ready: http://127.0.0.1:${port}/   (guest entry: add ?guest=1; demo taming ON; data is throwaway and deleted when this process stops)`);
const stop = async (): Promise<void> => { server.close(); await stack.stop(); process.exit(0); };
process.on("SIGINT", () => void stop()); process.on("SIGTERM", () => void stop());
