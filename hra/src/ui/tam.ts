// Dojít a Běžet: stejná dvojice tlačítek v plánu města i na kartách domů. Říká předem, za jak dlouho tam hráč bude a co ho to stojí.
import { S } from '../core/state';
import { odhadChuze, procNeBeh } from '../game/adresa';
import { procNeVen } from '../game/misto';
import { cz } from '../game/obchod';
import type { Odchod } from '../game/podzemi';
import type { Game } from '../game/game';
import { mn } from '../core/rod';
import { ic } from './kit';
import { T } from './rozhovor';

export const hhmm = (m: number) =>
  m < 60 ? Math.max(1, Math.round(m)) + ' min' : (m < 600 ? (m / 60).toFixed(1).replace('.0', '').replace('.', ',') : Math.round(m / 60)) + ' h';

/**
 * @param p cesta ulicí, kterou by šel; prázdná = už tam stojí a není kam jít.
 * @param od kudy se na ulici teprve vyjde, když je hráč pod zemí.
 * Kdo je někde, odkud se do ulic rovnou nedá, tomu se to řekne tady, ne až po kliknutí; čas pak platí od východu.
 */
export function tamHtml(G: Game, p: [number, number][] | null | undefined, sm = '', od?: Odchod): string {
  if (!p?.length) return '';
  const ven = procNeVen(G as never, p[p.length - 1]),
    jeden = (beh: boolean) => {
      const ne = ven || (beh ? procNeBeh() : ''),
        q = odhadChuze(G, p, beh, od),
        r: [string, string, number?][] =
          ne && !ven
            ? []
            : [
                [ven ? 'od východu' : 'tam', hhmm(q.min)],
                ...(od && !ven && (od.zebrik || od.dole.length)
                  ? [['ven', `${od.zebrik ? 'poklopem' : 'po schodech'}, ${mn(od.dole.length, 'krok', 'kroky', 'kroků')}`] as [string, string]]
                  : []),
                ['síly', '−' + cz(Math.max(0.1, Math.round(q.sil * 10) / 10)), q.dojdou || beh ? -1 : 0],
                ...(q.dojdou ? [] : ([['zbude', String(Math.round(S.nrg - q.sil))]] as [string, string][]))
              ];
      return `<button class="bt ${sm}" data-tam="${+beh}" ${ne ? 'disabled' : ''} ${T(
        beh ? 'Běžet tam' : 'Dojít tam',
        ne || (beh ? 'Jsi tam dřív, ale unaví to a je tě slyšet.' : ''),
        r,
        !ne && q.dojdou ? 'Síly ti dojdou cestou a pak ubývá zdraví. Odpočiň si, nebo něco odlož.' : ''
      )}>${ic(beh ? 'run' : 'boots')}${beh ? 'Běžet' : 'Dojít'}</button>`;
    };
  return jeden(false) + jeden(true);
}
