import Phaser from 'phaser';

// UI kit (ART). Warm dark panels with a gold rule, serif headings: the established Hiraya UI look. Everything scales with `u(scene)` so one layout works from a 1640x720 phone to 1920x1080 desktop.
export const FONT = 'Georgia, "Times New Roman", serif';
export const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const COL = { panel: 0x17110c, panel2: 0x241a12, gold: 0xc9a94a, goldHi: 0xf0c84a, cream: '#f4ead0', dim: '#b9ad90', danger: '#e07a5f', ok: '#8fd18a', ink: 0x0b0806 };

/** UI scale factor: 1.0 at 720 px height (landscape phone), up to 1.7 on large screens, never below 0.75. */
export function u(scene: Phaser.Scene): number {
  const { width, height } = scene.scale;
  return Phaser.Math.Clamp(Math.min(height / 720, width / 1100), 0.75, 1.7);
}

export function panel(scene: Phaser.Scene, w: number, h: number, accent: number = COL.gold): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.4).fillRoundedRect(-w / 2 + 4, -h / 2 + 8, w, h, 16);
  g.fillStyle(COL.panel, 0.96).fillRoundedRect(-w / 2, -h / 2, w, h, 16);
  g.lineStyle(2, accent, 0.9).strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
  g.lineStyle(1, accent, 0.28).strokeRoundedRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 12);
  return scene.add.container(0, 0, [g]);
}

export function text(scene: Phaser.Scene, x: number, y: number, s: string, size: number, color = COL.cream, opts: Phaser.Types.GameObjects.Text.TextStyle = {}): Phaser.GameObjects.Text {
  return scene.add.text(x, y, s, { fontFamily: SANS, fontSize: Math.round(size) + 'px', color, ...opts });
}
export function heading(scene: Phaser.Scene, x: number, y: number, s: string, size: number): Phaser.GameObjects.Text {
  return scene.add.text(x, y, s, { fontFamily: FONT, fontSize: Math.round(size) + 'px', color: '#f0dca0', fontStyle: 'bold', stroke: '#0b0806', strokeThickness: Math.max(2, Math.round(size / 9)) }).setOrigin(0.5);
}

export type BtnKind = 'primary' | 'secondary' | 'danger' | 'ghost';
export function button(scene: Phaser.Scene, x: number, y: number, label: string, w: number, h: number, onClick: () => void, kind: BtnKind = 'primary', enabled = true): Phaser.GameObjects.Container {
  const fill = { primary: 0x3d6b3a, secondary: 0x3a2d20, danger: 0x7a2f22, ghost: 0x00000000 }[kind];
  const edge = { primary: 0x9fd08a, secondary: COL.gold, danger: 0xe0836a, ghost: COL.gold }[kind];
  const bg = scene.add.graphics();
  const draw = (hot: boolean) => {
    bg.clear();
    bg.fillStyle(0x000000, 0.35).fillRoundedRect(-w / 2 + 2, -h / 2 + 4, w, h, 12);
    bg.fillStyle(fill, kind === 'ghost' ? (hot ? 0.25 : 0.0) : enabled ? (hot ? 1 : 0.92) : 0.35).fillRoundedRect(-w / 2, -h / 2, w, h, 12);
    bg.lineStyle(2, edge, enabled ? 1 : 0.35).strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
  };
  draw(false);
  const t = scene.add.text(0, 0, label, { fontFamily: FONT, fontSize: Math.round(h * 0.4) + 'px', color: enabled ? COL.cream : '#7d7463', fontStyle: 'bold' }).setOrigin(0.5);
  const c = scene.add.container(x, y, [bg, t]).setSize(w, h);
  if (enabled) {
    const hit = scene.add.rectangle(0, 0, w, h, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    c.add(hit);
    hit.on('pointerover', () => draw(true));
    hit.on('pointerout', () => { draw(false); c.setScale(1); });
    hit.on('pointerdown', () => c.setScale(0.97));
    hit.on('pointerup', () => { c.setScale(1); onClick(); });
  }
  return c;
}

/** Text field backed by a real DOM input (keyboard, paste, mobile keyboard and password managers all work). */
export function field(scene: Phaser.Scene, x: number, y: number, w: number, h: number, placeholder: string, password = false, value = ''): { dom: Phaser.GameObjects.DOMElement; value: () => string } {
  const el = document.createElement('input');
  el.type = password ? 'password' : 'text';
  el.placeholder = placeholder; el.value = value;
  el.autocomplete = password ? 'current-password' : 'username';
  Object.assign(el.style, { width: w + 'px', height: h + 'px', boxSizing: 'border-box', padding: '0 14px', fontSize: Math.round(h * 0.4) + 'px', fontFamily: SANS, color: '#f4ead0', background: '#241a12', border: '2px solid #8a7433', borderRadius: '10px', outline: 'none' });
  el.addEventListener('focus', () => { el.style.borderColor = '#f0c84a'; });
  el.addEventListener('blur', () => { el.style.borderColor = '#8a7433'; });
  return { dom: scene.add.dom(x, y, el), value: () => el.value };
}

export function bar(scene: Phaser.Scene, x: number, y: number, w: number, h: number, ratio: number, color = 0x6fc25a): Phaser.GameObjects.Container {
  const back = scene.add.rectangle(0, 0, w, h, 0x2b2420).setOrigin(0, 0.5).setStrokeStyle(1, 0x5a4d38);
  const fill = scene.add.rectangle(0, 0, Math.max(1, w * Phaser.Math.Clamp(ratio, 0, 1)), h - 2, color).setOrigin(0, 0.5);
  return scene.add.container(x, y, [back, fill]);
}

/** Transient notification (toast). Stacks at the bottom centre, above touch controls; never covers world art such as the Tamer Center sign. */
export function toast(scene: Phaser.Scene, msg: string, ms = 2600, kind: 'info' | 'ok' | 'error' = 'info'): void {
  const { width, height } = scene.scale; const k = u(scene);
  const edge = kind === 'ok' ? 0x8fd18a : kind === 'error' ? 0xe07a5f : COL.gold;
  const t = scene.add.text(0, 0, msg, { fontFamily: SANS, fontSize: Math.round(16 * k) + 'px', color: COL.cream, align: 'center', wordWrap: { width: Math.min(width * 0.4, 520 * k) } }).setOrigin(0.5);
  const w = t.width + 36 * k, h = t.height + 20 * k;
  const bg = scene.add.rectangle(0, 0, w, h, COL.panel, 0.95).setStrokeStyle(2, edge);
  const z = scene.cameras.main.zoom;                                       // a zoomed camera also scales fixed (scroll-factor 0) objects around the screen centre: undo that so the toast is where it says
  const sx = width / 2, sy = height - 72 * k - h / 2;
  const c = scene.add.container(width / 2 + (sx - width / 2) / z, height / 2 + (sy - height / 2) / z, [bg, t]).setScrollFactor(0).setScale(1 / z).setDepth(300000).setAlpha(0);
  scene.tweens.add({ targets: c, alpha: 1, y: c.y - 8 / z, duration: 200 });
  scene.time.delayedCall(ms, () => scene.tweens.add({ targets: c, alpha: 0, duration: 260, onComplete: () => c.destroy() }));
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
