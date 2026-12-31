// Co pojede osobním vlakem v zavazadlovém voze: na jízdence v depu i na mapě stejně, a jedním klikem to může zůstat stát.
import { S, it } from '../core/state';
import { mn } from '../core/rod';
import { AUT } from '../data/auta';
import { doVagonu } from '../game/koleje';
import type { Auto } from '../game/obchod';
import { audio } from '../audio/audio';
import { ic } from './kit';
import { T } from './rozhovor';

const veze = (a: Auto) => {
  const n = a.nak.reduce((x, s) => x + s.n, 0),
    L = [...a.nak].sort((x, y) => y.n - x.n);
  return n
    ? `${L[0].n}× ${it(L[0]).cs.toLowerCase()}${L.length > 1 ? ` a ${mn(L.length - 1, 'další věc', 'další věci', 'dalších věcí')}` : ''}`
    : 'prázdné';
};
/** Tlačítko na jízdence. Prázdné, když není co vézt. */
export function zavazadla(): string {
  const L = doVagonu();
  if (!L.length) return '';
  const jede = S.zavaz !== 0,
    n = L.reduce((x, a) => x + a.nak.reduce((y, s) => y + s.n, 0), 0),
    co = L.length < 3 ? L.map(a => AUT[a.t].cs.toLowerCase()).join(' a ') : mn(L.length, 'vozidlo', 'vozidla', 'vozidel');
  return `<button class="tb zvz ${jede ? 'on' : ''}" data-zavaz ${T(
    'Zavazadlový vůz',
    jede ? 'Tohle pojede s tebou i s nákladem. Klik: nechat to stát tady.' : 'Zůstane to stát tady i s nákladem. Klik: vzít to s sebou.',
    L.map(a => [AUT[a.t].cs, veze(a)] as [string, string])
  )}>${ic('crate')}${jede ? 'Pojede' : 'Zůstane tady'}: ${co}${n ? ` · ${mn(n, 'věc', 'věci', 'věcí')}` : ''}</button>`;
}
/** Klik na něj. */
export function prepniZavazadla() {
  if (S.zavaz === 0) delete S.zavaz;
  else S.zavaz = 0;
  audio.sfx('click', { vol: 0.5 });
}
