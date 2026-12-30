// Plán města: na co hráč ukazuje. Bublina i klik se ptají tady, ať vždycky mluví o tomtéž.
import type { Estate } from '../world/estate';

export type Obdelnik = [number, number, number, number];
type Dum = Pick<Estate['blds'][0], 'id' | 'x' | 'z' | 'dir' | 'L' | 'D' | 'floors' | 'vyska' | 'tpl'>;
/** Jak je plán zrovna posunutý a přiblížený; YS a HS je sklon a výška. */
export interface Pohled {
  k: number;
  ox: number;
  oy: number;
  W: number;
  H: number;
  YS: number;
  HS: number;
}
/** Jak vysoký je dům na plánu; věž v Moskvě by se celá nevešla. */
export const vyskaD = (b: { vyska?: number; floors: number }) => (b.vyska ? 58 : b.floors * 2.8);
/** Domy v pořadí, v jakém se kreslí: vepředu stojí ten poslední. */
export const odzadu = <T extends { x: number; z: number }>(L: readonly T[]) => [...L].sort((a, z) => a.x + a.z - (z.x + z.z));
/** Dům pod myší a který jeho vchod. Bod se převede na zem i do každé výšky; kde se domy překrývají, platí ten nakreslený nahoře. */
export function dumPodMysi(C: { w: number; h: number; blds: Dum[] }, v: Pohled, zna: (id: number) => boolean, px: number, py: number) {
  for (const q of odzadu(C.blds).reverse()) {
    const w = q.dir ? q.D : q.L,
      d = q.dir ? q.L : q.D;
    // střed plánu se s výškou posouvá po úhlopříčce: X i Z rostou stejně, stačí najít nejvyšší výšku, ve které bod ještě padne do půdorysu
    const u = (px - v.W / 2 - v.ox) / v.k,
      s = (py - v.H / 2 - 26 - v.oy) / (v.k * v.YS),
      X0 = (u + s) / 2 + C.w / 2,
      Z0 = (s - u) / 2 + C.h / 2,
      n = v.HS / v.YS / 2,
      // neznámý dům je na plánu jen půdorys
      h = Math.min(zna(q.id) ? vyskaD(q) : 0, (q.x + w - X0) / n, (q.z + d - Z0) / n),
      X = X0 + h * n,
      Z = Z0 + h * n;
    if (h < 0 || X < q.x || Z < q.z) continue;
    let sec = 0,
      t = q.dir ? q.z + d - Z : X - q.x;
    while (sec < q.tpl.length - 1 && t >= q.tpl[sec].rows[0].length) t -= q.tpl[sec++].rows[0].length;
    return { b: q.id, sec };
  }
  return null;
}
/**
 * Nahoře leží špendlíky a jména, pak tečky vchodů, pod nimi domy.
 * Teprve na volné ploše stačí být u vchodu blízko; prstem o něco méně přesně.
 */
export function vyberCil<M, E>(
  m: M | undefined,
  jmena: { r: Obdelnik; m?: M; b?: number }[],
  vchody: { en: E; d: number; /** má u sebe odznak úkolu */ znak: boolean }[],
  dum: () => { b: number; sec: number } | null,
  px: number,
  py: number,
  prst = false
): { m?: M; en?: E; b?: number; sec?: number } {
  if (m) return { m };
  const o = prst ? 5 : 1,
    j = jmena.findLast(({ r }) => px > r[0] - o && px < r[2] + o && py > r[1] - o && py < r[3] + o);
  if (j?.m) return { m: j.m };
  const v = vchody.reduce<(typeof vchody)[0] | undefined>((a, q) => (!a || q.d < a.d ? q : a), undefined);
  if (v && !j && v.d < (v.znak ? 14 : 8)) return { en: v.en };
  const D = dum();
  // jméno domu platí za celý dům; vchod pod ním se vybere podle místa, kam hráč míří
  if (j) return { b: j.b, sec: D?.b === j.b ? D?.sec : undefined };
  if (D) return D;
  return { en: v && v.d < (prst ? 30 : 16) ? v.en : undefined };
}
