import Phaser from "phaser";
import { services } from "../services";
import { openAuth, openStarterChoice, openTamerCreate } from "../ui/panels";
import { toast } from "../ui/dom";
import { nameOf } from "../data/names";

export class BootScene extends Phaser.Scene {
  constructor() { super("boot"); }
  async create(): Promise<void> {
    const label = this.add.text(this.scale.width / 2, this.scale.height / 2, "Hiraya Wildlands\nSigning in...", { fontFamily: "Georgia, serif", fontSize: "28px", color: "#e8dcb0", align: "center" }).setOrigin(0.5);
    await services.init();
    const route = async (): Promise<void> => {
      const me = await services.api.me(); if (!me.ok) { await entry(); return; }
      if (!me.data!.tamer) { openTamerCreate(() => void route()); return; }
      const beasts = await services.api.beasts(); if (beasts.ok && beasts.data!.beasts.length === 0) { openStarterChoice(() => void route()); return; }
      await services.connectRealtime(); label.destroy();
      if (services.kit.length) { toast(`Starter kit: ${services.kit.map((k) => `${k.qty} ${nameOf(k.itemId)}`).join(", ")}.`, 6000); services.kit = []; }
      this.scene.start("world");
    };
    const entry = async (): Promise<void> => {
      if (services.guestMode && new URLSearchParams(location.search).get("guest") === "1") { const r = await services.guestEntry("beast_ph_01"); if (r === "ready") { await route(); return; } }
      openAuth(() => void route());
    };
    if (await services.restore()) await route(); else await entry();
  }
}
