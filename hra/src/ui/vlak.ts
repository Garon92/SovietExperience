// Okno vlaku: souprava, náklad, výbava a nátěr na jednom místě. Co se kupuje, se napřed ukáže přímo na vlaku a zaplatí se až tlačítkem.
import type { Ui } from './ui';
import type { Hra } from '../game/base';
import { S, stat } from '../core/state';
import { mn } from '../core/rod';
import { zapis } from '../game/denik';
import { audio } from '../audio/audio';
import { jeMale, misto, odVlaku } from '../data/mista';
import { MAX_LOK, TAH_NAVIC, VAG, VAGONY, vykupVagonu, type VagonD } from '../data/vagony';
import { ITEMS } from '../data/items';
import { AUT, NEJEDE } from '../data/auta';
import { naterV, rozloz, sloz, type Ctyri } from '../data/nater';
import * as D from '../game/doprava';
import { cenaLok, kdeMaji, maDepo, ST_DEPA } from '../game/depo';
import * as O from '../game/obchod';
import type { Auto } from '../game/obchod';
import { jeTu } from '../game/naklad';
import {
  bezVagonu,
  cenaVymeny,
  doCela,
  naVlaku,
  nejdeLok,
  nejdeNastoupit,
  odpoj,
  odpojLok,
  prestavVlak,
  presun,
  pripoj,
  pripojLok,
  nejdePripojit,
  vagTah,
  volneLok,
  volnoVag,
  nejdeProdat
} from '../game/souprava';
import {
  jeSestava,
  jmenoVag,
  MAX_SESTAV,
  nejdeUlozit,
  odstav,
  nejdeProdatOdst,
  odstavene,
  planSestavy,
  postavSestavu,
  pripojOdstaveny,
  coZmeni,
  vymenaVozu,
  vypisVag,
  sestavy,
  ulozSestavu,
  vylozPred,
  prodejOdstaveny,
  type Odst
} from '../game/odstavna';
import { nastup } from '../game/jizda-vlaku';
import { jeZast } from '../game/zastavky';
import { casPrace, ic, klavPole, poKliku } from './kit';
import { T } from './rozhovor';
import { castka, opravdu, sDluhem, vyplatou, zapl } from './platba';
import { ROZTEC } from '../world/vagony3d';
import { delkaStroje, fotoStroj, fotoVagonu, VYSKA } from './vagon3d';
import { hlavni, prinosy, type Prinos } from './prinosy';
import { kratce } from './vlak-lista';
import { cenaZmen, htmlNater, htmlVybava, jeSlot, navrhy, posunNavrh, tunSt, TUNCSS, upNatru } from './tuning';
import { azbuka, SLOT, STUP, stupen, upV } from '../data/tuning';
import { dalsiSt, hotovoSt, namontuj, prevlec } from '../game/tuning';
import { zrusObraz } from '../game/vlak-obraz';
import { jeL, jeV, PASCSS, pasVlaku, type Kus } from './vlak-pas';
import { nakladVozu } from './naklad';
import { zdrojeHtml } from './zdroje';
import { htmlPosadka, POSCSS } from './posadka';
import { druhOkno } from './druh';
import { domu, kolikParty, mistVeVlaku, vem } from '../game/parta';
import { procNejde } from '../game/druh';
import { domov } from '../game/svet';

export const VLAKCSS = `${PASCSS}${TUNCSS}${POSCSS}
.vgn{width:min(1240px,calc(var(--vw)*95));height:min(calc(var(--vh)*90),806px);display:grid;grid-template-rows:auto auto minmax(0,1fr);gap:10px}.vgn .plate{margin:0;gap:12px;padding-right:46px}.vgn .plate>.i{font-size:25px;color:var(--zar)}.vgn .plate>u{flex:1;text-decoration:none}.vgn .plate>b.az{font:400 17px 'Russo One';color:var(--zar);letter-spacing:.07em;opacity:.85}.vgn .plate span{margin:0;font:400 19px 'Russo One';color:var(--t1);white-space:nowrap}
.vgn .jmv{position:relative;display:flex;align-items:center}.vgn .jmv input{width:236px;height:38px;border:0;border-radius:3px;background:#0b0b0866;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t0);font:400 21px 'Russo One';padding:0 38px 0 11px;user-select:text}.vgn .jmv input:hover,.vgn .jmv input:focus{background:var(--p0);box-shadow:inset 0 0 0 1px var(--zar);outline:0}.vgn .jmv input::placeholder{color:var(--t3);font-size:17px}.vgn .jmv .i{position:absolute;right:11px;font-size:17px;color:var(--t3);pointer-events:none}
.vgn .rdzl{display:flex;align-items:center;gap:7px;min-height:44px}.vgn .rdzl .tb{min-height:42px;padding:6px 17px;font:400 15.5px 'Russo One'}.vgn .rdzl .tb u{text-decoration:none;font:14.5px 'PT Mono';opacity:.75}.vgn .rdzl>i{flex:1}.vgn .rdzl p{margin:0;font:17px 'PT Sans Narrow';color:var(--zar2);display:flex;gap:7px;align-items:center}
.vgn .spr{display:grid;grid-template-rows:auto minmax(0,1fr);gap:10px;min-height:0}.vgn .dsp{display:grid;grid-template-columns:374px minmax(0,1fr);gap:10px;min-height:0}
.vgn .vkd{overflow:auto;scrollbar-width:thin;scrollbar-color:#8a764a transparent;border-radius:4px;padding:13px 15px;display:flex;flex-direction:column;gap:9px;background:linear-gradient(#0c0c09,#14130e);box-shadow:inset 0 0 0 1px var(--l2)}.vgn .vkd.zkus{box-shadow:inset 0 0 0 2px var(--zar)}.vgn .vkd h3{margin:0;font-size:21px;color:var(--t1);display:flex;align-items:baseline;gap:9px;flex-wrap:wrap}.vgn .vkd h3 small{font:15px 'PT Sans Narrow';color:var(--t3)}.vgn .vkd p{margin:0;font:17px/1.22 'PT Sans Narrow';color:var(--t2)}.vgn .vkd p.z{color:var(--zle)}.vgn .vkd .cna{font:400 24px 'Russo One';color:var(--zar)}.vgn .vkd .cna.z{color:var(--zle)}
.vkf{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}.vkf div{display:flex;gap:7px;align-items:center;font:16px 'PT Sans Narrow';color:var(--t2);border-bottom:1px solid #7a653644;padding:5px 0;cursor:help;white-space:nowrap}.vkf svg{color:var(--zar);font-size:19px;flex:none}.vkf b{margin-left:auto;font:15.5px 'PT Mono';letter-spacing:-.3px;color:var(--t1)}.vkf .z b{color:var(--zle)}
.vgn .vkb{display:flex;gap:7px;flex-wrap:wrap;margin-top:auto}.vgn .vkb .bt{flex:1 1 44%;padding:6px 10px;font-size:14px}.vgn .vkb .bt.cel{flex:1 1 100%}.vgn .vkb .uz{flex:0 0 46px;padding:0;min-width:46px}.vgn .opv{display:grid;gap:6px;padding:9px 11px;border-radius:4px;background:var(--kar2);box-shadow:inset 0 0 0 1px var(--l2)}.vgn .opv .bt{min-height:38px}.vgn .opk{display:grid;gap:2px;font:15px 'PT Sans Narrow';color:var(--t2)}.vgn .opk span{display:flex;justify-content:space-between;gap:8px}.vgn .opk b{font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vgn .opk .z{color:var(--zle)}
.vgn .obch{display:grid;grid-template-rows:auto minmax(0,1fr);gap:8px;min-height:0;min-width:0}.vgn .obhl{display:flex;gap:6px;align-items:center}.vgn .obhl span{margin-left:auto;font:16px 'PT Sans Narrow';color:var(--t3)}.vgn .obhl span b{font:15.5px 'PT Mono';color:var(--t1)}
.vgn .nab{display:grid;grid-template-columns:repeat(auto-fill,minmax(196px,1fr));grid-auto-rows:max-content;gap:8px;overflow:auto;scrollbar-gutter:stable;scrollbar-width:thin;scrollbar-color:#8a764a transparent;align-content:start;padding:1px}.vgn .nb1{position:relative;display:grid;grid-template-columns:1fr auto;gap:0 8px;align-items:baseline;padding:4px 11px 9px;border:0;border-radius:4px;background:linear-gradient(#10141a,#1d1c17 62%,var(--p2));box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1);text-align:left;cursor:pointer;min-height:122px}.vgn .nb1:hover{filter:brightness(1.18)}.vgn .nb1.on{box-shadow:inset 0 0 0 2px var(--zar)}.vgn .nb1.ne img{filter:saturate(.25) brightness(.7)}.vgn .nb1.ne b{color:var(--t3)}
.vgn .nb1 .obz{grid-column:1/3;height:84px;display:flex;align-items:flex-end;justify-content:center;border-bottom:2px solid #6d655866;margin-bottom:6px}.vgn .nb1 .obz img{max-width:100%;max-height:84px;display:block}.vgn .nb1 b{font:400 15.5px/1.1 'Russo One'}.vgn .nb1 i{font:15px 'PT Mono';font-style:normal;color:var(--zar);white-space:nowrap}.vgn .nb1 i.z{color:var(--zle)}.vgn .nb1 i.s{font:15px 'PT Sans Narrow';color:var(--t3)}.vgn .nb1>u{position:absolute;right:8px;top:7px;text-decoration:none;font:400 13px 'Russo One';background:var(--p3);color:var(--t1);border-radius:3px;padding:2px 7px}
.vgn .nb1 em{grid-column:1/3;display:flex;align-items:center;gap:7px;font:15.5px/1.25 'PT Sans Narrow';color:var(--t2);white-space:nowrap;overflow:hidden;padding-top:3px}.vgn .nb1 em .i{color:var(--zar);font-size:16px;flex:none;opacity:.85}.vgn .nb1 em b{font:14.5px 'PT Mono';letter-spacing:-.4px;color:var(--t0)}.vgn .nab h4{grid-column:1/-1;margin:9px 0 0;font:400 15px 'Russo One';color:var(--zar2)}.vgn .nab h4:first-child{margin-top:0}.vcs{display:grid;margin:2px 0 4px}.vcs div{display:flex;align-items:center;gap:9px;padding:5px 0;border-bottom:1px solid #7a653644;font:17px 'PT Sans Narrow';color:var(--t2);cursor:help}.vcs .i{color:var(--zar);font-size:20px;flex:none}.vcs b{font:400 17px 'PT Mono';letter-spacing:-.4px;color:var(--t0);white-space:nowrap}.vcs b:empty{display:none}
.vgn .nb1.zd{box-shadow:inset 0 0 0 1px var(--dobre)}.vgn .nb1.zd.on{box-shadow:inset 0 0 0 2px var(--dobre)}.vgn .nb1.zd i{color:var(--dobre)}
.vgn .ses{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(310px,100%),1fr));gap:8px}.se1{display:flex;gap:4px;border-radius:4px;background:#0b0b0866;box-shadow:inset 0 0 0 1px var(--l2)}.se1.on{box-shadow:inset 0 0 0 2px var(--dobre)}.se1 .sep{flex:1;min-width:0;display:grid;grid-template-columns:1fr auto;gap:4px 10px;padding:10px 12px;text-align:left;color:var(--t1);background:none;border:0;cursor:pointer}.se1 .sep:disabled{cursor:default}.se1 .sep:not(:disabled):hover{background:#ffffff0a}.se1 b{font:400 15px 'Russo One'}.se1 small{grid-column:1/3;font:15.5px/1.3 'PT Sans Narrow';color:var(--t2)}.se1 small.z{color:var(--zle)}.se1.on small{color:var(--dobre)}.vzi{display:flex;flex-wrap:wrap;gap:4px 9px}.vzi i{display:inline-flex;align-items:center;gap:3px;font-style:normal;color:var(--za)}.vzi i svg{width:20px;height:20px}.vzi u{text-decoration:none;font:14px 'PT Mono';color:var(--t1)}.vgn .se1 .uz{flex:0 0 42px;min-width:0;padding:0;background:none;box-shadow:none}.vgn .ses .ulo{min-height:64px}
@media(max-width:940px),(max-height:560px){.vgn{height:auto;max-height:calc(var(--vh)*94);overflow:hidden auto;grid-template-rows:none;grid-template-columns:minmax(0,1fr)}.vgn .spr,.vgn .dsp{grid-template-columns:minmax(0,1fr)}.vgn .obhl{flex-wrap:wrap}.vgn .nab{max-height:46vh}.vgn .rdzl{flex-wrap:wrap}.vgn .jmv input{width:170px;font-size:18px}}@media(max-width:560px){.vgn .plate>b.az{display:none}.vgn .rdzl .tb{padding:5px 10px;font-size:13.5px}.vgn .rdzl>i{flex:1 0 100%;height:0}.vgn .rdzl>.bt{flex:1}.vkf{grid-template-columns:1fr}}
`;
type Zal = 'vagony' | 'naklad' | 'posadka' | 'vybava' | 'nater';
const ZAL = ['vagony', 'naklad', 'posadka', 'vybava', 'nater'];
/** Co se zkouší připojit: vagon nebo lokomotiva z depa, nebo vlastní stroj či odstavený vagon, který tu stojí. */
type Zk = { d: 'vag'; id: string } | { d: 'odst'; id: string } | { d: 'lok'; t: string } | { d: 'moje'; id: string } | null;
type Fakt = [ikona: string, co: string, kolik: string, tip: string, zle?: boolean];
/** Údaje o stroji nebo vagonu, dva sloupce. */
export const fakta = (F: Fakt[]) =>
  F.length
    ? `<div class="vkf">${F.map(f => `<div class="${f[4] ? 'z' : ''}" ${T(f[1], f[3])}>${ic(f[0])}<span>${f[1]}</span><b>${f[2]}</b></div>`).join('')}</div>`
    : '';
const na100 = (n: number, i: string) =>
  `${n < 10 ? n.toFixed(1).replace('.', ',') : Math.round(n)} ${{ ropa: 'nafty', uhli: 'uhlí', kanystr: 'kan.' }[i] || i}`;
/** V jakém stavu je vlak: porouchat ho může jen stroj v čele, další stroje buď pomáhají táhnout, nebo se jen vezou. */
export function stavFakt(a: Auto): Fakt {
  const st = Math.round(a.st),
    L = (a.lok || []).map(l => Math.round(l.st)),
    dalsi = Math.min(...L);
  return L.length
    ? [
        'wrench',
        'stav',
        `${st} a ${dalsi} %`,
        `Napřed stroj v čele: čím horší, tím častěji se cestou něco pokazí. Potom ${L.length > 1 ? 'nejhorší z dalších strojů' : 'druhý stroj'}: když je rozbitý, netáhne a jen se veze.`,
        Math.min(st, dalsi) < 35
      ]
    : ['wrench', 'stav', st + ' %', 'Čím horší, tím častěji se cestou něco pokazí.', st < 35];
}
/** Co stroj umí. Když už je to vlak, počítá se s vagony, výbavou i dalšími stroji. */
export function faktaStroje(a: Auto): Fakt[] {
  const A = AUT[a.t],
    ruce = D.chybiRuce(a.t, a.vag),
    V = a.vag?.length || 0;
  return [
    ['vlak', 'utáhne', vagTah(a) ? (V ? `${V} z ${vagTah(a)}` : mn(vagTah(a), 'vagon', 'vagony', 'vagonů')) : '–', 'Víc utáhne s lepšími koly a spřáhly, nebo s další lokomotivou.'],
    ['map', 'za den', O.cz(D.denKm(a)) + ' km', `Po opravené trati. ${D.procPomalu(a) || 'Rozbitou si cestou spraví, když veze materiál.'}`, !!D.procPomalu(a)],
    A.pali ? ['fuel', 'na 100 km', na100(D.spalNaKm(a) * 100, A.pali[0]), 'Vagony spotřebu trochu zvednou, další lokomotiva hodně.'] : ['hand', 'palivo', 'žádné', 'Šlapeš sám.'],
    ['crate', 'uveze', O.beden(O.kapacita(a)), 'Bedna je patnáct uhlí, deset ryb nebo pět lékárniček. Víc uveze s nákladními vagony.'],
    ['people', 'posádka', ruce ? `−${Math.round((1 - D.RUCE[ruce]) * 100)} %` : A.lidi && A.lidi > 1 ? 'stačí' : 'sám', ruce ? 'Je vás na něj málo, tak pojede pomaleji. Vezmi někoho do party, nebo se vyuč strojvůdcem.' : 'Víc lidí nepotřebuje.', !!ruce],
    stavFakt(a)
  ]; // prettier-ignore
}
/** Proč se tady vagony a lokomotivy připojit nedají. Prázdné = dají. */
function nejdeTu(a: Auto): string {
  if (S.vlak?.j) return 'Vlak jede';
  if (a.trasa) return 'Vlak jezdí na trase';
  if (a.kde !== odVlaku(S.city)) return 'Vlak stojí jinde';
  return jeMale(odVlaku(S.city)) ? 'Depo mají jen ve městech' : '';
}
/**
 * @param kam která záložka se otevře; jméno místa na vlaku otevře výbavu přímo na něm
 * @param zpet odkud se přišlo: tlačítko vlevo nahoře a Esc vrátí tam
 */
export function vagony(ui: Ui, a: Auto, kam: Zal | string = 'vagony', zpet?: [string, () => void]) {
  const G = ui.G as unknown as Hra,
    e = ui.win('vagony', '<div class="vgn"></div>').firstElementChild as HTMLElement;
  // „lok:parni“ = rovnou se zkouší připojit další stroj z depa
  const lokZ = kam.startsWith('lok:') ? kam.slice(4) : '';
  let zal: Zal = jeSlot(kam) ? 'vybava' : ZAL.includes(kam) ? (kam as Zal) : 'vagony';
  const Q = tunSt(a, jeSlot(kam) ? kam : 'stroj'),
    mat = G.view.pm,
    pas = pasVlaku(e, () => a, mat),
    N = nakladVozu(ui, a, () => kresli());
  /** na co se hráč ptá podruhé, než se to stane */
  let ptam = '',
    vyb: Kus = 'hlavni',
    zk: Zk = lokZ ? { d: 'lok', t: lokZ } : null,
    /** co se nabízí k připojení */ nab: 'vag' | 'lok' | 'ses' = lokZ ? 'lok' : 'vag',
    /** právě připojený vagon přijede */ novy = -1,
    /** který vagon se zrovna táhne */ tahnu = -1;
  /** vagon, který hráč zachránil na trati a čeká jen na připojení */
  const zTrati = (id: string) => !!S.vagNaz?.includes(id),
    /** kde se dá připojit: v depu, nebo přímo na trati */ kdePr = (id: string) =>
      zTrati(id) && jeZast(odVlaku(S.city)) && a.kde === odVlaku(S.city) && !S.vlak?.j ? '' : nejdeTu(a),
    /** odstavený vagon podle pořadí v seznamu */ odst = (i: string): Odst | undefined => odstavene()[+i],
    /** služební vůz drží celou soupravu: poslední se odpojí až nakonec */ drzi = (i: number) =>
      (a.vag || []).length > 1 && a.vag![i] === 'sluzba' && a.vag!.filter(x => x === 'sluzba').length === 1,
    vedle = () => (naVlaku() ? '' : nejdeNastoupit(a) || (jeTu(a) ? '' : 'Vlak stojí jinde'));
  /** Proč se vagon připojit nedá: krátce na dlaždici a celou větou v kartě. */
  const proc = (id: string): [string, string] | null => {
    const V = a.vag || [],
      v = VAG[id],
      n = V.filter(x => x === id).length;
    if (id !== 'sluzba' && !V.includes('sluzba')) return ['až po služebním', 'Napřed služební vůz: bez něj se ve vlaku bydlet nedá.'];
    if (n >= v.max)
      return v.max > 1 ? ['víc už ne', `Víc než ${v.max} jich ve vlaku být nemůže.`] : ['už ho máš', 'Jeden stačí, druhý by nic nepřidal.'];
    if (!volnoVag(a)) return ['neutáhne', 'Víc vagonů neutáhne. Pomůže další lokomotiva, nebo lepší kola a spřáhla ve Výbavě.'];
    return null;
  };
  /** Zachráněný vagon, který se už nehodí: depo ho aspoň vykoupí. */
  const kVykupu = (id: string) => zTrati(id) && !nejdeTu(a) && (a.vag || []).filter(x => x === id).length >= VAG[id].max;
  const B = (d: string, i: string, cs: string, tip: string, ne = '', cls = '') =>
    `<button class="bt ${cls}" ${d} ${ne ? 'disabled' : ''} ${T(cs || tip, cs ? ne || tip : ne)}>${/^[a-z]/.test(i) ? ic(i) : i}${cs}</button>`;
  /** Co vagon přidá, řádek po řádku. */
  const cisla = (id: string, i = -1) => `<div class="vcs">${prinosy(id, (a.vag || []).filter((_, j) => j !== i), mistVeVlaku(a), D.samVlak()).map(p => `<div ${T(p[2], p[3])}>${ic(p[0])}<b>${p[1]}</b><span>${p[2]}</span></div>`).join('')}</div>`; // prettier-ignore
  const desetinne = (n: number) => (n < 9.95 ? (Math.round(n * 10) / 10).toString().replace('.', ',') : String(Math.round(n)));
  /** Co druhý stroj udělá s celým vlakem: kolik utáhne a kolik čeho spálí. Jede se pořád na to, co pálí ten hlavní. */
  const navic = (t: string, i = -1) => {
    const bez = { ...a, lok: (a.lok || []).filter((_, j) => j !== i) },
      s = i < 0 ? { ...a, lok: [...(a.lok || []), { t, st: ST_DEPA }] } : a,
      pal = AUT[a.t].pali?.[0],
      jine = AUT[t].pali?.[0];
    return `Utáhneš ${vagTah(bez)} → ${mn(vagTah(s), 'vagon', 'vagony', 'vagonů')}, vlak zrychlí o 5 %.${
      pal
        ? ` ${jine && jine !== pal ? `Pálí to samé co ${AUT[a.t].cs}` : 'Vlak spálí'}: ${desetinne(D.spalNaKm(bez) * 100)} → ${desetinne(D.spalNaKm(s) * 100)}× ${ITEMS[pal].cs.toLowerCase()} na 100 km.`
        : ''
    }`;
  };
  /** Co oprava udělá s kterým strojem. U jediného to říká už tlačítko. */
  const opravy = (a: Auto, mam: number) => {
    if (!a.lok?.length || !mam) return '';
    const P = D.planOprav(a, mam);
    return `<div class="opk">${[a as { t: string; st: number; jm?: string }, ...a.lok]
      .map((s, i) => {
        const p = P.find(p => p.s === s),
          st = Math.round(s.st);
        return `<span class="${(p ? p.po : s.st) < NEJEDE ? 'z' : ''}"><b>${i ? s.jm || AUT[s.t].cs : AUT[a.t].cs}</b>${p ? `${st} → ${Math.round(p.po)} %` : `${st} %`}</span>`;
      })
      .join('')}</div>`;
  };
  /** Karta vlevo dole: co je vybrané, co to umí a co se s tím dá dělat. */
  const karta = (): string => {
    const V = a.vag || [],
      tu = nejdeTu(a);
    if (zk) {
      const nic = B('data-nic', 'x', 'Nechat být', 'Nic se nekoupí.');
      if (zk.d === 'vag') {
        const v = VAG[zk.id],
          zd = zTrati(v.id),
          vyk = kVykupu(v.id),
          ne = kdePr(v.id) || proc(v.id)?.[1] || '',
          pl = zapl(v.cena);
        return `<div class="vkd zkus"><h3>${v.cs}${zd ? '<small>našel jsi ho na trati</small>' : ''}</h3><p>${v.t}</p>${cisla(v.id)}
        ${zd ? '' : `<div class="cna ${pl.jde ? '' : 'z'}">${castka(v.cena)}</div>`}${ne ? `<p class="z">${ne.replace(/\.?$/, '.')}</p>` : !zd && pl.t ? `<p>${pl.t}</p>` : ''}
        <div class="vkb">${
          vyk
            ? B('data-vyk', 'coin', `Vykoupit za ${castka(vykupVagonu(v.id))}`, `Druhý stejný se nehodí, depo ti za něj zaplatí. ${vyplatou()}`, '', 'g cel')
            : B('data-pripoj', 'vlak', zd ? 'Připojit' : `Připojit za ${castka(v.cena)}`, zd ? 'Je tvůj, stačí ho zapřáhnout.' : 'Připojí se hned na konec vlaku.', ne || (zd || pl.jde ? '' : pl.t || O.maloPenez()), 'g cel')
        }${nic}</div></div>`; // prettier-ignore
      }
      if (zk.d === 'odst') {
        const o = odst(zk.id),
          v = VAG[o?.v || ''];
        if (!o || !v) return '';
        const tady = o.kde === a.kde,
          ne = !tady ? `Stojí v místě ${misto(o.kde)?.cs || '?'}. Připojit půjde jen tam.` : nejdeTu(a) || proc(v.id)?.[1] || '';
        return `<div class="vkd zkus"><h3>${v.cs}<small>${tady ? 'tvůj, stojí na odstavné koleji' : 'tvůj, stojí jinde'}</small></h3><p>${v.t}</p>${cisla(v.id)}${ne ? `<p class="z">${ne.replace(/\.?$/, '.')}</p>` : ''}
        <div class="vkb">${tady ? B('data-pripoj', 'vlak', 'Připojit', 'Je tvůj, stačí ho zapřáhnout.', ne, 'g cel') : B(`data-mapa="${o.kde}"`, 'map', 'Ukázat na mapě', 'Kde stojí.', '', 'cel')}${
          tady ? B('data-odprodej', 'coin', ptam === 'o' ? opravdu() : `Prodat za ${castka(vykupVagonu(v.id)).replace(/\s/g, '\u00a0')}`, `Depo ho vykoupí. ${vyplatou()}`, nejdeProdatOdst(o)) : ''
        }${nic}</div></div>`; // prettier-ignore
      }
      const x = zk.d === 'moje' ? volneLok(a).find(q => q.id === (zk as { id: string }).id) : null,
        t = zk.d === 'lok' ? zk.t : x?.t || '',
        c = zk.d === 'lok' ? cenaLok(t) : 0,
        pl = zapl(c),
        kde = zk.d === 'lok' && !tu && !maDepo(t) ? kdeMaji(t) : undefined,
        ne =
          nejdeLok(a) ||
          tu ||
          (x && nejdePripojit(a, x)) ||
          (zk.d === 'lok' && !maDepo(t) ? `Tady ji nemají${kde ? `, prodávají ji v místě ${misto(kde)!.cs}` : ''}` : '');
      return `<div class="vkd zkus"><h3>${x?.jm || AUT[t].cs}<small>${x ? 'tvoje, stojí v depu' : 'další do soupravy'}</small></h3><p>${x && x.st < NEJEDE ? 'Rozbitá: jen se poveze, netáhne. Ve vlaku ji ale jde opravit.' : navic(t)}</p>
      ${fakta([['wrench', 'stav', Math.round(x ? x.st : ST_DEPA) + ' %', 'V jakém stavu ji připojíš.']])}
      ${x ? '' : `<div class="cna ${pl.jde ? '' : 'z'}">${castka(c)}</div>`}${ne ? `<p class="z">${ne.replace(/\.?$/, '.')}</p>` : c && pl.t ? `<p>${pl.t}</p>` : ''}
      <div class="vkb">${B('data-pripoj', 'train', x ? 'Připojit' : `Připojit za ${castka(c)}`, 'Zapřáhne se hned za hlavní stroj.', ne || (!c || pl.jde ? '' : pl.t || O.maloPenez()), 'g cel')}${nic}</div></div>`; // prettier-ignore
    }
    if (jeV(vyb) && V[vyb.v]) {
      const i = vyb.v,
        v = VAG[V[i]],
        vykup = vykupVagonu(v.id);
      return `<div class="vkd"><h3>${v.cs}<small>${i + 1}. vagon</small></h3><p>${v.t}</p>${cisla(v.id, i)}
      <div class="vkb">${B('data-po="1"', '◀', '', 'O jedno dozadu', S.vlak?.j ? 'Vlak jede' : i === V.length - 1 ? 'Je poslední' : '', 'uz')}${B('data-po="-1"', '▶', '', 'O jedno dopředu', S.vlak?.j ? 'Vlak jede' : i ? '' : 'Je první', 'uz')}${B('data-barva', 'barva', 'Barva', 'Natřít jen tenhle vagon.')}${B(
        'data-odstav',
        'kolej',
        'Odpojit',
        'Zůstane stát tady na nádraží a je pořád tvůj. Dokud ho nepřipojíš, nic nedává.',
        drzi(i) ? 'Služební vůz drží celou soupravu, odpojí se až poslední' : tu,
        'pul'
      )}${B(
        'data-ven',
        'coin',
        ptam === 'v' + i ? opravdu() : `Prodat za ${castka(vykup).replace(/\s/g, '\u00a0')}`,
        `Depo ho vykoupí, co je uvnitř navíc, zmizí s ním. ${vyplatou()}`,
        drzi(i) ? 'Služební vůz drží celou soupravu, prodá se až poslední' : tu,
        'pul'
      )}</div></div>`; // prettier-ignore
    }
    if (jeL(vyb) && a.lok?.[vyb.l]) {
      const l = a.lok[vyb.l],
        c = cenaVymeny(a, l.t);
      return `<div class="vkd"><h3>${l.jm || AUT[l.t].cs}<small>${l.zad ? 'tlačí zezadu' : 'táhne s hlavním strojem'}</small></h3><p>${l.st < NEJEDE ? 'Rozbitá, jen se veze. Oprav vlak a začne táhnout.' : navic(l.t, vyb.l)}</p>
      ${fakta([['wrench', 'stav', Math.round(l.st) + ' %', 'Opravuje se s celým vlakem u hlavního stroje.', l.st < 35]])}
      <div class="vkb">${B('data-strana', l.zad ? '▶' : '◀', l.zad ? 'Dopředu' : 'Dozadu', l.zad ? 'Bude táhnout hned za hlavním strojem.' : 'Bude tlačit zezadu.', S.vlak?.j ? 'Vlak jede' : '')}${B('data-lven', 'kolej', 'Odpojit', 'Zůstane stát v depu a je pořád tvůj.', tu)}${B(
        'data-celo1',
        'train',
        `Udělat hlavním strojem${c ? ' za ' + castka(c) : ''}`,
        `Postaví se do čela místo stroje ${AUT[a.t].cs}. Výbava vlaku se přeloží na něj.`,
        tu || (c && !zapl(c).jde ? zapl(c).t || O.maloPenez() : ''),
        'cel'
      )}</div></div>`; // prettier-ignore
    }
    const opr = jeTu(a) ? D.cenaOprav(a) : 0,
      mam = Math.min(opr, O.bezSverenych('soucastky')),
      A = AUT[a.t];
    return `<div class="vkd"><h3>${A.cs}<small>hlavní stroj</small></h3><p>${V.length ? A.t : 'Bez vagonů se s ním jen jezdí. Se služebním vozem se v něm dá bydlet.'}${a.bp ? ' Je bez papírů, depo za něj dá míň.' : ''}</p>${fakta(faktaStroje(a))}
    ${
      opr
        ? `<div class="opv">${zdrojeHtml([['soucastky', opr]])}${opravy(a, mam)}${B('data-opr', 'wrench', mam && mam < opr ? 'Opravit, na co mám' : a.lok?.length ? 'Opravit všechny stroje' : `Opravit na ${Math.round(D.poOprave(a, mam))} %`, `Zabere ${casPrace(D.dobaOpravy(a, mam))}. Čím lepší mechanik, tím líp se povede.`, mam ? '' : 'Chybí součástky')}</div>`
        : jeTu(a) && D.nejhorsiSt(a) < 100
          ? `<p class="mono">${D.procNeopravis(a)}.</p>`
          : ''
    }
    <div class="vkb">${
      naVlaku() || nejdeTu(a)
        ? ''
        : B(
            'data-prodej',
            'coin',
            ptam === 'vlak' ? opravdu('prodat celý vlak') : `Prodat celý vlak za ${castka(D.vykupAuta(a))}`,
            `I s vagony, výbavou a dalšími stroji. ${vyplatou()}`,
            nejdeProdat(a),
            'cel'
          )
    }</div></div>`; // prettier-ignore
  };
  const natery = () => upV(a).filter(u => /^(n:|nL:)/.test(u));
  const dlazdice = (d: string, je: boolean, cls: string, obr: string, pomer: number, cs: string, cena: string, zle: boolean, slovo: boolean, roh: string, tip: string, co: Prinos[] = []) =>
    `<button class="nb1 ${je ? 'on' : ''} ${cls}" ${d} ${T(cs, tip)}><span class="obz"><img src="${obr}" alt="" style="aspect-ratio:${pomer}"></span><b>${cs}</b><i class="${zle ? 'z' : slovo ? 's' : ''}">${cena}</i>${co.map(p => `<em>${ic(p[0])}<b>${p[1]}</b>${p[2]}</em>`).join('')}${roh ? `<u>${roh}</u>` : ''}</button>`; // prettier-ignore
  /** Vagony po skupinách: nejdřív to, v čem se žije, pak co pracuje a co brání. Co hráč zachránil na trati, je úplně nahoře. */
  const nabidkaVag = () =>
    nabidkaOdst() +
    (
      [
        ['Našel jsi na trati', VAGONY.filter(v => zTrati(v.id))],
        ['Život na palubě', VAGONY.filter(v => v.sk === 'zivot' && !zTrati(v.id))],
        ['Náklad a stroje', VAGONY.filter(v => v.sk === 'prace' && !zTrati(v.id))],
        ['Obrana', VAGONY.filter(v => v.sk === 'obrana' && !zTrati(v.id))]
      ] as const
    )
      .map(([cs, L]) => (L.length ? `<h4>${cs}</h4>` + dlazdiceVag([...L]) : ''))
      .join('');
  /** Vlastní vagony, které zrovna nejsou ve vlaku: napřed ty, co stojí tady, pak ty v jiných městech. */
  const nabidkaOdst = () => {
    const L = odstavene().map((o, i) => ({ o, i })),
      dl = ({ o, i }: { o: Odst; i: number }) => {
        const v = VAG[o.v],
          tady = o.kde === a.kde,
          ne = tady ? proc(v.id) : null;
        return dlazdice(
          `data-zk="odst:${i}"`,
          zk?.d === 'odst' && zk.id === String(i),
          `zd ${ne || !tady ? 'ne' : ''}`,
          fotoVagonu(v.id, mat, o.n ? ['n:' + o.n] : []),
          ROZTEC / VYSKA,
          kratce(v.cs),
          tady ? (ne ? ne[0] : 'tvůj') : misto(o.kde)?.cs || '?',
          false,
          !!ne || !tady,
          '',
          tady ? 'Stojí na odstavné koleji, stačí ho připojit.' : 'Připojit půjde jen tam, kde stojí.',
          hlavni(v.id, a.vag, D.samVlak())
        );
      },
      sk = (cs: string, tady: boolean) => {
        const Q = L.filter(q => (q.o.kde === a.kde) === tady);
        return Q.length ? `<h4>${cs}</h4>` + Q.map(dl).join('') : '';
      };
    return sk('Tvoje, stojí tady', true) + sk('Tvoje, stojí jinde', false);
  };
  /** Uložená složení vlaku: jedno kliknutí celý vlak přestaví z toho, co tu hráč má. */
  const nabidkaSes = () => {
    const ted = jeSestava(a),
      nu = nejdeUlozit(a),
      tu = nejdeTu(a),
      vozy = (V: string[]) =>
        `<span class="vzi">${[...new Set(V)].map(v => `<i>${ic(VAG[v].ic)}${V.filter(x => x === v).length > 1 ? `<u>${V.filter(x => x === v).length}</u>` : ''}</i>`).join('')}</span>`;
    return `<div class="ses">${sestavy()
      .map((V, i) => {
        const p = planSestavy(a, V),
          Z = vymenaVozu(a, V),
          ch = p.chybi[0],
          jinde = ch && odstavene().find(o => o.v === ch && o.kde !== a.kde),
          ne =
            i === ted
              ? ''
              : tu ||
                (ch
                  ? `${jmenoVag(ch)} ${jinde ? `stojí v místě ${misto(jinde.kde)?.cs || '?'}` : 'ti chybí'}`
                  : p.tezka
                    ? `Chce utáhnout ${mn(V.length, 'vagon', 'vagony', 'vagonů')}, teď utáhneš ${vagTah(a)}`
                    : p.vyloz
                      ? `Napřed vylož ${mn(p.vyloz, 'bednu', 'bedny', 'beden')}`
                      : '');
        return `<div class="se1 ${i === ted ? 'on' : ''}"><button class="sep" data-ses="${i}" ${ne || i === ted ? 'disabled' : ''} ${T(V.map(jmenoVag).join(', '), i === ted ? 'Takhle vlak zrovna jede.' : ne || (Z.pryc.length ? `Na koleji tu zůstane: ${vypisVag(Z.pryc)}.` : 'Přestaví vlak, nic tu nezůstane.') + (Z.sem.length ? ` Připojí: ${vypisVag(Z.sem)}.` : ''))}>${vozy(V)}<b>${mn(V.length, 'vagon', 'vagony', 'vagonů')}</b><small class="${ne ? 'z' : ''}">${i === ted ? 'zapřažená' : ne || coZmeni(a, V)}</small></button><button class="bt uz" data-sesx="${i}" ${T('Smazat sestavu', 'Vagony zůstanou, kde jsou. Zapomene se jen složení.')}>${ic('x')}</button></div>`;
      })
      .join('')}${
      sestavy().length < MAX_SESTAV || nu
        ? `<button class="bt ulo" data-sesu ${nu ? 'disabled' : ''} ${T('Uložit sestavu', nu || 'Zapamatuje si, které vagony teď vlak má a v jakém pořadí.')}>${ic('plus')}Uložit, jak jede teď</button>`
        : ''
    }</div>`;
  };
  const dlazdiceVag = (L: VagonD[]) =>
    L.map(v => {
      const zd = zTrati(v.id),
        ne = proc(v.id),
        vyk = kVykupu(v.id),
        mam = (a.vag || []).filter(x => x === v.id).length;
      return dlazdice(
        `data-zk="vag:${v.id}"`,
        zk?.d === 'vag' && zk.id === v.id,
        `${zd ? 'zd' : ''} ${ne && !vyk ? 'ne' : ''}`,
        fotoVagonu(v.id, mat, upV(a).filter(u => /^n:/.test(u))), // prettier-ignore
        ROZTEC / VYSKA,
        kratce(v.cs),
        vyk ? 'vykoupit' : ne ? ne[0] : zd ? 'tvůj' : castka(v.cena),
        !ne && !zd && !zapl(v.cena).jde,
        !!ne && !vyk,
        mam ? mam + '×' : '',
        v.t,
        hlavni(v.id, a.vag, D.samVlak())
      );
    }).join('');
  const nabidkaLok = () => {
    const ne = nejdeLok(a);
    return (
      volneLok(a)
        .map(x =>
          dlazdice(
            `data-zk="moje:${x.id}"`,
            zk?.d === 'moje' && zk.id === x.id,
            'zd' + (ne ? ' ne' : ''),
            fotoStroj(x.t, Math.max(60, x.st), natery(), mat),
            delkaStroje(x.t) / VYSKA,
            x.jm || AUT[x.t].cs,
            'tvoje',
            false,
            false,
            '',
            'Stojí tady v depu, stačí ji zapřáhnout.'
          )
        )
        .join('') +
      ['motorova', 'parni', 'vlak']
        .map(t => {
          const mm = !maDepo(t);
          return dlazdice(
            `data-zk="lok:${t}"`,
            zk?.d === 'lok' && zk.t === t,
            ne || mm ? 'ne' : '',
            fotoStroj(t, 90, natery(), mat),
            delkaStroje(t) / VYSKA,
            AUT[t].cs,
            ne ? 'víc nejde' : mm ? 'tady ne' : castka(cenaLok(t)),
            !ne && !mm && !zapl(cenaLok(t)).jde,
            !!ne || mm,
            '',
            navic(t)
          );
        })
        .join('')
    );
  };
  /** Co se s vlakem dá podniknout: vyrazit, nastoupit, nebo kde je. */
  const odjezd = (): string => {
    if (S.vlak?.j) return `<p>${ic('train')}Vlak jede, měnit ho můžeš, až zastaví.</p>`;
    if (a.trasa) return `<p>${ic('karavana')}Jezdí sám na trase.</p><button class="bt" data-mapa="${a.kde}">${ic('map')}Na mapě</button>`;
    if (!jeTu(a))
      return `<p>${ic('train')}Stojí v místě ${misto(a.kde)?.cs || '?'}.</p><button class="bt" data-mapa="${a.kde}">${ic('map')}Na mapě</button>`;
    return `${
      naVlaku() ? '' : B('data-nast', 'exit', 'Nastoupit', 'Ve vlaku se dá spát, vařit a pracovat. Město zůstane, jak je.', vedle())
    }${B('data-jet', 'map', 'Vyrazit', 'Vyber na mapě, kam vlak pojede.', '', 'g')}`;
  };
  const hlava = (): string => {
    const [n, m] = [O.zabira(a) + (a.nak === S.store ? O.nespaleno() : 0), O.kapacita(a)],
      vagu = a.vag?.length || 0;
    return `<div class="plate">${ic('train')}<label class="jmv"><input maxlength="14" value="${(a.jm || '').replace(/["<&]/g, '')}" placeholder="Pojmenuj vlak" aria-label="Jméno vlaku" spellcheck="false">${ic('note')}</label><b class="az" ${T('Jméno na boku', 'Takhle ho namalují na vlak.')}>${azbuka(a.jm || '')}</b><u></u><span>${O.penizeTu()}</span></div>
    <div class="rdzl">${(
      [
        ['vagony', 'vlak', 'Souprava', `${vagu}/${vagTah(a)}`],
        ['naklad', 'crate', 'Náklad', `${Math.round(n)}/${Math.round(m)}`],
        ['posadka', 'people', 'Posádka', `${S.parta.length}/${kolikParty()}`],
        ['vybava', 'wrench', 'Výbava', hotovoSt(a).join('/')],
        ['nater', 'barva', 'Nátěr', '']
      ] as const
    )
      .map(([k, i, cs, x]) => `<button class="tb ${zal === k ? 'on' : ''}" data-zal="${k}">${ic(i)}${cs}${x ? `<u>${x}</u>` : ''}</button>`)
      .join('')}<i></i>${odjezd()}</div>`;
  };
  const kresli = () => {
    // seznamy se překreslením nesmějí hnout
    const sc = [...e.querySelectorAll('.nab,.nkmr,.vkd,.mst')].map(x => [x.className.split(' ')[0], x.scrollTop] as const),
      sel = zal === 'nater' ? (typeof Q.kam === 'number' ? { v: Q.kam } : null) : zk ? null : vyb,
      sirka = e.clientWidth || undefined;
    let telo: string;
    if (zal === 'naklad') telo = N.html();
    else if (zal === 'posadka') telo = htmlPosadka(G, a, ptam);
    else if (zal === 'vybava') telo = htmlVybava(a, Q, mat);
    else if (zal === 'nater')
      telo = htmlNater(a, Q, mat, a.vag?.length || a.lok?.length ? pas.html({ up: upV({ ...a, up: upNatru(a, Q) }), je: sel, sirka }) : '');
    else
      telo = `<div class="spr">${pas.html({
        up: upV(a),
        je: sel,
        volno: volnoVag(a) > 0,
        tahat: !S.vlak?.j,
        novy,
        sirka,
        zkus: !zk ? null : zk.d === 'vag' ? { vag: zk.id } : zk.d === 'odst' ? (odst(zk.id) ? { vag: odst(zk.id)!.v } : null) : zk.d === 'lok' ? { lok: zk.t } : { lok: volneLok(a).find(x => x.id === (zk as { id: string }).id)?.t || 'parni' }
      })}<div class="dsp">${karta()}<div class="obch"><div class="obhl"><button class="tb ${nab === 'vag' ? 'on' : ''}" data-nab="vag">${ic('vlak')}Vagony</button><button class="tb ${nab === 'lok' ? 'on' : ''}" data-nab="lok">${ic('train')}Lokomotivy</button><button class="tb ${nab === 'ses' ? 'on' : ''}" data-nab="ses" ${T('Sestavy', 'Uložená složení vlaku. Jedním kliknutím ho přestavíš z vagonů, které tu máš.')}>${ic('matr')}Sestavy</button><span>${
        nab === 'vag'
          ? volnoVag(a)
            ? `utáhne ještě <b>${volnoVag(a)}</b>`
            : 'víc vagonů neutáhne'
          : nab === 'ses'
            ? `uložených <b>${sestavy().length}/${MAX_SESTAV}</b>`
            : `strojů <b>${(a.lok?.length || 0) + 1}/${MAX_LOK}</b>`
      }</span></div><div class="nab">${nab === 'vag' ? nabidkaVag() : nab === 'ses' ? nabidkaSes() : nabidkaLok()}</div></div></div></div>`; // prettier-ignore
    e.innerHTML = hlava() + telo;
    Q.nove = false;
    const uz: Record<string, number> = {};
    for (const x of e.querySelectorAll('.nab,.nkmr,.vkd,.mst')) {
      const k = x.className.split(' ')[0],
        i = (uz[k] = (uz[k] ?? -1) + 1);
      x.scrollTop = sc.filter(q => q[0] === k)[i]?.[1] || 0;
    }
    pas.kresli();
  };
  /** Po každé změně na vlaku: město i pohled z okna ho ukážou nový. */
  /** `stavba` = změnilo se něco uvnitř; `vzhled` = jen to, co je vidět zvenku. Kvůli lidem a jménu se krajina za okny nestaví znovu. */
  const zmena = (stavba = false, vzhled = true) => {
    if (naVlaku()) stavba ? prestavVlak(G as any) : vzhled && zrusObraz();
    else (G as any).vozySem?.();
    ui.hud();
    G.save();
    if (e.isConnected) kresli();
  };
  const klik = () => audio.sfx('click', { vol: 0.5 });
  /** Přesune vagon a nechá ho vybraný. */
  const posun = (z: number, na: number) => {
    if (S.vlak?.j) return ui.toast('Vlak jede', 'train', -1);
    posunNavrh(Q, presun(a, z, na));
    vyb = { v: Math.max(0, Math.min(a.vag!.length - 1, na)) };
    ptam = '';
    audio.sfx('clank', { vol: 0.6 });
    zmena(true);
    pas.ukaz();
  };
  /** Kliknutí ve výbavě a v nátěru; pravda = bylo to tam. */
  const tuning = (q: DOMStringMap): boolean => {
    if (q.zal) {
      zal = q.zal as Zal;
      ptam = '';
      klik();
      kresli();
    } else if (q.ms) {
      const n = tunSt(a, q.ms);
      Object.assign(Q, { slot: n.slot, n: n.n });
      klik();
      kresli();
    } else if (q.mon !== undefined) {
      const d = dalsiSt(a, Q.slot)!,
        r = sDluhem(ui, () => namontuj(G, a, Q.slot));
      if (r !== 'ok') return (ui.toast(r, 'wrench', -1), true);
      audio.sfx('svar');
      audio.sfx('clank');
      if (Q.slot === 'pistala') setTimeout(() => audio.sfx(('pistala' + STUP[d.id].n) as 'pistala1', { vol: 0.6 }), 700);
      else if (STUP[d.id].n > 1) setTimeout(() => audio.sfx('objev', { vol: 0.5 }), 500);
      ui.toast(d.cs, SLOT[Q.slot].ic, 1);
      Object.assign(Q, { nove: true, n: stupen(a.up, Q.slot) });
      // co je vidět i uvnitř, se přestaví hned
      zmena(SLOT[Q.slot].kde === 'vuz');
    } else if (q.kam !== undefined) {
      Q.kam = q.kam === 'L' ? 'L' : '';
      klik();
      kresli();
    } else if (q.nat !== undefined) {
      if (Q.kam === '') Q.nat = {};
      Q.nat[String(Q.kam)] = q.nat;
      klik();
      kresli();
    } else if (q.ladi !== undefined) {
      Q.ladi = !Q.ladi;
      klik();
      kresli();
    } else if (q.lad) {
      const [j, id] = q.lad.split(':'),
        n = [...(rozloz(naterV(upNatru(a, Q), Q.kam)) || ['ocel', 'saze', 'nic', 'kost'])] as Ctyri;
      n[+j] = id;
      if (Q.kam === '') Q.nat = {};
      Q.nat[String(Q.kam)] = sloz(n);
      klik();
      kresli();
    } else if (q.celo !== undefined) {
      Q.celo = q.celo;
      Q.kam = '';
      klik();
      kresli();
    } else if (q.zpet !== undefined) {
      Q.nat = {};
      Q.celo = undefined;
      kresli();
    } else if (q.natri !== undefined) {
      const L = navrhy(a, Q),
        r = sDluhem(ui, () => prevlec(a, upNatru(a, Q), cenaZmen(a, Q)));
      if (r !== 'ok') return (ui.toast(r, 'barva', -1), true);
      Object.assign(Q, { nat: {}, celo: undefined, nove: true });
      audio.sfx('trade');
      ui.toast('Natřeno', 'barva', 1);
      zmena(L.length > 0);
    } else return false;
    return true;
  };
  /** Co hráč nechal ve vagonu, který z vlaku mizí, se přeloží do nákladu. Ať ví, kde to je. */
  const vKusech = (f: () => void) => {
    const kusu = () => a.nak.reduce((n, s) => n + s.n, 0),
      vezl = kusu();
    f();
    if (kusu() > vezl) ui.toast('Tvoje věci z vagonu jsou v nákladu', 'crate', 1);
  };
  /** Zaplatí a připojí to, co je zrovna jen na zkoušku. */
  const pripojZk = () => {
    if (!zk) return;
    if (zk.d === 'vag') {
      const v = VAG[zk.id],
        zd = zTrati(v.id);
      if (kdePr(v.id) || proc(v.id)) return;
      if (!zd && !sDluhem(ui, () => O.plat(v.cena))) return ui.toast(O.maloPenez(), 'train', -1);
      if (zd) S.vagNaz!.splice(S.vagNaz!.indexOf(v.id), 1);
      pripoj(a, v.id);
      novy = a.vag!.length - 1;
      vyb = { v: novy };
      stat('vagonu');
      zapis('train', `Nový vagon: ${v.cs}`);
      audio.sfx('clank');
      if (!zd) audio.sfx('trade');
      ui.toast(v.cs + ' je připojený', 'train', 1);
    } else if (zk.d === 'odst') {
      const o = odst(zk.id);
      if (!o || o.kde !== a.kde || nejdeTu(a) || proc(o.v)) return;
      novy = pripojOdstaveny(a, o);
      vyb = { v: novy };
      audio.sfx('clank');
      ui.toast(VAG[o.v].cs + ' je připojený', 'train', 1);
    } else {
      if (nejdeLok(a) || nejdeTu(a)) return;
      if (zk.d === 'lok') {
        const t = zk.t;
        if (!maDepo(t)) return;
        if (!sDluhem(ui, () => O.plat(cenaLok(t)))) return ui.toast(O.maloPenez(), 'train', -1);
        (a.lok ||= []).push({ t, st: ST_DEPA });
        stat('auta');
        zapis('train', `Další lokomotiva: ${AUT[t].cs}`);
        audio.sfx('trade');
      } else {
        const id = zk.id,
          x = volneLok(a).find(q => q.id === id);
        if (!x || nejdePripojit(a, x)) return;
        if (pripojLok(a, x)) ui.toast('Co vezla, je v nákladu vlaku', 'crate', 1);
      }
      vyb = { l: a.lok!.length - 1 };
      audio.sfx('clank');
      audio.sfx('steam', { vol: 0.6 });
      ui.toast('Lokomotiva je připojená', 'train', 1);
      pas.naCelo();
    }
    zk = null;
    zmena(true);
    novy = -1;
    pas.ukaz();
  };
  /** Kliknutí v soupravě; pravda = bylo to tady. */
  const souprava = (q: DOMStringMap): boolean => {
    if (q.od !== undefined || q.sl !== undefined || q.hl !== undefined) {
      if (zal === 'nater') Q.kam = q.od !== undefined ? +q.od : 'L';
      else vyb = q.od !== undefined ? { v: +q.od } : q.sl !== undefined ? { l: +q.sl } : 'hlavni';
      zk = null;
      ptam = '';
      klik();
      kresli();
      pas.ukaz();
    } else if (q.volno !== undefined) {
      nab = 'vag';
      klik();
      kresli();
    } else if (q.nab) {
      nab = q.nab as typeof nab;
      klik();
      kresli();
      e.querySelector('.nab')!.scrollTop = 0;
    } else if (q.zk) {
      const [d, id] = q.zk.split(':'),
        n = (d === 'lok' ? { d, t: id } : { d, id }) as Zk;
      // druhé kliknutí na totéž výběr zruší
      zk = JSON.stringify(n) === JSON.stringify(zk) ? null : n;
      ptam = '';
      klik();
      kresli();
      if (zk) pas.ukaz('.vz1.zkus');
    } else if (q.nic !== undefined) {
      zk = null;
      klik();
      kresli();
    } else if (q.pripoj !== undefined) pripojZk();
    else if (q.vyk !== undefined && zk?.d === 'vag' && kVykupu(zk.id)) {
      S.vagNaz!.splice(S.vagNaz!.indexOf(zk.id), 1);
      O.vyplat(vykupVagonu(zk.id));
      zk = null;
      audio.sfx('trade');
      zmena();
    } else if (q.po && jeV(vyb)) posun(vyb.v, vyb.v + +q.po);
    else if (q.barva !== undefined && jeV(vyb)) {
      Q.kam = vyb.v;
      zal = 'nater';
      klik();
      kresli();
      pas.ukaz();
    } else if (q.strana !== undefined && jeL(vyb)) {
      const l = a.lok![vyb.l];
      if (l.zad) delete l.zad;
      else l.zad = 1;
      audio.sfx('clank', { vol: 0.6 });
      zmena();
      pas.ukaz();
    } else if (q.lven !== undefined && jeL(vyb)) {
      if (nejdeTu(a)) return true;
      const r = odpojLok(a, vyb.l, D.novaIdA());
      if (r) return (ui.toast(r, 'train', -1), true);
      vyb = 'hlavni';
      audio.sfx('clank');
      audio.sfx('steam', { vol: 0.5 });
      zmena(true);
    } else if (q.celo1 !== undefined && jeL(vyb)) {
      if (nejdeTu(a)) return true;
      const n = { ...a, t: a.lok![vyb.l].t } as Auto,
        c = cenaVymeny(a, n.t);
      if (O.prelozeno(a, O.kapacita(n))) return (ui.toast('Náklad by se na něj nevešel', 'crate', -1), true);
      if (c && !O.zaplatim(c).jde) return (ui.toast(O.maloPenez(), 'train', -1), true);
      const r = doCela(a, vyb.l);
      if (r) return (ui.toast(r, 'train', -1), true);
      if (c) sDluhem(ui, () => O.plat(c));
      vyb = 'hlavni';
      audio.sfx('clank');
      audio.sfx('steam', { vol: 0.5 });
      pas.naCelo();
      zmena(true);
    } else if (q.odstav !== undefined && jeV(vyb)) {
      const i = vyb.v;
      if (drzi(i) || nejdeTu(a)) return true;
      const n = vylozPred(a, i);
      if (n) return (ui.toast(`Napřed vylož ${mn(n, 'bednu', 'bedny', 'beden')}`, 'crate', -1), true);
      if (naVlaku() && a.vag!.length === 1) return (ui.toast('Napřed vystup', 'train', -1), true);
      const cs = VAG[a.vag![i]].cs;
      vKusech(() => posunNavrh(Q, odstav(a, i)));
      ptam = '';
      vyb = 'hlavni';
      audio.sfx('clank');
      ui.toast(cs + ' stojí na nádraží', 'kolej', 1);
      zmena(true);
    } else if (q.odprodej !== undefined && zk?.d === 'odst') {
      const o = odst(zk.id);
      if (!o || nejdeProdatOdst(o)) return true;
      if (ptam !== 'o') {
        ptam = 'o';
        klik();
        kresli();
        return true;
      }
      prodejOdstaveny(o);
      zk = null;
      ptam = '';
      audio.sfx('trade');
      zmena();
    } else if (q.sesu !== undefined) {
      if (!ulozSestavu(a)) return true;
      audio.sfx('clank', { vol: 0.5 });
      G.save();
      kresli();
    } else if (q.sesx !== undefined) {
      sestavy().splice(+q.sesx, 1);
      klik();
      G.save();
      kresli();
    } else if (q.ses !== undefined) {
      if (nejdeTu(a)) return true;
      let ok = false;
      vKusech(() => (ok = postavSestavu(a, sestavy()[+q.ses!] || [])));
      if (!ok) return true;
      Q.nat = {};
      vyb = 'hlavni';
      // vagon, který si hráč prohlížel, mohl zrovna odjet s vlakem: pořadí v seznamu by teď ukazovalo na jiný
      zk = null;
      ptam = '';
      audio.sfx('clank');
      audio.sfx('steam', { vol: 0.5 });
      ui.toast('Souprava je přestavěná', 'train', 1);
      zmena(true);
    } else if (q.ven !== undefined && jeV(vyb)) {
      const i = vyb.v,
        V = a.vag || [];
      if (drzi(i) || nejdeTu(a)) return true;
      if (ptam !== 'v' + i) {
        ptam = 'v' + i;
        klik();
        kresli();
        return true;
      }
      // náklad se do kratšího vlaku musí vejít
      if (O.prelozeno(bezVagonu(a, i))) return (ui.toast('Náklad by se do zbytku nevešel', 'crate', -1), true);
      if (naVlaku() && V.length === 1) return (ui.toast('Napřed vystup', 'train', -1), true);
      O.vyplat(vykupVagonu(V[i]));
      vKusech(() => posunNavrh(Q, odpoj(a, i)));
      ptam = '';
      vyb = 'hlavni';
      audio.sfx('trade');
      zmena(true);
    } else if (q.mluv) {
      const x = S.parta.find(p => p.id === q.mluv);
      if (x) druhOkno(ui, x, undefined, () => vagony(ui, a, 'posadka', zpet));
    } else if (q.domu) {
      const x = S.parta.find(p => p.id === q.domu);
      if (!x) return true;
      if (ptam !== 'd' + x.id) {
        ptam = 'd' + x.id;
        klik();
        kresli();
        return true;
      }
      ptam = '';
      if (!domu(G as any, x)) return true;
      audio.sfx('door', { vol: 0.5 });
      ui.toast(x.vyp === 'cesta' ? `${x.name} místo uvolní a vystoupí ve svém městě` : `${x.name} jde domů`, 'home');
      zmena(false, false);
    } else if (q.vzit) {
      const x = S.cities[domov()]?.crew.find(p => p.id === q.vzit);
      if (!x) return true;
      const ne = procNejde(G, x);
      if (ne || !vem(x)) return (ui.toast(ne.replace(/\.$/, '') || 'Teď to nejde', 'people', -1), true);
      ptam = '';
      audio.sfx('door', { vol: 0.5 });
      G.oblecParty();
      zmena(false, false);
    } else if (q.opr !== undefined) {
      const r = D.opravAuto(G, a);
      if (r !== 'ok') return (ui.toast(r, 'wrench', -1), true);
      audio.sfx('svar');
      const zb = D.cenaOprav(a);
      ui.toast(zb ? `Opraveno, na zbytek chybí ${mn(zb, 'součástka', 'součástky', 'součástek')}` : 'Opraveno', 'wrench', 1);
      zmena();
    } else if (q.prodej !== undefined) {
      if (nejdeProdat(a) || naVlaku() || nejdeTu(a)) return true;
      if (ptam !== 'vlak') {
        ptam = 'vlak';
        klik();
        kresli();
        return true;
      }
      if (!D.prodejAuto(a)) return true;
      audio.sfx('trade');
      ui.toast('Prodáno', 'coin', 1);
      ui.hud();
      (G as any).vozySem?.();
      G.save();
      if (zpet) (ui.close(), zpet[1]());
      else ui.close();
    } else return false;
    return true;
  };
  kresli();
  N.drz(e);
  if (zpet) ui.zpatky(...zpet);
  e.addEventListener('change', ev => {
    const i = ev.target as HTMLInputElement;
    if (!i.closest('.jmv')) return;
    a.jm = i.value.replace(/[<>&"]/g, '').trim() || undefined;
    G.save();
    poKliku(() => zmena(false, false));
  });
  // jméno je hned při psaní vidět tak, jak bude na boku; Enter ho potvrdí, Escape vrátí to předchozí a okno zůstane otevřené
  e.addEventListener('input', ev => {
    const az = (ev.target as HTMLElement).closest('.jmv') && e.querySelector('.az');
    if (az) az.textContent = azbuka((ev.target as HTMLInputElement).value.replace(/[<>&"]/g, '').trim());
  });
  e.addEventListener('keydown', ev => {
    const i = ev.target as HTMLInputElement;
    if (i.tagName === 'INPUT') klavPole(ev, i);
  });
  // dlouhý vlak se posouvá i obyčejným kolečkem
  e.addEventListener(
    'wheel',
    ev => {
      const R = (ev.target as HTMLElement).closest('.vps');
      if (!R || R.scrollWidth <= R.clientWidth || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
      R.scrollLeft += ev.deltaY;
      ev.preventDefault();
    },
    { passive: false }
  );
  // vagon se dá chytit myší a pustit jinam
  const nadC = (ev: DragEvent) => (ev.target as HTMLElement).closest<HTMLElement>('[data-od]');
  e.addEventListener('dragstart', ev => {
    const c = nadC(ev);
    if (!c) return ev.preventDefault();
    tahnu = +c.dataset.od!;
    c.classList.add('tah');
    ev.dataTransfer!.effectAllowed = 'move';
  });
  e.addEventListener('dragover', ev => {
    const c = nadC(ev);
    if (tahnu < 0) return;
    ev.preventDefault();
    const R = e.querySelector('.vps')!,
      b = R.getBoundingClientRect();
    if (ev.clientX > b.right - 60) R.scrollLeft += 14;
    else if (ev.clientX < b.left + 60) R.scrollLeft -= 14;
    for (const q of e.querySelectorAll('.vz1.cil')) if (q !== c) q.classList.remove('cil');
    if (c && +c.dataset.od! !== tahnu) c.classList.add('cil');
  });
  e.addEventListener('drop', ev => {
    const c = nadC(ev);
    ev.preventDefault();
    const z = tahnu;
    tahnu = -1;
    if (c && z >= 0 && +c.dataset.od! !== z) posun(z, +c.dataset.od!);
    else kresli();
  });
  e.addEventListener('dragend', () => {
    if (tahnu < 0) return;
    tahnu = -1;
    kresli();
  });
  e.addEventListener('click', ev => {
    const cil = ev.target as HTMLElement,
      b = cil.closest('button') as HTMLButtonElement | null,
      q = b?.dataset,
      nh = cil.closest<HTMLElement>('[data-nh]')?.dataset.nh;
    if (zal === 'naklad' && N.klik(ev)) return;
    if (!b && nh) {
      Q.n = +nh;
      if (Q.slot === 'pistala') audio.sfx(('pistala' + nh) as 'pistala1', { vol: 0.35 });
      else klik();
      return kresli();
    }
    if (!b || !q || b.disabled) return;
    if (q.nast !== undefined) {
      ui.close();
      return void nastup(G, a);
    }
    if (q.jet !== undefined) return ui.map('zeme', a.dal?.kam, undefined, a.id);
    if (q.mapa) return ui.map('zeme', q.mapa);
    if (!tuning(q)) souprava(q);
  });
}
