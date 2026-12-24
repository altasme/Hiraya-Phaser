// Hiraya Wildlands VS-1 playtest edge (ENG). Derived from the staging relay of the Godot-era deployment (same protocol, same agent); this copy serves the Phaser build as Workers Static Assets, so the page, /api and /ws share ONE https origin (no CORS).
// The game server (API + realtime + persistent Postgres) runs on a machine that cannot accept inbound connections: it opens ONE outbound WebSocket to /__relay/connect (secret RELAY_KEY) and the Worker forwards /api/* and /ws over it. No game rules, no storage, no payment logic here.
// cf-connecting-ip (set by Cloudflare, not forgeable by the visitor) is forwarded so the API's per-address rate limits count each visitor, not the relay. One agent, bodies relayed as base64: fine for a closed playtest, not a production edge.
export class Relay {
  constructor(state, env) { this.env = env; this.agent = null; this.pending = new Map(); this.socks = new Map(); this.n = 0; }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/__relay/connect") {
      const given = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
      if (!this.env.RELAY_KEY || !same(given, this.env.RELAY_KEY))   // an unset key must never match an empty header
       return new Response("forbidden", { status: 403 });
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      server.accept();
      this.attach(server);
      return new Response(null, { status: 101, webSocket: client });
    }
    if (url.pathname === "/__relay/status") return Response.json({ agent: this.agent !== null });
    if (!this.agent) return new Response(JSON.stringify({ error: "staging_offline", message: "The staging server is offline right now." }), { status: 503, headers: { "content-type": "application/json" } });
    return request.headers.get("Upgrade") === "websocket" ? this.openSocket(url, request.headers.get("cf-connecting-ip") ?? "") : this.http(request, url);
  }
  attach(server) {
    try { this.agent?.close(1000, "replaced"); } catch {}
    this.agent = server;
    server.addEventListener("message", (e) => { try { this.onAgent(JSON.parse(e.data)); } catch {} });
    const gone = () => {
      if (this.agent !== server) return;
      this.agent = null;
      for (const p of this.pending.values()) { try { p.ctrl?.close(); } catch {} p.resolve?.(new Response("The staging server went away.", { status: 502 })); }
      this.pending.clear();
      for (const s of this.socks.values()) { try { s.close(1011, "server offline"); } catch {} }
      this.socks.clear();
    };
    server.addEventListener("close", gone); server.addEventListener("error", gone);
  }
  async http(request, url) {
    const id = String(++this.n);
    let body = null;
    if (request.method !== "GET" && request.method !== "HEAD") {
      const buf = new Uint8Array(await request.arrayBuffer());
      if (buf.length > 16 * 1024) return new Response("request too large", { status: 413 });
      body = b64(buf);
    }
    const headers = [...request.headers].filter(([k]) => !["host", "connection", "upgrade", "origin", "referer", "content-length", "transfer-encoding", "te", "expect", "keep-alive", "trailer", "forwarded"].includes(k) && !k.startsWith("proxy-") && (!k.startsWith("cf-") || k === "cf-connecting-ip") && !k.startsWith("x-forwarded") && k !== "x-real-ip");
    return await new Promise((resolve) => {
      const timer = setTimeout(() => { this.pending.delete(id); resolve(new Response("The staging server did not answer in time.", { status: 504 })); }, 60000);
      this.pending.set(id, { resolve: (r) => { clearTimeout(timer); resolve(r); } });
      this.agent.send(JSON.stringify({ t: "req", id, method: request.method, path: url.pathname + url.search, headers, body }));
    });
  }
  openSocket(url, ip) {
    if (this.socks.size >= 50) return new Response("too many connections", { status: 503 });
    const id = "w" + String(++this.n);
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    this.socks.set(id, server);
    this.agent.send(JSON.stringify({ t: "wsopen", id, path: url.pathname + url.search, ip }));
    server.addEventListener("message", (e) => {
      if ((typeof e.data === "string" ? e.data.length : e.data.byteLength) > 64 * 1024) { try { server.close(1009, "message too big"); } catch {} return; }
      const bin = typeof e.data !== "string";
      try { this.agent?.send(JSON.stringify({ t: "wsmsg", id, bin, d: bin ? b64(new Uint8Array(e.data)) : e.data })); } catch {}
    });
    const done = () => { if (this.socks.delete(id)) try { this.agent?.send(JSON.stringify({ t: "wsclose", id })); } catch {} };
    server.addEventListener("close", done); server.addEventListener("error", done);
    return new Response(null, { status: 101, webSocket: client });
  }
  onAgent(m) {
    if (m.t === "res") {
      const p = this.pending.get(m.id); if (!p) return;
      const stream = new ReadableStream({ start: (c) => { p.ctrl = c; } });
      p.resolve(new Response(stream, { status: m.status, headers: m.headers.filter(([k]) => RESPONSE_HEADERS.has(String(k).toLowerCase())) }));
    } else if (m.t === "chunk") { this.pending.get(m.id)?.ctrl?.enqueue(unb64(m.b)); }
    else if (m.t === "end") { const p = this.pending.get(m.id); if (p) { try { p.ctrl?.close(); } catch {} this.pending.delete(m.id); } }
    else if (m.t === "wsmsg") { const s = this.socks.get(m.id); if (s) s.send(m.bin ? unb64(m.d) : m.d); }
    else if (m.t === "wsclose") { const s = this.socks.get(m.id); if (s) { this.socks.delete(m.id); try { s.close(1000, "closed"); } catch {} } }
  }
}
const RESPONSE_HEADERS = new Set(["content-type", "content-length", "cache-control", "etag", "retry-after", "www-authenticate", "location", "vary", "date"]);   // no set-cookie, no access-control-*
function same(a, b) { let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; }
function b64(u8) { let s = ""; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); }
function unb64(s) { const bin = atob(s); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8; }
const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", json: "application/json; charset=utf-8", png: "image/png", webp: "image/webp", ttf: "font/ttf", svg: "image/svg+xml", ico: "image/x-icon", txt: "text/plain; charset=utf-8", md: "text/markdown; charset=utf-8" };
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ws: wss:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'";
const SECURITY = { "content-security-policy": CSP, "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "x-frame-options": "DENY", "permissions-policy": "camera=(), microphone=(), geolocation=()", "cross-origin-opener-policy": "same-origin" };
let cur = { at: 0, id: "" };
// The live build is the folder named in the R2 object "current" (written LAST by the deploy script). Switching or rolling back = rewriting that one small object; old builds stay in the bucket.
async function liveBuild(env) {
  if (Date.now() - cur.at < 5000 && cur.id) return cur.id;
  const o = await env.ASSETS.get("current");
  const id = o ? (await o.text()).trim() : "";
  if (/^b[0-9a-f]{10}$/.test(id)) cur = { at: Date.now(), id };
  return cur.id;
}
export default {
  async fetch(request, env) {
    const p = new URL(request.url).pathname;
    if (p.startsWith("/api/") || p === "/ws" || p.startsWith("/ws/") || p.startsWith("/__relay/")) {
      const o = request.headers.get("origin");
      if (o && !p.startsWith("/__relay/") && new URL(o).host !== new URL(request.url).host) return new Response("cross-origin request refused", { status: 403 });     // the game page and the API share one origin
      return env.RELAY.get(env.RELAY.idFromName("main")).fetch(request);
    }
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("method not allowed", { status: 405 });
    if (/%2e|%2f|%5c|\.\.|\/\//i.test(p)) return new Response("bad request", { status: 400 });
    const id = await liveBuild(env);
    if (!id) return new Response("no build published", { status: 503, headers: { "cache-control": "no-store" } });
    const key = id + "/" + (p === "/" ? "index.html" : p.slice(1));
    const obj = await env.ASSETS.get(key);
    if (!obj) return new Response("not found", { status: 404, headers: { "cache-control": "no-store" } });
    if (request.headers.get("if-none-match") === obj.httpEtag) return new Response(null, { status: 304, headers: { etag: obj.httpEtag, ...SECURITY } });
    const ext = key.split(".").pop();
    const hashed = /^\/app\/[^/]+-[A-Za-z0-9_-]{8,}\.(js|css)$/.test(p);
    return new Response(request.method === "HEAD" ? null : obj.body, { headers: { ...SECURITY, "content-type": TYPES[ext] ?? "application/octet-stream", "content-length": String(obj.size), etag: obj.httpEtag, "cache-control": hashed ? "public, max-age=31536000, immutable" : "no-cache" } });   // everything else revalidates: a new build is never hidden behind a stale cached file
  },
};
