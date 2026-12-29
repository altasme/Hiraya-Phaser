import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { WorldScene } from './scenes/WorldScene';
import { BattleScene } from './battle/BattleScene';
import { UIScene } from './ui/UIScene';
import { showTestBuildLabel } from './build_label';
import { installDisplayNameGuard } from './display';
import { installHD } from './hd';
import { installAssetVersion } from './assetver';

installAssetVersion();   // versioned art URLs when the Worker names the build (no-op elsewhere)
installDisplayNameGuard();   // player-facing text never shows the internal PH_ prefix

// One Phaser application: ART's scenes (Boot, World, Battle, UI) driven by DES's live gameplay layer (src/services.ts, src/world, src/battle/live.ts).
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#0b1410',
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  render: { antialias: true, roundPixels: false, powerPreference: 'high-performance' },
  input: { activePointers: 3 },
  dom: { createContainer: true },
  scene: [BootScene, WorldScene, BattleScene, UIScene],
});

// Safe-area insets / browser bars can change the size of #game without a window resize event: make Phaser re-measure whenever the box changes (QA: clipped screens on a phone)
if (typeof ResizeObserver !== 'undefined') { const box = document.getElementById('game'); if (box) new ResizeObserver(() => { const w = Math.round(box.clientWidth), h = Math.round(box.clientHeight); if (w > 0 && h > 0 && (w !== Math.round(game.scale.width) || h !== Math.round(game.scale.height))) game.scale.resize(w, h); else game.scale.refresh(); }).observe(box); }

installHD(game);   // test build only: canvas drawn at device pixels (max 2x), layout stays in CSS pixels; ?hd=0 turns it off
showTestBuildLabel();   // only in the labelled VS-1 test build (VITE_TEST_TOOLS=1); compiled out of the production build

// Test hook (read-only handle for browser automation).
(window as unknown as { __game: Phaser.Game }).__game = game;
