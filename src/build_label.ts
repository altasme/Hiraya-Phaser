import { TEST_TOOLS } from './test_tools';

/** The VS-1 closed-test build is labelled so nobody mistakes it for the production build: tab title plus a fixed corner tag. Production (TEST_TOOLS false) compiles all of this away. */
export function showTestBuildLabel(): void {
  if (!TEST_TOOLS || import.meta.env.DEV) return;
  document.title = 'Hiraya Wildlands — VS-1 TEST BUILD';
  const tag = document.createElement('div');
  const commit = String(import.meta.env['VITE_BUILD_COMMIT'] ?? '');   // short git commit of the build, so testers and QA can say exactly which build they saw
  tag.textContent = `VS-1 TEST BUILD · demo taming on · not for release${commit ? ' · ' + commit : ''}`;
  tag.style.cssText = 'position:fixed;right:6px;bottom:4px;z-index:9;font:11px sans-serif;color:#ffe27a;background:#000a;padding:2px 6px;border-radius:3px;pointer-events:none';
  document.body.appendChild(tag);
  // Installable on phones (PWA): an install-only worker that caches nothing, so a new publish is always what an installed app loads. Test build only; production never registers it.
  if ('serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
}
