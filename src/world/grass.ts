// Tall grass and river reeds (ART grass v3 / reeds v1 @6e22ed3, DES full-zone cover docs/design/{grass,reed}_patches_v2.json). Purely visual: no collision, no server data, no rules.
// BACK tufts lie flat on the ground (under the Tamer and under everything y-sorted). FRONT tufts are drawn over the Tamer (to the neck) and ALWAYS UNDER trees/bushes/props (Director rule):
// a front tuft whose row has props standing BEHIND it is baked once, when it comes into view, with those props erased out of it (destination-out), so grass never overlays a trunk or canopy.
// Full-zone cover is ~1,000 tiles, so nothing is built up front: tiles are created when they come near the camera and destroyed when they leave (a baked strip is 150 KB), baking is budgeted per frame,
// a family's images load only when the Tamer is near its zone, and tiles within reach of an NPC or discovery point are left bare so those stay visible.
// Far from the Tamer a tile is ONE image (back and front flattened together, drawn on the ground under everything: nothing there can cover the Tamer, so no occlusion bake is needed); only the few tiles around the Tamer are split into back + baked front.
// Sway: 3 frames per tile, slow; a faster rustle on the tile the Tamer enters and its 4 neighbours. Test hooks window.__grass / window.__reeds measure the overlap pixel by pixel.
import Phaser from 'phaser';

const T = 64, CELL_H = 204, BAKES_PER_FRAME = 2, NEAR = 3, KEEP = 6, LOAD_DIST = 16;
/** Which patch family: ART grass v3 on the forest layout, ART reeds v1 on the river layout (same cells, rules and occlusion). */
export type Family = 'grass' | 'reeds';
interface PatchFile { patches: Array<{ id: string; tiles: Array<[number, number]> }> }
interface Cell { x: number; y: number; v: number; m: number }
interface Live { cell: Cell; back: Phaser.GameObjects.Image; front: Phaser.GameObjects.Image | null; frontKey: string; baked: boolean; near: boolean; phase: number; rustleUntil: number; side: number }
type Occluder = Phaser.GameObjects.Image;
export interface Avoid { npcs: Array<{ x: number; y: number }>; pois: Array<{ x: number; y: number }>; extra: Array<[number, number, number, number]> }

export class TallGrass {
  private cells = new Map<string, Cell>();
  private live = new Map<string, Live>();
  private queue: Live[] = [];
  /** Low-frame-rate guard (QA, phones): if the game stays under 24 fps for 4 s (after an 8 s warm-up) the sway and rustle stop for the rest of the session; the grass keeps its look, only the animation goes. Shared by grass and reeds. ?grasscalm=1 forces it. */
  static calm = typeof location !== 'undefined' && new URLSearchParams(location.search).get('grasscalm') === '1';
  private t0 = -1; private lowSince = 0;
  private ready = false; private loading = false; private lastTile = ''; private lastManage = -1e9; private lastDistCheck = -1e9;
  private fetched: Promise<void> | null = null;
  constructor(private scene: Phaser.Scene, private sorted: Occluder[], private fam: Family, private avoid: () => Avoid) {}
  private get pre(): string { return this.fam === 'grass' ? 'grass' : 'reed'; }
  private img(v: number, m: number, l: 'back' | 'front'): string { return `assets/world/${this.fam}/v${v}_m${String(m).padStart(2, '0')}_${l}.png`; }
  private keyOf(v: number, m: number, l: 'back' | 'front'): string { return `${this.pre}_${v}_${m}_${l}`; }

  /** Fetches the patch layout (small). Images load later, when the Tamer is near. */
  start(): void { this.fetched = this.fetchLayout(); }

  private async fetchLayout(): Promise<void> {
    try {
      const r = await fetch(`assets/data/${this.pre}_patches_v2.json`); if (!r.ok) return;
      const data = (await r.json()) as PatchFile, av = this.avoid(), skip = new Set<string>();
      const mark = (x: number, y: number, rad: number): void => { for (let dx = -rad; dx <= rad; dx++) for (let dy = -rad; dy <= rad; dy++) skip.add(x + dx + ',' + (y + dy)); };
      for (const n of av.npcs) mark(n.x, n.y, 1); for (const p of av.pois) mark(p.x, p.y, 2);
      for (const [rx, ry, rw, rh] of av.extra) for (let x = rx - 1; x <= rx + rw; x++) for (let y = ry - 1; y <= ry + rh; y++) skip.add(x + ',' + y);
      const set = new Set<string>(); for (const p of data.patches) for (const [x, y] of p.tiles) if (!skip.has(x + ',' + y)) set.add(x + ',' + y);
      const mask = (x: number, y: number): number => (set.has(x + ',' + (y - 1)) ? 0 : 1) | (set.has(x + 1 + ',' + y) ? 0 : 2) | (set.has(x + ',' + (y + 1)) ? 0 : 4) | (set.has(x - 1 + ',' + y) ? 0 : 8);   // N,E,S,W bit = that side has NO neighbour (ART)
      for (const k of set) { const [x, y] = k.split(',').map(Number) as [number, number]; this.cells.set(k, { x, y, v: y % 2, m: mask(x, y) }); }
      (window as unknown as Record<string, unknown>)['__' + this.fam] = { count: () => this.cells.size, resident: () => this.live.size, baked: () => [...this.live.values()].filter((l) => l.baked).length, calm: () => TallGrass.calm, near: () => [...this.live.values()].filter((l) => l.near).length, loadAll: () => this.loadAll(), check: () => this.checkAll(), probe: (x: number, y: number) => this.probe(x, y), ready: () => this.ready, has: (x: number, y: number) => this.cells.has(x + ',' + y) };
    } catch { /* decoration only: no grass if the layout cannot be fetched */ }
  }

  private variants(): Set<string> { const need = new Set<string>(); for (const c of this.cells.values()) for (const l of ['back', 'front'] as const) need.add(`${c.v}|${c.m}|${l}`); return need; }
  private frames(key: string): void { const t = this.scene.textures.get(key); if (t.has('0')) return; for (let i = 0; i < 3; i++) t.add(String(i), 0, i * T, 0, T, CELL_H); }
  private loadAll(): Promise<void> {
    return new Promise((resolve) => {
      const sc = this.scene; let queued = 0;
      for (const n of this.variants()) { const [v, m, l] = n.split('|'); const key = this.keyOf(+v!, +m!, l as 'back' | 'front'); if (!sc.textures.exists(key)) { sc.load.image(key, this.img(+v!, +m!, l as 'back' | 'front')); queued++; } }
      const done = (): void => { for (const n of this.variants()) { const [v, m, l] = n.split('|'); const k = this.keyOf(+v!, +m!, l as 'back' | 'front'); if (sc.textures.exists(k)) this.frames(k); } this.ready = true; this.loading = false; resolve(); };
      if (queued) { sc.load.once('complete', done); sc.load.start(); } else done();
    });
  }

  /** Every frame: load when near, keep the right tiles built, bake within budget, sway, rustle. */
  update(now: number, tamer: { rx: number; ry: number } | null): void {
    if (!this.cells.size) return;
    if (!this.ready) {
      if (!this.loading && tamer && now - this.lastDistCheck > 500) {
        this.lastDistCheck = now; let near = false;
        for (const c of this.cells.values()) if (Math.abs(c.x - tamer.rx) < LOAD_DIST && Math.abs(c.y - tamer.ry) < LOAD_DIST) { near = true; break; }
        if (near) { this.loading = true; void this.loadAll(); }
      }
      return;
    }
    if (now - this.lastManage > 150) { this.lastManage = now; this.manage(tamer); }
    for (let i = 0; i < BAKES_PER_FRAME && this.queue.length; i++) { const l = this.queue.shift()!; if (this.live.get(l.cell.x + ',' + l.cell.y) === l && !l.near) this.setNear(l); }
    if (tamer) {
      const tx = Math.round(tamer.rx), ty = Math.round(tamer.ry), key = tx + ',' + ty;
      if (key !== this.lastTile && this.fam === 'reeds') {
        // Director: reeds stand still and only move when a Tamer comes close. Clumps within 2 tiles bend away from the Tamer for a moment, then settle back to rest.
        this.lastTile = key; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const l = this.live.get(tx + dx + ',' + (ty + dy)); if (l) { l.rustleUntil = now + 800; l.side = dx < 0 ? -1 : 1; } }
      } else if (key !== this.lastTile) { this.lastTile = key; if (this.cells.has(key)) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const l = this.live.get(tx + dx + ',' + (ty + dy)); if (l) l.rustleUntil = now + 700; } }
    }
    if (this.t0 < 0) this.t0 = now;
    if (!TallGrass.calm && now - this.t0 > 8000) { const fps = this.scene.game.loop.actualFps; if (fps < 24) { if (!this.lowSince) this.lowSince = now; else if (now - this.lowSince > 4000) TallGrass.calm = true; } else this.lowSince = 0; }
    for (const l of this.live.values()) {
      if (TallGrass.calm) { if (l.back.frame.name !== '0') { l.back.setFrame('0'); l.front?.setFrame('0'); } continue; }
      let f: string;
      if (this.fam === 'reeds') { const left = l.rustleUntil - now; f = left <= 0 ? '0' : left > 560 ? (l.side > 0 ? '2' : '1') : left > 320 ? (l.side > 0 ? '1' : '2') : left > 120 ? (l.side > 0 ? '2' : '1') : '0'; }   // bend away, rebound, small bend, rest
      else { const step = now < l.rustleUntil ? 90 : 260; f = String((Math.floor(now / step) + l.phase) % 3); }
      if (l.back.frame.name !== f) { l.back.setFrame(f); l.front?.setFrame(f); }
    }
  }

  /** Creates tiles that are near the camera and removes tiles that are far from it. */
  private manage(tamer: { rx: number; ry: number } | null): void {
    const wv = this.scene.cameras.main.worldView, x0 = Math.floor(wv.x / T) - NEAR, x1 = Math.ceil(wv.right / T) + NEAR, y0 = Math.floor(wv.y / T) - NEAR, y1 = Math.ceil(wv.bottom / T) + NEAR + 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = x + ',' + y, c = this.cells.get(k); if (c && !this.live.has(k)) this.create(c); }
    if (tamer) { const tx = Math.round(tamer.rx), ty = Math.round(tamer.ry); for (const l of this.live.values()) { const c = l.cell, want = Math.abs(c.x - tx) <= 1 && c.y >= ty - 2 && c.y <= ty + 3; if (want && !l.near && !this.queue.includes(l)) this.queue.push(l); else if (!want && l.near) this.setFar(l); } }
    for (const [k, l] of this.live) { const c = l.cell; if (c.x < x0 - KEEP || c.x > x1 + KEEP || c.y < y0 - KEEP || c.y > y1 + KEEP) { this.destroy(k, l); } }
  }
  private composite(c: Cell): string | null {
    const key = `${this.pre}c_${c.v}_${c.m}`; if (this.scene.textures.exists(key)) return key;
    const bk = this.keyOf(c.v, c.m, 'back'), fk = this.keyOf(c.v, c.m, 'front'); if (!this.scene.textures.exists(bk) || !this.scene.textures.exists(fk)) return null;
    const cv = document.createElement('canvas'); cv.width = 3 * T; cv.height = CELL_H; const ctx = cv.getContext('2d')!;
    ctx.drawImage(this.scene.textures.get(bk).getSourceImage() as HTMLImageElement, 0, 0); ctx.drawImage(this.scene.textures.get(fk).getSourceImage() as HTMLImageElement, 0, 0);
    this.scene.textures.addCanvas(key, cv); this.frames(key); return key;
  }
  private create(c: Cell): void {
    const sc = this.scene, ck = this.composite(c); if (!ck) return;
    const img = sc.add.image(c.x * T, (c.y + 1) * T, ck, '0').setOrigin(0, 1).setDepth(3.6);
    this.live.set(c.x + ',' + c.y, { cell: c, back: img, front: null, frontKey: this.keyOf(c.v, c.m, 'front'), baked: false, near: false, phase: (c.x * 7 + c.y * 13) % 3, rustleUntil: 0, side: 1 });
  }
  /** Near the Tamer: split into the flat back layer and a front layer (baked with the props behind its row erased, or the shared strip when nothing is behind). */
  private setNear(l: Live): void {
    const c = l.cell, fk = this.keyOf(c.v, c.m, 'front'), bk = this.keyOf(c.v, c.m, 'back'), behind = this.behind(c);
    if (behind.length) { const key = `${this.pre}f_${c.x}_${c.y}`; if (this.scene.textures.exists(key)) this.scene.textures.remove(key); this.scene.textures.addCanvas(key, this.bakeCanvas(c, fk, behind)); this.frames(key); l.frontKey = key; l.baked = true; }
    else l.frontKey = fk;
    l.back.setTexture(bk, l.back.frame.name); this.attachFront(l, l.frontKey); l.near = true;
  }
  private setFar(l: Live): void {
    const c = l.cell, ck = this.composite(c); l.front?.destroy(); l.front = null;
    if (l.baked && this.scene.textures.exists(l.frontKey)) this.scene.textures.remove(l.frontKey);
    l.baked = false; l.near = false; l.frontKey = this.keyOf(c.v, c.m, 'front'); if (ck) l.back.setTexture(ck, l.back.frame.name);
  }
  private destroy(k: string, l: Live): void { this.queue = this.queue.filter((q) => q !== l); l.back.destroy(); l.front?.destroy(); if (l.baked && this.scene.textures.exists(l.frontKey)) this.scene.textures.remove(l.frontKey); this.live.delete(k); }
  private attachFront(l: Live, key: string): void { l.front = this.scene.add.image(l.cell.x * T, (l.cell.y + 1) * T, key, '0').setOrigin(0, 1).setDepth((l.cell.y + 0.5) * T + 0.5); l.front.setFrame(l.back.frame.name); }

  private rect(c: { x: number; y: number }): Phaser.Geom.Rectangle { return new Phaser.Geom.Rectangle(c.x * T, (c.y + 1) * T - CELL_H, T, CELL_H); }
  /** Props that stand BEHIND this tile row (drawn under the Tamer there) and touch its cell. */
  private behind(c: { x: number; y: number }): Occluder[] {
    const depthRef = (c.y + 0.5) * T + 0.5, r = this.rect(c);
    return this.sorted.filter((im) => im.visible && im.depth < depthRef && Phaser.Geom.Intersects.RectangleToRectangle(r, im.getBounds()));
  }
  /** Plain canvas: the ART strip with every prop behind the row erased (2 passes so antialiased edges erase fully). */
  private bakeCanvas(c: { x: number; y: number }, frontKey: string, behind: Occluder[]): HTMLCanvasElement {
    const left = c.x * T, top = (c.y + 1) * T - CELL_H, cv = document.createElement('canvas'); cv.width = 3 * T; cv.height = CELL_H;
    const ctx = cv.getContext('2d')!; ctx.drawImage(this.scene.textures.get(frontKey).getSourceImage() as HTMLImageElement, 0, 0); ctx.globalCompositeOperation = 'destination-out';
    for (const im of behind) {
      const img = im.frame.source.image as CanvasImageSource, tl = im.getTopLeft(), sx = im.frame.cutX, sy = im.frame.cutY, sw = im.frame.cutWidth, sh = im.frame.cutHeight;
      for (let f = 0; f < 6; f++) {
        ctx.save(); ctx.translate((f % 3) * T - left, -top);
        if (im.flipX) { ctx.translate(tl.x + im.displayWidth, tl.y); ctx.scale(-1, 1); ctx.drawImage(img, sx, sy, sw, sh, 0, 0, im.displayWidth, im.displayHeight); }
        else ctx.drawImage(img, sx, sy, sw, sh, tl.x, tl.y, im.displayWidth, im.displayHeight);
        ctx.restore();
      }
    }
    return cv;
  }
  /** Pixels of the strip that touch an OPAQUE prop pixel behind the row (alpha >= 200), sampled every 2 px. `data` = the strip to test. */
  private overlap(c: { x: number; y: number }, data: Uint8ClampedArray, behind: Occluder[]): number {
    let n = 0; const left = c.x * T, top = (c.y + 1) * T - CELL_H;
    for (const im of behind) {
      const tl = im.getTopLeft(), kx = im.frame.cutWidth / im.displayWidth, ky = im.frame.cutHeight / im.displayHeight;
      for (let py = 0; py < CELL_H; py += 2) for (let px = 0; px < T; px += 2) {
        const wx = left + px, wy = top + py, fx = Math.floor((im.flipX ? tl.x + im.displayWidth - wx : wx - tl.x) * kx), fy = Math.floor((wy - tl.y) * ky);
        if (fx < 0 || fy < 0 || fx >= im.frame.cutWidth || fy >= im.frame.cutHeight) continue;
        if (this.scene.textures.getPixelAlpha(fx, fy, im.texture.key, im.frame.name === '__BASE' ? undefined : im.frame.name) < 200) continue;
        if (data[(py * 3 * T + px) * 4 + 3]! > 24) n++;
      }
    }
    return n;
  }
  private measure(c: Cell | { x: number; y: number }, frontKey: string): { behind: number; pre: number; post: number } {
    const behind = this.behind(c); if (!behind.length) return { behind: 0, pre: 0, post: 0 };
    const src = document.createElement('canvas'); src.width = 3 * T; src.height = CELL_H; const sx = src.getContext('2d')!; sx.drawImage(this.scene.textures.get(frontKey).getSourceImage() as HTMLImageElement, 0, 0);
    const pre = this.overlap(c, sx.getImageData(0, 0, 3 * T, CELL_H).data, behind), post = this.overlap(c, this.bakeCanvas(c, frontKey, behind).getContext('2d')!.getImageData(0, 0, 3 * T, CELL_H).data, behind);
    return { behind: behind.length, pre, post };
  }
  /** Test hook: every tile of the layout, baked the same way as in play: pixels that would overlap a prop behind the row (pre) and that still do after the bake (post, must be 0). Needs loadAll() first. */
  private checkAll(): { tiles: number; tilesWithBehindProps: number; preOverlapPixels: number; overlapPixels: number } {
    let withB = 0, pre = 0, post = 0;
    for (const c of this.cells.values()) { const fk = this.keyOf(c.v, c.m, 'front'); if (!this.scene.textures.exists(fk)) continue; const m = this.measure(c, fk); if (m.behind) withB++; pre += m.pre; post += m.post; }
    return { tiles: this.cells.size, tilesWithBehindProps: withB, preOverlapPixels: pre, overlapPixels: post };
  }
  /** Test hook: measure a strip at ANY tile (for a tile just south of a tree). Proves the rule can fail. */
  private probe(x: number, y: number): { pre: number; post: number; behind: number } {
    const key = [...this.scene.textures.getTextureKeys()].find((k) => k.startsWith(this.pre + '_') && k.endsWith('_front')); if (!key) return { pre: -1, post: -1, behind: 0 };
    return this.measure({ x, y }, key);
  }
}
