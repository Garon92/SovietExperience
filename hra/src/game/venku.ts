// POZOR, PROZRAZUJE: co jde dělat s věcmi venku: nabrat vodu, sklidit záhon, vylézt na věž, zvednout telefon. Každá se po čase obnoví.
import { spech } from './plizeni';
import type { Hra } from './base';
import { E_NONE, E_OPEN, type P2 } from '../world/level';
import type { Estate, Prop, Prop as Put } from '../world/estate';
import {
  S,
  add,
  mk,
  has,
  spend,
  take,
  it,
  clamp,
  dayN,
  hour,
  stat,
  stranka,
  temp,
  obdobi,
  um,
  maxHp,
  mod,
  cityS,
  sviti,
  jeZam,
  radsiNe,
  proNedam,
  kPraci,
  zRuky,
  zaplat
} from '../core/state';
import { KOPANI, NA_HALDE, Lozisko } from '../data/vyroba';
import { PROPS } from '../world/props';
import type { Bld } from '../world/panelak';
import { R } from '../core/rng';
import { misto } from '../data/mista';
import { mn } from '../core/rod';
import { dojdiK, znamDum } from './misto';
import { dejUc, zrusUc } from './ucinky';
import { cvic } from './vyvoj';
import { hod as kostka } from '../core/stesti';
import { audio, Sfx } from '../audio/audio';
import { zapis } from './denik';
import { vyber, povest } from './rezie';
import { objevU } from './cestuj';
import { konecVeci, zmenKonec } from './slidy';
import { radkyDaru } from './dary';
import { jeSnih, SEZ, sezona } from '../world/sezona';
import { odkud, studio } from './vysilani';
import { nalezU } from './obdobi';
import { vejde, vejdeLehce } from './obchod';
import { klicVenku } from './mojeulice';
import { naUliciBy, vylezyDole } from './podzemi';
import { JDOU } from '../world/hodiny';
import { odpracuj } from './prace';
import { jeVidet, souper, ukaz, vystup } from './odpocinek';
import { potesil, tanecnik } from './krok';
import { jeLed } from '../world/props-dvory';
import { obytny } from '../world/domy';
import { naVlaku } from './souprava';
import { spoluhraci } from './karty';
import { moznostiDruh, odpovezDruh } from './druh';
import { jezdiTu, kdeStavi, procNejede, staviTu } from './linka';
import { chceRetez } from './retez';
/** Zkouška: šance 0–1. */
const hod = (p: number, k: string) => kostka(Math.round(p * 100), k).ok;
type Vysl = {
  /** domy, které hráč shora viděl poprvé */ domy?: Bld[];
  t?: string;
  dej?: [string, number][];
  q?: number;
  xp?: number;
  hp?: number;
  food?: number;
  water?: number;
  nrg?: number;
  warm?: number;
  min?: number;
};
interface VecV {
  cs: string;
  ic: string;
  /** vysvětlivka po najetí */ t: string;
  /** co z toho hráč doopravdy bude mít právě tady: řádky pod vysvětlivkou */ vic?: (p: Put) => [string, string, number?][];
  /** kolik minut to trvá */ min: number;
  /** za kolik dní to jde znovu; 0 = jen jednou */ dny: number;
  /** co se řekne během práce */ dela?: string;
  /** proč to teď nejde */ ne?: (G: Hra, p: Put) => string;
  /** co by to stálo cizího: první klik to řekne, teprve druhý to udělá */ varuj?: (G: Hra, p: Put) => string;
  /** proč se napoprvé jen zeptá, do vysvětlivky */ varujT?: string;
  /** kdy má smysl to vůbec nabízet */ kdy?: (G: Hra, p: Put) => boolean;
  /** po práci věc z ulice zmizí; ze stromu zůstane pařez */ pryc?: boolean | 'parez';
  /** nabídne se, až když u toho hráč stojí (stromů je plná ulice) */ dosah?: number;
  /** kolik to zabere právě teď, když to není pořád stejně */ trva?: () => number;
  f: (G: Hra, p: Put) => Vysl | void;
  /** v jiném stavu se s věcí dělá něco jiného */ jinak?: (p: Put) => VecV | undefined;
  /** co z toho padne pokaždé: podle toho úkol pošle hráče k nejbližšímu místu */ da?: string[];
  /** co z toho padne jen někdy: zápisník to neslibuje */ mozna?: string[];
  /** jen otevře okno: netrvá to a nejde to vyčerpat */ hned?: (G: Hra, i: number) => void;
  /** leze se nahoru: kamera jde s hráčem a z vršku ukáže město */ leze?: boolean;
  /** zraje na záhonu nebo na stromě: po sklizni je prázdný a jde sklidit celá řada */ pole?: 1;
}
/** Co se s věcí dá dělat právě teď. */
const JEN_PAMATKA = new Set(['antena_talir', 'stupen_rakety', 'klady', 'pomnik_tank', 'pomnik_raketa', 'pneu']);
export const delat = (p: Put): VecV | undefined => {
  // památka z cest se nerozebírá ani nečte jako pomník: ta má svůj vlastní příběh
  if ((p as Prop).dar && JEN_PAMATKA.has(p.k)) return undefined;
  // bouda, od které dětem utekl pes: jde o jejich psa, ne o nového pro hráče
  if (p.k === 'psi_bouda' && (p as Prop).sl) {
    const o = konecVeci(p as Prop);
    return o && !o.stav ? jejichPes : undefined;
  }
  // věc z příběhu se nedá vybrat ještě jednou mimo něj; posadit se, zapálit svíčku a ohřát se jde
  if ((p as Prop).sl && VENKU_D[p.k]?.da) return undefined;
  const d = p.sez ? sezonni(p) : VENKU_D[p.k]?.jinak?.(p) || VENKU_D[p.k];
  // co se vrací po dnech, to na výstavě neteče: je to exponát
  return p.expo && d?.dny && d.da ? exponat : d;
};
/** Kolik minut to teď zabere. Totéž číslo ukazuje bublina i odečte práce. */
export const trvaV = (d: VecV) => d.trva?.() ?? d.min;
/** Co ve městě nechalo roční období: jde to jednou a příští týden už to tu není. */
function sezonni(p: Put): VecV | undefined {
  const n = nalezU(p);
  return (
    n && {
      cs: n.cs,
      ic: n.ic,
      t: n.t,
      min: n.min,
      dny: 0,
      dela: n.dela,
      pryc: n.pryc,
      da: n.dej.map(q => q[0]),
      f: () => {
        const dej = n.dej.map(([i, a, b]) => [i, R.int(a, b)] as [string, number]);
        // jednou za čas i něco, kvůli čemu stojí za to je hledat
        if (n.vz && R.ch(0.34)) dej.push([R.pick(n.vz), 1]);
        stat('sezonni');
        return { t: n.po, dej, xp: 16, food: n.food, water: n.water, warm: n.warm, nrg: n.nrg };
      }
    }
  );
}
/** Ohřát se jde jen tomu, komu je zima. */
const jeZima = () => S.warm < 97;
/**
 * Čím se rozdělá oheň: napřed tím, co je hráčovo a nezamkl si to, potom zamčeným, a zásilkou pro zákazníka až nakonec a jen vědomě.
 * Stejně se ptá nápověda, kontrola před prací i odečet.
 */
export function naOhen(L = S.inv): { i: string; cizi: boolean } | null {
  const P = ['drevo', 'uhli'],
    i = P.find(i => Math.min(zRuky([L], i), kPraci(L, i)) > 0) || P.find(i => kPraci(L, i) > 0),
    c = i ? '' : P.find(i => has(L, i));
  return i ? { i, cizi: false } : c ? { i: c, cizi: true } : null;
}
/** Vyhaslé ohniště: poleno a zápalka, a je kolem čeho sedět. */
const ROZDELAT: VecV = {
  cs: 'Rozdělat oheň',
  ic: 'fire',
  t: 'Stačí dřevo nebo uhlí.',
  min: 20,
  dny: 0.02,
  dela: 'Rozdělávám oheň',
  kdy: (_, p) => !p.on && (!!p.zhasle || jeZima()),
  // komu zima není, tomu se to připomene, až když u sudu stojí: může si chtít vařit
  jinak: p => (p.on || p.zhasle || jeZima() ? undefined : ROZDELAT_VARIT),
  ne: () => (naOhen() ? '' : 'Chce to dřevo nebo uhlí'),
  vic: () => {
    const q = naOhen();
    return q ? [[q.cizi ? 'spálí se zásilka' : 'spálí se', it(q.i).cs.toLowerCase() + ' 1×', q.cizi ? -1 : 0]] : [];
  },
  varuj: () => {
    const q = naOhen();
    return q?.cizi ? `Máš jen ${it(q.i).cs.toLowerCase()}, které vezeš zákazníkovi. Klikni znovu a spálí se` : '';
  },
  f: (G, p) => {
    spend([S.inv], naOhen()?.i || 'drevo', 1);
    audio.sfx('zapalka');
    setTimeout(() => audio.sfx('ohen', { vol: 0.7 }), 500);
    G.rozdelejOhen(p);
    return { warm: 40, xp: 4 };
  }
};
const ROZDELAT_VARIT: VecV = {
  ...ROZDELAT,
  t: 'Stačí dřevo nebo uhlí. Dá se na něm vařit.',
  dosah: 2.4,
  kdy: () => has(S.inv, 'drevo') + has(S.inv, 'uhli') > 0
};
/** Pouliční hodiny ve městě; seznam se hledá jen jednou. */
const HODINY = new WeakMap<Estate, { n: number; L: [number, Prop][] }>();
/** Natažené hodiny jdou týden, pak se zastaví tam, kde zrovna jsou. Ulice podle zápisu města. */
export function hodinyUlice(G: Hra) {
  const E = G.city,
    c = cityS();
  let h = HODINY.get(E);
  if (h?.n !== E.props.length)
    HODINY.set(E, (h = { n: E.props.length, L: E.props.flatMap((p, i) => (p.k === 'hodiny_ulice' ? [[i, p]] : [])) as [number, Prop][] }));
  if (!h.L.length) return;
  for (const [i, p] of h.L) {
    const doKdy = c.venku?.[klicVenku(E, i, p)];
    p.txt = doKdy === undefined ? undefined : doKdy > S.t ? JDOU : String(Math.floor(doKdy) % 720);
  }
  G.view.jdouHodiny(
    h.L.map(q => q[1]),
    S.t
  );
}
/** Co na záhonech, keřích a stromech roste; seznam se hledá jen jednou. */
const UROZENO = new WeakMap<Estate, { n: number; L: [number, Prop][] }>();
/** Sklizený záhon je prázdný, dokud na něm nedoroste další. Podle zápisu města; vrátí, jestli se něco změnilo. */
export function urodaUlice(G: Hra) {
  const E = G.city,
    c = cityS();
  let h = UROZENO.get(E);
  if (h?.n !== E.props.length)
    UROZENO.set(E, (h = { n: E.props.length, L: E.props.flatMap((p, i) => (VENKU_D[p.k]?.pole && !p.expo ? [[i, p]] : [])) as [number, Prop][] }));
  const jine: Prop[] = [];
  for (const [i, p] of h.L) {
    const skl = (c.venku?.[klicVenku(E, i, p)] ?? 0) > S.t;
    if (skl !== !!p.skl) ((p.skl = skl), jine.push(p));
  }
  if (jine.length) G.view.prekresli(jine);
}
/** Vlastní vysílač: z cizího talíře se berou elektronky, do svého se mluví. */
const VYSILAT: VecV = { cs: 'Vysílat', ic: 'vysilac', t: 'Odsud tě slyší celý Svaz.', min: 0, dny: 0, hned: studio, f: () => {} };
/** Porce ze zásob, které se dají prostřít: od nejlevnější, bez zamčených. */
const porceNaStul = () =>
  [S.inv, S.store]
    .flatMap(l => l.filter(s => !!it(s).food && !jeZam(s) && !radsiNe(s)).map(s => [l, s] as const))
    .sort((a, b) => it(a[1]).val - it(b[1]).val);
/** Vlastní stůl před domem, dokud v domě nikdo nebydlí: jí se, co hráč sám přinese. */
const prostritSi = (): VecV => ({
  cs: 'Prostřít si',
  ic: 'pot',
  t: 'Sníš dvě porce ze zásob. Až v domě budou sousedi, přinese každý něco.',
  min: 40,
  dny: 1,
  dela: 'Jím venku',
  ne: () => (porceNaStul().reduce((a, [, s]) => a + s.n, 0) < 2 ? 'Chce to dvě porce jídla' : ''),
  f: () => {
    let n = 2;
    for (const [l, s] of porceNaStul()) {
      const m = Math.min(n, s.n);
      if (m <= 0) break;
      take(l, s, m);
      n -= m;
    }
    return { t: 'Venku chutná líp', food: 45, water: 30, warm: 20, xp: 5 };
  }
});
/** Rozhlédne se dalekohledem: odkryje okolí a na hodinu je vidět dál. */
export function rozhledniSe(G: Hra) {
  G.view.reveal(G.me.x, G.me.z, 46);
  G.packSeen();
  G.rozhled = S.t + 60;
  G.look2();
}
const hostitel = (G: Hra) => G.units.some(u => u.npc && u.st !== 'mrtvy' && u.dist(G.me) < 14);
/** Rostliny a včely spí: v zimě všude, na severu i na jaře a na podzim, dokud leží sníh. */
const zima = () => sezona(cityS()?.kraj || 'sever', obdobi()).rost === 0,
  /** venku mrzne voda */ mrzne = (od = -2) => temp() < od,
  leto = () => obdobi() === 2,
  podzim = () => obdobi() === 3,
  kraj = () => cityS()?.kraj || '',
  rodak = () => S.rod === kraj(),
  ma = (i: string) => has(S.inv, i) > 0 || Object.values(S.eq).some(s => s?.i === i),
  sekera = () => ma('sekera');
/** Úroda: kdy co zraje. */
const uroda = (cs: string, ic: string, co: [string, number, number][], kdy: number[], t: string): VecV => ({
  cs,
  ic,
  t,
  min: 18,
  dny: 6,
  pole: 1,
  dela: 'Sklízím',
  da: co.filter(q => q[1]).map(q => q[0]),
  mozna: co.filter(q => !q[1]).map(q => q[0]),
  ne: () => (zima() ? (obdobi() ? 'Pod sněhem tu nic není' : 'V zimě tu nic není') : kdy.includes(obdobi()) ? '' : 'Ještě není zralé'),
  f: () => {
    cvic('var', 16, 'sklizen');
    const k = 1 + S.dov.var / 90;
    return { dej: co.map(([i, a, b]) => [i, Math.round(R.int(a, b) * k)] as [string, number]).filter(q => q[1] > 0), xp: 6 };
  }
});
/** Ve skleníku v létě zrají rajčata. Domů se nedonesou, ale chuť z nich zůstane. */
const sRajcetem = (v: VecV): VecV => ({
  ...v,
  f: (G, p) => {
    const o = v.f(G, p) || {};
    return obdobi() === 2 ? { ...o, t: 'A jedno rajče rovnou na místě. Ještě teplé od slunce', food: 4 } : o;
  }
});
const rozhled = (cs: string, r: number): VecV => ({
  cs,
  ic: 'rozhled',
  t: 'Shora uvidíš půl města. Nesmíš se dívat dolů.',
  min: 14,
  dny: 0,
  dela: 'Lezu nahoru',
  leze: true,
  ne: () => (S.nrg < 14 ? 'Na to nemáš sílu' : ''),
  f: (G, p) => {
    S.nrg = clamp(S.nrg - 9, 0, 100);
    if (!hod(0.72 + S.a.mrs * 0.035 + (stranka('vysky') ? -0.25 : 0), 'pad')) return { t: 'Uklouzla ti ruka', q: -1, hp: -Math.round(6 + r / 6) };
    // počítá se jen to, co na plánu města opravdu přibylo
    const znal = new Set(G.city.blds.filter(b => znamDum(G, b)));
    G.view.reveal(p.x, p.z, r);
    G.packSeen();
    const domy = G.city.blds.filter(b => znamDum(G, b) && !znal.has(b)),
      n = domy.length,
      nov = objevU(S.city, r > 60 ? 2 : 1);
    if (nov.length) G.ui.toast('V dálce: ' + nov.map(m => m.cs).join(', '), 'map', 1);
    cvic('tic', 20, 'vez');
    return {
      t: n ? `Na plánu ${n > 1 && n < 5 ? 'přibyly' : 'přibyl' + (n > 4 ? 'o' : '')} ${mn(n, 'dům', 'domy', 'domů')}` : 'Okolí už znáš',
      xp: n ? 18 : 6,
      domy
    };
  }
});
/** Vystavený stroj na výstavišti. */
const exponat: VecV = {
  cs: 'Prohlédnout si',
  ic: 'eye',
  t: 'Vystavený kus. Nikdy z něj nic neteklo.',
  min: 4,
  dny: 0,
  dela: 'Stojím a dívám se',
  f: () => ({ t: 'Každý šroub leštili ručně', xp: 8 })
};
const pocta = (cs: string, t: string): VecV => ({
  cs,
  ic: 'socha',
  t,
  min: 4,
  dny: 0,
  dela: 'Stojím a dívám se',
  f: () => {
    zrusUc('svedomi');
    povest('k', 1);
    zapis('star', cs + ', ' + (misto(S.city)?.cs || ''));
    return { t: 'Někdo tu nechal čerstvé květiny', xp: 14 };
  }
});
/** Socha z ledu: nic se z ní nebere, jen se u ní chvíli stojí. */
const socha0 = (t: string, po: string): VecV => ({
  cs: 'Postát u sochy',
  ic: 'socha',
  t,
  min: 5,
  dny: 2,
  dela: 'Stojím a dívám se',
  f: () => {
    zrusUc('svedomi');
    return { t: po, q: 0, xp: 10 };
  }
});
/** Co na zdi hledaných visí. */
const HLEDA = [
  'Nina, 9 let. Zelená čepice. Čekáme pořád',
  'Bratr Pavel. Slyší jen na levé ucho',
  'Mámo, jsme u tety. Klíč je tam, kde vždycky',
  'Hledám kohokoliv ze směny C',
  'Osmnáct let. Hrála na housle. Neumím to napsat líp',
  'Táta nosil hodinky na pravé ruce',
  'Hledám psa. Vím, jak to zní',
  'Našla se. Lístek nechávám, ať vidíte, že to jde'
];
const houpani = (cs: string): VecV => ({
  cs,
  ic: 'houpacka',
  t: 'Na chvíli zapomeneš, kde jsi.',
  min: 8,
  dny: 1,
  dela: 'Vrže to jako tenkrát',
  f: () => {
    audio.sfx('squeak');
    dejUc('odvaha', 240);
    return { t: 'Na chvíli ti je zase osm', nrg: 3 };
  }
});
/** Sušák z cest stojí před domem: ryby na něm jsou hráčovy. */
const mujSusak: VecV = {
  cs: 'Vzít si rybu',
  ic: 'ryby',
  t: 'Tvůj sušák. Vezmi si, kdykoliv na něm něco visí.',
  vic: p => [
    ['odneseš', 'ryba 2×', 1],
    ...radkyDaru((p as Prop).dar!).map(([a, b, c]) => [a === 'přinese' ? 'a sám nosí domů' : a, b, c] as [string, string, number])
  ],
  min: 5,
  dny: 3,
  da: ['ryba'],
  f: () => ({ dej: [['ryba', 2]], t: 'Suchá, slaná a tvoje' })
};
/** Dětem utekl pes a hráč ho zatím nepřivedl. Zkoušet se to dá každý den, dokud tam bouda stojí. */
const jejichPes: VecV = {
  cs: 'Zapískat na psa',
  ic: 'note',
  t: 'Holčička na něj pořád čeká.',
  vic: () =>
    zRuky([S.inv], 'maso')
      ? [['s masem', 'přiběhne jistě', 1]]
      : [
          ['naděje', '55 %'],
          ['s masem', 'by přiběhl jistě']
        ],
  min: 6,
  dny: 1,
  dela: 'Pískám',
  f: (G, p) => {
    if (!(zRuky([S.inv], 'maso') && zaplat([S.inv], [['maso', 1]])) && !hod(0.55, 'pes')) return { t: 'Nic. Zítra to zkusíte znovu', q: -1 };
    zmenKonec(G, 'doma', (p as Prop).sl);
    audio.sfx('bark');
    povest('m', 9);
    return { t: 'Je zpátky. Holčička ho nechce pustit', xp: 30, nrg: 10 };
  }
};
/** Kolik lahví dešťovky se nachytá: v suchu málo, ať je hráč odkudkoliv. */
const destovky = () => (kraj() === 'asie' ? 1 : kraj() === 'kazach' ? 2 : 3);
/** Studna, kterou hráč opravil: bere se, kolik je potřeba. */
const mojeVoda: VecV = {
  cs: 'Nabrat vodu zadarmo',
  ic: 'studna',
  t: 'Čerpadlo jde díky tobě. Tady vodu na příděl nemáš.',
  min: 8,
  dny: 1,
  dela: 'Nabírám vodu',
  da: ['voda'],
  f: () => ((S.water = clamp(S.water + 70, 0, 100)), { t: 'Stařec nabírá sám. O penězích nechce slyšet', dej: [['voda', 4]] })
};
/** Kolik lahví si odtud hráč odnese. V Asii je voda na příděl, v Kazachstánu jen pro přespolní. */
const priDel = () => kraj() === 'asie' || (kraj() === 'kazach' && !rodak()),
  lahvi = () => (priDel() ? 1 : 3),
  odnes = (n: number): [string, string, number?] => ['odneseš', `voda ${n}×`, 1];
const voda: VecV = {
  cs: 'Nabrat vodu',
  ic: 'studna',
  t: 'Čistá voda. Napiješ se a něco si odneseš.',
  vic: () => [
    odnes(lahvi()),
    ...(priDel() ? [['na příděl', kraj() === 'asie' ? 'víc nedají nikomu' : 'přespolním víc nedají', -1] as [string, string, number]] : [])
  ],
  min: 8,
  dny: 1,
  dela: 'Nabírám vodu',
  da: ['voda'],
  ne: () => (temp() < -14 && !sekera() ? 'Zamrzlá, chce to sekeru' : ''),
  // v mrazu se k ní musí nejdřív prosekat
  trva: () => (temp() < -14 ? 22 : 8),
  f: () => {
    const n = lahvi();
    S.water = clamp(S.water + 25, 0, 100);
    return { t: n === 1 ? 'Víc ti nedají, je na příděl' : 'Studená, až bolí zuby', dej: [['voda', n]] };
  }
};
const nafta = (t: string, n: number, dny: number): VecV => ({
  cs: 'Stočit naftu',
  ic: 'ropa',
  t,
  min: 15,
  dny,
  dela: 'Stáčím naftu',
  da: ['ropa'],
  f: () => ({ dej: [['ropa', n]] })
});
const sila = (k: number) => void (S.nrg = clamp(S.nrg - k, 0, 100));
const unaven = (k: number) => () => (S.nrg < k + 5 ? 'Na to nemáš sílu' : '');
/** Strom: polena a prkna, na ulici po něm zůstane pařez. */
const strom = (n: number): VecV => ({
  cs: 'Pokácet strom',
  ic: 'sekera',
  t: 'Dřevo na kamna i na stavbu. Zůstane po něm pařez.',
  min: 40,
  dny: 0,
  dela: 'Kácím',
  da: ['drevo'],
  dosah: 2.3,
  pryc: 'parez',
  ne: () => (sekera() || ma('pila') ? unaven(10)() : 'Chce to sekeru nebo pilu'),
  f: () => (sila(10), cvic('mec', 10, 'stipani'), { dej: [['drevo', ma('pila') ? n + 1 : n]], xp: 3 })
});
const lavice = (cs: string, dny = () => 0.1): VecV => ({
  cs,
  ic: 'nrg',
  get t() {
    return temp() < 0 ? 'Nohy si odpočinou. V mrazu na to moc času není.' : 'Nohy si odpočinou.';
  },
  min: 20,
  get dny() {
    return dny();
  },
  dela: 'Sedím a koukám',
  kdy: () => S.nrg < 75,
  f: () => ({ nrg: 6, warm: temp() < 2 ? -5 : 0 })
});
const NEJEDE = ['Šest hodin. Nikde nic.', 'Šest. Zase nejel.', 'V jízdním řádu stojí šestá. Na silnici nikdo.'];
/** Kolik minut zbývá do šesté, ranní nebo večerní. */
const doSesti = () => Math.ceil(((18 - (hour() % 12)) % 12 || 12) * 60);
/** Do šesté chybí nejvýš tři čtvrtě hodiny: na tu se čeká, i když nohy nebolí. Kde autobus opravdu staví, tam i tři hodiny. */
const predSestou = (p: Put) => doSesti() <= (staviTu(cityS(), p) ? 180 : cityS().linka ? 90 : 48);
/** Zastávka: kdo na ní vydrží do šesti, ten se aspoň dozví, jak to s autobusem je. */
// chvilka na lavičce nesmí zabrat místo tomu, kdo si pak počká do šesti
const zastavkaV: VecV = Object.assign(
  lavice('Posadit se na zastávce', () => (doSesti() < 200 ? 0.01 : 0.1)),
  { jinak: (p: Put) => (predSestou(p) ? (cityS().linka && !staviTu(cityS(), p) ? STAVI_JINDE : DO_SESTI) : undefined) }
);
/** Město svůj autobus má, ale na téhle zastávce nestaví: čekat tu by bylo marné. */
const STAVI_JINDE: VecV = {
  cs: 'Třináctka staví jinde',
  ic: 'bus',
  t: 'Na téhle zastávce nestaví. Klik tě dovede na tu správnou.',
  min: 0,
  dny: 0,
  hned: G => {
    const z = kdeStavi(G),
      ne = procNejede(G as never);
    // i když nejede, hráče to dovede tam, kde se silnice dá uvolnit, ale napřed se dozví proč
    if (ne || !z) G.ui.toast(ne || 'Teď nejezdí', 'bus', -1);
    if (z) dojdiK(G, [Math.floor(z[0]), Math.floor(z[1])]);
  },
  f: () => {}
};
const DO_SESTI: VecV = {
  cs: 'Počkat do šesti',
  ic: 'clock',
  t: 'V jízdním řádu stojí šestá.',
  min: 20,
  trva: doSesti,
  dny: 0.1,
  // linka tu je, ale dnes nemá kudy jet: to se ví předem, ne až po hodině čekání
  varuj: G => (cityS().linka ? procNejede(G as never) : ''),
  varujT: 'Třináctka teď nemá kudy jet.',
  dela: 'Čekám na autobus',
  f: G => ({
    nrg: 6,
    warm: temp() < 2 ? -5 : 0,
    ...(jezdiTu(G as never) ? { t: 'Na konci ulice se objevila světla. Jede.' } : { t: R.pick(NEJEDE), q: 0 })
  })
};
const trubky: VecV = {
  cs: 'Ohřát se u trubky',
  ic: 'warm',
  t: 'Teplárna jede a trubky pálí i přes rukavice.',
  min: 20,
  dny: 0.04,
  kdy: () => sviti() && temp() < 8 && jeZima(),
  f: () => ({ warm: 34 })
};
const automat = (cs: string, t: string): VecV => ({
  cs,
  ic: 'cup',
  t,
  min: 2,
  dny: 1,
  ne: (_, p) => (p.on === false ? 'Nejde do toho proud' : mrzne() ? 'Voda v něm zamrzla' : ''),
  f: () => (R.ch(0.72) ? { t: 'Bublinky! Opravdové bublinky', water: 22, nrg: 4 } : { t: 'Zabručel a nedal nic', q: -1 })
});
const STROMY: Put['k'][] = ['smrk', 'borovice', 'topol', 'briza', 'vrba', 'cypris', 'saxaul', 'palma_venku'];
/** Co je u té věci slyšet, než se to stane. */
const ZVUKY: Record<string, [Sfx, { vol?: number }?]> = {
  studna: ['splouch'],
  kolonka: ['splouch'],
  pumpa: ['squeak'],
  kasna: ['splouch', { vol: 0.6 }],
  automat_voda: ['mince'],
  kvas: ['mince'],
  drevnik: ['pila', { vol: 0.7 }],
  ...Object.fromEntries([...STROMY, 'klady'].map(k => [k, ['pila', { vol: 0.8 }]])),
  hromada_uhli: ['dig', { vol: 0.6 }],
  piskoviste: ['dig', { vol: 0.5 }],
  kurnik: ['kohout', { vol: 0.5 }],
  hrob: ['zapalka'],
  ohniste: ['ohen', { vol: 0.6 }],
  kadibudka: ['skrip'],
  plakatovaci_sloup: ['paper'],
  stul_hostina: ['harmonika', { vol: 0.6 }],
  jerab: ['skrip', { vol: 0.8 }],
  jerab_vez: ['skrip', { vol: 0.8 }],
  ruske_kolo: ['skrip', { vol: 0.8 }]
};
const telefon: VecV = {
  cs: 'Zvednout sluchátko',
  ic: 'telefon',
  t: 'Dráty vedou nikam. Občas přesto někdo zavolá.',
  min: 2,
  dny: 1,
  f: (G, p) => {
    const c = cityS(),
      zvoni = (c.met.zvoni || 0) > S.t;
    delete c.met.zvoni;
    if (!zvoni && !R.ch(0.3)) return { t: 'Jen dlouhý tón' };
    // ve vestibulu metra může zavolat kdokoli, jen se tam kvůli tomu nezačne bít
    const v = vyber(G, 'mesto', G.floor ? { mirne: true } : {});
    if (!v) return { t: 'Někdo dýchá a zavěsí' };
    // dokud hovor nezačne, je zapsaný: zavřená hra ho nepoloží
    c.met.hovor = 1;
    setTimeout(() => {
      // město se mezitím načetlo znovu a telefon už zase zvoní, nebo hráč odjel
      if (cityS() !== c || !c.met.hovor) return;
      delete c.met.hovor;
      if (G.mode === 'volno' && !G.lock) return void G.ui.situace(v, 'mesto');
      // vpadl do toho boj: hovor se neztratí, sluchátko jde pak zvednout znovu
      zavolaZnovu(G, p);
    }, 500);
    return { t: 'Někdo tam je' };
  }
};
/** Telefon zase čeká a na druhém konci někdo je. */
function zavolaZnovu(G: Hra, p: Put) {
  const i = G.city.props.indexOf(p as Prop);
  if (i >= 0) delete (cityS().venku ||= {})[klicVenku(G.city, i, p as Prop)];
  cityS().met.zvoni = S.t + 720;
}
/** Do verze 2.2.1 boj hovor přerušil a telefon zůstal němý. Kdo má takový ve městě, tomu jednou zavolá znovu. */
export function vratTelefon(G: Hra) {
  // hráč zvedl sluchátko a hra skončila dřív, než se druhý konec ozval
  const m = cityS()?.met;
  if (m?.hovor) {
    delete m.hovor;
    m.zvoni = S.t + 720;
  }
  if (S.stats.telefon221) return;
  S.stats.telefon221 = 1;
  G.city.props.forEach((p, i) => delat(p) === telefon && hotovo(G, i, p) > S.t && zavolaZnovu(G, p));
}
/** Tlampač hraje z městské sítě: stejná podmínka, podle které je slyšet. */
export const naSiti = (p: { on?: boolean }) => sviti() && p.on !== false;
const NA_SITI: VecV = {
  cs: 'Přidat hlasitost',
  ic: 'tlampac',
  t: 'Je na městské síti, baterii nechce. Lidem je pak veseleji.',
  min: 4,
  dny: 1,
  f: () => (dejUc('hudba', 720), audio.sfx('radio'), { t: 'Hraje to po celé ulici', xp: 6 })
};
/** Tlampač na baterii hraje půl dne, i když město nesvítí. */
function hrajDo(G: Hra, p: Put, t: number) {
  const m = cityS().met;
  m.hraje = t;
  m.hrajeKde = G.city.props.indexOf(p as Prop);
}
export const hrajeZBaterie = (i: number) => {
  const m = cityS()?.met;
  return !!m && (m.hraje || 0) > S.t && m.hrajeKde === i;
};
export const VENKU_D: Record<string, VecV> = {
  studna: { ...voda, jinak: () => (S.studny?.includes(S.city) ? mojeVoda : undefined) },
  sut: {
    cs: 'Rozhrabat suť',
    ic: 'lopata',
    t: 'Mezi střepy jsou i celé cihly.',
    min: 14,
    dny: 0,
    dela: 'Vybírám cihly',
    da: ['cihly'],
    pryc: true,
    ne: unaven(3),
    f: () => (
      sila(3),
      {
        dej: [
          ['cihly', 3],
          ...(R.ch(0.3)
            ? [
                R.pick([
                  ['srot', 2],
                  ['drevo', 1],
                  ['hrebiky', 2],
                  ['drat', 1]
                ]) as [string, number]
              ]
            : [])
        ],
        xp: 2
      }
    )
  },
  sut_velka: {
    cs: 'Rozhrabat sutiny',
    ic: 'lopata',
    t: 'Tady stál dům. Cihel je v něm ještě dost.',
    min: 30,
    dny: 1,
    dela: 'Odvaluju kusy zdí',
    da: ['cihly'],
    ne: unaven(7),
    f: () => (
      sila(7),
      {
        dej: [
          ['cihly', 5],
          ...(R.ch(0.4)
            ? [
                R.pick([
                  ['srot', 4],
                  ['prkna', 2],
                  ['drat', 2],
                  ['trubka', 1]
                ]) as [string, number]
              ]
            : []),
          ...(R.ch(0.12) ? [[R.pick(['hodinky', 'kniha', 'fotak', 'matrjoska', 'kompot', 'deska']), 1] as [string, number]] : [])
        ],
        xp: 4
      }
    )
  },
  klady: {
    cs: 'Nařezat klády',
    ic: 'wood',
    t: 'Na kládu stačí sekera nebo pila. Na celou hromadu by nestačila zima.',
    min: 30,
    dny: 2,
    dela: 'Řežu dřevo',
    da: ['drevo'],
    ne: () => (sekera() || ma('pila') ? unaven(8)() : 'Chce to sekeru nebo pilu'),
    f: () => (sila(8), cvic('mec', 10, 'stipani'), { dej: [['drevo', 4]] })
  },
  sudy_voda: {
    ...voda,
    ic: 'vedro',
    t: 'Dešťovka ze střechy. Někdo ji sem chytá pravidelně.',
    dny: 2,
    vic: () => [odnes(destovky())],
    ne: () => (mrzne(-4) && !sekera() ? 'Zamrzlá, chce to sekeru' : ''),
    f: () => (
      (S.water = clamp(S.water + 25, 0, 100)),
      { t: destovky() < 3 ? 'Víc se od minula nenachytalo' : 'Měkká a chutná po plechu', dej: [['voda', destovky()]] }
    )
  },
  ledove_bloky: {
    cs: 'Nasekat led',
    ic: 'water',
    t: 'Tady se voda neváží ze studny, seká se z řeky.',
    min: 12,
    dny: 1,
    dela: 'Sekám led',
    da: ['voda'],
    ne: () => (sekera() || ma('krumpac') || ma('lopatka') ? '' : 'Chce to sekeru nebo krumpáč'),
    f: () => ({ dej: [['voda', 4]] }),
    jinak: p =>
      p.txt === 'netaje' || jeSnih() || SEZ.mrzne
        ? undefined
        : {
            cs: 'Nabrat vodu z ledu',
            ic: 'water',
            t: 'Zimní led pod pilinami taje celé léto a kape do vany.',
            min: 5,
            dny: 1,
            dela: 'Nabírám vodu',
            da: ['voda'],
            f: () => ({ dej: [['voda', 4]] })
          }
  },
  sudy_ropy: nafta('Čerstvě z vrtu. Páchne a hoří.', 3, 3),
  cisterna: nafta('Na dně nádrže vždycky něco zbude.', 3, 4),
  vagon_cisterna: nafta('Ventil je zarezlý, ale povolí.', 5, 5),
  susak_ryb: {
    cs: 'Sundat rybu ze sušáku',
    ic: 'ryby',
    t: 'Suší se tu za každého počasí. Patří někomu odvedle.',
    min: 5,
    dny: 3,
    vic: () => [['odneseš', 'ryba 2×', 1], rodak() ? ['krajan', 'vyčítat ti je nikdo nebude', 1] : ['jsou cizí', 'pověst v kraji −1', -1]],
    da: ['ryba'],
    f: () => (rodak() || povest('k', -1), { dej: [['ryba', 2]], t: rodak() ? 'Nech si chutnat' : 'Snad si toho nikdo nevšiml' }),
    // sušák, který hráč dostal darem, je jeho i s rybami
    jinak: p => ((p as Prop).dar ? mujSusak : undefined)
  },
  site: {
    cs: 'Prohlédnout sítě',
    ic: 'ryby',
    t: 'V okách se občas něco zapomene.',
    min: 8,
    dny: 2,
    ne: () => (mrzne(-4) ? 'Zmrzlé na kost' : ''),
    mozna: ['ryba'],
    f: () => (R.ch(0.6) ? { dej: [['ryba', R.int(1, 2)]] } : { t: 'Jen řasy' })
  },
  pytle: {
    cs: 'Rozříznout pytel',
    ic: 'knife',
    t: 'Zátaras z doby, kdy se tu ještě bránilo. Je v něm písek.',
    min: 6,
    dny: 3,
    da: ['pisek'],
    f: () => ({ dej: [['pisek', 3]] })
  },
  pneu: {
    cs: 'Probrat pneumatiky',
    ic: 'kolo',
    t: 'Většina je sjetá na plátno. Guma se ale hodí vždycky.',
    min: 10,
    dny: 0,
    dela: 'Přehazuju pneumatiky',
    mozna: ['pneu', 'guma'],
    f: () => (R.ch(0.16) ? { dej: [['pneu', 1]], t: 'Tahle by ještě jezdila', xp: 4 } : { dej: [['guma', 1]] })
  },
  smrk: strom(5),
  borovice: strom(5),
  topol: strom(5),
  briza: strom(4),
  vrba: strom(4),
  cypris: strom(4),
  saxaul: strom(3),
  palma_venku: strom(2),
  ker: {
    cs: 'Nalámat roští',
    ic: 'wood',
    t: 'Na podpal stačí holé ruce.',
    min: 10,
    dny: 0,
    dela: 'Lámu větve',
    da: ['drevo'],
    dosah: 1.7,
    pryc: true,
    ne: unaven(2),
    f: () => (sila(2), { dej: [['drevo', 1]] })
  },
  parez: Object.assign(lavice('Posadit se na pařez'), { dosah: 2 }),
  budka: telefon,
  trubka: trubky,
  trubka_brana: trubky,
  horak: {
    cs: 'Ohřát se',
    ic: 'fire',
    t: 'Plyn tu hoří dnem i nocí. Nikdo ho neplatí.',
    min: 20,
    dny: 0.04,
    kdy: jeZima,
    ne: (_, p) => (p.on === false ? 'Plamen zhasl, hořák je studený' : ''),
    f: () => ({ warm: 45 })
  },
  lavicka: lavice('Posadit se'),
  sedadla: lavice('Posadit se'),
  lavice_skolni: lavice('Sednout si do lavice'),
  // popis se počítá podle počasí až ve chvíli, kdy se čte: proto se vlastnost přidává, a ne kopíruje
  altan: Object.assign(lavice('Posadit se v altánu'), { jinak: (p: Put) => ((p as Prop).dar ? lavice('Posadit se') : undefined) }),
  pergola: lavice('Posadit se pod pergolou'),
  mozaika_zast: zastavkaV,
  zastavka: zastavkaV,
  stul_pingpong: {
    cs: 'Dát si partii',
    ic: 'sach',
    t: 'Pálky visí na provázku, síťka je z drátů.',
    min: 20,
    dny: 1,
    dela: 'Hraju',
    ne: G => (souper(G) ? '' : 'Není s kým'),
    f: G => {
      const jm = souper(G)?.jm;
      sila(3);
      return hod(0.3 + S.a.mrs * 0.05, 'pingpong')
        ? { t: `Vyhráváš 21 : 17${jm ? '. Soupeř: ' + jm : ''}`, xp: 16, warm: 8 }
        : { t: `Prohra o dva míčky${jm ? '. Soupeř: ' + jm : ''}`, xp: 6, warm: 8 };
    }
  },
  klepac: {
    cs: 'Zacvičit si',
    ic: 'str',
    t: 'Na klepadle se vždycky víc cvičilo, než klepalo.',
    min: 12,
    dny: 1,
    dela: 'Přitahuju se',
    ne: unaven(8),
    f: () => (sila(8), { t: `${8 + S.a.sil * 2} shybů`, warm: 12, xp: 6 })
  },
  silo: {
    cs: 'Nabrat zrno',
    ic: 'obili',
    t: 'Dole u šoupátka se pořád ještě sype.',
    min: 15,
    dny: 3,
    dela: 'Nabírám zrno',
    da: ['obili'],
    f: () => ({ dej: [['obili', 5]] })
  },
  ingoty: { cs: 'Vzít ingot', ic: 'kov', t: 'Ještě od poslední tavby.', min: 4, dny: 3, da: ['ocel'], f: () => ({ dej: [['ocel', 2]] }) },
  pec_tone: {
    cs: 'Upéct chleba',
    ic: 'chleb',
    t: 'Hliněná pec drží teplo celý den. Z kila mouky budou dva bochníky.',
    min: 25,
    dny: 0.1,
    dela: 'Peču',
    ne: () => (has(S.inv, 'mouka') ? '' : 'Chce to mouku'),
    da: ['chleb'],
    f: () => (
      take(
        S.inv,
        S.inv.find(s => s.i === 'mouka')!,
        1
      ),
      cvic('var', 12, 'tone'),
      { dej: [['chleb', 2]], warm: 15 }
    )
  },
  velbloud: {
    cs: 'Podrbat velblouda',
    ic: 'velbloud',
    t: 'Tváří se povýšeně. To on vždycky.',
    min: 3,
    dny: 1,
    f: () => (hod(0.55 + S.a.vyr * 0.05, 'velbloud') ? { t: 'Zafuněl a nechal se', xp: 6 } : { t: 'Plivl po tobě', q: -1 })
  },
  ledova_zena: socha0('Má zavřené oči. Kdo ji tesal, znal ji zpaměti.', 'Na ruce má otisk dlaně. Není tvůj'),
  ledova_rodina: socha0('Drží se za ruce. V tom místě je led nejčistší.', 'Menší kouká nahoru. Napořád'),
  ledovy_kun: socha0('Vypadá, že se každou chvíli rozběhne.', 'Uši má přesně. Někdo ho měl rád'),
  zed_hledani: {
    cs: 'Připsat se na zeď',
    ic: 'papir',
    t: 'Kdo někoho hledá, čte to tu každý den. Napiš, kde se u tebe svítí, a třeba někdo přijde.',
    min: 12,
    dny: 3,
    dela: 'Čtu jména a píšu',
    f: () => {
      const c = cityS();
      if (!c.zed) c.zed = dayN() + R.int(2, 5);
      return { t: R.pick(HLEDA), q: 0, xp: 8 };
    }
  },
  hodiny_ulice: {
    cs: 'Natáhnout hodiny',
    ic: 'hodiny',
    t: 'Když jdou hodiny, zdá se, že jde i všechno ostatní.',
    min: 12,
    dny: 7,
    dela: 'Natahuju stroj',
    f: () => (povest('m', 1), cvic('mec', 8, 'hodiny'), { t: 'Zase jdou', xp: 8 })
  },
  stupen_rakety: {
    cs: 'Vymontovat díly',
    ic: 'gears',
    t: 'Spadl z nebe. Hliník, dráty a kousek titanu.',
    min: 40,
    dny: 0,
    dela: 'Povoluju šrouby',
    da: ['soucastky', 'hlinik', 'titan'],
    ne: unaven(10),
    f: () => (
      sila(10),
      cvic('mec', 24, 'raketa'),
      {
        dej: [
          ['soucastky', 4],
          ['hlinik', 3],
          ['titan', 1]
        ],
        xp: 12
      }
    )
  },
  antena_talir: {
    jinak: p => (odkud() && cityS().nove?.some(q => q[0] === p.k && q[1] === p.x && q[2] === p.z) ? VYSILAT : undefined),
    cs: 'Vybrat bednu u antény',
    ic: 'bolt',
    t: 'Náhradní elektronky v pilinách. Anténa zůstane celá.',
    min: 15,
    dny: 0,
    dela: 'Vyndávám elektronky z pilin',
    da: ['elektronka', 'drat', 'soucastky'],
    f: () => (
      cvic('mec', 16, 'antena'),
      {
        dej: [
          ['elektronka', 2],
          ['drat', 3],
          ['soucastky', 1]
        ],
        xp: 8
      }
    )
  },
  transformator: {
    cs: 'Odmotat měď',
    ic: 'bolt',
    t: 'Bez proudu je to jen bedna mědi.',
    min: 30,
    dny: 0,
    dela: 'Odmotávám vinutí',
    da: ['cu'],
    ne: () => (sviti() ? 'Je pod proudem' : ''),
    f: () => (cvic('mec', 12, 'med'), { dej: [['cu', 3]], xp: 6 })
  },
  kolonka: { ...voda, cs: 'Zapumpovat vodu', t: 'Tři zapumpování a teče.' },
  pumpa: {
    cs: 'Stočit naftu',
    ic: 'ropa',
    t: 'Nafta je pod zemí pořád. Stačí odpustit ventil.',
    min: 20,
    dny: 2,
    dela: 'Stáčím naftu',
    da: ['ropa'],
    f: () => ({ dej: [['ropa', 3]] })
  },
  kasna: { ...voda, cs: 'Nabrat z kašny', t: 'Teče i bez lidí. Napiješ se a něco si odneseš.', ne: () => (mrzne() ? 'Zamrzlá' : ''), dny: 1 },
  automat_voda: automat('Dát si sodovku', 'Sklenice je na řetízku. Jedna pro všechny.'),
  kvas: { ...automat('Načepovat kvas', 'Žlutá cisterna. Kdysi u ní stála fronta.'), ne: () => (mrzne() ? 'V mrazu se kvas netočí' : '') },
  zelnik: uroda(
    'Sklidit záhon',
    'obili',
    [
      ['brambory', 2, 5],
      ['cibule', 0, 2]
    ],
    [2, 3],
    'V létě a na podzim tu něco vyroste.'
  ),
  sklenik: sRajcetem(
    uroda(
      'Sklidit skleník',
      'obili',
      [
        ['cibule', 1, 3],
        ['bylinky', 1, 2]
      ],
      [1, 2, 3],
      'Pod sklem se daří i na jaře.'
    )
  ),
  jablon: uroda('Otrhat jablka', 'jablko', [['jablka', 3, 6]], [2, 3], 'Do kapsy, nebo na kompot.'),
  // moruše se do večera rozmáčknou: snědí se rovnou pod stromem
  moruse: {
    ...uroda('Najíst se moruší', 'hrozny', [], [1, 2], 'Domů je nedoneseš, rozmačkají se. Prsty budou fialové do večera.'),
    pole: undefined,
    f: () => ({ food: 16, water: 12, xp: 4 })
  },
  vinice: uroda('Sklidit hrozny', 'hrozny', [['hrozny', 3, 6]], [2, 3], 'Na lahev vína jich chce hodně.'),
  kukurice: uroda('Nalámat kukuřici', 'obili', [['obili', 2, 5]], [2, 3], 'Vyšší než ty. Zrno se dá semlít.'),
  slunecnice: uroda('Vyloupat slunečnice', 'slunecnice', [['seminka', 3, 6]], [2, 3], 'Na semínka je čas vždycky.'),
  bavlnik: uroda('Natrhat bavlnu', 'bavlna', [['bavlna', 2, 5]], [2, 3], 'Bílé zlato. Prsty bolí.'),
  cajovnik: uroda('Natrhat čaj', 'cup', [['caj', 1, 3]], [1, 2, 3], 'Jen horní lístky.'),
  vcelin: {
    cs: 'Vybrat med',
    ic: 'vcely',
    t: 'Med je lék i zboží. Včely s tím nesouhlasí.',
    min: 12,
    dny: 7,
    dela: 'Kouřím do úlu',
    da: ['med'],
    ne: () => (zima() ? 'Včely spí' : ''),
    f: () =>
      hod(0.5 + S.a.roz * 0.04, 'med')
        ? { dej: [['med', leto() || podzim() ? 2 : 1]], xp: 10 }
        : { t: 'Poštípaly tě', q: -1, hp: -7, dej: [['med', 1]] }
  },
  kurnik: {
    cs: 'Sebrat vejce',
    ic: 'vejce',
    t: 'Slepice nesou, i když se svět skončil.',
    min: 5,
    dny: 2,
    dela: 'Šátrám v slámě',
    f: () => (R.ch(0.7) ? { t: 'Ještě teplá vejce', food: 14, xp: 4 } : { t: 'Kohout tě vyhnal', q: -1, hp: -2 })
  },
  drevnik: {
    cs: 'Naštípat dřevo',
    ic: 'wood',
    t: 'Se sekerou z něj budou polena.',
    min: 25,
    dny: 2,
    dela: 'Štípu dřevo',
    da: ['drevo'],
    ne: () => (sekera() ? '' : 'Chce to sekeru'),
    f: () => ((S.nrg = clamp(S.nrg - 6, 0, 100)), cvic('mec', 10, 'stipani'), { dej: [['drevo', 3]] })
  },
  hromada_uhli: {
    cs: 'Nabrat uhlí',
    ic: 'uhli',
    t: 'Na zimu se hodí každý kus.',
    min: 12,
    dny: 2,
    dela: 'Nabírám uhlí',
    da: ['uhli'],
    f: () => ({ dej: [['uhli', 4]] })
  },
  sul_hromada: {
    cs: 'Nabrat sůl',
    ic: 'sul',
    t: 'Svrchu kůra, pod ní suchá sůl.',
    min: 15,
    dny: 6,
    dela: 'Sekám sůl',
    da: ['sul'],
    f: () => ({ dej: [['sul', ma('krumpac') || ma('lopatka') ? 3 : 2]] })
  },
  piskoviste: {
    cs: 'Nabrat písek',
    ic: 'lopata',
    t: 'Bábovky už tu nikdo nedělá. V peci z něj bude sklo.',
    min: 12,
    dny: 2,
    dela: 'Nabírám písek',
    da: ['pisek'],
    ne: () => (temp() < -4 && !ma('lopatka') && !ma('krumpac') ? 'Zmrzlý na kámen, chce to lopatku' : ''),
    f: () => ({ dej: [['pisek', ma('lopatka') ? 6 : 4]] })
  },
  stoh: {
    cs: 'Prohledat stoh',
    ic: 'search',
    t: 'V seně se dá schovat ledacos.',
    min: 10,
    dny: 0,
    dela: 'Hrabu se senem',
    f: G =>
      R.ch(0.35)
        ? { dej: [[R.pick(['samovar', 'naboje12', 'vodka', 'kompot', 'odznak']), 1]], xp: 8 }
        : { t: R.ch(0.2) ? (void G, 'Vyplašil' + (S.zena ? 'a' : '') + ' jsi myš') : 'Jen seno' }
  },
  psi_bouda: {
    cs: 'Zavolat psa',
    ic: 'dog',
    t: 'Za kus masa se z hlídače stane kamarád.',
    min: 6,
    dny: 1,
    // co si hráč zamkl, to pes nedostane
    ne: () => {
      const z = proNedam([S.inv], 'maso') || proNedam([S.inv], 'tusonka');
      return S.zver?.includes('pes') ? 'Psa už máš' : zRuky([S.inv], 'maso') || zRuky([S.inv], 'tusonka') ? '' : z ? 'Maso ' + z : 'Chce to maso';
    },
    f: () => {
      const co = ['maso', 'tusonka'].find(i => zRuky([S.inv], i));
      if (!co || !zaplat([S.inv], [[co, 1]])) return { t: 'Nemáš mu co dát', q: 0 };
      audio.sfx('bark');
      if (!hod(0.3 + S.a.vyr * 0.045 + (stranka('psi') ? 0.3 : 0), 'pes')) return { t: 'Vzal si maso a zavrčel', q: -1 };
      (S.zver ||= []).push('pes');
      zapis('dog', 'Máš psa');
      return { t: 'Jde za tebou. Máš psa!', xp: 30 };
    }
  },
  kadibudka: {
    cs: 'Nahlédnout',
    ic: 'bouda',
    t: 'Srdíčko ve dveřích. Uvnitř bývá čtení.',
    min: 3,
    dny: 3,
    mozna: ['noviny'],
    f: () => (R.ch(0.6) ? { dej: [['noviny', 1]] } : { t: 'Obsazeno!', q: -1 })
  },
  telefon_boudy: telefon,
  plakatovaci_sloup: { cs: 'Přečíst plakáty', ic: 'note', t: 'Kdo co hledá, prodává a slibuje.', min: 4, dny: 2, f: G => (tipSloup(G), {}) },
  tabule_cti: {
    cs: 'Přečíst jména',
    ic: 'badge',
    t: 'Nejlepší pracovníci roku, který už nepřišel.',
    min: 4,
    dny: 0,
    f: () => ({ t: 'Všichni se usmívají', xp: 10 })
  },
  rozhlas: {
    cs: 'Pustit rozhlas',
    ic: 'tlampac',
    t: 'Tlampač na sloupu. Lidem je pak veseleji.',
    min: 4,
    dny: 1,
    // co už hraje z městské sítě, tomu baterie nechybí
    jinak: p => (naSiti(p) ? NA_SITI : undefined),
    ne: G => (has(S.inv, 'baterie') || G.yard.kw > 0 ? '' : 'Chce to baterii'),
    f: (G, p) => {
      if (!(G.yard.kw > 0))
        take(
          S.inv,
          S.inv.find(s => s.i === 'baterie')!,
          1
        );
      dejUc('hudba', 720);
      audio.sfx('radio');
      hrajDo(G, p, S.t + 720);
      return { t: 'Hraje to po celé ulici', xp: 6 };
    }
  },
  sachy: {
    cs: 'Rozehraná partie',
    ic: 'sach',
    t: 'Černý je na tahu. Už dlouho.',
    min: 20,
    dny: 1,
    dela: 'Přemýšlím',
    f: () => (hod(0.2 + S.a.roz * 0.06, 'sachy') ? { t: 'Mat ve čtyřech tazích', xp: 26 } : { t: 'Bílý vyhrál i bez hráče', xp: 5 })
  },
  kulecnik: {
    cs: 'Zahrát si kulečník',
    ic: 'dice',
    t: 'Sukno je záplatované a koule nejsou všechny. Hraje se o cigáro.',
    min: 25,
    dny: 1,
    dela: 'Mířím přes roh',
    mozna: ['cigarety'],
    f: G =>
      hod(0.35 + S.a.roz * 0.05, 'kulecnik')
        ? { dej: [['cigarety', 1]], t: 'Černá do rohu. Cigáro je tvoje', xp: 16 }
        : {
            t: `Koule skončila ${G.floor ? 'pod topením' : sezona(cityS()?.kraj || 'sever', obdobi()).snih > 0.1 ? 'v závěji' : obdobi() === 3 ? 'v listí' : 'v trávě'}. I to se počítá`,
            xp: 6
          }
  },
  sachovnice: {
    cs: 'Partie ve stoje',
    ic: 'sach',
    t: 'Král váží jako pytel uhlí. Táhne se oběma rukama.',
    min: 25,
    dny: 1,
    dela: 'Stěhuju střelce',
    f: () => (hod(0.2 + S.a.roz * 0.06, 'sachy') ? { t: 'Mat. Král leží na boku', xp: 26 } : { t: 'Pat. Figury zůstanou stát do zítřka', xp: 5 })
  },
  hrob: {
    cs: 'Zapálit svíčku',
    ic: 'svicka',
    t: 'Na svědomí to pomáhá.',
    min: 5,
    dny: 1,
    ne: () => (has(S.inv, 'svicka') ? '' : 'Chce to svíčku'),
    f: (G, p) => (
      take(
        S.inv,
        S.inv.find(s => s.i === 'svicka')!,
        1
      ),
      zrusUc('svedomi'),
      zrusUc('tma'),
      G.zapalSvicku(p),
      { t: 'Je tu klid', xp: 12, nrg: 4 }
    )
  },
  teplovod: {
    cs: 'Ohřát se u trubky',
    ic: 'warm',
    t: 'Teplovod ještě hřeje. Někdo tedy topí.',
    min: 20,
    dny: 0.04,
    kdy: jeZima,
    f: () => ({ warm: 34 })
  },
  teplovod_brana: {
    cs: 'Ohřát se u trubky',
    ic: 'warm',
    t: 'Teplovod ještě hřeje. Někdo tedy topí.',
    min: 20,
    dny: 0.04,
    kdy: jeZima,
    f: () => ({ warm: 34 })
  },
  // hořící oheň má nabídku u sebe (src/ui/ohen.ts), vyhaslý se dá rozdělat
  ohniste: ROZDELAT,
  barel: ROZDELAT,
  stul_hostina: {
    cs: 'Přisednout ke stolu',
    ic: 'pot',
    t: 'Kdo si přisedne, je host. A host se nebije.',
    min: 40,
    dny: 1,
    dela: 'Jím a poslouchám',
    ne: (G, p) => (p.ul || hostitel(G) || rodak() ? '' : 'Bez hostitele se nejí'),
    f: (G, p) => {
      dejUc('hostina', 720);
      povest('k', 1);
      // rodákovi tu někdo jídlo nechá, i když zrovna nikde není
      return { t: p.ul || hostitel(G) ? 'Na zdraví!' : 'Miska pod utěrkou a lístek: Jez, jsi odsud', food: 45, water: 30, warm: 20, xp: 10 };
    },
    // u vlastního stolu hostí sousedi; dokud v domě nikdo není, prostře si hráč ze svého
    jinak: p => (p.ul && !cityS().lidi ? prostritSi() : undefined)
  },
  houpacka: houpani('Zhoupnout se'),
  houpacka_pneu: houpani('Zhoupnout se'),
  periskop_dvur: {
    cs: 'Podívat se do periskopu',
    ic: 'eye',
    t: 'Dívat se dá jen jedním směrem.',
    min: 6,
    dny: 1,
    dela: 'Zaostřuju',
    f: () => (zrusUc('tma'), { t: 'Moře. Šedé až na kraj', nrg: 4 })
  },
  kolotoc: houpani('Roztočit kolotoč'),
  raketa: {
    ...houpani('Vlézt do rakety'),
    jinak: p =>
      chceRetez(p as Prop)
        ? {
            cs: 'Dětská raketa',
            ic: 'houpacka',
            t: 'Vlézt dovnitř, nebo na ni pověsit žárovky.',
            min: 0,
            dny: 0,
            hned: (G, i) => (G.ui as any).retez(i),
            f: () => {}
          }
        : undefined
  },
  slon: houpani('Sjet po chobotu'),
  kluziste: Object.assign(houpani('Zabruslit si'), {
    ic: 'cold',
    t: 'Brusle visí na mantinelu, tkaničky drží.',
    dela: 'Kroužím po ledě',
    kdy: () => jeLed(),
    ne: () => (!jeLed() ? 'Není tu led' : temp() > 1 ? 'Led neunese' : '')
  }),
  tanecni: Object.assign(houpani('Zatančit si'), {
    ic: 'note',
    t: 'Večer tu svítí žárovky. Hudba stačí v hlavě.',
    dela: 'Raz, dva, tři',
    // kdo z tvých je poblíž, ten jde tančit s tebou. Poprvé si vymyslíte vlastní krok
    f: (G: Hra) => {
      const s = tanecnik(G as any);
      dejUc('odvaha', 240);
      if (!s) return { t: 'Na chvíli ti je zase osm', nrg: 3 };
      const p = potesil(s.q);
      if (!s.q.krok) setTimeout(() => G.ui.krok(s.q), 700);
      return { t: `${s.jm} tančí s tebou${p.length ? '. ' + p[0][0].toUpperCase() + p[0].slice(1) : ''}`, nrg: 3 };
    },
    kdy: () => S.t % 1440 >= 17 * 60 || S.t % 1440 < 2 * 60
  }),
  dalekohled_ul: {
    cs: 'Rozhlédnout se',
    ic: 'eye',
    t: 'Odkryje kus okolí a na hodinu uvidíš dál.',
    min: 10,
    dny: 0.04,
    dela: 'Dívám se do dálky',
    f: G => (rozhledniSe(G), { t: 'Město jak na dlani' })
  },
  ruske_kolo: rozhled('Vylézt na ruské kolo', 70),
  jerab_vez: rozhled('Vylézt na jeřáb', 90),
  jerab: rozhled('Vylézt na jeřáb', 60),
  hlidkova_vez: rozhled('Vylézt na věž', 48),
  vez_cihlova: rozhled('Vylézt na věž', 60),
  vez_svan: rozhled('Vylézt na věž', 60),
  vodojem: rozhled('Vylézt na vodojem', 64),
  minaret: rozhled('Vylézt na minaret', 70),
  majak: rozhled('Vylézt na maják', 80),
  tezni_vez: rozhled('Vylézt na těžní věž', 70),
  stozar_vn: rozhled('Vylézt na stožár', 56),
  pomnik_raketa: pocta('Pomník dobyvatelům vesmíru', 'Mířili tam. My jsme zůstali tady.'),
  pomnik_delnik: pocta('Pomník dělníkům', 'Bronz, který nikdo neukradl.'),
  pomnik_tank: pocta('Pomník s tankem', 'Prý by ještě nastartoval.'),
  socha: pocta('Socha na náměstí', 'Ukazuje cestu. Nikdo neví kam.'),
  mozaika_zed: pocta('Mozaika', 'Budoucnost z barevných střepů.')
};
/** Z plakátů se hráč dozví o místě, nebo o trhu. */
function tipSloup(G: Hra) {
  const nov = R.ch(0.5) ? objevU(S.city, 1) : [];
  if (nov.length) return G.ui.toast('Inzerát: ' + nov[0].cs, 'map', 1);
  const z = G.zpravaTrhu();
  if (z) return G.ui.toast(z, 'dopis', 1);
  const t = G.dejTip();
  G.ui.toast(t ? 'Na plakátu: ' + t[0].toLowerCase() + t.slice(1) : 'Jen staré sliby', t ? 'crate' : 'dopis', t ? 1 : 0);
  G.ui.hud();
}
/** Kdy půjde věc znovu: v zápisu města je den, od kterého je hotová. */
const hotovo = (G: Hra, i: number, p: Put) =>
  // zvonící telefon jde zvednout, i když z něj hráč dnes už zkoušel volat
  p.k === 'telefon_boudy' && (cityS().met.zvoni || 0) > S.t ? 0 : ((cityS().venku ||= {})[klicVenku(G.city, i, p as Prop)] ?? 0);
export interface VenkuZn {
  i: number;
  p: Put;
  d: VecV;
  /** celá řada najednou: čísla záhonů, jak půjdou po sobě */ rada?: number[];
}
/** Kolik záhonů se sklidí na jedno kliknutí a jak daleko od sebe smí být. */
const RADA = 6,
  KROK_RADY = 6.5;
/** Zralé záhony téže plodiny za sebou, od `i` vždycky k nejbližšímu dalšímu. */
export function radaZahonu(G: Hra, i: number): number[] {
  const L = G.city.props,
    k = L[i].k,
    zrale = L.flatMap((p, n) => (p.k === k && n !== i && !p.off && !p.broken && delat(p) && hotovo(G, n, p) <= S.t ? [n] : [])),
    o = [i];
  while (o.length < RADA) {
    const q = L[o[o.length - 1]],
      d = (n: number) => Math.hypot(L[n].x - q.x, L[n].z - q.z),
      n = zrale.filter(n => !o.includes(n)).sort((a, b) => d(a) - d(b))[0];
    if (n === undefined || d(n) > KROK_RADY) break;
    o.push(n);
  }
  return o;
}
/** Sklízí jeden záhon za druhým. Stačí odejít nebo plný batoh a zbytek zůstane na poli. */
export async function sklidRadu(G: Hra, L: number[]) {
  const [i, ...dal] = L,
    p = G.city.props[i];
  if (!(await pouzijVenku(G, i)) || !dal.length || G.mode !== 'volno' || G.me.moving || G.floor) return;
  const co = delat(p)?.da?.[0];
  if (co && !vejdeLehce('batoh', co)) return void G.ui.toast('Víc už neuneseš, zbytek zůstal na poli', 'bag', -1);
  G.act(dlazdice(G.city.props[dal[0]]), true, () => void sklidRadu(G, dal));
}
/** Věci v dosahu, se kterými jde teď něco dělat. `mir` = na co hráč míří: to se mezi ostatními nikdy neztratí. */
export function okolo(G: Hra, r = 7, mir = -1): VenkuZn[] {
  const o: VenkuZn[] = [],
    m = G.me;
  G.city.props.forEach((p, i) => {
    const d = delat(p);
    // hrob má vlastní okénko: svíčka, nebo lopata
    if (!d || p.off || p.broken || (p.k as string) === 'hrob' || Math.abs(p.x - m.px) > r + 3 || Math.abs(p.z - m.pz) > r + 3) return;
    if (p.k === 'raketa' && (PROPS[p.k] as any).h < 1) return;
    if ((d.dosah && m.moving) || (!d.hned && hotovo(G, i, p) > S.t) || d.kdy?.(G, p) === false) return;
    if (Math.hypot(p.x - m.px, p.z - m.pz) - Math.max(PROPS[p.k].w, PROPS[p.k].d) / 2 < (d.dosah ?? r)) o.push({ i, p, d });
  });
  // stromy až za vším ostatním, a jen dva
  let stromu = 0;
  // na poli stačí nejbližší záhon a vedle něj celá řada: čtyři stejné nápisy nic neřeknou
  const poli: Record<string, number> = {};
  const L = o
    .sort((a, b) => +!!a.d.dosah - +!!b.d.dosah || Math.hypot(a.p.x - m.px, a.p.z - m.pz) - Math.hypot(b.p.x - m.px, b.p.z - m.pz))
    .filter(v => !v.d.dosah || v.i === mir || ++stromu < 3)
    .filter(v => {
      if (!v.d.pole || v.i === mir || v.d.ne?.(G, v.p)) return true;
      const n = (poli[v.p.k] = (poli[v.p.k] || 0) + 1);
      if (n === 2) v.rada = radaZahonu(G, v.i);
      return n < 2 || (v.rada?.length || 0) > 1;
    });
  return L.filter((v, n) => n < 4 || v.i === mir);
}
/** Věc → co ji na ulici dá, napsané přímo u činností. Podle toho úkol pošle hráče k nejbližšímu místu; co ji dá jen někdy, má `mozna`. */
export const VENKU_DA: Record<string, Put['k'][]> = {};
for (const [k, d] of Object.entries(VENKU_D)) for (const i of [...(d.da || []), ...(d.mozna || [])]) (VENKU_DA[i] ||= []).push(k as Put['k']);
export type Nejbliz = {
  cs: string;
  ic: string;
  kroku: number;
  /** jen někdy */ mozna?: boolean;
  /** u haldy: kolik kusů dá jedno kopání a kolik jich hráč unese */ ks?: [number, number];
  jdi: () => void;
};
let KR: { L: unknown; h: number; n: Int32Array } | null = null;
/** Kolik kroků je odsud na kterou dlaždici ulice; -1 = tam se nedojde. */
function poleKroku(G: Hra): Int32Array {
  const L = G.city.lvl,
    // z podzemí vede ven víc východů: ke každému místu se počítá ten, od kterého je nejblíž, i s cestou dole
    V = vylezyDole(G),
    Z: [P2, number][] = V.length ? V.map(v => [v.p, Math.round(v.d)]) : [[naUliciBy(G), 0]];
  let h = 7;
  for (const [[a, b], d] of Z) h = (h * 31 + L.i(Math.floor(a), Math.floor(b)) * 64 + d) | 0;
  // mapa se mění stavěním i ledem na řece: počítá se znovu, jen když je opravdu jiná
  for (let i = 0; i < L.solid.length; i++) h = (h * 31 + L.solid[i] * 2 + (L.soft?.[i] || 0)) | 0;
  if (KR?.L !== L || KR.h !== h) {
    const n = new Int32Array(L.solid.length).fill(-1);
    for (const [[a, b], d] of Z)
      L.mine(() => L.kroky(Math.floor(a), Math.floor(b))).forEach((k, i) => k >= 0 && (n[i] < 0 || k + d < n[i]) && (n[i] = k + d));
    KR = { L, h, n };
  }
  return KR.n;
}
/** Kolik kroků je přímo na tu dlaždici, třeba přede dveře. -1 = nedojde tam. */
export function krokyNa(G: Hra): (p: P2) => number {
  const L = G.city.lvl,
    n = poleKroku(G);
  return ([x, z]) => (L.in(Math.floor(x), Math.floor(z)) ? n[L.i(Math.floor(x), Math.floor(z))] : -1);
}
/** Kolik kroků hráč opravdu udělá, než bude stát u věci na těch dlaždicích: kolem domů a přes most, ne vzdušnou čarou. -1 = nedojde tam. */
export function krokyOdsud(G: Hra): (T: P2[]) => number {
  const L = G.city.lvl,
    n = poleKroku(G);
  return T => {
    let m = -1;
    for (const [i, j] of T)
      for (const [dx, dz] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0]
      ]) {
        // prettier-ignore
        const X = i + dx,
          Z = j + dz;
        if (!L.in(X, Z) || ![E_NONE, E_OPEN].includes(L.edge(X, Z, -dx, -dz))) continue;
        const k = n[L.i(X, Z)];
        if (k >= 0 && (m < 0 || k < m)) m = k;
      }
    return m;
  };
}
/** Kolik věci dá jedno kopání a kolik z toho hráč odnese. Na vlastním dvoře jde všechno rovnou do skladu. */
const ksHaldy = (G: Hra, h: { k: string; x: number; z: number }, i: string): [number, number] => {
  const n = Math.min(...KOPANI[h.k].map(v => v.find(q => q[0] === i)?.[1] || 0));
  return [n, G.yard?.inZone(h.x + 1, h.z + 1) ? n : Math.min(n, vejde('batoh', i))];
};
/** Nejbližší místo ve čtvrti, kde si hráč věc může hned vzít: halda, suť, strom, studna. Jisté má přednost před možným. */
export function nejblizVenku(G: Hra, i: string): Nejbliz | null {
  const kr = krokyOdsud(G),
    L: Nejbliz[] = [],
    dej = (cs: string, ic: string, T: P2[], jdi: () => void, mozna = false, ks?: [number, number]) => {
      const kroku = kr(T);
      if (kroku >= 0 && kroku < 90) L.push({ cs, ic, kroku, mozna, jdi, ks });
    };
  for (const h of G.yard?.heaps || [])
    if (KOPANI[h.k]?.every(v => v.some(n => n[0] === i))) {
      const d = NA_HALDE[h.k as Lozisko];
      dej(
        d.l,
        d.ic,
        [0, 1, 2].flatMap(j => [0, 1, 2].map(i => [h.x + i, h.z + j] as P2)),
        () => G.dig(h, i),
        false,
        ksHaldy(G, h, i)
      );
    }
  const K = VENKU_DA[i] || [];
  G.city.props.forEach((p, n) => {
    const d = (p.sez || K.includes(p.k)) && delat(p);
    if (!d || !(d.da?.includes(i) || d.mozna?.includes(i)) || p.off || p.broken || hotovo(G, n, p) > S.t || d.kdy?.(G, p) === false || d.ne?.(G, p))
      return;
    dej(d.cs, d.ic, dlazdice(p), () => G.act(dlazdice(p), true, () => void pouzijVenku(G, n), spech(G), trvaV(d)), !!d.mozna?.includes(i));
  });
  return L.sort((a, b) => +!!a.mozna - +!!b.mozna || a.kroku - b.kroku)[0] || null;
}
export function dlazdice(p: Put): P2[] {
  const d = PROPS[p.k],
    sw = Math.abs(Math.round(Math.sin(p.ry))) === 1,
    w = sw ? d.d : d.w,
    h = sw ? d.w : d.d,
    o: P2[] = [];
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) o.push([Math.round(p.x - w / 2) + x, Math.round(p.z - h / 2) + z]);
  return o;
}
/** Hráč už stojí u věci: udělá to. */
export async function pouzijVenku(G: Hra, i: number, jak?: VecV): Promise<boolean | void> {
  const p = G.city.props[i],
    d = p && (jak || delat(p));
  if (!d) return;
  return pouzijVec(G, p, d, {
    // než sem hráč došel, mohlo to zmizet nebo už to vybral jinudy
    neni: () => !!p.off || !!p.broken || (!d.hned && p.k !== ('hrob' as string) && hotovo(G, i, p) > S.t),
    zapis: t => ((cityS().venku ||= {})[klicVenku(G.city, i, p)] = t),
    po: () => {
      if (d.pryc) G.dropProp(i, d.pryc === 'parez');
      if (p.k === 'hodiny_ulice') hodinyUlice(G);
      if (d.pole) urodaUlice(G);
    }
  });
}
/** Raketa nabízí i řetěz: kdo si do ní chce jen vlézt, vleze. */
export const sedniDoRakety = (G: Hra, i: number) => pouzijVenku(G, i, VENKU_D.raketa);
/** Na co se hráč u které věci právě dověděl, že by to vzalo cizí náklad. */
let varovan: { p: Put; t: number } | null = null;
/** Společné pro ulici i pokoje: práce trvá, něco stojí a něco dá. Kde je zapsaná, ví ten, kdo volá. */
async function pouzijVec(G: Hra, p: Put, d: VecV, o: { neni(): boolean; zapis(t: number): void; po?(): void }): Promise<boolean | void> {
  if (G.mode !== 'volno' || G.lock) return;
  if (o.neni()) return G.ui.toast('Tady už nic není', d.ic, -1);
  const ne = d.ne?.(G, p);
  if (ne) return G.ui.toast(ne, d.ic, -1);
  // co je cizí, to se nevezme napoprvé: druhý klik do chvíle znamená, že to hráč ví
  const pozor = d.varuj?.(G, p) || '';
  if (pozor && !(varovan?.p === p && performance.now() - varovan.t < 9000)) {
    varovan = { p, t: performance.now() };
    return G.ui.toast(pozor, d.ic, -1);
  }
  varovan = null;
  if (d.hned) return d.hned(G, G.city.props.indexOf(p as Prop));
  G.lock = true;
  G.me.face(Math.floor(p.x), Math.floor(p.z));
  const vidu = jeVidet(p.k),
    vez = d.leze ? vystup(G, p) : null,
    vrat = vez ? vez.dolu : ukaz(G, p, p.k === 'stul_pingpong' ? souper(G) : p.k === ('tanecni' as string) ? tanecnik(G) : null);
  if (ZVUKY[p.k]) audio.sfx(...ZVUKY[p.k]);
  const trva = trvaV(d);
  const ok = await G.ui.busy(vidu || vez ? 3400 : Math.min(2200, 500 + trva * 60), d.dela || d.cs);
  G.lock = false;
  if (!vez || ok === false || G.mode !== 'volno') vrat();
  // přerušená práce nic nestojí a věc zůstane, jak byla
  if (ok === false || G.mode !== 'volno') return;
  // koho to u práce složilo, tomu věc zůstane, jak byla
  if (!odpracuj(G, trva)) return vez?.dolu();
  const v = d.f(G, p) || {};
  if (vez) {
    // nahoře je chvíli čas se rozhlédnout, kdo uklouzl, je dole hned
    G.lock = true;
    if (v.q === -1) vez.dolu();
    else await vez.nahore(v.domy || []);
    G.lock = false;
  }
  o.zapis(d.dny ? S.t + d.dny * 1440 : 1e9);
  stat('venku');
  if (v.min) G.pass(v.min);
  if (G.poSmrti()) return;
  for (const [k, n] of v.dej || []) {
    if (n <= 0) continue;
    add(S.inv, mk(k, n));
    G.ui.float(G.me.head, `+${n} ${it(k).cs}`, '#e8d9a0');
  }
  if (v.dej?.length) audio.sfx('loot');
  if (v.food) S.food = clamp(S.food + v.food, 0, 100);
  if (v.water) S.water = clamp(S.water + v.water, 0, 100);
  if (v.nrg) S.nrg = clamp(S.nrg + v.nrg, 0, 100);
  if (v.warm) S.warm = clamp(S.warm + v.warm, 0, 100);
  if (v.hp) v.hp < 0 ? G.hurt(-v.hp) : (S.hp = clamp(S.hp + v.hp, 0, maxHp()));
  if (v.t) G.ui.toast(v.t, d.ic, v.q ?? 1);
  if (v.xp) G.xp(v.xp);
  o.po?.();
  G.checkGoals();
  G.ui.hud();
  G.save();
  return true;
}
/** Věc z ulice, která stojí v pokoji. Co je u ní napsané jinak, to pod střechou platí jinak: neprší, nemrzne a zásoba se nedoplní. */
type Uvnitr = Partial<VecV> & {
  /** jen kde nikdo nebydlí: v bytech patří stolek tomu, kdo tam sedí */ verejne?: 1;
  /** hraje se i doma */ hra?: 1;
  /** jednou a dost: nádoba potom zůstane prázdná */ zasoba?: 1;
};
const sedet = { t: 'Nohy si odpočinou.', f: () => ({ nrg: 6 }) };
export const UVNITR: Record<string, Uvnitr> = {
  stul_pingpong: { hra: 1 },
  kulecnik: { hra: 1 },
  sachy: { hra: 1 },
  sachy_stolek: { ...VENKU_D.sachy, verejne: 1, hra: 1 },
  telefon_boudy: {},
  automat_voda: { ne: (_, p) => (p.on === false ? 'Nejde do toho proud' : '') },
  kasna: { ne: undefined },
  lavicka: { ...sedet, dela: 'Sedím a odpočívám' },
  lavice_skolni: { ...sedet, dela: 'Sedím v lavici' },
  tabule_cti: {},
  stoh: {},
  sudy_voda: {
    zasoba: 1,
    t: 'Někdo si ji sem nanosil. Víc jí tu nebude.',
    trva: undefined,
    ne: undefined,
    vic: () => [odnes(3)],
    f: () => ((S.water = clamp(S.water + 25, 0, 100)), { t: 'Na dně zůstala jen rez', dej: [['voda', 3]] })
  },
  ingoty: { zasoba: 1, t: 'Ještě od poslední tavby. Víc jich tu nebude.' }
};
const klicU = (F: NonNullable<Hra['floor']>, p: Put) => `${F.lvl.id}/${Math.round(p.x * 2)},${Math.round(p.z * 2)}`;
/** Bydlí v tomhle bytě někdo, komu to patří? */
const BYDLI = new Set(['lide', 'najemnik', 'najemnice', 'dva', 'domovnik']);
export function ciziVec(G: Hra, p: Put): boolean {
  const F = G.floor!,
    byt = F.rooms[(p as unknown as { room: number }).room]?.flat;
  return !!byt && F.f >= 0 && obytny(F.b) && BYDLI.has(G.occ(F.b.id, F.sec, F.f, byt));
}
/** Doma u šachového stolku: naproti si sedne ten z party, s kým se dnes ještě nehrálo. S každým jedna partie za den. */
function partie(G: Hra): VecV | undefined {
  const q = [...new Set([...S.parta, ...G.c.crew])].find(
    q => spoluhraci(G).some(x => x.id === q.id) && moznostiDruh(G, q, 'spolu').some(m => m.id === 'sachy' && !m.off)
  );
  if (!q) return undefined;
  const jm = q.name.split(' ')[0];
  return {
    ...VENKU_D.sachy,
    cs: 'Zahrát si šachy',
    t: `Naproti si sedne ${jm}. Hodina ticha ve dvou.`,
    trva: () => 60,
    dny: 0,
    hned: async G => {
      const o = odpovezDruh(G, q, 'sachy');
      if (o.t) G.ui.toast(`${jm}: ${o.t}`, 'sach', o.ok ? 1 : 0);
      for (const t of o.pozn || []) G.ui.toast(t, 'heart', 1);
      G.ui.hud();
      G.save();
    }
  };
}
/** Co jde s věcí dělat tady uvnitř. Ty samé hry, telefony a zásoby jako na ulici. */
export function delatUvnitr(G: Hra, p: Put): VecV | undefined {
  const U = UVNITR[p.k];
  if (!U || !G.floor) return undefined;
  const moje = G.isHome();
  if (U.verejne && obytny(G.floor.b) && !moje) return undefined;
  if (moje && p.k === 'sachy_stolek' && spoluhraci(G).some(q => !q.n && !q.cizi)) return partie(G);
  const d = { ...VENKU_D[p.k], ...U, ...(U.zasoba ? { dny: 0 } : {}) } as VecV;
  // cizí zásoba se neschovává: hráč předem ví, komu ji bere
  return U.zasoba && ciziVec(G, p)
    ? { ...d, cs: d.cs === 'Nabrat vodu' ? 'Vzít cizí vodu' : 'Vzít cizí ingot', t: 'Patří tomu, kdo tu bydlí. Když tě uvidí, ozve se.' }
    : d;
}
const vzato = (G: Hra, p: Put) => {
  const k = klicU(G.floor!, p);
  return !!G.c.gone?.['dno|' + k] || (p.k === 'telefon_boudy' && (G.c.met.zvoni || 0) > S.t ? 0 : G.c.uveci?.['v' + k] || 0) > S.t;
};
/** Věci v pokojích, na které je vidět: od každého druhu ta nejbližší. */
export function vPokoji(G: Hra, r = 6): VenkuZn[] {
  const F = G.floor;
  if (!F || naVlaku()) return [];
  const o = new Map<string, [number, VenkuZn]>(),
    doma = G.isHome();
  F.puts.forEach((q, i) => {
    const p = q as unknown as Put,
      d = UVNITR[p.k] && !q.broken && G.visRooms.has(q.room) && (!doma || UVNITR[p.k].hra) ? delatUvnitr(G, p) : undefined;
    if (!d || vzato(G, p) || d.kdy?.(G, p) === false) return;
    const v = Math.hypot(p.x - G.me.px, p.z - G.me.pz);
    if (v <= r && !((o.get(p.k)?.[0] ?? 1e9) <= v)) o.set(p.k, [v, { i, p, d }]);
  });
  return [...o.values()]
    .sort((a, b) => a[0] - b[0])
    .map(q => q[1])
    .slice(0, 4);
}
export async function pouzijUvnitr(G: Hra, i: number): Promise<boolean | void> {
  const F = G.floor,
    q = F?.puts[i],
    p = q as unknown as Put,
    d = q && delatUvnitr(G, p);
  if (!F || !d) return;
  const zasoba = !!UVNITR[p.k].zasoba;
  return pouzijVec(G, p, d, {
    neni: () => G.floor !== F || !!q!.broken || !F.puts.includes(q!) || vzato(G, p),
    zapis: t => {
      if (zasoba) (G.c.gone ||= {})['dno|' + klicU(F, p)] = 1;
      else (G.c.uveci ||= {})['v' + klicU(F, p)] = t;
    },
    po: () => {
      if (!zasoba || G.floor !== F) return;
      // prázdný sud je prázdný i na pohled
      G.rebuild();
      G.svedek();
    }
  });
}
void um;
void mod;
void dayN;
