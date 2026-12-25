# Plaza furnishings: collision rectangle PROPOSAL (ART to DES)

Nothing here is integrated or solid. These solid props (stalls, cafe sets, notice board, planters) stand on tiles that are walkable today, so each needs a Director-approved rectangle before it can be placed. Positions are the ART mockup placements from `art/first-world-production` (`PLAZA=1`); DES may move any of them. Rule used: footprint = the prop's feet only, width `ceil(0.75 x sprite width / 64)` tiles centred on the anchor tile, depth one tile row (the anchor row); canopies, awnings and umbrellas draw above and are not collision. Sprites are bottom-centre anchored at (tx*64+32, ty*64+58).

| Prop | Sprite px | Anchor tile | Rect [x,y,w,h] (region `blocked` format) | Covers |
|---|---|---|---|---|
| `pl_notice_board` | 129x139 | (37,51) | [37,51,2,1] | tiles x37-38, row 51 |
| `pl_stall_teal` | 200x157 | (40,52) | [39,52,3,1] | tiles x39-41, row 52 |
| `pl_stall_orange` | 205x157 | (53,52) | [52,52,3,1] | tiles x52-54, row 52 |
| `pl_cafe_cream` | 141x153 | (38,54) | [38,54,2,1] | tiles x38-39, row 54 |
| `pl_cafe_teal` | 143x153 | (36,53) | [36,53,2,1] | tiles x36-37, row 53 |
| `pl_planter_flowerbox` | 110x75 | (43,51) | [43,51,2,1] | tiles x43-44, row 51 |
| `pl_planter_flowerbox` | 110x75 | (49,51) | [49,51,2,1] | tiles x49-50, row 51 |

Non-solid (no rectangle): medallion (46,52), rosettes (42,50) and (50,50), inlay strips and cobble edges (decals).

DES to check before any placement: the 2-tile corridors and the door approach stay open, no NPC, discovery point, spawn (48,51) or door (45,50) is covered or cut off, reachability is unchanged (art_layer_check.py with the rectangles added). Final rectangles require Director approval.
