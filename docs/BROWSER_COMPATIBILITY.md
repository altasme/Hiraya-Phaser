# Browser compatibility

## Tested (automated, this repository)
| Environment | How | Result |
|---|---|---|
| Chromium (Playwright build 1243 ≈ Chrome 14x), desktop 1280×720, mouse + keyboard | `tests/e2e/*` against real backend + production build, strict CSP | **pass** (all journeys, zero console errors) |
| Chromium, **mobile emulation** 844×390 landscape, touch, Android UA, DPR 2 | `tests/e2e/systems.test.ts` "mobile browser" (CDP touch events on the on-screen pad, tap on Collection) | **pass** |
| Software rendering (SwiftShader WebGL) | all runs | pass (slow, see PERFORMANCE.md) |

## Not tested (no such browsers in the build environment; installing browsers was not part of the available setup)
Firefox, Safari/WebKit (desktop and iOS), real Android Chrome (including the Redmi 14C gate), Samsung Internet, Edge, a physical GPU. **No compatibility claim is made for them.** Run `npm run test:e2e` with `PW_CHROMIUM` replaced by a Firefox/WebKit launch (Playwright supports both) on a machine that has them, and do the manual checklist below.

## Requirements the build assumes (static analysis, not verified on those browsers)
ES2022 output (Chrome 94+, Firefox 93+, Safari 15.4+), WebGL 1 (Phaser falls back to Canvas), WebSocket, `localStorage`, `fetch`, `crypto.getRandomValues` (guest entry), Pointer/Touch events. A portrait phone shows a "turn your device sideways" overlay (CSS media query); the canvas scales to fit (FIT) with letterboxing.

## Manual checklist for a device pass
Login form + keyboard on a phone · register → Tamer → starter · walk with the pad (two fingers: pad + button) · encounter → Fight → a full battle · capture → Collection → demo tame → party · Tamer Center recover · background the tab for 60 s and return (reconnect banner, state resync) · rotate the device · airplane-mode toggle during a battle (command retry).
