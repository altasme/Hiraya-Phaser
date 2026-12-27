// ?creator=test creation screen (ENG, TAMER_PLAN section 6): the in-game Tamer drawn large with a turn button; tabs Body / Face / Hair / Outfit; Randomise; name; Create.
// Landscape 820x360 and up: every control is at least 48 px (real pixels, not scaled down by the UI factor). The look is a pure value (world/appearance.ts); this file only draws and edits it.
import Phaser from 'phaser';
import { COL, FONT, button, field, heading, panel, text } from './kit';
import { COUNTS, randomLook, sanitize, DEFAULT_LOOK, toServer, type Look, type ServerAppearance } from '../world/appearance';
import { optionColours, type Slot } from '../world/compose';
import { ensureLookTexture, manifestOf, preloadLayers } from '../world/looktex';
import { IDLE_FRAMES, WALK_FRAMES, ROW, COLS, FRAME, type Dir } from '../world/tamer';

type Tab = 'Body' | 'Face' | 'Hair' | 'Outfit';
type Num = 'skin' | 'hairStyle' | 'hairColor' | 'eyeStyle' | 'eyeColor' | 'facialHair' | 'top' | 'pants' | 'shoes';
interface Row { label: string; key: Num | 'gender'; count: number; first: number; pending: boolean; swatch?: Slot; maleOnly?: boolean }
/** `pending` = the choice is kept and saved but its shape is not drawn until ART's layer files arrive (the colours already show). */
const TABS: Record<Tab, Row[]> = {
  Body: [{ label: 'Gender', key: 'gender', count: 2, first: 0, pending: false }, { label: 'Skin tone', key: 'skin', count: COUNTS.skin, first: 1, pending: false, swatch: 'skin' }],
  Face: [{ label: 'Eyes', key: 'eyeStyle', count: COUNTS.eyeStyle, first: 1, pending: true }, { label: 'Eye colour', key: 'eyeColor', count: COUNTS.eyeColor, first: 1, pending: false, swatch: 'eyes' },
    { label: 'Facial hair', key: 'facialHair', count: COUNTS.facialHair + 1, first: 0, pending: true, maleOnly: true }],
  Hair: [{ label: 'Hair style', key: 'hairStyle', count: COUNTS.hairStyle, first: 1, pending: true }, { label: 'Hair colour', key: 'hairColor', count: COUNTS.hairColor, first: 1, pending: false, swatch: 'hair' }],
  Outfit: [{ label: 'Top', key: 'top', count: COUNTS.top, first: 1, pending: false, swatch: 'top' }, { label: 'Pants', key: 'pants', count: COUNTS.pants, first: 1, pending: false, swatch: 'pants' }, { label: 'Shoes', key: 'shoes', count: COUNTS.shoes, first: 1, pending: false, swatch: 'shoes' }],
};
const DIRS: Dir[] = ['down', 'right', 'up', 'left'];
const hex = (c: readonly [number, number, number]): number => (c[0] << 16) | (c[1] << 8) | c[2];

export interface CreatorHooks { say: (msg: string, kind?: 'info' | 'ok' | 'error') => void; nameAvailable: (n: string) => Promise<boolean>; create: (name: string, a: ServerAppearance) => Promise<boolean>; signOut: () => void }

export function buildCreator(scene: Phaser.Scene, root: Phaser.GameObjects.Container, hooks: CreatorHooks): void {
  const { width: W, height: H } = scene.scale, s = Math.max(1, Math.min(W / 820, H / 360)), B = Math.round(48 * s), G = Math.round(6 * s), M = Math.round(8 * s);
  const p = panel(scene, W - 2 * M, H - 2 * M); p.setPosition(W / 2, H / 2); root.add(p);
  const L = -W / 2 + M, T = -H / 2 + M, R = W / 2 - M, Bt = H / 2 - M;                                    // panel edges in the panel's own coordinates
  p.add(heading(scene, L + 16 * s, T + 18 * s, 'Create your Tamer', 22 * s).setOrigin(0, 0.5));
  let look: Look = { ...DEFAULT_LOOK }, tab: Tab = 'Body', dirIx = 0, walking = true, frameClock = 0;
  const bottomY = Bt - B / 2 - G, rowsTop = T + 36 * s;

  // --- the Tamer itself, large (the in-game sprite, scaled up), with a turn button and a walk toggle
  const colL = L + (R - L) * 0.2, turnY = bottomY - B - G, prevBottom = turnY - B / 2 - G, prevH = prevBottom - rowsTop, scale = Math.max(1, prevH / 135);
  p.add(scene.add.rectangle(colL, (rowsTop + turnY - B / 2 - G) / 2, (R - L) * 0.38, turnY - B / 2 - G - rowsTop + 4 * s, 0x0a1c20, 0.9).setStrokeStyle(2, 0x2b5a5e, 1));   // ART mock: the Tamer stands on a dark card
  p.add(scene.add.ellipse(colL, prevBottom - 6 * scale, 120 * scale, 40 * scale, 0x6fae5c, 0.18));
  const sprite = scene.add.image(colL, prevBottom - 4 * scale, 'tamer', 0).setOrigin(FRAME.pivotX / FRAME.w, FRAME.pivotY / FRAME.h).setScale(scale * 0.5);   // 2x sheet (192x288 frames), same pivot ratios; feet stand at the bottom of the preview area
  p.add(scene.add.ellipse(colL, sprite.y + 2 * scale, 56 * scale, 12 * scale, 0x000000, 0.35));
  p.add(sprite);
  const frameOf = (): number => ROW[DIRS[dirIx]!] * COLS + (walking ? IDLE_FRAMES + (Math.floor(frameClock * 8 / 1000) % WALK_FRAMES) : Math.floor(frameClock * 6 / 1000) % IDLE_FRAMES);
  const tickEv = scene.time.addEvent({ delay: 40, loop: true, callback: () => { frameClock += 40; sprite.setFrame(frameOf()); } });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => tickEv.remove());
  const turnW = Math.round(((R - L) * 0.38 - 2 * G) / 3);
  const turn = (d: number) => () => { dirIx = (dirIx + d + 4) % 4; sprite.setFrame(frameOf()); };
  p.add(button(scene, colL - turnW - G, turnY, '< Turn', turnW, B, turn(-1), 'ghost').setName('turn-left'));
  p.add(button(scene, colL, turnY, 'Walk', turnW, B, () => { walking = !walking; }, 'ghost').setName('walk-toggle'));
  p.add(button(scene, colL + turnW + G, turnY, 'Turn >', turnW, B, turn(1), 'ghost').setName('turn-right'));

  // --- tabs + option rows (right column); rebuilt when the tab or a value changes
  const cx0 = L + (R - L) * 0.42, cw = R - 16 * s - cx0, dyn = scene.add.container(0, 0); p.add(dyn);
  const refresh = (): void => { look = sanitize(look); sprite.setTexture(ensureLookTexture(scene, look, 2), frameOf()); draw(); };
  const draw = (): void => {
    dyn.removeAll(true);
    const tw = (cw - 3 * G) / 4;
    (Object.keys(TABS) as Tab[]).forEach((t, i) => { const b = button(scene, cx0 + tw / 2 + i * (tw + G), rowsTop + B / 2, t, tw, B, () => { tab = t; draw(); }, t === tab ? 'primary' : 'ghost').setName('tab-' + t.toLowerCase()); dyn.add(b); });
    TABS[tab].filter((row) => !row.pending).forEach((row, i) => {   // choices whose shapes are not drawn yet (hair style, eye style, facial hair) are hidden, not starred (QA)
      const y = rowsTop + B + G + B / 2 + G + i * (B + G), off = row.maleOnly && look.gender === 'female', lw = cw * 0.3, vx = cx0 + lw + B + G;
      dyn.add(text(scene, cx0, y, row.label + (row.pending ? ' *' : ''), 15 * s, off ? COL.dim : COL.cream).setOrigin(0, 0.5));
      const get = (): number => (row.key === 'gender' ? (look.gender === 'female' ? 1 : 0) : look[row.key]);
      const set = (v: number): void => { const n = row.first + ((v - row.first + row.count) % row.count); look = row.key === 'gender' ? { ...look, gender: n === 1 ? 'female' : 'male' } : { ...look, [row.key]: n };
        if (row.key === 'gender') void preloadLayers(look.gender, 2).then(refresh, () => hooks.say('Could not load the Tamer art. Reload to try again.', 'error')); else refresh(); };
      dyn.add(button(scene, cx0 + lw + B / 2, y, '<', B, B, () => set(get() - 1), 'ghost', !off).setName(`prev-${row.key}`));
      dyn.add(button(scene, R - 16 * s - B / 2, y, '>', B, B, () => set(get() + 1), 'ghost', !off).setName(`next-${row.key}`));
      const mid = (vx + (R - 16 * s - B - G)) / 2; let label: string;
      if (row.key === 'gender') label = look.gender === 'female' ? 'Female' : 'Male';
      else if (off) label = 'Not offered';
      else if (row.key === 'facialHair') label = look.facialHair === 0 ? 'None' : `Style ${look.facialHair}`;
      else label = `${get()} of ${row.count}`;
      if (row.swatch && !off) { const man = manifestOf(look.gender, 2); const c = man ? optionColours(man, row.swatch)[get() - 1]! : [128, 128, 128] as const; dyn.add(scene.add.rectangle(mid - 42 * s, y, 36 * s, 36 * s, hex(c), 1).setStrokeStyle(2, COL.gold, 0.8)); dyn.add(text(scene, mid - 22 * s, y, label, 15 * s, COL.cream).setOrigin(0, 0.5)); }
      else dyn.add(text(scene, mid, y, label, 15 * s, off ? COL.dim : COL.cream).setOrigin(0.5));
    });
  };

  // --- bottom bar: name, randomise, create, sign out
  const nameW = Math.round((R - L) * 0.3), name = field(scene, W / 2 + L + 16 * s + nameW / 2, H / 2 + bottomY, nameW, B, 'Tamer name');
  const rx = L + 16 * s + nameW + G;
  p.add(button(scene, rx + 70 * s, bottomY, 'Randomise', Math.round(140 * s), B, () => { look = randomLook(Math.random); refresh(); }, 'ghost').setName('randomise'));
  p.add(button(scene, R - 16 * s - 160 * s / 2 - 0, bottomY, 'Create', Math.round(160 * s), B, async () => {
    const n = name.value().trim(); if (!n) { name.setError(true); hooks.say('Enter a name for your Tamer.', 'error'); return; }
    if (!(await hooks.nameAvailable(n))) { name.setError(true); hooks.say('That name is taken.', 'error'); return; }
    await hooks.create(n, toServer(look));
  }, 'amber').setName('create-tamer'));
  p.add(button(scene, R - 16 * s - 160 * s - G - 50 * s, bottomY, 'Sign out', Math.round(100 * s), B, hooks.signOut, 'ghost').setName('sign-out'));
  void FONT;
  (window as unknown as { __hirayaCreator?: unknown }).__hirayaCreator = { look: () => look, texture: () => sprite.texture.key, frame: () => Number(sprite.frame.name), name: () => name.value() };   // test hook (this screen exists only under ?creator=test)
  refresh();
}
