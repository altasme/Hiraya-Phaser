// Tall grass (ART grass v3 @812baaf, DES patch layout docs/design/grass_patches_v1.json). Purely visual: no collision, no server data, no rules.
// BACK tufts lie flat on the ground (under the Tamer and under everything y-sorted). FRONT tufts are drawn over the Tamer (to the neck) and ALWAYS UNDER trees/bushes/props (Director rule):
// each front tuft is baked once at load with every prop that stands BEHIND its tile row erased out of it (destination-out), so grass never overlays a trunk or canopy and no per-frame cost is added.
// Sway: 3 frames per tile, slow; a faster rustle on the tile the Tamer enters and its 4 neighbours. Test hook window.__grass.check() re-measures the overlap pixel by pixel.
import Phaser from 'phaser';

const T = 64, CELL_H = 204;
/** Which patch family: ART grass v3 on the forest layout, ART reeds v1 on the river layout (same cells, rules and occlusion). */
export type Family = 'grass' | 'reeds';
interface PatchFile { patches: Array<{ id: string; tiles: Array<[number, number]> }> }
interface Tuft { x: number; y: number; back: Phaser.GameObjects.Image; front: Phaser.GameObjects.Image | null; phase: number; rustleUntil: number; frontKey: string; behind: Phaser.GameObjects.Image[]; canvas: HTMLCanvasElement | null; pre: ImageData | null }
type Occluder = Phaser.GameObjects.Image;

export class TallGrass {
  private tufts = new Map<string, Tuft>();
  private lastTile = '';
  constructor(private scene: Phaser.Scene, private sorted: Occluder[], private fam: Family = 'grass') {}
  private get pre(): string { return this.fam === 'grass' ? 'grass' : 'reed'; }
  private img(v: number, m: number, l: 'back' | 'front'): string { return `assets/world/${this.fam}/v${v}_m${String(m).padStart(2, '0')}_${l}.png`; }

  /** Loads the patch list and only the cell textures it needs, then builds. Never blocks the world: the world is already drawn when this runs. */
  start(): void {
    const sc = this.scene;
    fetch(`assets/data/${this.pre}_patches_v1.json`).then((r) => (r.ok ? r.json() : null)).then((data: PatchFile | null) => {
      if (!data || !sc.scene.isActive()) return;
      const set = new Set<string>(); for (const p of data.patches) for (const [x, y] of p.tiles) set.add(x + ',' + y);
      const mask = (x: number, y: number): number => (set.has(x + ',' + (y - 1)) ? 0 : 1) | (set.has(x + 1 + ',' + y) ? 0 : 2) | (set.has(x + ',' + (y + 1)) ? 0 : 4) | (set.has(x - 1 + ',' + y) ? 0 : 8);   // N,E,S,W bit = that side has NO grass neighbour (ART)
      const need = new Set<string>(); const items: Array<[number, number, number, number]> = [];
      for (const k of set) { const [x, y] = k.split(',').map(Number) as [number, number], v = y % 2, m = mask(x, y); items.push([x, y, v, m]); for (const l of ['back', 'front'] as const) need.add(`${v}|${m}|${l}`); }
      let queued = 0;
      for (const n of need) { const [v, m, l] = n.split('|'); const key = `${this.pre}_${v}_${m}_${l}`; if (!sc.textures.exists(key)) { sc.load.image(key, this.img(+v!, +m!, l as 'back' | 'front')); queued++; } }
      const build = (): void => { if (sc.scene.isActive()) this.build(items); };
      if (queued) { sc.load.once('complete', build); sc.load.start(); } else build();
    }).catch(() => { /* decoration only: no grass if the layout cannot be fetched */ });
  }

  private frames(key: string): void { const t = this.scene.textures.get(key); if (t.has('0')) return; for (let i = 0; i < 3; i++) t.add(String(i), 0, i * T, 0, T, CELL_H); }

  private build(items: Array<[number, number, number, number]>): void {
    const sc = this.scene;
    for (const [x, y, v, m] of items) {
      const bk = `${this.pre}_${v}_${m}_back`, fk = `${this.pre}_${v}_${m}_front`; if (!sc.textures.exists(bk) || !sc.textures.exists(fk)) continue;
      this.frames(bk);
      const depthRef = (y + 0.5) * T + 0.5, left = x * T, top = (y + 1) * T - CELL_H;
      const back = sc.add.image(left, (y + 1) * T, bk, '0').setOrigin(0, 1).setDepth(3.6);
      const { cv, pre, behind } = this.bake(x, y, fk, `${this.pre}f_${x}_${y}`); if (!cv) continue; const ck = `${this.pre}f_${x}_${y}`;
      const front = sc.add.image(left, (y + 1) * T, ck, '0').setOrigin(0, 1).setDepth(depthRef);
      this.tufts.set(x + ',' + y, { x, y, back, front, phase: (x * 7 + y * 13) % 3, rustleUntil: 0, frontKey: ck, behind, canvas: cv.canvas, pre });
    }
    (window as unknown as Record<string, unknown>)['__' + (this.fam === 'grass' ? 'grass' : 'reeds')] = { count: () => this.tufts.size, check: () => this.check(), probe: (x: number, y: number) => this.probe(x, y), tiles: () => [...this.tufts.values()].map((t) => ({ x: t.x, y: t.y, behind: t.behind.length })) };
    const t0 = sc.time.now; this.update(t0, null);
  }

  /** Bakes one front cell strip for tile (x, y): the ART strip with every opaque prop standing BEHIND that tile row erased (destination-out). */
  private bake(x: number, y: number, frontKey: string, outKey: string): { cv: Phaser.Textures.CanvasTexture | null; pre: ImageData; behind: Occluder[] } {
    const sc = this.scene, depthRef = (y + 0.5) * T + 0.5, left = x * T, top = (y + 1) * T - CELL_H;
    const behind = this.sorted.filter((im) => im.visible && im.depth < depthRef && Phaser.Geom.Intersects.RectangleToRectangle(new Phaser.Geom.Rectangle(left, top, T, CELL_H), im.getBounds()));
    const src = sc.textures.get(frontKey).getSourceImage() as HTMLImageElement, cv = sc.textures.createCanvas(outKey, 3 * T, CELL_H);
    if (!cv) return { cv: null, pre: new ImageData(1, 1), behind };
    const ctx = cv.getContext(); ctx.drawImage(src, 0, 0); const pre = ctx.getImageData(0, 0, 3 * T, CELL_H);
    ctx.globalCompositeOperation = 'destination-out';
    for (const im of behind) {
      const img = im.frame.source.image as CanvasImageSource, tl = im.getTopLeft(), sx = im.frame.cutX, sy = im.frame.cutY, sw = im.frame.cutWidth, sh = im.frame.cutHeight;
      for (let f = 0; f < 6; f++) {   // 3 sway frames x 2 passes: a soft (antialiased) prop edge erases fully, 1-(1-a)^2
        ctx.save(); ctx.translate((f % 3) * T - left, -top);
        if (im.flipX) { ctx.translate(tl.x + im.displayWidth, tl.y); ctx.scale(-1, 1); ctx.drawImage(img, sx, sy, sw, sh, 0, 0, im.displayWidth, im.displayHeight); }
        else ctx.drawImage(img, sx, sy, sw, sh, tl.x, tl.y, im.displayWidth, im.displayHeight);
        ctx.restore();
      }
    }
    ctx.globalCompositeOperation = 'source-over'; cv.refresh(); this.frames(outKey);
    return { cv, pre, behind };
  }

  /** Test hook: bake a throw-away strip at ANY tile (for a tile just south of a tree) and report how many opaque-prop pixels it covered before and after the bake. Proves the rule can fail. */
  private probe(x: number, y: number): { pre: number; post: number; behind: number } {
    const key = [...this.scene.textures.getTextureKeys()].find((k) => k.startsWith(this.pre + '_') && k.endsWith('_front')) ?? '';
    if (!key) return { pre: -1, post: -1, behind: 0 };
    const out = `${this.pre}probe_${x}_${y}`, { cv, pre, behind } = this.bake(x, y, key, out); if (!cv) return { pre: -1, post: -1, behind: 0 };
    const post = cv.getContext().getImageData(0, 0, 3 * T, CELL_H), left = x * T, top = (y + 1) * T - CELL_H; let a = 0, b = 0;
    for (const im of behind) {
      const tl = im.getTopLeft(), kx = im.frame.cutWidth / im.displayWidth, ky = im.frame.cutHeight / im.displayHeight;
      for (let py = 0; py < CELL_H; py += 2) for (let px = 0; px < T; px += 2) {
        const wx = left + px, wy = top + py, fx = Math.floor((im.flipX ? tl.x + im.displayWidth - wx : wx - tl.x) * kx), fy = Math.floor((wy - tl.y) * ky);
        if (fx < 0 || fy < 0 || fx >= im.frame.cutWidth || fy >= im.frame.cutHeight) continue;
        if (this.scene.textures.getPixelAlpha(fx, fy, im.texture.key, im.frame.name === '__BASE' ? undefined : im.frame.name) < 200) continue;
        const i = (py * 3 * T + px) * 4 + 3; if (pre.data[i]! > 24) a++; if (post.data[i]! > 24) b++;
      }
    }
    this.scene.textures.remove(out); return { pre: a, post: b, behind: behind.length };
  }

  /** Every frame: sway frame by time; rustle faster on the tile the Tamer enters and its 4 neighbours. */
  update(now: number, tamer: { rx: number; ry: number } | null): void {
    if (!this.tufts.size) return;
    if (tamer) {
      const tx = Math.round(tamer.rx), ty = Math.round(tamer.ry), key = tx + ',' + ty;
      if (key !== this.lastTile) { this.lastTile = key; if (this.tufts.has(key)) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const t = this.tufts.get(tx + dx + ',' + (ty + dy)); if (t) t.rustleUntil = now + 700; } }
    }
    for (const t of this.tufts.values()) {
      const step = now < t.rustleUntil ? 90 : 260, f = String((Math.floor(now / step) + t.phase) % 3);
      if (t.back.frame.name !== f) { t.back.setFrame(f); t.front?.setFrame(f); }
    }
  }

  /** Test hook: measures, pixel by pixel, how much front grass still overlaps a prop that is behind its row (must be 0) and how much the bake removed (shows the check can fail). */
  private check(): { tiles: number; tilesWithBehindProps: number; erasedByBake: number; removedPixels: number; overlapPixels: number; probed: number; opaque: number } {
    let removed = 0, overlap = 0, withBehind = 0, erased = 0, probed = 0, opaque = 0;
    for (const t of this.tufts.values()) {
      if (!t.canvas || !t.pre || !t.behind.length) continue; withBehind++;
      const post = t.canvas.getContext('2d')!.getImageData(0, 0, 3 * T, CELL_H), left = t.x * T, top = (t.y + 1) * T - CELL_H;
      for (let i = 3; i < post.data.length; i += 4) if (t.pre.data[i]! > 24 && post.data[i]! <= 24) erased++;
      for (const im of t.behind) {
        const tl = im.getTopLeft(), kx = im.frame.cutWidth / im.displayWidth, ky = im.frame.cutHeight / im.displayHeight;
        for (let py = 0; py < CELL_H; py += 2) for (let px = 0; px < T; px += 2) {
          const wx = left + px, wy = top + py, fx = Math.floor((im.flipX ? tl.x + im.displayWidth - wx : wx - tl.x) * kx), fy = Math.floor((wy - tl.y) * ky);
          if (fx < 0 || fy < 0 || fx >= im.frame.cutWidth || fy >= im.frame.cutHeight) continue;
          probed++;
          if (this.scene.textures.getPixelAlpha(fx, fy, im.texture.key, im.frame.name === '__BASE' ? undefined : im.frame.name) < 200) continue;   // opaque prop pixel
          opaque++;
          const i = (py * 3 * T + px) * 4 + 3;
          if (t.pre.data[i]! > 24) removed++;
          if (post.data[i]! > 24) overlap++;
        }
      }
    }
    return { tiles: this.tufts.size, tilesWithBehindProps: withBehind, erasedByBake: erased, removedPixels: removed, overlapPixels: overlap, probed, opaque };
  }
}
