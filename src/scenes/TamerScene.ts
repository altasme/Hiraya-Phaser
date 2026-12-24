import Phaser from "phaser";
import { C, domForm, text, W } from "../ui/kit.ts";
import { route, sessionOf, title } from "./common.ts";

const APPEARANCE = { body_type: "body_ph_01", skin_tone: "skin_ph_01", hair_style: "hair_ph_01", hair_color: "color_ph_01", outfit: "outfit_ph_01" };
const MSG: Record<string, string> = { name_taken: "That name is taken.", invalid_name: "Use 3-16 letters or numbers.", blocked_name: "Choose a different name.", network: "Can't reach the game." };

export class TamerScene extends Phaser.Scene {
  private busy = false;
  constructor() { super("Tamer"); }
  create(): void {
    this.cameras.main.setBackgroundColor(C.bg); title(this, "Create your Tamer", 90);
    text(this, W / 2, 150, "Your Tamer name is how other Tamers will know you.", 20, C.dim).setOrigin(0.5);
    const form = domForm(this, W / 2, 380, `<label for="nm">Tamer name</label><input id="nm" maxlength="16" autocomplete="nickname"><div class="err" id="err" role="alert"></div><button id="go">Create Tamer</button>`);
    const nm = form.getChildByID("nm") as HTMLInputElement, err = form.getChildByID("err") as HTMLElement, go = form.getChildByID("go") as HTMLButtonElement;
    go.addEventListener("click", async () => {
      if (this.busy) return; const name = nm.value.trim(); if (name.length < 3) { err.textContent = MSG["invalid_name"]!; return; }
      this.busy = true; err.textContent = ""; const ses = sessionOf(this);
      const r = await ses.api.createTamer(name, APPEARANCE); this.busy = false;
      if (!r.ok) { err.textContent = MSG[r.code] ?? r.message; return; }
      await route(this, await ses.loadProfile());
    });
  }
}
