// POZOR, PROZRAZUJE: noční účetnictví na jednom místě: co se jednou denně srovná a co se stalo doma, když u toho hráč nebyl.
import type { Hra } from './base';
import { S } from '../core/state';
import { R } from '../core/rng';
import { denTmy, nocT } from './tma';
import { bezHrace, denPanu, denVraceni, kdyPrijde, tahNoci } from './pani';
import { dvorekZdalky, odhad, ubrani } from './obrana';
import { domov } from './svet';

/** Každý nový den, i na cestě: co se stalo doma, co je s okrajem světla, kdo se vrátil a kdy pán přijde příště. */
export function denNoci(G: Hra, N: string[], cestou = false) {
  const jinde = cestou || S.city !== domov();
  if (jinde) zaNoci(N);
  denTmy(N);
  denPanu();
  denVraceni(N, jinde ? null : m => G.zpet(m));
  if (!jinde && !G.rd) G.opravLampy();
}
/** Noc, kterou hráč prospal jinde nebo projel: dopočítá se a zprávy jdou na ráno. */
export function zaNoci(N: string[]): void {
  const c = S.cities[domov()],
    n = nocT();
  if (!c?.yard) return;
  const at = kdyPrijde(c, n);
  if (!at || S.t < at) return;
  const { k, t } = tahNoci(c, n),
    d = dvorekZdalky(c);
  if (c.id === S.city) d.sklad = S.store;
  const o = odhad(d, t),
    L = bezHrace(d, k, t, o.n, R.ch(ubrani(o) / 100));
  // z dálky stačí první věta a to, co chybí
  N.push(...L.slice(0, 2).map((x, i) => (i ? x : 'Doma. ' + x)));
}
