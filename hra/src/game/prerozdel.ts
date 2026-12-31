// Přerozdělení bodů: jednou za rok si hráč srovná vlastnosti, zvyky a schopnosti jinak. Nic nepřibude ani neubude.
import { S, clamp, maxHp } from '../core/state';
import { ATTR, Attr, PERKS } from '../data/rules';
import { dvojice, SCH } from '../data/postava';
import { kolikParty } from './parta';
import { stropVl } from './vyvoj';
import { rok } from './rok';
export interface Plan {
  a: Record<Attr, number>;
  perks: Record<string, number>;
  umi: string[];
}
const AT = Object.keys(ATTR) as Attr[],
  soucet = (o: Record<string, number>) => Object.values(o).reduce((x, y) => x + y, 0);
export const jakJe = (): Plan => ({ a: { ...S.a }, perks: { ...S.perks }, umi: [...S.umi] });
/** Letos ještě ne: každý rok jednou, ať přijde kdykoliv. */
export const muzePredelat = () => (S.stats.predel || 0) < rok();
/** Kolik bodů vlastností ještě leží stranou. */
export const volnoA = (p: Plan) => soucet(S.a) - soucet(p.a);
/** Zvyky se mění jen za stejně vzácné: kolik jich v té vzácnosti ještě chybí vybrat. */
export const volnoQ = (p: Plan, q: number) => PERKS.filter(x => x.q === q).reduce((n, x) => n + (S.perks[x.id] || 0) - (p.perks[x.id] || 0), 0);
/** Vzácnosti, ve kterých hráč něco má a je v nich za co měnit. */
export const vzacnosti = () => [0, 1, 2, 3, 4].filter(q => PERKS.some(x => x.q === q && S.perks[x.id]) && PERKS.filter(x => x.q === q).length > 1);
/** Druhá z dvojice, pokud ji hráč nemá taky. */
export const druha = (id: string) => dvojice(SCH[id].d, SCH[id].at).find(x => x.id !== id)?.id;
/** Strop vlastnosti: kdo už měl víc, o to nepřijde. */
export const stropA = (k: Attr) => Math.max(stropVl(), S.a[k]);
export function pridejA(p: Plan, k: Attr, n: 1 | -1) {
  if (n > 0 ? volnoA(p) < 1 || p.a[k] >= stropA(k) : p.a[k] <= 1) return false;
  p.a[k] += n;
  return true;
}
export function pridejZ(p: Plan, id: string, n: 1 | -1) {
  const x = PERKS.find(q => q.id === id)!,
    ma = p.perks[id] || 0;
  if (n > 0 ? volnoQ(p, x.q) < 1 || ma >= (x.max || 1) : ma < 1) return false;
  p.perks[id] = ma + n;
  if (!p.perks[id]) delete p.perks[id];
  return true;
}
export function prehod(p: Plan, id: string) {
  const d = druha(id),
    i = p.umi.indexOf(id);
  if (i < 0 || !d || p.umi.includes(d)) return false;
  p.umi[i] = d;
  return true;
}
const stejne = (p: Plan) =>
  AT.every(k => p.a[k] === S.a[k]) && PERKS.every(x => (p.perks[x.id] || 0) === (S.perks[x.id] || 0)) && p.umi.every((x, i) => x === S.umi[i]);
/** Proč to ještě nejde potvrdit; prázdné, když jde. */
export function proc(p: Plan): string {
  const a = volnoA(p),
    q = vzacnosti().reduce((n, x) => n + volnoQ(p, x), 0);
  if (a) return a === 1 ? 'Zbývá rozdat 1 bod.' : `Zbývá rozdat ${a} ${a < 5 ? 'body' : 'bodů'}.`;
  if (q) return q === 1 ? 'Zbývá vybrat 1 zvyk.' : `Zbývá vybrat ${q} ${q < 5 ? 'zvyky' : 'zvyků'}.`;
  if (stejne(p)) return 'Zatím je všechno, jak bylo.';
  return nanecisto(p, kolikParty) < Math.min(S.parta.length, kolikParty()) ? 'S tebou jde víc lidí, než by pak šlo.' : '';
}
/** Jak je hráč zraněný, tak zůstane: s jiným stropem zdraví se počítá stejný díl. */
const stejneZraneny = (dil: number) => clamp(dil * maxHp(), 1, maxHp());
/** Spočítá něco, jako by plán už platil. */
export function nanecisto<X>(p: Plan, f: () => X): X {
  const { a, perks, umi, hp } = S,
    dil = hp / maxHp();
  Object.assign(S, { a: p.a, perks: p.perks, umi: p.umi });
  S.hp = stejneZraneny(dil);
  try {
    return f();
  } finally {
    Object.assign(S, { a, perks, umi, hp });
  }
}
/** Čím se postava liší od té, pro kterou plán vznikl: starý plán by jí vzal, co se mezitím naučila. */
export const otisk = () => JSON.stringify([S.a, S.perks, S.umi]);
export function predelej(p: Plan): boolean {
  if (!muzePredelat() || proc(p)) return false;
  const k = S.hp / maxHp();
  S.a = { ...p.a };
  S.perks = { ...p.perks };
  S.umi = [...p.umi];
  if (S.umi.includes('tezStroj')) S.stats.kladivo = 1;
  S.hp = stejneZraneny(k);
  S.stats.predel = rok();
  return true;
}
