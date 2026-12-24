import Phaser from "phaser";
import { BootScene } from "./scenes/boot";
import { WorldScene } from "./scenes/world";
import { BattleScene } from "./scenes/battle";

new Phaser.Game({
  type: Phaser.AUTO, parent: "game", width: 1280, height: 720, backgroundColor: "#14181c",
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, input: { activePointers: 3 },
  scene: [BootScene, WorldScene, BattleScene],
});
