// Console logging with a small ring buffer (window.__hirayaLog) so a tester can attach it to a bug report. No account data is logged: no tokens, emails or passwords.
const ring: string[] = [];
function push(level: string, msg: string, extra?: unknown): void {
  const line = `${new Date().toISOString()} ${level} ${msg}${extra !== undefined ? " " + JSON.stringify(extra) : ""}`; ring.push(line); if (ring.length > 200) ring.shift();
  (level === "error" ? console.error : level === "warn" ? console.warn : console.log)(line);
}
export const log = { info: (m: string, x?: unknown) => push("info", m, x), warn: (m: string, x?: unknown) => push("warn", m, x), error: (m: string, x?: unknown) => push("error", m, x), lines: () => [...ring] };
export function installGlobalErrorHandlers(): void {
  window.addEventListener("error", (e) => log.error("uncaught", { message: e.message, at: `${e.filename}:${e.lineno}` }));
  window.addEventListener("unhandledrejection", (e) => log.error("unhandled rejection", { reason: String((e.reason as Error)?.message ?? e.reason) }));
  (window as any).__hirayaLog = log.lines;
}
