// Wire types of the Hiraya server (server/apps/realtime/src/protocol.ts and packages/core combat types), client side.
// The client only SENDS commands and RENDERS what the server answers. Nothing here decides an outcome.
export type RowName = "front" | "mid" | "back";
export const ROWS: readonly RowName[] = ["front", "mid", "back"];
export type Side = "player" | "enemy";

export type Command =
  | { type: "card"; seq: number; uid: string; cardId: string; target?: string }
  | { type: "wait"; seq: number; uid: string }
  | { type: "end_turn"; seq: number; uid: string }   // combo test battles only
  | { type: "switch"; seq: number; uid: string; reserveUid: string }
  | { type: "reposition"; seq: number; uid: string; toRow: RowName }
  | { type: "capsule"; seq: number; uid: string; target: string }
  | { type: "flee"; seq: number; uid: string };

export type LegalAction =
  | { type: "card"; cardId: string; targets: string[] | "auto" }
  | { type: "wait" }
  | { type: "end_turn" }
  | { type: "switch"; reserve: string[] }
  | { type: "reposition"; toRows: RowName[] }
  | { type: "capsule"; targets: string[] }
  | { type: "flee" };

export interface StatusInstance { remaining: number; fresh: boolean }
export interface Unit {
  uid: string; side: Side; speciesId: string; element: string; level: number;
  maxHp: number; hp: number; atk: number; def: number; spd: number; maxAp: number; ap: number;
  cards: string[]; cooldowns: Record<string, number>; statuses: Record<string, StatusInstance>;
  defending: boolean; fainted: boolean; ref: string | null;
  /** combo test battles only: the cards this Beast has played in its current turn */
  usedList?: string[];
}
export type Rows = Record<RowName, string | null>;
export interface BattleResult {
  outcome: "victory" | "defeat" | "fled" | "captured" | "draw";
  rewards: { totalExp: number; expEach: number; recipients: string[]; shares?: Array<{ uid: string; exp: number }> } | null;
  captured: { uid: string; speciesId: string; level: number; hp: number } | null;
}
export interface BattleState {
  kind: "wild" | "npc" | "pvp"; seq: number; round: number;
  units: Record<string, Unit>; rows: Record<Side, Rows>; party: Record<Side, string[]>;
  order: string[]; orderIndex: number; current: string | null; capsules: number; collectionFull: boolean; result: BattleResult | null;
  /** opt-in TEST rules of this battle (absent in every normal battle) */
  rules?: "combo_p1";
}
export interface SetupInfo {
  encounterId: string; kind: string; habitat: string | null; npcId: string | null;
  enemy: Array<{ uid: string; speciesId: string; level: number }>;
  formation: { positions: Rows; reserve: string[] };
  corrections: Array<{ position: RowName; was: string; now: string | null }>;
}
export interface BattleView {
  id: string; kind: string; status: "setup" | "active" | "ended"; phase: "pending" | "setup" | null; seq: number;
  state: BattleState; legal: LegalAction[]; result: BattleResult | null; setup?: SetupInfo;
  /** combo test battles only: the cost and cooldown each card has in this battle */
  cardRules?: Record<string, { cost: number; cooldown: number }>;
}

export type BattleEvent =
  | { type: "round_start"; round: number; order: string[] }
  | { type: "replacement"; uid: string; side: Side; row: RowName }
  | { type: "turn_start"; uid: string }
  | { type: "ap_regen"; uid: string; ap: number }
  | { type: "dot"; uid: string; status: string; damage: number; hp: number }
  | { type: "turn_skipped"; uid: string; status: string }
  | { type: "card_used"; uid: string; cardId: string; cost: number }
  | { type: "damage"; uid: string; source: string; amount: number; hp: number; elementMod: number; variance: number; guarded: boolean; defending: boolean }
  | { type: "heal"; uid: string; amount: number; hp: number }
  | { type: "status_applied"; uid: string; status: string; remaining: number }
  | { type: "status_expired"; uid: string; status: string }
  | { type: "defend"; uid: string }
  | { type: "wait"; uid: string; ap: number }
  | { type: "end_turn"; uid: string; ap: number }
  | { type: "switch"; out: string; in: string; row: RowName }
  | { type: "reposition"; uid: string; from: RowName; to: RowName; swappedWith: string | null }
  | { type: "faint"; uid: string }
  | { type: "capture_attempt"; uid: string; target: string; chance: number; roll: number; success: boolean }
  | { type: "flee_attempt"; uid: string; roll: number; success: boolean }
  | { type: "battle_end"; result: BattleResult };

export interface WorldNpc { id: string; x: number; y: number; facing: string; available: boolean; reason?: string; retryAtMs?: number }
export interface WorldPoi { id: string; x: number; y: number; available: boolean; reason?: string; retryAtMs?: number }
export interface WorldSnapshot { regionId: string; x: number; y: number; serverTimeMs: number; npcs: WorldNpc[]; pois: WorldPoi[] }

export type ClientMessage =
  | { type: "auth"; token: string }
  | { type: "battle_resume"; ref?: string }
  | { type: "battle_command"; ref?: string; battleId: string; command: Command }
  | { type: "battle_confirm"; ref?: string; battleId: string; formation?: Partial<Record<RowName, string | null>> }
  | { type: "battle_open"; ref?: string; battleId: string }
  | { type: "battle_cancel"; ref?: string; battleId: string }
  | { type: "world_resume"; ref?: string }
  | { type: "move_step"; ref?: string; x: number; y: number }
  | { type: "npc_interact"; ref?: string; npcId: string }
  | { type: "poi_interact"; ref?: string; poiId: string };

export type EncounterStart =
  | { type: "encounter_start"; ref?: string | null; source: "habitat"; x: number; y: number; habitat: string; cue: string; wild: unknown; battleId: string; view: BattleView; events: BattleEvent[] }
  | { type: "encounter_start"; ref?: string | null; source: "npc_sight" | "npc"; npcId: string; x?: number; y?: number; battleId: string; view: BattleView; events: BattleEvent[] }
  | { type: "encounter_start"; ref?: string | null; source: "poi"; poiId: string; wild: unknown; battleId: string; view: BattleView; events: BattleEvent[] };

export type ServerMessage =
  | { type: "auth_ok"; accountId: string }
  | { type: "battle_none"; ref?: string | null }
  | { type: "battle_state"; ref?: string | null; view: BattleView }
  | { type: "battle_events"; ref?: string | null; battleId: string; events: BattleEvent[]; view: BattleView }
  | { type: "battle_opened"; ref?: string | null; battleId: string; view: BattleView }
  | { type: "battle_cancelled"; ref?: string | null; battleId: string; persisted: boolean }
  | ({ type: "world_state"; ref?: string | null } & WorldSnapshot)
  | { type: "move_ok"; ref?: string | null; x: number; y: number }
  | { type: "move_reject"; ref?: string | null; reason: string; x: number; y: number }
  | EncounterStart
  | { type: "error"; ref?: string | null; code: string; message: string };

export interface ApiResult<T = unknown> { ok: boolean; status: number; data: T | null; code: string; message: string; field: string }
export interface Beast {
  id: string; speciesId: string; state: string; level: number; exp: number; hp: number; maxHp: number; nickname: string | null; obtainedVia: string;
  equippedCards: string[]; unlockedCards: string[]; expToNext: number; tamingPriceCentavos: number | null; name: string; element: string; rarity: string;
  atk: number; def: number; spd: number; apMax: number; recovering: boolean; ready: boolean;
}
export interface FormationView {
  positions: Record<RowName, string | null>; reserve: string[]; corrections: Array<{ position: RowName; was: string; now: string | null }>; version: number; saved: boolean; locked: boolean;
  beasts: Array<{ id: string; speciesId: string; level: number; hp: number; ready: boolean }>;
}
export interface RecoveryCenter {
  beasts: Array<{ beastId: string; speciesId: string; level: number; hp: number; maxHp: number; state: string; secondsLeft: number | null }>;
  items: Array<{ itemId: string; name: string; qty: number; healPercent: number; priceBc: number | null }>; bc: number; times: { damagedSeconds: number; faintedSeconds: number };
}
export interface Wallet { bc: number; be: { availableMicro: number; holdMicro: number }; bcActivity: unknown[]; beActivity: unknown[] }
