// ?creator=test creation screen (ENG, TAMER_PLAN section 6): the in-game Tamer drawn large with a turn button; tabs Body / Face / Hair / Outfit; Randomise; name; Create.
// Landscape 820x360 and up: every control is at least 48 px (real pixels, not scaled down by the UI factor). The look is a pure value (world/appearance.ts); this file only draws and edits it.
import Phaser from 'phaser';
import { COL, FONT, button, field, heading, panel, text } from './kit';
import { COUNTS, HAIR_STYLES, START_HAIR, randomLook, sanitize, DEFAULT_LOOK, toServer, type Look, type ServerAppearance } from '../world/appearance';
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
  Hair: [{ label: 'Hair style', key: 'hairStyle', count: HAIR_STYLES.male, first: 1, pending: false }, { label: 'Hair colour', key: 'hairColor', count: COUNTS.hairColor, first: 1, pending: false, swatch: 'hair' }],
  Outfit: [{ label: 'Top', key: 'top', count: COUNTS.top, first: 1, pending: false, swatch: 'top' }, { label: 'Pants', key: 'pants', count: COUNTS.pants, first: 1, pending: false, swatch: 'pants' }, { label: 'Shoes', key: 'shoes', count: COUNTS.shoes, first: 1, pending: false, swatch: 'shoes' }],
};
const DIRS: Dir[] = ['down', 'right', 'up', 'left'];
const hex = (c: readonly [number, number, number]): number => (c[0] << 16) | (c[1] << 8) | c[2];

export interface CreatorHooks { say: (msg: string, kind?: 'info' | 'ok' | 'error') => void; nameAvailable: (n: string) => Promise<boolean>; create: (name: string, a: ServerAppearance) => Promise<{ ok: true } | { ok: false; message: string; expired?: boolean }>; signOut: () => void }

export function buildCreator(scene: Phaser.Scene, root: Phaser.GameObjects.Container, hooks: CreatorHooks): void {
  const { width: W, height: H } = scene.scale, s = Math.max(1, Math.min(W / 820, H / 360)), B = Math.round(48 * s), G = Math.round(6 * s), M = Math.round(8 * s);
  const p = panel(scene, W - 2 * M, H - 2 * M); p.setPosition(W / 2, H / 2); root.add(p);
  const L = -W / 2 + M, T = -H / 2 + M, R = W / 2 - M, Bt = H / 2 - M;                                    // panel edges in the panel's own coordinates
  p.add(heading(scene, L + 16 * s, T + 18 * s, 'Create your Tamer', 22 * s).setOrigin(0, 0.5));
  // The screen is rebuilt on every resize / rotation / phone-keyboard open: every choice lives in the scene's data store between rebuilds (QA/Director: "created female, world showed male"). UIScene clears it when the screen is entered fresh.
  const kept = scene.data.get('creatorState') as { look: Look; tab: Tab; dirIx: number; walking: boolean } | undefined;
  let look: Look = kept ? sanitize(kept.look) : { ...DEFAULT_LOOK, hairStyle: START_HAIR.male }, tab: Tab = kept?.tab ?? 'Body', dirIx = kept?.dirIx ?? 0, walking = kept?.walking ?? true, frameClock = 0;
  const keep = (): void => { scene.data.set('creatorState', { look, tab, dirIx, walking }); };
  const bottomY = Bt - Math.round(10 * s) - B / 2 - G, rowsTop = T + 36 * s;   // the panel has an inner frame line about 10 px inside the edge: the bottom row stays inside it

  // --- the Tamer itself, large (the in-game sprite, scaled up) on a dark card with turn arrows at its sides (ART m_creator)
  const colL = L + (R - L) * 0.2, cardW = (R - L) * 0.36, cardTop = rowsTop, cardBot = bottomY - B / 2 - G * 2 - 20 * s, prevBottom = cardBot - B - 6 * s, prevH = prevBottom - cardTop - 8 * s, scale = Math.max(1, prevH / 135), cardY = (cardTop + cardBot) / 2;
  p.add(scene.add.rectangle(colL, cardY, cardW, cardBot - cardTop, 0x0a1c20, 0.95).setStrokeStyle(2, 0x2b5a5e, 1));
  p.add(scene.add.ellipse(colL, prevBottom - 2 * scale, 120 * scale, 36 * scale, 0x6fae5c, 0.2));
  const sprite = scene.add.image(colL, prevBottom - 4 * scale, 'tamer', 0).setOrigin(FRAME.pivotX / FRAME.w, FRAME.pivotY / FRAME.h).setScale(scale * 0.5);   // 2x sheet (192x288 frames), same pivot ratios; feet stand at the bottom of the preview area
  p.add(scene.add.ellipse(colL, sprite.y + 2 * scale, 56 * scale, 12 * scale, 0x000000, 0.35));
  p.add(sprite);
  const frameOf = (): number => ROW[DIRS[dirIx]!] * COLS + (walking ? IDLE_FRAMES + (Math.floor(frameClock * 8 / 1000) % WALK_FRAMES) : Math.floor(frameClock * 6 / 1000) % IDLE_FRAMES);
  const tickEv = scene.time.addEvent({ delay: 40, loop: true, callback: () => { frameClock += 40; sprite.setFrame(frameOf()); keep(); } });
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => tickEv.remove());
  const turn = (d: number) => () => { dirIx = (dirIx + d + 4) % 4; sprite.setFrame(frameOf()); };
  const arrowW = Math.round(44 * s), arrowY = (cardTop + prevBottom) / 2;
  p.add(button(scene, colL - cardW / 2 + arrowW / 2 + 4 * s, arrowY, '<', arrowW, Math.max(B, 56 * s), turn(-1), 'ghost').setName('turn-left'));
  p.add(button(scene, colL + cardW / 2 - arrowW / 2 - 4 * s, arrowY, '>', arrowW, Math.max(B, 56 * s), turn(1), 'ghost').setName('turn-right'));
  p.add(button(scene, colL, cardBot - B / 2 - 4 * s, 'Walk', Math.round(110 * s), B, () => { walking = !walking; }, 'ghost').setName('walk-toggle'));

  // --- tabs + option rows (right column): segmented gender, swatch rows for every colour choice; rebuilt when the tab or a value changes
  const cx0 = L + (R - L) * 0.42, cw = R - 16 * s - cx0, dyn = scene.add.container(0, 0); p.add(dyn);
  const refresh = (): void => { look = sanitize(look); sprite.setTexture(ensureLookTexture(scene, look, 2), frameOf()); draw(); };
  const draw = (): void => {
    keep(); dyn.removeAll(true);
    const tw = (cw - 3 * G) / 4, SW = Math.round(44 * s), lw = Math.round(86 * s);
    (Object.keys(TABS) as Tab[]).forEach((t, i) => { const b = button(scene, cx0 + tw / 2 + i * (tw + G), rowsTop + B / 2, t, tw, B, () => { tab = t; draw(); }, t === tab ? 'primary' : 'ghost').setName('tab-' + t.toLowerCase()); dyn.add(b); });
    TABS[tab].filter((row) => !row.pending && !(row.key === 'hairStyle' && HAIR_STYLES[look.gender] < 2)).forEach((row, i) => {   // choices whose shapes are not drawn yet (hair style, eye style, facial hair) are hidden, not starred (QA)
      const y = rowsTop + B + G * 2 + SW / 2 + 6 * s + i * (SW + 12 * s), off = row.maleOnly && look.gender === 'female';
      dyn.add(text(scene, cx0, y, row.label, 13 * s, off ? COL.dim : '#a9c4c4', { fontStyle: 'bold' }).setOrigin(0, 0.5));
      const get = (): number => (row.key === 'gender' ? (look.gender === 'female' ? 1 : 0) : look[row.key]);
      const set = (n: number): void => { look = row.key === 'gender' ? { ...look, gender: n === 1 ? 'female' : 'male', hairStyle: START_HAIR[n === 1 ? 'female' : 'male'] } : { ...look, [row.key]: n };
        if (row.key === 'gender') void preloadLayers(look.gender, 2).then(refresh, () => hooks.say('Could not load the Tamer art. Reload to try again.', 'error')); else refresh(); };
      const x0 = cx0 + lw;
      if (row.key === 'gender') {
        const bw = (cw - lw - G) / 2;
        ['Male', 'Female'].forEach((lab, n) => dyn.add(button(scene, x0 + bw / 2 + n * (bw + G), y, lab, bw, SW, () => set(n), get() === n ? 'amber' : 'ghost').setName(`opt-gender-${n}`)));
        return;
      }
      if (row.key === 'hairStyle') {   // named cuts, not colour swatches
        const names = ['Classic', 'Side-swept'], bw = (cw - lw - G * (HAIR_STYLES[look.gender] - 1)) / HAIR_STYLES[look.gender];
        for (let n = 0; n < HAIR_STYLES[look.gender]; n++) dyn.add(button(scene, x0 + bw / 2 + n * (bw + G), y, names[n]!, bw, SW, () => set(n + 1), get() === n + 1 ? 'amber' : 'ghost').setName(`opt-hairStyle-${n + 1}`));
        return;
      }
      const man = row.swatch ? manifestOf(look.gender, 2) : null, cols = row.swatch && man ? optionColours(man, row.swatch) : [];
      for (let n = 0; n < row.count; n++) {
        const v = row.first + n, x = x0 + SW / 2 + n * (SW + 8 * s), c = cols[n] ?? ([128, 128, 128] as const), on = get() === v;
        const sw = scene.add.rectangle(x, y, SW, SW, hex(c), 1).setStrokeStyle(on ? 4 : 2, on ? COL.goldHi : 0x0e2327, 1).setInteractive({ useHandCursor: true }); sw.setName(`opt-${row.key}-${v}`);
        sw.on('pointerup', () => set(v)); dyn.add(sw);
      }
      void off;
    });
  };

  // --- bottom bar: name, randomise, create, sign out
  const nameW = Math.round((R - L) * 0.3), name = field(scene, W / 2 + L + 16 * s + nameW / 2, H / 2 + bottomY, nameW, B, 'Tamer name');
  const rx = L + 16 * s + nameW + G;
  p.add(button(scene, rx + 70 * s, bottomY, 'Randomise', Math.round(140 * s), B, () => { look = randomLook(Math.random); refresh(); }, 'ghost').setName('randomise'));
  // visible message line right above the name field (above the on-screen keyboard on phones): the permanent hint, replaced by the reason when a name or the server refuses (QA: Create did nothing visible)
  const HINT = '3-16 letters, numbers or _';
  const msg = scene.add.text(L + 16 * s, bottomY - B / 2 - 10 * s, HINT, { fontFamily: FONT, fontSize: Math.max(12, Math.round(13 * s)) + 'px', color: COL.dim, wordWrap: { width: R - L - 32 * s } }).setOrigin(0, 0.5).setName('create-message'); p.add(msg);
  const show = (m: string, bad: boolean): void => { msg.setText(m || HINT).setColor(bad && m ? COL.danger : COL.dim); name.setError(bad && !!m); };
  let busy = false;
  const create = button(scene, R - 16 * s - 160 * s / 2 - 0, bottomY, 'Create', Math.round(160 * s), B, async () => {
    if (busy) return; const n = name.value().trim();
    if (!n) { show('Enter a name for your Tamer. ' + HINT, true); hooks.say('Enter a name for your Tamer.', 'error'); return; }
    if (n.length < 3 || n.length > 16) { show('A name is 3 to 16 characters.', true); return; }
    if (!/^[A-Za-z0-9_]+$/.test(n)) { show('Letters, numbers and underscore only (no spaces).', true); return; }
    busy = true; create.setAlpha(0.6); show('Creating...', false);
    try {
      if (!(await hooks.nameAvailable(n))) { show('That name is taken. Try another.', true); return; }
      const r = await hooks.create(n, toServer(look));
      if (r.ok) return;
      if (r.expired) { show('Your session ended (the server was reset). Restarting...', true); setTimeout(() => { if (!(window as unknown as { __noReload?: boolean }).__noReload) location.reload(); }, 1500); return; }   // __noReload: e2e only
      show(r.message, true);
    } catch { show('Could not reach the server. Check your connection and try again.', true); }
    finally { busy = false; create.setAlpha(1); }
  }, 'amber').setName('create-tamer'); p.add(create);
  p.add(button(scene, R - 16 * s - 160 * s - G - 50 * s, bottomY, 'Sign out', Math.round(100 * s), B, hooks.signOut, 'ghost').setName('sign-out'));
  void FONT;
  (window as unknown as { __hirayaCreator?: unknown }).__hirayaCreator = { look: () => look, texture: () => sprite.texture.key, frame: () => Number(sprite.frame.name), name: () => name.value() };   // test hook (this screen exists only under ?creator=test)
  refresh();
}
