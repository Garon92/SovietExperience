// Tržiště: dvanáct druhů zboží se živou cenou, vlastní věci na prodej, zakázky, půjčky, dluhy a pult pod pultem.
import { jasneHorsi, soupisKusu } from './porovnej';
import { pohNaTrhu, kupPoh } from '../game/pohlednice';
import { obr } from './pohlednice';
import { KRAJ } from '../data/kraje';
import { KRAJOVA } from '../data/krajove';
import { doDni } from '../core/rod';
import { misto, obecM } from '../data/mista';
import type { Ui } from './ui';
import { S, St, type City, it, cityS, dayN, kg, maxKg, mk, val, um, clamp, take, jeZam, svoje, nosit, vahaKs } from '../core/state';
import { drz } from './drz';
import { mn } from '../core/rod';
import { ic, im, itm, zamek, el, dni } from './kit';
import { trhZavren, nakupV } from '../game/vliv';
import { audio } from '../audio/audio';
import { ITEMS } from '../data/items';
import { MESTO } from '../data/cities';
import { AUT } from '../data/auta';
import * as O from '../game/obchod';
import { domov, maDomov } from '../game/svet';
import * as J from '../game/jentady';
import { ZBOZI, ZB, objem } from '../data/zbozi';
import { T } from './rozhovor';
import { castka, sDluhem, zapl } from './platba';
import { vazne } from '../game/odjinud';
import { odjinudOkno } from './odjinud';
import { UPR } from '../data/dilna';
import { cimTam, denPrijezdu, kudyTam } from '../game/kudytam';
import { kmCesty } from '../game/doprava';
import { dluznik, kdeBydli } from '../game/dluznik';
const cz = (v: number) => O.cz(v);
/** Částka se na úzkém displeji nesmí rozlomit na dva řádky. */
const vcelku = (t: string) => t.replace(/ ₽/g, '\u00a0₽').replace(/\u2009/g, '\u202f');
export const TRHCSS = `
.trh{width:min(1180px,calc(100vw - 36px));height:min(86vh,760px);display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto 1fr;gap:9px}.trh .plate{margin:0;display:flex;align-items:center;gap:14px;padding-right:46px}.trh .plate b{font-size:23px}.trh .plate span{margin-left:auto;font:400 19px 'Russo One'}
.trh .tl{display:grid;grid-template-columns:1fr 318px;gap:10px;min-height:0}.trh .lst{overflow:auto;scrollbar-gutter:stable;padding:4px 10px 8px}.trh .bok{overflow:auto;display:flex;flex-direction:column;gap:9px}.trh .bok .dk{padding:10px 12px;border-radius:4px}.trh .bok h3{font-size:16px;color:var(--t1);margin:0 0 7px;display:flex;gap:8px;align-items:center}.trh .bok h3 .i{color:var(--zar);font-size:19px}
.tdr{display:grid;grid-template-columns:44px minmax(74px,1fr) 58px 104px 62px minmax(118px,1.15fr) 154px;align-items:center;gap:9px;min-height:47px;border-bottom:1px solid #4a412855;padding:0 4px}.tdr.h{min-height:24px;font:14px 'PT Mono';color:var(--t2);position:sticky;top:0;background:var(--p3);z-index:1}.tdr>b{font:400 17px 'Russo One';color:var(--t1)}.tdr>b small{display:block;font:13.5px 'PT Mono';color:var(--t2)}.tdr .c{font:400 21px 'Russo One';color:var(--t1);text-align:right}.tdr .z{height:11px;background:#0003;box-shadow:inset 0 0 0 1px #4a412888;position:relative}.tdr .z i{position:absolute;inset:0 auto 0 0;background:#7a5a2c}.tdr .z.lo i{background:#a3301c}.tdr .it{width:42px;height:42px}.tdr.jen{background:linear-gradient(90deg,#3a2a0e99,#3a2a0e00);box-shadow:inset 3px 0 0 var(--zar)}.tdr.jen>b small{color:var(--zar2)}
.kamt.odkud{color:var(--zar2);cursor:pointer;background:none;padding:4px 6px;border-radius:3px;box-shadow:inset 0 0 0 1px var(--l2)}.kamt.odkud:hover{filter:brightness(1.25)}.kamt{display:flex;gap:6px;align-items:center;font:15px 'PT Mono';white-space:nowrap;overflow:hidden}.kamt .i{font-size:17px;flex:none}.kamt em{font-style:normal;overflow:hidden;text-overflow:ellipsis}.kamt u{text-decoration:none;color:var(--t2);margin-left:auto;flex:none}.tdr .kpr{display:grid;grid-template-columns:1fr 1fr;gap:5px}.tdr .kpr button{height:34px;border-radius:3px;font:400 14px 'Russo One';color:var(--t1);background:linear-gradient(#3b2c12,#251b0b);box-shadow:inset 0 0 0 1px #7a5a26,0 1px 2px #0006;padding:0 4px;white-space:nowrap}.tdr .kpr button small{font:13px 'PT Mono';opacity:.75;margin-right:5px}.kpr button.p{background:linear-gradient(#2f3a1c,#1d2511);box-shadow:inset 0 0 0 1px #5d7434,0 1px 2px #0006}.tdr .kpr button:hover{filter:brightness(1.14)}.tdr .kpr button:disabled{filter:grayscale(1) brightness(.75);opacity:.5}
.krok{display:flex;gap:4px;align-items:center;flex-wrap:wrap}.krok button{height:34px;padding:0 11px;border-radius:3px;background:#14130ecc;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);font:400 14px 'Russo One'}.krok button.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.krok button:hover{filter:brightness(1.2)}.krok .sp0{flex:1}.trh .krok.po{position:sticky;top:-4px;z-index:2;padding:7px 2px 5px;background:var(--p3)}.trh .krok.po~.tdr.h{top:42px}.trh .lst .pryc{visibility:hidden}
.zak{display:grid;grid-template-columns:46px minmax(0,1fr) auto;gap:3px 10px;align-items:center;padding:8px 10px;border-radius:3px;background:var(--kar2);box-shadow:inset 0 0 0 1px var(--l3);margin:7px 0;color:var(--t1)}.zak .it{width:46px;height:46px;grid-row:1/3}.zak b{font:400 16.5px 'Russo One';display:flex;gap:7px;align-items:center}.zak small{font:14.5px 'PT Mono';color:var(--t2);grid-column:2}.zak .od{font:400 19px 'Russo One';color:var(--dobre)}.zak .bt{white-space:nowrap;min-height:36px;grid-column:3;grid-row:1/3;align-self:center}.zak.pult{background:#2a261bcc;color:var(--t1);box-shadow:inset 0 0 0 1px var(--l3)}.zak.pult small{color:#b3a67f}
.trh .zp{display:flex;gap:8px;align-items:center;font:15px 'PT Mono';color:var(--t2);padding:5px 0;border-top:1px solid #7a653644}.trh .zp .i{font-size:18px;color:var(--zar);flex:none}.trh .mal .zak{background:none;box-shadow:none;border-top:1px solid #7a653644;border-radius:0;color:var(--t1);margin:0;padding:6px 0;grid-template-columns:38px 1fr}.trh .mal .zak .it{width:38px;height:38px}.trh .mal .zak small{color:#b3a67f}.trh .mal .zak b{font-size:14.5px}.trh .mal .zak .bt{padding:5px 9px;min-height:0;font-size:14px}.trh .mal .zak .nam{display:none}@media(max-width:600px){.zak{grid-template-columns:46px minmax(0,1fr)}.zak .it{grid-row:1/4}.zak .bt{grid-area:auto/2;justify-self:start}.zak .od{grid-area:auto/2!important;justify-self:start}.zak .nam{display:none}}
.vyk{display:flex;flex-wrap:wrap;gap:6px;padding:6px 0 10px}.vyk .it{cursor:pointer}.vyk .it.no{cursor:default}.vkh{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:9px 0 3px;position:sticky;top:0;background:var(--p3);z-index:3}.vkh .mono{color:var(--t2);font-size:14.5px;margin-right:auto}.vkh .bt{min-height:34px;padding:3px 12px;font-size:13.5px}.vkn{display:flex;gap:7px;align-items:center;color:var(--t1);margin:8px 0 0;font-size:17px}.vyk .it{width:64px;height:64px}
.gcn{display:block}.tdpev{display:flex;gap:4px;align-items:center;justify-content:flex-end;color:var(--zar2)}
@media(max-width:900px){.trh .tl{grid-template-columns:minmax(0,1fr)}.trh .bok>*:not(.tdpvc){display:none}.tdr>.odkud{display:flex!important;grid-column:2/-1;grid-row:2;justify-content:flex-start}.tdr{grid-template-columns:38px minmax(0,1fr) 48px 130px}.tdr>b{overflow-wrap:anywhere}.tdr>:nth-child(4),.tdr>:nth-child(5),.tdr>:nth-child(6){display:none}}
@media(max-width:520px){.trh .lst{container:zbozi/inline-size}.tdr{grid-template-columns:36px minmax(0,1fr) 42px 116px;gap:6px;padding:0 2px}.tdr .it{width:36px;height:36px}.tdr>b{font-size:15px}.tdr .c{font-size:19px}.tdr .kpr{gap:4px}.tdr .kpr button{font-size:13px;padding:0 2px}}
@container zbozi (max-width:290px){.tdr{grid-template-columns:36px minmax(0,1fr) auto;padding:5px 2px}.tdr>.it{grid-row:1/3}.tdr .kpr{grid-column:2/-1}.tdr>.odkud{grid-row:auto}.tdr.h{display:none}}
.kamy{display:flex;min-width:0;gap:4px;align-items:center;flex-wrap:wrap}.kamy button{flex:none;white-space:nowrap}
@media(max-width:760px),(max-height:520px){.trh{height:auto;grid-template-rows:none}.trh .lst,.trh .bok{overflow:visible}.trh .krok.po{top:0;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.trh .krok.po button{flex:none;padding:0 9px}}
@media(max-width:760px) and (hover:none),(max-height:520px) and (hover:none){.trh .kamy{flex:1 1 100%;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}}
`;
const spark = (p: number[], tr: number) => {
  if (p.length < 2) return '<i style="color:var(--t3)">–</i>';
  const a = Math.min(...p),
    k = Math.max(...p) - a || 1,
    P = p.map((v, i) => `${((i * 92) / (p.length - 1) + 3).toFixed(1)},${(27 - ((v - a) / k) * 21).toFixed(1)}`),
    q = P[P.length - 1].split(',');
  return `<svg class="gcn" width="100" height="32"><polyline points="${P.join(' ')}" fill="none" stroke="#b08a4e" stroke-width="2" stroke-linejoin="round"/><circle cx="${q[0]}" cy="${q[1]}" r="3.6" fill="${tr > 0.04 ? '#ff7a55' : tr < -0.04 ? '#a9d06a' : '#d8b56a'}" stroke="#17150f" stroke-width="1.5"/></svg>`;
};
const TABY: [string, string, string][] = [
  ['zbozi', 'graf', 'Zboží'],
  ['vykup', 'bag', 'Výkup'],
  ['zakazky', 'papir', 'Zakázky'],
  ['pujcky', 'banka', 'Dluhy'],
  ['pult', 'spy', 'Pod pultem'],
  ['regal', 'crate', 'Pro známé']
];
/** Dvanáct druhů a hned pod naftou benzín: jde po naftě, prodává se po kanystrech. */
export const RADKY = ZBOZI.flatMap(z =>
  z.id === 'ropa' ? [z, { ...z, i: 'kanystr', cs: 'Benzín', ks: 3, kde: 'kde je nafta, tam se stáčí' }] : [z]
);
export type TrhTab = 'zbozi' | 'vykup' | 'zakazky' | 'pujcky' | 'pult' | 'regal';
/** Kam se na trhu kupuje, dokud hráč neřekne jinak. */
export const vychoziKam = (c: City): O.Kam => {
  const K = O.kamy();
  if (maDomov(c) || Object.keys(c.stations).length) for (const k of ['mesto', 'sklad']) if (K.includes(k)) return k;
  return O.autaTu().sort((a, b) => O.kapacita(b) - O.kapacita(a))[0]?.id || 'batoh';
};
export function trh(ui: Ui, tab0: TrhTab = 'zbozi') {
  if (trhZavren()) return ui.toast('Zákaz vycházení. Trh otevře ráno', 'locked', -1);
  const G = ui.G,
    w = ui.win('trh', '<div class="trh"></div>', {}),
    e = w.querySelector('.trh') as HTMLElement;
  let tab: TrhTab = tab0,
    // kde má hráč sklad, tam se kupuje do skladu, i když na nádraží stojí vlak; jinde do největšího auta, a teprve pak do batohu
    kam: O.Kam = vychoziKam(G.c),
    // 0 = kus, 1 = bedna, 2 = deset beden, 3 = co se vejde; kdo nemá auto ani na jednu bednu, začíná po kuse
    krok = O.autaTu().length || O.naUctu() >= 150 ? 1 : 0;
  audio.scene('trade');
  const kolik = (ks: number, max: number) => clamp(krok === 0 ? 1 : krok === 1 ? ks : krok === 2 ? ks * 10 : max, 0, max),
    kde = (m: string) => (m === obecM(S.city) ? 'tady' : `${MESTO[m].cs}, ${cz(kmCesty(S.city, m))} km`),
    kamJm = (k: O.Kam) => {
      const j = O.kamJm(k),
        L = O.kamy().filter(q => O.kamJm(q) === j);
      // dva vozy stejného jména: odliší je pořadí, všude stejné
      return L.length > 1 && L.includes(k) ? `${j} ${L.indexOf(k) + 1}` : j;
    },
    kamPl = (k: O.Kam) => (k === 'batoh' ? `${Math.round(kg())}/${maxKg()} kg` : k === 'sklad' ? '' : O.nalozeno(S.auta!.find(a => a.id === k)!));
  const vejdeCs = (i: string) => {
    const n = O.vejde(kam, i);
    return n > 9000 ? 'kolik chceš' : n ? O.ks(n) : 'nic';
  };
  /** Kolik se teď koupí. „Co se vejde“ bere jen tolik, kolik hráč zaplatí a unese, aniž by zpomalil. */
  const nakup = (i: string, ks: number, je: number, cena: (n: number) => number) => {
      const max = Math.min(O.vejde(kam, i), je);
      return krok < 3 ? kolik(ks, max) : O.naKolik(Math.min(O.vejdeLehce(kam, i), je), cena) || Math.min(1, O.vejdeLehce(kam, i), je);
    },
    /** Co nákup udělá s batohem: řádek do vysvětlivky, a když bude moc těžký, tak červeně. */
    tiha = (i: string, n: number): [string, string, number?][] => {
      if (kam !== 'batoh' || !n) return [];
      const po = kg() + n * vahaKs(i);
      return [['batoh', `${Math.round(po)}/${maxKg()} kg${po > maxKg() + 0.01 ? ', zpomalí tě' : ''}`, po > maxKg() + 0.01 ? -1 : 0]];
    };
  /** Co na trhu leží od hráče a není to samo tohle zboží: cenu to sráží, zásobu nedoplní. */
  const srazi = (zb: string): [string, string, number][] => {
    const { o, L } = O.svaz().srazeno(S.city, zb);
    return L.length && Math.round(o * 100)
      ? [[`cenu sráží ${L.map(i => ITEMS[i].cs.toLowerCase()).join(', ')}`, `−${Math.round(o * 100)} %`, -1]]
      : [];
  };
  /** Mezi starými krámy někdy leží pohlednice. */
  const pohled = () => {
    const q = pohNaTrhu();
    return naMiste('poh', q ? [q.p] : [], () => pohledR(q!));
  };
  const pohledR = (q: NonNullable<ReturnType<typeof pohNaTrhu>>) => {
    const { jde: ma, t: tz, r: rz } = zapl(q.cena);
    return `<div class="tdr poh"><span class="pvm ma"><span class="pvo">${obr(G as any, q.p.id)}</span></span><b>Pohlednice<small>${q.p.cs}</small></b><span class="c">${cz(q.cena)}</span><span></span><span></span><span class="mono">jediná</span><div class="kpr"><span></span><button data-poh="1" ${ma ? '' : 'disabled'} ${T(
      'Koupit pohlednici',
      tz,
      rz
    )}>−${cz(q.cena)}</button></div></div>`;
  };
  /** Věc, která se jinde neprodává: první řádek trhu, ať ji nikdo nepřehlédne. */
  const jenTady = () => {
    const i = J.jenTu();
    if (!i) return '';
    const c = cityS(),
      k = KRAJOVA[c.kraj!],
      n = J.zasobaJen(),
      nk = nakup(i, Math.max(1, Math.floor(1 / objem(i))), n, q => O.cenaKoupe(i, q)),
      ck = nk ? O.cenaKoupe(i, nk) : 0,
      { jde: ma, t: tz, r: rz } = zapl(ck),
      den = J.denneJen(c),
      // kolik za to dají jinde, se ví jen z míst, kde hráč byl; doma ho to zajímá nejvíc
      jinde = [domov(), ...Object.keys(S.cities)].find(m => m && MESTO[m] && MESTO[m].kraj !== c.kraj);
    return `<div class="tdr jen" ${T(ITEMS[i].cs, `Jinde se neprodává. Doma z toho: ${k.doma}.`, [
      ...(jinde
        ? [[`${jinde === domov() ? 'doma' : misto(jinde)?.cs} za to dá`, 'asi ' + cz(O.cenaProdeje(mk(i, 1), 1, jinde)) + ' ₽'] as [string, string]]
        : []),
      ['přibude', den >= 1 ? `${cz(Math.round(den))} za den` : `jeden za ${dni(Math.round(1 / den))}`]
    ])}>${itm({ i, n: 1 }, '')}<b>${ITEMS[i].cs}<small>jen ${KRAJ[k.kraj].v}</small></b><span class="c">${cz(O.cenaKoupe(i, 1))}</span><span></span><span class="z"><i style="width:${Math.min(100, (n / J.stropJen(c)) * 100)}%"></i></span><span class="mono">${n ? O.ks(n) + ' ks' : J.dalsiJen() > 1 ? 'víc za ' + dni(J.dalsiJen()) : 'zítra víc'}</span><div class="kpr"><span></span><button data-jen="1" ${nk && ma ? '' : 'disabled'} ${
      nk ? T('Koupit ' + O.ks(nk) + '×', tz, [...rz, ...tiha(i, nk)] as any) : T('Nejde koupit', n ? 'Víc se sem nevejde.' : 'Vyprodáno.')
    }>${nk ? '−' + cz(ck) : 'Koupit'}</button></div></div>`;
  };
  const zbozi = () =>
    `<div class="tdr h"><span></span><span></span><span style="text-align:right">cena</span><span ${T('Vývoj ceny', 'Za posledních 30 dní. Než je co kreslit, chce to pár dní.', [])}>30 dní</span><span>zásoba</span>${
      ZBOZI.some(z => O.kamS(z.id))
        ? '<span>kam, nebo odkud</span>'
        : `<span ${T('Ceny jinde', 'Zatím žádné neznáš. Řekne je rádio doma, řidiči a vlastní cesty.', [])}>ceny jinde ?</span>`
    }<span></span></div>` +
    jenTady() +
    pohled() +
    RADKY.map((z, k) => {
      const zakl = ZB[z.id].i === z.i,
        c = (O.znama(S.city, z.id)!.c * ITEMS[z.i].val) / ITEMS[ZB[z.id].i].val,
        L = O.nakladK(kam),
        vse = Math.floor(L.filter(s => s.i === z.i && !jeZam(s) && !svoje(s)).reduce((a, s) => a + s.n, 0)),
        // co si hráč nechává doma, to na pult nejde; „co se vejde“ bere všechno, jen svěřený náklad ne: ten se má dovézt
        mam = O.kProdeji(kam, z.i, krok === 3),
        vsude = O.kamy().map(
          q =>
            [
              q,
              Math.floor(
                O.nakladK(q)
                  .filter(s => s.i === z.i)
                  .reduce((a, s) => a + s.n, 0)
              )
            ] as [O.Kam, number]
        ),
        proc = !O.naSklade(z.i)
          ? O.samiShani(z.i)
            ? 'Sami to shánějí, viz Zakázky.'
            : 'Vyprodáno. Pár kusů přibude každý den.'
          : !O.vejde(kam, z.i)
            ? 'Víc se sem nevejde.'
            : krok === 3 && !O.vejdeLehce(kam, z.i)
              ? 'Batoh je plný. Po kuse ho ještě přetížíš, ale zpomalí tě.'
              : '',
        dni = O.svaz().zasobaDni(S.city, z.id),
        // vyprodané a tady to nikdo nedělá: místo ceny odjinud rovnou rada, odkud to brát
        odj = zakl && !O.naSklade(z.i) && !O.samiShani(z.i) ? vazne(z.i) : undefined,
        tr = O.trend(z.id),
        nk = nakup(z.i, z.ks, krok === 3 ? O.vykoupit(z.i) : O.naSklade(z.i), q => O.cenaKoupe(z.i, q)),
        pev = O.pevnaCena(z.i),
        np = kolik(z.ks, mam),
        ck = nk ? O.cenaKoupe(z.i, nk) : 0,
        cp = np ? O.cenaProdeje({ i: z.i, n: np }, np) : 0,
        pl = zapl(ck),
        s = zakl && !odj ? O.kamS(z.id, np || kolik(z.ks, z.ks * 10), nk || kolik(z.ks, z.ks * 10)) : null;
      return `<div class="tdr" ${T(z.cs, 'Do bedny se vejde ' + z.ks + ' kusů.', [['vozí se odsud', z.kde], ['běžná cena', cz(ITEMS[z.i].val) + ' ₽', 0], ...(nakupV() > 1.01 ? [['tisk talónů', '+' + Math.round((nakupV() - 1) * 100) + ' %', -1]] : []), ...(nakupV(z.id) > nakupV() * 1.5 ? [['neúroda', '2×', -1]] : []), ['zásoba na', Math.round(dni) + ' dní', dni < 9 ? -1 : 0], ...(zakl ? srazi(z.id) : []), ...vsude.filter(q => q[1]).map(q => [(q[0] === kam ? '▸ ' : '') + (q[0] === 'batoh' ? 'máš u sebe' : kamJm(q[0])), O.ks(q[1])]), ...(kam === 'sklad' ? [] : [['ještě se vejde', vejdeCs(z.i)]])] as any)}><div class="it">${im(z.i)}</div><b>${z.cs}${mam ? `<small>mám ${O.ks(mam)}</small>` : ''}</b>${
        pev
          ? `<span class="c tdpev" ${T('Pevná cena', 'Pro tebe se nemění.', [
              ['na trhu teď', cz(c) + ' ₽'],
              ['platí ještě', mn(S.pevna!.do - dayN(), 'den', 'dny', 'dní')]
            ])}>${ic('zamek')}${cz(O.cenaKoupe(z.i, 1))}</span>`
          : `<span class="c">${cz(c)}</span>`
      }${spark(O.krivka(S.city, z.id), tr)}<div class="z ${dni < 9 ? 'lo' : ''}"><i style="width:${clamp(dni * 2.2, 4, 100)}%"></i></div>${
        s
          ? `<div class="kamt" style="color:${s.prodat ? 'var(--dobre)' : 'var(--zle)'};opacity:${s.stari > 14 ? 0.55 : 1}" ${T(
              MESTO[s.mesto].cs,
              s.prodat ? 'Tam za to dají víc.' : 'Tam je to levnější.',
              [
                [`za ${O.ks(s.n)}× tam`, 'asi ' + cz(s.tam)],
                [`za ${O.ks(s.n)}× tady`, cz(s.tu)],
                ['daleko', cz(kmCesty(S.city, s.mesto)) + ' km'],
                ['zpráva stará', s.stari + (s.stari === 1 ? ' den' : s.stari < 5 && s.stari ? ' dny' : ' dní')]
              ] as any
            )}>${ic(s.prodat ? 'truck' : 'cart')}<em>${MESTO[s.mesto].cs}</em><u>${cz(s.tam / s.n)}</u></div>`
          : odj
            ? `<button class="kamt odkud" data-odj="${odj.id}" ${T('Odkud to brát', 'Na dvoře to tady nevyrobíš. Ukáže, kde toho mají dost a jak to nechat vozit.')}>${ic('karavana')}<em>odkud brát?</em></button>`
            : '<span></span>'
      }<div class="kpr"><button class="p" data-p="${k}" ${np ? '' : 'disabled'} ${np ? T('Prodat ' + O.ks(np) + '×', pev ? 'Máš sjednanou pevnou cenu. Za kus dají pořád stejně.' : 'Čím víc prodáš, tím míň dají.', [['dostaneš', castka(cp)], ...(O.zeZasilky(z.i, np) ? [['ze svěřeného nákladu', O.zeZasilky(z.i, np) + '×', -1]] : [])] as any) : T('Není co prodat', vse > O.naProdej(kam, z.i) ? (O.vozDrzi(kam, z.i) ? 'Je to stálá zásoba vozu. Změníš ji v Nákladu.' : 'Tolik si necháváš doma. Změníš to v přehledu dvora.') : vse > mam ? 'Zbytek je svěřený náklad. Kdo ho nedoveze, platí pokutu.' : (kam === 'batoh' ? 'V batohu' : kam === 'sklad' ? 'Doma ve skladu' : 'V autě') + ' žádné volné není.')}>${np ? (krok === 3 ? `<small>${O.ks(np)}×</small>` : '') + '+' + cz(cp) : 'Prodat'}</button><button data-k="${k}" ${nk && pl.jde ? '' : 'disabled'} ${proc ? T('Nejde koupit', proc) : T('Koupit ' + O.ks(nk) + '×', pl.t || (pev ? 'Máš sjednanou pevnou cenu. Za kus platíš pořád stejně.' : 'Čím víc koupíš, tím dráž.'), [...pl.r, ...tiha(z.i, nk)] as any)}>${nk ? (krok === 3 ? `<small>${O.ks(nk)}×</small>` : '') + '−' + cz(ck) : 'Koupit'}</button></div></div>`;
    }).join('');
  /** Co je na výkupu vidět: věc a odkud je. */
  let V: { s: St; k: O.Kam }[] = [];
  /** v jakém pořadí věci na výkupu ležely, když okno hráč otevřel */
  const rady: Record<string, St[]> = {};
  /** nabídky, jak ležely, když hráč záložku otevřel; i s tím, co už si vzal */
  let mista: Record<string, { x: object; h: string }[]> = {};
  /** co hráč u tohohle pultu prodal, od posledního */
  const zpet: O.Prodano[] = [],
    kamIc = (k: O.Kam) => ic(k === 'batoh' ? 'bag' : k === 'sklad' ? 'sklad' : AUT[S.auta!.find(a => a.id === k).t].ic),
    cenovka = (s: St, k: string, c: number, vse?: [number, number]) =>
      itm(
        s,
        k,
        jeZam(s) ? 'no' : '',
        zamek(s) + `<i class="hdn" ${vse ? `data-vse="${vse.join('|')}"` : ''}>${c < 10 ? c.toFixed(1).replace('.', ',') : Math.round(c)}</i>`
      ),
    /** Co udělá Shift a klik: kolik kusů opravdu půjde, když si hráč něco nechává, a kolik za ně dají dohromady. */
    najednou = (s: St, k: O.Kam, cena: (s: St) => number): [number, number] | undefined => {
      if (jeZam(s)) return undefined;
      const n = Math.max(0, Math.min(s.n, svoje(s) ? s.n : O.naProdej(k, s.i)));
      // u jednoho kusu Shift nic navíc neudělá; stojí za řeč, jen když ho výkup nevezme
      if (s.n < 2 && n) return undefined;
      return [n, n ? O.naCenu(cena({ ...s, n })) : 0];
    },
    /** Cennosti, které hráč nezamkl, neupravil ani je nechce nosit: ty jdou prodat naráz. */
    cennosti = () => V.filter(q => it(q.s).cat === 'cennost' && !jeZam(q.s) && !svoje(q.s) && !nosit(q.s.i)),
    /** Výbava slabší než ta, co má hráč na sobě. Zamčenou, pojmenovanou a tu, kterou chce nosit, nechá být. */
    slabsi = () =>
      V.filter(({ s }) => {
        const m = it(s).slot;
        if (!m || jeZam(s) || s.jm || nosit(s.i)) return false;
        return jasneHorsi(
          s,
          m === 'zbran' ? [S.eq.zbran, S.eq.zbran2] : [S.eq[m]],
          V.map(q => q.s)
        );
      }),
    /** Kolik z každé hromádky opravdu půjde: co si hráč nechává doma, se odečte jednou za všechny hromádky téže věci. */
    naPult = (L: { s: St; k: O.Kam }[]) => {
      const zb: Record<string, number> = {},
        // co hráč veze někomu jinému, to jedno tlačítko neprodá, ať to leží v kterékoli hromádce
        nesv: Record<string, number> = {};
      return L.map(v => {
        const i = v.k + '|' + v.s.i;
        zb[i] ??= O.sverene(v.s.i) ? Math.min(O.naProdej(v.k, v.s.i), O.svychK(v.k, v.s.i)) : O.naProdej(v.k, v.s.i);
        nesv[v.s.i] ??= O.sverene(v.s.i) ? O.bezSverenych(v.s.i) : 1e9;
        const n = svoje(v.s) ? v.s.n : Math.min(v.s.n, zb[i], nesv[v.s.i]);
        zb[i] -= n;
        nesv[v.s.i] -= n;
        return [v, n] as const;
      }).filter(q => q[1] > 0);
    },
    kusu = (L: (readonly [unknown, number])[]) => L.reduce((a, [, n]) => a + n, 0),
    /** Co přesně jedním klikem odejde: konkrétní věci, nejdražší napřed. */
    soupis = (L: (readonly [{ s: St }, number])[]): [string, string][] => {
      const m = new Map<string, number>();
      for (const [v, n] of L) m.set(v.s.i, (m.get(v.s.i) || 0) + n);
      const r = [...m].map(([i, n]) => [ITEMS[i].cs, `${n}×`] as [string, string]);
      return r.length > 7 ? [...r.slice(0, 6), ['a další', `${r.slice(6).reduce((a, q) => a + parseInt(q[1]), 0)}×`]] : r;
    },
    /** poslední prodej, který jde vzít zpátky: jeden kus, nebo všechno, co odešlo jedním tlačítkem */
    posledni = () => zpet.filter(p => p.dav === zpet[zpet.length - 1].dav),
    /** Dokud je okno otevřené, drží řada pořadí a po prodané věci zůstane prázdné místo: další klik nesmí prodat, co by pod myš přijelo. */
    vRade = (kde: string, l: St[]): St[] => {
      const byl = rady[kde] || [],
        zbyva = new Set(l),
        r = byl.map(s => {
          const q = zbyva.has(s) ? s : [...zbyva].find(x => x.i === s.i && (x.q || 0) === (s.q || 0) && !byl.includes(x));
          if (q) zbyva.delete(q);
          return q || { i: s.i, q: s.q, n: 0 };
        });
      return (rady[kde] = [...r, ...zbyva] as St[]);
    },
    /**
     * Totéž pro nabídky, půjčky a regály: co se vzalo nebo koupilo, po tom zůstane prázdné místo, dokud hráč nepřepne záložku.
     * Druhý klik na totéž místo pak nepodepíše další smlouvu ani nekoupí jinou věc.
     */
    naMiste = <X extends object>(kde: string, L: X[], radek: (x: X, i: number) => string): string => {
      const byl = (mista[kde] ||= []),
        html = (x: X) => radek(x, L.indexOf(x));
      for (const x of L) if (!byl.some(q => q.x === x)) byl.push({ x, h: '' });
      return byl
        .map(q => {
          if (L.includes(q.x as X)) return (q.h = html(q.x as X));
          return `<div class="pryc" inert>${q.h.replace(/ data-\w+="[^"]*"/g, '')}</div>`;
        })
        .join('');
    },
    /** Všechno, co jde prodat, z batohu, skladu i z aut. */
    prodejna = (jde: (s: St) => boolean, cena: (s: St) => number, hromadne: boolean) => {
      V = [];
      const L = O.kamy()
          .map(k => {
            const l = vRade(
              tab + '|' + k,
              O.nakladK(k)
                .filter(jde)
                .sort((a, b) => cena({ ...b, n: 1 }) - cena({ ...a, n: 1 }))
            );
            return l.length
              ? `<h3 class="vkn">${kamIc(k)}${kamJm(k)}</h3><div class="vyk" ${hromadne ? 'data-of="1"' : ''}>${l.map(s => (s.n > 0 ? cenovka(s, 'v' + (V.push({ s, k }) - 1), cena({ ...s, n: 1 }), najednou(s, k, cena)) : `<div class="it pra">${im(s.i)}</div>`)).join('')}</div>`
              : '';
          })
          .join(''),
        C0 = hromadne ? naPult(cennosti()) : [],
        C = O.prebytky(C0),
        B = hromadne ? naPult(slabsi()) : [],
        Z = zpet.length ? posledni() : [],
        p = Z[0];
      return `<div class="vkh"><span class="mono">klik: jeden kus · Shift + klik: všechny · drž pravé: jedou samy</span>${p ? `<button class="bt" data-zpet ${T('Vzít zpátky', (Z.length > 1 ? `Všechno z posledního prodeje, ${cz(Z.reduce((a, q) => a + q.s.n, 0))} ks,` : it(p.s).cs + (p.s.n > 1 ? ' ×' + p.s.n : '')) + ' za stejné peníze.' + (Z.some(q => it(q.s).zb) ? ' Dokud tu nekoupíš zboží stejného druhu.' : ''))}>${ic('undo')}−${cz(Z.reduce((a, q) => a + q.c, 0))}</button>` : ''}${
        C0.length
          ? `<button class="bt" data-cen ${C.length ? '' : 'data-nic'} ${T(
              'Prodat přebytky',
              `${C.length ? 'Od každé užitečné věci ti jeden kus zůstane.' : 'Cennosti máš po jednom a všechny k něčemu jsou.'} Zamčené, pojmenované a upravené nechá být.`,
              [
                ...soupis(C),
                ...(kusu(C0) > kusu(C)
                  ? [
                      [
                        'Shift a klik: úplně všechny',
                        `${mn(kusu(C0), 'kus', 'kusy', 'kusů')} za ${cz(O.zaVsechno(C0.map(([v, n]) => [v.s, n])))} ₽`,
                        -1
                      ]
                    ]
                  : [])
              ] as any
            )}>${ic('coin')}Přebytky${C.length ? ` +${cz(O.zaVsechno(C.map(([v, n]) => [v.s, n])))}` : ''}</button>`
          : ''
      }${
        B.length
          ? `<button class="bt" data-sla ${T('Prodat slabší výbavu', 'Horší ve všem, než co máš na sobě. Kusy, které v něčem vynikají, zamčené a pojmenované nechá být a od stejně dobrých ti jeden zůstane v záloze. Náboje ze zásobníků si necháš.', soupisKusu(B.map(([v]) => v.s)))}>${ic('armor')}Slabší výbava +${cz(O.zaVsechno(B.map(([v, n]) => [v.s, n])))}</button>`
          : ''
      }</div>${L || '<p class="mono" style="color:var(--t2)">Nic, co by chtěli.</p>'}`;
    };
  const vykup = () => prodejna(s => !RADKY.some(z => z.i === s.i), O.cenaProdeje, true);
  const zakH = (z: O.Zak, moje: boolean, i: number) => {
    const tu = z.kam === obecM(S.city),
      ma = O.naZak(z.i, z),
      vse = O.poRuce(z.i),
      zb = z.do - dayN(),
      ne = moje ? '' : O.procZak(z, kam),
      // u převozu platí, co je naložené: co zůstalo ve skladu, to hráč tam nedoveze
      leziZ = moje && !tu && (z.typ === 'odvoz' || z.typ === 'tajny') ? O.kdeZak(z) : null,
      nalozeno = leziZ?.reduce((a, q) => a + (q.nalozeno ? q.n : 0), 0) ?? 0,
      // převoz se vyplatí, jen když se tam dá dojet včas: kdy tam hráč nejdřív bude, ví hra dřív, než si ho vezme
      prij = !tu && (z.typ === 'odvoz' || z.typ === 'tajny') ? denPrijezdu(z.kam) : 0,
      pozde = prij > z.do,
      popis =
        z.typ === 'odvoz' || z.typ === 'tajny'
          ? `${kde(z.kam)} · ${leziZ ? (nalozeno < z.n ? `<span style="color:var(--zle)">naloženo ${nalozeno}/${z.n}</span> · ` : `naloženo ${z.n} · `) : moje ? `${Math.min(ma, z.n)}/${z.n} · ` : ''}${zb < 0 ? 'pozdě' : doDni(zb)}${pozde ? ` · <span style="color:var(--zle)">dorazíš ${prij}. den, pozdě</span>` : ''}`
          : `${moje ? (tu ? '' : kde(z.kam) + ' · ') + `${Math.min(ma, z.n)}/${z.n}` : 'sežeň ' + (S.zena ? 'sama' : 'sám')} · ${doDni(zb)}${z.typ === 'staly' ? ` · ${(z.x || 0) + 1}. ze ${z.kolik}` : ''}`;
    return `<div class="zak" ${T(
      { dovoz: 'Shání se tu', odvoz: 'Převoz', staly: 'Stálý odběr', tajny: 'Tajný náklad' }[z.typ],
      {
        dovoz: 'Přivez to a dostaneš zaplaceno.',
        odvoz: 'Náklad dostaneš hned. Kdo ho nedoveze, platí.',
        staly: 'Vždycky po pěti dnech znovu, o kousek dráž.',
        tajny: 'Hlídky by to neměly vidět.'
      }[z.typ],
      [
        ['zadal', z.kdo],
        ...(!moje && O.cenaNab(z) > z.cena ? [['z toho lepší ceny', `+${cz(O.cenaNab(z) - z.cena)} ₽`, 1]] : []),
        ...(leziZ || []).map(q => [q.jm, q.n + '×', q.nalozeno ? 1 : -1]),
        ...(prij
          ? [
              ['nejpozději', z.do + '. den'],
              ['dorazíš ' + cimTam(kudyTam(z.kam))[1], prij + '. den', pozde ? -1 : 1]
            ]
          : []),
        ['pokuta', cz(z.pok) + ' ₽', -1]
      ] as any
    )}><div class="it">${im(z.i)}<i class="n">${z.n}</i></div><b>${ITEMS[z.i].cs}${z.typ === 'tajny' ? ' ' + ic('secret') : ''}</b><small>${popis}</small>${
      moje
        ? tu
          ? O.cekaZak(z)
            ? `<span class="od" style="grid-column:3;grid-row:1/3">za ${dni(O.cekaZak(z))}</span>`
            : `<button class="bt g" data-hot="${i}" ${ma >= z.n ? '' : 'disabled '}${T('Odevzdat', O.procChybi(z.i, z.n, z) || 'Dostaneš zaplaceno hned.', [['máš', `${ma} z ${z.n}`]])}>${ic('check')}${cz(z.cena)} ₽</button>`
          : `<button class="bt" data-dovoz="${z.kam}" ${T('Na mapě', 'Ukáže cestu tam, kde ti zaplatí.')}>${ic('map')}<span class="nam">Na mapě · </span>${cz(z.cena)} ₽</button>`
        : `<button class="bt" data-vem="${i}" ${ne ? `disabled ${T('Teď ne', ne)}` : ''}>${ic('hand')}<span class="nam">Vzít · </span>+${cz(O.cenaNab(z))} ₽</button>`
    }</div>`;
  };
  const zakazky = () => {
    const A = O.nabidky(),
      B = O.mojeZak();
    return `<h3 style="color:var(--t1);margin:10px 0 2px;font-size:18px">Nabídky</h3>${naMiste('nabidky', A, (z, i) => zakH(z, false, i)) || '<p class="mono">Zítra přijdou nové.</p>'}${B.length ? `<h3 style="color:var(--t1);margin:14px 0 2px;font-size:18px">Moje</h3>${B.map((z, i) => zakH(z, true, i)).join('')}` : ''}`;
  };
  const pujcky = () => {
    const P = O.PUJCKY(),
      dl = (S.dluhy || []).length > 1;
    return `<h3 style="color:var(--t1);margin:10px 0 6px;font-size:18px">Kooperativa půjčí</h3><div style="display:flex;gap:9px;flex-wrap:wrap">${P.map(v => `<button class="bt" data-puj="${v}" ${dl ? 'disabled' : ''} ${T('Půjčka', 'Vrátíš do čtrnácti dnů. Potom chodí vymahači.', [['vrátíš', cz(Math.round(v * (1 + O.urok() / 100))) + ' ₽', -1]] as any)}>${ic('coin')}Půjčit ${cz(v)} ₽</button>`).join('')}</div>
    <h3 style="color:var(--t1);margin:16px 0 2px;font-size:18px">Dlužíš</h3>${
      naMiste(
        'dluhy',
        S.dluhy || [],
        (d, i) =>
          `<div class="zak" style="grid-template-columns:1fr auto"><b>${O.VERITEL[d.kdo] || d.kdo}</b><small style="grid-column:1">${d.do < dayN() ? '<span style="color:var(--zle)">po splatnosti</span>' : doDni(d.do - dayN())}</small><button class="bt" style="grid-column:2" data-spl="${i}" ${
            S.rub >= d.kolik
              ? ''
              : `disabled ${T('Splatit', 'Nemáš dost peněz.', [
                  ['dlužíš', cz(d.kolik) + ' ₽'],
                  ['máš', O.hotove(S.rub) + ' ₽', -1]
                ])}`
          }>Splatit ${cz(d.kolik)} ₽</button></div>`
      ) || '<p class="mono" style="color:var(--t2)">Nikomu nic.</p>'
    }
    ${dluznik.moje().length ? `<h3 style="color:var(--t1);margin:16px 0 2px;font-size:18px">Dluží tobě</h3>${dluznik.htmlMoje(cz)}` : ''}
    <h3 style="color:var(--t1);margin:16px 0 2px;font-size:18px">Cizí dluhy na prodej</h3>${dluznik.htmlNabidka(cz) || '<p class="mono" style="color:var(--t2)">Teď žádné.</p>'}`;
  };
  /** Kterou úpravu plán naučí: „up:tlumic“ je tlumič. */
  const planJm = (up: string) => UPR[up.slice(3)]?.cs || 'Plán úpravy';
  /** Řádky pultu a regálu: věc s vysvětlivkou, kdy přijdou nové a cena. */
  const radky = (P: O.Pult, d: string) =>
    naMiste(
      d,
      P.L,
      (x, i) =>
        `<div class="zak pult">${x.up ? `<div class="it" ${T('Plán úpravy: ' + planJm(x.up), 'Naučí tě tuhle úpravu do dílny.')}>${ic('plan').replace('class="i"', 'class="i" style="font-size:34px;color:var(--chlad)"')}</div>` : itm(x.s, '').replace(' data-k=""', '')}<b>${x.up ? planJm(x.up) : it(x.s).cs}</b><small>${x.s.jm ? 'jediná na světě' : x.up ? 'plán úpravy do dílny' : 'nové za ' + dni(P.den + 3 - dayN())}</small>${(ne => `<button class="bt" data-${d}="${i}" ${ne ? `disabled ${T('Teď ne', ne)}` : ''}>${cz(x.c)} ₽</button>`)(S.rub < x.c ? `Chybí ti ${cz(x.c - S.rub)} ₽.` : x.up ? '' : O.procNevejde(x.s.i, x.s.n, kam))}</div>`
    ) || '<p class="mono" style="color:var(--t2)">Vyprodáno.</p>';
  const regal = () => `<h3 style="color:var(--t1);margin:10px 0 2px;font-size:18px">Ze skladu pro známé</h3>${radky(O.regal(), 'reg')}`;
  const pult = () => {
    if (!O.znamPult())
      return `<div style="text-align:center;padding:60px 20px;color:var(--t2)">${ic('locked').replace('class="i"', 'class="i" style="font-size:64px;margin:0 auto"')}<p style="font:400 19px 'Russo One';margin:12px 0 4px">Tady tě nikdo nezná</p><p class="mono">Ozve se sám, až přivezeš domů věc z cizího kraje nebo město rozsvítíš.<br>Jinak pověst u vorů, obchod 20, nebo dobrý tip.</p></div>`;
    const P = O.podPultem();
    return `<div style="margin-top:8px">${radky(P, 'pul')}</div>${
      O.silaPultu() < 1
        ? `<p class="mono" style="color:var(--t2);margin:6px 0 0">${
            S.city === domov()
              ? 'Těžší zbraně častěji: rozsviť město, nebo přivez domů věc z cizího kraje.'
              : 'Těžší zbraně častěji: až se tu rozsvítí.'
          }</p>`
        : ''
    }
    <h3 style="color:var(--t1);margin:14px 0 0;font-size:18px">Koupí bez ptaní</h3><p class="mono" style="color:var(--t2);margin:2px 0 0">Zlato, dolary, ikony a podobně.</p>${prodejna(s => O.PASOVANE.includes(s.i), O.cenaPult, false)}`;
  };
  const bok = () => {
    const Z = O.zpravy().slice(-6).reverse(),
      B = O.mojeZak();
    return `${tab !== 'zakazky' ? `<div class="dk mal"><h3>${ic('papir')}Moje zakázky</h3>${B.map((z, i) => zakH(z, true, i)).join('') || '<div class="zp">Žádné.</div>'}</div>` : ''}<div class="dk"><h3>${ic('radio')}Slyšel${S.zena ? 'a' : ''} jsi</h3>${
      Z.map(
        z =>
          `<div class="zp" ${T(MESTO[z.mesto].cs, '', [
            ['daleko', cz(kmCesty(S.city, z.mesto)) + ' km'],
            [ZB[z.zb].cs.toLowerCase() + ' tam', cz(O.znama(z.mesto, z.zb)?.c || 0)]
          ] as any)}>${ic(z.ic)}${z.t}</div>`
      ).join('') || '<div class="zp">Rádio by řeklo víc.</div>'
    }</div>${um('obcPevna') ? `<div class="dk tdpvc"><h3>${ic('zamek')}Pevná cena</h3>${S.pevna && S.pevna.do >= dayN() ? `<div class="zp">${ZB[S.pevna.zb].cs}: ještě ${dni(S.pevna.do - dayN())}</div>` : `<div class="krok">${ZBOZI.map(z => `<button data-pev="${z.id}">${z.cs}</button>`).join('')}</div>`}</div>` : ''}`;
  };
  /** každá záložka si drží svoje místo: přepnutí nesmí nový seznam otevřít odjetý */
  const posun: Record<string, number> = {};
  const draw = () => {
    const stary = e.querySelector('.lst') as HTMLElement | null,
      // na telefonu se posouvá celé okno, jinak jen seznam
      dolu = Math.max(stary?.scrollTop || 0, w.scrollTop),
      pas = e.querySelector('.kamy')?.scrollLeft || 0;
    if (stary) posun[stary.dataset.zal!] = dolu;
    e.innerHTML = `<div class="plate"><b>TRŽIŠTĚ ${misto(S.city)!.cs.toUpperCase()}</b><span ${!O.NA_UCET.includes(tab) ? T('Rubly v kapse', 'Tady se platí jen rubly.' + (O.smena() || O.uNich() ? ' Účet u místních platí u Zboží a Výkupu.' : ''), O.uNich() ? [['na účtu', O.hotove(O.uNich()) + (O.smena() ? '' : ' ₽')]] : []) : O.smena() ? T('Věc za věc', 'Dokud město nesvítí, rubly tu neberou. Co prodáš, za to si něco vybereš.', [['tvoje rubly', O.hotove(S.rub) + ' ₽, zůstanou ti']]) : T('Peníze', 'Hotovost v kapse.' + (O.uNich() ? ' Co máš u nich, to se tady utratí jako první.' : ''))}>${vcelku(O.NA_UCET.includes(tab) ? O.penizeTu() : O.hotove(S.rub) + ' ₽')}</span></div>
    <div class="krok"><div class="tabs" style="margin:0">${TABY.filter(t => t[0] !== 'regal' || O.maRegal())
      .map(t => `<button class="tb ${tab === t[0] ? 'on' : ''}" data-t="${t[0]}">${ic(t[1])}${t[2]}</button>`)
      .join('')}</div><i class="sp0"></i>${
      tab === 'vykup' || tab === 'pujcky'
        ? ''
        : '<div class="kamy">' +
          O.kamy()
            .map(
              k =>
                `<button data-kam="${k}" class="${k === kam ? 'on' : ''}" ${T(kamJm(k), (tab === 'zbozi' ? 'Odsud prodáváš a sem nakládáš.' : 'Sem se naloží, co vezmeš.') + (k === 'sklad' ? ' Domů a z domova to vozí kluk s károu.' : ''))}>${kamIc(k)} ${kamJm(k)} <small class="mono" style="opacity:.75">${kamPl(k)}</small></button>`
            )
            .join('') +
          '</div>'
    }</div>
    <div class="tl"><div class="pp lst" data-zal="${tab}" style="border-radius:3px">${
      tab === 'zbozi'
        ? `<div class="krok po"><span class="mono" style="color:var(--t2)">po</span>${['kuse', 'bedně', 'deseti bednách', 'co se vejde'].map((t, i) => `<button data-kr="${i}" class="${krok === i ? 'on' : ''}">${t}</button>`).join('')}</div>` +
          zbozi()
        : tab === 'vykup'
          ? vykup()
          : tab === 'zakazky'
            ? zakazky()
            : tab === 'pujcky'
              ? pujcky()
              : tab === 'regal'
                ? regal()
                : pult()
    }</div><div class="bok">${bok()}</div></div>`;
    for (const l of [e.querySelector('.lst')!, w]) l.scrollTop = posun[tab] || 0;
    const K = e.querySelector('.kamy'),
      on = K?.querySelector('.on') as HTMLElement | null;
    if (!K) return;
    K.scrollLeft = pas;
    // vybrané auto je v pásu vždycky vidět celé
    const [a, b] = on ? [on.getBoundingClientRect(), K.getBoundingClientRect()] : [];
    if (a && b && (a.left < b.left || a.right > b.right)) on!.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  };
  draw();
  // co se dá vzít zpátky, to platí, až hráč odejde
  O.visi.jde = () => zpet.length > 0;
  const potom = ui.po;
  ui.po = () => {
    zpet.length = 0;
    potom?.();
    G.checkGoals();
  };
  /** Prodá n kusů u toho pultu, který je zrovna otevřený. Vrátí tržbu. */
  /** Co se koupilo za cenu sraženou prodejem, to prodej potvrdilo. */
  const plati = () => {
    const X = zpet.filter(p => !O.jdeVratit(p));
    if (!X.length) return;
    zpet.splice(0, zpet.length, ...zpet.filter(O.jdeVratit));
    ui.toast(`${it(X[X.length - 1].s).cs}: prodej už platí, zpátky nejde`, 'coin', 0);
  };
  let davka = 0;
  const prodej = (v: { s: St; k: O.Kam }, n: number, tise = false, dav = ++davka): number => {
    // co si hráč nechává doma, to neprodá ani jeden pult; pojmenovaný kus prodává výslovně
    const kus = { ...v.s, n: Math.min(n, v.s.n, svoje(v.s) ? v.s.n : O.naProdej(v.k, v.s.i)) },
      cerne = tab === 'pult',
      nechat = () => (
        tise || ui.toast(`${it(v.s).cs}: ${O.vozDrzi(v.k, v.s.i) ? 'je to stálá zásoba vozu' : 'tolik si necháváš doma'}`, 'home', 0),
        0
      );
    if (kus.n < 1) return nechat();
    let c: number;
    const p: O.Prodano = { s: kus, c: 0, kam: v.k, cerne };
    O.predProdejem(p);
    if (cerne) {
      c = O.cenaPult(kus);
      O.vybij(v.s, v.k, p);
      if (!take(O.nakladK(v.k), v.s, kus.n)) return 0;
      S.rub = Math.round((S.rub + c) * 10) / 10;
      ui.hud();
    } else {
      c = O.prodat(G as any, v.s, kus.n, v.k, p);
    }
    if (!c) return 0;
    p.c = c;
    p.dav = dav;
    zpet.push(p);
    G.checkGoals();
    if (!tise) ui.toast(`${it(kus).cs}${kus.n > 1 ? ' ×' + kus.n : ''}: +${cerne ? cz(c) + ' ₽' : castka(c)}`, 'coin', 1);
    audio.sfx('trade', { vol: 0.6 });
    return c;
  };
  // držené pravé tlačítko prodává kus za kusem; vzít zpátky jde pak všechno najednou
  let kusy = 0,
    zaTo = 0,
    co: St | null = null;
  drz(
    w,
    ev => {
      const x = (ev.target as HTMLElement).closest('.vyk .it[data-k]') as HTMLElement,
        v = x && V[+x.dataset.k!.slice(1)];
      if (!v) return null;
      if (jeZam(v.s)) return () => (ui.toast('Je to zamčené. Odemkneš v batohu', 'zamek', -1), 0);
      ui.tip?.hide();
      kusy = zaTo = 0;
      co = v.s;
      return n => {
        const c = O.nakladK(v.k).includes(v.s) && prodej(v, Math.min(n, v.s.n), true);
        if (!c) return 0;
        // prodat se mohlo i míň: co si hráč nechává doma, to na pult nešlo
        const b = zpet[zpet.length - 1],
          m = b.s.n,
          a = kusy ? zpet[zpet.length - 2] : null;
        if (a) {
          zpet.pop();
          O.slejProdej(a, b);
        }
        kusy += m;
        zaTo += c;
        draw();
        return m;
      };
    },
    m => {
      if (m && co)
        ui.toast(
          `${it(co).cs}${m > 1 ? ' ×' + m : ''}: +${tab === 'pult' ? cz(Math.round(zaTo * 10) / 10) + ' ₽' : castka(Math.round(zaTo * 10) / 10)}`,
          'coin',
          1
        );
      co = null;
    }
  );
  w.addEventListener('contextmenu', ev => ev.preventDefault());
  w.addEventListener('click', ev => {
    const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLButtonElement | null;
    let x: HTMLButtonElement | null;
    ev.stopPropagation();
    if ((x = q('[data-t]'))) {
      tab = x.dataset.t as TrhTab;
      mista = {};
      audio.sfx('paper', { vol: 0.5 });
      return draw();
    }
    if ((x = q('[data-kam]'))) {
      kam = x.dataset.kam!;
      audio.sfx('click');
      return draw();
    }
    if ((x = q('[data-kr]'))) {
      krok = +x.dataset.kr!;
      audio.sfx('click');
      return draw();
    }
    // jen tlačítko s cenou: obrázek věci má data-k taky, ale nic neprodává
    if ((x = q('button[data-k]')) && !x.disabled && tab === 'zbozi') {
      const z = RADKY[+x.dataset.k!];
      if (!z) return;
      const n = sDluhem(ui, () =>
        O.koupit(
          G as any,
          z.i,
          nakup(z.i, z.ks, krok === 3 ? O.vykoupit(z.i) : O.naSklade(z.i), q => O.cenaKoupe(z.i, q)),
          kam
        )
      );
      audio.sfx(n ? 'trade' : 'locked', { vol: 0.6 });
      if (!n) ui.toast(O.smena() ? 'Rubly tu neberou. Nejdřív něco prodej' : 'Nemáš dost peněz', 'coin', -1);
      plati();
      return draw();
    }
    if ((x = q('[data-poh]')) && !x.disabled) {
      audio.sfx(sDluhem(ui, kupPoh) ? 'paper' : 'locked', { vol: 0.8 });
      ui.hud();
      return draw();
    }
    if ((x = q('[data-jen]')) && !x.disabled) {
      const i = J.jenTu(),
        n = sDluhem(ui, () =>
          J.koupitJen(
            G as any,
            nakup(i, Math.max(1, Math.floor(1 / objem(i))), J.zasobaJen(), q => O.cenaKoupe(i, q)),
            kam
          )
        );
      audio.sfx(n ? 'loot_rare' : 'locked', { vol: 0.7 });
      if (n) G.checkGoals();
      else ui.toast(O.smena() ? 'Rubly tu neberou. Nejdřív něco prodej' : 'Nemáš dost peněz', 'coin', -1);
      return draw();
    }
    if ((x = q('[data-p]')) && !x.disabled) {
      const z = RADKY[+x.dataset.p!],
        n = kolik(z.ks, O.kProdeji(kam, z.i, krok === 3));
      O.prodatK(G as any, kam, z.i, n);
      G.checkGoals();
      audio.sfx('trade', { vol: 0.6 });
      return draw();
    }
    if ((x = q('.vyk .it[data-k]'))) {
      const v = V[+x.dataset.k!.slice(1)];
      if (!v) return;
      if (jeZam(v.s)) return ui.toast('Je to zamčené. Odemkneš v batohu', 'zamek', -1);
      prodej(v, ev.shiftKey ? v.s.n : 1);
      return draw();
    }
    if (q('[data-cen]') || q('[data-sla]')) {
      const C0 = naPult(q('[data-sla]') ? slabsi() : cennosti()),
        C = q('[data-sla]') || ev.shiftKey ? C0 : O.prebytky(C0);
      if (!C.length) return ui.toast('Přebytek žádný. Shift a klik prodá i zbytek', 'coin', -1);
      const dav = ++davka;
      let c = 0;
      for (const [v, n] of C) c += prodej(v, n, true, dav);
      ui.toast('+' + castka(c), 'coin', 2);
      return draw();
    }
    if (q('[data-zpet]')) {
      // od posledního k prvnímu: ceny se vracejí stejnou cestou, jakou klesaly
      const Z = posledni();
      while (Z.length && O.vratProdej(G as any, Z[Z.length - 1])) (Z.pop(), zpet.pop());
      const p = Z[Z.length - 1];
      if (!p) audio.sfx('loot', { vol: 0.6 });
      else ui.toast(O.vratNejde(p) === 'misto' ? 'Nemáš to kam dát' : 'Na to už nemáš', O.vratNejde(p) === 'misto' ? 'bag' : 'coin', -1);
      return draw();
    }
    if ((x = q('[data-vem]')) && !x.disabled) {
      const m = O.vezmiZak(G as any, O.nabidky()[+x.dataset.vem!], kam);
      if (m) ui.toast(m, 'crate', -1);
      audio.sfx(m ? 'locked' : 'razitko');
      return draw();
    }
    if ((x = q('[data-odj]'))) {
      const z = ZB[x.dataset.odj!];
      return ui.odskoc('Trh', () => odjinudOkno(ui, z), draw);
    }
    if ((x = q('[data-dovoz]'))) {
      const m = x.dataset.dovoz!;
      ui.close();
      return ui.map('zeme', m);
    }
    if ((x = q('[data-hot]')) && !x.disabled) {
      const z = O.mojeZak()[+x.dataset.hot!],
        c = z.cena;
      if (O.predejZak(G as any, z)) {
        audio.sfx('loot_rare');
        ui.toast(`Zakázka hotová, +${cz(c)} ₽`, 'check', 2);
      }
      return draw();
    }
    if ((x = q('[data-puj]')) && !x.disabled) {
      O.pujc(+x.dataset.puj!);
      audio.sfx('mince');
      ui.hud();
      return draw();
    }
    if ((x = q('[data-spl]')) && !x.disabled) {
      if (O.splat(S.dluhy![+x.dataset.spl!])) audio.sfx('mince');
      ui.hud();
      return draw();
    }
    if ((x = q('[data-smen]'))) {
      const m = dluznik.kup(+x.dataset.smen!);
      ui.toast(
        m || 'Dluh je tvůj: ' + (dluznik.moje().at(-1)?.key ? kdeBydli.kde(dluznik.moje().at(-1)!.key!) : 'najdeš ho na mapě'),
        'papir',
        m ? -1 : 1
      );
      audio.sfx(m ? 'locked' : 'razitko');
      ui.hud();
      return draw();
    }
    if ((x = q('[data-pev]'))) {
      const zb = x.dataset.pev!;
      S.pevna = { zb, m: O.svaz().nas(S.city, zb), do: dayN() + 28 };
      O.uzavri(zb);
      plati();
      audio.sfx('paper');
      return draw();
    }
    if ((x = q('[data-reg]')) && !x.disabled) {
      const o = O.regal().L[+x.dataset.reg!],
        r = o && O.koupRegal(G as any, o, kam);
      if (!r) return draw();
      if (r === 'misto') ui.toast('Nevejde se ti to', 'bag', -1);
      else audio.sfx('loot_rare');
      return draw();
    }
    if ((x = q('[data-pul]')) && !x.disabled) {
      const o = O.podPultem().L[+x.dataset.pul!],
        r = o && O.koupPult(G as any, o, kam);
      if (!r) return;
      if (r === 'ok' && o.up) ui.toast(`Umíš novou úpravu: ${planJm(o.up)}`, 'plan', 2);
      if (r === 'misto') ui.toast('Nevejde se ti to', 'bag', -1);
      else if (r === 'umis') ui.toast('Tuhle úpravu už umíš', 'plan', 0);
      else if (r === 'podvod') ui.toast('V krabici je cihla', 'brick', -2);
      else audio.sfx('loot_rare');
      ui.hud();
      if (r === 'hlidka') {
        ui.close();
        ui.toast('Hlídka! Čekali za rohem', 'threat', -2);
        setTimeout(() => G.jump('vojak', 2), 500);
        return;
      }
      return draw();
    }
  });
}
void el;
void val;
