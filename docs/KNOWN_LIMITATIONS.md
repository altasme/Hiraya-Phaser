# Known limitations (honest list; nothing below is marked complete)

## Scope gaps decided by the approved documents
1. **No shared-world presence, PvP, chat, trading or raids.** The server has none and the GDD marks them CA/TBD for M3+. See MULTIPLAYER_AUDIT.md. Not removed, not invented.
2. **Payments, Beast Candy purchase, harvest/BE, withdrawals, referral payouts, blockchain**: not implemented in the client; server flags are off. (Referral: no client or API surface exists. The Godot repo has an unwired `harvest_screen.gd` and `device_hub.gd`, not reachable from the VS-1 world; not ported, as harvest/BE is behind the server flags.)
3. **Beast cards**: shown read-only (equipped/unlocked), as in the Godot client. The server has `PUT /beasts/:id/cards` and the client wraps it (`Api.equipCards`), but no approved UI exists to port.
4. **Battle backgrounds**: only the forest backdrop exists (ART Tier 0); river/lake and cave encounters use it too. ART item.

## Art / presentation
5. **ART's painted Town v2 ground shader is not ported.** The Godot client composes the town ground with a custom shader (paver/grass blend, road auto-tiling, edge-scatter overlays). The Phaser world draws ART's placeholder ground tiles + overlays + props, and ART's painted building, sign, lamps, glow, overhead band and decals' sort order. Visually the town ground differs (dark placeholder "stone" patches are tiles from the placeholder atlas). **Needs ART visual acceptance and, if wanted, a baked ground texture exported by ART** (a `TownArtLayer` replacement is a drop-in: `buildWorld` already separates ground, props and painted pieces).
6. Battle visuals are functional (sprites, HP bars, damage/heal flash, log); the Godot client's VFX sequencer (frozen fixture `vfx_sequence.json`, particle textures) is **not ported**. The textures are synced (`assets/vfx/`) for ART/ENG follow-up.
7. No audio (the Godot client had none in VS-1).

## Verification gaps
8. **Only Chromium was tested** (desktop + mobile emulation). Firefox, Safari, iOS, real Android (Redmi 14C gate), real GPUs untested; no claim made.
9. Frame rate unknown on real hardware (software-GL numbers only).
10. `.github/workflows/ci.yml` is written but **has never run on GitHub**; needs `BACKEND_TOKEN`.
11. Human playtest, independent DES/ART review: not done (gates owned by the director).

## Server findings (owner: Hiraya Wildlands repo)
12. **S-1**: battle view leaks RNG state to clients (SECURITY.md). Open.

## Technical debt
13. Backend pinning means a backend change needs a deliberate `backend.lock` bump + integration run.
14. Formation edit in pre-battle is tap-to-place (no drag and drop).
15. Collection paginates 6 Beasts per page; no sorting/filtering.
