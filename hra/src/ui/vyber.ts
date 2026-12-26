// Výběr věci ze zásob: nahoře druhy, které se dají zaklikat, pod nimi věci. Seznam pod myší neuhýbá: co v něm jednou je, tam zůstane, dokud je okno otevřené.
import { ITEMS } from '../data/items';
import { STAVBY } from '../data/vyroba';
import { ic } from './kit';
import { T } from './rozhovor';
type Druh = 'surovina' | 'vyrobek' | 'palivo' | 'jidlo' | 'leky' | 'naboje' | 'jine';
const DRUHY: [Druh, string, string][] = [
  ['surovina', 'Suroviny', 'pick'],
  ['vyrobek', 'Výrobky', 'gears'],
  ['palivo', 'Palivo', 'fuel'],
  ['jidlo', 'Jídlo', 'food'],
  ['leky', 'Léky', 'bandage'],
  ['naboje', 'Náboje', 'ammo'],
  ['jine', 'Ostatní', 'crate']
];
/** Co stroje dávají a který stroj to umí první: podle toho se pozná surovina od výrobku. */
let kdo: Map<string, string> | null = null;
const KOPE = new Set(['rypadlo', 'vrt', 'hlubina', 'katr']);
function druh(i: string): Druh {
  const d = ITEMS[i];
  if (!kdo) {
    kdo = new Map();
    for (const [k, s] of Object.entries(STAVBY)) for (const r of s!.recs || []) if (!kdo.has(r.out)) kdo.set(r.out, k);
  }
  if (d.zb === 'uhli' || ['kanystr', 'ropa', 'mazut', 'surova', 'dehet', 'uran'].includes(i)) return 'palivo';
  if (d.cat === 'jidlo' || d.cat === 'leky' || d.cat === 'naboje') return d.cat;
  if (d.cat !== 'material') return 'jine';
  const s = kdo.get(i);
  return !s || KOPE.has(s) ? 'surovina' : 'vyrobek';
}
/** Zaklikané druhy platí ve všech výběrech, dokud je hráč nezmění. */
const zapnute = new Set<Druh>();
export class Vyber {
  private byly: string[] = [];
  /** `akce` je začátek data-atributu, na který okno poslouchá, třeba `data-m="fi:`. */
  constructor(private akce: string) {}
  /** Tlačítko filtru: vrátí true, když klik patřil jemu. */
  klik(a: string): boolean {
    const k = a as Druh;
    if (!DRUHY.some(d => d[0] === k)) return false;
    if (!zapnute.delete(k)) zapnute.add(k);
    // jiný výběr se čte zase odshora
    document.querySelector('.rcs.vybv')?.scrollTo(0, 0);
    return true;
  }
  html(L: string[], vec: (i: string) => string, prazdno = 'Zásoby jsou prázdné.'): string {
    if (!this.byly.length) this.byly = [...L];
    else for (const i of L) if (!this.byly.includes(i)) this.byly.push(i);
    const V = this.byly,
      D = DRUHY.filter(d => V.some(i => druh(i) === d[0])),
      // jen když je z čeho vybírat
      F = V.length > 10 && D.length > 1,
      ma = F && D.some(d => zapnute.has(d[0]));
    return (
      (F
        ? `<div class="vfi">${D.map(([k, cs, i]) => `<button class="${zapnute.has(k) ? 'on' : ''}" ${this.akce}${k}" ${T(cs, zapnute.has(k) ? 'Klik: nefiltrovat.' : 'Klik: ukázat jen tohle. Jde jich zapnout víc.')}>${ic(i)}</button>`).join('')}</div>`
        : '') +
      `<div class="rcs vybv">${
        V.filter(i => !ma || zapnute.has(druh(i)))
          .map(vec)
          .join('') || `<small>${prazdno}</small>`
      }</div>`
    );
  }
}
export const VYBCSS = `.vfi{display:flex;gap:4px;margin-bottom:6px}.vfi button{flex:1;max-width:52px;height:32px;border-radius:3px;background:var(--p4);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);font-size:19px;display:flex;align-items:center;justify-content:center;cursor:pointer}.vfi button:hover{color:var(--zar2);filter:brightness(1.25)}.vfi button.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.rcs.vybv{display:grid;grid-template-columns:repeat(6,48px);max-width:none;width:max-content;max-height:246px;padding-right:4px;overflow:hidden auto;overscroll-behavior:contain;scrollbar-gutter:stable;scrollbar-width:thin;scrollbar-color:#6b5a38 #0000;align-content:start}.rcs.vybv small{grid-column:1/-1}`;
