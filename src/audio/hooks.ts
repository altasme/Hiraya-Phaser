// Music integration (ENG), behind ?audio=test only. Uses Hiraya - Audio's player (audio.ts, claude/admiring-ritchie-m5h5qi @14cfdde): music, ambience beds and the victory/defeat stings;
// Sound effects and footsteps are set C (Director: "use C", audio.ts @908d088). Director rule: when a slot has two tracks, one is picked at random each time the slot starts (audio.ts MUSIC.battle).
// The player starts on the first tap or key (browsers block sound before that) and suspends while the tab is hidden. Volumes and mute are saved on this device.
import { TEST_TOOLS } from '../test_tools';
import { GameAudio, type Area, type Sfx } from './audio';

export const AUDIO_TEST: boolean = TEST_TOOLS && typeof location !== 'undefined' && new URLSearchParams(location.search).get('audio') !== 'off';   // DEFAULT ON in the test build (Director: apply to all testers); ?audio=off = silent. Production builds (no TEST_TOOLS) stay silent.
let audio: GameAudio | null = null;
let area: Area = 'plaza', inBattle = false;
const base = (): string => (import.meta.env.BASE_URL ?? '/') + 'assets/audio/';

/** Call once at boot. Does nothing without ?audio=test. */
export function initAudio(): void {
  if (!AUDIO_TEST || audio) return;
  audio = new GameAudio(base()); audio.install();
  window.addEventListener('keydown', (e) => { if (e.key === 'm' || e.key === 'M') { if ((e.target as HTMLElement | null)?.tagName === 'INPUT') return; toggleMute(); } });
  (window as unknown as { __hirayaAudio?: unknown }).__hirayaAudio = { state: () => ({ area, inBattle, volumes: { ...audio!.volumes } }), audio };   // test hook
}
export const audioOn = (): boolean => !!audio;
/** Habitat id (or null) -> the music area. */
export function areaOfHabitat(hab: string | null | undefined): Area { return hab === 'hab_dense_forest' ? 'forest' : hab === 'hab_river_lake' ? 'river' : hab === 'hab_cave' ? 'cave' : 'plaza'; }
/** Sign-in, register, Tamer creation and starter choice. */
export function menuMusic(): void { if (!audio) return; inBattle = false; void audio.playMusic('login'); void audio.playAmbience('login'); }
/** The world: call whenever the habitat under the Tamer is known; changing area crossfades, the same area does nothing. */
export function worldMusic(hab: string | null | undefined): void { area = areaOfHabitat(hab); if (!audio || inBattle) return; void audio.playMusic(area); void audio.playAmbience(area); }
export function battleMusic(): void { if (!audio) return; inBattle = true; void audio.playMusic('battle'); void audio.playAmbience('battle'); }
/** Victory or defeat plays a sting; any other outcome (fled, captured, draw) keeps the battle track until the world resumes. */
export function battleResult(outcome: string): void { if (audio && (outcome === 'victory' || outcome === 'defeat')) void audio.sting(outcome); }
export function worldResumed(): void { inBattle = false; if (audio) { void audio.playMusic(area); void audio.playAmbience(area); } }
/** One sound effect (ui_*, toast_*, encounter, card_play, hit_*, heal, buff, debuff, guard, faint, flee, capsule_*, levelup, gate_open). No-op without ?audio=test. */
export function sfx(name: Sfx): void { if (audio) void audio.sfx(name); }
/** Footstep. Surface: no tile-to-surface table exists yet, so the cave is stone and everything else grass (ENG assumption, logged). */
export function footstep(): void { if (audio) void audio.step(area === 'cave' ? 'stone' : 'grass'); }
export function volumes(): { master: number; music: number; sfx: number; muted: boolean } | null { return audio ? { ...audio.volumes } : null; }
export function setVolumes(v: Partial<{ master: number; music: number; sfx: number; muted: boolean }>): void { audio?.setVolumes(v); }
export function toggleMute(): void { if (audio) audio.setVolumes({ muted: !audio.volumes.muted }); }
