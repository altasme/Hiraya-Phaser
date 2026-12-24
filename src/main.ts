import Phaser from "phaser";
import "./ui/forms.css";
import { readConfig } from "./config.ts";
import { Session } from "./state/session.ts";
import { registry } from "./ui/kit.ts";
import { BootScene } from "./scenes/BootScene.ts";
import { AuthScene } from "./scenes/AuthScene.ts";
import { TamerScene } from "./scenes/TamerScene.ts";
import { StarterScene } from "./scenes/StarterScene.ts";
import { WorldScene } from "./scenes/WorldScene.ts";
import { PreBattleScene } from "./scenes/PreBattleScene.ts";
import { BattleScene } from "./scenes/BattleScene.ts";
import { BattleStage } from "./art/battle/BattleStage.ts";
import { CollectionScene } from "./scenes/CollectionScene.ts";
import { FormationScene } from "./scenes/FormationScene.ts";
import { TamerCenterScene } from "./scenes/TamerCenterScene.ts";
import { log, installGlobalErrorHandlers } from "./util/log.ts";

installGlobalErrorHandlers();
const cfg = readConfig();
const session = new Session(cfg);
(window as any).__registry = (label: string) => { const prefix = label.endsWith("*") ? label.slice(0, -1) : null; for (const b of registry) if ((prefix !== null ? b.caption.startsWith(prefix) : b.caption === label) && b.enabled() && b.shown()) { b.press(); return true; } return false; };

const game = new Phaser.Game({
  type: Phaser.AUTO, parent: "game", width: 1280, height: 720, backgroundColor: "#14202a", dom: { createContainer: true }, input: { activePointers: 3 },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, render: { antialias: true, roundPixels: true }, fps: { target: 60 },
  scene: [BootScene, AuthScene, TamerScene, StarterScene, WorldScene, PreBattleScene, BattleStage, BattleScene, CollectionScene, FormationScene, TamerCenterScene],
  callbacks: { preBoot: (g) => g.registry.set("session", session) },
});
log.info("started", { api: cfg.api, ws: cfg.ws, guest: cfg.guest });
if (cfg.debug) (window as any).__game = game;
