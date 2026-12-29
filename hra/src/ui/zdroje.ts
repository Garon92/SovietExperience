// Z čeho se to vezme: věci s tím, kolik jich je a kolik chybí, a pod nimi, odkud se opravdu vezmou. Stejně v depu, ve výbavě, na trati i na mapě.
import { S, it } from '../core/state';
import * as K from '../game/koleje';
import { poRuce, nakladK, vlakSklad, type Auto, type Kam } from '../game/obchod';
import { im } from './kit';
import { T } from './rozhovor';

/** Druh vozidla ve větě „vezme se …“. */
const zVozu = (t: string) =>
  ({
    drezina: 'z drezíny',
    motorova: 'z drezíny',
    kolo: 'z kola',
    sane: 'ze saní',
    sobi: 'ze saní',
    lod: 'z lodi',
    an2: 'z letadla',
    parni: 'z vlaku',
    vlak: 'z vlaku',
    obrneny: 'z vlaku',
    kolos: 'z vlaku'
  })[t] || 'z auta';
/** „ze skladu“, „z batohu“, „z vlaku Santa“ */
export function odkudCs(k: Kam): string {
  if (k === 'batoh') return 'z batohu';
  if (k === 'mesto') return 'ze skladu';
  const a = k === 'sklad' ? vlakSklad() : ((S.auta || []) as Auto[]).find(x => x.id === k);
  if (!a) return 'ze skladu';
  // víc stejných vozů v řadě se pozná jen podle jména
  return zVozu(a.t) + (a.jm ? ' ' + a.jm : '');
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
    const kol = Math.min(poRuce('kolej'), Math.max(Math.floor(n / 5), poRuce('ocel') < n ? Math.ceil((n - poRuce('ocel')) / 5) : 0));
    for (const [k, m] of K.odkud('kolej', kol)) z.push([k, m, 'kolejnice']);
    for (const [k, m] of K.odkud('ocel', Math.max(0, n - kol * 5))) z.push([k, m, '']);
    return { z, mam: K.naTrat('ocel') };
  }
  for (const [k, m] of K.odkud(i, n)) z.push([k, m, '']);
  return { z, mam: poRuce(i) };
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
        ? [['třeba', n], ['máš', mam, -1], ...kdeJsou(i)] // prettier-ignore
        : z.map(([k, m, co]) => [odkudCs(k), m + '×' + (co ? ' ' + co : '')] as [string, string]);
    return `<span class="${ne ? 'z' : ''}" ${T(it(i).cs, trat && i === 'ocel' ? 'Kolejnice z válcovny vydá za pět kusů oceli.' : ne ? 'Kde to sehnat, řekne zápisník.' : '', R)}>${im(i)}${ne ? `${mam}<u>/${n}</u>` : n}</span>`;
  }).join('')}</div>`;
/** Věci i s větou, odkud se vezmou. */
export const zdrojeHtml = (L: [string, number][], trat = false): string => {
  // odkud, to má smysl říct, až když je z čeho brát
  const v = staciV(L, trat) && vetaZdroju(L, trat);
  return veciHtml(L, trat) + (v ? `<p class="zdo">${v}.</p>` : '');
};
export const staciV = (L: [string, number][], trat = false) => L.every(([i, n]) => (trat ? K.naTrat(i) : poRuce(i)) >= n);
