// Small DOM overlay helpers for menu panels (Party, Collection, Tamer Center, Harvest, Wallet, forms). DES owns the behavior; ART restyles the CSS classes.
const root = (): HTMLElement => document.getElementById("ui")!;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: Array<Node | string>): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === "class") e.className = v; else e.setAttribute(k, v); }
  for (const c of kids) e.append(c);
  return e;
}
export function button(label: string, onClick: () => void | Promise<void>, cls = "", id = ""): HTMLButtonElement {
  const b = h("button", { ...(cls ? { class: cls } : {}), ...(id ? { id, "data-testid": id } : {}), type: "button" }, label);
  b.addEventListener("click", () => { if (b.disabled) return; void onClick(); }); return b;
}
export interface Panel { el: HTMLElement; close(): void; body: HTMLElement; status: HTMLElement }
let open: Panel | null = null;
export const currentPanel = (): Panel | null => open;
export function openPanel(title: string, id: string, onClose?: () => void): Panel {
  open?.close();
  const status = h("div", { class: "muted", "data-testid": "panel-status" }); const body = h("div", { class: "row" });
  const el = h("div", { class: "panel", "data-testid": id }, h("h2", {}, title), status, body);
  const p: Panel = { el, body, status, close: () => { el.remove(); if (open === p) open = null; onClose?.(); } };
  root().append(el); open = p; return p;
}
export function toast(text: string, ms = 4000): void { const t = h("div", { class: "toast", "data-testid": "toast" }, text); root().append(t); setTimeout(() => t.remove(), ms); }
export function pct(hp: number, max: number): HTMLElement { const b = h("div", { class: "bar" }); const i = h("i"); i.style.width = `${max > 0 ? Math.max(0, Math.min(100, (hp / max) * 100)) : 0}%`; b.append(i); return b; }
