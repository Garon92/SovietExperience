// Výběr věci: nahoře druhy, pod nimi věci. Stejný filtr je ve výdeji, ve skladu, v krámě, v batohu i v Zápisníku.
// Seznam pod myší neuhýbá: co v něm jednou je, tam zůstane, dokud je okno otevřené.
import { DRUHY_V, jeDruh, type DruhV } from '../data/druhy';
import { ic } from './kit';
import { T } from './rozhovor';
/** Které druhy se mezi věcmi vůbec vyskytují. */
export const druhyZ = (L: string[]) => DRUHY_V.filter(d => L.some(i => jeDruh(i, d[0])));
/** Řádek s druhy. `akce` je začátek data-atributu, na který okno poslouchá, třeba `data-m="fi:`; prázdný druh = všechno. */
/** Zapnutý druh zůstává vidět, i když z něj zrovna odešla poslední věc: jinak by seznam vypadal prázdný a nebylo by proč. */
export const filtrHtml = (L: string[], on: DruhV | '', akce: string) =>
  `<div class="vfi">${[['', 'Vše', 'bag'] as [DruhV | '', string, string], ...DRUHY_V.filter(d => d[0] === on || L.some(i => jeDruh(i, d[0])))]
    .map(
      ([k, cs, i]) => `<button class="${on === k ? 'on' : ''}" ${akce}${k}" ${T(cs, on && on === k ? 'Klik: zase všechno.' : '')}>${ic(i)}</button>`
    )
    .join('')}</div>`;
export class Vyber {
  private byly: string[] = [];
  private on: DruhV | '' = '';
  constructor(private akce: string) {}
  klik(k: string) {
    this.on = this.on === k ? '' : (k as DruhV);
    // jiný výběr se čte zase odshora
    document.querySelector('.rcs.vybv')?.scrollTo(0, 0);
  }
  html(L: string[], vec: (i: string) => string, prazdno = 'Zásoby jsou prázdné.'): string {
    if (!this.byly.length) this.byly = [...L];
    else for (const i of L) if (!this.byly.includes(i)) this.byly.push(i);
    const V = this.byly,
      // jen když je z čeho vybírat
      F = V.length > 10 && druhyZ(V).length > 1;
    return (
      (F ? filtrHtml(V, this.on, this.akce) : '') +
      `<div class="rcs vybv">${
        V.filter(i => !F || jeDruh(i, this.on))
          .map(vec)
          .join('') || `<small>${prazdno}</small>`
      }</div>`
    );
  }
}
export const VYBCSS = `.vfi{display:flex;gap:3px;margin-bottom:6px}.vfi button{flex:1;min-width:26px;max-width:52px;height:32px;border-radius:3px;background:var(--p4);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);font-size:19px;display:flex;align-items:center;justify-content:center;cursor:pointer}.vfi button:hover{color:var(--zar2);filter:brightness(1.25)}.vfi button.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.rcs.vybv{display:grid;grid-template-columns:repeat(6,48px);justify-content:space-between;max-width:none;width:100%;min-width:306px;max-height:246px;padding-right:4px;overflow:hidden auto;overscroll-behavior:contain;scrollbar-gutter:stable;scrollbar-width:thin;scrollbar-color:#6b5a38 #0000;align-content:start}.rcs.vybv .it.s{width:48px;height:48px}.rcs.vybv small{grid-column:1/-1}.rcs.vybv .dos{opacity:.5}.rcs.vybv .n.pln{color:var(--zle)}.rcs.vybv .dos.sel{opacity:1}`;
