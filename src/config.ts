// Runtime configuration. The hosting page may set window.HIRAYA_CONFIG = { api, ws, guest }; the query string (?api=, ?ws=, ?guest=1|0, ?debug=1) overrides it for review builds.
// Default: the API and the realtime service are reachable on the page's own origin under /api and /ws (see docs/DEPLOYMENT.md for the reverse proxy).
export interface Config { api: string; ws: string; guest: boolean; debug: boolean }
declare global { interface Window { HIRAYA_CONFIG?: Partial<Config>; __hiraya?: unknown } }

export function readConfig(loc: Location = window.location, win: Pick<Window, "HIRAYA_CONFIG"> = window): Config {
  const q = new URLSearchParams(loc.search), h = win.HIRAYA_CONFIG ?? {};
  const wsDefault = `${loc.protocol === "https:" ? "wss" : "ws"}://${loc.host}/ws`;
  const trim = (s: string) => s.replace(/\/+$/, "");
  return {
    api: trim(q.get("api") ?? h.api ?? `${loc.origin}/api`),
    ws: q.get("ws") ?? h.ws ?? wsDefault,
    guest: (q.get("guest") ?? (h.guest ? "1" : "0")) === "1",
    debug: q.get("debug") === "1" || h.debug === true,
  };
}
