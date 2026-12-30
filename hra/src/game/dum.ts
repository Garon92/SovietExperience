// Dům se mění s tím, co pro něj hráč udělal: vybydlený → zabydlený → opravený → natřený → zvelebený. Bez čísel a bez panelu, je to vidět z ulice.
import type { Bld, StavDomu } from '../world/panelak';
import type { Lamp } from '../render/engine';
import { City, S, sviti } from '../core/state';
import { obytny } from '../world/domy';
/** Stupeň vchodu 0 až 4. Jediné místo, kde se o něm rozhoduje; čte jen zápis. Oprava proudu nebo topení zvedne vchod hned o stupeň,
 *  natírat a sázet stromky začnou až lidé, kteří se nastěhují. */
export function stupenVchodu(c: City, b: number, s: number): number {
  const klic = b + '/' + s,
    H = c.houses[klic],
    byty = c.own.filter(k => k.startsWith(klic + '/')).length;
  if (!byty && !H?.mine && !H?.el && !H?.top) return 0;
  const doma = c.base.b === b && c.base.sec === s,
    // jen to, co se tu opravilo nebo přibylo: vybrané schránky ani vykradený sklep dům nezvelebí
    spravky = [H?.vytah, H?.tv].filter(Boolean).length,
    lidi = byty || (H?.el && H.top) ? c.lidi || 0 : 0,
    body =
      Math.min(3, byty) +
      (H?.mine ? 2.5 : 0) +
      (H?.el ? 1.5 : 0) +
      (H?.top ? 1.5 : 0) +
      (S?.svit && sviti(c.id) ? 1 : 0) +
      Math.min(1.5, spravky / 2) +
      Math.min(5, Math.log2(1 + lidi / 5)) +
      (doma ? Math.min(1, (c.crew.length + (S?.parta?.length || 0)) / 4) : 0);
  return body >= 8 ? 4 : body >= 5.5 ? 3 : body >= 2.5 ? 2 : 1;
}
/** Stav domu do skořápky; `kdo` = čím svítí okno bytu (barva), nebo nic. */
export function stavDomu(c: City, b: Bld, kdo: (s: number, f: number, n: number) => number | undefined): StavDomu | undefined {
  const k = b.tpl.map((_, s) => stupenVchodu(c, b.id, s)),
    byt: Record<string, number> = {};
  if (obytny(b) || b.kind === 'chalupa' || b.kind === 'jurta')
    b.tpl.forEach((_, s) => {
      for (let f = 0; f < (b.top?.[s] ?? b.floors); f++)
        for (const n of [1, 2]) {
          const w = kdo(s, f, n);
          // červené světlo = skrývají se tu nájezdníci; ti si okna nespravují
          if (w !== undefined && w !== 0xc8602c) byt[`${s}/${f}/${n}`] = c.own.includes([b.id, s, f, n].join('/')) ? 2 : 1;
        }
    });
  return k.some(Boolean) || Object.keys(byt).length ? { k, byt } : undefined;
}
/** Otisk stavu: když se změní, postaví se skořápka znovu. */
export const otisk = (q?: StavDomu) =>
  q ? q.k.join('') + '|' + Object.keys(q.byt).sort().join() + Object.values(q.byt).filter(x => x > 1).length : '';
interface GD {
  c: City;
  city: {
    blds: Bld[];
    entries: { b: number; sec: number; out: [number, number]; side: string }[];
    props: { k: string; x: number; z: number; off?: any }[];
  };
  svetloBytu(b: number, s: number, f: number, n: number): number | undefined;
}
/** Spočítá stav všech domů ve městě a vrátí ty, které od minula vypadají jinak. */
export function oblecDomy(G: GD): Bld[] {
  const o: Bld[] = [];
  for (const b of G.city.blds) {
    const n = stavDomu(G.c, b, (s, f, k) => G.svetloBytu(b.id, s, f, k));
    if (otisk(n) !== otisk(b.stav)) o.push(b);
    b.stav = n;
  }
  return o;
}
/** Lampy nad vchody, o které se hráč stará: první dny svíčka v lucerně, potom žárovka. Kde už u dveří stojí opravená lampa, svítí jen ona. */
export function lampyVchodu(G: GD): Lamp[] {
  const L: Lamp[] = [],
    stoji = G.city.props.filter(p => p.k === 'lampa_vchod' && !p.off);
  for (const e of G.city.entries) {
    const k = G.city.blds[e.b]?.stav?.k[e.sec] ?? 0;
    if (!k || stoji.some(p => Math.hypot(p.x - e.out[0], p.z - e.out[1]) < 5)) continue;
    const d = 0.9;
    L.push({
      x: e.out[0] + (e.side === 'W' ? d - 0.5 : 0),
      y: k > 1 ? 2.7 : 1.9,
      z: e.out[1] + (e.side === 'W' ? 0 : d - 0.5),
      color: k > 1 ? 0xffb866 : 0xff9a48,
      int: [0, 2.6, 6, 8, 11][k],
      dist: [0, 6, 9, 10, 12][k],
      flicker: k > 1 ? 0 : 0.5
    });
  }
  return L;
}
