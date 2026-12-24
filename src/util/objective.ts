// One line of guidance chosen only from what the server already told the client (DES ui.objective.*, PROPOSED). The client invents no rule.
const SCOUT = "npc_ph_01", WARDEN = "npc_ph_04", HOLLOW = "poi_ph_02", TEAM = 3, WARDEN_HINT_LEVEL = 7;
export const TEXT = {
  start: "Head to the forest north-west of town. Wild Beasts live there.", win_battles: "Win battles in the forest to grow stronger.",
  capture: "Weaken a wild Beast, then use an Essence Capsule to capture it.", tame: "Tame your captured Beast to bring it into your party.",
  scout: "The Trail Scout watches the road on the west side of town. Show you can handle a real Tamer.",
  warden: "Challenge the Gate Warden on the cave road, north of town. Beasts around Level 7 do best.",
  gate_open: "The gate is open. Explore the cave and find Glimmer Hollow.", done: "You found Glimmer Hollow. That is the end of this region for now.",
} as const;
interface Lite { id: string; available?: boolean; reason?: string }
const reason = (list: Lite[], id: string): string => { const o = list.find((x) => x.id === id); return !o ? "" : o.available ? "" : (o.reason ?? "unavailable"); };
export function objectiveKey(beasts: { state: string; level: number }[], npcs: Lite[], pois: Lite[]): keyof typeof TEXT {
  if (reason(pois, HOLLOW) === "done") return "done";
  if (reason(npcs, WARDEN) === "done") return "gate_open";
  const levels: number[] = [];
  for (const b of beasts) { if (b.state === "captured") return "tame"; if (b.state === "tamed") levels.push(b.level); }
  if (beasts.length < TEAM) return beasts.length <= 1 && (levels.length === 0 || Math.max(...levels) < 2) ? "start" : "capture";
  levels.sort((a, b) => b - a);
  if (levels.length < TEAM || levels[TEAM - 1]! < WARDEN_HINT_LEVEL) return "win_battles";
  const s = reason(npcs, SCOUT); return s !== "done" && s !== "cooldown" ? "scout" : "warden";
}
export const objectiveText = (b: Parameters<typeof objectiveKey>[0], n: Lite[], p: Lite[]): string => TEXT[objectiveKey(b, n, p)];
