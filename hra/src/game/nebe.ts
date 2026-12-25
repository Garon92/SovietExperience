// Nebe nad městem: slunce podle zeměpisné šířky a dne v roce, světlo kraje a co padá z mraků.
import { MOODS, mixMood, Mood } from '../render/engine';
import { S, SNEZI, cityS, clamp, dayN, hour, storm, temp, pocasi } from '../core/state';
import { lerp } from '../core/rng';
import { misto } from '../data/mista';
import { sezona } from '../world/sezona';
import { obdobi } from '../core/state';
const DEG = Math.PI / 180,
  POLEDNE = 12.6;
const sirka = () => misto(cityS()?.id || '')?.lat ?? 55;
/** Sklon slunce: rok má 28 dní, uprostřed zimy je čtvrtý. */
const sklon = (d: number) => -23.4 * Math.cos(((((d - 1) % 28) + 0.5 - 3.5) / 28) * 2 * Math.PI);
/** Výška slunce nad obzorem ve stupních. */
export function slunce(h = hour(), lat = sirka(), d = dayN()): number {
  const f = lat * DEG,
    s = sklon(d) * DEG;
  return Math.asin(Math.sin(f) * Math.sin(s) + Math.cos(f) * Math.cos(s) * Math.cos((h - POLEDNE) * 15 * DEG)) / DEG;
}
/** Kolik je tmy: 0 den, 1 noc. Za polární noci je i v poledne jen šero, v bílých nocích se nesetmí. */
export const tma = (h = hour()) => clamp((3.5 - slunce(h)) / 12.5, 0, 1);
/** Sudy a ohniště na ulici hoří, když je zima nebo tma. Za horkého dne by u nich nikdo nestál. */
export const ohneHori = () => temp() < 17 || tma() > 0.25;
/** Ikona oblohy: slunce, šero (za polárního dne i v poledne), nebo měsíc. */
export const obloha = (e = slunce()) => (e > -0.8 ? 'sun' : e > -7 ? 'sero' : 'moon');
/** Hodiny, kdy se během dne mění světlo; null = ten den to nenastane. */
export function hodiny(lat = sirka(), d = dayN()): { up: number | null; dark: number | null } {
  const f = lat * DEG,
    s = sklon(d) * DEG,
    c = (Math.sin(-1 * DEG) - Math.sin(f) * Math.sin(s)) / (Math.cos(f) * Math.cos(s));
  if (c > 1 || c < -1) return { up: null, dark: null };
  const w = Math.acos(c) / DEG / 15;
  return { up: POLEDNE - w, dark: POLEDNE + w };
}
/** Co kraj dělá se světlem: barvy, opar, sytost. Každý má vypadat jinak už z dálky. */
const SVETLO: Record<string, { barva: number; k: number; opar?: number; mlha?: number; syt?: number; tep?: number; jas?: number }> = {
  sever: { barva: 0x7fa6d8, k: 0.16, mlha: 0.02, syt: 0.95 },
  stred: { barva: 0xa7a59a, k: 0.08, opar: 0.05 },
  povolzi: { barva: 0xb8c4c0, k: 0.12, mlha: 0.06 },
  ural: { barva: 0xc08a5a, k: 0.16, opar: 0.14, syt: 0.94 },
  zsibir: { barva: 0x9aa884, k: 0.16, mlha: 0.1, opar: 0.08 },
  vsibir: { barva: 0x86a890, k: 0.14, mlha: 0.04, syt: 1.05 },
  jakut: { barva: 0x9cc4ec, k: 0.24, opar: 0.12, syt: 0.88, jas: 1.05 },
  dalny: { barva: 0x93a8b8, k: 0.18, mlha: 0.14, opar: 0.08 },
  jih: { barva: 0xe0c48a, k: 0.18, syt: 1.06, tep: 0.03 },
  ukraj: { barva: 0xa8b070, k: 0.2, opar: 0.08, syt: 0.96 },
  pobalti: { barva: 0xa0b4b8, k: 0.16, mlha: 0.12, syt: 0.96 },
  kavkaz: { barva: 0xe8b98a, k: 0.18, syt: 1.1, tep: 0.03 },
  kazach: { barva: 0xe4d0a0, k: 0.22, opar: 0.12, syt: 0.94, tep: 0.02 },
  asie: { barva: 0xf0b468, k: 0.24, syt: 1.12, tep: 0.05, jas: 1.04 }
};
const mix = (a: number, b: number, t: number) => {
  const c = (s: number) => Math.round(lerp((a >> s) & 255, (b >> s) & 255, t)) << s;
  return c(16) | c(8) | c(0);
};
/** Jak je na zemi mokro: déšť vsakuje tři hodiny, na jaře taje sníh. */
export function mokro(): number {
  const c = cityS();
  if (!c) return 0;
  let m = 0;
  for (let k = 0; k < 4; k++) {
    const p = pocasi(S.t - k * 55);
    if (p.druh === 'dest') m = Math.max(m, p.sila * (1 - k * 0.24));
  }
  const s = c.kraj ? sezona(c.kraj, obdobi()) : null,
    T = temp();
  if (obdobi() === 1 && s && s.snih > 0.04 && T > -2) m = Math.max(m, 0.55);
  // obleva i uprostřed zimy
  else if (s && s.snih > 0.04 && T > 1) m = Math.max(m, 0.4);
  return T < -3 ? 0 : clamp(m, 0, 1);
}
/** Kolik toho počasí ubere z dohledu (1 = nic). */
export const dohled = () => {
  const p = pocasi();
  return 1 - p.sila * ({ dest: 0.14, mlha: 0.42, prach: 0.5, snih: 0, '': 0 } as Record<string, number>)[p.druh];
};
export const POCASI: Record<string, [string, string, string]> = {
  snih: ['Sněží', 'snow', 'Stopy rychle mizí.'],
  dest: ['Prší', 'dest', 'Mokré šaty studí. Hůř tě vidí i slyší.'],
  prach: ['Prach', 'step', 'Nevidíš daleko. Ani oni. Víc se pije.'],
  mlha: ['Mlha', 'mlha', 'Vidíš jen pár kroků. Ostatní taky.'],
  vanice: ['Vánice', 'snow', 'Zalez domů. Nic není vidět a mrzne.']
};
/** Síla polární záře 0–1: za jasné noci na severu, vlní se během noci. */
export function zare(): number {
  const lat = sirka(),
    e = slunce();
  if (e > -6 || lat < 60) return 0;
  const p = pocasi();
  return clamp((lat - 60) / 7, 0, 1) * (0.5 + 0.5 * Math.sin(S.t / 23)) * clamp((-6 - e) / 6, 0, 1) * (p.druh ? 1 - p.sila : 1) * (1 - storm());
}
/** Světlo venku teď: noc, úsvit, den a soumrak podle výšky slunce, přes to barva kraje. */
export function naladaVenku(): Mood {
  const e = slunce(),
    h = hour(),
    M = MOODS,
    kraj = M[h < POLEDNE ? 'usvit' : 'soumrak'],
    c = cityS();
  let m: Mood = e < -9 ? M.noc : e < -1 ? mixMood(M.noc, kraj, (e + 9) / 8) : e < 9 ? mixMood(kraj, M.den, (e + 1) / 10) : M.den;
  const k = SVETLO[c.kraj || ''];
  m = { ...m };
  if (k) {
    m.sun = mix(m.sun, k.barva, k.k);
    m.haze = mix(m.haze, k.barva, k.k * 0.8);
    m.sky = mix(m.sky, k.barva, k.k * 0.6);
    m.hazeA = Math.min(1, m.hazeA + (k.opar || 0));
    m.fog += k.mlha || 0;
    m.sat *= k.syt || 1;
    m.warm += k.tep || 0;
    m.expo *= k.jas || 1;
  }
  // polární záře: noc na severu se pomalu přelévá do zelena
  const z = zare();
  if (z > 0) {
    m.sky = mix(m.sky, 0x3fae7c, z * 0.6);
    m.haze = mix(m.haze, 0x1f5a4a, z * 0.35);
    m.hemI *= 1 + z * 0.22;
  }
  const s = c.kraj ? sezona(c.kraj, obdobi()) : null;
  // za jasna poletuje jen jinovatka a jen v mrazu, na oblevě nic
  m.snow = s && s.snih < 0.25 ? 0 : m.snow * 0.7 * clamp((1 - temp()) / 3, 0, 1);
  m.mraky = 0.32;
  const b = storm();
  if (b)
    m = {
      ...m,
      hazeA: lerp(m.hazeA, 1, b),
      snow: 1,
      sunI: m.sunI * (1 - b * 0.72),
      hemI: m.hemI * (1 - b * 0.12),
      vig: lerp(m.vig, 0.9, b),
      sat: m.sat * (1 - b * 0.45),
      cold: m.cold + b * 0.1
    };
  const { druh, sila: q } = pocasi(),
    den = 1 - tma(h);
  // holá zem odrazí míň světla než sníh, oko si na to přivykne
  if (s) m.expo *= 1 + (1 - clamp(s.snih / 0.5, 0, 1)) * (0.08 + 0.14 * den);
  if (druh === 'snih' && !b) {
    const p = clamp(q / SNEZI, 0, 1);
    m = {
      ...m,
      snow: lerp(m.snow, 0.95, p),
      sunI: m.sunI * (1 - p * 0.38),
      sat: m.sat * (1 - p * 0.08),
      hazeA: lerp(m.hazeA, 0.9, p * 0.4),
      fog: m.fog + p * 0.05,
      sky: mix(m.sky, 0xaab8c2, p * 0.35 * (1 - tma(h)))
    };
  } else if (druh === 'dest')
    m = {
      ...m,
      snow: 0.9 * q,
      sunI: m.sunI * (1 - q * 0.62),
      // zatažené nebe svítí ze všech stran: přes den je v dešti šedo, ne tma
      hemI: m.hemI * (1 + q * (0.04 + 0.5 * den)),
      sat: m.sat * (1 - q * 0.14),
      hazeA: lerp(m.hazeA, 0.85, q * (0.6 - 0.25 * den)),
      fog: m.fog + q * (0.1 - 0.04 * den),
      sky: mix(m.sky, 0x6f8494, q * 0.4)
    };
  else if (druh === 'mlha')
    m = {
      ...m,
      fog: m.fog + q * 0.55,
      hazeA: lerp(m.hazeA, 1, q * 0.75),
      sunI: m.sunI * (1 - q * 0.5),
      hemI: m.hemI * (1 + q * 0.25 * den),
      sat: m.sat * (1 - q * 0.22),
      haze: mix(m.haze, 0xa9b4ba, q * 0.3 * (1 - tma(h)))
    };
  else if (druh === 'prach')
    m = {
      ...m,
      snow: 0.95 * q,
      haze: mix(m.haze, 0xb08a52, q * 0.6 * (1 - tma(h) * 0.7)),
      sun: mix(m.sun, 0xffb060, q * 0.5),
      sky: mix(m.sky, 0xa88858, q * 0.5),
      hazeA: lerp(m.hazeA, 1, q * 0.85),
      fog: m.fog + q * 0.2,
      sunI: m.sunI * (1 - q * 0.4),
      warm: m.warm + q * 0.05
    };
  return m;
}
/** Uvnitř: přes den trochu světla z oken, v podzemí jen to, co svítí. */
export function naladaUvnitr(f: number): Mood {
  const M = MOODS.dum,
    n = tma();
  if (f >= 0) {
    // ve dne jde okny světlo: dům není černá díra a za okny je opravdu den
    const V = naladaVenku(),
      noc = { ...M, hemI: M.hemI * (1.12 - n * 0.3), sunI: M.sunI * (1.1 - n * 0.5) };
    return mixMood(
      noc,
      { ...V, hemI: V.hemI * 2.7, sunI: V.sunI * 0.85, hazeA: 0.36, vig: 0.42, snow: 0, mraky: 0, fog: 0, expo: 1.08, cold: 0.05 },
      (1 - n) * 0.85
    );
  }
  const h = Math.min(1, -f / 4);
  return {
    ...M,
    sun: 0x8fa6b4,
    sunI: 0.7 - h * 0.15,
    sky: 0x6a7f8b,
    gnd: 0x40362e,
    hemI: 3.1 - h * 0.4,
    haze: 0x05070a,
    hazeA: 0.42,
    bg: 0x020304,
    vig: 0.8,
    sat: 0.84,
    cold: 0.2,
    warm: 0.05,
    expo: 1.16
  };
}
