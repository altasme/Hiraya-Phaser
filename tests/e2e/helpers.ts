// Browser E2E harness: REAL backend (tools/stack.ts) + the production build served by tools/serve.ts + Chromium (Playwright). Nothing is mocked.
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import pg from "pg";
import { startStack, type Stack } from "../../tools/stack.ts";
import { startServer } from "../../tools/serve.ts";
import type { Server } from "node:http";
import { existsSync } from "node:fs";

export interface Env { stack: Stack; server: Server; base: string; browser: Browser; close(): Promise<void> }
export async function startEnv(dist = "dist"): Promise<Env> {
  if (!existsSync(`${dist}/index.html`)) throw new Error("run `npm run build` first");
  const stack = await startStack({ logDir: process.env["STACK_LOG_DIR"] });
  const port = 30000 + Math.floor(Math.random() * 20000);
  const server = await startServer({ port, dist, apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
  const browser = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"], executablePath: process.env["PW_CHROMIUM"] ?? (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined) });
  return { stack, server, base: `http://127.0.0.1:${port}`, browser, async close() { await browser.close(); server.close(); await stack.stop(); } };
}
export async function sql<T = any>(env: Env, q: string, p: unknown[] = []): Promise<T[]> { const c = new pg.Client({ connectionString: env.stack.dbUrl }); await c.connect(); try { return (await c.query(q, p)).rows as T[]; } finally { await c.end(); } }
export async function waitFor(page: Page, fn: () => unknown, timeout = 30000): Promise<void> { await page.waitForFunction(fn, undefined, { timeout }); }
export const press = (page: Page, label: string): Promise<boolean> => page.evaluate((l) => (window as any).__registry(l), label);
export async function pressWhenReady(page: Page, label: string, timeout = 15000): Promise<void> { await page.waitForFunction((l) => (window as any).__registry(l), label, { timeout }); }
export const activeScenes = (page: Page): Promise<string[]> => page.evaluate(() => (window as any).__game.scene.getScenes(true).map((s: any) => s.scene.key));
export async function newGuest(env: Env, ctx?: BrowserContext): Promise<{ page: Page; ctx: BrowserContext; errors: string[] }> {
  const context = ctx ?? (await env.browser.newContext({ viewport: { width: 1280, height: 720 } })); const page = await context.newPage(); const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(`${env.base}/?guest=1&debug=1`); await waitFor(page, () => (window as any).__hiraya && (window as any).__hiraya.snap(), 45000);
  return { page, ctx: context, errors };
}
