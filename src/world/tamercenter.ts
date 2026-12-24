// Tamer Center access from the overworld (VS-1 has exactly one, in PH_Hub). Pure, so it is unit-tested.
// The entrance tile (45, 50) is the one the demo spec names for the defeat return (documentation/design/ux/tamer_center_demo_spec.md TC-F4);
// DES owns the value and may move it into region data later. The screen itself is the existing UI 'tamercenter' screen: this only adds the way in from the world.
import { chebyshev } from './region';

export const TAMER_CENTER_ENTRANCE = { x: 45, y: 50 } as const;
/** A little more forgiving than NPC reach (1): the building is wide and the door tile is on its front edge. */
export const TAMER_CENTER_REACH = 2;

export const nearTamerCenter = (p: { x: number; y: number }): boolean => chebyshev(p, TAMER_CENTER_ENTRANCE) <= TAMER_CENTER_REACH;
