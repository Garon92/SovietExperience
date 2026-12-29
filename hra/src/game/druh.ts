// POZOR, PROZRAZUJE: řeč s vlastními lidmi. Co jim je, co si myslí o ostatních, co jim jde dát a jak s nimi posedět.
import { S, add, clamp, dayN, has, it, proNedam, spend, stat, take, val, volne, zRuky, zaplat } from '../core/state';
import type { Clovek, Crew, St } from '../core/state';
import { R } from '../core/rng';
import { mn } from '../core/rod';
import { audio } from '../audio/audio';
import { CO_POMUZE, DALSI, DAREK, JAK_JE, NAZOR, POSEZENI, type JakMu } from '../data/druh';
import { MESTO } from '../data/cities';
import { odVlaku } from '../data/mista';
import { uCekarny, uOdstavne } from './nadrazi';
import { STAV_V } from '../data/vztahy';
import { PRN, TJ } from '../data/lide';
import { obytny } from '../world/domy';
import { naVlaku } from './souprava';
import type { Hra } from './base';
import { jedlici, nezbyde, smir, vernostRano, zabava } from './domov';
import { spoluhraci } from './karty';
import { nocRec, pamatuj, poznej, praceRec, praniJak, praniRec, maRys, tajRec, veta, vylec } from './lide';
import { neumiJidla, naucJidlo } from './hrnec';
import { domu, kolikParty, lezi, osetreni, osetri, vem } from './parta';
import { volnoJmen } from './obyvatele';
import { vejde } from './obchod';
import { srovnejVypravy } from './vyprava';
import { cerstva, chut, DARKY, JIDLO_DAR, jdeDat, klicKusu, type Moz, type Odp } from './rozhovor';
import { domov, maDomov } from './svet';
import { dejUc, zrusUc } from './ucinky';
import { hotovyUkol, slib, SLIB, slibChce, ukolOd, BEZ_TERMINU } from './ukoly';
import { ukolCs } from './adresa';
import { vedle } from './veci';
import { cvic } from './vyvoj';
import { chemie, manzel, odejde, protejsek, stavV, vsichni, vztah } from './vztahy';

const krestni = (q: Crew) => q.name.split(' ')[0];
const zn = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
/** Tvary podle rodu toho, o kom je řeč. */
const oNem = (t: string, x: Crew) => t.replace(/<([^<>|]*)\|([^<>|]*)>/g, (_, a, b) => (x.f ? b : a));
/** Jiná věta, než jakou právě řekl. */
const jinak = (L: string[], bylo = '') => R.pick(L.length > 1 ? L.filter(t => t !== bylo) : L);
/** Je sklad na dosah? Doma, na dvoře a u skladu venku. V cizím bytě přes půl města ne. */
export const nadosah = (G: Hra) => G.isHome() || G.naDvore() || vedle(G).includes('sklad');
/** Odkud se jim dává: z batohu, a kde je sklad na dosah, i z něj. */
export const zCeho = (G: Hra): St[][] => (nadosah(G) ? [S.inv, S.store] : [S.inv]);
/** Co se s ním dneska už dělalo. Zítra se začíná znova. */
const dnes = (q: Crew): Record<string, number> => (q.dnes?.[0] === dayN() ? q.dnes : (q.dnes = [dayN(), {}]))[1];
/** Karta člověka. Kdo ji ze staré pozice nemá, mluví podle toho, co se o něm ví. */
const kdoTo = (q: Crew): Clovek =>
  S.lide[q.id] ||
  ({
    ...q,
    prani: undefined,
    vek: q.vek || 32,
    kraj: q.kraj || '',
    rysy: q.rysy || [],
    zn: (q.zn ||= []),
    dov: q.dov || {},
    pam: [],
    vz: 30,
    mesto: ''
  } as any);
/** Pozná kus jeho povahy a zapíše ho na kartu. */
function zjisti(q: Crew, sila: number, x: string | null = poznej(kdoTo(q), sila)): string | undefined {
  if (!x) return undefined;
  const k = kdoTo(q);
  for (const L of [k.zn, (q.zn ||= [])]) if (!L.includes(x)) L.push(x);
  return x;
}
/** Přidá věrnost a náladu, a řekne kolik. Kdo by za hráče dýchal, tomu se přidává pomaleji, stejně jako ráno. */
function pridej(q: Crew, v: number, m: number): string[] {
  const bylo = q.ver ?? 50;
  q.ver = clamp(bylo + v * (bylo > 80 && v > 0 ? 0.4 : 1), 0, 100);
  q.mood = clamp(q.mood + m, -3, 3);
  const d = Math.round(q.ver) - Math.round(bylo);
  return d ? ['věrnost ' + zn(d)] : [];
}

/** Nálada slovem a jejím znakem. Všude stejně: na kartě, v rozhovoru i pod myší. */
export const naladaCs = (q: Crew): [string, string] =>
  q.mood < -1
    ? ['chce pryč', 'vztek']
    : q.mood < 0
      ? [q.f ? 'nespokojená' : 'nespokojený', 'vztek']
      : [q.mood > 1.5 ? 'jako doma' : 'v pohodě', 'heart'];

// ——— jak mu je ———
/** Kdo s ním spí a jí: doma všichni, na cestě ti, co jdou s hráčem. */
function sKym(G: Hra, q: Crew): Crew[] {
  if (maDomov(G.c)) return jedlici(G.c);
  return S.parta.includes(q) ? S.parta : (S.cities[domov()]?.crew || []).filter(x => !x.vyp);
}
/** Na jak velkou část z nich ráno nezbyde jídlo: 0 nikdo, 1 všichni. */
function hladRano(G: Hra, q: Crew): number {
  const L = sKym(G, q);
  return L.length ? nezbyde(G.c, L, maDomov(G.c) ? [S.store] : naVlaku() ? [S.store, S.inv] : [S.inv]) / L.length : 0;
}
/** O kolik se do rána pohne jeho věrnost, když se nic nezmění: `v` když se nají, `h` když na něj nezbyde, `hlad` jak je to jisté. */
export function vernostZitra(G: Hra, q: Crew) {
  const L = sKym(G, q),
    z = zabava();
  return { v: vernostRano(q, L, false, z), h: vernostRano(q, L, true, z), hlad: hladRano(G, q) };
}
/** Totéž slovy. */
export function doRana(G: Hra, q: Crew): { t: string; v: number } {
  const { v, h, hlad } = vernostZitra(G, q),
    n = Math.round(hlad ? h : v);
  return { t: n ? zn(n) + (hlad && hlad < 1 ? `, když na ${q.f ? 'ni' : 'něj'} nezbyde jídlo` : '') : 'beze změny', v: n };
}
/** Co ho zrovna nejvíc tíží. */
export function jakMu(G: Hra, q: Crew): { k: JakMu; co?: Crew } {
  if (lezi(q)) return { k: 'rana' };
  if (hladRano(G, q)) return { k: 'hlad' };
  if ((q.ver ?? 50) < 20) return { k: 'odejit' };
  const x = sKym(G, q).find(x => x !== q && smir(q, x)),
    p = protejsek(q);
  if (x) return { k: 'nesnese', co: x };
  if (p && S.parta.includes(q) !== S.parta.includes(p)) return { k: 'stesk', co: p };
  if (q.mood < -1) return { k: 'spatne' };
  if (maRys(q, 'opilec') && !volne(maDomov(G.c) || naVlaku() ? S.store : S.inv, 'vodka')) return { k: 'zizen' };
  return { k: q.mood > 1.4 || (q.ver ?? 50) >= 80 ? 'dobre' : 'ujde' };
}
/** První věta, když ho hráč osloví. */
export function osloven(G: Hra, q: Crew): string {
  const { k, co } = jakMu(G, q);
  // co nespěchá, s tím nezačíná pokaždé
  const kk = ['nesnese', 'stesk', 'zizen', 'dobre'].includes(k) && R.ch(0.4) ? 'ujde' : k;
  return veta(R.pick(JAK_JE[kk]), q.f, co ? krestni(co) : '');
}

// ——— co s ním jde dělat ———
/** Proč s hráčem zrovna nemůže jít, nebo zůstat doma. Prázdné = může. Stejně na kartě i v rozhovoru. */
export function procNejde(G: Hra, q: Crew): string {
  if (S.parta.includes(q)) return domov() ? '' : 'Zatím nemáš domov, nemá kde zůstat.';
  if (q.vyp) return 'Teď je na výpravě.';
  // ve vlaku je hráč doma všude, ale lidi z města si zavolá, jen když vlak stojí u nich
  if (naVlaku() ? !uVlakuDoma(G) : !G.isHome() && !G.naDvore() && !uVlakuDoma(G)) return `Musíš se pro ${q.f ? 'ni' : 'něj'} zastavit doma.`;
  if (lezi(q)) return 'Nejdřív se musí vyležet.';
  return S.parta.length >= kolikParty() ? 'Víc lidí s tebou nepůjde. Místo přidá Velení nebo kasárenský vůz.' : '';
}
/** Ve městě, kde je domov, sedí hráč ve stojícím vlaku nebo je na nádraží: na lidi z domu zavolá a přijdou. */
const uVlakuDoma = (G: Hra) => {
  if (odVlaku(S.city) !== domov()) return false;
  if (naVlaku()) return !S.vlak!.j;
  if (G.floor || !G.city) return false;
  return [uCekarny(G.city), uOdstavne(G.city)?.p].some(p => p && Math.hypot(p[0] - G.me.x, p[1] - G.me.z) < 45);
};
/** Kam jdou jeho věci: do skladu města, kde bydlí. Kdo je s hráčem, tomu do batohu, pokud sklad není po ruce. */
export function kamVeci(G: Hra, q: Crew): St[] {
  const m = !S.parta.includes(q) && Object.values(S.cities).find(x => x.crew?.includes(q));
  if (m && m.id !== S.city) return (m.sklad ||= []);
  return (S.parta.includes(q) ? nadosah(G) : maDomov(G.c)) ? S.store : S.inv;
}
/** Rozloučí se s ním nadobro. Odejde i s tím, s kým je svůj, a co mají od hráče na sobě, to mu nechají. */
export function rozluc(G: Hra, q: Crew) {
  const kde = new Map([q, manzel(q)].filter(Boolean).map(y => [y!, kamVeci(G, y!)]));
  for (const y of odejde(q, 0)) {
    if (S.lide[y.id]) pamatuj(S.lide[y.id], 'nechal');
    for (const s of Object.values(y.eq || {})) if (s) add(kde.get(y) === S.store && vejde('sklad', s.i) < 1 ? S.inv : kde.get(y)!, s);
  }
  srovnejVypravy();
  (G as any).oblecParty?.();
}
/**
 * Kdo může uvolnit místo novému člověku a co s ním bude: z plné party se jde domů.
 * Když hráč neuživí víc lidí ani doma, nebo domov nemá, odejde ten vybraný nadobro.
 */
export function zaKoho(): { q: Crew; jak: 'domu' | 'pryc' }[] {
  const plno = volnoJmen() < 1,
    L = plno ? [...S.parta, ...(S.cities[domov()]?.crew || [])] : S.parta;
  return L.filter(q => !q.vyp && !manzel(q)?.vyp).map(q => ({ q, jak: plno || !domov() ? 'pryc' : 'domu' }));
}
export const uvolniMisto = (G: Hra, z: { q: Crew; jak: 'domu' | 'pryc' }) => (z.jak === 'pryc' ? rozluc(G, z.q) : void domu(G as any, z.q));
/** Totéž malým písmem pod volbou. */
const male = (t: string) => t && t[0].toLowerCase() + t.slice(1).replace(/\.$/, '');
const NACINI = ['krumpac', 'lopatka'];
const maNacini = () => NACINI.some(i => [...S.inv, ...S.store, ...Object.values(S.eq)].some(s => s?.i === i));
/** Oheň, plotna nebo samovar na dosah. */
const uOhne = (G: Hra) => (!!G.floor && obytny(G.floor.b)) || naVlaku() || G.fireNear();
/** Kolik si toho za den vezme. */
const DARU = 3;
export function moznostiDruh(G: Hra, q: Crew, sub = ''): Moz[] {
  const k = kdoTo(q),
    d = dnes(q),
    Z = zCeho(G),
    o: Moz[] = [];
  if (sub === 'dat') {
    if ((d.dar || 0) >= DARU) return [{ id: 'nic', cs: 'Dneska už si nic nevezme', ic: 'x', off: 'zkus to zítra' }];
    const videt = new Set<string>();
    for (const s of Z.flat()
      .filter(s => jdeDat(s) && (JIDLO_DAR.includes(s.i) || DARKY.includes(s.i)))
      .sort((a, b) => val({ ...a, n: 1 }) - val({ ...b, n: 1 }))) {
      const id = klicKusu(s);
      if (videt.has(id) || o.length > 8) continue;
      videt.add(id);
      o.push({
        id: 'dej:' + id,
        cs: it(s).cs,
        ic: 'gift',
        im: s.i,
        n: Z.reduce((a, L) => a + L.reduce((b, x) => b + (jdeDat(x) && klicKusu(x) === id ? x.n : 0), 0), 0),
        t: d.dar ? 'Dáš jeden kus. Dneska už potěší míň.' : 'Dáš jeden kus. Zvedne to věrnost i náladu.'
      });
    }
    if (!o.length) o.push({ id: 'nic', cs: 'Nemáš co dát', ic: 'x', off: 'jídlo, tabák, čaj, drobnosti' });
    return o;
  }
  if (sub === 'ptat') {
    const L = znami(q);
    o.push({
      id: 'jak',
      cs: 'Jak ti je?',
      ic: 'heart2',
      t: 'Co ho trápí a co s tím.'.replace('ho', q.f ? 'ji' : 'ho'),
      off: (d.jak || 0) > 1 ? 'to už víš' : undefined
    });
    if (L.length)
      o.push({
        id: 'lidi',
        cs: 'Co ostatní?',
        ic: 'people',
        t: 'Koho má rád[|a] a koho nesnese.'.replace('[|a]', q.f ? 'a' : ''),
        off: (d.lidi || 0) >= Math.min(3, L.length) ? 'víc neřekne' : undefined
      });
    o.push({
      id: 'osobe',
      cs: 'Kdo jsi byl{|a} dřív?'.replace('{|a}', q.f ? 'a' : ''),
      ic: 'person',
      t: 'Poznáš povahu a kus minulosti.',
      off: (d.osobe || 0) > 2 ? 'víc neřekne' : undefined
    });
    o.push({ id: 'zpravy', cs: 'Co je nového?', ic: 'note', t: 'Nájezdy a co se povídá.', off: d.zpravy ? 'to už víš' : undefined });
    if (neumiJidla().length)
      o.push({
        id: 'recept',
        cs: 'Znáš nějaký recept?',
        ic: 'pot',
        t: 'Naučí tě jedno jídlo, které ještě neumíš.',
        off: k.rec ? 'víc jich nezná' : (q.dov?.var || 0) < 25 && (q.vek || 30) < 50 && (q.ver ?? 50) < 45 ? 'až ti bude víc věřit' : undefined
      });
    const nov = cerstva();
    o.push({
      id: 'novina',
      cs: 'Říct novinu',
      ic: 'note',
      t: nov ? `„${nov}“` : 'Co se ti stalo v posledních dnech.',
      off: !nov ? 'nic čerstvého nevíš' : d.novina ? 'už to slyšel' + (q.f ? 'a' : '') : undefined
    });
    return o;
  }
  if (sub === 'spolu') {
    const mam = (i: string) => (zRuky(Z, i) ? undefined : proNedam(Z, i) || 'chybí ' + it(i).cs.toLowerCase());
    o.push({
      id: 'durak',
      cs: 'Karty: durak',
      ic: 'karty',
      t: 'Sblíží vás to. Přisednout může i někdo další.',
      off: lezi(q) ? 'napřed se musí vyležet' : spoluhraci(G).some(x => x.id === q.id) ? undefined : 'karty se hrají doma'
    });
    o.push({
      id: 'caj',
      cs: 'Uvařit čaj',
      ic: 'cup',
      im: 'caj',
      t: 'Zahřeje oba. Jeden čaj a dvacet minut.',
      off: d.caj ? 'dnes stačilo' : mam('caj') || (uOhne(G) ? undefined : 'chce to oheň')
    });
    o.push({
      id: 'vodka',
      cs: 'Napít se spolu',
      ic: 'vodka',
      im: 'vodka',
      t: 'Rozváže jazyk oběma. Jedna vodka.',
      off: d.vodka ? 'dnes stačilo' : mam('vodka')
    });
    if (Z.concat([S.store]).some(L => has(L, 'sachy')))
      o.push({
        id: 'sachy',
        cs: 'Šachy',
        ic: 'sachy',
        im: 'sachy',
        t: 'Hodina ticha ve dvou.',
        off: d.sachy ? 'dnes už ne' : Z.some(L => has(L, 'sachy')) ? undefined : 'máš je doma'
      });
    const h = ['harmonika', 'kytara'].find(i => Z.some(L => has(L, i)));
    if (h) o.push({ id: 'hudba', cs: 'Zahrát', ic: 'music', im: h, t: 'Zlepší náladu všem tvým kolem.', off: d.hudba ? 'dnes už ne' : undefined });
    return o;
  }
  o.push(...prani(q, k, Z));
  const os = osetreni(G, q),
    ven = S.parta.includes(q),
    ne = male(procNejde(G, q));
  if (os)
    o.push({
      id: 'osetrit',
      cs: 'Ošetřit',
      ic: 'bandage',
      im: os.s?.i,
      off: os.s ? undefined : 'chybí obvaz nebo lék',
      t: lezi(q) ? `Vstane dřív, o ${mn(os.hod, 'hodinu', 'hodiny', 'hodin')}.` : `Přidá ${os.hp} životů.`
    });
  o.push({ id: '>ptat', cs: 'Zeptat se', ic: 'talk', sub: 'ptat', t: 'Jak je, co si myslí o ostatních a co má za sebou. Jednou denně to potěší.' });
  o.push({
    id: '>dat',
    cs: 'Dát něco',
    ic: 'gift',
    sub: 'dat',
    off: (d.dar || 0) >= DARU ? 'dneska už si nic nevezme' : undefined,
    t: 'Jídlo nebo dárek. Zvedne to věrnost.'
  });
  if (k.prani !== 'spolecnost' || !S.lide[q.id])
    o.push({ id: '>spolu', cs: 'Posedět spolu', ic: 'cup', sub: 'spolu', t: 'Karty, čaj, vodka nebo šachy.' });
  o.push({
    id: 'ven',
    cs: ven ? 'Zůstaň doma' : 'Pojď se mnou',
    ic: ven ? 'home' : 'walk',
    off: ne || undefined,
    t: ven ? (G.c.id === domov() ? 'Zůstane doma a pomůže tam, kde je třeba.' : 'Vrátí se domů po svých.') : 'Bude bojovat po tvém boku.'
  });
  o.push({ id: 'karta', cs: 'Výbava a karta', ic: 'armor', t: 'Co má na sobě, co umí a jestli má jít na výpravu.' });
  return o;
}
/** Co by chtěl a jestli to jde splnit hned. */
function prani(q: Crew, k: Clovek, Z: St[][]): Moz[] {
  if (!S.lide[q.id]) return [];
  const u = ukolOd(k.id),
    p = k.prani,
    t = praniJak(k) + ' Věrnost +25.';
  if (u?.hot) return [{ id: 'prani', cs: 'Je to hotové', ic: 'check', t: ukolCs(u) + '. Věrnost +25.' }];
  if (u) return [{ id: 'nic', cs: ukolCs(u), ic: u.ic, off: 'ještě to není' }];
  if (!p || p === 'prace') return [];
  if (p === 'vec' || p === 'lek')
    return [
      { id: 'prani', cs: 'Dát: ' + it(k.pn!).cs, ic: 'gift', im: k.pn, off: zRuky(Z, k.pn!) ? undefined : proNedam(Z, k.pn!) || 'nemáš u sebe', t }
    ];
  if (p === 'dluh')
    return [{ id: 'prani', cs: `Zaplatit ${k.pn} ₽`, ic: 'coin', off: S.rub >= +k.pn! ? undefined : `máš jen ${Math.floor(S.rub)} ₽`, t }];
  if (p === 'hrob')
    return [
      {
        id: 'prani',
        cs: 'Vykopat hrob',
        ic: 'hrob',
        off: maNacini() ? undefined : 'chybí lopatka nebo krumpáč',
        t: 'Hodina a půl práce. Věrnost +25.'
      }
    ];
  if (p === 'spolecnost') return [{ id: '>spolu', cs: 'Posedět spolu', ic: 'cup', sub: 'spolu', t }];
  return [
    {
      id: 'slib',
      cs: SLIB[p]?.replace('{co}', MESTO[k.pn!]?.cs || '?') || 'Slíbit pomoc',
      ic: 'quest',
      pod: slibChce(k),
      t: `${praniJak(k)} ${BEZ_TERMINU}`
    }
  ];
}
/** Co člověk chce, krátce nad volbami. */
export const coChce = (q: Crew): [string, string] | null => {
  const k = S.lide[q.id];
  return k?.prani && k.prani !== 'prace' ? [PRN[k.prani]?.ic || 'heart', praniRec(k)] : null;
};
/** Koho z ostatních zná, nejdřív ty, na které má největší názor. */
const znami = (q: Crew): Crew[] =>
  vsichni()
    .filter(x => x !== q)
    .sort((a, b) => Math.abs(vztah(q, b).v) - Math.abs(vztah(q, a).v));

/**
 * Splní, co si přeje: z karty i z rozhovoru stejně. Vrátí, proč to nejde, nebo prázdno.
 * Sliby se tu neplní, ty se dávají přes `slib` a tady se jen předají hotové.
 */
export function splnDruhovi(G: Hra, q: Crew, Z: St[][], kus?: St): string {
  const k = S.lide[q.id],
    u = k && ukolOd(k.id);
  if (!k) return 'Nic nechce.';
  // odevzdaný úkol si vzpomínku zapíše sám
  const zapsal = !!u?.hot;
  if (zapsal) hotovyUkol(u!);
  else if (k.prani === 'vec' || k.prani === 'lek') {
    // bez předané věci žádná věrnost
    const L = kus && Z.find(L => L.includes(kus));
    if (kus ? !L || !jdeDat(kus) || !take(L, kus, 1) : !zRuky(Z, k.pn!) || !zaplat(Z, [[k.pn!, 1]])) return 'Nemáš to u sebe.';
    if (k.prani === 'lek') vylec(k);
  } else if (k.prani === 'dluh') {
    if (S.rub < +k.pn!) return `Nemáš ${k.pn} ₽.`;
    S.rub -= +k.pn!;
  } else if (k.prani === 'hrob') {
    if (!maNacini()) return 'Chybí lopatka nebo krumpáč.';
    G.pass(90);
    S.nrg = clamp(S.nrg - 14, 0, 100);
  } else if (k.prani !== 'spolecnost') return 'Napřed to musíš slíbit.';
  k.prani = k.pn = undefined;
  q.prani = q.pn = undefined;
  q.ver = clamp((q.ver ?? 50) + 25, 0, 100);
  q.mood = Math.min(3, q.mood + 1.2);
  // splněná prosba je splněná prosba, ať se vyřídí v rozhovoru, nebo na kartě
  if (!zapsal) (pamatuj(k, 'splnil'), stat('prosby'));
  audio.sfx('level_up', { vol: 0.5 });
  return '';
}

// ——— co odpoví ———
export function odpovezDruh(G: Hra, q: Crew, id: string, bylo = ''): Odp {
  const k = kdoTo(q),
    f = q.f,
    d = dnes(q),
    Z = zCeho(G),
    m = moznostiDruh(G, q)
      .concat(moznostiDruh(G, q, 'ptat'), moznostiDruh(G, q, 'spolu'))
      .find(x => x.id === id),
    rec = (L: string[], co = '') => veta(jinak(L, bylo), f, co);
  if (m?.off) return { t: rec(DALSI.vic), ok: false };
  if (id === 'prani') {
    const vec = k.pn && (k.prani === 'vec' || k.prani === 'lek'),
      z = splnDruhovi(G, q, Z);
    return z
      ? { t: 'A kde to máš?', pozn: [z], ok: false }
      : { t: rec(vec ? DAREK.dar : ['To ti nezapomenu.', 'Děkuju. Vážně.']), pozn: ['věrnost +25'], ok: true };
  }
  if (id === 'slib') return { t: slib(G, k), ok: true };
  if (id === 'osetrit') {
    const z = osetri(G, q);
    G.oblecParty?.();
    return z ? { t: rec(DALSI.osetren), pozn: [z], ok: true } : { t: 'Není čím.', ok: false };
  }
  if (id === 'ven') {
    const ven = S.parta.includes(q),
      ne = procNejde(G, q);
    if (ne || !vem(q)) return { t: rec(DALSI.vic), pozn: ne ? [ne] : [], ok: false };
    audio.sfx('door', { vol: 0.5 });
    G.oblecParty?.();
    return { t: rec(ven ? DALSI.doma : DALSI.jdu), ok: true, ev: ven && G.c.id !== domov() ? 'pryc' : undefined };
  }
  if (id.startsWith('dej:')) return dar(G, q, id.slice(4), Z, bylo);
  if (['caj', 'vodka', 'sachy', 'hudba'].includes(id)) return posedet(G, q, id, Z, bylo);
  // první otázka dne potěší: aspoň se někdo zeptal
  const zajem = d.rec ? [] : pridej(q, 1, 0.15).map(t => `Potěšilo ${f ? 'ji' : 'ho'}, že se ptáš: ${t}`);
  d.rec = 1;
  d[id] = (d[id] || 0) + 1;
  G.pass(id === 'jak' ? 2 : 4);
  cvic('rec', 4, 'ptat' + q.id);
  if (id === 'jak') {
    const { k: jak, co } = jakMu(G, q),
      doma = maDomov(G.c),
      vlak = !doma && naVlaku();
    // komu nic nechybí, ten si aspoň něco přeje
    const pomuze = ['dobre', 'ujde'].includes(jak) && S.lide[q.id] && k.prani && k.prani !== 'prace' ? praniJak(k) : CO_POMUZE[jak];
    return {
      t: rec(JAK_JE[jak], co ? krestni(co) : ''),
      pozn: [
        veta(
          pomuze
            .replace('{kam}', doma ? 'do skladu' : vlak ? 'do vlaku' : 'do batohu')
            .replace('{odkud}', doma ? 'ze skladu' : vlak ? 'z vlaku' : 'z batohu'),
          f
        ),
        `Věrnost ${Math.round(q.ver ?? 50)}, do rána ${doRana(G, q).t}.`,
        ...zajem
      ],
      ok: !['odejit', 'hlad', 'spatne'].includes(jak)
    };
  }
  if (id === 'lidi') {
    const x = znami(q)[d.lidi - 1];
    if (!x) return { t: rec(DALSI.vic) };
    const st = stavV(q, x),
      v = vztah(q, x).v,
      duvod = chemie(q, x)
        .z.filter(([t, n]) => t !== 'první dojem' && t !== 'družnost' && Math.sign(n) === Math.sign(v || 1))
        .map(([t]) => t);
    return {
      t: veta(oNem(R.pick(NAZOR[st === 'znami' ? (v > 14 ? 'sympatie' : v < -9 ? 'nelibost' : 'znami') : st]), x), f, krestni(x)),
      pozn: [`${krestni(q)} a ${krestni(x)}: ${STAV_V[st].cs}${duvod.length ? `, ${duvod.join(', ')}` : ''}.`, ...zajem],
      ok: v >= 0
    };
  }
  if (id === 'zpravy') return { t: G.drb(maRys(q, 'lhar') && (q.ver ?? 50) < 40), pozn: zajem, rys: zjisti(q, 1), ok: true };
  if (id === 'osobe') {
    // kdo věří, ten se svěří i s tím, co jinak nikomu
    if (S.lide[q.id] && k.taj && !k.tajz && (q.ver ?? 50) >= 60 && d.osobe > 1) {
      k.tajz = q.tajz = 1;
      audio.sfx('paper', { vol: 0.8 });
      return { t: tajRec(k), pozn: [veta(TJ[k.taj].cs, f), ...zajem], ok: true };
    }
    const x = zjisti(q, 3);
    return { t: d.osobe === 1 ? veta(praceRec(k), f) : d.osobe === 2 ? veta(nocRec(k), f) : rec(DALSI.vic), rys: x, pozn: zajem, ok: true };
  }
  if (id === 'recept') {
    const j = naucJidlo();
    k.rec = 1;
    G.pass(6);
    if (!j) return { t: rec(DALSI.vic) };
    cvic('var', 20, 'recept' + q.id);
    audio.sfx('paper');
    return {
      t: R.pick(['Hlavně nešetřit cibulí.', 'Piš si. A sůl až nakonec.', (q.vek || 30) > 60 ? 'To mám ještě od babičky.' : 'Takhle to dělala máma.']),
      pozn: ['Nový recept: ' + j, ...zajem],
      ok: true
    };
  }
  if (id === 'novina') {
    const z = maRys(q, 'zvedavy');
    cvic('rec', 14, 'novina' + q.id);
    return {
      t: rec(DALSI.novina),
      rys: z ? zjisti(q, 1, 'zvedavy') : undefined,
      pozn: [...pridej(q, z ? 5 : 1.5, z ? 0.5 : 0.2), ...zajem].slice(0, 1),
      ok: true
    };
  }
  return { t: rec(DALSI.vic) };
}
/** Dárek nebo jídlo z batohu či ze skladu. První potěší, další týž den už míň. */
function dar(G: Hra, q: Crew, klic: string, Z: St[][], bylo: string): Odp {
  const k = kdoTo(q),
    d = dnes(q),
    L = Z.find(L => L.some(s => jdeDat(s) && klicKusu(s) === klic)),
    s = L?.find(s => jdeDat(s) && klicKusu(s) === klic);
  if (!L || !s) return { t: 'Nemáš to.', ok: false };
  // dal zrovna to, co si přál: to je splněné přání, ne dárek
  if (S.lide[q.id] && s.i === k.pn && (k.prani === 'vec' || k.prani === 'lek') && !ukolOd(k.id))
    return splnDruhovi(G, q, Z, s)
      ? { t: 'Nemáš to.', ok: false }
      : { t: veta(jinak(DAREK.dar, bylo), q.f), pozn: ['Přesně to chtěl' + (q.f ? 'a' : '') + ': věrnost +25'], ok: true };
  const kolik = d.dar || 0;
  if (kolik >= DARU) return { t: veta(jinak(DAREK.dost, bylo), q.f), ok: false };
  const i = s.i,
    jidlo = JIDLO_DAR.includes(i);
  take(L, s, 1);
  d.dar = kolik + 1;
  G.pass(3);
  const nepije = maRys(q, 'stridmy') && ['vodka', 'vino'].includes(i),
    hlad = jidlo && jakMu(G, q).k === 'hlad',
    v = nepije ? 0.5 : Math.min(9, (2 + Math.sqrt(it(i).val) * 0.9) * chut(q, i) * (hlad ? 1.5 : 1)) * [1, 0.5, 0.25][kolik];
  if (S.lide[q.id]) pamatuj(k, jidlo ? 'dal' : 'dar', false);
  stat('dary');
  zrusUc('svedomi');
  audio.sfx(jidlo ? 'eat' : 'loot');
  const pozn = pridej(q, v, v / 12);
  return {
    t: veta(jinak(DAREK[nepije ? 'nepije' : kolik > 1 ? 'dost' : jidlo ? 'jidlo' : 'dar'], bylo), q.f),
    pozn,
    rys: nepije ? zjisti(q, 1, 'stridmy') : zjisti(q, 1.2),
    ok: true
  };
}
/** Čaj, vodka, šachy nebo hudba. Každé jednou za den. */
function posedet(G: Hra, q: Crew, id: string, Z: St[][], bylo: string): Odp {
  const d = dnes(q),
    k = kdoTo(q);
  d[id] = 1;
  if (id === 'vodka' && maRys(q, 'stridmy')) return { t: 'Díky, nepiju. Ale ty si dej.', rys: zjisti(q, 1, 'stridmy') };
  if (id === 'caj' || id === 'vodka') spend(Z, id, 1);
  G.pass({ caj: 20, vodka: 40, sachy: 60, hudba: 20 }[id]!);
  if (id === 'vodka') dejUc('opily', 420);
  if (id === 'caj') {
    dejUc('zahrati', 600);
    S.warm = clamp(S.warm + 14, 0, 100);
  }
  if (id === 'hudba') {
    audio.sfx(Z.some(L => has(L, 'harmonika')) ? 'harmonika' : 'kytara');
    dejUc('hudba', 600);
    if (G.floor) G.calm(8, 'Hudba', 'music');
    // slyší to všichni kolem, i ti, kdo zrovna nemluví
    for (const x of sKym(G, q)) if (x !== q && !x.vyp) x.mood = clamp(x.mood + 0.2, -3, 3);
  }
  if (S.lide[q.id]) pamatuj(k, id === 'vodka' ? 'pil' : 'zahral', false);
  cvic('rec', 14, 'sedet' + q.id);
  const t = veta(jinak(POSEZENI[id], bylo), q.f),
    rys = zjisti(q, 3);
  // komu chyběla společnost, ten ji právě dostal
  if (S.lide[q.id] && k.prani === 'spolecnost' && !splnDruhovi(G, q, Z)) return { t, rys, pozn: ['Přesně tohle chybělo: věrnost +25'], ok: true };
  return { t, rys, pozn: pridej(q, { caj: 2, vodka: maRys(q, 'opilec') ? 6 : 3, sachy: 4, hudba: 2 }[id]!, 0.4), ok: true };
}
