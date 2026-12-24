import Phaser from "phaser";
import { PreloadScene } from "./art/PreloadScene";
import { BootScene } from "./scenes/boot";
import { WorldScene } from "./scenes/world";
import { BattleScene } from "./scenes/battle";

// ART: the canvas fills the window (RESIZE) so the world, the battle stage and the panels adapt to any resolution and orientation; the art scenes read the live size.
new Phaser.Game({
  type: Phaser.AUTO, parent: "game", backgroundColor: "#0b1410",
  scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" }, render: { antialias: true }, input: { activePointers: 3 },
  scene: [PreloadScene, BootScene, WorldScene, BattleScene],
});
