// Beast artwork policy (pure, no Phaser, unit-tested). Director directive 2026-12-24:
//   * The old M1 images stay REJECTED. Director 2026-12-25: "the latest batch of beasts are the ones approved" = Batch 1 (the former beasts_v2), now public/assets/beasts_approved, all eight species.
//   * A Beast with no approved artwork still shows a NEUTRAL placeholder.
//   * The rejected M1 set exists only behind an explicit development-only switch (?beasts=m1 in `vite dev`) and is stripped from production builds.
// To approve further artwork: add the species id to APPROVED_SPECIES and put the files under public/assets/beasts_approved/<id>/ (see src/art/beasts.ts).

export type SizeClass = 'S' | 'M' | 'L';
/** Size classes from the game data (public/data/beasts/*.json `size_class`). Unknown species fall back to M. */
export const SIZE_CLASS: Readonly<Record<string, SizeClass>> = {
  beast_ph_01: 'S', beast_ph_02: 'M', beast_ph_03: 'M', beast_ph_04: 'S', beast_ph_05: 'M', beast_ph_06: 'M', beast_ph_07: 'L', beast_ph_08: 'L',
};
/** Species with APPROVED production artwork: all eight, Batch 1 (Director 2026-12-25). */
export const APPROVED_SPECIES: ReadonlySet<string> = new Set<string>(['beast_ph_01', 'beast_ph_02', 'beast_ph_03', 'beast_ph_04', 'beast_ph_05', 'beast_ph_06', 'beast_ph_07', 'beast_ph_08']);

export type DevSet = 'beasts';
/** Only a development build (`vite dev`) may choose the rejected M1 set, and only with an explicit query value. */
export function chooseDevSet(isDevBuild: boolean, param: string | null): DevSet | null {
  if (!isDevBuild) return null;
  return param === 'm1' ? 'beasts' : null;
}

/** Visible size of the placeholder silhouette, same ballpark as the real Beasts of the class so the battle layout is tested with true-to-scale bounds. */
export function placeholderBounds(species: string): { w: number; h: number } {
  const c = SIZE_CLASS[species] ?? 'M';
  return c === 'S' ? { w: 330, h: 340 } : c === 'L' ? { w: 500, h: 470 } : { w: 430, h: 400 };
}

/** Neutral portrait (SVG data URL): grey silhouette with a question mark. No Beast design is implied. */
export function placeholderPortraitUrl(): string {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 128 128"><defs><radialGradient id="g" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#4a5560"/><stop offset="1" stop-color="#22292f"/></radialGradient></defs><rect width="128" height="128" fill="url(#g)"/><ellipse cx="64" cy="76" rx="38" ry="30" fill="#6a7580"/><circle cx="64" cy="48" r="22" fill="#6a7580"/><text x="64" y="62" text-anchor="middle" font-family="Georgia,serif" font-size="34" font-weight="700" fill="#c9d1d8">?</text></svg>';
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
