# Coverage matrix: director's required Phaser client scope → implementation → evidence
> Status: written for ENG's earlier stand-alone client; the integrated app has the same wire contract. Re-confirm per release.

Legend: ✔ implemented and tested here · ◐ implemented, limitation noted · ✘ not implemented (reason).

| Required area | State | Implementation | Evidence |
|---|---|---|---|
| Authentication / sessions | ✔ | register, login, refresh single-flight, saved session restore, sign-out, session replaced (4001) | integration `backend.test.ts`, `security_scope.test.ts`; E2E `account.test.ts` |
| World exploration / movement | ✔ | held-key stepping, one request per 260 ms, server-validated, resync | E2E journey (walk, persisted position), integration (reject teleport/burst) |
| NPC interactions | ✔ | prompts with DES reasons, NPC battle flow | E2E NPC test; `world_content.test.ts` (4 NPCs) |
| All approved regions / habitats | ◐ | region_ph_01 (the only region in data): forest, river/lake, cave habitats | `world_content.test.ts`; backdrop for river/cave reuses forest (limitation 4) |
| Beast collection / party | ✔ | Collection, add to party, demo taming (server switch), Formation editor | E2E systems test |
| Encounters / battles | ✔ | habitat/NPC/POI encounters, pre-battle confirmation, server-rendered battle, 40-round cap `draw` text | E2E journey, integration |
| Capture / taming | ✔ | capsule action from `legal[]`, captured state, demo tame | E2E systems (captured → tamed in DB) |
| Combat cards / formation | ◐ | cards used from `legal[]`; formation Front/Mid/Back + reserve, versioned save, stale refused; card equip UI not in approved scope (read-only) | E2E systems; limitation 3 |
| Progression / rewards | ✔ | result lines from server rewards + before/after Beast diff (EXP, levels, learned cards) | unit `logic.test.ts`; E2E |
| Inventory / recovery | ✔ | Tamer Center recover/recover-all/Healing Potion, server timers | E2E (center opens, API checked) |
| Quests / discovery | ◐ | objective ladder; POI interaction (Glimmer Hollow locked until Warden). No quest system exists in VS-1 data | `world_content.test.ts` |
| Economy / settlement | ◐ | all settlement is server-side and rendered; no payments/BE/candy purchase UI (flags off by rule) | — |
| MMO functionality / multiplayer sync | ◐ | transport robustness + isolation + session replacement. **Presence/PvP/chat do not exist in the approved scope/server** | MULTIPLAYER_AUDIT.md, tests |
| Browser + mobile-browser operation | ◐ | Chromium desktop + mobile emulation tested; others untested | BROWSER_COMPATIBILITY.md |
