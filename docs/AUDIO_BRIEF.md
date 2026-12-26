# Briefing for Hiraya - Audio (from QA, lead), 2026-12-26

## The project
Hiraya Wildlands: a creature-collecting MMORPG (P2E) prototype for a client, in the spirit of Pokemon. The user is the Director. QA leads Art, Engineering, Design and now Audio.

## Where things are
- Client game: `altasme/Hiraya-Phaser` (Phaser 4, TypeScript, Vite). What testers play is branch `recovery/vs1-integrated`; only Engineering pushes to it.
- Server and design documents: `altasme/Hiraya-Wildlands` (GDD: `documentation/gdd/HIRAYA_WILDLANDS_GDD_v2.md`).
- Live test build: https://hiraya-vs1-testbuild.vanamaranto1.workers.dev/ (installable on phones, landscape). If it says "Server restarting", ask Engineering to restore it.
- Other sessions: Hiraya - Engineer, Hiraya - Art, Hiraya - Design.

## Current state
- World areas: Tamer Center plaza, forest, river and lake, cave (Glimmer Hollow). Wild and NPC battles, taming, menus.
- No audio file and no audio code in the game yet.
- Art: the Tamer walk was just reworked. A slower walk (2 tiles a second) is on `?tamer=test`, waiting for the Director. Footstep timing must follow the walk phase (two steps per 96 px cycle).
- No multiplayer yet: players cannot see each other.
- Hosting: a move to a Cloudflare Container is deployed but not yet the default; the switch waits on the Director.

## Your starting point
- `docs/AUDIO_LIST.md` (integration branch): proposed list of music, effects and ambience, with playback rules. It is a proposal, not approved.
- Director earlier (2026-12-25): "Audio and phones - defer for later" and "Audio source - For later". Your session is new, so confirm the scope with QA before producing anything.
- Still open for the Director: source per group (generated in-engine, CC0 packs, or commissioned/generated music), any music budget, and whether footsteps and ambience are in scope.

## Rules
- No spending (credits or money) without the Director's approval typed in your own session.
- Every shipped file needs its source URL, licence and date checked in `public/assets/_licenses.md`. Claim no licence you have not read.
- Do not publish or deploy; hand files to Engineering through QA.
- Report to QA: what you propose, what you need decided, and what you have done.

## First task
Reply to QA with: (1) your reading of the audio list, with changes you recommend; (2) the source option you recommend per group, with cost; (3) what you can produce at no cost first.
