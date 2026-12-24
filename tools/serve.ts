// Reference production server for the browser build (no paid service needed; any static host + reverse proxy with the same rules works, see docs/DEPLOYMENT.md):
//   * serves dist/ with pre-compressed (.br/.gz) negotiation, long-lived caching for hashed files, revalidation for index.html and data, and security headers (CSP etc.)
//   * proxies /api/* to the REST API and /ws to the realtime service, so the browser talks to ONE origin (no CORS, one TLS certificate)
// Env: PORT (8080), DIST (dist), API_ORIGIN (http://127.0.0.1:3000), WS_ORIGIN (http://127.0.0.1:3001).
import { createServer, request as httpRequest, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { connect } from "node:net";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const TYPES: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".png": "image/png", ".ttf": "font/ttf", ".svg": "image/svg+xml", ".webp": "image/webp", ".ico": "image/x-icon", ".map": "application/json" };
export const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ws: wss:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'";
export interface ServeOptions { port: number; dist: string; apiOrigin: string; wsOrigin: string }

// Behind the relay agent (TRUST_FORWARDED=1, loopback peer only) the visitor address is the one the agent took from cf-connecting-ip; otherwise it is always the socket address (a client can never choose it).
function forwardedFor(req: IncomingMessage): string {
  const peer = req.socket.remoteAddress ?? "";
  if (process.env["TRUST_FORWARDED"] === "1" && (peer === "127.0.0.1" || peer === "::1" || peer === "::ffff:127.0.0.1")) { const f = String(req.headers["x-forwarded-for"] ?? "").split(",")[0]!.trim(); if (f) return f; }
  return peer;
}

function headersFor(path: string, ext: string): Record<string, string> {
  const hashed = /\/app\/[^/]+-[A-Za-z0-9_-]{8,}\.(js|css)$/.test(path);
  return {
    "Content-Security-Policy": CSP, "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY", "Permissions-Policy": "camera=(), microphone=(), geolocation=()", "Cross-Origin-Opener-Policy": "same-origin",
    "Cache-Control": hashed ? "public, max-age=31536000, immutable" : ext === ".png" || ext === ".ttf" ? "public, max-age=86400, stale-while-revalidate=604800" : "no-cache",
  };
}

function serveStatic(o: ServeOptions, req: IncomingMessage, res: ServerResponse): void {
  let rel: string; try { rel = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname); } catch { res.writeHead(400, { "Content-Type": "text/plain" }).end("Bad request"); return; }   // a malformed %-escape used to throw and crash the process
  if (rel.includes("\0")) { res.writeHead(400).end(); return; } if (rel.endsWith("/")) rel += "index.html";
  const root = resolve(o.dist); const file = resolve(join(root, normalize(rel)));
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  let target = file; if (!existsSync(target) || statSync(target).isDirectory()) { res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found"); return; }
  const ext = extname(target), enc = String(req.headers["accept-encoding"] ?? ""); const h = headersFor("/" + rel.replace(/^\//, ""), ext); let encoding = "";
  if ([".js", ".css", ".json", ".html", ".ttf", ".svg"].includes(ext)) { if (/\bbr\b/.test(enc) && existsSync(file + ".br")) { target = file + ".br"; encoding = "br"; } else if (/\bgzip\b/.test(enc) && existsSync(file + ".gz")) { target = file + ".gz"; encoding = "gzip"; } }
  const st = statSync(target); const etag = `"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}${encoding}"`;
  const head: Record<string, string | number> = { ...h, "Content-Type": TYPES[ext] ?? "application/octet-stream", "Content-Length": st.size, ETag: etag, Vary: "Accept-Encoding" }; if (encoding) head["Content-Encoding"] = encoding;
  if (req.headers["if-none-match"] === etag) { res.writeHead(304, head); res.end(); return; }
  res.writeHead(200, head); if (req.method === "HEAD") res.end(); else createReadStream(target).pipe(res);
}

function proxyHttp(origin: string, strip: string, req: IncomingMessage, res: ServerResponse): void {
  const u = new URL(origin); const path = (req.url ?? "/").slice(strip.length) || "/";
  const p = httpRequest({ host: u.hostname, port: u.port, method: req.method, path: path.startsWith("/") ? path : "/" + path, headers: { ...req.headers, host: u.host, "x-forwarded-for": forwardedFor(req) } }, (r) => { res.writeHead(r.statusCode ?? 502, r.headers); r.pipe(res); });
  p.on("error", () => { if (!res.headersSent) res.writeHead(502, { "Content-Type": "application/json" }); res.end(JSON.stringify({ error: { code: "bad_gateway", message: "backend unavailable" } })); });
  req.pipe(p);
}

export function startServer(o: ServeOptions): Promise<Server> {
  const server = createServer((req, res) => {
    const p = req.url ?? "/";
    if (p === "/healthz") { res.writeHead(200, { "Content-Type": "application/json" }).end('{"ok":true}'); return; }
    if (p.startsWith("/api/") || p === "/api") return proxyHttp(o.apiOrigin, "/api", req, res);
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405).end(); return; }
    serveStatic(o, req, res);
  });
  server.on("upgrade", (req, socket, head) => {   // WebSocket: pipe the raw upgrade to the realtime service (it validates the token itself, first message)
    if (!(req.url ?? "").startsWith("/ws")) { socket.destroy(); return; }
    const u = new URL(o.wsOrigin); const up = connect(Number(u.port), u.hostname, () => {
      up.write(`${req.method} ${req.url} HTTP/1.1\r\n` + Object.entries({ ...req.headers, host: u.host, "x-forwarded-for": forwardedFor(req) }).map(([k, v]) => `${k}: ${v}`).join("\r\n") + "\r\n\r\n"); if (head.length) up.write(head); socket.pipe(up).pipe(socket);
    });
    up.on("error", () => socket.destroy()); socket.on("error", () => up.destroy());
  });
  return new Promise((res) => server.listen(o.port, () => res(server)));
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1] === fileURLToPath(import.meta.url)) {
  const o: ServeOptions = { port: Number(process.env["PORT"] ?? 8080), dist: process.env["DIST"] ?? "dist", apiOrigin: process.env["API_ORIGIN"] ?? "http://127.0.0.1:3000", wsOrigin: process.env["WS_ORIGIN"] ?? "http://127.0.0.1:3001" };
  await startServer(o); console.log(`serving ${o.dist} on :${o.port} (api -> ${o.apiOrigin}, ws -> ${o.wsOrigin})`);
}
