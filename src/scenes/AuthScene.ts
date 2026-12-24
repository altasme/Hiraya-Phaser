import Phaser from "phaser";
import { C, domForm, text, W } from "../ui/kit.ts";
import { route, sessionOf } from "./common.ts";

const ERRORS: Record<string, string> = {
  invalid_credentials: "Email or password is not right.", email_taken: "That email already has an account.", weak_password: "Choose a longer password (at least 10 characters).",
  invalid_email: "Check the email address.", rate_limited: "Too many tries. Wait a minute and try again.", network: "Can't reach the game.",
};

export class AuthScene extends Phaser.Scene {
  private mode: "login" | "register" = "login"; private busy = false;
  constructor() { super("Auth"); }
  init(d: { notice?: string }): void { this.notice = d?.notice ?? ""; }
  private notice = ""; private form: Phaser.GameObjects.DOMElement | null = null;
  create(): void { this.cameras.main.setBackgroundColor(C.bg); this.render(); }
  private render(): void {
    this.form?.node?.remove(); this.form?.destroy(); this.children.removeAll(true);
    const logo = this.add.image(W / 2, 110, "logo"); logo.setScale(Math.min(1, 150 / logo.height));
    const reg = this.mode === "register";
    const form = this.form = domForm(this, W / 2, 440, `
      <label for="em">Email</label><input id="em" type="email" autocomplete="username" inputmode="email">
      <label for="pw">Password</label><input id="pw" type="password" autocomplete="${reg ? "new-password" : "current-password"}">
      <div class="err" id="err" role="alert">${this.notice}</div>
      <button id="go">${reg ? "Create account" : "Log in"}</button>
      <button id="sw" class="link">${reg ? "I already have an account" : "Create an account"}</button>`);
    const q = (id: string) => form.getChildByID(id) as HTMLInputElement;
    const submit = async () => {
      if (this.busy) return; const email = q("em").value.trim(), pw = q("pw").value;
      if (!email || !pw) { q("err").textContent = "Enter your email and password."; return; }
      this.busy = true; q("err").textContent = ""; q("go").setAttribute("disabled", "true");
      const ses = sessionOf(this); const r = await ses.signIn(this.mode, email, pw);
      this.busy = false;
      if (!r.ok) { q("err").textContent = ERRORS[r.code] ?? r.message; q("go").removeAttribute("disabled"); return; }
      await route(this, await ses.loadProfile());
    };
    q("go").addEventListener("click", () => void submit());
    q("pw").addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") void submit(); });
    q("sw").addEventListener("click", () => { this.mode = reg ? "login" : "register"; this.notice = ""; this.render(); });
    text(this, W / 2, 690, "Hiraya Wildlands · test build · no payments", 16, C.dim).setOrigin(0.5);
  }
}
