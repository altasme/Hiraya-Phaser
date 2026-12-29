import Phaser from 'phaser';
import { sfx } from '../audio/hooks';
import { uiIcon } from './icons';
import { BUTTON, FONTS, INPUT, PALETTE, RADIUS, TEXT, TONE, type ButtonKind, type ControlState } from './tokens';

// UI kit (ART). Warm dark panels with a gold rule, serif headings: the established Hiraya UI look. Everything scales with `u(scene)` so one layout works from a 1640x720 phone to 1920x1080 desktop.
export const FONT = FONTS.display;
export const SANS = FONTS.body;
// Re-exported from the design tokens (src/ui/tokens.ts) so existing screens keep working while they move to the tokens directly.
export const COL = { panel: PALETTE.panel, panel2: PALETTE.panel2, gold: PALETTE.gold, goldHi: PALETTE.goldHi, cream: TEXT.cream, dim: TEXT.dim, danger: TEXT.danger, ok: TEXT.ok, ink: PALETTE.ink };

/** UI scale factor: 1.0 at 720 px height (landscape phone), up to 1.7 on large screens, never below 0.75. */
export function u(scene: Phaser.Scene): number {
  const { width, height } = scene.scale;
  const base = Math.min(height / 720, width / 1100), tablet = scene.sys.game.device.input.touch && height >= 600 && base >= 0.9;   // tablets (touch, 600+ px tall) get a bigger UI than a phone or a desktop window of the same pixels (QA: tablet UI was tiny)
  return Phaser.Math.Clamp(tablet ? base * 1.3 : base, 0.75, 1.7);
}

export function panel(scene: Phaser.Scene, w: number, h: number, accent: number = COL.gold): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.4).fillRoundedRect(-w / 2 + 4, -h / 2 + 8, w, h, 16);
  g.fillStyle(COL.panel, 0.96).fillRoundedRect(-w / 2, -h / 2, w, h, 16);
  g.lineStyle(2, accent, 0.9).strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
  g.lineStyle(1, accent, 0.28).strokeRoundedRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 12);
  return scene.add.container(0, 0, [g]);
}

export function text(scene: Phaser.Scene, x: number, y: number, s: string, size: number, color: string = COL.cream, opts: Phaser.Types.GameObjects.Text.TextStyle = {}): Phaser.GameObjects.Text {
  return scene.add.text(x, y, s, { fontFamily: SANS, fontSize: Math.max(12, Math.round(size)) + 'px', color, ...opts });
}
export function heading(scene: Phaser.Scene, x: number, y: number, s: string, size: number): Phaser.GameObjects.Text {
  return scene.add.text(x, y, s, { fontFamily: FONT, fontSize: Math.round(size) + 'px', color: '#f0dca0', fontStyle: 'bold', stroke: '#0b0806', strokeThickness: Math.max(2, Math.round(size / 9)) }).setOrigin(0.5);
}

export type BtnKind = ButtonKind;
export function button(scene: Phaser.Scene, x: number, y: number, label: string, w: number, h: number, onClick: () => void, kind: BtnKind = 'primary', enabled = true): Phaser.GameObjects.Container {
  const bg = scene.add.graphics();
  const draw = (state: ControlState) => {
    const st = BUTTON[kind][enabled ? state : 'disabled']; const r = RADIUS.md;
    bg.clear();
    bg.fillStyle(0x000000, state === 'pressed' ? 0.2 : 0.35).fillRoundedRect(-w / 2 + 2, -h / 2 + (state === 'pressed' ? 2 : 4), w, h, r);
    bg.fillStyle(st.fill, st.fillA).fillRoundedRect(-w / 2, -h / 2, w, h, r);
    bg.lineStyle(2, st.edge, st.edgeA).strokeRoundedRect(-w / 2, -h / 2, w, h, r);
    t.setColor(st.label);
  };
  const t = scene.add.text(0, 0, label, { fontFamily: FONT, fontSize: Math.round(h * 0.4) + 'px', fontStyle: 'bold' }).setOrigin(0.5);
  { let fs = Math.round(h * 0.4); while (t.width > w - 16 && fs > 9) { fs -= 1; t.setFontSize(fs); } }   // a long label shrinks instead of touching the button edges
  draw('rest');
  const c = scene.add.container(x, y, [bg, t]).setSize(w, h);
  if (enabled) {
    const hit = scene.add.rectangle(0, 0, w, h, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    c.add(hit);
    hit.on('pointerover', () => draw('hover'));
    hit.on('pointerout', () => { draw('rest'); scene.tweens.killTweensOf(c); c.setScale(1); });
    const to = (s: number, ms: number): void => { scene.tweens.killTweensOf(c); scene.tweens.add({ targets: c, scaleX: s, scaleY: s, duration: ms, ease: 'Sine.easeOut' }); };   // press feedback: a quick squash and a spring back
    hit.on('pointerdown', () => { draw('pressed'); to(0.95, 70); });
    let busy = false, last = 0;   // a server-backed action shows 'working' at once and a second tap is ignored until it finishes (and a double tap within 300 ms never fires twice)
    hit.on('pointerup', () => {
      to(1, 110); draw('hover'); const now = scene.time.now;
      if (busy || now - last < 220) return; last = now; sfx('ui_click');
      const r = onClick() as unknown;
      if (r && typeof (r as Promise<unknown>).then === 'function') { busy = true; c.setAlpha(0.6); const done = (): void => { busy = false; if (c.active) c.setAlpha(1); }; (r as Promise<unknown>).then(done, done); }
    });
  }
  return c;
}

/** Text field backed by a real DOM input (keyboard, paste, mobile keyboard and password managers all work).
 *  The screen is rebuilt whenever the window resizes (a phone keyboard opening or closing does that), so the same input must SURVIVE a rebuild: its text, focus, caret and the open keyboard stay.
 *  Fields are kept per scene under a key (scope + placeholder); beginFields() marks them unused, field() re-uses the live element with the new size and position, endFields() removes the ones no screen asked for. */
interface FieldRec { dom: Phaser.GameObjects.DOMElement; el: HTMLInputElement; used: boolean; setError: (on: boolean) => void }
const fieldStore = new WeakMap<Phaser.Scene, Map<string, FieldRec>>();
let fieldScope = '';
const recs = (scene: Phaser.Scene): Map<string, FieldRec> => { let m = fieldStore.get(scene); if (!m) { m = new Map(); fieldStore.set(scene, m); } return m; };
/** Call before a screen builder runs: fields of other scopes (screens) are dropped at endFields(). */
export function beginFields(scene: Phaser.Scene, scope: string): void { fieldScope = scope; for (const r of recs(scene).values()) r.used = false; }
export function endFields(scene: Phaser.Scene): void { const m = recs(scene); for (const [k, r] of [...m]) if (!r.used) { r.dom.destroy(); m.delete(k); } }
/** Removes every field of the scene (screen closed). */
export function clearFields(scene: Phaser.Scene): void { for (const r of recs(scene).values()) r.dom.destroy(); recs(scene).clear(); }
const sizeField = (el: HTMLInputElement, w: number, h: number): void => { el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.fontSize = Math.round(h * 0.4) + 'px'; };

export function field(scene: Phaser.Scene, x: number, y: number, w: number, h: number, placeholder: string, password = false, value = ''): { dom: Phaser.GameObjects.DOMElement; value: () => string; setError: (on: boolean) => void } {
  const key = fieldScope + '|' + placeholder, m = recs(scene), have = m.get(key);
  if (have && have.dom.active) {   // same field on a rebuilt screen: keep the live input (text, focus, caret), only move and resize it
    have.used = true; sizeField(have.el, w, h); have.dom.setPosition(x - w / 2, y);
    return { dom: have.dom, value: () => have.el.value, setError: have.setError };
  }
  const el = document.createElement('input');
  el.type = password ? 'password' : 'text';
  el.placeholder = placeholder; el.value = value;
  el.autocomplete = password ? 'current-password' : 'username';
  Object.assign(el.style, { width: w + 'px', height: h + 'px', boxSizing: 'border-box', padding: '0 14px', fontSize: Math.round(h * 0.4) + 'px', fontFamily: SANS, color: TEXT.cream, background: INPUT.rest.bg, border: '2px solid ' + INPUT.rest.border, borderRadius: '10px', outline: 'none' });
  el.addEventListener('focus', () => { el.style.borderColor = INPUT.focus.border; el.style.background = INPUT.focus.bg; });
  el.addEventListener('blur', () => { el.style.borderColor = INPUT.rest.border; el.style.background = INPUT.rest.bg; });
  let err = false; el.addEventListener('input', () => { if (err) { err = false; el.style.borderColor = INPUT.focus.border; } });
  const dom = scene.add.dom(x - w / 2, y, el).setOrigin(0, 0.5);   // Phaser mis-measures a padded input before it is attached (content width only), which shifted a centred field 16 px right: anchor its left edge instead
  const setError = (on: boolean): void => { err = on; el.style.borderColor = on ? INPUT.error.border : INPUT.rest.border; el.style.background = on ? INPUT.error.bg : INPUT.rest.bg; };
  m.set(key, { dom, el, used: true, setError });
  return { dom, value: () => el.value, setError };
}

export function bar(scene: Phaser.Scene, x: number, y: number, w: number, h: number, ratio: number, color = 0x6fc25a): Phaser.GameObjects.Container {
  const back = scene.add.rectangle(0, 0, w, h, 0x2b2420).setOrigin(0, 0.5).setStrokeStyle(1, 0x5a4d38);
  const fill = scene.add.rectangle(0, 0, Math.max(1, w * Phaser.Math.Clamp(ratio, 0, 1)), h - 2, color).setOrigin(0, 0.5);
  return scene.add.container(x, y, [back, fill]);
}

/** Transient notification (toast). Stacks at the bottom centre, above touch controls; never covers world art such as the Tamer Center sign. */
export function toast(scene: Phaser.Scene, msg: string, ms = 2600, kind: 'info' | 'ok' | 'error' = 'info'): void {
  // ART screen audit rev 3 (m_toasts): top-centre pill >= 44 px high, 8 px colour edge by type, icon + text, slides down in 160 ms, at most 3 stacked
  const { width } = scene.scale; const k = u(scene);
  const edge = ({ ok: 0x3fbf6f, error: 0xe0654f, info: 0x45b6d8 } as const)[kind]; if (kind !== 'info') sfx(kind === 'ok' ? 'toast_ok' : 'toast_error');
  const fs = Math.max(13, Math.round(15 * k)), icon = Math.round(22 * k);
  const t = scene.add.text(0, 0, msg, { fontFamily: SANS, fontSize: fs + 'px', color: COL.cream, align: 'left', wordWrap: { width: Math.min(width * 0.6, 520 * k) } }).setOrigin(0, 0.5);
  const h = Math.max(44, t.height + 20 * k), w = t.width + icon + 8 * k + 44 * k, bg = scene.add.rectangle(0, 0, w, h, 0x12363c, 0.96).setStrokeStyle(2, 0x0a1c20, 1), bar = scene.add.rectangle(-w / 2 + 4 * k, 0, 8 * k, h, edge, 1);
  const gl = uiIcon(scene, kind === 'ok' ? 'beasts' : kind === 'error' ? 'ap' : 'map', -w / 2 + 28 * k + icon / 2, 0, icon);
  t.setX(-w / 2 + 28 * k + icon + 8 * k);
  const z = scene.cameras.main.zoom;                                       // a zoomed camera also scales fixed (scroll-factor 0) objects around the screen centre: undo that so the toast is where it says
  const live = ((scene.data.get('toasts') as Phaser.GameObjects.Container[] | undefined) ?? []).filter((c) => c.active); while (live.length >= 3) { const old = live.shift()!; old.destroy(); }
  const top = 16 * k + h / 2 + live.reduce((s, c) => s + (c.getData('h') as number) + 8 * k, 0), sx = width / 2, sy = top, height = scene.scale.height;
  const c = scene.add.container(width / 2 + (sx - width / 2) / z, height / 2 + (sy - height / 2) / z - 14 / z, [bg, bar, gl, t]).setScrollFactor(0).setScale(1 / z).setDepth(300000).setAlpha(0).setData('h', h);
  live.push(c); scene.data.set('toasts', live);
  scene.tweens.add({ targets: c, alpha: 1, y: c.y + 14 / z, duration: 160, ease: 'Sine.easeOut' });
  scene.time.delayedCall(Math.min(ms, 3000), () => scene.tweens.add({ targets: c, alpha: 0, duration: 220, onComplete: () => { c.destroy(); } }));
}

/** Tooltip: shown on hover (desktop) or long-press (touch) by callers; positions itself inside the screen. */
export function tooltip(scene: Phaser.Scene, x: number, y: number, title: string, body: string): Phaser.GameObjects.Container {
  const k = u(scene);
  const t1 = scene.add.text(0, 0, title, { fontFamily: FONT, fontSize: Math.round(16 * k) + 'px', color: '#f0dca0', fontStyle: 'bold' });
  const t2 = scene.add.text(0, t1.height + 4, body, { fontFamily: SANS, fontSize: Math.round(13 * k) + 'px', color: COL.cream, wordWrap: { width: 240 * k } });
  const w = Math.max(t1.width, t2.width) + 24 * k, h = t1.height + t2.height + 24 * k;
  const bg = scene.add.rectangle(w / 2 - 12 * k, h / 2 - 12 * k, w, h, COL.panel, 0.97).setStrokeStyle(2, COL.gold);
  const px = Phaser.Math.Clamp(x, 8, scene.scale.width - w - 8), py = Phaser.Math.Clamp(y, 8, scene.scale.height - h - 8);
  return scene.add.container(px + 12 * k, py + 12 * k, [bg, t1, t2]).setDepth(310000).setScrollFactor(0);
}
