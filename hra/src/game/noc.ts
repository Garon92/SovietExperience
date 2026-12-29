// POZOR, PROZRAZUJE: noční účetnictví na jednom místě: co se jednou denně srovná a co se stalo doma, když u toho hráč nebyl.
import type { Hra } from './base';
import { S, type City } from '../core/state';
import { R } from '../core/rng';
import { denTmy, nocT } from './tma';
import { bezHrace, denPanu, denVraceni, kdyPrijde, STIHNE, tahNoci } from './pani';
import { dvorekZdalky, odhad, ubrani } from './obrana';
import { domov } from './svet';

/** Na kterou noc se hráč zrovna vrací domů a ve které hře. */
let BEZI: { s: unknown; n: number } | null = null;
/** Hráč slyšel, že doma jdou, a běží tam: dokud to může stihnout, nerozhodne se to bez něj. */
export const bezimDomu = (n: number) => void (BEZI = { s: S, n });
/** Každý nový den, i na cestě: co se stalo doma, co je s okrajem světla, kdo se vrátil a kdy pán přijde příště. */
export function denNoci(G: Hra, N: string[], cestou = false) {
  const jinde = cestou || S.city !== domov();
  if (jinde) zaNoci(N);
  denTmy(N);
  denPanu();
  denVraceni(N, G, !jinde);
  if (!jinde && !G.rd) G.opravLampy();
}
/**
 * Noc, kterou hráč prospal jinde nebo projel: dopočítá se a zprávy jdou na ráno. V poledne začíná nová noc,
 * proto se napřed dožene ta minulá. `jenMinula` = dnešní noc si vyřídí ten, kdo se ptá.
 */
export function zaNoci(N: string[], jenMinula = false): void {
  const c = S.cities[domov()],
    n = nocT(),
    ted = S.t;
  if (!c?.yard) return;
  // kdo k nájezdu běží domů, toho dvůr ještě chvíli počká, i kdyby to bylo přes půlnoc
  if (BEZI?.s === S && BEZI.n === n && ted - kdyPrijde(c, n) <= STIHNE) jenMinula = true;
  // co bylo dřív, než hráč odešel, u toho byl
  const at = kdyPrijde(c, n - 1);
  if (at && at <= ted && at > (c.left ?? -1)) {
    S.t = at;
    noc(c, n - 1, N);
    S.t = ted;
  }
  if (!jenMinula) noc(c, n, N);
}
function noc(c: City, n: number, N: string[]): void {
  const at = kdyPrijde(c, n);
  if (!at || S.t < at) return;
  const { k, t } = tahNoci(c, n),
    d = dvorekZdalky(c);
  if (c.id === S.city) d.sklad = S.store;
  const o = odhad(d, t),
    L = bezHrace(d, k, t, o.n, R.ch(ubrani(o) / 100));
  N.push(...L.map((x, i) => (i ? x : 'Doma. ' + x)));
}
