// Celý vlak najednou: lokomotivy vpředu, hlavní stroj, vagony a postrky vzadu. Stejně ho kreslí dvůr, film z cesty, jízda zevnitř i obrázky.
import type { GB } from '../render/geo';
import { lokV } from '../data/tuning';
import { VAG_L } from '../data/vagony';
import { AUTA3D, DEF_AUTA } from './auta3d';
import { rng } from '../core/rng';
import { vuzZvenku, ROZTEC } from './vagony3d';
import { mezivozi } from './vozy-pancir';

/** Samotná lokomotiva bez pevných vagonů: od, do podél X v souřadnicích jejího modelu. */
export const SAMA: Record<string, [number, number]> = {
  motorova: [-3.62, 3.62],
  parni: [-4.0, 10.5],
  vlak: [0.22, 11.05],
  obrneny: [-4.05, 4.55],
  kolos: [0.55, 13.0]
};
export const MEZERA = 0.3;
export const delkaSame = (t: string) => (SAMA[t] ? SAMA[t][1] - SAMA[t][0] : 0);
/** Hlavní stroj i s pevnými vozy: poloviční délka. */
export const pulStroje = (t: string) => (DEF_AUTA[t as keyof typeof DEF_AUTA]?.w ?? 6) / 2;
/** O kolik je vlak vpředu a vzadu delší kvůli dalším lokomotivám. */
export const delkaNavic = (up?: string[]): [number, number] => {
  const { vpredu, vzadu } = lokV(up),
    d = (L: string[]) => L.reduce((a, t) => a + delkaSame(t) + MEZERA, 0);
  return [d(vpredu), d(vzadu)];
};
/** Jeden stroj se vším, co je na něm namontované. */
const stroj = (g: GB, k: string, s: number, o: object) => {
  const r = g.r;
  g.r = rng(s);
  AUTA3D[k]?.(g, rng(s + 1), o as Parameters<(typeof AUTA3D)[string]>[2]);
  g.r = r;
};
const BEZ_PLUHU = /^(pluh\d?|c:.*)$/,
  JEN_HLAVNI = /^(radio\d?|skrys\d?|korba\d?|j:.*)$/;
export interface CelekO {
  up?: string[];
  on?: boolean;
  st?: number;
  nak?: number;
  vrak?: boolean;
  bezKoleji?: boolean;
  /** seed modelu */ s?: number;
}
/** Střed hlavního stroje je v nule. Vrátí x, kde vlak vpředu končí. */
export function strojeVpredu(g: GB, t: string, o: CelekO): number {
  const up = o.up || [],
    { vpredu } = lokV(up),
    s = o.s ?? 7;
  stroj(g, t, s, { ...o, up: vpredu.length ? up.filter(u => !BEZ_PLUHU.test(u)) : up } as object);
  let x = pulStroje(t);
  vpredu.forEach((k, i) => {
    const [a, b] = SAMA[k] || [0, 0],
      cele = i === vpredu.length - 1,
      u = up.filter(q => !JEN_HLAVNI.test(q) && (cele || !BEZ_PLUHU.test(q)));
    x += MEZERA;
    g.at(x - a, 0, 0, g => stroj(g, k, s + 13 * (i + 1), { ...o, nak: 0, up: u, jen: true } as object));
    x += b - a;
  });
  return x;
}
/** Postrky: stojí za posledním vozem a dívají se dozadu. `x` = kde začínají. */
export function strojeVzadu(g: GB, x: number, o: CelekO): number {
  const up = o.up || [],
    { vzadu } = lokV(up),
    s = o.s ?? 7;
  vzadu.forEach((k, i) => {
    const [a, b] = SAMA[k] || [0, 0];
    x -= MEZERA;
    const u = up.filter(q => !JEN_HLAVNI.test(q) && !BEZ_PLUHU.test(q));
    g.push()
      .t(x + a, 0, 0)
      .ry(Math.PI);
    stroj(g, k, s + 17 * (i + 1), { ...o, nak: 0, up: u, jen: true } as object);
    g.pop();
    x -= b - a;
  });
  return x;
}
/** Kde má který stroj komín nebo výfuk a jestli z něj jde pára. */
const KOMIN: Record<string, [number, number, boolean]> = {
  motorova: [-2.6, 2.9, false],
  parni: [8.6, 4.6, true],
  vlak: [7, 4.2, false],
  obrneny: [2.9, 4.4, true],
  kolos: [3.9, 4.2, false]
};
interface Komin {
  x: number;
  y: number;
  para: boolean;
}
/** Který stroj jede úplně vpředu a kde má střed. */
export function celoVlaku(t: string, up?: string[]): { t: string; x: number } {
  let x = pulStroje(t),
    q = { t, x: 0 };
  for (const k of lokV(up).vpredu) {
    x += MEZERA;
    q = { t: k, x: x - (SAMA[k]?.[0] ?? 0) };
    x += delkaSame(k);
  }
  return q;
}
/** Komíny všech strojů: vpředu od středu hlavního stroje, vzadu od místa, kde postrky začínají. */
export function kominy(t: string, up?: string[]): { vpredu: Komin[]; vzadu: Komin[] } {
  const { vpredu, vzadu } = lokV(up),
    K = (k: string, x: number, s = 1): Komin[] => (KOMIN[k] ? [{ x: x + s * KOMIN[k][0], y: KOMIN[k][1], para: KOMIN[k][2] }] : []);
  let x = pulStroje(t);
  const P = K(t, 0);
  for (const k of vpredu) {
    x += MEZERA;
    P.push(...K(k, x - (SAMA[k]?.[0] ?? 0)));
    x += delkaSame(k);
  }
  const Z: Komin[] = [];
  x = 0;
  for (const k of vzadu) {
    x -= MEZERA;
    Z.push(...K(k, x + (SAMA[k]?.[0] ?? 0), -1));
    x -= delkaSame(k);
  }
  return { vpredu: P, vzadu: Z };
}
/** Vagony za hlavním strojem a postrky za nimi. Vrátí x, kde vlak vzadu končí. */
export function zaStrojem(g: GB, t: string, vag: string[], o: CelekO): number {
  let x = -pulStroje(t) - 0.5;
  vag.forEach((id, i) => {
    vuzZvenku(g, id, x - VAG_L / 2 - i * ROZTEC, { on: o.on, up: o.up, i });
    mezivozi(g, x - i * ROZTEC + (i ? (ROZTEC - VAG_L) / 2 : 0.25), i ? ROZTEC - VAG_L : 0.5, o.up, i > 0);
  });
  if (vag.length) x -= vag.length * ROZTEC;
  return strojeVzadu(g, x, o);
}
/** Celý vlak s hlavním strojem v nule: od, do. */
export function celyVlak(g: GB, t: string, vag: string[], o: CelekO): [number, number] {
  const b = strojeVpredu(g, t, o);
  return [zaStrojem(g, t, vag, o), b];
}
/** Jak je vlak dlouhý, bez kreslení: kolik zabírá za středem hlavního stroje a před ním. */
export const rozmeryVlaku = (t: string, vag: string[], up?: string[]): [number, number] => {
  const [p, z] = delkaNavic(up);
  return [pulStroje(t) + (vag.length ? 0.5 + vag.length * ROZTEC : z ? 0.5 : 0) + z, pulStroje(t) + p];
};
