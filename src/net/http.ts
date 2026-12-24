// HTTP client for the Hiraya API. Presentation layer only: it sends commands and returns the server's results.
// Every call resolves to ApiResult (never throws for HTTP or network failures). Refresh tokens rotate and the server revokes every session when an
// old one is presented twice, so concurrent 401s MUST share one refresh (single-flight), as the Godot client does (KI-ENG-083).

export interface ApiOk<T> { ok: true; status: number; data: T; code: ""; message: ""; field: "" }
export interface ApiErr { ok: false; status: number; data: null; code: string; message: string; field: string }
export type ApiResult<T = any> = ApiOk<T> | ApiErr;

export interface TokenPair { accessToken: string; refreshToken: string }
export type Transport = (method: string, url: string, headers: Record<string, string>, body: string | null) => Promise<{ status: number; text: string }>;

export const fetchTransport: Transport = async (method, url, headers, body) => {
  try {
    const r = await fetch(url, { method, headers, body, credentials: "omit", cache: "no-store" });
    return { status: r.status, text: await r.text() };
  } catch { return { status: 0, text: "" }; }
};

export function parseResponse<T = any>(status: number, text: string): ApiResult<T> {
  if (status === 0) return { ok: false, status, data: null, code: "network", message: "Cannot reach the server.", field: "" };
  let parsed: any = null;
  if (text !== "") { try { parsed = JSON.parse(text); } catch { parsed = null; } }
  if (status >= 200 && status < 300) return { ok: true, status, data: parsed as T, code: "", message: "", field: "" };
  const e = parsed && typeof parsed === "object" ? parsed.error : null;
  if (e && typeof e === "object") return { ok: false, status, data: null, code: String(e.code ?? "error"), message: String(e.message ?? "Something went wrong."), field: String(e.field ?? "") };
  return { ok: false, status, data: null, code: `http_${status}`, message: `Unexpected server response (${status}).`, field: "" };
}

export class HttpClient {
  accessToken = "";
  refreshToken = "";
  private refreshing: Promise<boolean> | null = null;
  onTokens: (() => void) | null = null;
  onSessionExpired: (() => void) | null = null;

  constructor(public baseUrl: string, private transport: Transport = fetchTransport) {}

  setTokens(p: TokenPair): void { this.accessToken = p.accessToken; this.refreshToken = p.refreshToken; this.onTokens?.(); }
  clearTokens(): void { this.accessToken = ""; this.refreshToken = ""; this.onTokens?.(); }

  /** One refresh at a time: every caller that met an expired access token awaits the same promise. */
  refresh(): Promise<boolean> {
    if (this.refreshToken === "") return Promise.resolve(false);
    if (this.refreshing) return this.refreshing;
    this.refreshing = (async () => {
      const r = await this.send<TokenPair>("POST", "/auth/refresh", { refreshToken: this.refreshToken }, false);
      if (r.ok) { this.setTokens(r.data); return true; }
      if (r.status === 401) { this.clearTokens(); this.onSessionExpired?.(); }
      return false;
    })().finally(() => { this.refreshing = null; });
    return this.refreshing;
  }

  async call<T = any>(method: string, path: string, body: unknown = null, auth = true): Promise<ApiResult<T>> {
    const used = this.accessToken;
    let r = await this.send<T>(method, path, body, auth);
    if (auth && !r.ok && r.status === 401 && this.refreshToken !== "") {
      if (this.accessToken !== used || (await this.refresh())) r = await this.send<T>(method, path, body, auth);   // another request may already have refreshed
      else this.onSessionExpired?.();
    }
    return r;
  }

  private async send<T>(method: string, path: string, body: unknown, auth: boolean): Promise<ApiResult<T>> {
    const headers: Record<string, string> = { accept: "application/json" };
    let payload: string | null = null;
    if (body !== null && body !== undefined) { headers["content-type"] = "application/json"; payload = JSON.stringify(body); }
    if (auth && this.accessToken !== "") headers["authorization"] = `Bearer ${this.accessToken}`;
    const raw = await this.transport(method, this.baseUrl + path, headers, payload);
    return parseResponse<T>(raw.status, raw.text);
  }
}
