// Který stroj na dvoře věc vyrábí a z čeho: řádek do vysvětlivky, aby šlo na první pohled poznat, jak ji automatizovat.
import { ITEMS } from '../data/items';
import { KRAJ } from '../data/kraje';
import { LOZ_CS, PORADI, STAVBY, type Lozisko, type Rec, type Stavba } from '../data/vyroba';
import { S, cityS } from '../core/state';
import { umiStavet } from '../game/yard';
const male = (i: string) => ITEMS[i].cs.toLowerCase(),
  zCeho = (r: Rec) => (r.h ? LOZ_CS[r.h as Lozisko].toLowerCase() : r.in.map(([i, n]) => male(i) + (n > 1 ? ' ' + n : '')).join(', '));
const TEZI: Stavba[] = ['rypadlo', 'vrt', 'hlubina'];
/** Nejvýš dva stroje: napřed co jde hned, pak co chce výzkum nebo jiný kraj. Krajové postupy, které hráč nezná, neprozradí. */
export function radkyVyroby(i: string): [string, string][] {
  const kraj = cityS()?.kraj || '',
    L: { k: Stavba; z: string[]; v: number; p: string }[] = [];
  for (const k of PORADI) {
    const R = (STAVBY[k]!.recs || []).filter(r => (r.out === i || r.b?.[0] === i) && (!r.v?.startsWith('k_') || S.vyz.includes(r.v)));
    if (!R.length || (STAVBY[k]!.v?.startsWith('k_') && !umiStavet(k))) continue;
    const tady = R.filter(r => !r.kr || r.kr.includes(kraj)),
      hned = umiStavet(k) ? tady.filter(r => !r.v || S.vyz.includes(r.v)) : [],
      vyber = hned.length ? hned : tady.length ? tady : R,
      kde = [...new Set(R.flatMap(r => r.kr || []))];
    L.push({
      k,
      z: [...new Set(vyber.map(zCeho).filter(Boolean))].slice(0, 2),
      v: hned.length ? 0 : tady.length ? 1 : 2,
      p: hned.length
        ? ''
        : tady.length
          ? 'po výzkumu'
          : kde.length > 2
            ? `tady ne, třeba ${KRAJ[kde[0]].v}`
            : `jen ${kde.map(q => KRAJ[q].v).join(' a ')}`
    });
  }
  return L.sort((a, b) => a.v - b.v)
    .slice(0, 2)
    .map((q, j) => [
      j ? 'nebo' : TEZI.includes(q.k) ? 'těží' : 'vyrábí',
      STAVBY[q.k]!.cs.toLowerCase() +
        (q.k === 'rypadlo' ? ' na ložisku' : '') +
        (q.z.length ? ': ' + q.z.join(' nebo ') : '') +
        (q.p ? ` (${q.p})` : '')
    ]);
}
