import { describe, expect, it } from "vitest";
import { HttpClient, parseResponse, type Transport } from "../../src/net/http.ts";

describe("parseResponse", () => {
  it("maps a network failure, a success and the server's error envelope", () => {
    expect(parseResponse(0, "")).toMatchObject({ ok: false, code: "network" });
    expect(parseResponse(200, '{"a":1}')).toMatchObject({ ok: true, status: 200, data: { a: 1 }, code: "" });
    expect(parseResponse(409, '{"error":{"code":"name_taken","message":"no","field":"name"}}')).toMatchObject({ ok: false, code: "name_taken", field: "name" });
    expect(parseResponse(500, "<html>")).toMatchObject({ ok: false, code: "http_500" });
  });
});

describe("token refresh", () => {
  it("shares ONE refresh between concurrent requests that all meet an expired access token (the refresh token rotates)", async () => {
    let refreshes = 0;
    const tr: Transport = async (_m, url, h) => {
      if (url.endsWith("/auth/refresh")) { refreshes++; await new Promise((r) => setTimeout(r, 20)); return { status: 200, text: JSON.stringify({ accessToken: "new", refreshToken: "r2" }) }; }
      return h["authorization"] === "Bearer new" ? { status: 200, text: '{"ok":1}' } : { status: 401, text: '{"error":{"code":"expired","message":"x"}}' };
    };
    const c = new HttpClient("http://x", tr); c.setTokens({ accessToken: "old", refreshToken: "r1" });
    const rs = await Promise.all([c.call("GET", "/a"), c.call("GET", "/b"), c.call("GET", "/c")]);
    expect(rs.every((r) => r.ok)).toBe(true);
    expect(refreshes).toBe(1);
    expect(c.refreshToken).toBe("r2");
  });
  it("signs out when the refresh token is rejected", async () => {
    const tr: Transport = async () => ({ status: 401, text: '{"error":{"code":"x","message":"x"}}' });
    const c = new HttpClient("http://x", tr); c.setTokens({ accessToken: "a", refreshToken: "r" });
    let expired = 0; c.onSessionExpired = () => { expired++; };
    const r = await c.call("GET", "/me");
    expect(r.ok).toBe(false); expect(c.refreshToken).toBe(""); expect(expired).toBeGreaterThan(0);
  });
});
