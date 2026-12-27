// Cave low mist (ART cave mist v1 rev 3 @bd3f751, DES tiles docs/design/mist_patches_v1.json). Purely visual: no collision, no rules. Town stays clear.
// Order (Director): ground, MIST, all props (mushrooms, rocks, crystals), Tamer, then only a small knee veil over the lower legs. So the mist sits just above the ground (depth 3.4, under the ground-level decals such as mushrooms at 3.5 and below every y-sorted prop and the Tamer) and never covers a prop.
// One seamless strip scrolls slowly in x with a gentle y wobble. It is drawn with plain 2D canvas into a half-resolution canvas texture (a RenderTexture breaks the HD GL viewport shim) (10 updates a second, only while the cave is on screen) and the DES floor tiles are cut out of it with a softened mask, so it exists only on walkable cave floor.
import Phaser from 'phaser';

const T = 64, SCALE = 0.5, UPDATE_MS = 100, SCROLL_PX_S = 8;
interface TileFile { patches: Array<{ tiles: Array<[number, number]> }> }

export class CaveMist {
  private rt?: Phaser.GameObjects.Image; private tex?: Phaser.Textures.CanvasTexture; private stripCv?: HTMLCanvasElement; private maskCv?: HTMLCanvasElement; private veil?: Phaser.GameObjects.Image;
  private tiles = new Set<string>(); private box = { x: 0, y: 0, w: 0, h: 0 }; private lastDraw = -1e9; private ready = false;
  constructor(private scene: Phaser.Scene) {}

  start(): void {
    const sc = this.scene;
    void Promise.all([fetch('assets/data/mist_patches_v1.json').then((r) => (r.ok ? (r.json() as Promise<TileFile>) : null)), new Promise<boolean>((res) => { if (sc.textures.exists('cave_mist')) res(true); else { sc.load.image('cave_mist', 'assets/world/mist/cave_mist_strip.png'); sc.load.once('complete', () => res(true)); sc.load.start(); } })]).then(([data]) => {
      if (!data || !sc.scene.isActive()) return;
      for (const p of data.patches) for (const [x, y] of p.tiles) this.tiles.add(x + ',' + y);
      this.build();
    }).catch(() => { /* decoration only */ });
  }

  private build(): void {
    const sc = this.scene; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (const k of this.tiles) { const [x, y] = k.split(',').map(Number) as [number, number]; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    x0 -= 1; y0 -= 1; x1 += 1; y1 += 1; this.box = { x: x0 * T, y: y0 * T, w: (x1 - x0 + 1) * T, h: (y1 - y0 + 1) * T };
    const W = Math.round(this.box.w * SCALE), H = Math.round(this.box.h * SCALE), tpx = T * SCALE;
    // mask: 1 where there is NO mist (inverse), softened by a down/up-scale blur so the edges fade over about a third of a tile
    const small = document.createElement('canvas'); small.width = x1 - x0 + 1; small.height = y1 - y0 + 1; const sx = small.getContext('2d')!;
    sx.fillStyle = '#fff'; for (const k of this.tiles) { const [x, y] = k.split(',').map(Number) as [number, number]; sx.fillRect(x - x0, y - y0, 1, 1); }
    const soft = document.createElement('canvas'); soft.width = W; soft.height = H; const fx = soft.getContext('2d')!; fx.imageSmoothingEnabled = true;
    const mid = document.createElement('canvas'); mid.width = Math.max(1, Math.round(W / 24)); mid.height = Math.max(1, Math.round(H / 24)); const mx = mid.getContext('2d')!;
    fx.drawImage(small, 0, 0, W, H);   // nearest-ish blocks first
    mx.imageSmoothingEnabled = true; mx.drawImage(soft, 0, 0, mid.width, mid.height); fx.clearRect(0, 0, W, H); fx.drawImage(mid, 0, 0, W, H);
    const id = fx.getImageData(0, 0, W, H), d = id.data;   // alpha of the soft mask -> inverse mask (opaque where mist must be removed); a gain makes the interior fully misted
    for (let i = 0; i < d.length; i += 4) { const a = Math.min(1, (d[i + 3]! / 255) * 1.6); d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = Math.round((1 - a) * 255); }
    fx.putImageData(id, 0, 0); void tpx;
    if (sc.textures.exists('mist_mask_inv')) sc.textures.remove('mist_mask_inv'); sc.textures.addCanvas('mist_mask_inv', soft);
    this.maskCv = soft;
    // the strip is seamless in x only: stack it with a mirrored copy so it also repeats without a seam in y
    const src = sc.textures.get('cave_mist').getSourceImage() as HTMLImageElement, mc = document.createElement('canvas'); mc.width = src.width; mc.height = src.height * 2; const mxx = mc.getContext('2d')!; mxx.drawImage(src, 0, 0); mxx.translate(0, mc.height); mxx.scale(1, -1); mxx.drawImage(src, 0, 0); this.stripCv = mc;
    if (sc.textures.exists('mist_cv')) sc.textures.remove('mist_cv'); this.tex = sc.textures.createCanvas('mist_cv', W, H)!;
    this.rt = sc.add.image(this.box.x, this.box.y, 'mist_cv').setOrigin(0, 0).setScale(1 / SCALE).setDepth(3.4);
    // knee veil: a soft ellipse that follows the Tamer over the lower legs
    const vc = document.createElement('canvas'); vc.width = 116; vc.height = 60; const vx = vc.getContext('2d')!; vx.save(); vx.scale(1, 60 / 116); const g = vx.createRadialGradient(58, 58, 2, 58, 58, 58); g.addColorStop(0, 'rgba(150,172,196,0.75)'); g.addColorStop(1, 'rgba(150,172,196,0)'); vx.fillStyle = g; vx.fillRect(0, 0, 116, 116); vx.restore();
    if (sc.textures.exists('mist_veil')) sc.textures.remove('mist_veil'); sc.textures.addCanvas('mist_veil', vc);
    this.veil = sc.add.image(0, 0, 'mist_veil').setAlpha(0).setVisible(false);
    this.ready = true; this.draw(0);
    (window as unknown as Record<string, unknown>).__mist = { tiles: () => this.tiles.size, ready: () => this.ready, box: () => this.box, veilAlpha: () => (this.veil?.visible ? this.veil.alpha : 0), has: (x: number, y: number) => this.tiles.has(x + ',' + y) };
  }

  private draw(now: number): void {
    if (!this.tex || !this.stripCv || !this.maskCv) return;
    const ctx = this.tex.getContext(), W = this.tex.width, H = this.tex.height, sw = this.stripCv.width * SCALE, sh = this.stripCv.height * SCALE;
    const ox = -((now / 1000 * SCROLL_PX_S * SCALE) % sw), oy = -(((Math.sin(now / 4200) * 8 * SCALE) % sh) + sh) % sh;
    ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H);
    for (let x = ox; x < W; x += sw) for (let y = oy; y < H; y += sh) ctx.drawImage(this.stripCv, x, y, sw, sh);
    ctx.globalCompositeOperation = 'destination-out'; ctx.drawImage(this.maskCv, 0, 0); ctx.globalCompositeOperation = 'source-over';
    this.tex.refresh();
  }

  /** Every frame: refresh the mist ten times a second while the cave is on screen; keep the knee veil on the Tamer while he stands in the mist. */
  update(now: number, tamer: { rx: number; ry: number }, px: number, py: number): void {
    if (!this.ready || !this.rt) return;
    const wv = this.scene.cameras.main.worldView, b = this.box, onScreen = wv.right > b.x && wv.x < b.x + b.w && wv.bottom > b.y && wv.y < b.y + b.h;
    this.rt.setVisible(onScreen);
    if (onScreen && now - this.lastDraw >= UPDATE_MS) { this.lastDraw = now; this.draw(now); }
    const inMist = this.tiles.has(Math.round(tamer.rx) + ',' + Math.round(tamer.ry));
    if (this.veil) {
      const target = inMist ? 0.55 + 0.1 * Math.sin(now / 700) : 0;
      this.veil.setAlpha(this.veil.alpha + (target - this.veil.alpha) * 0.15).setVisible(this.veil.alpha > 0.02).setPosition(px, py - 15).setDepth(py + 0.6);
    }
  }
}
