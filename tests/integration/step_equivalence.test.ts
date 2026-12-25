// DES: the client's step prediction (src/world/region.ts checkStep, the code that ENG's continuous walking relies on) must give the SAME answer as the pinned server's core rule for
// every tile and direction, with the gate closed and open and with NPC tiles occupied. If this fails the client would predict steps the server refuses or refuse steps the server allows.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { checkStep as serverCheck } from "../../.backend/server/packages/core/src/encounter/rules.ts";
import { checkStep as clientCheck, parseRegion } from "../../src/world/region";

const raw = JSON.parse(readFileSync(".backend/data/regions/region_ph_01.json", "utf8"));
const clientRegion = parseRegion(JSON.parse(readFileSync("public/data/regions/region_ph_01.json", "utf8")));
const [W, H] = raw.size as [number, number];
const GATE = "flag_ph_warden_defeated";
const NPCS = [{ x: 28, y: 51 }, { x: 68, y: 55 }, { x: 52, y: 30 }, { x: 47, y: 26 }];
const DIRS: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const inRect = (r: number[], x: number, y: number): boolean => x >= r[0]! && x < r[0]! + r[2]! && y >= r[1]! && y < r[1]! + r[3]!;

describe("client step prediction equals the server rule", () => {
  for (const [label, flags, occ] of [["gate closed, no NPC tiles", new Set<string>(), []], ["gate open, no NPC tiles", new Set([GATE]), []], ["gate closed, NPCs occupying", new Set<string>(), NPCS], ["gate open, NPCs occupying", new Set([GATE]), NPCS]] as const) {
    it(`every tile, 4 directions, plus the border and non-adjacent jumps: ${label}`, () => {
      let n = 0;
      for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) {
        for (const [dx, dy] of [...DIRS, [2, 0], [1, 1], [0, 0], [0, -3]] as Array<[number, number]>) {
          const from = { x, y }, to = { x: x + dx, y: y + dy };
          const s = serverCheck(raw, from, to, flags, occ), c = clientCheck(clientRegion, from, to, flags, occ);
          expect(c, `${x},${y} -> ${to.x},${to.y}`).toBe(s.ok ? null : s.reason); n++;
        }
      }
      expect(n).toBe((W + 2) * (H + 2) * 8);
    });
  }
  it("a client-accepted step never lands inside a blocked rectangle, a closed gate, an NPC tile or outside the map (independent check on the raw rectangles)", () => {
    let accepted = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const [dx, dy] of DIRS) {
      const to = { x: x + dx, y: y + dy };
      if (clientCheck(clientRegion, { x, y }, to, new Set(), NPCS) !== null) continue;
      accepted++;
      expect(to.x >= 0 && to.y >= 0 && to.x < W && to.y < H, "inside the map").toBe(true);
      expect(raw.blocked.some((r: number[]) => inRect(r, to.x, to.y)), `blocked ${to.x},${to.y}`).toBe(false);
      expect(raw.gates.some((g: { rect: number[] }) => inRect(g.rect, to.x, to.y)), `gate ${to.x},${to.y}`).toBe(false);
      expect(NPCS.some((o) => o.x === to.x && o.y === to.y), "npc").toBe(false);
    }
    expect(accepted).toBeGreaterThan(5000);
  });
});
