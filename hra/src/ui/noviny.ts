// Zprávy: jeden řádek = ikona, krátká věta a u věcí jejich obrázky. Stejně ráno, po cestě i v zápisníku.
import { ITEMS } from '../data/items';
import { ohni } from '../core/rod';
import { ic, im } from './kit';
import { T } from './rozhovor';
export const ZPRCSS = `
.zpr{display:grid;grid-template-columns:32px 1fr;gap:3px 12px;align-items:center;padding:8px 2px;border-bottom:1px solid #7a653633;font:17px/1.25 'PT Mono';text-align:left}.zpr:last-child{border:0}.zpr>svg{font-size:27px;color:#c1a86b;align-self:start;margin-top:1px}.zpr.zle{color:var(--zle)}.zpr.zle>svg{color:var(--zle)}.zpr.dobre>svg{color:var(--dobre)}
.zpk{grid-column:2;display:flex;flex-wrap:wrap;gap:5px}.zpk>span{display:inline-flex;align-items:center;gap:3px;padding:2px 9px 2px 3px;border-radius:4px;background:var(--kar2);box-shadow:inset 0 0 0 1px #7a653640;font:700 16px 'PT Sans Narrow'}.zpk .im{width:32px;height:32px}.zpr.zle .zpk>span{background:#9c2b1b17;box-shadow:inset 0 0 0 1px #9c2b1b55}
`;
type Ton = '' | 'zle' | 'dobre';
/** Co je o čem: první pravidlo, které sedí, dá řádku ikonu a barvu. */
const O_CEM: [RegExp, string, Ton][] = [
  [/Neprošel nikdo|Závora na dveřích držela|přepadení odraženo/, 'shield', 'dobre'],
  [/v noci (jich )?přiš(el|li|lo)|vykradli|přepadli|dostalo zásah/, 'sirena', 'zle'],
  [/^(Odnesli|Snědli|Spálili|Ze skladu zmizelo)|si odstupné/, 'bag', 'zle'],
  [/Zbylo po nich/, 'crate', 'dobre'],
  [/ odeš(el|la) v noci/, 'exit', 'zle'],
  [/s obvazem|domlácen/, 'bandage', 'zle'],
  [/^Chybí jídlo/, 'food', 'zle'],
  [/^Generátor/, 'bolt', 'zle'],
  [/Pokuta|Dluh roste|Není na výplaty|nesplněna|Nikdo nepomohl/, 'coin', 'zle'],
  [/^(Na mapě|Na žádné mapě|Nový kraj)/, 'map', 'dobre'],
  [/se vrátil|z práce/, 'kompas', 'dobre'],
  [/zůstává|chce přidat|přiš(el|la)\.$/, 'people', 'dobre'],
  [/opraven/, 'hammer', 'dobre'],
  [/^Vědci/, 'veda', ''],
  [/plán/, 'plan', 'dobre'],
  [/^(Trasy|Řidiči)|v opravně|zamrzla?\./, 'truck', ''],
  [/^Koleje/, 'kolej', 'dobre'],
  [/^Osad/, 'stan', ''],
  [/orma/, 'norma', ''],
  [/svítí celý/, 'bulb', 'dobre'],
  [/ stojí\. /, 'jerab', 'dobre'],
  [/₽/, 'coin', 'dobre'],
  [/dopis/, 'dopis', 'dobre'],
  [/^(Dvory|Doma přibylo|Dodávka)/, 'crate', 'dobre']
];
let PODLE: Map<string, string> | null = null;
/** „3× prkna“, „+2 Dřevo“ i „Ocel 4×“ → věc a počet. */
function kus(t: string): [string, number] | null {
  PODLE ||= new Map(Object.entries(ITEMS).map(([i, d]) => [d.cs.toLowerCase(), i]));
  const x = t.trim().replace(/[.!]$/, ''),
    a = /^\+?(\d+)\s?×?\s+(.+)$/.exec(x),
    b = /^(.+?)\s+(\d+)\s?×$/.exec(x),
    [jm, n] = a ? [a[2], +a[1]] : b ? [b[1], +b[2]] : [x, 1],
    i = PODLE.get(jm.toLowerCase());
  return i ? [i, n] : null;
}
/** Rozdělí zprávu na větu a seznam věcí na jejím konci, když tam nějaký je. */
export function rozeber(l: string): { t: string; L: [string, number][] } {
  const zk = (t: string, s: string) => {
    const L = s.split(', ').map(kus);
    return L.length && L.every(Boolean) ? { t, L: L as [string, number][] } : null;
  };
  if (/^\+\d/.test(l)) return zk('Přibylo doma', l) || { t: l, L: [] };
  const o = /^(Odnesli|Snědli|Spálili) (.+)$/.exec(l),
    k = l.lastIndexOf(': ');
  return (o && zk(o[1], o[2])) || (k > 0 && zk(l.slice(0, k), l.slice(k + 2))) || { t: l, L: [] };
}
export const ikonaZpravy = (l: string): [string, Ton] => {
  if (/^\+\d/.test(l)) return ['crate', 'dobre'];
  const o = O_CEM.find(q => q[0].test(l));
  return o ? [o[1], o[2]] : ['note', ''];
};
export function novinka(l: string): string {
  const { t, L } = rozeber(ohni(l)),
    [i, ton] = ikonaZpravy(l);
  return `<div class="zpr ${ton}">${ic(i)}<div>${t}</div>${
    L.length
      ? `<div class="zpk">${L.map(([v, n]) => `<span ${T(ITEMS[v].cs, '', [['kusů', n]])}>${im(v)}${n > 1 ? `${n}× ` : ''}${ITEMS[v].cs}</span>`).join('')}</div>`
      : ''
  }</div>`;
}
