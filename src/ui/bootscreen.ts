// The approved loading screen (the page's #boot: key art + logo + bar) is the ONLY loading screen. It is kept in the page, hidden by the `gone` class, and shown again for every wait
// (after Create, after the starter, sign-in / sign-out, the server restarting). Director: "all loading screen must reflect the current approved loading screen".
const el = (): HTMLElement | null => document.getElementById('boot');
export function setBootMsg(msg: string, pct = ''): void {
  const m = document.getElementById('boot-msg'), p = document.getElementById('boot-pct'), f = document.getElementById('boot-fill');
  if (m) m.textContent = msg; if (p) p.textContent = pct; if (f && pct === '') f.style.width = '100%';
}
/** Shows the loading screen with a message (the bar is full while we only wait for the server). */
export function showBoot(msg = 'Entering the Wildlands...'): void { const b = el(); if (!b) return; b.classList.remove('gone'); setBootMsg(msg); }
/** Fades it out once something real is on screen. It stays in the page so it can come back. */
export function hideBoot(): void { el()?.classList.add('gone'); }
