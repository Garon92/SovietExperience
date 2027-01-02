// Okno se zprávami: vlevo co se stalo, vpravo peníze a věci. Každá věc je tu jednou a pod svým nadpisem.
import { ITEMS } from '../data/items';
import { PROBL } from '../data/problemy';
import { mn, ohni } from '../core/rod';
import { cz } from '../game/obchod';
import { zijeProblem } from '../game/moc';
import { misto } from '../data/mista';
import { ikonaZpravy, potiz, prehled, rozeber, type Prijem, type Skupina } from '../game/noviny';
import { ic, im } from './kit';
import { T } from './rozhovor';
export const ZPRCSS = `
.zpr{display:grid;grid-template-columns:28px 1fr auto;gap:3px 10px;align-items:center;padding:6px 2px;font:16px/1.25 'PT Mono';text-align:left;overflow-wrap:anywhere}.zpr>*{min-width:0}.zpr>svg{font-size:24px;color:#c1a86b;align-self:start}.zpr.zle>svg{color:var(--zle)}.zpr.dobre>svg{color:var(--dobre)}.zpr small{display:block;font:15px/1.15 'PT Sans Narrow';color:var(--t2)}.zpr .bt{min-height:32px;padding:2px 12px;font-size:15px}
.zpk{grid-column:2/-1;display:flex;flex-wrap:wrap;gap:5px}.zpk>span,.nvv>span{display:inline-flex;align-items:center;gap:3px;padding:2px 9px 2px 3px;border-radius:4px;background:var(--kar2);box-shadow:inset 0 0 0 1px #7a653640;font:700 16px 'PT Sans Narrow'}.zpk .im,.nvv .im{width:30px;height:30px}.zpr.zle .zpk>span{background:#9c2b1b17;box-shadow:inset 0 0 0 1px #9c2b1b55}
.nov{width:min(840px,calc(100vw - 44px));padding:18px 22px 16px;max-height:min(76vh,700px);overflow:auto}.nov.uz{width:min(520px,calc(100vw - 44px))}.nov>h2{display:flex;justify-content:center;align-items:baseline;gap:12px;color:var(--t1);text-shadow:none;border-bottom:3px double #3a1a10;padding-bottom:8px;margin-bottom:12px;font-size:26px}.nov>h2 small{font:15px 'PT Mono';color:var(--t2)}
.nvd{margin:0 0 14px;text-align:center;font:italic 18px/1.35 'PT Mono';color:var(--t2);text-wrap:balance}
.nvg{display:grid;grid-template-columns:minmax(0,1fr) 312px;gap:22px;align-items:start}.nov.uz .nvg{grid-template-columns:minmax(0,1fr)}.nvg h3{display:flex;align-items:baseline;gap:8px;margin:0 0 4px;padding-bottom:4px;border-bottom:1px solid #7a653655;font-size:16px;color:var(--zar)}.nvg h3 b{margin-left:auto;font:400 20px 'Russo One';color:var(--dobre)}.nvg h3 b.z{color:var(--zle)}.nvg section+section{margin-top:14px}.nvg .poz h3{color:var(--zle)}
.nvr{display:flex;align-items:baseline;gap:8px;padding:4px 2px;font:16px/1.2 'PT Mono'}.nvr small{font:15px 'PT Sans Narrow';color:var(--t2)}.nvr b{margin-left:auto;font-weight:400;white-space:nowrap;color:var(--dobre)}.nvr b.z{color:var(--zle)}.nvr b.n{color:var(--t2)}
.nvv{display:flex;flex-wrap:wrap;gap:5px;padding-top:4px}.nvv>i{align-self:center;font:15px 'PT Sans Narrow';color:var(--t2)}
@media(max-width:560px){.nov{padding:14px 14px 12px}.zpr{grid-template-columns:24px minmax(0,1fr) auto;gap:3px 8px}}@media(max-width:760px){.nvg{grid-template-columns:minmax(0,1fr);gap:14px}}
`;
const NADPIS: [Skupina, string][] = [
  ['noc', 'V noci'],
  ['pozor', 'Pozor'],
  ['lide', 'Lidé'],
  ['nove', 'Co je nového']
];
/** Kolik druhů věcí se vypíše, než se zbytek jen spočítá. */
const VECI = 14;
const veci = (L: [string, number][]) =>
  L.map(([v, n]) => `<span ${T(ITEMS[v].cs, '', [['kusů', n]])}>${im(v)}${n > 1 ? `${n}× ` : ''}${ITEMS[v].cs}</span>`).join('');
function radek(l: string): string {
  const { t, L } = rozeber(ohni(l)),
    [i, ton] = ikonaZpravy(l),
    p = potiz(l);
  // trápení města: název sám nic neřekne, tak u něj stojí, o co jde a kde se to řeší
  // co mezitím propadlo nebo se vyřešilo, na tom už není co řešit
  if (p && zijeProblem().some(q => q.id === p && l.startsWith(misto(q.m)?.cs + ':')))
    return `<div class="zpr zle">${ic(i)}<div>${ohni(l)}<small>${PROBL[p].t}</small></div><button class="bt" data-moc ${T('Moc', 'Tam se to dá vyřešit.')}>Řešit</button></div>`;
  return `<div class="zpr ${ton}">${ic(i)}<div>${t}</div>${L.length ? `<div class="zpk">${veci(L)}</div>` : ''}</div>`;
}
const castka = (c: number) => `<b class="${c < 0 ? 'z' : c ? '' : 'n'}">${c < 0 ? '−' : c ? '+' : ''}${cz(Math.abs(Math.round(c)))} ₽</b>`,
  prijem = (p: Prijem) =>
    p.v?.length
      ? `<div class="nvr" ${T(
          p.cs,
          'Nevešly se do skladu a správce je prodal, kdo je zrovna chtěl. Čím víc jich za den je, tím míň za kus. Na trhu v jiném městě za ně dostaneš mnohem víc: pošli tam auto na trasu.',
          p.v.map(([i, n]) => [ITEMS[i].cs, cz(n) + '×'])
        )}>${ohni(p.cs)}<small>hlavně ${ITEMS[p.v[0][0]].cs.toLowerCase()}</small>${castka(p.c)}</div>`
      : `<div class="nvr">${ohni(p.cs)}${p.z == null ? '' : `<small>${p.z ? mn(p.z, 'zákazník', 'zákazníci', 'zákazníků') : 'nikdo nenakoupil'}</small>`}${castka(p.c)}</div>`;
export function novinyHtml(L: string[], nadpis: string, o: { noc?: number; dni?: number; veta?: string } = {}): string {
  const P = prehled(L, o.noc),
    vlevo = NADPIS.filter(([k]) => P.sk[k].length)
      .map(([k, cs]) => `<section class="${k === 'pozor' ? 'poz' : ''}"><h3>${cs}</h3>${P.sk[k].map(radek).join('')}</section>`)
      .join(''),
    vpravo =
      (P.penize.length ? `<section><h3>Peníze${P.penize.length > 1 ? castka(P.suma) : ''}</h3>${P.penize.map(prijem).join('')}</section>` : '') +
      (P.prib.length
        ? `<section><h3>Přibylo doma</h3><div class="nvv">${veci(P.prib.slice(0, VECI))}${
            P.prib.length > VECI
              ? `<i ${T(
                  'A k tomu',
                  P.prib
                    .slice(VECI)
                    .map(([v, n]) => `${n}× ${ITEMS[v].cs}`)
                    .join(', ')
                )}>a ${mn(P.prib.length - VECI, 'další druh', 'další druhy', 'dalších druhů')}</i>`
              : ''
          }</div></section>`
        : '');
  return `<div class="nov pp ${vlevo && vpravo ? '' : 'uz'}"><h2>${nadpis.toUpperCase()}${o.dni! > 1 ? `<small>za ${mn(o.dni!, 'den', 'dny', 'dní')}</small>` : ''}</h2>${o.veta ? `<p class="nvd">${o.veta}</p>` : ''}<div class="nvg">${
    vlevo ? `<div>${vlevo}</div>` : ''
  }${vpravo ? `<div>${vpravo}</div>` : ''}</div></div>`;
}
