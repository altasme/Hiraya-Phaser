# QA lead report: VS-1 playtest build, 2026-12-25 (UTC)

Scope: what playtesters are being served, and what each department does next. Evidence is from headless Chromium on Linux. No human feel test, real phone, Firefox or Safari.

## 1. Which build is which
| | Commit | State |
|---|---|---|
| Live test build (`hiraya-vs1-testbuild` Worker, build `bd8f048ed34`, uploaded 11:00 UTC) | `c4ff40b` | Rebuilt here: files match what the site served. **No Beast art.** Game server was connected at about 11:20 UTC and **offline at 11:50 and afterwards** |
| Older playtest Worker (`hiraya-vs1-playtest`, build `bed5c33d390`) | 2026-12-24 staging build | Offline. Should be labelled or removed so no tester opens it |
| Newest tested (`recovery/vs1-integrated`) | `2f8e7dd` | Journey 136/136, unit 173/173, typecheck clean. Includes Beast art, new starter screen, walking fixes. **Not deployed** |

Backend pin for all recovery builds: `6ad1fc1`. `main` of this repository is far behind and is not what testers play.

## 2. Release verdict
**Do not send testers back to the live build.** Every Beast in it is a grey "?". Deploy `2f8e7dd` (or a later tip that passes the same checks) and restart the game server first.

## 3. Defects (seen on `2f8e7dd` unless noted)
| # | Sev | Owner | Defect | Done when |
|---|---|---|---|---|
| Q1 | BLOCKER | ENG | Live build has no Beast art (`c4ff40b`) | Live site serves a build with all 8 species; checked on the site itself |
| Q2 | BLOCKER | ENG | Playtest game server is offline. It runs from a session container, so it stops when that does | Server answers; a named owner and a restart step exist |
| Q3 | MAJOR | DES + ENG | Victory panel often says only "You won the battle.": no EXP, loot or progress (it does show level-ups) | Every win shows what changed, from server data |
| Q4 | MAJOR | ART | Tamer and NPCs are placeholder figures next to painted world and Beasts | Painted Tamer (4 directions, idle, walk) and 4 NPCs in game |
| Q5 | MAJOR | ART | Cave and river battles use the forest backdrop | One backdrop per habitat |
| Q6 | MAJOR | ENG + ART | No audio at all (no sound loading or playback in `src/`) | Music per area, hits, capture, level-up, UI; mute control |
| Q7 | MINOR | ENG | Sign-in "Create an account" button crosses the panel's bottom edge; email/password fields sit right of centre | Inside the panel and centred at 1280x720 and 820x360 |
| Q8 | MINOR | ENG | At battle end the header says an earlier round than the banner under it ("Round 1" over "Round 2"). Seen in one defeat; other results repeat the same number twice | One round label, correct |
| Q9 | MINOR | ENG | Small black square at the top-left of the world HUD | Gone |
| Q10 | MINOR | DES | "Buy Potion (500 BC)" looks enabled with 0 BC (seen on `c4ff40b`) | Disabled with the reason shown |
| Q11 | MINOR | DES + ENG | Phone emulation: D-pad buttons look about 30 px wide (estimated from a screenshot) | At least 48 px, confirmed on the Redmi 14C |

## 4. Department briefs
### Engineering
1. Q1 and Q2 first. Add the deployed commit ID to the page (corner label), so nobody has to reverse-engineer what testers saw.
2. Record the test-build deployment in `docs/`; no document read for this report mentions it.
3. Q7 to Q9.
4. Then audio plumbing (Q6) with ART.

### Art
1. Tamer and NPCs (Q4): the most visible gap now.
2. Cave and river backdrops (Q5).
3. Water repeats as a visible square grid; check the cave floor seam (hard vertical edge in the cave).
4. Check readability of battle nameplates on a phone; HP text is very small at 1280x720 already.

### Design
1. Reward feedback (Q3): specify what each result shows.
2. Battle clarity: the acting Beast is hard to pick out in stills and there is no turn order on screen. Test with 3 people who have not seen the game: "whose turn is it, who is yours, what happens if you press this?"
3. Run `docs/HUMAN_PLAYTEST_CHECKLIST.md` with a person. No completed form was found in what was read.
4. Q10, Q11.

## 5. Working rules
- One integration branch (`recovery/vs1-integrated`), one candidate commit at a time.
- A build is "in playtest" only when the live site has been checked, not when the branch is pushed.
- Green automation is necessary, not acceptance. Screenshots of every changed screen go to the lead.

## 6. Not verified
Feel of movement and transitions; battle animation and effects (only stills reviewed); real devices; other browsers; load with several players.
