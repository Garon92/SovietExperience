// Z čeho se to vezme: věci s tím, kolik jich je a kolik chybí, a pod nimi, odkud se opravdu vezmou. Stejně v depu, ve výbavě, na trati i na mapě.
import { S, it } from '../core/state';
import { veVete } from '../data/auta';
import * as K from '../game/koleje';
import { bezSverenych, tuSverene, nakladK, vlakSklad, type Auto, type Kam } from '../game/obchod';
import { drzi } from '../game/dvory';
import { ic, im } from './kit';
import { hlidany, jdeHlidat } from '../game/hlidat';
import { T } from './rozhovor';

/** Kolik svěřených kusů leží u hráče nebo doma: má je, ale na práci nepadnou. */
export const cizich = (i: string) => Math.ceil(drzi(S.inv, i) + drzi(S.store, i));
/** „máš 5“; kdo veze i cizí, dozví se, že se nepočítá: „máš 5, svěřených 45“. */
export const mas = (G: { count(i: string): number }, i: string) => `máš ${G.count(i)}${cizich(i) ? `, svěřených ${cizich(i)}` : ''}`;
/** „Chybí 4× Prkna, 2× Ocel.“ Prázdné = je všechno. Když je po ruce jen náklad na zakázku, řekne to. */
export function coChybi(mam: (i: string) => number, c: readonly [string, number][]) {
  const L = c
    .filter(([i, n]) => mam(i) < n)
    .map(([i, n]) => `${n - mam(i)}× ${it(i).cs}${tuSverene(i) ? ` (${Math.ceil(tuSverene(i))} máš svěřených)` : ''}`);
  return L.length ? `Chybí ${L.join(', ')}.` : '';
}
/** „ze skladu“, „z batohu“, „z vlaku Santa“ */
export function odkudCs(k: Kam): string {
  if (k === 'batoh') return 'z batohu';
  if (k === 'mesto') return 'ze skladu';
  const a = k === 'sklad' ? vlakSklad() : ((S.auta || []) as Auto[]).find(x => x.id === k);
  if (!a) return 'ze skladu';
  // víc stejných vozů v řadě se pozná jen podle jména
  return veVete(a.t, 'z') + (a.jm ? ' ' + a.jm : '');
}
/** Kolik jich je a kde: i to, co se nevezme, protože je dřív po ruce jinde. */
const kdeJsou = (i: string): [string, number][] =>
  K.mistaM()
    .map(([k]) => [odkudCs(k).replace(/^(ze?) /, ''), nakladK(k).reduce((n, s) => n + (s.i === i ? s.n : 0), 0)] as [string, number])
    .filter(q => q[1] > 0);
/** Rozpis jedné věci: odkud se kolik vezme. U trati platí kolejnice za pět ocelí a jdou první. */
function rozpisV(i: string, n: number, trat: boolean): { z: [Kam, number, string][]; mam: number } {
  const z: [Kam, number, string][] = [];
  if (trat && i === 'ocel') {
    const kol = Math.min(
      bezSverenych('kolej'),
      Math.max(Math.floor(n / 5), bezSverenych('ocel') < n ? Math.ceil((n - bezSverenych('ocel')) / 5) : 0)
    );
    for (const [k, m] of K.odkud('kolej', kol)) z.push([k, m, 'kolejnice']);
    for (const [k, m] of K.odkud('ocel', Math.max(0, n - kol * 5))) z.push([k, m, '']);
    return { z, mam: K.naTrat('ocel') };
  }
  for (const [k, m] of K.odkud(i, n)) z.push([k, m, '']);
  return { z, mam: bezSverenych(i) };
}
/** Všechna místa, ze kterých se bude brát, v pořadí, v jakém na ně přijde řada. */
export function odkudVse(L: [string, number][], trat = false): string[] {
  const M = new Set<Kam>(L.flatMap(([i, n]) => rozpisV(i, n, trat).z.map(q => q[0])));
  return [...new Set(K.mistaM().map(q => q[0]).filter(k => M.has(k)).map(odkudCs))]; // prettier-ignore
}
/** „Vezme se ze skladu a z vlaku Santa“; prázdné, když není co brát. */
export function vetaZdroju(L: [string, number][], trat = false): string {
  const M = odkudVse(L, trat);
  return M.length ? `Vezme se ${M.length > 1 ? M.slice(0, -1).join(', ') + ' a ' + M[M.length - 1] : M[0]}` : '';
}
export const ZDRCSS = `
.zdr{display:flex;flex-wrap:wrap;gap:5px 8px;align-items:center}.zdr span{display:inline-flex;gap:5px;align-items:center;padding:1px 8px 1px 2px;border-radius:3px;background:#0000002e;box-shadow:inset 0 0 0 1px var(--l2);font:15.5px 'PT Mono';color:var(--t1);cursor:help}.zdr .im{width:30px;height:30px}.zdr .z{color:var(--zle);box-shadow:inset 0 0 0 1px #a3301c}.zdr .z u{text-decoration:none;color:var(--t2)}
.zdo{margin:0;font:15.5px 'PT Sans Narrow';color:var(--t2)}
`;
/** Věci k zaplacení. Zelená nic neříká: co je, je světlé, a co chybí, červené i s tím, kolik ho je. */
export const veciHtml = (L: [string, number][], trat = false): string =>
  `<div class="zdr">${L.map(([i, n]) => {
    const { z, mam } = rozpisV(i, n, trat),
      ne = mam < n,
      R: [string, string | number, number?][] = ne
        ? [['třeba', n], ['máš', mam, -1], ...(tuSverene(i) ? [['svěřené, nepočítají se', Math.ceil(tuSverene(i)), -1] as [string, number, number]] : []), ...kdeJsou(i)] // prettier-ignore
        : z.map(([k, m, co]) => [odkudCs(k), m + '×' + (co ? ' ' + co : '')] as [string, string]);
    return `<span class="${ne ? 'z' : ''}" ${T(it(i).cs, trat && i === 'ocel' ? 'Kolejnice z válcovny vydá za pět kusů oceli.' : ne ? 'Kde to sehnat, řekne zápisník.' : '', R)}>${im(i)}${ne ? `${mam}<u>/${n}</u>` : n}</span>`;
  }).join('')}</div>`;
/** Věci i s větou, odkud se vezmou. */
export const zdrojeHtml = (L: [string, number][], trat = false): string => {
  // odkud, to má smysl říct, až když je z čeho brát
  const v = staciV(L, trat) && vetaZdroju(L, trat);
  return veciHtml(L, trat) + (v ? `<p class="zdo">${v}.</p>` : '');
};
export const staciV = (L: [string, number][], trat = false) => L.every(([i, n]) => (trat ? K.naTrat(i) : bezSverenych(i)) >= n);
/** Šetřit na vrak na dvoře: v přehledu je pak vidět, kolik dílů už je a kdo je bere. */
export const hlidatBt = (a: Auto, mam: boolean): string => {
  const ted = hlidany()?.id === a.id;
  if (!ted && (mam || !jdeHlidat())) return '';
  return `<button class="bt ${ted ? 'on' : ''}" data-hlidat="${a.id}" ${T(ted ? 'Přestat hlídat' : 'Hlídat na dvoře', ted ? 'V přehledu dvora přestane být.' : 'V přehledu dvora uvidíš, kolik dílů už máš, kdo ti je bere, a jedním klikem si je necháš.')}>${ic('graf')}${ted ? 'Hlídáš ho' : 'Hlídat na dvoře'}</button>`;
};
