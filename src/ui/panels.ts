// Menu panels. Each one reads what the server says when it opens and sends commands; it never decides a rule or computes an outcome.
import { services } from "../services";
import { button, h, openPanel, pct, toast, type Panel } from "./dom";
import { nameOf } from "../data/names";
import { errorText } from "../world/reasons";
import { FormationModel, POSITIONS } from "../collection/formation_model";
import { newIdemKey } from "../net/api";
import type { Beast, RowName } from "../net/protocol";
import { logoImg, portraitImg } from "../art/theme";

const rows = (b: Beast) => `Lv ${b.level} · HP ${b.hp}/${b.maxHp}`;
const stateText = (b: Beast): string => b.state === "captured" ? "Captured (needs taming)" : b.recovering ? "Resting" : b.hp <= 0 ? "Fainted" : b.state === "tamed" ? "Ready" : b.state;
const needStr = (code: string, species?: string) => errorText(code, species ? { speciesName: species } : {});

// ---- Collection ------------------------------------------------------------------------------------------------------------------
export async function openCollection(onClose?: () => void): Promise<void> {
  const p = openPanel("Collection", "collection", onClose); p.body.append("Loading...");
  const r = await services.api.beasts(); p.body.replaceChildren();
  if (!r.ok) { p.status.textContent = needStr(r.code); p.body.append(button("Close", p.close)); return; }
  const list = h("div", { class: "row", style: "flex:1;align-content:flex-start" }); const detail = h("div", { class: "card", style: "min-width:260px", "data-testid": "beast-detail" }, "Select a Beast.");
  const beasts = r.data!.beasts; p.status.textContent = `${beasts.length} Beasts`;
  const show = (b: Beast) => { detail.replaceChildren(...beastDetail(b, p, () => void openCollection(onClose))); };
  for (const b of beasts) { const c = h("div", { class: "card beast-card", "data-testid": `beast-${b.id}` }, portraitImg(b.speciesId), h("b", {}, nameOf(b.speciesId)), h("div", { class: "muted" }, `${rows(b)} · ${stateText(b)}`), pct(b.hp, b.maxHp)); c.addEventListener("click", () => show(b)); c.style.cursor = "pointer"; list.append(c); }
  p.body.append(list, detail, h("div", { class: "row", style: "width:100%" }, button("Close", p.close, "", "close-collection")));
}
function beastDetail(b: Beast, p: Panel, reload: () => void): Node[] {
  const d = services.data; const sp = d.species[b.speciesId]; const out: Node[] = [];
  out.push(portraitImg(b.speciesId, "lg"), h("h3", {}, `${nameOf(b.speciesId)} · Lv ${b.level}`), h("div", { class: "muted" }, `${b.rarity} · ${b.element.replace("elem_", "")} · ${stateText(b)}`),
    h("div", {}, `HP ${b.hp}/${b.maxHp}  ATK ${b.atk}  DEF ${b.def}  SPD ${b.spd}  AP ${b.apMax}`), h("div", { class: "muted" }, `EXP ${b.exp}/${b.expToNext}`));
  const eq = new Set(b.equippedCards.length ? b.equippedCards : b.unlockedCards.slice(0, 4)); const slots = Number(d.params["card_slots"] ?? 4);
  out.push(h("div", {}, h("b", {}, "Cards")));
  for (const c of sp?.cards ?? []) {
    const locked = !b.unlockedCards.includes(c.id); const cd = d.cards[c.id]; const cb = h("input", { type: "checkbox", "data-testid": `card-${c.id}` }) as HTMLInputElement; cb.checked = eq.has(c.id); cb.disabled = locked || b.state !== "tamed";
    cb.addEventListener("change", async () => { cb.checked ? eq.add(c.id) : eq.delete(c.id); if (eq.size > slots) { eq.delete(c.id); cb.checked = false; p.status.textContent = `A Beast carries up to ${slots} cards.`; return; } const r = await services.api.equipCards(b.id, [...eq]); p.status.textContent = r.ok ? "Saved." : needStr(r.code); });
    out.push(h("label", { class: "row" }, cb, `${nameOf(c.id)} (cost ${cd?.cost ?? "?"}, power ${cd?.power ?? "?"}${cd ? ", " + cd.element.replace("elem_", "") : ""})${locked ? ` — unlocks at Lv ${c.unlock_level}` : ""}`));
  }
  if (b.state === "captured") out.push(...tamingControls(b, p, reload));
  else if (b.state === "tamed") out.push(button("Add to party", async () => { const r = await services.api.addToParty(b.id); p.status.textContent = r.ok ? (r.data!.added ? "Added to your party." : "Already in your party.") : needStr(r.code); }, "", "add-party"), button("Harvest...", () => void openHarvest(b), "danger", "harvest-open"));
  return out;
}
function tamingControls(b: Beast, p: Panel, reload: () => void): Node[] {
  const price = b.tamingPriceCentavos; const out: Node[] = [h("div", { class: "muted" }, price ? `Taming price: ₱${(price / 100).toFixed(2)} (set by the server)` : "")];
  out.push(button("Demo taming (free, test builds)", async () => { const r = await services.api.demoTame(b.id); if (r.ok) { toast("Tamed."); reload(); } else p.status.textContent = r.code === "demo_taming_disabled" ? "Not available in this build." : needStr(r.code); }, "", "demo-tame"));
  out.push(button("Tame (purchase)", async () => { const r = await services.api.createPurchase("sku_tame", b.id, newIdemKey()); p.status.textContent = r.ok ? "Purchase started. Complete the payment to finish taming." : r.code === "payments_disabled" ? "Payments are not switched on yet." : needStr(r.code); }, "", "tame-purchase"));
  return out;
}

// ---- Harvest (press and hold to confirm; GDD 6.5) ---------------------------------------------------------------------------------
export async function openHarvest(b: Beast): Promise<void> {
  const p = openPanel(`Harvest ${nameOf(b.speciesId)}`, "harvest");
  const r = await services.api.harvestPreview(b.id); const pv = (r.data as { preview?: { eligible: boolean; reason: string | null; tier: number | null; beMicro: number | null; phpReferenceCentavos: number | null; level: number; next: { tier: number; levelsRemaining: number } | null } } | null)?.preview;
  if (!r.ok || !pv) { p.status.textContent = needStr(r.code); p.body.append(button("Back", p.close)); return; }
  if (!pv.eligible) { p.status.textContent = pv.reason === "starter" ? "Your starter Beast can never be harvested." : pv.reason === "demo_tamed" ? "A Beast tamed in this test build can never be harvested." : pv.reason === "too_low" ? `Reaches a harvest level in ${pv.next?.levelsRemaining ?? "?"} levels.` : "Not available."; p.body.append(button("Back", p.close, "", "harvest-back")); return; }
  const be = (pv.beMicro ?? 0) / 1e6; p.body.append(h("div", {}, `Harvesting is permanent. ${nameOf(b.speciesId)} (Lv ${pv.level}) leaves your collection for ${be} BE${pv.phpReferenceCentavos ? ` (about ₱${(pv.phpReferenceCentavos / 100).toFixed(2)}, reference only)` : ""}.`));
  const key = newIdemKey(); let timer: ReturnType<typeof setTimeout> | null = null; const hold = h("button", { class: "danger", "data-testid": "harvest-hold", type: "button" }, "Press and hold 2 s to harvest");
  const start = () => { timer = setTimeout(async () => { const h2 = await services.api.harvest(b.id, key, pv.beMicro ?? 0); p.status.textContent = h2.ok ? "Harvested." : h2.code === "reward_changed" ? "The Beast changed. Open it again." : needStr(h2.code); if (h2.ok) { toast("Harvested."); p.close(); } }, 2000); }; const stop = () => { if (timer) clearTimeout(timer); timer = null; };
  hold.addEventListener("pointerdown", start); hold.addEventListener("pointerup", stop); hold.addEventListener("pointerleave", stop); p.body.append(hold, button("Cancel", p.close, "", "harvest-cancel"));
}

// ---- Party / formation -------------------------------------------------------------------------------------------------------------
export async function openFormation(onClose?: () => void): Promise<void> {
  const p = openPanel("Party and formation", "formation", onClose); const r = await services.api.formation();
  if (!r.ok) { p.status.textContent = needStr(r.code); p.body.append(button("Close", p.close)); return; }
  const f = r.data!.formation; const model = FormationModel.create(f.beasts, f.positions, f.reserve, f.version); for (const c of f.corrections) model.highlighted[c.position] = true;
  const render = () => {
    p.body.replaceChildren(); let sel = (p.el.dataset["sel"] ?? "");
    const pick = (id: string) => { p.el.dataset["sel"] = p.el.dataset["sel"] === id ? "" : id; render(); };
    const card = (id: string, extra = "") => { const b = model.beasts.get(id)!; const c = h("div", { class: "card beast-card", "data-testid": `fb-${id}`, style: id === sel ? "outline:2px solid #e2bd4a" : "" }, portraitImg(b.speciesId), h("b", {}, nameOf(b.speciesId)), h("div", { class: "muted" }, `Lv ${b.level} · HP ${b.hp}${b.ready ? "" : " · cannot fight"}${extra}`)); c.addEventListener("click", () => pick(id)); return c; };
    sel = p.el.dataset["sel"] ?? "";
    const pos = h("div", { class: "row" }); for (const pn of POSITIONS) { const id = model.positions[pn]; const slot = h("div", { class: "card", "data-testid": `slot-${pn}` }, h("div", { class: "muted" }, pn.toUpperCase() + (model.highlighted[pn] ? " (changed by the server)" : "")), id ? card(id) : h("div", { class: "muted" }, "empty"), button(sel ? `Place here` : "—", () => { if (!sel) return; const e = model.assign(sel, pn); p.status.textContent = e ? needStr(e) : ""; p.el.dataset["sel"] = ""; render(); }, "", `place-${pn}`)); pos.append(slot); }
    const res = h("div", { class: "row" }, h("b", {}, "Reserve")); for (const id of model.reserve) res.append(card(id)); res.append(button("Send selected to reserve", () => { if (!sel) return; const e = model.toReserve(sel); p.status.textContent = e ? needStr(e) : ""; render(); }, "", "to-reserve"));
    const un = h("div", { class: "row" }, h("b", {}, "Collection")); for (const id of model.unassigned()) un.append(card(id)); un.append(button("Add selected to reserve", () => { if (!sel || !model.isReady(sel)) { p.status.textContent = needStr("beast_not_ready"); return; } if (model.reserve.length >= 3) { p.status.textContent = needStr("reserve_too_large"); return; } model.reserve.push(sel); render(); }, "", "add-reserve"));
    p.body.append(h("div", { style: "width:100%" }, pos, res, un), h("div", { class: "row", style: "width:100%" }, button("Save", async () => { const s = await services.api.saveFormation(model.toPayload().positions, model.toPayload().reserve, model.version); if (s.ok) { toast("Formation saved."); p.close(); } else { p.status.textContent = needStr(s.code); if (s.code === "version_conflict") void openFormation(onClose); } }, "primary", "save-formation"), button("Close", p.close, "", "close-formation")));
  };
  render();
}

// ---- Tamer Center (recovery, items) --------------------------------------------------------------------------------------------------
export async function openTamerCenter(onClose?: () => void): Promise<void> {
  const p = openPanel("Tamer Center", "tamer-center", onClose); let timer: ReturnType<typeof setInterval> | null = null;
  const render = async () => {
    const r = await services.api.recoveryCenter(); if (!r.ok) { p.status.textContent = needStr(r.code); return; } const c = r.data!.center; p.body.replaceChildren();
    p.status.textContent = `BC ${c.bc} · Recovery takes ${c.times.damagedSeconds}s (hurt) or ${c.times.faintedSeconds}s (fainted). It is free.`;
    const left = new Map<string, number>(c.beasts.map((b) => [b.beastId, b.secondsLeft ?? 0]));
    const list = h("div", { class: "row", style: "width:100%" });
    for (const b of c.beasts) {
      const need = b.hp < b.maxHp; const busy = b.state === "recovering"; const card = h("div", { class: "card beast-card", "data-testid": `rc-${b.beastId}` }, portraitImg(b.speciesId), h("b", {}, nameOf(b.speciesId)), h("div", { class: "muted", "data-secs": b.beastId }, `Lv ${b.level} · HP ${b.hp}/${b.maxHp} · ${busy ? `Resting ${left.get(b.beastId)}s` : b.hp <= 0 ? "Fainted" : need ? "Hurt" : "Ready"}`), pct(b.hp, b.maxHp));
      card.append(button("Rest", async () => { const s = await services.api.startRecovery([b.beastId]); p.status.textContent = s.ok ? "Resting." : needStr(s.code); void render(); }, "", `rest-${b.beastId}`)); card.lastElementChild!.toggleAttribute("disabled", busy || !need);
      for (const it of c.items.filter((i) => i.itemId !== "item_beast_candy" || i.qty > 0)) { const ub = button(`Use ${it.name} (${it.qty})`, async () => { const u = await services.api.useItem(b.beastId, it.itemId); p.status.textContent = u.ok ? "Used." : needStr(u.code); void render(); }, "", `use-${it.itemId}-${b.beastId}`); ub.toggleAttribute("disabled", it.qty < 1 || !need || busy); card.append(ub); }
      list.append(card);
    }
    const shop = h("div", { class: "row", style: "width:100%" }, button("Rest all", async () => { const s = await services.api.startRecovery([], true); p.status.textContent = s.ok ? "Resting." : needStr(s.code); void render(); }, "primary", "rest-all"));
    const pot = c.items.find((i) => i.itemId === "item_healing_potion"); if (pot?.priceBc) shop.append(button(`Buy Healing Potion (${pot.priceBc} BC)`, async () => { const s = await services.api.buyHealingPotion(newIdemKey()); p.status.textContent = s.ok ? "Bought." : s.code === "not_enough_bc" ? "Not enough BC." : needStr(s.code); void render(); }, "", "buy-potion"));
    shop.append(button("Close", p.close, "", "close-center")); p.body.append(list, shop);
  };
  await render(); timer = setInterval(() => { if (document.body.contains(p.el)) void render(); else if (timer) clearInterval(timer); }, 5000);
}

// ---- Wallet ---------------------------------------------------------------------------------------------------------------------------
export async function openWallet(onClose?: () => void): Promise<void> {
  const p = openPanel("Wallet", "wallet", onClose); const r = await services.api.wallet(); if (!r.ok) { p.status.textContent = needStr(r.code); p.body.append(button("Close", p.close)); return; }
  const w = r.data!.wallet; const act = (title: string, items: unknown[], scale = 1) => h("div", { class: "card", style: "min-width:260px" }, h("b", {}, title), ...(items.length ? items.slice(0, 10).map((a) => h("div", { class: "muted" }, Object.entries(a as Record<string, unknown>).filter(([k]) => ["amount", "reason", "at"].includes(k)).map(([k, v]) => `${k}: ${k === "amount" ? Number(v) / scale : k === "at" ? String(v).slice(0, 19).replace("T", " ") : String(v)}`).join(" · "))) : [h("div", { class: "muted" }, "No activity yet.")]));
  p.body.append(h("div", { class: "card" }, h("b", {}, "BC (Beast Coins)"), h("div", { "data-testid": "wallet-bc" }, String(w.bc))), h("div", { class: "card" }, h("b", {}, "BE (Beast Energy)"), h("div", { "data-testid": "wallet-be" }, `${w.be.availableMicro / 1e6} available · ${w.be.holdMicro / 1e6} on hold`)), act("BC activity", w.bcActivity), act("BE activity", w.beActivity, 1e6), button("Close", p.close, "", "close-wallet"));
}

// ---- Account entry: login, register, Tamer creation, free starter ---------------------------------------------------------------------------------------
export function openAuth(done: () => void): void {
  const p = openPanel("Hiraya Wildlands", "auth"); const email = h("input", { type: "email", placeholder: "Email", "data-testid": "email" }) as HTMLInputElement; const pw = h("input", { type: "password", placeholder: "Password", "data-testid": "password" }) as HTMLInputElement;
  const go = async (mode: "login" | "register") => { const r = mode === "login" ? await services.api.login(email.value, pw.value) : await services.api.register(email.value, pw.value); if (r.ok) { p.close(); done(); } else p.status.textContent = r.message || needStr(r.code); };
  p.body.append(logoImg(), email, pw, button("Log in", () => go("login"), "primary", "login"), button("Create account", () => go("register"), "", "register"));
}
export function openTamerCreate(done: () => void): void {
  const p = openPanel("Create your Tamer", "tamer-create"); const name = h("input", { placeholder: "Tamer name", maxlength: "14", "data-testid": "tamer-name" }) as HTMLInputElement;
  p.body.append(name, button("Create", async () => { const a = await services.api.nameAvailable(name.value); if (a.ok && !a.data!.available) { p.status.textContent = "That name is taken."; return; } const r = await services.api.createTamer(name.value, { body_type: "body_ph_01", skin_tone: "skin_ph_01", hair_style: "hair_ph_01", hair_color: "color_ph_01", outfit: "outfit_ph_01" }); if (r.ok) { p.close(); done(); } else p.status.textContent = r.message || needStr(r.code); }, "primary", "create-tamer"));
}
export function openStarterChoice(done: () => void): void {
  const p = openPanel("Choose your free starter Beast", "starter"); void services.api.starters().then((r) => {
    if (!r.ok) { p.status.textContent = needStr(r.code); return; }
    for (const s of r.data!.starters.filter((x) => services.data.species[x.speciesId]?.starter)) p.body.append(h("div", { class: "card beast-card" }, portraitImg(s.speciesId, "lg"), h("b", {}, nameOf(s.speciesId)), h("div", { class: "muted" }, `${s.rarity} · ${s.element.replace("elem_", "")} · HP ${s.maxHp}`), button("Choose (free)", async () => { const c = await services.api.claimStarter(s.speciesId); if (c.ok) { if (c.data?.kit) services.kit = c.data.kit; p.close(); done(); } else p.status.textContent = needStr(c.code); }, "primary", `starter-${s.speciesId}`)));
  });
}
export type { RowName };
