// HD rendering (test build, ?hd=0 turns it off): the canvas drawing buffer is made devicePixelRatio (max 2) times larger than the CSS size, while Phaser keeps working in CSS pixels
// (scale.width/height, camera zoom, pointer coordinates, UI scale, layout thresholds all unchanged). Phaser 3.90 has no `resolution` option, so the GL calls that target the screen are scaled:
// viewport and scissor are multiplied by the ratio whenever the default framebuffer (null) is bound; render textures and post-FX targets keep their own sizes.
import Phaser from 'phaser';
import { TEST_TOOLS } from './test_tools';

export const HD_TEST: boolean = TEST_TOOLS && typeof location !== 'undefined' && new URLSearchParams(location.search).get('hd') !== '0';
export const HD_MAX_DPR = 2;
let capped = false;   // set by the speed guard below
const KEY = 'hiraya_hd_off', FORCED = typeof location !== 'undefined' && new URLSearchParams(location.search).get('hd') === '1';   // ?hd=1 ignores the saved "too slow" flag
/** Director: "Use standard graphics on phones". A phone (screen short side under 600 CSS px, any orientation) draws at 1x; tablets and desktop keep HD; ?hd=1 forces it on anywhere. */
const isPhone = (): boolean => typeof window !== 'undefined' && Math.min(window.screen?.width || 9999, window.screen?.height || 9999) < 600;
export const hdRatio = (dpr: number): number => (capped || (isPhone() && !FORCED) ? 1 : Math.max(1, Math.min(HD_MAX_DPR, dpr || 1)));

export function installHD(game: Phaser.Game): void {
  if (!HD_TEST) return;
  if (!game.renderer) { game.events.once(Phaser.Core.Events.READY, () => installHD(game)); return; }   // the renderer exists once the game has booted
  const r = game.renderer as Phaser.Renderer.WebGL.WebGLRenderer | undefined, gl = r?.gl; if (!r || !gl) return;   // canvas fallback: nothing to do
  try { if (!FORCED && localStorage.getItem(KEY) === '1') capped = true; } catch { /* storage blocked */ }
  let ratio = hdRatio(window.devicePixelRatio), bound: WebGLFramebuffer | null = null;
  if (!(window.devicePixelRatio > 1)) return;   // 1x screens keep the plain path
  const bindFb = gl.bindFramebuffer.bind(gl), viewport = gl.viewport.bind(gl), scissor = gl.scissor.bind(gl);
  gl.bindFramebuffer = (target: number, fb: WebGLFramebuffer | null): void => { if (target === gl.FRAMEBUFFER) bound = fb; bindFb(target, fb); };
  gl.viewport = (x: number, y: number, w: number, h: number): void => { if (bound === null) viewport(x * ratio, y * ratio, w * ratio, h * ratio); else viewport(x, y, w, h); };
  gl.scissor = (x: number, y: number, w: number, h: number): void => { if (bound === null) scissor(x * ratio, y * ratio, w * ratio, h * ratio); else scissor(x, y, w, h); };
  const sync = (): void => {
    ratio = hdRatio(window.devicePixelRatio);
    const w = Math.max(1, r.width), h = Math.max(1, r.height), pw = Math.round(w * ratio), ph = Math.round(h * ratio), c = game.canvas;
    if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
    c.style.width = w + 'px'; c.style.height = h + 'px';   // the CSS size stays the logical size (without it the canvas would show at its larger intrinsic size)
    const sm = game.scale; sm.updateBounds();   // pointer mapping reads the canvas' real CSS box and the display scale: refresh both after the style change
    if (sm.canvasBounds.width > 0 && sm.canvasBounds.height > 0) sm.displayScale.set(sm.baseSize.width / sm.canvasBounds.width, sm.baseSize.height / sm.canvasBounds.height);
    (r as { drawingBufferHeight: number }).drawingBufferHeight = h;          // Phaser flips scissor y with this value: keep it in CSS pixels, the wrapper scales
    gl.viewport(0, 0, w, h); gl.scissor(0, 0, w, h);
  };
  // Text is drawn to its own canvas texture: give every new Text object the same ratio so letters are as sharp as the rest (display size unchanged).
  const factory = Phaser.GameObjects.GameObjectFactory.prototype, makeText = factory.text;
  factory.text = function (this: Phaser.GameObjects.GameObjectFactory, ...args: Parameters<typeof makeText>): Phaser.GameObjects.Text { const o = makeText.apply(this, args); o.setResolution(ratio); return o; } as typeof makeText;
  // Speed guard: a slow device must not pay for sharpness. After 6 s, if the average frame rate over the next 4 s is under 30 fps, drop back to 1x (saved on this device; ?hd=1 turns it on again).
  if (!capped && !FORCED) {
    let t0 = 0, frames = 0, start = performance.now(), last = start;
    const probe = (): void => { const now = performance.now(); if (now - last > 700) { t0 = 0; frames = 0; start = now; }   // a hidden tab or a stall is not a slow device: start the warm-up again
      last = now; if (now - start < 6000) return; if (!t0) { t0 = now; return; } frames++; if (now - t0 < 4000) return; game.events.off(Phaser.Core.Events.POST_RENDER, probe); if (frames / ((now - t0) / 1000) < 30) { capped = true; try { localStorage.setItem(KEY, '1'); } catch { /* */ } sync(); } };
    game.events.on(Phaser.Core.Events.POST_RENDER, probe);
  }
  r.on(Phaser.Renderer.Events.RESIZE, sync); game.scale.on(Phaser.Scale.Events.RESIZE, sync); window.addEventListener('resize', sync);
  // Invariant, checked every frame (cheap): the drawing buffer is ratio x the logical size. The scale manager rewrites canvas.width in a few places of its own.
  game.events.on(Phaser.Core.Events.PRE_RENDER, () => { const w = Math.round(r.width * hdRatio(window.devicePixelRatio)); if (game.canvas.width !== w) sync(); });
  sync();
  (window as unknown as { __hd: unknown }).__hd = { ratio: () => ratio, canvas: () => [game.canvas.width, game.canvas.height] };
}
