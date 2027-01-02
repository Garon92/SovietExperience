// Co který bonus doopravdy dělá: jedna krátká věta a číslo „teď → potom“. Počítá se stejnými vzorci jako hra, takže nemůže slibovat víc.
import { S, clamp, has, hladK, hojeniV, kdyby, maxAp, maxHp, maxKg, mod, odkud, propusti, ztiseni, City } from '../core/state';
import { ITEMS } from '../data/items';
import { Attr, KROK, MOD, Mod, Perk } from '../data/rules';
import { prirazka } from './obchod';
import { naftaV } from './doprava';
import { obranaM } from './obyvatele';
import { domov } from './svet';
import { pacRozpis, pacSance, sluchDveri } from './paceni';
import { stropVl } from './vyvoj';
import { STROP_VL } from '../data/postava';

interface Ucinek {
  /** jedna věta: co se zlepší */ t: string;
  /** jméno čísla */ n: string;
  j: string;
  f: () => number;
  /** rozdíl proti běžnému člověku, tak má znaménko a nula znamená „nic navíc“ */ pr?: 1;
}
const doma = (): City | undefined => S.cities[domov()];
export const UCINEK: Record<Mod, Ucinek> = {
  kg: { t: 'Uneseš víc, než tě náklad zpomalí.', n: 'nosnost', j: ' kg', f: maxKg },
  hp: { t: 'Vydržíš víc ran.', n: 'zdraví', j: '', f: maxHp },
  ap: { t: 'V boji stihneš v jednom tahu víc.', n: 'akce', j: '', f: maxAp },
  melee: { t: 'Zbraně nablízko i pěsti bijí víc.', n: 'rány nablízko', j: ' %', f: () => mod('melee'), pr: 1 },
  gun: { t: 'Každý výstřel bolí víc.', n: 'rány střelbou', j: ' %', f: () => mod('gun'), pr: 1 },
  hit: { t: 'Přičte se k šanci, že zasáhneš.', n: 'přesnost', j: ' %', f: () => mod('hit'), pr: 1 },
  crit: { t: 'Šance na kritickou ránu, která bolí 1,8×.', n: 'kritická rána', j: ' %', f: () => mod('crit') },
  dodge: { t: 'Odečte se od šance, že tě trefí.', n: 'úhyb', j: ' %', f: () => mod('dodge'), pr: 1 },
  arm: { t: 'Každá rána tě bolí míň.', n: 'rány menší o', j: ' %', f: () => (1 - propusti(mod('arm'))) * 100 },
  heat: { t: 'Mrznout začneš až ve větší zimě.', n: 'nemrzneš do', j: '°', f: () => 16 - mod('heat') },
  loot: { t: 'Ve skříních a bednách najdeš víc věcí.', n: 'nalezené věci', j: ' %', f: () => mod('loot'), pr: 1 },
  rare: { t: 'Vzácné věci a lepší jakost padají častěji.', n: 'vzácné věci', j: ' %', f: () => mod('rare'), pr: 1 },
  lock: {
    t: 'Šperhák povolí spíš. Platí na dveře i na trezory.',
    n: 'běžný zámek',
    j: ' %',
    f: () => clamp(40 + mod('lock') + (has(S.inv, 'paklice') ? 12 : 0), 5, 97)
  },
  quiet: { t: 'Vidí a slyší tě až z menší dálky.', n: 'krok je slyšet na', j: ' m', f: () => KROK * ztiseni() },
  heal: { t: 'Léky vrátí víc a rány se hojí rychleji.', n: 'obvaz vrátí', j: ' zdraví', f: () => (ITEMS.obvaz.hp || 0) * hojeniV() },
  trade: { t: 'Levněji nakoupíš a dráž prodáš.', n: 'zboží za 100 ₽ koupíš za', j: ' ₽', f: () => 100 * (1 + prirazka()) },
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
  jidlo: { t: 'Každé jídlo víc zasytí.', n: 'sytost jídla', j: ' %', f: () => mod('jidlo'), pr: 1 },
  nafta: { t: 'Auto spálí míň.', n: 'spotřeba auta', j: ' %', f: () => 100 * (naftaV() - 1), pr: 1 },
  veleni: { t: 'Tvoji lidé víc vydrží a silněji bijí.', n: 'síla party', j: ' %', f: () => mod('veleni'), pr: 1 }
};
const cs = (v: number) => String(v).replace('.', ',').replace('-', '−');
/** Kroky jsou krátké, tam rozhodují desetiny; jinde stačí celá čísla. */
const kolik = (m: Mod, v: number) => kolikU(UCINEK[m], v, m === 'quiet');
const kolikU = (u: Pick<Ucinek, 'pr'>, v: number, desetiny = false) => {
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
export const celkem = (m: Mod): [string, string] => {
  const u = UCINEK[m],
    v = kolik(m, u.f());
  return [u.n, u.pr && v === '0' ? 'nic navíc' : v + u.j];
};
/** Čísla, která jsou lepší menší: cena, spotřeba, hlad, dálka kroků a mráz, od kterého hráč mrzne. */
const MENSI: Mod[] = ['trade', 'nafta', 'eat', 'quiet', 'heat'];
/** Tím větší, čím je na tom postava líp; počítá se z téhož čísla, které hráč vidí. */
export const lepsi = (m: Mod) => UCINEK[m].f() * (MENSI.includes(m) ? -1 : 1);
/** Co se stane, když bonus přibude: „obvaz vrátí 24 → 32 zdraví“. Když se číslo nehne, řekne jen, kde stojí. */
export function potom(m: Mod, v: number): string {
  const u = UCINEK[m],
    a = kolik(m, u.f()),
    b = kolik(m, kdyby(m, v, u.f));
  // strop: další bonus už s číslem nehne a karta to přizná
  const strop = v !== 0 && u.f() === kdyby(m, v, u.f);
  return `${u.n} ${a === b ? (strop ? 'už ' : '') + a : `${a} → ${b}`}${u.j}`;
}
/** Pravidlo vchodu: co s hráčem opravdu udělá, i když už podobných platí víc. */
export function pravidloT(h: { my?: string }, r: { id: string; m: Partial<Record<Mod, number>> }): string[] {
  const my = h.my;
  return (Object.entries(r.m) as [Mod, number][]).map(([m, v]) => {
    const u = UCINEK[m],
      ted = (id?: string) => ((h.my = id), kolik(m, u.f()));
    try {
      const a = ted(),
        b = ted(r.id);
      const j = u.j.replace(' ', '\u00a0');
      return a === b ? `${u.n} ${a}${j}, ${Math.abs(v) < 1 ? 'skoro stejně' : 'víc to nejde'}` : `${u.n} ${a} → ${b}${j}`;
    } finally {
      h.my = my;
    }
  });
}
/** Karta zvyku: ke každému číslu věta a proměna, a co umí navíc. */
export const kartaT = (p: Perk): { t: string; z: string }[] => [
  ...(Object.entries(p.m) as [Mod, number][]).map(([m, v]) => ({ t: UCINEK[m].t, z: potom(m, v).replace(/ (?=[^ ]+$)/, '\u00a0') })),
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
const MIMO: Partial<Record<Attr, Omit<Ucinek, 't'>[]>> = {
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
  const U = [...Z_BODU[a].map(m => ({ ...UCINEK[m], des: m === 'quiet' })), ...(MIMO[a] || []).map(u => ({ ...u, des: false }))],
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
  return U.map(({ n, j }, i) => {
    const k = dal.findIndex(x => x[i] !== ted[i]);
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
