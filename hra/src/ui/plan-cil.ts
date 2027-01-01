// Plán města: na co hráč ukazuje. Bublina i klik se ptají tady, ať vždycky mluví o tomtéž.
import type { Estate } from '../world/estate';

export type Obdelnik = [number, number, number, number];
type Dum = Pick<Estate['blds'][0], 'id' | 'x' | 'z' | 'dir' | 'L' | 'D' | 'floors' | 'vyska' | 'tpl' | 'top'>;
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
/** Kus domu na plánu: obyčejný je vcelku, pobořený po vchodech, každý tak vysoký, kam až v něm vedou schody. */
export interface Kus {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  /** který vchod; celý dům = -1 */ sec: number;
  /** kus střechy chybí */ zbor: boolean;
}
/** Z čeho se dům skládá, odzadu dopředu. */
export function kusyD(b: Dum): Kus[] {
  const w = b.dir ? b.D : b.L,
    d = b.dir ? b.L : b.D,
    h = vyskaD(b);
  if (b.vyska || !b.top?.some(t => t != null && t < b.floors)) return [{ x: b.x, z: b.z, w, d, h, sec: -1, zbor: false }];
  let U = 0;
  return odzadu(
    b.tpl.map((t, sec) => {
      const u = U,
        // poslední vchod drží až k rohu, ať mezi kusy nezbude škvíra
        tw = sec === b.tpl.length - 1 ? b.L - u : t.rows[0].length,
        pater = b.top![sec] ?? b.floors;
      U += tw;
      return {
        ...(b.dir ? { x: b.x, z: b.z + d - u - tw, w, d: tw } : { x: b.x + u, z: b.z, w: tw, d }),
        h: pater * 2.8,
        sec,
        zbor: pater < b.floors
      };
    })
  );
}
/** Dům pod myší a který jeho vchod. Bod se převede na zem i do každé výšky; kde se domy překrývají, platí ten nakreslený nahoře. */
export function dumPodMysi(C: { w: number; h: number; blds: Dum[] }, v: Pohled, zna: (id: number) => boolean, px: number, py: number) {
  for (const b of odzadu(C.blds).reverse())
    for (const q of kusyD(b).reverse()) {
      // střed plánu se s výškou posouvá po úhlopříčce: X i Z rostou stejně, stačí najít nejvyšší výšku, ve které bod ještě padne do půdorysu
      const u = (px - v.W / 2 - v.ox) / v.k,
        s = (py - v.H / 2 - 26 - v.oy) / (v.k * v.YS),
        X0 = (u + s) / 2 + C.w / 2,
        Z0 = (s - u) / 2 + C.h / 2,
        n = v.HS / v.YS / 2,
        // neznámý dům je na plánu jen půdorys
        h = Math.min(zna(b.id) ? q.h : 0, (q.x + q.w - X0) / n, (q.z + q.d - Z0) / n),
        X = X0 + h * n,
        Z = Z0 + h * n;
      if (h < 0 || X < q.x || Z < q.z) continue;
      if (q.sec >= 0) return { b: b.id, sec: q.sec };
      let sec = 0,
        t = b.dir ? b.z + q.d - Z : X - b.x;
      while (sec < b.tpl.length - 1 && t >= b.tpl[sec].rows[0].length) t -= b.tpl[sec++].rows[0].length;
      return { b: b.id, sec };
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
