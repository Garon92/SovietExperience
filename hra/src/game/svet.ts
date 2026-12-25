// Postaví město ze zápisu: stará města starým generátorem, ať se uložená hra nezmění, nová stavebnicí svého kraje.
import type { City, St } from '../core/state';
import { S, obdobi } from '../core/state';
import { makeEstate, Estate } from '../world/estate';
import { makeMesto } from '../world/mesto2';
import { zeme } from '../world/stavebnice';
import { sezona } from '../world/sezona';
import { misto, jeMale, kMestu, obecM, casti, Male } from '../data/mista';
import { MESTO } from '../data/cities';
import { HLAVNI, SIDLO } from '../data/moc';
import { SPRAVCI } from '../data/spravci';
import { dopln, Stav } from '../world/pridane';
import { rampaTxt } from '../data/raketa';
import { polozLoziska } from '../world/loziska';
import { cisla, hlavniZ } from './moc';
import { kmM } from './doprava';
/** Má tu hráč kde bydlet? */
export const maDomov = (c: City) => c.base.b >= 0;
/** Kam chodí dodávky: domů v tomhle městě, jinak do nejbližšího domova. */
export function skladDoma(): St[] {
  const m = domovMesto();
  return m === S.city ? S.store : (S.cities[m].sklad ||= []);
}
/** Město s nejbližším domovem; kdo nikde nebydlí, toho zastihnou tady. */
export function domovMesto(): string {
  if (maDomov(S.cities[S.city])) return S.city;
  let m = S.city,
    km = Infinity;
  for (const x of Object.values(S.cities))
    if (maDomov(x)) {
      const d = kmM(S.city, x.id);
      if (d < km) ((km = d), (m = x.id));
    }
  return m;
}
/** Město, kde hra začala: mají tu dílnu, haldy a Sousedku. */
export const prvni = (c: City) => c.seed === S.seed;
/** Kolik trafostanic má čtvrť: velká města jednu v každé, střední dvě. */
export const trafVeCtvrti = (id: string) => (jeMale(id) ? 0 : casti(id).length > 1 ? 1 : (MESTO[kMestu(id)]?.pop || 1) >= 3 ? 2 : 1);
export function postav(c: City, first = prvni(c)): Estate {
  const E = zaklad(c, first);
  dopln(E, {
    trafa: trafVeCtvrti(c.id),
    opravene: c.trafo || 0,
    sviti: !!S?.svit?.[obecM(c.id)],
    tma: zatemneno(c.id),
    nove: c.nove,
    svicky: c.svicky,
    stav: stavM(c.id)
  });
  if (c.sef === undefined && c.kraj && HLAVNI[c.kraj] === c.id) c.sef = sidlo(E, c.kraj);
  polozLoziska(c, E);
  // na rampě je tolik rakety, kolik se tam přivezlo dílů
  for (const p of E.props) if ((p.k as string) === 'rampa') p.txt = rampaTxt(p.on ? S?.moc?.rak?.dano.dil_rak || 0 : 0);
  return E;
}
/** Platí ve městě vyhláška o zatemnění? */
export const zatemneno = (id: string) => !jeMale(id) && !!S && hlavniZ(id)?.vyhl === 'tma';
/** Pět čísel rozsvíceného města; nerozsvícené nic neukazuje. */
export const stavM = (id: string): Stav | undefined => {
  if (!S?.svit?.[obecM(id)] || jeMale(id)) return;
  const h = hlavniZ(id);
  return h ? cisla(h) : undefined;
};
/** Budova, ve které sídlí pán kraje: podle kraje, jinak první, která má správce, jinak nejvyšší dům. */
function sidlo(E: Estate, kraj: string): string {
  const L = E.blds.filter(b => SPRAVCI[b.kind]),
    b =
      SIDLO[kraj].map(k => L.find(q => q.kind === k)).find(Boolean) ||
      L[0] ||
      E.blds.filter(b => b.id !== E.home?.b).sort((a, q) => q.floors - a.floors)[0];
  return b ? b.id + '/0' : '';
}
function zaklad(c: City, first: boolean): Estate {
  const obd = S ? obdobi() : 0,
    ruin = 0.22 + c.danger * 0.07;
  if (c.gen !== 2) {
    const E = makeEstate(c.seed, { biome: c.biome, first, ruin });
    // rozvržení je staré, zem a stromy už podle kraje a ročního období
    if (c.kraj) {
      E.kraj = c.kraj;
      E.obd = obd;
      E.biome = zeme(c.kraj, obd);
      E.led = sezona(c.kraj, obd).led;
    }
    return E;
  }
  const m = misto(c.id);
  return makeMesto(c.seed, {
    kraj: c.kraj!,
    vel: c.vel || 2,
    typ: m && jeMale(c.id) ? (m as Male).typ : undefined,
    tags: m?.tags || [],
    jm: (m as { ru?: string } | undefined)?.ru?.toUpperCase(),
    cast: c.cast,
    ruin: Math.min(0.75, ruin),
    obd,
    prvni: first
  });
}
/** Roztál sníh nebo spadlo listí? Pak je potřeba město překreslit. */
export const jineObdobi = (E: Estate) => E.obd != null && E.obd !== obdobi();
