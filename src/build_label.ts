import { TEST_TOOLS } from './test_tools';

/** The VS-1 closed-test build is labelled so nobody mistakes it for the production build: tab title plus a fixed corner tag. Production (TEST_TOOLS false) compiles all of this away. */
export function showTestBuildLabel(): void {
  if (!TEST_TOOLS || import.meta.env.DEV) return;
  document.title = 'Hiraya Wildlands — VS-1 TEST BUILD';
  const tag = document.createElement('div');
  const commit = String(import.meta.env['VITE_BUILD_COMMIT'] ?? '');   // short git commit of the build, so testers and QA can say exactly which build they saw
  tag.textContent = `VS-1 TEST BUILD · demo taming on · not for release${commit ? ' · ' + commit : ''}`;
  tag.style.cssText = 'position:fixed;right:max(6px,env(safe-area-inset-right,0px));top:1px;z-index:9;font:9px sans-serif;color:#ffe27a;background:#0008;padding:1px 5px;border-radius:3px;pointer-events:none;box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(100vw - 12px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px))';
  document.body.appendChild(tag);
  // Live readout for phone testing (QA / Director: "it is slow"): frames per second, the server round trip (one small API call every 4 s) and the render scale. Test build only.
  const base = tag.textContent; let rtt = -1; let split = '';
  // The Worker adds Server-Timing (edge;desc=<entry colo>, upstream;dur=<Worker -> Durable Object -> container ms>): shown as 'CGY up 312' so a phone report says where the time goes: rtt minus upstream is the phone <-> edge part.
  const readSplit = (h: string | null): string => { const colo = /edge;[^,]*desc="([A-Z]{3})"/.exec(h ?? ''), up = /upstream;dur=(\d+)/.exec(h ?? ''); return colo && up ? `${colo[1]} up ${up[1]}` : ''; };
  const ping = (): void => { const t0 = performance.now(); fetch('/api/auth/config', { cache: 'no-store' }).then((r) => { rtt = Math.round(performance.now() - t0); split = readSplit(r.headers.get('server-timing')); }, () => { rtt = -2; split = ''; }); };
  ping(); setInterval(ping, 4000);
  setInterval(() => {
    const g = (window as unknown as { __game?: { loop?: { actualFps: number }; canvas?: HTMLCanvasElement } }).__game; if (!g?.loop) return;
    const sc = g.canvas && g.canvas.clientWidth ? Math.round(g.canvas.width / g.canvas.clientWidth * 10) / 10 : 1;
    tag.textContent = `${base} · ${Math.round(g.loop.actualFps)} fps · ${rtt >= 0 ? 'rtt ' + rtt + (split ? ' (' + split + ')' : ' ms') : rtt === -2 ? 'rtt offline' : 'rtt ...'} · ${sc}x`;
  }, 1000);
  // Installable on phones (PWA): an install-only worker that caches nothing, so a new publish is always what an installed app loads. Test build only; production never registers it.
  if ('serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
}
