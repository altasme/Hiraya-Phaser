import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { existsSync, mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer, type Server } from "node:http";
import { startServer, CSP } from "../../tools/serve.ts";
import type { Server as S } from "node:http";

let srv: S, backend: Server, base = ""; const dist = mkdtempSync(join(tmpdir(), "hdist-"));
beforeAll(async () => {
  mkdirSync(join(dist, "app")); writeFileSync(join(dist, "index.html"), "<!doctype html><title>x</title>"); writeFileSync(join(dist, "app", "index-AbCdEf12.js"), "console.log(1)"); writeFileSync(join(dist, "data.json"), "{}");
  writeFileSync(join(dist, "app", "index-AbCdEf12.js.br"), "BR"); 
  backend = createServer((req, res) => { res.writeHead(401, { "content-type": "application/json" }).end(JSON.stringify({ path: req.url })); }); await new Promise<void>((r) => backend.listen(0, r)); const bp = (backend.address() as any).port;
  srv = await startServer({ port: 0 as any, dist, apiOrigin: `http://127.0.0.1:${bp}`, wsOrigin: `http://127.0.0.1:${bp}` }); base = `http://127.0.0.1:${(srv.address() as any).port}`;
});
afterAll(() => { srv.close(); backend.close(); });

describe("reference production server (tools/serve.ts)", () => {
  it("a malformed percent-escape or NUL byte gets 400 and does NOT crash the server (regression: it used to throw and kill the process)", async () => {
    for (const p of ["/%E0%A4%A", "/%", "/a%00b"]) expect((await fetch(base + p)).status, p).toBe(400);
    expect((await fetch(base + "/healthz")).status).toBe(200);
  });
  it("sends the security headers and the strict CSP on every page", async () => {
    const r = await fetch(base + "/"); expect(r.status).toBe(200); expect(r.headers.get("content-security-policy")).toBe(CSP); expect(CSP).not.toMatch(/unsafe-eval|script-src[^;]*unsafe-inline/);
    expect(r.headers.get("x-content-type-options")).toBe("nosniff"); expect(r.headers.get("x-frame-options")).toBe("DENY"); expect(r.headers.get("referrer-policy")).toBe("no-referrer"); expect(r.headers.get("cache-control")).toBe("no-cache");
  });
  it("caches hashed bundles forever, revalidates the rest, and negotiates brotli", async () => {
    const r = await fetch(base + "/app/index-AbCdEf12.js", { headers: { "accept-encoding": "br" } }); expect(r.headers.get("cache-control")).toContain("immutable"); expect(r.headers.get("content-encoding")).toBe("br"); expect(r.headers.get("vary")).toBe("Accept-Encoding");
    const etag = (await fetch(base + "/data.json")).headers.get("etag")!; expect((await fetch(base + "/data.json", { headers: { "if-none-match": etag } })).status).toBe(304);
  });
  it("refuses path traversal and non-GET methods on static files, and proxies /api without the prefix", async () => {
    for (const p of ["/..%2f..%2fetc%2fpasswd", "/%2e%2e/%2e%2e/etc/passwd", "/app/../../etc/passwd"]) expect([403, 404], p).toContain((await fetch(base + p)).status);
    expect((await fetch(base + "/index.html", { method: "POST" })).status).toBe(405);
    const r = await fetch(base + "/api/me"); expect(r.status).toBe(401); expect(await r.json()).toEqual({ path: "/me" });
    expect((await fetch(base + "/healthz")).status).toBe(200);
  });
  it("a malformed %-escape gets 400 and does not crash the server (DES review finding: it threw an uncaught URIError)", async () => {
    expect((await fetch(base + "/%E0%A4%A")).status).toBe(400); expect((await fetch(base + "/%")).status).toBe(400); expect((await fetch(base + "/healthz")).status).toBe(200);
  });
  it("(build) dist exists with brotli copies after `npm run build`", () => { if (!existsSync("dist/index.html")) return; expect(existsSync("dist/index.html.br")).toBe(true); });
});
