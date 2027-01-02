// Co který bonus doopravdy dělá: jedna krátká věta a číslo „teď → potom“. Počítá se stejnými vzorci jako hra, takže nemůže slibovat víc.
import { S, clamp, has, hladK, hojeniV, kdyby, maxAp, maxHp, maxKg, mod, odkud, propusti, ztiseni, City } from '../core/state';
import { ITEMS } from '../data/items';
import { Attr, KROK, MOD, Mod, Perk } from '../data/rules';
import { prirazka, zakV } from './obchod';
import { naftaV } from './doprava';
import { obranaM } from './obyvatele';
import { domov } from './svet';
import { pacRozpis, pacSance, sluchDveri } from './paceni';
import { stropVl } from './vyvoj';
import { STROP_VL } from '../data/postava';

interface Cislo {
  /** jméno čísla */ n: string;
  j: string;
  f: () => number;
  /** rozdíl proti běžnému člověku, tak má znaménko a nula znamená „nic navíc“ */ pr?: 1;
  /** v přehledu postavy má vlastní řádek */ vid?: 1;
}
interface Ucinek extends Cislo {
  /** jedna věta: co se zlepší */ t: string;
  /** s čím bonus hýbe dál, když první číslo narazí na strop */ dal?: Cislo[];
}
/** Šance šperháku na zámek téhle třídy; 0 = trezor. Stejné body jako `lockRozpis` a `trezorRozpis` ve hře. */
const zamek = (trida: 0 | 1 | 2 | 3) => () =>
  clamp((trida ? 66 - trida * 26 : 16) + Math.round(mod('lock')) + (has(S.inv, 'paklice') ? 12 : 0), 5, trida ? 97 : 95);
const doma = (): City | undefined => KDE || S.cities[domov()];
/** Město, kterého se změna týká, když to není domov: vchod v osadě brání osadu. */
let KDE: City | undefined;
export const UCINEK: Record<Mod, Ucinek> = {
  kg: { t: 'Uneseš víc, než tě náklad zpomalí.', n: 'nosnost', j: ' kg', f: maxKg },
  hp: { t: 'Vydržíš víc ran.', n: 'zdraví', j: '', f: maxHp },
  ap: { t: 'V boji stihneš v jednom tahu víc.', n: 'akce', j: '', f: maxAp },
  melee: { t: 'Zbraně nablízko i pěsti bijí víc.', n: 'rány nablízko', j: ' %', f: () => mod('melee'), pr: 1 },
  gun: { t: 'Každý výstřel bolí víc.', n: 'rány střelbou', j: ' %', f: () => mod('gun'), pr: 1 },
  hit: { t: 'Přičte se k šanci, že zasáhneš.', n: 'přesnost', j: ' %', f: () => mod('hit'), pr: 1 },
  crit: { t: 'Šance na kritickou ránu, která bolí 1,8×.', n: 'kritická rána', j: ' %', f: () => Math.min(100, mod('crit')) },
  dodge: { t: 'Odečte se od šance, že tě trefí.', n: 'úhyb', j: ' %', f: () => mod('dodge'), pr: 1 },
  arm: { t: 'Každá rána tě bolí míň.', n: 'rány menší o', j: ' %', f: () => (1 - propusti(mod('arm'))) * 100 },
  heat: { t: 'Mrznout začneš až ve větší zimě.', n: 'nemrzneš do', j: '°', f: () => 16 - mod('heat') },
  loot: { t: 'Ve skříních a bednách najdeš víc věcí.', n: 'nalezené věci', j: ' %', f: () => mod('loot'), pr: 1 },
  rare: { t: 'Vzácné věci a lepší jakost padají častěji.', n: 'vzácné věci', j: ' %', f: () => mod('rare'), pr: 1 },
  lock: {
    t: 'Šperhák povolí spíš. Platí na dveře i na trezory.',
    n: 'běžný zámek',
    j: ' %',
    f: zamek(1),
    dal: [
      { n: 'dobrý zámek', j: ' %', f: zamek(2) },
      { n: 'trezorový zámek', j: ' %', f: zamek(3) },
      { n: 'trezor', j: ' %', f: zamek(0) }
    ]
  },
  quiet: { t: 'Vidí a slyší tě až z menší dálky.', n: 'krok je slyšet na', j: ' m', f: () => KROK * ztiseni() },
  heal: { t: 'Léky vrátí víc a rány se hojí rychleji.', n: 'obvaz vrátí', j: ' zdraví', f: () => (ITEMS.obvaz.hp || 0) * hojeniV() },
  trade: {
    t: 'Levněji nakoupíš, dráž prodáš a zakázky ti zaplatí víc.',
    n: 'zboží za 100 ₽ koupíš za',
    j: ' ₽',
    f: () => 100 * (1 + prirazka()),
    // levněji než skoro za cenu to nikde nebude, ale na zakázkách se dá vydělat pořád víc
    dal: [{ n: 'zakázky zaplatí', j: ' %', f: () => 100 * (zakV() - 1), pr: 1, vid: 1 }]
  },
  talk: { t: 'Lidi spíš přesvědčíš: nábor, prosby, hrozby, tajemství.', n: 'přemlouvání', j: ' %', f: () => mod('talk'), pr: 1 },
  xp: { t: 'Za všechno dostaneš víc zkušeností.', n: 'zkušenosti', j: ' %', f: () => mod('xp'), pr: 1 },
  eat: { t: 'Hlad a žízeň přicházejí pomaleji.', n: 'hlad a žízeň', j: ' %', f: () => 100 * (hladK() - 1), pr: 1 },
  light: { t: 'Ve tmě uvidíš dál.', n: 'dohled', j: ' m', f: () => mod('light'), pr: 1 },
  def: {
    t: 'Domov se lépe ubrání, i když jsi pryč.',
    n: 'obrana domova',
    j: '',
    f: () => {
      const c = doma();
      return c ? obranaM(c) : mod('def');
    }
  },
  oprava: { t: 'Opravy stojí míň, z nábytku vytěžíš víc a co vyrobíš, je lepší.', n: 'materiál z nábytku', j: ' %', f: () => mod('oprava'), pr: 1 },
  chem: { t: 'Co hodíš, to zraní víc.', n: 'síla hodu', j: ' %', f: () => mod('chem'), pr: 1 },
  jidlo: { t: 'Každé jídlo tě víc zasytí. I na cestu ti ho stačí míň.', n: 'sytost jídla', j: ' %', f: () => mod('jidlo'), pr: 1 },
  nafta: { t: 'Auto spálí míň.', n: 'spotřeba auta', j: ' %', f: () => 100 * (naftaV() - 1), pr: 1 },
  veleni: { t: 'Tvoji lidé víc vydrží a silněji bijí.', n: 'síla party', j: ' %', f: () => mod('veleni'), pr: 1 }
};
const cs = (v: number) => String(v).replace('.', ',').replace('-', '−');
/** Všechna čísla, se kterými bonus hýbe: nejdřív to hlavní, pak ta další. */
export const cisla = (m: Mod): Cislo[] => [UCINEK[m], ...(UCINEK[m].dal || [])];
/** Jak se číslo ukáže. Kroky jsou krátké, tam rozhodují desetiny; jinde stačí celá čísla. */
const kolik = (m: Mod, u: Cislo) => kolikU(u, u.f(), m === 'quiet');
/** Číslo, které se změnou opravdu hne: hlavní, a když je na stropu, první další. */
const hne = (m: Mod, po: (f: () => string) => string) => {
  for (const u of cisla(m)) {
    const a = kolik(m, u),
      b = po(() => kolik(m, u));
    if (a !== b) return { u, a, b };
  }
  return null;
};
const kolikU = (u: Pick<Cislo, 'pr'>, v: number, desetiny = false) => {
  const x = desetiny ? Math.round(v * 10) / 10 : Math.round(v);
  return (u.pr && x > 0 ? '+' : '') + cs(x);
};
const plus = (v: number) => (v > 0 ? '+' : '−') + cs(Math.abs(Math.round(v * 10) / 10));
/** Číslo bonusu do seznamu: „+12 %“, „+8 kg“. Znaménko a jednotka všude stejně. */
export const hodnota = (m: Mod, v: number) => plus(v) + (MOD[m][1] === '°' || !MOD[m][1] ? MOD[m][1] : ' ' + MOD[m][1]);
/** „lepší ceny +10 %“ */
export const bonusT = (m: Mod, v: number) => `${MOD[m][0]} ${hodnota(m, v)}`;
export const bonusyT = (o: Partial<Record<Mod, number>> | [Mod, number][] = {}, krat = 1): string[] =>
  ((Array.isArray(o) ? o : Object.entries(o)) as [Mod, number][]).filter(x => x[1]).map(([m, v]) => bonusT(m, v * krat));
/** Jak je na tom hráč s bonusem dohromady: „obvaz vrátí“, „32 zdraví“. */
export const celkem = (m: Mod, u: Cislo = UCINEK[m]): [string, string] => {
  const v = kolik(m, u);
  return [u.n, u.pr && v === '0' ? 'nic navíc' : v + u.j];
};
/** Totéž do přehledu postavy: i s dalšími čísly, která stojí za vlastní řádek. */
export const celkemL = (m: Mod) =>
  cisla(m)
    .filter((u, i) => !i || u.vid)
    .map(u => celkem(m, u));
/** Čísla, která jsou lepší menší: cena, spotřeba, hlad, dálka kroků a mráz, od kterého hráč mrzne. */
const MENSI: Mod[] = ['trade', 'nafta', 'eat', 'quiet', 'heat'];
/** Tím větší, čím je na tom postava líp; počítá se z téhož čísla, které hráč vidí. */
export const lepsi = (m: Mod, u: Cislo = UCINEK[m]) => u.f() * (u === UCINEK[m] && MENSI.includes(m) ? -1 : 1);
/** Co se stane, když bonus přibude: „obvaz vrátí 24 → 32 zdraví“. Když se nehne nic, řekne jen, kde to stojí. */
export function potom(m: Mod, v: number): string {
  const h = hne(m, f => kdyby(m, v, f));
  if (h) return `${h.u.n} ${h.a} → ${h.b}${h.u.j}`;
  const strop = v !== 0 && cisla(m).every(u => u.f() === kdyby(m, v, u.f));
  return `${UCINEK[m].n} ${kolik(m, UCINEK[m])}${UCINEK[m].j}${strop ? ', víc to nejde' : ''}`;
}
/** Dá tahle karta zvyku hráči ještě něco? Která s žádným číslem nehne, ta se nenabízí. */
export const uzitecny = (p: Perk) => !!p.t || (Object.entries(p.m) as [Mod, number][]).some(([m, v]) => hne(m, f => kdyby(m, v, f)));
/** Pravidlo vchodu: co s hráčem opravdu udělá, i když už podobných platí víc. */
export function pravidloT(h: { my?: string }, r: { id: string; m: Partial<Record<Mod, number>> }, c?: City): string[] {
  const my = h.my,
    osada = !!c && c.id !== domov(),
    jm = (u: Cislo) => (osada && u === UCINEK.def ? 'obrana osady' : u.n);
  return (Object.entries(r.m) as [Mod, number][]).map(([m, v]) => {
    try {
      if (osada) KDE = c;
      h.my = undefined;
      const x = hne(m, f => {
          h.my = r.id;
          const b = f();
          h.my = undefined;
          return b;
        }),
        u = x?.u || UCINEK[m],
        j = u.j.replace(' ', '\u00a0');
      return x ? `${jm(u)} ${x.a}\u00a0→\u00a0${x.b}${j}` : `${jm(u)} ${kolik(m, u)}${j}, ${Math.abs(v) < 1 ? 'skoro stejně' : 'víc to nejde'}`;
    } finally {
      KDE = undefined;
      h.my = my;
    }
  });
}
/** Karta zvyku: ke každému číslu věta a proměna, a co umí navíc. */
export const kartaT = (p: Perk): { t: string; z: string }[] => [
  ...(Object.entries(p.m) as [Mod, number][]).map(([m, v]) => ({ t: UCINEK[m].t, z: potom(m, v).replace(/ (?=→|[^ ]+$)|(?<=→) /g, '\u00a0') })),
  ...(p.t ? [{ t: p.t((S.perks[p.id] || 0) + 1).replace(/ %/g, '\u00a0%') + '.', z: '' }] : [])
];
/** Kdo všechno k bonusu přispěl. Drobnosti se sečtou do jednoho řádku. */
export function zdroje(m: Mod, nej = 6): [string, number][] {
  const L = odkud(m);
  if (L.length <= nej) return L;
  return [...L.slice(0, nej - 1), ['ostatní', L.slice(nej - 1).reduce((a, x) => a + x[1], 0)]];
}
/** Které bonusy zvedá která vlastnost. */
const Z_BODU: Record<Attr, Mod[]> = {
  sil: ['kg', 'melee'],
  mrs: ['ap', 'hit', 'dodge', 'lock', 'quiet'],
  vyd: ['hp', 'heat', 'eat'],
  roz: ['heal', 'xp', 'oprava', 'chem'],
  vyr: ['talk', 'trade', 'veleni'],
  ste: ['loot', 'rare', 'crit']
};
/** Co vlastnost zvedá a mezi bonusy to není. */
const MIMO: Partial<Record<Attr, Cislo[]>> = {
  sil: [
    { n: 'zamčené dveře vyrazíš', j: ' %', f: () => pacSance(pacRozpis(1)) },
    { n: 'vyhrožování', j: ' %', f: () => S.a.sil * 5, pr: 1 }
  ],
  roz: [{ n: 'uslyšíš, kdo je za dveřmi', j: ' %', f: sluchDveri }]
};
/** Dá se vlastnost ještě zvednout úrovní? Strop padne, až na něm budou všechny. */
export const jdeVys = (a: Attr) => S.a[a] < stropVl();
/** Nadpis k tomu, co udělá další bod; kdo je na stropu, dozví se, kdy půjde dál. */
export const bodNadpis = (a: Attr) => (jdeVys(a) ? 'S dalším bodem:' : `Víc zatím nejde. Strop padne, až bude na ${STROP_VL} všech šest.`);
/** Co udělá další bod vlastnosti: jméno čísla a „teď → potom“. Slibuje jen body, které se dají opravdu dostat. */
export function bod(a: Attr): [string, string][] {
  const U = [
      ...Z_BODU[a].flatMap(m => cisla(m).map(u => ({ ...u, des: m === 'quiet', sk: m as string }))),
      ...(MIMO[a] || []).map(u => ({ ...u, des: false, sk: u.n }))
    ],
    f = () => U.map(u => kolikU(u, u.f(), u.des)),
    ted = f(),
    pred = S.a[a];
  /** jak by čísla vypadala o 1, 2, 3… body výš */
  const dal: string[][] = [];
  /** kolik z nich se dá opravdu dostat, než přijde strop */
  let jde = 0;
  for (let k = 0; k < 5; k++) {
    if (jde === k && jdeVys(a)) jde++;
    S.a[a]++;
    dal.push(f());
  }
  S.a[a] = pred;
  const kdy = U.map((_, i) => dal.findIndex(x => x[i] !== ted[i])),
    /** od každého bonusu jeden řádek: to, s čím bod hne, a když s ničím, tak hlavní číslo */ radek = (sk: string) => {
      const L = U.flatMap((u, i) => (u.sk === sk ? [i] : []));
      return L.find(i => kdy[i] >= 0 && kdy[i] < jde) ?? L.find(i => kdy[i] >= 0) ?? L[0];
    };
  return [...new Set(U.map(u => u.sk))].map(radek).map(i => {
    const { n, j } = U[i],
      k = kdy[i];
    // číslo, se kterým nehne ani pět bodů, už výš nejde; když je bodů do stropu míň, jen se do něj nic nezmění
    if (k < 0) return [n, `${ted[i]}${j}, strop`];
    if (k >= jde) return [n, ted[i] + j + (jde ? ', beze změny' : '')];
    return [n, `${k ? `za ${k + 1} ${k < 4 ? 'body' : 'bodů'} ` : ''}${ted[i]} → ${dal[k][i]}${j}`];
  });
}
/** Všechny bonusy postavy po skupinách, v pořadí podle toho, kde je hráč potká. */
export const PREHLED: [string, string, Mod[]][] = [
  ['Boj', 'swords', ['hp', 'ap', 'arm', 'melee', 'gun', 'hit', 'crit', 'dodge', 'chem', 'veleni']],
  ['Hledání', 'eye', ['loot', 'rare', 'lock', 'quiet', 'light', 'kg']],
  ['Přežití', 'heart', ['heal', 'heat', 'eat', 'jidlo', 'nafta']],
  ['Lidé a domov', 'conv', ['trade', 'talk', 'def', 'oprava', 'xp']]
];
