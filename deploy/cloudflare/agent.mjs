// Server-side half of the staging relay (ENG, D-ENG-064). Runs next to the game server stack (here tools/web_preview/serve.ts on 127.0.0.1:8080 with TRUST_FORWARDED=1, which proxies
// /api and /ws to the unchanged API and realtime services). Opens ONE outbound WebSocket to the relay Worker and answers its requests locally. Only /api and /ws paths are ever served.
// The agent is the only thing allowed to say who the visitor is: it sets x-forwarded-for from cf-connecting-ip (set by Cloudflare) and drops every other address header.
// Usage: NODE_USE_ENV_PROXY=1 RELAY_URL=wss://<worker-host>/__relay/connect RELAY_KEY=... [LOCAL=127.0.0.1:8080] node deploy/relay/agent.mjs
import http from "node:http";
import WebSocket from "ws";
const URL_ = process.env.RELAY_URL, KEY = process.env.RELAY_KEY, LOCAL = process.env.LOCAL ?? "127.0.0.1:8080";
const [host, port] = LOCAL.split(":");
const CHUNK = 192 * 1024;
const MAX_SOCKS = 50;
export function allowed(p) {
  if (typeof p !== "string" || /[\\\r\n\0]|\.\.|%2e|%2f|%5c|%00|\/\//i.test(p)) return false;       // no traversal, encoded dots/slashes, backslash, control characters, empty segments
  return p.startsWith("/api/") || p === "/ws" || p.startsWith("/ws/") || p.startsWith("/ws?");
}
const DROP = new Set(["host", "connection", "upgrade", "content-length", "transfer-encoding", "te", "expect", "keep-alive", "trailer", "forwarded", "x-real-ip", "x-forwarded-host", "x-forwarded-proto", "accept-encoding"]);
export function localHeaders(pairs, bodyLength) {
  const h = {};
  for (const [k, v] of pairs) { const key = String(k).toLowerCase(); if (!DROP.has(key) && !key.startsWith("proxy-")) h[key] = String(v); }
  if (h["cf-connecting-ip"]) h["x-forwarded-for"] = h["cf-connecting-ip"]; else delete h["x-forwarded-for"];
  h.host = LOCAL; h["accept-encoding"] = "identity";
  if (bodyLength > 0) h["content-length"] = String(bodyLength);
  return h;
}
const socks = new Map();
let attempt = 0;
function connect() {
  const ws = new WebSocket(URL_, { headers: { authorization: `Bearer ${KEY}` } });       // the key travels in a header, never in the URL
  const send = (o) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(o)); };
  ws.on("open", () => { attempt = 0; console.log("relay: connected"); });
  ws.on("message", (raw) => {
    const m = JSON.parse(raw.toString());
    if (m.t === "req") handle(m, send);
    else if (m.t === "wsopen") openSock(m, send);
    else if (m.t === "wsmsg") socks.get(m.id)?.send(m.bin ? Buffer.from(m.d, "base64") : m.d);
    else if (m.t === "wsclose") { socks.get(m.id)?.close(); socks.delete(m.id); }
  });
  ws.on("close", () => { for (const s of socks.values()) s.close(); socks.clear(); console.log("relay: disconnected, retrying"); setTimeout(connect, Math.min(30000, 1000 * 2 ** attempt++)); });
  ws.on("error", (e) => console.log("relay: " + e.message));
}
function fail(m, send, status) {
  send({ t: "res", id: m.id, status, headers: [["content-type", "text/plain"]] });
  send({ t: "chunk", id: m.id, b: Buffer.from(status === 404 ? "not found" : "local server unavailable").toString("base64") });
  send({ t: "end", id: m.id });
}
function handle(m, send) {
  if (!allowed(m.path)) return fail(m, send, 404);
  const body = m.body ? Buffer.from(m.body, "base64") : null;
  const req = http.request({ host, port, method: m.method, path: m.path, headers: localHeaders(m.headers, body?.length ?? 0) }, (res) => {
    const out = { ...res.headers };
    delete out["transfer-encoding"]; delete out["connection"];
    send({ t: "res", id: m.id, status: res.statusCode, headers: Object.entries(out).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, x]) : [[k, String(v)]])) });
    let buf = Buffer.alloc(0);
    res.on("data", (d) => { buf = Buffer.concat([buf, d]); while (buf.length >= CHUNK) { send({ t: "chunk", id: m.id, b: buf.subarray(0, CHUNK).toString("base64") }); buf = buf.subarray(CHUNK); } });
    res.on("end", () => { if (buf.length) send({ t: "chunk", id: m.id, b: buf.toString("base64") }); send({ t: "end", id: m.id }); });
  });
  req.on("error", () => fail(m, send, 502));
  if (body) req.write(body);
  req.end();
}
function openSock(m, send) {
  if (!allowed(m.path) || socks.size >= MAX_SOCKS) return send({ t: "wsclose", id: m.id });
  const headers = {};
  if (m.ip) headers["x-forwarded-for"] = String(m.ip);
  const s = new WebSocket(`ws://${LOCAL}${m.path}`, { headers, maxPayload: 64 * 1024 });
  socks.set(m.id, s);
  s.on("message", (d, isBin) => send({ t: "wsmsg", id: m.id, bin: isBin, d: isBin ? Buffer.from(d).toString("base64") : d.toString() }));
  s.on("close", () => { if (socks.delete(m.id)) send({ t: "wsclose", id: m.id }); });
  s.on("error", () => s.close());
}
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  if (!URL_ || !KEY) { console.error("set RELAY_URL and RELAY_KEY"); process.exit(1); }
  connect();
}
