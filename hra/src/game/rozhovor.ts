// POZOR, PROZRAZUJE: rozhovor: co jde s člověkem dělat a jak se zachová. Povaha, hlad, pověst, poslední zážitek a kostka.
import { pohU, pohOd } from './pohlednice';
import { obytny } from '../world/domy';
import { domov } from './svet';
import { domuLide, prepocti, volnoDoma, volnoJmen } from './obyvatele';
import { ukolCs } from './adresa';
import { mn } from '../core/rod';
import { QN } from '../data/items';
import { dluznik } from './dluznik';
import { bydliDoma, jinam, svedci } from './osudy';
import { obecM } from '../data/mista';
import type { Hra } from './base';
import type { Unit } from './units';
import { ukazCestu } from './podzemi';
import type { Npc } from './people';
import { novyDen, zClovek, znaJmeno } from './people';
import {
  S,
  St,
  Clovek,
  mk,
  add,
  take,
  spend,
  has,
  volne,
  svoje,
  jeZam,
  proDrzi,
  proNedam,
  zRuky,
  zaplat,
  coJeTo,
  it,
  mod,
  um,
  clamp,
  stat,
  dayN,
  dnes,
  pouzij,
  stranka,
  val,
  temp,
  kapsa,
  radsiNe,
  kPraci
} from '../core/state';
import { R, hash } from '../core/rng';
import { hod, STROP } from '../core/stesti';
import { cz, mojeZak, zakJm, zeZasilky } from './obchod';
import { audio } from '../audio/audio';
import { DOVCS, Dov } from '../data/postava';
import { RYS, CO_DAR, JIDLO_DARY } from '../data/lide';
import { VSTUP } from '../data/situace';
import { zrada } from './pravidla';
import type { Ev } from '../data/events';
import { MESTO } from '../data/cities';
import {
  ochota,
  pamatuj,
  odhal,
  poznej,
  praniRec,
  praniJak,
  rekni,
  veta,
  uloz,
  maRys,
  sklon,
  kostka,
  rysJm,
  praceRec,
  nocRec,
  nalada,
  tajRec,
  kamDomu,
  vylec,
  tajD,
  tajnaCesta,
  uHrace
} from './lide';
import { BEZ_TERMINU, SLIB, slib, slibChce, slibNe, splnPrani, ukolOd, hledany, nalezen, pohrbeno } from './ukoly';
import { povest, zTabulky } from './rezie';
import { cvic } from './vyvoj';
import { obdarovan, okraden } from './moc';
import { trhZavren } from './vliv';
import { naDvaTip, naucJidlo, neumiJidla, procNeCaj, procNeNaDva, rukopis, sednoutKJidlu } from './hrnec';
import { dejUc, zrusUc } from './ucinky';
import { kapsaPryc, smiOkrast, sanceOkrast, ukradl, zKapsy } from './umim';
import { kamNovy } from './parta';
import { uvolniMisto, zaKoho } from './druh';
import { manzel } from './vztahy';
import { navic as uMista, navstev, setkani, vede } from './vzpominky';
export interface Moz {
  id: string;
  cs: string;
  ic: string;
  p?: number;
  /** pod čím si kostka pamatuje smůlu */ kl?: string;
  z?: [string, number][];
  im?: string;
  n?: number;
  off?: string;
  /** vysvětlivka */ t?: string;
  /** co to po hráči chce, malým pod názvem */ pod?: string;
  /** když to nejde: co s tím */ rada?: string;
  /** tvář člověka místo ikony */ por?: string;
  /** otevře další nabídku */ sub?: string;
  zl?: boolean;
}
/** Co hráč člověku vzal: přímo ten kus v batohu, kolik jich bylo a kolik nábojů v něm. */
export interface Sebrane {
  s: St;
  n: number;
  z: number;
}
export interface Odp {
  t: string;
  ev?: 'boj' | 'pryc' | 'obchod' | 'nabor' | 'dar' | 'vede';
  got?: St[];
  /** co se právě poznalo o povaze */ rys?: string;
  /** drobný řádek pod větou */ pozn?: string[];
  ok?: boolean;
}
export { JIDLO_DARY as JIDLO_DAR, CO_DAR as DARKY } from '../data/lide';
const POH_CLOVEK = [
    'Tam jsem {vyrostl|vyrostla}. Vezmi si ji, ty se tam možná dostaneš.',
    'Znám ji nazpaměť, klidně si ji nech.',
    'Chci, aby ji někdo viděl na tom místě. Já už tam nedojdu.'
  ],
  POH_STRAZCE = ['Nechal ji tu někdo, kdo šel dál. Třeba ho potkáš.', 'Tady se ještě svítí. Jak je to tam, nevím. Běž se podívat.'];
/** Kdo má dnes naspěch, odpoví na dvě otázky a dost, ať jsou jakékoliv. */
const spech = (n: Npc) =>
  nalada(n.c!) === 'spech' && ['tip', 'zpravy', 'osobe', 'lidi'].reduce((a, k) => a + (n.hot[k] || 0), 0) > 1 ? 'dnes už spěchá' : undefined;
const vlidne = (n: Npc) => (um('recVlidne') ? 1 : 0) + n.mood;
const nej = (c: Clovek): [Dov, number] => (Object.entries(c.dov).sort((a, b) => b[1]! - a[1]!)[0] || ['mec', 5]) as any;
/** Dá se to dát z ruky? Co je zamčené, vylepšené nebo pojmenované, to se ani nenabídne. */
export const jdeDat = (s: St) => !svoje(s) && !jeZam(s);
/** Který kus to je: výbava leží v batohu po kusech, ostatní na hromádce. */
export const klicKusu = (s: St) =>
  it(s).slot ? [s.i, s.q || 0, s.o || 0, s.z || 0, String(s.m || '')].join('~') : s.i === 'esus' ? 'esus~' + coJeTo(s) : s.i;
/** Dárek, který patří zákazníkovi: napřed se řekne, o co hráč přijde, a teprve druhý klik ho opravdu dá. */
/** Malým pod věcí, kterou hráč jen veze. */
export const ZE_ZAK = 'patří k zakázce';
export function zeZakazky(id: string, i?: string): Moz[] {
  const z = i && mojeZak().find(z => z.i === i && (z.typ === 'odvoz' || z.typ === 'tajny'));
  if (!i || !z) return [];
  return [
    {
      id,
      cs: 'Dát i tak',
      ic: 'gift',
      im: i,
      zl: true,
      // o co jde, stojí přímo na tlačítku: na telefonu se vysvětlivka sama neukáže. Couvne se tlačítkem Zpět pod tím
      pod: `bude chybět zákazníkovi, pokuta ${cz(z.pok)} ₽`,
      t: `Zakázka: ${zakJm(z)}. Jeden kus ti bude chybět, a když ho neseženeš, propadne ti ${cz(z.pok)} ₽.`
    }
  ];
}
/** Nabídka. sub = rozbalená skupina. */
export function moznosti(G: Hra, u: Unit, sub = ''): Moz[] {
  const n = u.npc!,
    c = n.c!,
    o: Moz[] = [];
  if (!c || c.mrtvy) return [];
  if (sub.startsWith('zas:')) {
    const id = sub.slice(4);
    return zeZakazky(id, id === 'prani' ? c.pn! : S.inv.find(s => 'dej:' + klicKusu(s) === id)?.i);
  }
  if (sub === 'dat') {
    // třetí dárek zavře nabídku, i když je zrovna otevřená
    if ((n.hot.dar || 0) > 2) return [{ id: 'nic', cs: 'Dneska už si nic nevezme', ic: 'x', off: 'zkus to zítra' }];
    const L = S.inv.filter(s => jdeDat(s) && (JIDLO_DARY.includes(s.i) || CO_DAR.includes(s.i) || s.i === c.pn));
    for (const s of L.sort((a, b) => val({ ...a, n: 1 }) - val({ ...b, n: 1 }))) {
      const cizi = zeZasilky(s.i, 1) > 0;
      o.push({
        // co patří zákazníkovi, to se nedá jedním klikem: napřed se řekne, o co hráč přijde
        id: (cizi ? '>zas:' : '') + 'dej:' + klicKusu(s),
        cs: it(s).cs,
        // stejná věc může být v batohu vícekrát: ať je vidět, kterou dává
        pod: cizi ? ZE_ZAK : it(s).slot ? QN[s.q || 0] + ((s.o || 0) > 4 ? `, opotřebení ${Math.round(s.o!)} %` : '') : undefined,
        ic: 'gift',
        im: s.i,
        n: s.n,
        zl: cizi,
        t: cizi ? 'Patří k nákladu, který vezeš na zakázku.' : n.hot.dar ? 'Dáš jeden kus. Dneska už potěší míň.' : 'Dáš jeden kus.',
        off: radsiNe(s) && s.i !== c.pn ? 'tohle nikdo jíst nebude' : undefined
      });
    }
    if (!o.length) o.push({ id: 'nic', cs: 'Nemáš co dát', ic: 'x', off: 'jídlo, tabák, čaj, drobnosti' });
    return o;
  }
  if (sub === 'ptat') {
    o.push({ id: 'tip', cs: 'Kde něco je?', ic: 'search', t: 'Označí byt na mapě. Lhář si vymýšlí.', off: n.hot.tip ? 'to už víš' : spech(n) });
    o.push({ id: 'zpravy', cs: 'Co je nového?', ic: 'note', t: 'Nájezdy a co se povídá.', off: n.hot.zpravy ? 'to už víš' : spech(n) });
    o.push({
      id: 'osobe',
      cs: 'A co ty?',
      ic: 'person',
      t: 'Poznáš povahu nebo co umí. Někdy víc.',
      off: (n.hot.osobe || 0) > 2 ? 'víc neřekne' : spech(n)
    });
    o.push({ id: 'lidi', cs: 'Kdo tu ještě je?', ic: 'people', t: 'Kdo bydlí poblíž a jaký je.', off: n.hot.lidi ? 'to už víš' : spech(n) });
    if (c.rec || neumiJidla().length)
      o.push({
        id: 'recept',
        cs: 'Znáš nějaký recept?',
        ic: 'pot',
        t: 'Naučí tě jedno jídlo, které ještě neumíš.',
        off: c.rec ? 'víc jich nezná' : (c.dov.var || 0) < 25 && c.vek < 50 && c.vz < 15 ? 'až se poznáte líp' : undefined
      });
    const nov = cerstva(c.name);
    o.push({
      id: 'novina',
      cs: 'Říct novinu',
      ic: 'note',
      t: nov ? `„${nov}“` : 'Co jsi zažil[|a] v posledních dnech.'.replace('[|a]', S.zena ? 'a' : ''),
      off: !nov ? 'nic čerstvého nevíš' : n.hot.novina ? 'už to slyšel' + (c.f ? 'a' : '') : undefined
    });
    return o;
  }
  if (sub === 'spolu') {
    const kar = ochota(n, 'karty'),
      max = Math.min(50, Math.floor(S.rub), n.rub),
      st = max >= 50 ? 50 : max >= 20 ? 20 : max >= 5 ? 5 : 0;
    o.push({
      id: 'karty',
      cs: st ? `Kostky o ${st} ₽` : 'Kostky',
      ic: 'dice',
      p: kar.p,
      z: kar.z,
      off: !st ? (S.rub < 5 ? 'nemáš na sázku' : 'nemá na sázku') : (n.hot.karty || 0) > 2 ? 'už má dost' : undefined
    });
    o.push({
      id: 'durak',
      cs: 'Karty: durak',
      ic: 'karty',
      t: 'O peníze, o věc, o to, co ví, nebo jen tak.',
      off: (n.hot.durak || 0) > 2 ? 'už má dost' : undefined
    });
    o.push({
      id: 'vodka',
      cs: 'Napít se spolu',
      ic: 'vodka',
      im: 'vodka',
      t: 'Rozváže jazyk oběma.',
      off: zRuky([S.inv], 'vodka') ? (maRys(c, 'stridmy') || !n.hot.vodka ? undefined : 'dnes stačilo') : proNedam([S.inv], 'vodka') || 'chybí vodka'
    });
    o.push({
      id: 'caj',
      cs: 'Uvařit čaj',
      ic: 'cup',
      im: 'caj',
      t: 'Zahřeje, nikoho neurazí.',
      off: !zRuky([S.inv], 'caj')
        ? proNedam([S.inv], 'caj') || 'chybí čaj'
        : !kPraci(S.inv, 'caj')
          ? 'zbylo jen svěřené'
          : n.hot.caj
            ? 'dnes stačilo'
            : procNeCaj(G, uSebe(G, u)) || undefined
    });
    o.push({
      id: 'vecere',
      cs: 'Najíst se spolu',
      ic: 'pot',
      im: 'esus',
      t: naDvaTip([S.inv], c.id, c.name.split(' ')[0], c.f),
      off: procNeNaDva([S.inv], c.id, n.hot.vecere)
    });
    const sach = has(S.inv, 'sachy') || (G.isHome() && has(S.store, 'sachy'));
    if (sach || has(S.store, 'sachy'))
      o.push({
        id: 'sachy',
        cs: 'Šachy',
        ic: 'sachy',
        im: 'sachy',
        t: 'Hodina ticha. Poznáte se líp.',
        off: !sach ? 'máš je doma' : n.hot.sachy ? 'dnes už ne' : undefined
      });
    const nastroj = nastrojU();
    if (nastroj)
      o.push({ id: 'hudba', cs: 'Zahrát', ic: 'music', im: nastroj, t: 'Zlepší náladu všem okolo.', off: n.hot.hudba ? 'dnes už ne' : undefined });
    return o;
  }
  if (sub === 'tlak') {
    const h = ochota(n, 'hrozba'),
      k = ochota(n, 'ukecat');
    o.push({
      id: 'hrozit',
      cs: 'Pohrozit',
      ic: 'threat',
      p: h.p,
      z: h.z,
      zl: true,
      t: 'Vezmeš část věcí a peněz. Nebo se vysměje a jde, nebo se začne prát. Zlobit se bude i město.'
    });
    if (n.goods.length)
      o.push({
        id: 'ukecat',
        cs: 'Vyprosit něco',
        ic: 'conv',
        p: k.p,
        kl: 'ukec',
        z: k.z,
        off: n.hot.ukecat ? 'podruhé ne' : undefined,
        t: 'Jednu věc zadarmo.'
      });
    if (n.goods.length && (has(S.inv, 'odznak') || has(S.inv, 'propustka') || S.uc.some(x => x.id === 'maska')) && !stranka('pravda')) {
      const p = Math.round(
        clamp(28 + mod('talk') - (maRys(c, 'chytry') ? 18 : 0) + (maRys(c, 'prostoduchy') ? 25 : 0) - (maRys(c, 'podezrivy') ? 20 : 0), 4, 95)
      );
      o.push({
        id: 'urad',
        cs: '„Kontrola!“',
        ic: 'badge',
        p,
        kl: 'urad',
        zl: true,
        t: `S odznakem vypadáš úředně. ${n.goods.length > 1 ? 'Odevzdá dvě věci.' : 'Odevzdá to poslední, co má.'}`,
        off: n.hot.urad ? 'poznal by to' : undefined
      });
    }
    if (smiOkrast(G, u))
      o.push({ id: 'okrast', cs: 'Sáhnout do kapsy', ic: 'hand', p: sanceOkrast(G, u), kl: 'kapsa', zl: true, t: 'Když tě chytí, je zle.' });
    return o;
  }
  // parta je plná: hráč vybere, kdo novému uvolní místo, nebo ho pošle napřed domů
  if (sub === 'misto') {
    if (vede(G, u)) return o;
    const plat = c.prani === 'prace' ? 0 : n.hot.plat || 0,
      a = plat || c.prani === 'prace' ? undefined : ochota(n, 'nabor'),
      off = n.hot.nabor && !plat ? 'dnes už ne' : plat > S.rub ? `máš jen ${Math.floor(S.rub)} ₽` : undefined;
    for (const { q, jak } of zaKoho())
      o.push({
        id: 'misto:' + q.id,
        cs: q.name,
        por: q.por,
        ic: jak === 'domu' ? 'home' : 'exit',
        p: a?.p,
        kl: 'nabor',
        z: a?.z,
        off,
        pod: `uvolní místo, ${jak === 'domu' ? 'jde domů' : 'odejde nadobro'}`,
        zl: jak === 'pryc',
        t:
          jak === 'domu'
            ? 'Vrátí se domů po svých a počká tam.'
            : manzel(q)
              ? `Odejde nadobro a s ${q.f ? 'ní' : 'ním'} i ${manzel(q)!.name}. Jsou svoji.`
              : 'Odejde nadobro. Co má od tebe na sobě, to ti nechá.'
      });
    if (kamNovy() === 'doma')
      o.push({
        id: plat ? 'plat' : 'nabrat',
        cs: 'Ať počká doma',
        ic: 'home',
        pod: 'parta zůstane, jaká je',
        p: a?.p,
        kl: 'nabor',
        z: a?.z,
        off,
        t: 'Půjde napřed k tobě domů a počká tam.'
      });
    return o;
  }
  // hlavní nabídka
  const kam = kamNovy(),
    // kdo se stará o ostatní, ten s hráčem neodejde, ani kdyby mu někdo uvolnil místo
    stara = vede(G, u),
    plna = !stara && kam !== 'parta' && zaKoho().length > 0,
    kamPujde =
      kam === 'parta'
        ? 'Půjde rovnou s tebou.'
        : plna
          ? `${volnoJmen() < 1 ? 'Víc lidí zatím neuživíš.' : 'Parta je plná.'} Vybereš, kdo ${c.f ? 'jí' : 'mu'} uvolní místo.`
          : kam
            ? 'Počká na tebe doma.'
            : '',
    vymena = plna ? { id: '>misto', sub: 'misto' } : {};
  if ((n as any).sebral?.length)
    o.push({ id: 'vratit', cs: 'Vrátit věci', ic: 'swap', t: 'Nechá si, co měl' + (c.f ? 'a' : '') + '. Zapamatuje si to.' });
  const sm = dluznik.podle(n.dluzi);
  if (n.id === 'trh')
    o.push({
      id: 'trh',
      cs: 'Tržiště',
      ic: 'scales',
      t: 'Zboží ve velkém, zakázky, půjčky.',
      off: trhZavren() ? 'zákaz vycházení, otevře v 7:00' : undefined
    });
  if (sm) {
    const h = ochota(n, 'hrozba');
    o.push({
      id: 'vymahat',
      cs: `Vymáhat ${sm.kolik} ₽`,
      ic: 'coin',
      p: clamp(h.p + 22, 10, 96),
      kl: 'vymahat',
      z: h.z,
      off: n.hot.vymahat ? 'dnes už ne' : undefined,
      t: 'Zaplatí všechno, nebo se začne prát.'
    });
    o.push({ id: 'splatky', cs: `Splátky: ${Math.round(sm.kolik * 0.55)} ₽`, ic: 'swap', t: 'Dostaneš půlku a neudělá to zle.' });
    o.push({ id: 'odpustit', cs: 'Odpustit dluh', ic: 'heart2', t: 'Nikdo tomu neuvěří.' });
  }
  const uk = S.lide[c.id] ? ukolOd(c.id) : undefined;
  const hl = hledany(G, n.id);
  if (hl) o.unshift({ id: 'nasel', cs: 'Poslat domů', ic: 'home', t: `${S.lide[hl.kdo!]?.name.split(' ')[0] || 'Doma'} hledá, kam zmizel.` });
  if (uk?.hot) o.push({ id: 'hotovo', cs: 'Je to hotové', ic: 'check', t: ukolCs(uk) });
  else if (c.prani && !uk) {
    const p = c.prani;
    if (p === 'vec' || p === 'lek')
      o.push({
        id: zRuky([S.inv], c.pn!) && zeZasilky(c.pn!, 1) ? '>zas:prani' : 'prani',
        pod: zRuky([S.inv], c.pn!) && zeZasilky(c.pn!, 1) ? ZE_ZAK : undefined,
        cs: 'Dát: ' + it(c.pn!).cs,
        ic: 'gift',
        im: c.pn,
        off: zRuky([S.inv], c.pn!) ? undefined : proNedam([S.inv], c.pn!) || 'nemáš u sebe',
        t: praniJak(c)
      });
    else if (p === 'dluh')
      o.push({
        id: 'prani',
        cs: `Zaplatit ${c.pn} ₽`,
        ic: 'coin',
        off: S.rub >= +c.pn! ? undefined : `máš jen ${Math.floor(S.rub)} ₽`,
        t: praniJak(c)
      });
    else if (p === 'prace')
      o.push({ id: 'nabrat', cs: 'Práce by byla', ic: 'hammer', p: 100, off: kam || plna ? undefined : PLNO, t: kamPujde, ...vymena });
    else if (p === 'hrob') {
      const t = ['krumpac', 'lopatka'].find(i => has(S.inv, i) || Object.values(S.eq).some(s => s?.i === i));
      o.push({
        id: 'prani',
        cs: 'Vykopat hrob',
        ic: 'hrob',
        im: t || 'lopatka',
        off: t ? undefined : 'chybí lopatka nebo krumpáč',
        t: temp() < 0 ? 'Hodina a půl v mrazu.' : 'Hodina a půl s lopatou.'
      });
    } else if (p === 'spolecnost') o.push({ id: '>spolu', cs: 'Posedět spolu', ic: 'cup', sub: 'spolu', t: praniJak(c) });
    else
      o.push({
        id: 'slib',
        cs: SLIB[p]?.replace('{co}', MESTO[c.pn!]?.cs || '?') || 'Slíbit pomoc',
        ic: 'quest',
        pod: slibChce(c),
        off: slibNe(c, G) || undefined,
        t: praniJak(c) + ' ' + BEZ_TERMINU
      });
  } else if (uk) o.push({ id: 'nic', cs: ukolCs(uk), ic: uk.ic, off: 'ještě to není' });
  // co ukradl, to už prodal nebo prohrál: není co vracet ani brát
  if (c.taj === 'zlodej' && !n.goods.some(s => s.i === 'hodinky')) c.taj = c.tajz = undefined;
  if (c.taj && c.tajz)
    for (const [id, cs, ic] of tajD(c).o) {
      // o tentýž lék už prosí: dvakrát se nedává
      if (id === 'lecit' && c.prani === 'lek' && c.pn === 'penicilin') continue;
      o.push({
        id: 'taj:' + id,
        cs: veta(cs, c.f, id === 'slibit' ? MESTO[kamDomu(c)].cs : ''),
        ic,
        off: G && (id === 'mapa' && tajnaCesta() < 0 && !G.maTip() ? 'tady už každý vchod znáš' : tajOff(id, c)),
        pod: id === 'slibit' ? slibChce({ ...c, prani: 'domu', pn: kamDomu(c) }) : undefined,
        t: id === 'slibit' ? `Pojede s tebou a v partě místo nezabere. ${BEZ_TERMINU}` : 'Víš o ' + (c.f ? 'ní' : 'něm') + ' něco navíc.',
        zl: ['udat', 'vyhnat', 'vzit'].includes(id)
      });
    }
  if (n.goods.length || n.trader)
    o.push({
      id: 'obchod',
      cs: n.id === 'trh' ? 'Kus za kus' : 'Obchod',
      ic: n.id === 'trh' ? 'swap' : 'scales',
      t: `${n.id === 'trh' ? 'Výměna z ruky do ruky. ' : ''}Má ${mn(n.goods.length, 'druh věcí', 'druhy věcí', 'druhů věcí')} a ${n.rub} ₽.`
    });
  if (pohU(n)) o.push({ id: 'pohled', cs: 'Co je to za obrázek?', ic: 'foto', t: 'Drží v ruce starou pohlednici.' });
  o.push({ id: '>ptat', cs: 'Zeptat se', ic: 'talk', sub: 'ptat', t: 'Kdo to je, co ví a co potřebuje.' });
  o.push({
    id: '>dat',
    cs: 'Dát něco',
    ic: 'gift',
    sub: 'dat',
    off: (n.hot.dar || 0) > 2 ? 'dneska už si nic nevezme' : undefined,
    t: 'Jídlo, čaj, drobnost, nebo to, o co si řekne. Zapamatuje si to.'
  });
  // s tím, kdo se před chvílí vzdal, se nesedí u čaje a nic neučí
  const nepritel = !!n.byl && c.vz < 24;
  if (c.prani !== 'spolecnost' && !nepritel)
    o.push({ id: '>spolu', cs: 'Posedět spolu', ic: 'cup', sub: 'spolu', t: 'Karty, čaj, vodka nebo šachy. Poznáte se.' });
  if (!n.hired && c.prani !== 'prace') {
    const a = ochota(n, 'nabor'),
      plat = n.hot.plat;
    if (plat)
      o.push({
        id: 'plat',
        cs: `Najmout za ${plat} ₽`,
        ic: 'coin',
        off: S.rub < plat ? `máš jen ${Math.floor(S.rub)} ₽` : kam || plna ? undefined : PLNO,
        t: kamPujde,
        ...vymena
      });
    else
      o.push({
        id: 'nabrat',
        cs: 'Pojď se mnou',
        ic: 'people',
        p: a.p,
        kl: 'nabor',
        z: a.z,
        off: kam || plna ? (n.hot.nabor ? 'dnes už ne' : undefined) : PLNO,
        t: (znaJmeno(n) ? `Umí: ${DOVCS[nej(c)[0]].toLowerCase()}. ` : 'Co umí, se teprve ukáže. ') + kamPujde,
        ...vymena
      });
    // bydlet může přijít kdokoliv, na to nemusí umět nic
    if (domov())
      o.push({
        id: 'pozvat',
        cs: 'Pozvat domů',
        ic: 'home',
        p: clamp(a.p + 25, 10, STROP),
        kl: 'nabor',
        z: [...a.z, ['svítí se tam', 25]],
        off: bydliDoma(c) ? 'už u tebe bydlí' : !volnoDoma() ? 'doma není volný byt' : n.hot.zvan ? 'dnes už ne' : undefined,
        t: 'Bude u tebe bydlet a doma pomůže, s čím bude třeba.',
        rada: volnoDoma() ? undefined : 'Byty přibudou, když doma v dalším vchodě opravíš proud a topení.'
      });
  }
  const [d, v] = nej(c);
  if (v >= 30 && v > S.dov[d] + 6 && !n.hot.uc && !nepritel && (c.zn.length || n.known))
    o.push({
      id: 'uc',
      cs: `Naučit se: ${DOVCS[d].toLowerCase()}`,
      ic: 'book',
      off: S.rub >= cenaUceni(c, v) ? undefined : `stojí ${cenaUceni(c, v)} ₽`,
      t: `Hodina a ${cenaUceni(c, v)} ₽. Má ${Math.round(v)}, ty ${Math.floor(S.dov[d])}.`
    });
  o.push({ id: '>tlak', cs: 'Přitlačit', ic: 'fist', sub: 'tlak', zl: true, t: 'Pohrozit, vyprosit něco, sáhnout do kapsy.' });
  // ani domů na druhý konec Svazu: bez něj by se tu zhaslo
  if (stara)
    for (const q of o) if (['nabrat', 'plat', 'pozvat', 'taj:slibit'].includes(q.id) || (q.id === 'slib' && c.prani === 'domu')) q.off = stara;
  return [...uMista(G, u), ...o];
}
/** Proč se do party nemůže nikdo přidat. */
/** Není s kým místo vyměnit. */
const PLNO = 'tvoji lidé jsou na výpravě';
/** Je hráč v bytě toho, s kým mluví? Tam se čaj uvaří na jeho sporáku; na schodech ne. */
const uSebe = (G: Hra, u: Unit) => !!G.floor && obytny(G.floor.b) && (G.floor.room(u.x, u.z)?.flat || 0) > 0;
/** Poslední zápis v deníku, dokud je čerstvý: dá se vyprávět dál. */
export const cerstva = (/** komu se vypráví */ komu = ''): string => {
  const L = (S.denik || []) as [number, string, string][];
  // co se stalo jemu samotnému, to mu hráč jako novinku neřekne
  for (let i = L.length - 1; i >= 0 && S.t - L[i][0] < 4320; i--) if (!komu || !L[i][2].includes(komu)) return L[i][2].replace(/\.$/, '');
  return '';
};
const cenaUceni = (c: Clovek, v: number) => Math.round((8 + v * 0.5) * (1 - clamp(c.vz, 0, 80) / 100));
export const tajOff = (id: string, c: Clovek, Z: St[][] = [S.inv]): string | undefined =>
  id === 'slibit' && ukolOd(c.id)
    ? 'nejdřív splň, cos už slíbil' + (S.zena ? 'a' : '')
    : id === 'zaplatit' && S.rub < 40
      ? 'chce to 40 ₽'
      : id === 'lecit' && !zRuky(Z, 'penicilin')
        ? proNedam(Z, 'penicilin') || 'chybí penicilin'
        : // s horečkou se nikam nejede a slib by zakryl, že potřebuje lék
          id === 'slibit' && c.nem
          ? 'napřed ho postav na nohy'.replace('ho', c.f ? 'ji' : 'ho')
          : undefined;
/** Hráče to složilo uprostřed řeči: nikdo už nic neřekne a nikdo nic nedostane. */
const PADL: Odp = { t: '…' };
/** Co se stane po volbě. Co se přitom o povaze ukáže, to si hráč pamatuje, ať na to přišel jakkoliv. */
export function odpovez(G: Hra, u: Unit, id: string, kus?: St): Odp {
  const o = odpoved(G, u, id, kus);
  if (o.rys) {
    odhal(u.npc!.c!, o.rys);
    u.npc!.known = true;
  }
  return o;
}
/** Na co se dá zahrát: nástroj v batohu i kytara, která zrovna slouží jako zbraň. */
const nastrojU = (): string =>
  has(S.inv, 'harmonika') ? 'harmonika' : has(S.inv, 'kytara') || S.eq.zbran?.i === 'kytara' || S.eq.zbran2?.i === 'kytara' ? 'kytara' : '';
function odpoved(G: Hra, u: Unit, id: string, kus?: St): Odp {
  const n = u.npc!,
    c = n.c!,
    f = c.f,
    jm = c.name.split(' ')[0],
    m = moznosti(G, u)
      .concat(moznosti(G, u, 'tlak'), moznosti(G, u, 'spolu'), moznosti(G, u, 'misto'))
      .find(x => x.id === id),
    pryc = () => {
      if (dluznik.zrus(n.dluzi)) G.ui.toast('Dlužník zmizel i s dluhem', 'coin', -1);
      n.dluzi = undefined;
      n.left = true;
      n.gone = true;
      G.c.met[n.id] = 1;
      if (Object.values(G.c.adr || {}).includes(n.id)) prepocti(G);
    },
    zjisti = (s = 1) => {
      const x = poznej(c, s);
      if (x) n.known = true;
      return x || undefined;
    },
    /** Uběhne čas, který spolu strávili. Koho to mezitím složilo, ten nic nedostal, nic se nedozvěděl a nic nezvládl. */ hrej = (min: number) => {
      G.pass(min);
      return !G.poSmrti();
    };
  uloz(c);
  if (id === 'obchod') return { t: '', ev: 'obchod' };
  if (id === 'mistoL') return navstev(G, u);
  if (n.dluzi && ['vymahat', 'splatky', 'odpustit'].includes(id)) {
    const sm = dluznik.podle(n.dluzi),
      konec = () => {
        dluznik.zrus(n.dluzi);
        n.dluzi = undefined;
      };
    if (!sm) return { t: '' };
    if (id === 'vymahat') {
      n.hot.vymahat = 1;
      if (!hod(m?.p ?? 50, 'vymahat').ok) {
        G.naNoze(u);
        return { t: 'Peníze nemám. Ale nůž jo.', ev: 'boj', ok: false };
      }
      konec();
      kapsa(sm.kolik);
      povest('m', -3);
      cvic('rec', 40, 'dluh');
      audio.sfx('mince');
      stat('vymozeno', sm.kolik);
      return { t: 'Na. A už nechoď.', ok: true, pozn: ['+' + sm.kolik + ' ₽'] };
    }
    konec();
    if (id === 'splatky') {
      kapsa(Math.round(sm.kolik * 0.55));
      povest('m', 2);
      cvic('obc', 30, 'dluh');
      audio.sfx('mince');
      return { t: 'Tohle je férový.', ok: true, pozn: ['+' + Math.round(sm.kolik * 0.55) + ' ₽'] };
    }
    povest('m', 9);
    c.vz = clamp(c.vz + 45, -100, 100);
    zrusUc('svedomi');
    pamatuj(c, 'pomohl');
    return { t: rekni('dik', f), ev: 'dar', ok: true };
  }
  if (id === 'nasel') {
    const uk = hledany(G, n.id);
    if (!uk) return { t: '…' };
    nalezen(G, uk);
    pamatuj(c, 'pomohl');
    pryc();
    return {
      t: 'Ona mě hledá? Myslel jsem, že už nikdo. Jdu.'.replace('Ona mě hledá', S.lide[uk.kdo!]?.f === false ? 'On mě hledá' : 'Ona mě hledá'),
      ev: 'pryc',
      ok: true
    };
  }
  if (id === 'hotovo') {
    const uk = ukolOd(c.id)!;
    const r = splnPrani(G, c);
    if (!r) return { t: 'A kde to máš?' };
    S.ukoly = S.ukoly!.filter(x => x !== uk);
    // kdo se dozvěděl to nejhorší, neděkuje a nechlubí se
    if (uk.zle) return { t: veta('Já to tušil{|a}. Aspoň vím, kde je. Vezmi si to, bylo to pro něj.', f), got: r.got, ev: 'dar', ok: true };
    audio.sfx('loot_rare');
    return { ...r, ev: 'dar', ok: true };
  }
  if (id === 'pohled') {
    if (!hrej(4)) return PADL;
    const p = pohOd(n);
    c.vz = clamp(c.vz + 4, -100, 100);
    return { t: veta(R.pick(n.id === 'div' ? POH_STRAZCE : POH_CLOVEK), f), ev: 'dar', ok: true, pozn: p ? ['Pohlednice: ' + p.cs] : [] };
  }
  if (id === 'slib') return { t: slib(G, c), ...(c.prani === 'domu' ? (pryc(), { ev: 'pryc' as const }) : {}) };
  if (id === 'prani') {
    if (c.prani === 'dluh') {
      if (S.rub < +c.pn!) return { t: 'Tolik nemáš.' };
      kapsa(-+c.pn!);
    }
    if (c.prani === 'hrob') {
      if (!hrej(90)) return PADL;
      if (temp() < 8) S.warm = clamp(S.warm - 16, 0, 100);
      else S.water = clamp(S.water - 10, 0, 100);
      S.nrg = clamp(S.nrg - 14, 0, 100);
      zrusUc('svedomi');
      povest('f:verici', 5);
      pohrbeno(G, c);
    }
    const predal = c.prani === 'vec' || c.prani === 'lek',
      r = splnPrani(G, c, kus);
    if (!r) return { t: 'A kde to máš?' };
    // předaná věc je dar, ať o ni prosil, nebo ne
    if (predal) obdarovan(c.id);
    const x = zjisti(2);
    audio.sfx('loot_rare');
    return {
      t: c.vz > 40 && R.ch(0.4) ? rekni('dik', f) + ' ' + r.t : rekni('dik', f),
      got: r.got,
      ev: 'dar',
      rys: x,
      ok: true,
      pozn: r.got.length ? [] : [r.t]
    };
  }
  if (id.startsWith('taj:'))
    return tajemstvi(G, c, id.slice(4), {
      vz: x => (c.vz = clamp(c.vz + x, -100, 100)),
      pryc,
      Z: [S.inv],
      hodinky: () => ukradene(n),
      spion: () => hod(ochota(n, 'ukecat').p + 15, 'spion').ok
    });
  // dal zrovna to, po čem toužil: to je splněné přání, ne dárek
  if (id.startsWith('dej:')) {
    const s = S.inv.find(s => jdeDat(s) && klicKusu(s) === id.slice(4));
    if (!s) return { t: 'Nemáš to.' };
    if (s.i === c.pn && (c.prani === 'vec' || c.prani === 'lek') && !ukolOd(c.id)) return odpovez(G, u, 'prani', s);
    if ((n.hot.dar || 0) > 2) return { t: 'Dneska už ne. Nech si to.' };
    return dar(G, n, s, pryc, zjisti);
  }
  if (id === 'vratit') {
    const L = (n as any).sebral as Sebrane[];
    (n as any).sebral = undefined;
    let zpet = 0;
    for (const { s: vzaty, z, n: kolik } of L) {
      // vrací se přesně ten kus, který mu hráč vzal. Když ho už nemá nebo si ho nechal pro sebe, jiný podobný za něj nedá
      const s = S.inv.includes(vzaty) ? vzaty : it(vzaty).slot ? undefined : S.inv.find(q => q.i === vzaty.i && !svoje(q));
      if (!s || svoje(s)) continue;
      const x = take(S.inv, s, Math.min(kolik, s.n))!,
        navic = (x.z || 0) - z;
      // náboje, které hráč do zbraně dal sám, zůstanou jemu
      if (navic > 0 && it(x).ammo) (add(S.inv, { i: it(x).ammo!, n: navic }), (x.z = z));
      add(n.goods, x);
      zpet += x.n;
    }
    if (!zpet) return { t: R.pick(['A kde to máš?', 'Prázdné ruce. Aha.']) };
    pamatuj(c, 'pomohl');
    c.vz = clamp(c.vz + 14, -100, 100);
    povest('m:' + obecM(S.city), 3);
    stat('milost');
    for (const q of S.parta) if (maRys(q, 'pobozny')) q.ver = clamp((q.ver ?? 50) + 6, 0, 100);
    return { t: R.pick(['Vážně? Tak… děkuju.', 'Tohle nikdo nedělá.', 'Budu si tě pamatovat.']), ok: true, rys: zjisti() };
  }
  if (id === 'novina') {
    n.hot.novina = 1;
    if (!hrej(8)) return PADL;
    cvic('rec', 14, 'novina' + c.id);
    const z = maRys(c, 'zvedavy');
    c.vz = clamp(c.vz + (z ? 26 : 5), -100, 100);
    n.mood += z ? 2 : 0.5;
    if (z) {
      c.zn.includes('zvedavy') || c.zn.push('zvedavy');
      n.known = true;
    }
    return {
      t: z
        ? R.pick(['Ne! Vážně? A co bylo dál?', 'Tohle musím vyprávět všem.', 'Přijď zítra. A zase něco řekni.'])
        : R.pick(['Hm. Tak se to tedy stalo.', 'Tady se to nedozví nikdo.', 'Aspoň něco nového.']),
      rys: z ? 'zvedavy' : zjisti(),
      ok: true
    };
  }
  if (id === 'recept') {
    if (!hrej(10)) return PADL;
    const j = naucJidlo(undefined, c);
    c.rec = 1;
    if (!j) return { t: rekni('nic', f) };
    cvic('var', 20, 'recept' + c.id);
    audio.sfx('paper');
    return { t: rukopis(), pozn: ['Nový recept: ' + j], rys: zjisti(), ok: true };
  }
  if (id === 'tip' || id === 'zpravy' || id === 'osobe' || id === 'lidi') {
    n.hot[id] = (n.hot[id] || 0) + 1;
    n.asked = 1;
    if (!hrej(4)) return PADL;
    cvic('rec', 8, 'ptat' + c.id);
    if (id !== 'osobe' && ((maRys(c, 'mlcenlivy') && R.ch(0.7)) || (maRys(c, 'podezrivy') && c.vz < 10 && R.ch(0.5))))
      return { t: rekni('nic', f), rys: zjisti() };
    if (id === 'tip') {
      const t = G.tip(n);
      return t ? { t, rys: zjisti(), ok: true } : { t: rekni('nic', f) };
    }
    if (id === 'zpravy') return { t: G.drb(maRys(c, 'lhar')), rys: zjisti(), ok: true };
    if (id === 'lidi') return { t: G.kdoTuJe(maRys(c, 'lhar'), c), rys: zjisti(), ok: true };
    const s = ochota(n, 'tajemstvi');
    if (c.taj && !c.tajz && (um('recTajemstvi') || hod(s.p, 'taj').ok)) {
      c.tajz = 1;
      c.vz = clamp(c.vz + 5, -100, 100);
      audio.sfx('paper', { vol: 0.8 });
      return { t: tajRec(c) + ' ' + rekni('tajne', f), pozn: [veta(tajD(c).cs, f)], ok: true };
    }
    // Zpovědníkovi se svěří i ten, kdo nic netají: ukáže byt v domě, o kterém něco ví, a nelže
    if (!c.taj && !c.svr && um('recTajemstvi')) {
      const t = G.dejTip(R.w({ zasoby: 46, leky: 20, zbrane: 16, cennosti: 18 }), false, G.floor?.b.id ?? -1);
      if (t) {
        c.svr = 1;
        audio.sfx('paper', { vol: 0.8 });
        return { t: R.pick(['Tohle víš jen ty. ', 'Tobě to řeknu. ', 'Nikomu to neříkej. ']) + t, rys: zjisti(3), ok: true };
      }
    }
    const x = zjisti(3);
    if (n.hot.osobe === 1) return { t: veta(praceRec(c), f), rys: x, ok: true };
    if (n.hot.osobe === 2) return { t: veta(nocRec(c), f), rys: x, ok: true };
    return { t: c.prani ? praniRec(c) : R.pick(['Nic zvláštního. Žiju.', 'Nemám nikoho. A ty?', 'Zeptej se na něco veselejšího.']), rys: x };
  }
  if (id === 'karty') {
    const st = +(/(\d+)/.exec(m?.cs || '')?.[1] || 5);
    n.hot.karty = (n.hot.karty || 0) + 1;
    // oba vklady leží na stole dřív, než se začne házet: o půlnoci je nikdo nevybere podruhé
    kapsa(-st);
    n.rub -= st;
    if (!hrej(15)) {
      // nedohrálo se: každý si bere svoje
      kapsa(st);
      n.rub += st;
      return PADL;
    }
    const v = hod(m!.p!).ok;
    if (v) kapsa(st * 2);
    else n.rub += st * 2;
    pamatuj(c, 'zahral', false);
    // osamělému stačí, že s ním někdo hrál, ať to dopadlo jakkoliv
    const spolu = (t: string) => (c.prani === 'spolecnost' ? { t: `${t} ${diky(c)}`, got: splnSpolecnost(G, c), ev: 'dar' as const } : { t });
    audio.sfx('karty');
    setTimeout(() => audio.sfx(v ? 'mince' : 'locked', { vol: 0.7 }), 650);
    if (v && stranka('kostky') && R.ch(0.12)) {
      povest('m', -4);
      c.vz = clamp(c.vz - 20, -100, 100);
      const pere = sklon(c.rysy, 'vzt') > 5;
      if (pere) G.naNoze(u);
      return { t: 'Ukaž tu kostku. …Ty podvádíš!', pozn: [`+${st} ₽`], ev: pere ? 'boj' : undefined };
    }
    if (!v && (maRys(c, 'lhar') || maRys(c, 'dlouhoprsty')) && S.a.roz >= 6 && R.ch(0.5)) {
      // jeho výhra zpátky a k tomu jeho vklad
      kapsa(st * 2);
      n.rub = Math.max(0, n.rub - st * 2);
      return {
        ...spolu(`Chytil${S.zena ? 'a' : ''} jsi mu ruku v rukávu. Platí dvojnásob.`.replace('mu', f ? 'jí' : 'mu')),
        pozn: [`+${st} ₽`],
        rys: maRys(c, 'lhar') ? 'lhar' : 'dlouhoprsty',
        ok: true
      };
    }
    return { pozn: [`${v ? '+' : '−'}${st} ₽`], rys: zjisti(1.5), ok: v, ...spolu(rekni(v ? 'vyhra' : 'prohra', f)) };
  }
  if (id === 'vecere') {
    if (!hrej(30)) return PADL;
    const J = sednoutKJidlu(G, [S.inv], c);
    if (!J) return { t: '…' };
    n.hot.vecere = 1;
    c.vz = clamp(c.vz + (J.jeho ? 24 : 12) * (nalada(c) === 'hlad' ? 1.3 : 1), -100, 100);
    n.mood += J.jeho ? 2.5 : 1.3;
    pamatuj(c, J.jeho ? 'jeho' : 'stul');
    obdarovan(c.id);
    if (J.poprve) G.xp(20);
    // kdo sedí nad vlastním jídlem, ten řekne i to, co jinak nikomu
    const svereno = J.jeho && c.taj && !c.tajz;
    if (svereno) c.tajz = 1;
    const x = zjisti(4),
      // co řekl, to zazní vždycky: i když si tím zároveň splnil přání
      t = svereno ? `${J.t} …${tajRec(c)}` : J.t,
      rekl = svereno ? [veta(tajD(c).cs, f)] : undefined;
    if (c.prani === 'spolecnost') return { t, got: splnSpolecnost(G, c), ev: 'dar', rys: x, pozn: rekl, ok: true };
    return { t, rys: x, pozn: rekl ? rekl : J.jeho ? ['Jídlo, které tě naučil' + (f ? 'a' : '')] : [], ok: true };
  }
  if (id === 'vodka' || id === 'caj' || id === 'sachy' || id === 'hudba') {
    n.hot[id] = 1;
    if (id === 'vodka' && maRys(c, 'stridmy')) {
      c.zn.includes('stridmy') || c.zn.push('stridmy');
      n.known = true;
      return { t: 'Díky, nepiju. Ale ty si dej.', rys: 'stridmy' };
    }
    if (id === 'vodka' || id === 'caj') zaplat([S.inv], [[id, 1]]);
    if (!hrej(id === 'sachy' ? 60 : id === 'vodka' ? 40 : 20)) return PADL;
    n.mood += id === 'vodka' ? 2.5 : id === 'hudba' ? 1.5 : 1.3;
    pamatuj(c, id === 'vodka' ? 'pil' : id, false);
    c.vz = clamp(c.vz + (id === 'sachy' ? 14 : 9) + (id === 'vodka' && maRys(c, 'opilec') ? 16 : 0), -100, 100);
    // komu je smutno, ten si společnost zapamatuje
    if (nalada(c) === 'smutek') c.vz = clamp(c.vz + 10, -100, 100);
    if (id === 'vodka') dejUc('opily', 420);
    if (id === 'caj') {
      dejUc('zahrati', 600);
      S.warm = clamp(S.warm + 14, 0, 100);
    }
    if (id === 'hudba') audio.sfx(nastrojU() === 'harmonika' ? 'harmonika' : 'kytara');
    if (id === 'hudba') {
      dejUc('hudba', 600);
      if (G.floor) G.calm(8, 'Hudba', 'music');
      G.units.forEach(x => x.npc && x !== u && x.vis && (x.npc.mood += 1));
    }
    cvic('rec', 14, 'sedet' + c.id);
    const x = zjisti(4);
    let t =
        id === 'vodka' ? rekni('napil', f) : id === 'sachy' ? rekni('hra', f) : id === 'hudba' ? 'Hraj. Ještě. Prosím.' : 'Cukr nemám. Ale i tak.',
      pozn: string[] = [];
    if (c.prani === 'spolecnost') return { t: diky(c), got: splnSpolecnost(G, c), ev: 'dar', rys: x, ok: true };
    if (id === 'vodka' && c.taj && !c.tajz && R.ch(0.6)) {
      c.tajz = 1;
      t = tajRec(c);
      pozn = [veta(tajD(c).cs, f)];
      audio.sfx('paper', { vol: 0.8 });
    }
    return { t, rys: x, pozn, ok: true };
  }
  if (id === 'uc') {
    const [d, v] = nej(c);
    const cena = cenaUceni(c, v);
    // za hodinu dostane zaplaceno ten, kdo učí
    kapsa(-cena);
    n.rub += cena;
    n.hot.uc = 1;
    if (!hrej(60)) return PADL;
    S.nrg = clamp(S.nrg - 6, 0, 100);
    cvic(d, 46 + (v - S.dov[d]) * 0.8);
    audio.sfx('level_up', { vol: 0.5 });
    return { t: R.pick(['Ne takhle. Takhle.', 'Znova. A pomaleji.', 'Ruce ti nelžou. Hlava jo.']), pozn: [DOVCS[d] + ' roste'], ok: true };
  }
  if (id === 'ukecat') {
    n.hot.ukecat = 1;
    cvic('rec', 20, 'ukec' + c.id);
    if (hod(m!.p!, 'ukec').ok) {
      const s = R.pick(n.goods),
        y = take(n.goods, s, 1);
      if (y) add(S.inv, y);
      return {
        t: maRys(c, 'stedry') ? 'Vem si. Nic si s sebou nevezmeme.' : 'No tak jo. Ale nikomu to neříkej.',
        got: y ? [y] : [],
        rys: zjisti(),
        ok: true
      };
    }
    n.mood -= 1;
    return { t: rekni('ne', f), rys: zjisti() };
  }
  if (id === 'urad') {
    n.hot.urad = 1;
    cvic('rec', 26, 'urad');
    if (hod(m!.p!, 'urad').ok) {
      const L: St[] = [];
      for (let i = 0; i < 2 && n.goods.length; i++) {
        const s = R.pick(n.goods),
          y = take(n.goods, s, s.n);
        if (y) (add(S.inv, y), L.push(y));
      }
      pamatuj(c, 'hrozil', false);
      return { t: 'Všechno mám v pořádku, soudruhu… Tady, prosím.', got: L, ok: true };
    }
    pamatuj(c, 'lhal');
    povest('m', -3);
    return { t: 'Ten odznak je z mléčných výrobků.', rys: zjisti() };
  }
  if (id === 'okrast') {
    if (!hrej(1)) return PADL;
    cvic('tic', 40, 'kapsa');
    const ok = hod(m!.p!, 'kapsa').ok;
    kapsaPryc(G as any, u);
    if (ok) {
      const { g, r } = zKapsy(n);
      // prázdná kapsa není kořist
      if (g || r) ukradl(u);
      return {
        t: '…Říkal' + (S.zena ? 'a' : '') + ' jsi něco?',
        got: g ? [g] : [],
        pozn: r ? [`+${r} ₽`] : g ? [] : ['Kapsa byla prázdná'],
        ok: true
      };
    }
    pamatuj(c, 'okradl');
    povest('m', -5);
    if (sklon(c.rysy, 'odv') + sklon(c.rysy, 'vzt') > 6) {
      G.naNoze(u);
      return { t: rekni('utok', f), ev: 'boj' };
    }
    // kdo okrádá hostitele, zradil, i když se kvůli tomu nikdo nepral
    zrada(G);
    pryc();
    return { t: rekni('pomoc', f), ev: 'pryc' };
  }
  if (id === 'hrozit') {
    cvic('tez', 8, 'hroz');
    if (hod(m!.p!).ok) {
      const g = n.goods.splice(0, Math.max(1, Math.ceil(n.goods.length * 0.6)));
      g.forEach(s => add(S.inv, s));
      kapsa(Math.round(n.rub * 0.7));
      const r = Math.round(n.rub * 0.7);
      n.rub -= r;
      pamatuj(c, 'hrozil');
      povest('m', -4);
      if (g.length || r) okraden(u.id);
      if (stranka('svedomi')) dejUc('svedomi', 2 * 1440);
      zrada(G);
      pryc();
      return {
        t: rekni('strach', f),
        ev: 'pryc',
        got: g,
        pozn: r ? [`+${r} ₽`] : g.length ? [] : ['Neměl' + (c.f ? 'a' : '') + ' u sebe nic'],
        ok: true
      };
    }
    pamatuj(c, 'hrozil');
    povest('m', -2);
    if (sklon(c.rysy, 'odv') + kostka(c) * 0.6 > 0) {
      G.naNoze(u);
      return { t: rekni('utok', f), ev: 'boj' };
    }
    zrada(G);
    pryc();
    return { t: rekni('smich', f), ev: 'pryc' };
  }
  if (id === 'pozvat') {
    n.hot.zvan = 1;
    cvic('vel', 14, 'pozvat');
    // čí rodina už u hráče bydlí, ten se jen vrací: podruhé se nepočítá
    const kolik = !hod(m?.p ?? 60, 'nabor').ok ? 0 : c.prist ? 1 : domuLide(1 + (hash(c.id) % 3));
    if (!kolik) return { t: rekni('ne', f), rys: zjisti() };
    uloz(c);
    c.mesto = domov();
    c.prist = 1;
    pryc();
    G.xp(20);
    return { t: rekni('stehovani', f), ev: 'nabor', ok: true, pozn: [kolik > 1 ? `Jde i s rodinou: ${kolik} lidé` : 'Jde bydlet k tobě domů'] };
  }
  const zaK = id.startsWith('misto:') ? zaKoho().find(x => x.q.id === id.slice(6)) : undefined;
  if (id === 'nabrat' || id === 'plat' || zaK) {
    const plat = id === 'plat' || (!!zaK && !!n.hot.plat && c.prani !== 'prace');
    if (m?.off || vede(G, u)) return { t: rekni('ne', f) };
    n.hot.nabor = 1;
    cvic('vel', 24, 'nabor');
    const ok = plat || c.prani === 'prace' || hod(m?.p ?? 50, 'nabor').ok;
    if (ok) {
      // místo se uvolní a zaplatí se, až když nový kývne a má kam
      const kamJde = kamNovy(zaK);
      if (kamJde && zaK) uvolniMisto(G, zaK);
      const q = kamJde ? G.recruit(n, kamJde) : null;
      if (q) {
        if (plat) kapsa(-n.hot.plat);
        pryc();
        n.hired = true;
        G.xp(35);
        audio.sfx('level_up');
        return {
          t: rekni('nabor', f),
          ev: 'nabor',
          ok: true,
          pozn: zaK ? [`${zaK.q.name} ${zaK.jak === 'domu' ? 'jde domů' : zaK.q.f ? 'odešla' : 'odešel'}`] : []
        };
      }
    }
    if (maRys(c, 'vypocitavy') || (m && m.p! > 25 && R.ch(0.5))) {
      n.hot.plat = Math.round((30 + c.lvl * 18) * (1 - clamp(c.vz, 0, 60) / 120));
      return { t: rekni('draho', f), rys: zjisti() };
    }
    n.mood -= 1;
    return { t: rekni('ne', f), rys: zjisti() };
  }
  return { t: jm + '…' };
}
export const diky = (c: Clovek) => `Díky. Už jsem zapomněl${c.f ? 'a' : ''}, jaké to je.`;
/** Komu chyběla společnost, ten ji dostal: přání je splněné, ať se pilo, hrály karty, kostky nebo šachy. */
export const splnSpolecnost = (G: Hra, c: Clovek): St[] => {
  c.prani = undefined;
  pamatuj(c, 'splnil');
  const s = mk(R.pick(['caj', 'hodinky', 'kazeta', 'kniha', 'svicka', 'cigarety', 'odznak', 'kompot']), 1, 40);
  add(S.inv, s);
  G.xp(30);
  povest('m', 3);
  uloz(c);
  stat('prosby');
  return [s];
};
/** Kolikrát víc potěší zrovna tahle věc zrovna tohohle člověka. */
export const chut = (c: { rysy?: string[] }, i: string): number =>
  (maRys(c, 'opilec') && ['vodka', 'vino'].includes(i) ? 2.6 : 1) *
  (maRys(c, 'sberatel') && it(i).cat === 'cennost' ? 2.2 : 1) *
  (maRys(c, 'zimomrivy') && it(i).heat ? 2 : 1) *
  (maRys(c, 'hudebnik') && (i === 'kazeta' || i === 'deska') ? 2 : 1) *
  (maRys(c, 'pobozny') && i === 'ikona' ? 2.4 : 1);
/** Dárek: hrdého urazí, zoufalý ho vytrhne, štědrý vrátí. */
function dar(G: Hra, n: Npc, s: St, pryc: () => void, zjisti: (s?: number) => string | undefined): Odp {
  const c = n.c!,
    f = c.f,
    i = s.i;
  // Břečku si nikdo nevezme, ani hladový
  if (radsiNe(s)) return { t: rekni('ne', f) };
  const jidlo = JIDLO_DARY.includes(i);
  if (jidlo && maRys(c, 'hrdy') && c.vz < 20) {
    c.vz = clamp(c.vz - 6, -100, 100);
    c.zn.includes('hrdy') || c.zn.push('hrdy');
    n.known = true;
    return { t: rekni('urazil', f), rys: 'hrdy' };
  }
  take(S.inv, s, 1);
  // první dárek potěší, další týž den už míň
  const kolik = n.hot.dar || 0;
  n.hot.dar = kolik + 1;
  let v = (4 + Math.sqrt(it(i).val) * 2.4) * ([1, 0.5, 0.25][kolik] ?? 0.1);
  if (jidlo) v *= maRys(c, 'zoufaly') || nalada(c) === 'hlad' ? 2 : 1.2;
  v = maRys(c, 'stridmy') && ['vodka', 'vino'].includes(i) ? 1 : v * chut(c, i);
  if (i === 'sputnik') povest('f:vedci', 3);
  n.mood += v / 12;
  c.vz = clamp(c.vz + v, -100, 100);
  if (jidlo) c.jed = dayN();
  if (kolik < 2) pamatuj(c, jidlo ? 'dal' : 'dar');
  if (jidlo && !kolik)
    svedci(
      G,
      'videldat',
      7,
      G.units.find(u => u.npc === n)
    );
  if (jidlo && n.gave < 3) povest('m', 1);
  obdarovan(c.id);
  stat('dary');
  zrusUc('svedomi');
  n.gave++;
  if (n.gave <= 3) G.xp(8);
  audio.sfx(jidlo ? 'eat' : 'loot');
  if (jidlo && maRys(c, 'zoufaly') && (maRys(c, 'lhar') || maRys(c, 'dlouhoprsty')) && c.vz < 25 && R.ch(0.45)) {
    const x = S.inv.find(y => it(y).food);
    if (x) take(S.inv, x, 1);
    pryc();
    return { t: rekni('utekl', f), ev: 'pryc', pozn: x ? [`−1 ${it(x).cs}`] : [] };
  }
  const p = ochota(n, 'dar').p + 14;
  if (n.gave < 3 && hod(clamp(p, 4, 70), 'dar').ok) {
    const g = mk(
      R.pick(['klice', 'odznak', 'baterie', 'zarovka', 'cigarety', 'naboje9', 'matrjoska', 'kazeta', 'svicka', 'papir', 'drat', 'mapa']),
      1,
      40
    );
    add(S.inv, g);
    return { t: rekni('dik', f), ev: 'dar', got: [g], rys: zjisti(1.5), ok: true };
  }
  return { t: rekni(kolik > 1 ? 'dost' : jidlo && R.ch(0.6) ? 'najedl' : 'dik', f), rys: zjisti(1.5), ok: true };
}
/** Jedny hodinky, které nejsou jeho, od něj zmizí: vrátí se majiteli, nebo si je vezme hráč. */
const ukradene = (n: Npc) => {
  const s = n.goods.find(s => s.i === 'hodinky' && !s.jm);
  return s && take(n.goods, s, 1);
};
/** V čem se liší ten, koho hráč potkal, a ten, kdo s ním už žije. */
export interface Komu {
  /** kolik to udělá mezi nimi */ vz(x: number): void;
  /** odejde a už se neukáže; parťák zůstává */ pryc(): void;
  /** z čeho se dává */ Z: St[][];
  /** ukradené hodinky, pokud je má po ruce */ hodinky(): St | null | undefined | false;
  /** dá se donašeč přetáhnout? */ spion(): boolean;
  /** pomocník z party: neodejde a o tom, co ho trápí, se nehádá */ druh?: boolean;
}
/** Co jde udělat s tím, s čím se člověk svěřil. Jednou, ať se svěřil na ulici, nebo až v partě. */
export function tajemstvi(G: Hra, c: Clovek, id: string, o: Komu): Odp {
  const { vz, pryc } = o,
    f = c.f,
    j = f ? 'jí' : 'mu',
    hotovo = () => (c.taj = c.tajz = c.tajm = undefined);
  switch (id) {
    case 'udat': {
      const taj = c.taj;
      hotovo();
      povest(taj === 'jmeno' ? 'f:odbory' : 'f:armada', 9);
      povest('m', -6);
      kapsa(40);
      vz(-90);
      pamatuj(c, 'zradil');
      if (stranka('svedomi')) dejUc('svedomi', 3 * 1440);
      pryc();
      // odvedli ho: ve městě už nebydlí a jeho místo zabere někdo jiný
      if (!uHrace(c.id)) c.mesto = '';
      return { t: `Přišli pro ${f ? 'ni' : 'něj'} do deseti minut.`, ev: 'pryc', pozn: ['+40 ₽'] };
    }
    case 'mlcet':
      hotovo();
      vz(18);
      pamatuj(c, 'pomohl');
      return { t: 'Díky. Za tohle se dneska neplatí. Platilo by se hodně.', ok: true };
    case 'pulka': {
      hotovo();
      const L = zTabulky('zasoby', 4, 20);
      L.forEach(s => add(S.inv, s));
      vz(-4);
      return { t: 'Půlku. Přesně půlku. Počítám.', got: L.map(s => ({ ...s })), ev: 'dar', ok: true };
    }
    case 'zaplatit':
      hotovo();
      kapsa(-40);
      vz(45);
      pamatuj(c, 'splnil');
      return { t: 'Proč bys to dělal{o}? …Jsem tvůj člověk.'.replace('{o}', S.zena ? 'a' : ''), pozn: ['−40 ₽'], ok: true };
    case 'lecit':
      if (!zRuky(o.Z, 'penicilin') || !zaplat(o.Z, [['penicilin', 1]])) return { t: 'A kde to máš?' };
      hotovo();
      vylec(c);
      vz(55);
      cvic('lec', 40, 'taj');
      pamatuj(c, 'splnil');
      povest('m', 5);
      return { t: rekni('dik', f), ok: true };
    case 'kod':
      hotovo();
      S.kody = (S.kody || 0) + 1;
      return { t: 'Čtyři, jedna, devět, nula. A zapomeň, kdo ti to řekl.', pozn: ['Znáš číslo k jednomu trezoru'], ok: true };
    case 'obratit':
      if (o.spion()) {
        hotovo();
        // nájezdy chodí na domov, ať se s ním mluví kdekoliv
        const c = S.cities[domov()] || G.c;
        c.klidDo = Math.max(c.klidDo || 0, dayN()) + 6;
        vz(20);
        return { t: 'Budu jim říkat, že tu nic není.', pozn: ['Šest dní bez nájezdu'], ok: true };
      }
      hotovo();
      (S.cities[domov()] || G.c).vynuc = dayN() + 1;
      pryc();
      return { t: 'Tak tohle se jim bude líbit.', ev: 'pryc', pozn: ['Přijdou brzy'] };
    case 'vyhnat':
      hotovo();
      pryc();
      // vyhnaný se usadí jinde v kraji
      if (!uHrace(c.id) && c.mesto) c.mesto = jinam(c);
      povest('m', 2);
      return { t: 'Najdou si jiné oči.', ev: 'pryc' };
    case 'ucit': {
      hotovo();
      const d = nej(c)[0];
      cvic(d, 90);
      return { t: 'Podívej se, jak se to dělá pořádně.', pozn: [DOVCS[d] + ' roste'], ok: true };
    }
    case 'vratit':
      hotovo();
      o.hodinky();
      vz(-8);
      povest('m', 10);
      G.xp(30);
      return { t: 'Aspoň budu mít klid.', pozn: ['Lidé si to řekli'], ok: true };
    case 'vzit': {
      hotovo();
      vz(-26);
      const s = o.hodinky() || mk('hodinky', 1);
      add(S.inv, s);
      return { t: 'Zloděj okradl zloděje. Co na to říct.', got: [s] };
    }
    case 'slibit': {
      c.pn = kamDomu(c);
      hotovo();
      c.prani = 'domu';
      vz(22);
      slib(G, c);
      pryc();
      return { t: `${MESTO[c.pn].cs}. Je mu tam šest.`, ev: o.druh ? undefined : 'pryc', ok: true };
    }
    case 'mapa': {
      hotovo();
      vz(6);
      const kudy = ukazCestu(G);
      if (kudy)
        return {
          t: `Tudy, až nahoře neprojdeš. Ten druhý poklop drží jen na háku.`,
          pozn: [`Dolů: ${kudy[0].toLowerCase()}`, `Ven: ${kudy[1].toLowerCase()}`, 'Oba poklopy máš na plánu města'],
          ok: true
        };
      // kolik adres zbývá, tolik jich nakreslí
      const L = [G.tip({ c }), G.tip({ c })].filter(Boolean);
      return L.length
        ? { t: L[0] + (L[1] ? ' A ještě jedna.' : ''), pozn: L.slice(1), ok: true }
        : { t: 'Tady už každý vchod znáš líp než já.', ok: true };
    }
    case 'odpustit':
      hotovo();
      vz(30);
      if (!maRys(c, 'verny')) c.rysy.push('verny');
      zrusUc('svedomi');
      return { t: 'Poprvé po roce spím.', rys: 'verny', ok: true };
  }
  return { t: '…' };
}
/** Hráč někoho oslovil: buď z toho hned je příhoda, nebo první věta. Co má dnes na jazyku, to řekne rovnou, ne až podruhé. */
export function osloveni(G: Hra, u: Unit): { ev: Ev | null; line: string } {
  const n = u.npc!;
  novyDen(n);
  const ev = setkani(G, u) || vstup(n);
  return { ev, line: n.line || '…' };
}
/** První chvíle s cizím člověkem: někdy začne on. */
export function vstup(n: Npc): Ev | null {
  const c = n.c;
  if (!c || n.vst || c.vst || n.beaten || c.pam.length || n.trader) return null;
  n.vst = true;
  if (!R.ch(um('recVlidne') ? 0.22 : 0.34)) return null;
  const L = c.rysy.filter(x => VSTUP[x]);
  if (!L.length) return null;
  const x = R.pick(L);
  if (x === 'zbabely' && !(S.eq[S.hold] && (it(S.eq[S.hold]!).dmg?.[1] || 0) > 11)) return null;
  if (x === 'hrac' && (S.rub < 10 || n.rub < 10)) return null;
  c.zn.includes(x) || c.zn.push(x);
  n.known = true;
  return R.pick(VSTUP[x]);
}
export { praniRec, rysJm, RYS, zClovek, pouzij, dnes, vlidne };
