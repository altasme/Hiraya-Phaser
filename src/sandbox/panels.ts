// SANDBOX tools (DES behaviour, kept as written): wallet, harvest and paid taming. They are reachable ONLY with ?sandbox=1 (or HIRAYA_CONFIG.sandbox) and the server
// refuses them while its feature flags are off (payments_disabled, harvest flags), which is the default everywhere (Director: payments stay disabled). Not a production
// screen and not part of the default build's UI: the production Collection/Formation/Tamer Center screens are the Phaser scenes in src/scenes.
import { sandbox } from "./services";
import { button, h, openPanel, toast } from "./dom";
import { nameOf } from "../rules/names";
import { errorText } from "../rules/reasons";
import { newIdemKey } from "../net/api.ts";
import type { Beast } from "../net/protocol.ts";
import type { Panel } from "./dom";
const services = { get api() { return sandbox.api; } };
const needStr = (code: string, species?: string) => errorText(code, species ? { speciesName: species } : {});

export function tamingControls(b: Beast, p: Panel, reload: () => void): Node[] {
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


// ---- Wallet ---------------------------------------------------------------------------------------------------------------------------
export async function openWallet(onClose?: () => void): Promise<void> {
  const p = openPanel("Wallet", "wallet", onClose); const r = await services.api.wallet(); if (!r.ok) { p.status.textContent = needStr(r.code); p.body.append(button("Close", p.close)); return; }
  const w = r.data!.wallet; const act = (title: string, items: unknown[], scale = 1) => h("div", { class: "card", style: "min-width:260px" }, h("b", {}, title), ...(items.length ? items.slice(0, 10).map((a) => h("div", { class: "muted" }, Object.entries(a as Record<string, unknown>).filter(([k]) => ["amount", "reason", "at"].includes(k)).map(([k, v]) => `${k}: ${k === "amount" ? Number(v) / scale : k === "at" ? String(v).slice(0, 19).replace("T", " ") : String(v)}`).join(" · "))) : [h("div", { class: "muted" }, "No activity yet.")]));
  p.body.append(h("div", { class: "card" }, h("b", {}, "BC (Beast Coins)"), h("div", { "data-testid": "wallet-bc" }, String(w.bc))), h("div", { class: "card" }, h("b", {}, "BE (Beast Energy)"), h("div", { "data-testid": "wallet-be" }, `${w.be.availableMicro / 1e6} available · ${w.be.holdMicro / 1e6} on hold`)), act("BC activity", w.bcActivity), act("BE activity", w.beActivity, 1e6), button("Close", p.close, "", "close-wallet"));
}

