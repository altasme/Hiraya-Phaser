import Phaser from "phaser";
import { setNames } from "../util/names.ts";
import { C, text, W, H } from "../ui/kit.ts";
import { route, sessionOf } from "./common.ts";
import { WORLD_FILES } from "../world/art.ts";

/** Loads what every scene needs, then restores a saved session (or enters as a guest when the page enables it) and routes. */
export class BootScene extends Phaser.Scene {
  constructor() { super("Boot"); }
  preload(): void {
    const bar = this.add.graphics(), msg = text(this, W / 2, H / 2 + 60, "Loading...", 22, C.dim).setOrigin(0.5);
    this.load.on("progress", (p: number) => { bar.clear().fillStyle(C.accentDark, 1).fillRect(W / 2 - 200, H / 2 + 20, 400 * p, 14); msg.setText(`Loading ${Math.round(p * 100)}%`); });
    this.load.image("logo", "assets/brand/hiraya__logo_cutout_v1.png");
    this.load.json("display_names", "data/client/display_names.json");
    this.load.json("strings", "data/strings.json");
    this.load.json("art_layer", "data/world/world_ph__art_layer_v2.json");
    this.load.json("town_map", "data/world/town_test_map.json");
    this.load.json("region", "data/region_ph_01.json");
    this.load.json("card_fx", "data/client/card_fx.json");
    for (const f of WORLD_FILES) this.load.image(f.key, f.url);
    this.load.spritesheet("tamer", "assets/world/placeholder/world_ph__tamer_sheet_v3.png", { frameWidth: 96, frameHeight: 144 });
  }
  async create(): Promise<void> {
    setNames((this.cache.json.get("display_names") as { names: Record<string, string> }).names);
    const ses = sessionOf(this);
    const logo = this.add.image(W / 2, H / 2 - 80, "logo"); logo.setScale(Math.min(1, 200 / logo.height));
    const note = text(this, W / 2, H / 2 + 60, "Connecting...", 22, C.dim).setOrigin(0.5);
    let next = await ses.restore();
    if (next === "login" && ses.cfg.guest) { note.setText("Entering the demo..."); next = await ses.guestEntry(); }
    ses.onSignedOut = () => { this.scene.manager.getScenes(true).forEach((s) => s.scene.stop()); this.scene.start("Auth"); };
    ses.onFatalRealtime = () => { this.scene.manager.getScenes(true).forEach((s) => s.scene.stop()); this.scene.start("Auth", { notice: "Signed in somewhere else, or your session ended." }); };
    await route(this, next);
  }
}
