// Co potřebuje ten, kdo volá: věc, kolik jich hráč veze z kolika, a v bublině, co leží doma nebo kde se to dá sehnat.
import { im } from './kit';
import { T } from './rozhovor';
import { ITEMS } from '../data/items';
import { odkudKratce } from '../data/odkud';
import type { Chteji } from '../game/radio';

/** `mal` = na zavřenou kartu stačí ikona, barva řekne zbytek. */
export const chtejiHtml = (L: Chteji[], mal = false, co = 'Chtějí'): string =>
  L.map(q => {
    const kde =
      q.ma >= q.n
        ? q.kde
          ? `Je to v tomhle voze: ${q.kde}.`
          : 'Máš to s sebou.'
        : q.zam
          ? 'Máš to s sebou, ale zamčené. Odemkni to v batohu.'
          : q.sklad
            ? `Ve skladu máš ${q.sklad}.`
            : odkudKratce(q.i);
    return `<span class="chc ${q.ma >= q.n ? 'd' : 'z'}" ${T(`${co}: ${ITEMS[q.i].cs.toLowerCase()}`, kde, [
      ['třeba', `${q.n}×`],
      [q.kde ? 'u sebe a ve voze' : 'máš u sebe', `${q.ma}×`, q.ma >= q.n ? 1 : -1]
    ])}>${im(q.i)}${mal ? '' : `${ITEMS[q.i].cs.toLowerCase()}<b>${Math.min(q.ma, q.n)}/${q.n}</b>`}</span>`;
  }).join('');
