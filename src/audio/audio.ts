// PH_ audio player (Hiraya - Audio), for ENG to integrate. Plain Web Audio, no Phaser dependency.
// Rule (Director, 2026-12-27): when a slot has more than one track, one is picked at random each time the slot starts.

/** Each entry: [file name without extension, exact loop length in seconds]. Add a variant by adding an entry. */
type Loop = readonly [file: string, seconds: number];

export const MUSIC = {
  login: [['PH_mus_plaza', 34.2857]],
  plaza: [['PH_mus_plaza', 34.2857]],
  forest: [['PH_mus_wilds', 30.9677]],
  river: [['PH_mus_wilds', 30.9677]],
  cave: [['PH_mus_cave', 24]],
  battle: [['PH_mus_battle_a', 22.069], ['PH_mus_battle_b', 20.6452]],
} satisfies Record<string, Loop[]>;

export const AMBIENCE = {
  plaza: [['PH_amb_plaza', 24]],
  forest: [['PH_amb_forest', 24]],
  river: [['PH_amb_water', 20]],
  cave: [['PH_amb_cave', 24]],
} satisfies Record<string, Loop[]>;

export const STINGS = { victory: ['PH_mus_victory'], defeat: ['PH_mus_defeat'] };

const SFX_NAMES = ['ui_click', 'ui_confirm', 'ui_cancel', 'ui_open', 'ui_close', 'toast_ok', 'toast_error', 'encounter',
  'hit_light', 'hit_heavy', 'hit_crit', 'card_play', 'guard', 'buff', 'debuff', 'heal', 'flee', 'faint',
  'capsule_throw', 'capsule_shake', 'capsule_success', 'capsule_fail', 'levelup', 'gate_open'] as const;

export type Area = keyof typeof MUSIC;
export type Sfx = (typeof SFX_NAMES)[number];
export type Surface = 'grass' | 'stone' | 'wood';
export type Volumes = { master: number; music: number; sfx: number; muted: boolean };

export function pick<T>(list: readonly T[], random: () => number = Math.random): T {
  return list[Math.min(list.length - 1, Math.floor(random() * list.length))];
}

const STORE = 'hiraya.audio';
const FADE = 1.5;
type Playing = { key: string; source: AudioBufferSourceNode; gain: GainNode };

export class GameAudio {
  volumes: Volumes = { master: 0.8, music: 0.6, sfx: 0.8, muted: false };
  private ctx?: AudioContext;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private buffers = new Map<string, Promise<AudioBuffer>>();
  private music?: Playing;
  private ambience?: Playing;
  private wanted: { music?: Area; ambience?: Area } = {};

  constructor(private base = 'assets/audio/', private preloadSfx = false) {
    try { Object.assign(this.volumes, JSON.parse(localStorage.getItem(STORE) ?? '{}')); } catch { /* keep defaults */ }
  }

  /** Call once at boot. Sound starts on the first click or key (browsers block it before that). */
  install(): void {
    const unlock = () => { void this.unlock(); };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    document.addEventListener('visibilitychange', () => { void (document.hidden ? this.ctx?.suspend() : this.ctx?.resume()); });
  }

  async unlock(): Promise<void> {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.connect(this.master);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.connect(this.master);
      this.applyVolumes();
      if (this.preloadSfx) for (const n of SFX_NAMES) void this.load(`PH_sfx_${n}`).catch(() => {});   // ENG: off for now (music only behind ?audio=test; the sound effect files are not shipped yet)
      const { music, ambience } = this.wanted;
      this.wanted = {};
      if (music) void this.playMusic(music);
      if (ambience) void this.playAmbience(ambience);
    }
    if (this.ctx.state === 'suspended' && !document.hidden) await this.ctx.resume();
  }

  setVolumes(v: Partial<Volumes>): void {
    Object.assign(this.volumes, v);
    try { localStorage.setItem(STORE, JSON.stringify(this.volumes)); } catch { /* private mode */ }
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx) return;
    this.master.gain.value = this.volumes.muted ? 0 : this.volumes.master;
    this.musicBus.gain.value = this.volumes.music;
    this.sfxBus.gain.value = this.volumes.sfx;
  }

  private load(file: string): Promise<AudioBuffer> {
    let b = this.buffers.get(file);
    if (!b) {
      b = fetch(`${this.base}${file}.m4a`)
        .then((r) => { if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`); return r.arrayBuffer(); })
        .then((data) => this.ctx!.decodeAudioData(data));
      b.catch(() => this.buffers.delete(file));
      this.buffers.set(file, b);
    }
    return b;
  }

  /** Enter an area or a battle. Calling again with the same area keeps the current track. Returns the file started. */
  playMusic(area: Area): Promise<string | undefined> { return this.swap('music', area, MUSIC[area]); }

  playAmbience(area: Area): Promise<string | undefined> {
    return this.swap('ambience', area, (AMBIENCE as Partial<Record<Area, Loop[]>>)[area]);
  }

  private async swap(channel: 'music' | 'ambience', area: Area, variants?: readonly Loop[]): Promise<string | undefined> {
    if (this.wanted[channel] === area) return;
    this.wanted[channel] = area;
    if (!this.ctx) return;                       // remembered; starts on unlock
    if (!variants) { this.fadeOut(this[channel]); this[channel] = undefined; return; }
    const [file, seconds] = pick(variants);
    if (this[channel]?.key === file) return file;
    const buffer = await this.load(file).catch(() => undefined);
    if (!buffer || this.wanted[channel] !== area) return;
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopEnd = Math.min(seconds, buffer.duration);   // skips encoder padding at the seam
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(channel === 'music' ? 1 : 0.35, ctx.currentTime + FADE);
    source.connect(gain).connect(this.musicBus);
    source.start();
    this.fadeOut(this[channel]);
    this[channel] = { key: file, source, gain };
    return file;
  }

  private fadeOut(p?: Playing): void {
    if (!p || !this.ctx) return;
    const now = this.ctx.currentTime;
    p.gain.gain.cancelScheduledValues(now);
    p.gain.gain.setValueAtTime(p.gain.gain.value, now);
    p.gain.gain.linearRampToValueAtTime(0, now + FADE);
    p.source.stop(now + FADE);
  }

  /** Battle result: stops the loops and plays the sting. The next playMusic picks again. */
  async sting(kind: keyof typeof STINGS): Promise<void> {
    this.fadeOut(this.music);
    this.fadeOut(this.ambience);
    this.music = this.ambience = undefined;
    this.wanted = {};
    await this.shot(pick(STINGS[kind]), this.musicBus, 1);
  }

  sfx(name: Sfx): Promise<void> { return this.shot(`PH_sfx_${name}`, this.sfxBus, 1); }

  /** Call on walk phase 0 and 0.5 (see docs/AUDIO_LIST.md). */
  step(surface: Surface): Promise<void> {
    return this.shot(`PH_step_${surface}_${pick([1, 2, 3, 4])}`, this.sfxBus, 0.5);
  }

  private async shot(file: string, bus: GainNode | undefined, volume: number): Promise<void> {
    if (!this.ctx || this.ctx.state !== 'running' || !bus) return;
    const buffer = await this.load(file).catch(() => undefined);
    if (!buffer) return;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(bus);
    source.start();
  }
}
