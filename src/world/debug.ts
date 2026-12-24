/** Raw tile coordinates are a developer aid, never shown to players (Director, VS-1 finalization). Visible only in `vite dev` or when the page is opened with `?debug=1`.
 *  Position tracking itself (controller x/y, server snapshots) is unchanged. */
export function coordsVisible(): boolean {
  if (import.meta.env.DEV) return true;
  try { return typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug'); } catch { return false; }
}
export const positionText = (x: number, y: number): string => (coordsVisible() ? `At (${x}, ${y}).` : '');
