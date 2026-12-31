// Co potřebuje ten, kdo volá: věc, kolik jich hráč veze z kolika, a v bublině, co leží doma nebo kde se to dá sehnat.
import { im } from './kit';
import { T } from './rozhovor';
import { ITEMS } from '../data/items';
import { odkudKratce } from '../data/odkud';
import { maxKg } from '../core/state';
import { coVzit, jdeVzit, type Chteji, type Nakl } from '../game/sebou';
import type { Auto } from '../game/obchod';
import { ic } from './kit';

/** `mal` = na zavřenou kartu stačí ikona, barva řekne zbytek. */
export const chtejiHtml = (L: Chteji[], mal = false, co = 'Chtějí'): string =>
  L.map(q => {
    const kde =
      q.ma >= q.n
        ? (q.tam || 0) >= q.n
          ? 'Už to v cíli leží.'
          : q.kde
            ? `Je to v tomhle voze: ${q.kde}.`
            : q.tam
              ? 'Část máš s sebou, zbytek už leží v cíli.'
              : 'Máš to s sebou.'
        : q.zam
          ? 'Máš to s sebou, ale zamčené. Odemkni to v batohu.'
          : q.jinde
            ? `Veze to jiný vůz: ${q.jinde}. Pojedeš jen jedním, přelož to.`
            : q.sklad
              ? `Ve skladu máš ${q.sklad}.`
              : odkudKratce(q.i);
    return `<span class="chc ${q.ma >= q.n ? 'd' : 'z'}" ${T(`${co}: ${q.nebo || ITEMS[q.i].cs.toLowerCase()}`, kde, [
      ['třeba', `${q.n}×`],
      [q.tam ? 'dohromady máš' : q.kde ? 'u sebe a ve voze' : 'máš u sebe', `${q.ma}×`, q.ma >= q.n ? 1 : -1],
      ...(q.tam ? [['z toho v cíli', `${Math.min(q.tam, q.n)}×`] as [string, string]] : [])
    ])}>${im(q.i)}${mal ? '' : `${ITEMS[q.i].cs.toLowerCase()}<b>${Math.min(q.ma, q.n)}/${q.n}</b>`}</span>`;
  }).join('');
/**
 * Tlačítko, kterým se to vezme ze skladu, a hned vedle, co to udělá s batohem: kolik bude vážit a co se nevejde.
 * Když by hráč zpomalil, může vzít jen tolik, aby nezpomalil.
 */
export function vzitHtml(L: Chteji[], auto: Auto | null, doCeho: string): string {
  if (!jdeVzit(L)) return '';
  const p = coVzit(L, auto),
    m = maxKg(),
    vaha = (q: Nakl) => `${String(Math.round(q.kg * 10) / 10).replace('.', ',')}/${m} kg`,
    tezky = p.kg > m + 0.05 && p.L.some(q => q.kam === 'batoh'),
    l = tezky ? coVzit(L, auto, true) : p,
    kam = `Co chybí, vezme se ze skladu ${doCeho} nebo do batohu.`;
  if (!p.n)
    return `<span class="chv z" ${T('Nic se nevejde', `Ve skladu to je, ale do batohu ani ${doCeho} se už nevejde ani kus. Něco vylož.`, [['batoh', vaha(p), -1]])}>${ic('weight')}plno ${vaha(p)}</span>`;
  return `<button class="tb" data-vzit ${T('Vzít s sebou', kam, [
    ['vezme se', `${p.n}×`],
    ['batoh potom', vaha(p), tezky ? -1 : 0],
    ...(p.zbude ? [['nevejde se', `${p.zbude}×`, -1] as [string, string, number]] : [])
  ])}>${ic('sklad')}Vzít ze skladu</button>${
    tezky && l.n
      ? `<button class="tb" data-vzit="l" ${T('Jen co lehce unesu', 'Vezme jen tolik, aby tě náklad nezpomalil.', [
          ['vezme se', `${l.n}×`],
          ['zůstane ve skladu', `${p.n + p.zbude - l.n}×`],
          ['batoh potom', vaha(l), 1]
        ])}>${ic('weight')}Jen nalehko</button>`
      : ''
  }${tezky || p.zbude ? `<span class="chv z">${vaha(p)}${p.zbude ? ` · nevejde se ${p.zbude}×` : ''}</span>` : ''}`;
}
