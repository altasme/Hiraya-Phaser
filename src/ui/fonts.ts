// ?ui=test fonts (QA UI plan): Fredoka 600/700 headings, Nunito 700/800 body, latin subsets, SIL OFL (licences beside the files). Loaded before the first screen so Phaser text is measured with them.
import { UI_TEST } from './flag';
const FACES: [string, number, string][] = [['Fredoka', 600, 'fredoka-latin-600-normal'], ['Fredoka', 700, 'fredoka-latin-700-normal'], ['Nunito', 700, 'nunito-latin-700-normal'], ['Nunito', 800, 'nunito-latin-800-normal']];
export async function loadUiFonts(): Promise<void> {
  if (!UI_TEST || typeof document === 'undefined') return;
  const base = (import.meta.env.BASE_URL ?? '/') + 'assets/fonts/ui/';
  const css = FACES.map(([f, w, file]) => `@font-face{font-family:"${f}";font-weight:${w};font-style:normal;font-display:block;src:url("${base}${file}.woff2") format("woff2")}`).join('');
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  await Promise.all(FACES.map(([f, w]) => document.fonts.load(`${w} 16px "${f}"`))).catch(() => undefined);
}
