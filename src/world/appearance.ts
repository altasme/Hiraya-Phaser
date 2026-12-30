// Tamer appearance (ENG, TAMER_PLAN section 3-4): ONE pure module for the options, the defaults and the mapping to what the server stores. Cosmetic only: no stats, no rules.
// The server (pinned backend) accepts exactly five appearance fields, each a stable id matching ^[a-z0-9_]{1,40}$, with no allowed-list: body_type, skin_tone, hair_style, hair_color, outfit.
// So today the six newer choices (eye style, eye colour, facial hair, top, pants, shoes) are PACKED into `outfit` ("fit_e1c2f0t3p1s2"). Every existing account has an old value there
// ("outfit_ph_01"), which decodes to the defaults, so nothing breaks. Moving to real server fields later changes only toServer/fromServer in this file.
export type Gender = 'male' | 'female';
export interface Look { gender: Gender; skin: number; hairStyle: number; hairColor: number; eyeStyle: number; eyeColor: number; facialHair: number; top: number; pants: number; shoes: number }
export interface ServerAppearance { body_type: string; skin_tone: string; hair_style: string; hair_color: string; outfit: string }
/** Option counts (TAMER_PLAN section 3, PROPOSED/approved by the Director). facialHair counts the "none" choice as 0 and is male only. */
export const COUNTS = { skin: 6, hairStyle: 4, hairColor: 6, eyeStyle: 3, eyeColor: 6, facialHair: 3, top: 3, pants: 3, shoes: 3 } as const;
/** Hair styles that are DRAWN (ART): the male has the classic cut (1) and the side-swept cut (2, the default for a new male Tamer); the female has one. COUNTS.hairStyle stays the server-side range. */
export const HAIR_STYLES: Record<Gender, number> = { male: 2, female: 1 };
export const START_HAIR: Record<Gender, number> = { male: 2, female: 1 };
export const BODY_ID: Record<Gender, string> = { male: 'body_ph_01', female: 'body_ph_02' };   // ASSUMPTION: 01 = male, 02 = female (the design lists "2 bodies"); PH_ names until ART/DES name them
export const DEFAULT_LOOK: Look = { gender: 'male', skin: 1, hairStyle: 1, hairColor: 1, eyeStyle: 1, eyeColor: 1, facialHair: 0, top: 1, pants: 1, shoes: 1 };
const pad2 = (n: number): string => String(n).padStart(2, '0');
const clamp = (n: number, lo: number, hi: number): number => (Number.isInteger(n) && n >= lo && n <= hi ? n : lo);

/** Forces a look into the allowed ranges (unknown values fall back to the first option; women have no facial hair). */
export function sanitize(l: Partial<Look>): Look {
  const gender: Gender = l.gender === 'female' ? 'female' : 'male';
  return {
    gender, skin: clamp(l.skin ?? 1, 1, COUNTS.skin), hairStyle: clamp(l.hairStyle ?? 1, 1, COUNTS.hairStyle), hairColor: clamp(l.hairColor ?? 1, 1, COUNTS.hairColor),
    eyeStyle: clamp(l.eyeStyle ?? 1, 1, COUNTS.eyeStyle), eyeColor: clamp(l.eyeColor ?? 1, 1, COUNTS.eyeColor),
    facialHair: gender === 'female' ? 0 : clamp(l.facialHair ?? 0, 0, COUNTS.facialHair), top: clamp(l.top ?? 1, 1, COUNTS.top), pants: clamp(l.pants ?? 1, 1, COUNTS.pants), shoes: clamp(l.shoes ?? 1, 1, COUNTS.shoes),
  };
}

/** What to send to / store on the server. Every id matches ^[a-z0-9_]{1,40}$. */
export function toServer(look: Look): ServerAppearance {
  const l = sanitize(look);
  return { body_type: BODY_ID[l.gender], skin_tone: `skin_ph_${pad2(l.skin)}`, hair_style: `hair_ph_${pad2(l.hairStyle)}`, hair_color: `color_ph_${pad2(l.hairColor)}`, outfit: `fit_e${l.eyeStyle}c${l.eyeColor}f${l.facialHair}t${l.top}p${l.pants}s${l.shoes}` };
}

const num = (s: string | undefined, prefix: string): number => { const m = new RegExp(`^${prefix}(\\d{1,2})$`).exec(s ?? ''); return m ? Number(m[1]) : NaN; };
/** Reads what the server returned. Missing, old or unknown values give the defaults for that part, so any existing account loads. */
export function fromServer(a: Partial<ServerAppearance> | null | undefined): Look {
  const x = a ?? {}; const fit = /^fit_e(\d)c(\d)f(\d)t(\d)p(\d)s(\d)$/.exec(x.outfit ?? '');
  return sanitize({
    gender: x.body_type === BODY_ID.female ? 'female' : 'male', skin: num(x.skin_tone, 'skin_ph_'), hairStyle: num(x.hair_style, 'hair_ph_'), hairColor: num(x.hair_color, 'color_ph_'),
    ...(fit ? { eyeStyle: Number(fit[1]), eyeColor: Number(fit[2]), facialHair: Number(fit[3]), top: Number(fit[4]), pants: Number(fit[5]), shoes: Number(fit[6]) } : {}),
  });
}

/** A short stable key for a look (texture cache, tests). */
export const lookKey = (l: Look): string => { const s = sanitize(l); return `${s.gender[0]}${s.skin}${s.hairStyle}${s.hairColor}${s.eyeStyle}${s.eyeColor}${s.facialHair}${s.top}${s.pants}${s.shoes}`; };
/** A random valid look from any [0,1) source (the creation screen passes Math.random; tests pass a seeded one). */
export function randomLook(rand: () => number, gender?: Gender): Look {
  const pick = (n: number, from = 1): number => from + Math.min(n - 1, Math.floor(rand() * n));
  const g: Gender = gender ?? (rand() < 0.5 ? 'male' : 'female');
  return sanitize({ gender: g, skin: pick(COUNTS.skin), hairStyle: pick(HAIR_STYLES[g]), hairColor: pick(COUNTS.hairColor), eyeStyle: pick(COUNTS.eyeStyle), eyeColor: pick(COUNTS.eyeColor), facialHair: g === 'male' ? Math.min(COUNTS.facialHair, Math.floor(rand() * (COUNTS.facialHair + 1))) : 0, top: pick(COUNTS.top), pants: pick(COUNTS.pants), shoes: pick(COUNTS.shoes) });
}
