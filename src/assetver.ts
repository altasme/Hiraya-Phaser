// Versioned art URLs (QA / Director: slow loads; every /assets file was revalidated on every visit). The Worker puts the build id into the page as <meta name="build-id">;
// every same-origin GET of /assets/... or /data/... without its own query then asks for ?v=<build id>, and the Worker answers those from that build's own folder with
// "immutable": cached for good (keyed by the file's content hash when the page carries a manifest, else by build id), and a new publish changes the id, so nobody ever sees stale art. Without the meta tag (local servers, production) nothing changes.
export function installAssetVersion(): void {
  const id = document.querySelector('meta[name="build-id"]')?.getAttribute('content') ?? '';
  if (!/^b[0-9a-f]{10}$/.test(id)) return;
  // Content hashes (the Worker puts window.__AH = { "assets/x.png": "<10 hex of the file's sha1>" } into the page): a file that did not change keeps its URL across publishes, so it stays cached.
  const ah = (window as unknown as { __AH?: Record<string, string> }).__AH ?? {};
  const ver = (u: unknown): unknown => {
    try {
      if (typeof u !== 'string' && !(u instanceof URL)) return u;
      const url = new URL(String(u), location.href);
      if (url.origin !== location.origin || url.search || !/^\/(assets|data)\//.test(url.pathname)) return u;
      const h = ah[url.pathname.slice(1)]; if (h && /^[0-9a-f]{10}$/.test(h)) url.searchParams.set('h', h); else url.searchParams.set('v', id);
      return url.pathname + url.search;
    } catch { return u; }
  };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, method: string, url: string | URL, ...rest: unknown[]): void {
    (open as (...a: unknown[]) => void).call(this, method, method.toUpperCase() === 'GET' ? ver(url) : url, ...rest);
  } as typeof XMLHttpRequest.prototype.open;
  const f = window.fetch.bind(window);
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => f(typeof input === 'string' || input instanceof URL ? (((init?.method ?? 'GET').toUpperCase() === 'GET' ? ver(input) : input) as RequestInfo | URL) : input, init)) as typeof window.fetch;
}
