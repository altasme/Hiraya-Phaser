// DOM presentation helpers (ART): Beast portraits for the panels and the card-dock styling of the battle action bar. Behaviour stays DES's: this file only changes how existing elements look.
import { portraitUrl } from "./beasts";
import { ACCENT } from "./battle_style";
import { services } from "../services";
import { nameOf } from "../data/names";

const hex = (n: number): string => "#" + n.toString(16).padStart(6, "0");

/** Approved portrait of a species (identity comes from the server's species id). */
export function portraitImg(species: string, size: "sm" | "lg" = "sm"): HTMLImageElement {
  const i = document.createElement("img"); i.src = portraitUrl(species); i.alt = nameOf(species); i.className = `portrait ${size}`; i.loading = "lazy"; i.decoding = "async"; i.draggable = false;
  return i;
}
export function logoImg(): HTMLImageElement { const i = document.createElement("img"); i.src = "assets/brand/hiraya__logo_cutout_v1.png"; i.alt = "Hiraya Wildlands"; i.className = "logo"; i.draggable = false; return i; }

/**
 * Turns the battle action bar into a card dock: card buttons become card tiles (cost gem, element colour, strong/resisted arrow), everything else stays a button in a second row.
 * Installed once per bar: the bar is rebuilt by DES's code on every state change and this regroups it each time. Handlers and test ids are untouched.
 */
export function decorateActionBar(bar: HTMLElement): void {
  const run = (): void => { obs.disconnect(); regroup(bar); obs.observe(bar, { childList: true }); };
  const obs = new MutationObserver(run); run();
}
function regroup(bar: HTMLElement): void {
  const kids = Array.from(bar.children).filter((c) => !c.classList.contains("dock-row"));
  if (!kids.length) return;
  const info = kids.filter((c) => c.tagName === "SPAN"), buttons = kids.filter((c): c is HTMLButtonElement => c.tagName === "BUTTON");
  const cards = buttons.filter((b) => (b.dataset["testid"] ?? "").startsWith("card-")), others = buttons.filter((b) => !cards.includes(b));
  for (const b of cards) tile(b);
  const rowInfo = document.createElement("div"); rowInfo.className = "dock-row dock-info"; rowInfo.append(...info);
  const rowCards = document.createElement("div"); rowCards.className = "dock-row dock-cards"; rowCards.append(...cards);
  const rowActs = document.createElement("div"); rowActs.className = "dock-row dock-actions"; rowActs.append(...others);
  bar.replaceChildren(...[rowInfo, rowCards, rowActs].filter((r) => r.children.length));
}
function tile(b: HTMLButtonElement): void {
  if (b.dataset["tile"]) return; b.dataset["tile"] = "1";
  const label = b.textContent ?? ""; const m = /^(.*) \((\d+|\?) AP\)(?: ([▲▼]))?$/.exec(label); const id = (b.dataset["testid"] ?? "").replace("card-", "");
  const cd = services.data.cards[id]; const col = hex(ACCENT[cd?.element ?? "none"] ?? ACCENT["none"]!);
  b.classList.add("card-tile"); b.style.setProperty("--accent", col); b.setAttribute("aria-label", label); b.dataset["element"] = cd?.element ?? "none";
  const gem = document.createElement("span"); gem.className = "gem"; gem.textContent = m?.[2] ?? "?";
  const nm = document.createElement("span"); nm.className = "nm"; nm.textContent = m?.[1] ?? label;
  const meta = document.createElement("span"); meta.className = "meta"; meta.textContent = `${(cd?.category ?? "").replace(/^./, (c) => c.toUpperCase())}${cd?.power ? " · " + cd.power : ""}`;
  const kids: Node[] = [gem, nm, meta];
  if (m?.[3]) { const e = document.createElement("span"); e.className = m[3] === "▲" ? "eff up" : "eff down"; e.textContent = m[3] === "▲" ? "Strong" : "Resisted"; kids.push(e); }
  b.replaceChildren(...kids);
}
