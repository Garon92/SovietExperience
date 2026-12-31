// Co z toho, čím hlas láká, se na místě opravdu dá získat, a co se za to chce. Karta u rádia, místo samo i rada k receptu se ptají tady,
// takže nemůžou říkat každý něco jiného. Jen past smí lhát.
import { mk, mod } from '../core/state';
import type { St } from '../core/state';
import { R } from '../core/rng';
import { ITEMS, LOOT } from '../data/items';
import { JM } from '../data/pojmenovane';
import type { Fx, Vol } from '../data/events';
import type { Druh } from '../data/hlasy';

/** Kdokoliv, kdo volá: velký i malý hlas. */
export interface Volajici {
  d: Druh;
  vez: string[];
  chce?: [string, number][];
  o: Vol[];
}
/** Jedna cesta k věci: která volba a jestli je to jisté. */
export interface Cesta {
  v: Vol;
  jiste: boolean;
}
const vTabulce = (t: string, i: string) => !!LOOT[t]?.some(x => x[0] === i),
  // opravený vysílač dává kazetu své stanice sám, viz `ucin`
  primo = (w: Volajici, f: Fx, i: string) =>
    f.give === i || !!f.skl?.some(q => q[0] === i) || (!!f.jm && JM[f.jm]?.i === i) || (w.d === 'ticho' && f.hl === 1 && i === 'kazeta');
/** Věci, které v téhle hromadě budou určitě. Kdo nelže, u toho leží, čím lákal; v pasti jen to, co tam mohlo zbýt. */
export function slibene(w: Volajici, f: Fx): string[] {
  if (!f.loot) return [];
  return w.vez.filter(i => i[0] !== '@' && !primo(w, f, i) && (w.d !== 'past' || vTabulce(f.loot!, i))).slice(0, f.n || 3);
}
/** Kudy všude se k té věci dá přijít. */
export function cestyK(w: Volajici, i: string): Cesta[] {
  const o: Cesta[] = [];
  for (const v of w.o)
    for (const [f, dobre] of [
      [v.ok, true],
      [v.no, false]
    ] as [Fx | undefined, boolean][]) {
      if (!f || !(primo(w, f, i) || slibene(w, f).includes(i))) continue;
      // co je v obou koncích, na tom kostka nic nezmění
      const vzdy = v.p >= 100 || (!!v.no && !!v.ok && [v.ok, v.no].every(q => primo(w, q, i) || slibene(w, q).includes(i)));
      if (dobre || !o.some(c => c.v === v)) o.push({ v, jiste: vzdy });
    }
  return o;
}
/** Dá se tam ta věc vůbec získat? */
export const jeTam = (w: Volajici, i: string) => cestyK(w, i).length > 0;
const cena = (v: Vol) =>
  (v.da || []).reduce((a, [i, n]) => a + ITEMS[i].val * n, 0) + (v.ma ? 5 : 0) + (v.jid || 0) * 6 + (v.rub || 0) + (v.strel || 0) * 4;
/** Nejlevnější jistá cesta k věci; když jistá není, tak ta nejlevnější vůbec. */
export function nejlip(w: Volajici, i: string): Cesta | null {
  return cestyK(w, i).sort((a, b) => +b.jiste - +a.jiste || cena(a.v) - cena(b.v) || b.v.p - a.v.p)[0] || null;
}
/** Co je k téhle odměně potřeba přivézt navíc proti tomu, co stojí na kartě jako „chtějí“. */
export function navic(w: Volajici, i: string): [string, number][] {
  const c = nejlip(w, i);
  return (c?.v.da || []).filter(([q, n]) => (w.chce?.find(x => x[0] === q)?.[1] || 0) < n);
}
/** Patří tenhle konec k tomu, čím hlas lákal? Kdo přijel pozdě, najde jen to, co zbylo. */
export const jehoKonec = (w: Volajici, f: Fx) => w.o.some(v => v.ok.t === f.t || v.no?.t === f.t);
/** Ta hromada: slíbené věci a k nim zbytek z tabulky, dohromady stejně kusů jako dřív. */
export function hromada(w: Volajici, f: Fx, zTabulky: (t: string, n: number, bonus: number) => St[], bonus: number): St[] {
  const S = slibene(w, f),
    m = (i: string) => LOOT[f.loot!].find(x => x[0] === i)?.[2] || (!ITEMS[i].slot && ITEMS[i].val < 20 ? 3 : 1);
  return [...S.map(i => mk(i, R.int(Math.min(2, m(i)), m(i)), bonus + mod('rare'))), ...zTabulky(f.loot!, (f.n || 3) - S.length, bonus)];
}
