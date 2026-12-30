// Celý vlak najednou: hlavní stroj v čele, za ním přípřež, vagony a postrky vzadu. Stejně ho kreslí dvůr, film z cesty, jízda zevnitř i obrázky.
// Hlavní stroj jede vždycky první: na něm je nátěr, jméno, pluh i ozdoba a na něj míří kamery.
import type { GB } from '../render/geo';
import { lokV } from '../data/tuning';
import { VAG_L } from '../data/vagony';
import { AUTA3D, DEF_AUTA } from './auta3d';
import { rng } from '../core/rng';
import { PLOSINA, vuzZvenku, ROZTEC } from './vagony3d';
import { bezMechu } from './vozy-pancir';
import { mechVen, mustekVen, plosinaVen, spojka } from './spojeni';

/** Samotná lokomotiva bez pevných vagonů: od, do podél X v souřadnicích jejího modelu. */
export const SAMA: Record<string, [number, number]> = {
  motorova: [-3.62, 3.62],
  parni: [-4.0, 10.5],
  vlak: [0.22, 11.05],
  obrneny: [-4.05, 4.55],
  kolos: [0.55, 13.0]
};
/** Mezi talíři nárazníků dvou spojených strojů. */
export const MEZERA = 0.03;
/** Kde má hlavní stroj i s pevnými vozy zadní nárazníky: tam se zapojuje první vagon nebo přípřež. */
const ZAD: Record<string, number> = { motorova: 3.62, parni: 10.97, vlak: 11.06, obrneny: 12.46, kolos: 12.96 };
export const zadStroje = (t: string) => ZAD[t] ?? pulStroje(t);
/** Od nárazníků před vagonem ke stěně vagonu. */
const PRED_VOZEM = (ROZTEC - VAG_L) / 2;
/** Osa spřáhla nad zemí. */
const OSA = 1.0;
export const delkaSame = (t: string) => (SAMA[t] ? SAMA[t][1] - SAMA[t][0] : 0);
/** Hlavní stroj i s pevnými vozy: poloviční délka. */
export const pulStroje = (t: string) => (DEF_AUTA[t as keyof typeof DEF_AUTA]?.w ?? 6) / 2;
/** O kolik je vlak delší kvůli dalším lokomotivám: hned za hlavním strojem a úplně vzadu. */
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
/** Hlavní stroj se středem v nule a přípřež za ním. Vrátí x, kde přípřež končí. */
export function strojeVpredu(g: GB, t: string, o: CelekO): number {
  const up = o.up || [],
    { vpredu } = lokV(up),
    s = o.s ?? 7,
    u = up.filter(q => !JEN_HLAVNI.test(q) && !BEZ_PLUHU.test(q));
  stroj(g, t, s, { ...o, up } as object);
  let x = -zadStroje(t);
  vpredu.forEach((k, i) => {
    const [a, b] = SAMA[k] || [0, 0];
    spojka(g, x - MEZERA / 2, OSA, { up, stroje: true });
    x -= MEZERA;
    g.at(x - b, 0, 0, g => stroj(g, k, s + 13 * (i + 1), { ...o, nak: 0, up: u, jen: true } as object));
    x -= b - a;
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
    spojka(g, x - MEZERA / 2, OSA, { up, stroje: i > 0 });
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
/** Komíny všech strojů: vpředu od středu hlavního stroje, vzadu od místa, kde postrky začínají. */
export function kominy(t: string, up?: string[]): { vpredu: Komin[]; vzadu: Komin[] } {
  const { vpredu, vzadu } = lokV(up),
    K = (k: string, x: number, s = 1): Komin[] => (KOMIN[k] ? [{ x: x + s * KOMIN[k][0], y: KOMIN[k][1], para: KOMIN[k][2] }] : []);
  let x = -zadStroje(t);
  const P = K(t, 0);
  for (const k of vpredu) {
    x -= MEZERA;
    P.push(...K(k, x - (SAMA[k]?.[1] ?? 0)));
    x -= delkaSame(k);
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
/** Spojení vozu `i` s tím před ním: mezi zavřenými vozy je krytý měch, k plošině vede jen můstek s řetězem. x = střed mezery. */
export function meziVozy(g: GB, vag: string[], i: number, x: number, up?: string[]) {
  spojka(g, x, OSA, { up });
  (bezMechu(vag[i - 1], vag[i]) ? mustekVen : mechVen)(g, x, PRED_VOZEM);
}
/** Vagony za lokomotivami a postrky za nimi. Vrátí x, kde vlak vzadu končí. */
export function zaStrojem(g: GB, t: string, vag: string[], o: CelekO): number {
  let x = -zadStroje(t) - delkaNavic(o.up)[0];
  // tudy se nastupuje: stejná plošina s lampou, na které hráč uvnitř stojí
  if (vag.length) {
    spojka(g, x, OSA, { up: o.up });
    plosinaVen(g, x - PLOSINA / 2, PLOSINA, o.on !== false);
    x -= PLOSINA;
  }
  vag.forEach((id, i) => {
    vuzZvenku(g, id, x - ROZTEC / 2, { on: o.on, up: o.up, i });
    if (i) meziVozy(g, vag, i, x, o.up);
    else spojka(g, x, OSA, { up: o.up });
    x -= ROZTEC;
  });
  return strojeVzadu(g, x, o);
}
/** Celý vlak s hlavním strojem v nule: od, do. */
export function celyVlak(g: GB, t: string, vag: string[], o: CelekO): [number, number] {
  strojeVpredu(g, t, o);
  return [zaStrojem(g, t, vag, o), pulStroje(t)];
}
/** Jak je vlak dlouhý, bez kreslení: kolik zabírá za středem hlavního stroje a před ním. */
export const rozmeryVlaku = (t: string, vag: string[], up?: string[]): [number, number] => {
  const [p, z] = delkaNavic(up);
  return [zadStroje(t) + p + (vag.length ? PLOSINA : 0) + vag.length * ROZTEC + z, pulStroje(t)];
};
