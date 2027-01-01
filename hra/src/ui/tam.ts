// Dojít a Běžet: stejná dvojice tlačítek v plánu města i na kartách domů. Říká předem, za jak dlouho tam hráč bude a co ho to stojí.
import { S } from '../core/state';
import { minutChuze, procNeBeh } from '../game/adresa';
import { cz } from '../game/obchod';
import { BEH_NRG } from '../data/rules';
import type { Game } from '../game/game';
import { ic } from './kit';
import { T } from './rozhovor';

export const hhmm = (m: number) =>
  m < 60 ? Math.max(1, Math.round(m)) + ' min' : (m < 600 ? (m / 60).toFixed(1).replace('.0', '').replace('.', ',') : Math.round(m / 60)) + ' h';

/** @param p cesta ulicí, kterou by šel; prázdná = už tam stojí a není kam jít */
export function tamHtml(G: Game, p: [number, number][] | null | undefined, sm = ''): string {
  if (!p?.length) return '';
  const neb = procNeBeh();
  return `<button class="bt ${sm}" data-tam="0" ${T('Dojít tam', '', [['tam', hhmm(minutChuze(G, p))]])}>${ic('boots')}Dojít</button><button class="bt ${sm}" data-tam="1" ${neb ? 'disabled' : ''} ${T(
    'Běžet tam',
    neb || 'Jsi tam dřív, ale unaví to a je tě slyšet.',
    neb
      ? []
      : [
          ['tam', hhmm(minutChuze(G, p, true))],
          ['síly', '−' + cz(Math.max(0.1, Math.min(p.length, (S.nrg - 3) / BEH_NRG) * BEH_NRG)), -1]
        ]
  )}>${ic('run')}Běžet</button>`;
}
