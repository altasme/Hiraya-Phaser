import { UI_TEST } from './flag';
// Hiraya Wildlands UI design tokens (ART). ONE source for colour, type, shape, spacing and interaction states; src/ui/kit.ts and the screens read from here.
// Look: warm dark timber panels, gold rules, deep forest greens, serif headings, clean sans body (matches the HIRAYA wordmark: teal and gold on deep green).
const OLD = {
  // surfaces
  ink: 0x0b0806, panel: 0x17110c, panel2: 0x241a12, panel3: 0x2d2216, forest: 0x0e1a12, forestLit: 0x1d3a26,
  // accents
  gold: 0xc9a94a, goldHi: 0xf0c84a, goldDim: 0x8a7433, teal: 0x3fb6a8,
  // actions and feedback
  primary: 0x3d6b3a, primaryHi: 0x4f8a4a, primaryEdge: 0x9fd08a, danger: 0x7a2f22, dangerEdge: 0xe0836a,
};
/** Lantern & Leaf (direction A): deep teal glass surfaces, lantern amber for the main action and rules, leaf green for go, dark outlines. */
const LEAF: typeof OLD = {
  ink: 0x0a1c20, panel: 0x12363c, panel2: 0x184549, panel3: 0x1d5258, forest: 0x0e2a2e, forestLit: 0x1d5258,
  gold: 0xffb52e, goldHi: 0xffd05a, goldDim: 0xb07a1a, teal: 0x35bfe0,
  primary: 0x2fae66, primaryHi: 0x3fc47a, primaryEdge: 0xa7ecc3, danger: 0xb8432b, dangerEdge: 0xff9a80,
};
export const PALETTE: typeof OLD = UI_TEST ? LEAF : OLD;
export const TEXT = UI_TEST ? { cream: '#f6f0dc', heading: '#ffe6a3', dim: '#b4c7c4', disabled: '#6f8582', danger: '#ff9a80', ok: '#8fe0a8', warn: '#ffd05a', teal: '#7fdcf0' } : { cream: '#f4ead0', heading: '#f0dca0', dim: '#b9ad90', disabled: '#7d7463', danger: '#e07a5f', ok: '#8fd18a', warn: '#e8c26a', teal: '#6fd6c8' };
export const FONTS = UI_TEST ? { display: 'Fredoka, "Trebuchet MS", sans-serif', body: 'Nunito, system-ui, sans-serif' } : { display: 'Georgia, "Times New Roman", serif', body: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' };   // ?ui=test: Fredoka + Nunito (Lantern & Leaf)
/** Type scale in px at UI scale 1 (720 px high landscape). Multiply by `u(scene)`. */
export const TYPE = { title: 40, h1: 28, h2: 22, h3: 18, body: 15, small: 13, caption: 11 } as const;
export const RADIUS = UI_TEST ? { sm: 9, md: 14, lg: 20 } : { sm: 8, md: 12, lg: 16 };
/** Spacing scale in px at UI scale 1. */
export const SPACE = { xs: 4, sm: 8, md: 16, lg: 24, xl: 40 } as const;
export const BORDER = { thin: 1, normal: 2, strong: 4 } as const;

export type ControlState = 'rest' | 'hover' | 'pressed' | 'selected' | 'disabled' | 'focus' | 'error';
export type ButtonKind = 'primary' | 'secondary' | 'danger' | 'ghost' | 'amber';
/** Button look per kind and state: fill colour and alpha, edge colour and alpha, label colour. One table, so every screen's buttons behave alike. */
export const BUTTON: Record<ButtonKind, Record<ControlState, { fill: number; fillA: number; edge: number; edgeA: number; label: string }>> = (() => {
  const mk = (fill: number, hi: number, edge: number) => ({
    rest: { fill, fillA: 0.92, edge, edgeA: 1, label: TEXT.cream }, hover: { fill: hi, fillA: 1, edge, edgeA: 1, label: '#ffffff' },
    pressed: { fill, fillA: 1, edge, edgeA: 0.8, label: TEXT.cream }, selected: { fill: hi, fillA: 1, edge: PALETTE.goldHi, edgeA: 1, label: '#ffffff' },
    disabled: { fill, fillA: 0.35, edge, edgeA: 0.35, label: TEXT.disabled }, focus: { fill, fillA: 0.95, edge: PALETTE.goldHi, edgeA: 1, label: TEXT.cream },
    error: { fill, fillA: 0.92, edge: PALETTE.dangerEdge, edgeA: 1, label: TEXT.cream },
  });
  const ghost = (edge: number) => ({
    rest: { fill: 0x000000, fillA: 0, edge, edgeA: 0.8, label: TEXT.cream }, hover: { fill: 0xffffff, fillA: 0.1, edge, edgeA: 1, label: '#ffffff' },
    pressed: { fill: 0xffffff, fillA: 0.18, edge, edgeA: 1, label: TEXT.cream }, selected: { fill: 0xffffff, fillA: 0.16, edge: PALETTE.goldHi, edgeA: 1, label: '#ffffff' },
    disabled: { fill: 0x000000, fillA: 0, edge, edgeA: 0.3, label: TEXT.disabled }, focus: { fill: 0x000000, fillA: 0, edge: PALETTE.goldHi, edgeA: 1, label: TEXT.cream },
    error: { fill: 0x000000, fillA: 0, edge: PALETTE.dangerEdge, edgeA: 1, label: TEXT.cream },
  });
  const amber = mk(0xffb52e, 0xffc65a, 0x0a1c20); for (const s of Object.keys(amber) as ControlState[]) amber[s] = { ...amber[s], label: s === 'disabled' ? '#7a6a3a' : '#2a1a00' };   // main action: lantern amber, dark label
  return { amber, primary: mk(PALETTE.primary, PALETTE.primaryHi, PALETTE.primaryEdge), secondary: mk(UI_TEST ? 0x184549 : 0x3a2d20, UI_TEST ? 0x1d5258 : 0x4a3a2a, UI_TEST ? 0x0a1c20 : PALETTE.gold), danger: mk(PALETTE.danger, 0x8f3a2b, PALETTE.dangerEdge), ghost: ghost(PALETTE.gold) };
})();
/** Text input look per state (CSS values for the real DOM input, so keyboard, paste and password managers keep working). */
export const INPUT: Record<'rest' | 'focus' | 'error' | 'disabled', { border: string; bg: string }> = {
  rest: UI_TEST ? { border: '#0a1c20', bg: '#184549' } : { border: '#8a7433', bg: '#241a12' }, focus: { border: PALETTE.goldHi === 0xffd05a ? '#ffd05a' : '#f0c84a', bg: UI_TEST ? '#1d5258' : '#2d2216' }, error: { border: '#e0836a', bg: '#2a1712' }, disabled: { border: '#4a4030', bg: '#1a140f' },
};
/** Message tones for toasts, dialogs and inline status. */
export const TONE = { info: { edge: PALETTE.gold, text: TEXT.cream }, ok: { edge: 0x8fd18a, text: TEXT.ok }, error: { edge: 0xe07a5f, text: TEXT.danger }, warn: { edge: 0xe8c26a, text: TEXT.warn } } as const;
