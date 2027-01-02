// Náklad vlaku nebo auta: vlevo sklad, batoh a co tu ještě stojí, vpravo vozidlo. Klik přesune celou hromádku.
// Pravé tlačítko dělá totéž co v batohu: věc použije nebo oblékne, a co se použít nedá, to přesune. Se Shiftem jde po kusech.
// „Stálé zásoby“ vpravo nahoře: seznam, kolik čeho má vozidlo vždycky vézt. Vlevo se do něj věci přidávají kliknutím.
// Nahoře je vidět, na kolik kilometrů a dní stačí palivo, jídlo a koleje, a jedním tlačítkem se doplní.
import type { Ui } from './ui';
import { S, it, kg, maxKg, nosit, val, type St } from '../core/state';
import { mn } from '../core/rod';
import { audio } from '../audio/audio';
import { AUT, veVete } from '../data/auta';
import { DRUHY_V, jeDruh, poradiD, type DruhV } from '../data/druhy';
import { SYROVE } from '../data/items';
import { mrazPal } from '../game/doprava';
import {
  chybiMit,
  davkaZ,
  vejdeZ,
  domaNaMit,
  planMit,
  dopln,
  doplnMit,
  jenVBatohu,
  jeTu,
  jdeMit,
  jidloNa,
  krmivaZaDen,
  krmivo,
  zBatohu,
  zeStalych,
  kVylozeniN,
  mit,
  MIT_MAX,
  NA_TRAT,
  tratPo,
  kmPoVylozeni,
  nakK,
  nastavMit,
  planVylozeni,
  rekniMit,
  skladTu,
  syroveV,
  variVlak,
  vedleN,
  vydrzi,
  vyloz,
  type Zasoba
} from '../game/naklad';
import * as O from '../game/obchod';
import type { Auto, Kam } from '../game/obchod';
import { jdePouzit, pouzijZ } from '../game/pouziti';
import { drzi, svych } from '../game/dvory';
import { vKrabici } from '../game/yard';
import { kolikVyloz, kusu, kVylozeni, srovnej, uneseZ, vyloz as vyprazdni } from '../game/veci';
import { hlasSrovnani, kolikNosit } from './batoh';
import { drz } from './drz';
import { castka } from './platba';
import { dni, ic, im, itm, klavPole, poKliku, zamek } from './kit';
import { T } from './rozhovor';

export const NKLCSS = `
.nkl{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:10px;min-height:0;height:100%}.nkl .nkzb{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:9px}
.nkl .zs{display:grid;grid-template-columns:52px 1fr auto;gap:0 12px;align-items:center;padding:8px 10px 8px 8px;border-radius:4px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3)}.nkl .zs .im{width:52px;height:52px;grid-row:1/3}.nkl .zs>.i{font-size:34px;color:var(--t2);grid-row:1/3;justify-self:center}.nkl .zs b{font:400 21px/1.05 'Russo One';color:var(--t1);align-self:end}.nkl .zs b.z{color:var(--zle)}.nkl .zs small{font:15px 'PT Sans Narrow';color:var(--t2);grid-column:2;align-self:start}.nkl .zs .bt{grid-column:3;grid-row:1/3;min-height:38px;padding:4px 12px}
.nkl .nkp{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:10px;min-height:0}.nkl .nks{display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:8px;min-height:0;min-width:0;padding:10px 12px;border-radius:4px;background:linear-gradient(#0c0c09,#14130e);box-shadow:inset 0 0 0 1px var(--l2)}
.nkl .nkh{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-height:38px}.nkl .nkh h3{margin:0;font-size:19px;display:flex;gap:8px;align-items:center;color:var(--t1)}.nkl .nkh h3 .i{color:var(--zar)}.nkl .nkh .tb{min-height:36px}.nkl .nkh .bt{min-height:36px;padding:4px 13px}.nkl .nkh>u{flex:1}.nkl .dru{display:flex;gap:3px}.nkl .dru button{width:32px;height:32px;border-radius:3px;display:grid;place-items:center;font-size:18px;color:var(--t3)}.nkl .dru button:hover{color:var(--t1)}.nkl .dru button.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.nkl .dru button:disabled{opacity:.25}
.nkl .nkmr{overflow:auto;scrollbar-gutter:stable;display:grid;grid-template-columns:repeat(auto-fill,66px);gap:6px;align-content:start;padding:3px;scrollbar-width:thin;scrollbar-color:#8a764a transparent}.nkl .nkmr .it{width:66px;height:66px;cursor:pointer}.nkl .nkmr p{grid-column:1/-1;margin:14px 4px;font:16px 'PT Sans Narrow';color:var(--t3)}
.nkl .nkv{position:relative;height:23px;border-radius:3px;background:var(--p0);box-shadow:inset 0 0 0 1px var(--l2);overflow:hidden}.nkl .nkv i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#c08f3c,#7d5a22)}.nkl .nkv i.p{background:linear-gradient(#e08a4a,#a3301c)}.nkl .nkv span{position:absolute;inset:0;text-align:center;font:14px/23px 'Russo One';color:var(--t0);text-shadow:0 1px 2px #000}
.nkl .nkv.c{margin-top:5px}.nkl .nkv.c i{background:linear-gradient(#6f93a8,#35566a)}.nkl .nkd{display:flex;align-items:center;gap:12px;font:16px 'PT Sans Narrow';color:var(--t3);min-height:36px}.nkl .nkd u{flex:1;text-decoration:none}.nkl .nkd b{font:400 14px 'Russo One';color:var(--t2);margin:0 7px 0 18px}.nkl .nkd b:first-child{margin-left:0}.nkl .nkt{display:flex;flex-wrap:wrap;gap:7px}.nkl .nkt .bt{flex:1 1 150px;min-width:0;min-height:38px;font-size:15px;white-space:nowrap}
.nkw{width:min(1160px,calc(var(--vw)*94));height:min(calc(var(--vh)*86),740px);display:grid;grid-template-rows:auto minmax(0,1fr);gap:10px}.nkw .plate{margin:0}
.nkl .nkrt b{font:400 14px 'Russo One';color:var(--dobre);margin-left:2px}.nkl .nkrt b.z{color:var(--zle)}.nkl .nkmr.nkrs{grid-template-columns:minmax(0,1fr);gap:5px}.nkl .nkr{display:grid;grid-template-columns:44px minmax(0,1fr) auto 32px;gap:0 10px;align-items:center;min-height:52px;padding:3px 4px 3px 6px;border-radius:4px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3)}.nkl .nkr>.im{width:44px;height:44px;grid-row:1/3;cursor:help}.nkl .nkr>.im .im{width:100%;height:100%}.nkl .nkr>b{font:400 16px/1.1 'Russo One';color:var(--t1);align-self:end;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nkl .nkr>small{grid-column:2;font:15px/1.15 'PT Sans Narrow';color:var(--t2);align-self:start}.nkl .nkr>small.z{color:var(--zle)}.nkl .nkr.nic>.im,.nkl .nkr.nic>b,.nkl .nkr.nic>small{opacity:.45}
.nkl .nkrk{grid-column:3;grid-row:1/3;display:flex;align-items:center;border-radius:3px;background:var(--kar2);box-shadow:inset 0 0 0 1px var(--l3)}.nkl .nkrk button{width:34px;height:38px;font:21px 'PT Mono';color:var(--t2)}.nkl .nkrk button:hover{color:var(--zar2);background:var(--kar2)}.nkl .nkrk button:disabled{opacity:.3}.nkl .nkrk input{width:58px;height:38px;border:0;background:#0b0b0866;text-align:center;font:400 18px 'Russo One';color:var(--t0);user-select:text}.nkl .nkrk input:focus{outline:0;box-shadow:inset 0 0 0 1px var(--zar)}.nkl .nkrk input::placeholder{color:var(--t3)}.nkl .nkrx{grid-column:4;grid-row:1/3;width:32px;height:38px;display:grid;place-items:center;font-size:15px;color:var(--t3)}.nkl .nkrx:hover{color:var(--zle)}.nkl .nkrx:disabled{opacity:0}
.nkl .nkr.nkrz{animation:nkrnov .9s ease-out}@keyframes nkrnov{0%{box-shadow:inset 0 0 0 2px var(--zar)}}.nkl .nkrn{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:5px;font:15px 'PT Sans Narrow';color:var(--t3)}.nkl .nkrn .tb{min-height:38px;padding:2px 11px 2px 5px}.nkl .nkrn .im{width:30px;height:30px}.nkl .nkrp{align-items:center;font:16px 'PT Sans Narrow';color:var(--zar2);min-height:36px;gap:8px}
@media(max-width:860px),(max-height:520px){.nkl{height:auto;grid-template-rows:none}.nkl .nkp{grid-template-columns:1fr}.nkl .nkmr{max-height:42vh}.nkw{height:auto;max-height:calc(var(--vh)*90);overflow:auto}}
`;
const prst = () => matchMedia('(pointer:coarse)').matches;
const km = (n: number) => (n === Infinity ? '–' : `${O.cz(Math.floor(n / 10) * 10)} km`);
/** Kolik beden má nejvýš a kolik je plno, i s palivem, které za jízdy ještě drží místo. */
const plno = (a: Auto): [number, number] => [O.zabira(a) + (a.nak === S.store ? O.nespaleno() : 0), O.kapacita(a)];

/** Ukazatel cisteren: benzín a voda jdou napřed do nich. */
function cist(a: Auto): string {
  const c = O.vCisterne(a);
  // za jízdy v nich drží místo i to, co na cestu ještě neshořelo
  if (a.nak === S.store) c.je += O.stranouVCisterne();
  return c.max
    ? `<div class="nkv c" ${T('Cisterna', 'Benzín, nafta a voda se lijí napřed sem a mezi bednami místo neberou.')}><i style="width:${((c.je / c.max) * 100).toFixed(1)}%"></i><span>cisterna ${O.beden(c.je).replace(/ .*/, '')} z ${c.max}</span></div>`
    : '';
}
/** Náklad jednoho vozidla do okna: kreslí se kamkoliv, `kresli` překreslí celé okno kolem. */
export function nakladVozu(ui: Ui, a: Auto, kresli: () => void) {
  const G = ui.G;
  let vlevo: Kam | '' = '',
    druh: DruhV | '' = '',
    /** řádky stálých zásob, dokud je seznam otevřený: co hráč vynuluje, zůstane na místě, ať se mu řádky pod myší nehnou; null = vidět je náklad */
    stale: string[] | null = null,
    /** řádek, který právě přibyl */ novy = '';
  const L: Record<'L' | 'V', St[]> = { L: [], V: [] },
    kolej = AUT[a.t].kudy === 'koleje',
    hotovo = () => {
      ui.hud();
      G.save();
      kresli();
    },
    mista = () => (jeTu(a) ? vedleN(a) : []),
    jmK = (k: Kam) => (k === 'mesto' ? 'Sklad' : O.kamJm(k)),
    icK = (k: Kam) => (k === 'batoh' ? 'bag' : k === 'sklad' || k === 'mesto' ? 'sklad' : AUT[(S.auta as Auto[]).find(x => x.id === k)!.t].ic),
    razeni = (x: St, y: St) => poradiD(x.i) - poradiD(y.i) || it(x).val - it(y).val || (y.q || 0) - (x.q || 0) || y.n - x.n;
  const zasoba = (z: Zasoba): string => {
    const D = davkaZ(a, z, vlevo === 'batoh'),
      /** kolik z dávky se vezme z otevřeného batohu, když jinde není dost */ zB = vlevo === 'batoh' ? zBatohu(a, z) : 0,
      m = vydrzi(a, z),
      J = z === 'jidlo' ? jidloNa(a, vlevo === 'batoh') : null,
      /** kolik z toho je kam dát */ V = J ? [J.L.reduce((n, q) => n + q[2], 0)] : vejdeZ(a, D),
      /** kam až to na trati vystačí potom */ po = z === 'trat' ? tratPo(a, vlevo === 'batoh') : 0,
      /** je toho po ruce dost, ale ve voze není místo */ tesno = J ? J.plno : D.some((q, i) => V[i] < Math.min(q[1], q[2])),
      plno = tesno && V.every(n => !n),
      nic = !jeTu(a) || plno || D.every(q => !q[2]) || (z === 'trat' && D.some(q => !q[2] && !(q[0] === 'ocel' && D.some(x => x[0] === 'kolej')))),
      syr =
        z === 'jidlo' && kolej && !variVlak(a) && (syroveV(a) || mista().some(k => O.nakladK(k).some(s => SYROVE.has(s.i))))
          ? ' Syrové se samo nesní, k tomu musí být ve voze uhlí nebo dřevo do kamen.'
          : '',
      malo = m < (z === 'jidlo' ? 1 : 100),
      zBr = [
        ...(zB ? [['z toho z batohu', zB + '×', 0]] : []),
        ...(nic
          ? []
          : zeStalych(a, z, vlevo === 'batoh').map(([k, i, n]) => [
              `ze stálé zásoby, ${jmK(k).toLowerCase() === 'sklad' ? 'sklad' : jmK(k)}`,
              `${it(i).cs.toLowerCase()} ${n}×`,
              -1
            ]))
      ] as [string, string, number][],
      [ob, cis, pod, kol, tip] =
        z === 'pal'
          ? [
              im(D[0][0]),
              km(m),
              `${it(D[0][0]).cs.toLowerCase()}, na kolik to ujede${mrazPal(a, a.kde) > 1 ? ' v tomhle mrazu' : ''}`,
              '500 km',
              tesno
                ? 'Na dalších pět set kilometrů není ve voze místo, naloží, co se vejde.'
                : `Naloží palivo na dalších pět set kilometrů${D[1] ? `. Co chybí, doplní ${it(D[1][0]).cs.toLowerCase()}.` : '.'}${mrazPal(a, a.kde) > 1 ? ' V jakutském mrazu spálí motor o polovinu víc.' : ''}`
            ]
          : z === 'jidlo'
            ? [
                ic('food'),
                m < 0.05 ? 'nic' : dni(Math.floor(m)).replace(/^0 dní$/, 'necelý den'),
                (S.parta.length ? `jídlo pro tebe a ${mn(S.parta.length, 'parťáka', 'parťáky', 'parťáků')}` : 'jídlo pro tebe') +
                  (krmivo(a) ? ', až se nažerou psi' : ''),
                '3 dny',
                (J!.dni < m + 2.99
                  ? tesno
                    ? 'Na celé tři dny není ve voze místo, naloží, co se vejde a nejdéle vydrží.'
                    : 'Na celé tři dny to nestačí, naloží, co je.'
                  : kolej
                    ? 'Naloží jídlo na další tři dny. Napřed to, co za málo peněz nejvíc zasytí.'
                    : krmivo(a)
                      ? 'Naloží jídlo na další tři dny jízdy. Maso až nakonec, to chtějí psi, a proto ho pak vezme víc.'
                      : 'Naloží jídlo na další tři dny, nejdřív to levné.') + syr
              ]
            : [
                ic('kolej'),
                km(m),
                'tolik rozbité trati spravíš',
                '100 km',
                !nic && po < m + 99
                  ? 'Na celých sto kilometrů není místo nebo materiál. Naloží od všeho tolik, aby to vystačilo co nejdál.'
                  : 'Naloží, co na dalších sto kilometrů trati ještě chybí.'
              ];
    return `<div class="zs">${ob}<b class="${malo && z !== 'trat' ? 'z' : ''}">${cis}</b><small>${pod}</small><button class="bt" data-nd="${z}" ${nic ? 'disabled' : ''} ${T(
      '+ ' + kol,
      plno && jeTu(a)
        ? O.lehkeLetadlo(a) || 'Víc se nevejde.'
        : nic
          ? (jeTu(a) && vlevo !== 'batoh' && jenVBatohu(a, z)
              ? 'Máš to jen u sebe. Otevři vlevo batoh a vezme se to z něj.'
              : 'Není z čeho: ve skladu ani v ostatních vozech nic takového není.') + (z === 'jidlo' ? syr : '')
          : tip,
      J
        ? [
            ...[...J.L.reduce((M, [, s, n]) => M.set(s.i, (M.get(s.i) || 0) + n), new Map<string, number>())]
              .slice(0, 5)
              .map(([i, n]) => [it(i).cs.toLowerCase(), n + '×', 0] as [string, string, number]),
            ...(krmivo(a) ? [['psi sežerou za den jízdy', String(Math.ceil(krmivaZaDen(a))), 0] as [string, string, number]] : []),
            ...(J.L.length
              ? [['pak to vystačí', J.dni < 1 ? 'necelý den' : dni(Math.floor(J.dni + 0.01)), J.dni < m + 2.99 ? -1 : 1] as [string, string, number]]
              : []),
            ...zBr
          ]
        : [
            ...D.map(([i, n, je]) => [it(i).cs.toLowerCase(), `${n} z ${je}`, je < n ? -1 : 0] as [string, string, number]),
            ...(tesno && z !== 'trat' ? [['vejde se', V.reduce((n, q) => n + q, 0) + '×', -1] as [string, string, number]] : []),
            ...(z === 'trat' && !nic ? [['pak spravíš', km(po), po < m + 99 ? 0 : 1] as [string, string, number]] : []),
            ...zBr
          ]
    )}>+ ${kol}</button></div>`;
  };
  const kus = (p: 'L' | 'V', k: Kam, hl: string, dole: () => string, misto?: string): string => {
    L[p] = O.nakladK(k)
      .filter(s => p === 'V' || (jeDruh(s.i, druh) && (!stale || jdeMit(s))))
      .sort(razeni);
    if (misto) return `<div class="nks" data-np="${p}"><div class="nkh">${hl}</div>${misto}${dole()}</div>`;
    return `<div class="nks" data-np="${p}"><div class="nkh">${hl}</div><div class="nkmr">${
      L[p]
        .map((s, i) =>
          itm(
            s,
            p + ':' + i,
            '',
            zamek(s) +
              (p === 'V'
                ? kolikVozit(s)
                : stale
                  ? mit(a, s.i)
                    ? `<span class="nos">${ic('check')}</span>`
                    : ''
                  : k === 'batoh'
                    ? kolikNosit(s)
                    : '')
          )
        )
        .join('') ||
      `<p>${p === 'L' && druh ? 'Nic takového tu není.' : p === 'V' ? 'Prázdno. Klikni vlevo na to, co má jet s tebou.' : 'Prázdno.'}</p>`
    }</div>${dole()}</div>`;
  };
  /** Kolik toho má vozidlo vždycky vézt: číslo na věci v nákladu, červené, když jich má míň. */
  const kolikVozit = (s: St): string => {
    const n = jdeMit(s) ? mit(a, s.i) : 0;
    return n ? `<span class="nos ${svych(a.nak, s.i) < n ? 'm' : ''}">${ic(AUT[a.t].ic)}${n}</span>` : '';
  };
  // ——— stálé zásoby ———
  const pridej = (i: string) => {
      if (!stale!.includes(i)) stale!.push(i);
      // napřed tolik, kolik už veze, jinak rozumný začátek podle toho, na co ta věc je
      if (!mit(a, i))
        nastavMit(
          a,
          i,
          svych(a.nak, i) ||
            davkaZ(a, 'pal').find(q => q[0] === i)?.[1] ||
            Math.ceil(NA_TRAT.find(q => q[0] === i)?.[1] || 0) ||
            Math.max(5, vKrabici(i))
        );
      novy = i;
    },
    /** O kolik hne jedno kliknutí: u desítek po pěti, u stovek po padesáti. */
    krok = (n: number, o: number) => {
      const z = o > 0 ? n : n - 1,
        k = z < 10 ? 1 : z < 50 ? 5 : z < 200 ? 10 : z < 1000 ? 50 : 100;
      return o > 0 ? (Math.floor(n / k) + 1) * k : (Math.ceil(n / k) - 1) * k;
    },
    radky = (): string => {
      const P = jeTu(a) && skladTu(a) ? planMit(a) : [],
        D = stale!.map(i => {
          const n = mit(a, i),
            je = svych(a.nak, i),
            doma = domaNaMit(a, i),
            p = P.find(q => q.i === i),
            plny = !!p && p.jde < Math.min(p.chybi, p.doma);
          return `<div class="nkr ${n ? '' : 'nic'} ${novy === i ? 'nkrz' : ''}" data-mr="${i}"><span class="im" data-i="${i}">${im(i)}</span><b>${it(i).cs}</b><small class="${n && je < n ? 'z' : ''}">veze ${je}${jeTu(a) && skladTu(a) ? ` · doma ${doma}` : ''}${plny ? `, vejde se ${p.jde}` : ''}${drzi(a.nak, i) ? ` · svěřené navíc ${drzi(a.nak, i)}` : ''}</small><span class="nkrk"><button data-mk="-1" ${n ? '' : 'disabled'} aria-label="Míň">−</button><input data-mi="${i}" inputmode="numeric" maxlength="4" autocomplete="off" value="${n || ''}" placeholder="0" aria-label="${it(i).cs}: kolik vždycky vézt"><button data-mk="1" ${n < MIT_MAX ? '' : 'disabled'} aria-label="Víc">+</button></span><button class="nkrx" data-mx ${n ? '' : 'disabled'} aria-label="Nevozit">${ic('x')}</button></div>`;
        }),
        nab = [...(AUT[a.t].pali ? [davkaZ(a, 'pal')[0][0]] : []), ...(kolej ? NA_TRAT.map(q => q[0]) : [])].filter(i => !stale!.includes(i));
      return `<div class="nkmr nkrs">${
        D.join('') || `<p>Klikni vlevo na to, co má ${kolej ? 'vlak' : 'vůz'} vždycky vézt, a nastav kolik. Doma se to pak samo doplní.</p>`
      }${nab.length ? `<div class="nkrn"><span>přidat</span>${nab.map(i => `<button class="tb" data-mp="${i}">${im(i)}${it(i).cs}</button>`).join('')}</div>` : ''}</div>`;
    },
    /** Co jde udělat se seznamem: doplnit hned, nebo si zapamatovat, jak je naloženo teď. */
    dole = (): string => {
      const ch = planMit(a),
        jede = !!S.vlak?.j,
        jde = !jede && ch.some(q => q.jde),
        plny = ch.some(q => q.jde < Math.min(q.chybi, q.doma)),
        N = naklad(),
        proc = jede
          ? 'Vlak jede.'
          : !jeTu(a) || !skladTu(a)
            ? 'Doplňuje se jen doma, ze skladu.'
            : !ch.length
              ? 'Nic nechybí.'
              : plny
                ? 'Je plno, nic z toho se nevejde. Něco vylož, nebo v seznamu uber.'
                : 'Doma nic z toho není, nebo si to tam necháváš.';
      return `<div class="nkt"><button class="bt" data-mdo ${jde ? '' : 'disabled'} ${T(
        'Doplnit teď',
        jde
          ? `Vezme ze skladu, co do stálých zásob chybí. Co si doma necháváš, na to nesáhne.${plny ? ' Všechno se nevejde: napřed jde palivo, pak jídlo a zbytek podle seznamu.' : ''}`
          : proc,
        ch.slice(0, 7).map(q => [it(q.i).cs.toLowerCase(), `${q.jde} z ${q.chybi}`, q.jde < q.chybi ? -1 : 1] as [string, string, number])
      )}>${ic('sklad')}Doplnit teď</button><button class="bt" data-mpo ${N.length ? '' : 'disabled'} ${T(
        'Podle nákladu',
        N.length ? 'Zapamatuje si, co je teď naložené a kolik. Co už v seznamu je, zůstane beze změny.' : 'Všechno, co veze, už v seznamu je.',
        N.slice(0, 7).map(([i, n]) => [it(i).cs.toLowerCase(), n + '×', 0] as [string, string, number])
      )}>${ic(AUT[a.t].ic)}Podle nákladu</button></div>`;
    },
    /** Co je naložené a v seznamu ještě není; svěřený náklad ne. */
    naklad = (): [string, number][] =>
      [...new Set(a.nak.filter(jdeMit).map(s => s.i))]
        .filter(i => !mit(a, i) && svych(a.nak, i) > 0)
        .map(i => [i, Math.min(MIT_MAX, svych(a.nak, i))]);
  /** Proč se nic nenaloží: je plno, nebo letadlo víc neuveze. */
  const plneTady = (x: Auto) => `${O.lehkeLetadlo(x) || veVete(x.t, 'plne')}. Napřed něco vylož.`;
  /** Co se s levou stranou dá udělat najednou: všechno naložit, a batoh srovnat podle toho, co chce hráč nosit. */
  const naraz = (): string => {
    if (stale) return `<div class="nkt nkrp">${ic('plan')}Klikni na věc a přidáš ji do seznamu.</div>`;
    const V = vlevo === 'batoh' ? kVylozeni(L.L) : L.L,
      n = V.reduce((x, s) => x + s.n, 0),
      jde = n && vlevo ? kolikVyloz(nakK(a), L.L, vlevo) : 0,
      stoji = vlevo === 'mesto' && !!S.vlak?.j,
      kam = veVete(a.t, 'do'),
      N = Object.entries(S.nosit || {}).filter(q => q[1] > 0),
      Z = N.filter(([i, m]) => kusu(i) < m);
    return `<div class="nkt"><button class="bt" data-nw ${jde && !stoji ? '' : 'disabled'} ${T(
      `${druh ? 'Tyhle' : 'Všechno'} ${kam}`,
      stoji
        ? 'Vlak jede.'
        : n && !jde
          ? plneTady(a)
          : `${druh ? 'Jen druh, který máš nahoře vybraný.' : 'Jedním klikem celá levá strana.'}${vlevo === 'batoh' ? ' Co máš na sobě, zůstane.' : ''}${V.length < L.L.length ? ' Památka, která působí z kapsy, taky.' : ''}`,
      n ? [['naloží se', jde < n ? `${jde} z ${n}×` : n + '×', jde < n ? -1 : 0]] : []
    )}>${ic(AUT[a.t].ic)}${druh ? 'Tyhle' : 'Vše'} ${kam}</button>${
      vlevo === 'batoh'
        ? `<button class="bt" data-ns ${T(
            'Srovnat batoh',
            `Materiál, cennosti a náhradní výbava ${kam}. ${N.length ? 'Co máš nosit u sebe, to se doplní.' : 'Kolik čeho chceš nosit u sebe, nastavíš v batohu u každé věci.'}`,
            Z.slice(0, 6).map(([i, m]) => [it(i).cs.toLowerCase(), `${kusu(i)} z ${m}`, -1] as [string, string, number])
          )}>${ic('bag')}Srovnat batoh</button>`
        : ''
    }</div>`;
  };
  /** Co vykládka udělá, věc po věci: kolik půjde do skladu a kolik zůstane. Ubude-li paliva, tak i kam to pak dojede. */
  const vylozitR = (): [string, string | number, number?][] => {
    const P = planVylozeni(a),
      km = kmPoVylozeni(a);
    return [
      ...P.slice(0, 6).map(q => [it(q.i).cs.toLowerCase(), `${q.jde}×${q.zustane ? `, zůstane ${q.zustane}` : ''}`] as [string, string]),
      ...(P.length > 6 ? [['a ještě', mn(P.length - 6, 'věc', 'věci', 'věcí')] as [string, string]] : []),
      ...(km != null && isFinite(km) ? [['pak dojede', Math.round(km) + ' km', -1] as [string, string, number]] : [])
    ];
  };
  /** Totéž z druhé strany: co se z vozidla vejde do batohu, nebo celý náklad jinam. */
  const zpatky = (): string => {
    const sk = skladTu(a),
      jede = !!S.vlak?.j,
      kv = kVylozeniN(a),
      vse = L.V.reduce((x, s) => x + s.n, 0),
      bat = vlevo === 'batoh',
      n = bat ? uneseZ(L.V).reduce((x, q) => x + q[1], 0) : vlevo ? kolikVyloz(vlevo, L.V, nakK(a)) : 0,
      cil = (S.auta as Auto[]).find(x => x.id === vlevo),
      stoji = vlevo === 'mesto' && jede,
      kam = bat ? 'do batohu' : vlevo === 'sklad' || vlevo === 'mesto' ? 'do skladu' : veVete(cil?.t, 'do');
    return `<div class="nkt">${
      sk
        ? `<button class="bt" data-nv ${kv && !jede ? '' : 'disabled'} ${T(
            'Vyložit mimo zásoby',
            jede
              ? 'Vlak jede.'
              : kv
                ? `Jde do skladu. Palivo a jídlo zůstanou${Object.keys(a.mit || {}).length ? '. Čemu máš určenou stálou zásobu, z toho zůstane jen ta' : ', stejně jako zamčené věci a svěřený náklad'}.`
                : 'Kromě zásob na cestu tu nic není.',
            kv ? vylozitR() : []
          )}>${ic('sklad')}Vyložit mimo zásoby</button>`
        : ''
    }${
      vlevo
        ? `<button class="bt" data-nz ${n && !stoji ? '' : 'disabled'} ${T(
            `Vše ${kam}`,
            stoji
              ? 'Vlak jede.'
              : bat
                ? 'Kolik uneseš, aby ses neloudal. Zbytek zůstane naložený.'
                : vse && !n && cil
                  ? plneTady(cil)
                  : 'Celý náklad, i palivo a jídlo.',
            vse ? [[bat ? 'uneseš' : 'přendá se', n < vse ? `${n} z ${vse}×` : n + '×', n < vse ? -1 : 0]] : []
          )}>${ic(icK(vlevo))}Vše ${kam}</button>`
        : ''
    }</div>`;
  };
  const html = (): string => {
    const M = mista();
    if (!vlevo || !M.includes(vlevo)) vlevo = M[0] || '';
    const [n, m] = plno(a),
      cena = Math.round(a.nak.reduce((x, s) => x + val(s), 0)),
      dru = `<span class="dru">${DRUHY_V.map(([d, cs, i]) => `<button data-nc="${d}" class="${druh === d ? 'on' : ''}" ${druh === d || (vlevo && O.nakladK(vlevo).some(s => jeDruh(s.i, d))) ? '' : 'disabled'} ${T(cs, druh === d ? 'Klik: zase všechno.' : 'Ukáže jen tohle.')}>${ic(i)}</button>`).join('')}</span>`,
      druhu = O.nakladK(vlevo || 'batoh').length;
    return `<div class="nkl"><div class="nkzb">${AUT[a.t].pali ? zasoba('pal') : ''}${zasoba('jidlo')}${kolej ? zasoba('trat') : ''}</div>
    <div class="nkp">${
      vlevo
        ? kus(
            'L',
            vlevo,
            `${M.map(k => `<button class="tb ${k === vlevo ? 'on' : ''}" data-nm="${k}">${ic(icK(k))}${jmK(k)}</button>`).join('')}<u></u>${dru}`,
            () =>
              naraz() +
              (vlevo === 'batoh'
                ? `<div class="nkv" ${T('Váha batohu', 'Nad mez tě každé kilo trochu zpomalí a víc unaví.')}><i class="${kg() > maxKg() ? 'p' : ''}" style="width:${Math.min(100, (kg() / maxKg()) * 100).toFixed(1)}%"></i><span>${O.cz(kg())} z ${O.cz(maxKg())} kg</span></div>`
                : `<div class="nkv"><span>${mn(druhu, 'druh', 'druhy', 'druhů')}</span></div>`)
          )
        : `<div class="nks"><div class="nkh"></div><div class="nkmr"><p>Vozidlo stojí jinde. Nakládat jde, jen když jsi u něj.</p></div><i></i></div>`
    }${kus(
      'V',
      nakK(a),
      `<h3>${ic(AUT[a.t].ic)}${O.autoJm(a)}</h3><u></u><button class="tb nkrt ${stale ? 'on' : ''}" data-mt ${T(
        'Stálé zásoby',
        `Co a kolik toho má ${kolej ? 'vlak' : 'vůz'} vždycky vézt. Doma se to doplní samo: po příjezdu a znovu před cestou. Na to, co si v Přehledu dvora necháváš doma, se nesáhne.`,
        chybiMit(a)
          .slice(0, 7)
          .map(([i, m]) => [it(i).cs.toLowerCase(), `chybí ${m}`, -1] as [string, string, number])
      )}>${ic('plan')}Stálé zásoby${a.mit ? `<b class="${chybiMit(a).length ? 'z' : ''}">${Object.keys(a.mit).length}</b>` : ''}</button>`,
      () =>
        (stale ? dole() : zpatky()) +
        `<div class="nkv" ${T(
          'Náklad',
          `Bedna je patnáct uhlí, deset ryb nebo pět lékárniček.${kolej ? ' Služební a nákladní vagony místa přidají.' : ''}`,
          [
            ['naloženo', O.beden(n)],
            ['uveze', O.beden(m)],
            ['hodnota', castka(cena)]
          ]
        )}><i class="${n > m + 0.01 ? 'p' : ''}" style="width:${Math.min(100, (n / Math.max(1, m)) * 100).toFixed(1)}%"></i><span>${O.beden(n)} z ${O.beden(m).replace(/ .*/, '')}</span></div>${cist(a)}`,
      stale ? radky() : undefined
    )}</div>
    <div class="nkd"><u>${
      stale
        ? prst()
          ? 'Číslo se dá i napsat. Nula věc ze seznamu vyřadí.'
          : '<b>Číslo</b>dá se i napsat<b>Shift + klik na + a −</b>desetkrát víc<b>Nula</b>věc ze seznamu vyřadí'
        : prst()
          ? 'Klepnutí přesune celou hromádku. Podržení věc použije, z materiálu vezme kus.'
          : '<b>Klik</b>přesunout<b>Pravé tlačítko</b>použít, obléct<b>Shift + pravé</b>po kusech, drž a jedou další'
    }</u><button class="tb ${a.vyl ? 'on' : ''}" data-na ${T('Doma vykládat samo', 'Kdykoliv s ním přijedeš domů, jde všechno samo do skladu. Zůstane palivo, jídlo a zamčené věci. Čemu určíš stálou zásobu, z toho zůstane jen ta, i z paliva.', [['teď', a.vyl ? 'zapnuté' : 'vypnuté']])}>${ic('home')}Doma vykládat samo</button></div></div>`;
  };
  /** Přesune z jedné strany na druhou nejvýš n kusů. */
  const dej = (p: 'L' | 'V', s: St, n: number, ticho = false): number => {
    if (!vlevo || !jeTu(a)) return 0;
    const z = p === 'L' ? vlevo : nakK(a),
      kam = p === 'L' ? nakK(a) : vlevo;
    if ((z === 'mesto' || kam === 'mesto') && S.vlak?.j) return 0;
    const m = O.presunVec(z, kam, s, n, true);
    if (!m && !ticho) {
      audio.sfx('locked', { vol: 0.5 });
      ui.toast(
        kam === 'batoh' ? 'Batoh je plný, víc neuneseš' : `${AUT[a.t].kudy === 'koleje' ? 'Do vlaku' : 'Do vozu'} se víc nevejde`,
        'crate',
        -1
      );
    }
    return m;
  };
  /** Pravé tlačítko: totéž co v batohu. Věc se použije nebo oblékne; co se použít nedá, přesune se celé, prstem po kusu. */
  const hned = (p: 'L' | 'V', s: St) => {
    const Z = O.nakladK(p === 'L' ? vlevo || 'batoh' : nakK(a)),
      okno = ui.cur;
    if (!jeTu(a)) return ui.toast('Vozidlo stojí jinde', 'crate', -1);
    if (it(s).slot) {
      ui.equip(s, Z);
      audio.sfx('clank', { vol: 0.6 });
    } else if (jdePouzit(s)) {
      if (!pouzijZ(G as any, s, Z)) return kresli();
      audio.sfx('click', { vol: 0.6 });
    } else if (dej(p, s, prst() ? 1 : s.n)) audio.sfx('loot', { vol: 0.5 });
    // kniha nebo dopis si mohly otevřít svoje okno
    if (ui.cur !== okno) return (ui.hud(), G.save());
    hotovo();
  };
  const naKusu = (ev: Event): ['L' | 'V', St] | null => {
    const e = (ev.target as HTMLElement).closest<HTMLElement>('.nkmr .it');
    if (!e) return null;
    const [p, i] = e.dataset.k!.split(':') as ['L' | 'V', string],
      s = L[p][+i];
    return s ? [p, s] : null;
  };
  /** Překreslí a k právě přidanému řádku seznam odroluje. */
  const ukaz = (ev: Event) => {
    const e = ev.currentTarget as HTMLElement;
    hotovo();
    e.querySelector(`[data-mr="${novy}"]`)?.scrollIntoView({ block: 'nearest' });
    novy = '';
  };
  return {
    html,
    /** Kliknutí v nákladu; pravda = bylo to tady. */
    klik(ev: Event): boolean {
      const b = (ev.target as HTMLElement).closest('button') as HTMLButtonElement | null,
        q = b?.dataset,
        k = naKusu(ev);
      if (k && stale) {
        pridej(k[1].i);
        audio.sfx('click', { vol: 0.5 });
        ukaz(ev);
        return true;
      }
      if (k) {
        const n = k[1].n,
          m = dej(k[0], k[1], n);
        if (m) audio.sfx('loot', { vol: 0.5 });
        if (m && m < n) ui.toast(`Vešlo se jen ${m}×`, 'crate', -1);
        hotovo();
        return true;
      }
      if (!b || !q || b.disabled) return false;
      const rad = b.closest<HTMLElement>('[data-mr]')?.dataset.mr;
      if (q.mt !== undefined) stale = stale ? null : Object.keys(a.mit || {});
      else if (q.mp) {
        pridej(q.mp);
        audio.sfx('click', { vol: 0.5 });
        ukaz(ev);
        return true;
      } else if (rad && q.mk) {
        let n = mit(a, rad);
        for (let j = (ev as MouseEvent).shiftKey ? 10 : 1; j > 0; j--) n = krok(n, +q.mk);
        nastavMit(a, rad, n);
      } else if (rad && q.mx !== undefined) nastavMit(a, rad, 0);
      else if (q.mpo !== undefined)
        for (const [i, n] of naklad()) {
          if (!stale!.includes(i)) stale!.push(i);
          nastavMit(a, i, n);
        }
      else if (q.mdo !== undefined) {
        const r = doplnMit(a);
        audio.sfx(r.L.length ? 'loot' : 'locked', { vol: 0.6 });
        ui.toast(rekniMit(a, r), 'crate', r.L.length ? 1 : -1);
        hotovo();
        return true;
      } else if (q.nm) {
        vlevo = q.nm;
        // jinde nic takového neleží: výběr druhu by jen ukázal prázdno
        if (druh && !O.nakladK(vlevo).some(s => jeDruh(s.i, druh))) druh = '';
      } else if (q.nc !== undefined) druh = druh === q.nc ? '' : (q.nc as DruhV);
      else if (q.nd) {
        const m = dopln(a, q.nd as Zasoba, vlevo === 'batoh');
        audio.sfx(m ? 'loot' : 'locked', { vol: 0.6 });
        if (!m) ui.toast('Víc se nevejde', 'crate', -1);
        else hotovo();
        return true;
      } else if (q.nw !== undefined && vlevo) {
        const { dal, plno: zb } = vyprazdni(nakK(a), L.L, vlevo);
        audio.sfx(dal ? 'loot' : 'locked', { vol: 0.6 });
        if (dal) ui.toast(`Naloženo ${dal}×`, AUT[a.t].ic, 1);
        if (zb) ui.toast(`${O.lehkeLetadlo(a) || veVete(a.t, 'plne')}, zůstalo ${mn(zb, 'kus', 'kusy', 'kusů')}`, 'crate', -1);
        hotovo();
        return true;
      } else if (q.ns !== undefined) {
        // napřed ze skladu, ať zásoby na cestu zůstanou, kde jsou
        const M = mista().filter(k => k !== 'batoh' && !(k === 'mesto' && S.vlak?.j)),
          doma = M.filter(k => k === 'sklad' || k === 'mesto'),
          r = srovnej(nakK(a), [...doma, nakK(a), ...M.filter(k => k !== 'sklad' && k !== 'mesto')]);
        audio.sfx(r.dal || r.vzal ? 'loot' : 'locked', { vol: 0.6 });
        hlasSrovnani(ui, r, a.t, true);
        hotovo();
        return true;
      } else if (q.nz !== undefined && vlevo) {
        const bat = vlevo === 'batoh',
          r = bat ? { dal: 0, plno: 0 } : vyprazdni(vlevo, L.V, nakK(a));
        if (bat)
          for (const [s, n] of uneseZ([...L.V])) {
            const zb = s.n,
              m = n ? O.presunVec(nakK(a), 'batoh', s, n) : 0;
            r.dal += m;
            r.plno += zb - m;
          }
        audio.sfx(r.dal ? 'loot' : 'locked', { vol: 0.6 });
        if (r.dal) ui.toast(`${bat ? 'V batohu' : 'Přendáno'} ${r.dal}×`, icK(vlevo), 1);
        if (r.plno) ui.toast(`${bat ? 'Víc neuneseš' : 'Víc se nevejde'}, zůstalo ${mn(r.plno, 'kus', 'kusy', 'kusů')}`, 'crate', -1);
        hotovo();
        return true;
      } else if (q.nv !== undefined) {
        const m = vyloz(a);
        audio.sfx('loot');
        ui.toast(`Vyloženo do skladu ${m}×`, 'sklad', 1);
        hotovo();
        return true;
      } else if (q.na !== undefined) {
        if (a.vyl) delete a.vyl;
        else a.vyl = 1;
        G.save();
      } else return false;
      audio.sfx('click', { vol: 0.5 });
      if (q.mt !== undefined || q.nm || q.nc !== undefined) kresli();
      else hotovo();
      return true;
    },
    /** Pravé tlačítko věc použije. Se Shiftem jde po kusech, dokud ho hráč nepustí: stejně jako v batohu. */
    drz(e: HTMLElement) {
      drz(
        e,
        ev => {
          const k = ev.shiftKey && !stale ? naKusu(ev) : null;
          if (k) ui.tip?.hide();
          return k && ((n: number) => (k[1].n > 0 && L[k[0]].includes(k[1]) ? dej(k[0], k[1], n) : 0));
        },
        m => {
          if (m) audio.sfx('loot', { vol: 0.4 });
          hotovo();
        }
      );
      e.addEventListener('contextmenu', ev => {
        const k = naKusu(ev);
        if (!k) return;
        ev.preventDefault();
        ev.stopPropagation();
        ui.tip?.hide();
        if (!stale) hned(...k);
      });
      // množství psané rukou: písmena se sem nedostanou a klávesy neřídí hru pod oknem
      const pole = (ev: Event) => ((ev.target as HTMLElement).matches?.('[data-mi]') ? (ev.target as HTMLInputElement) : null);
      e.addEventListener('keydown', ev => {
        const i = pole(ev);
        if (i) klavPole(ev, i);
      });
      e.addEventListener('input', ev => {
        const i = pole(ev);
        if (i) i.value = i.value.replace(/\D/g, '');
      });
      e.addEventListener('focusin', ev => pole(ev)?.select());
      e.addEventListener('change', ev => {
        const i = pole(ev);
        if (!i) return;
        nastavMit(a, i.dataset.mi!, +i.value);
        // kdo z pole rovnou klikl na tlačítko, tomu se nesmí pod prstem překreslit
        poKliku(() => e.isConnected && hotovo());
      });
    }
  };
}
/** Samostatné okno pro auto, saně nebo drezínu. */
export function nakladOkno(ui: Ui, a: Auto) {
  const e = ui.win('naklad', '<div class="nkw"></div>').firstElementChild as HTMLElement,
    N = nakladVozu(ui, a, () => kresli());
  const kresli = () => {
    if (!e.isConnected && e.innerHTML) return;
    const sc = [...e.querySelectorAll('.nkmr')].map(x => x.scrollTop);
    e.innerHTML = `<div class="plate">${ic(AUT[a.t].ic)}<b>${O.autoJm(a).toUpperCase()}</b></div>${N.html()}`;
    [...e.querySelectorAll('.nkmr')].forEach((x, i) => (x.scrollTop = sc[i] || 0));
  };
  kresli();
  N.drz(e);
  e.addEventListener('click', ev => void N.klik(ev));
}
