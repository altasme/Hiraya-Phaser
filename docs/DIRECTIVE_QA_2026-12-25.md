# QA lead directive, 2026-12-25 (UTC)

Issued by the QA lead session on the Director's instruction: "Issue a directive to all department to fix code defects 1-4. Then, issue the directive to fill the gaps for other works to be done."
Base: `recovery/vs1-integrated` @ `c93b7fa`. Evidence and full list: `docs/QA_LEAD_REPORT.md` on `claude/sleepy-johnson-94tfy2` (written against `2f8e7dd`).
Your current Director orders are not cancelled. Finish the step in hand, then take Part A before Part B. If an order here conflicts with one the Director gave you directly, his wins: say so.

## Part A: code defects (first)
| # | Owner | Support | Defect | Done when |
|---|---|---|---|---|
| A1 | DES | ENG | Win screen omits "gained N EXP". Likely cause: `src/ui/UIScene.ts` `prepareResult` looks up `v.state.units[uid].ref`, which appears to be null for player units; the server uses the Beast id as the player unit's uid (`server/packages/collection/src/service.ts`). Found by reading code, not by a failing test | A test fails first, then passes; every recipient has an EXP line, level-ups too |
| A2 | ART | DES | Sign-in: "Create an account" button crosses the panel edge; input fields sit right of centre (`s_login`) | Inside and centred at 1280x720, 844x390 and 820x360; check the register screen too |
| A3 | ENG | DES | Battle end: header round and the banner under it disagree ("Round 1" over "Round 2") or repeat the same number | One correct round label at battle end |
| A4 | ENG | ART | Small black square at the top left of the world HUD (cause not investigated) | Gone, cause named in the commit |

- A1 (DES) and A2 (ART, moved there on 2026-12-25: already redesigning login) both touch `UIScene.ts`: coordinate before merging.
- ART: visual sign-off on A4.
- Each fix: own commit, before/after screenshot, typecheck, unit, integration and journey all green.

## Part B: gaps (after Part A)
| # | Owner | Support | Work | Done when |
|---|---|---|---|---|
| B1 | ART | ENG | Painted Tamer (4 directions, idle, walk) and 4 NPCs, replacing the placeholder figures | No placeholder person in game |
| B2 | ART | ENG | Cave and river battle backdrops | Each habitat battles on its own backdrop |
| B3 | ART | ENG | Water repeats as a visible grid; hard vertical seam in the cave floor | Not visible in runtime captures |
| B4 | DES | ART | Audio list: music per area and the sounds for hit, capture, level-up and UI, with source and licence for each | Director has approved the list |
| B5 | ENG | DES | Audio playback with volume and mute | Approved sounds play; mute persists after reload |
| B6 | DES | ENG | Battle clarity: make the acting Beast obvious and show turn order | 3 new players can say whose turn it is |
| B7 | DES + ENG | ART | Phone: D-pad at least 48 px; "Buy Potion" disabled with a reason when BC is too low (re-check, last seen on `c4ff40b`) | Screenshots at 820x360; Redmi 14C check when available |

No image or audio credits and no paid service without the Director's approval. No rule or data value changes without it either.

## Report back
Reply in your department handoff with: item, branch, commit, what was verified, what was not. "Done" means on `recovery/vs1-integrated` and checked. Deploying to the live test site is a separate decision for the Director.
