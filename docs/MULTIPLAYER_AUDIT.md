# Multiplayer / MMO audit (director order: "audit the existing project's actual multiplayer scope; do not invent functionality or silently remove approved requirements")
> Status: written for ENG's earlier stand-alone client; the integrated app has the same wire contract. Re-confirm per release.

Sources audited: GDD v2 §0/§2.2/§13/§8.12/§15 milestones (Hiraya Wildlands repo, pinned commit in `backend.lock`), `server/apps/realtime/src/protocol.ts`, `server/apps/realtime/src/*`, `server/apps/api/src/app.ts`, the Godot client's networking code, and the live server (tests below).

## What the approved documents say
| Requirement | Status in the GDD | Where |
|---|---|---|
| "Shared world: players see and meet other Tamers while exploring" | **CA** (client-approved concept), design TBD | §13 |
| PvP arenas, boss raids, marketplace, chat/social | **CA/TBD** (Q-M1 PvP rules, Q-M2 marketplace, Q-M3 chat open questions) | §13, §19 |
| PvP synchronization | **P** (proposed) | §8.12 |
| **Vertical Slice VS-1** (the current target) | "runs against a real server instance (**one player at a time is enough**)" | §2.2 |
| M3 "Multiplayer foundation: shared-world presence, zones, 10–20 CCU test on Vultr" | **Later milestone**, after VS-1/M1/M2 | §15 |

## What the existing server actually implements
Realtime protocol (client→server): `auth`, `battle_resume`, `battle_command`, `battle_open`, `battle_confirm`, `battle_cancel`, `world_resume`, `move_step`, `npc_interact`, `poi_interact`. Server→client: `auth_ok`, `battle_*`, `world_state`, `move_ok/reject`, `encounter_start`, `error`.
* One live connection per account (a second login closes the first with **4001**), server-validated movement (adjacency, ≤4 steps/s, NPC tiles block), server-rolled encounters, per-account battles, reconnect/resume of world and battle.
* **There is no presence channel, no other-player data in `world_state`, no chat, no PvP, no trade, no shared encounters.**

## Conclusion
The approved scope that exists today is **server-authoritative, one-player-per-session online play with session recovery** (VS-1). The shared-world/PvP/raid/marketplace/chat features are client-approved *concepts* whose design and server support are scheduled for M3+ and are not defined. They cannot be implemented in the client without inventing server protocol and game rules, which the order forbids. **Nothing approved was removed**: the Godot client had none of it either.

## What the Phaser client implements for MMO (all tested against the real server)
| Capability | Implementation | Test |
|---|---|---|
| Authenticated realtime channel | `auth` first message, token from the in-memory access token | `tests/integration/backend.test.ts`, E2E journey |
| Reconnection / network recovery | backoff 1-2-4-8-15 s, `world_resume` + `battle_resume` after reconnect, "Reconnecting…" banner | integration (terminate socket) + E2E (`account.test.ts` "dropped connection") |
| Command retry safety | unanswered battle command resent byte-identical (same seq) → server idempotency; refused commands never retried | `tests/realtime.test.ts` |
| Session replacement | 4001 is final → login screen with a notice; one live session per account | integration + E2E ("second browser replaces the first") |
| Client-trust boundary | the client never decides position, damage, capture, rewards; server rejects teleports, bursts, foreign battles, foreign units, stale seq | `tests/integration/security_scope.test.ts` |
| Isolation of simultaneous players | two accounts online at once: each snapshot contains only its own data; one player's moves produce no message to the other | same file |
| All three habitats of region_ph_01 (forest, river/lake, cave) | encounters verified per habitat | `tests/integration/world_content.test.ts` |

## Gaps to decide (director/DES; not blockers for the migration)
1. When M3 starts, the server needs a presence protocol (message list, interest management, rate limits) and the client then adds other-Tamer rendering; the world scene already separates `setNpcs` rendering from the Tamer so adding remote Tamers is additive.
2. Server finding (see SECURITY.md S-1): the battle `view` sent to clients contains the RNG state. Needs a server-side fix before any PvP/ranking.
