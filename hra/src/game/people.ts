// Lidé na místě: kdo tu dneska stojí, co má v ranci a co si o věcech myslí při obchodu.
import { obecM } from '../data/mista';
import { jeZena } from '../data/jmena';
import { rng, R, hash } from '../core/rng';
import { S, coJeTo, St, Clovek, add, mk, val, mod, has, cityS, spend, take, it, krajS, dayN, hour } from '../core/state';
import { Trait, SAY } from '../data/rules';
import { ITEMS } from '../data/items';
import { nasobek } from './obchod';
import { VYS, vezeKupec } from './vysilani';
import { novyClovek, odhal, pozdrav, ranec, znami, maRys, sklon, veta, vekSk } from './lide';
/** Zná hráč jeho jméno? Obchodníka zná každý, ostatní až od chvíle, kdy se s ním dal do řeči. */
export const znaJmeno = (n: Npc) => !!(n.known || n.trader || S.lide[n.c?.id || '']);
/** Jak se o něm všude píše. */
export const jmeno = (n: Npc) => (znaJmeno(n) ? n.name : n.byl || n.cedule || (n.f ? 'Neznámá' : 'Neznámý'));
export interface Npc {
  id: string;
  /** kdo to je; paměť a vztah drží on */ c?: Clovek;
  por: string;
  name: string;
  f: boolean;
  /** starší dělení povah, podle něj jedou ceny a hrozby */ trait: Trait;
  known: boolean;
  mood: number;
  goods: St[];
  rub: number;
  trader: boolean;
  line: string;
  asked: number;
  gave: number;
  stole: boolean;
  lvl: number;
  left?: boolean;
  thr: number;
  want?: string;
  /** první dojem už proběhl */ vst?: boolean;
  /** co dnes s tímhle člověkem hráč už dělal */ hot: Record<string, number>;
  /** co si dnes spolu prodali: kolik kusů od něj, za kolik, kolik kusů od hráče a za kolik */ ucet?: Ucet;
  hired?: boolean;
  beaten?: boolean;
  /** protivník, který se vzdal: jak se mu říkalo, než řekl jméno */ byl?: string;
  /** příjmení z cedulky na dveřích */ cedule?: string;
  gone?: boolean;
  /** přijel na pozvání z rádia: platí líp */ zvany?: 1;
  /** směnka, kterou hráči dluží (`dluznik.klic`) */ dluzi?: string;
}
/** Krátká replika: `f` = mluví žena. */
export const say = (k: keyof typeof SAY, f = false) => {
  const t = veta(R.pick(SAY[k]), f);
  return hour() < 17 && hour() > 5 ? t.replace('Dobrý večer', 'Dobrý den') : t;
};
const STARE: Record<string, Trait> = {
  stedry: 'hodny',
  pobozny: 'hodny',
  prostoduchy: 'hodny',
  dlouhoprsty: 'lhar',
  vypocitavy: 'lakomy',
  podezrivy: 'lakomy',
  hrdina: 'drsny',
  pomstychtivy: 'drsny',
  zbabely: 'zoufaly',
  opilec: 'zoufaly'
};
const POVAHY: Trait[] = ['poctivy', 'lakomy', 'zoufaly', 'lhar', 'blazen', 'drsny', 'hodny'];
/** Vlastnost, která je na něm vidět nejvíc: podle ní se chová v obchodě. */
export const hlavniRys = (c: Clovek): string => POVAHY.find(x => c.rysy.includes(x)) || c.rysy.find(x => STARE[x]) || c.rysy[0];
export const povaha = (c: Clovek): Trait => POVAHY.find(x => c.rysy.includes(x)) || c.rysy.map(x => STARE[x]).find(Boolean) || 'poctivy';
/** Postaví člověka na místo. Stejné místo = stejný člověk, dokud neodejde; někdy se potká známý. */
export function makeNpc(
  id: string,
  seed: number,
  trader = false,
  kraj = '',
  /** podle čeho vypadá, když se ještě nezná; co má den po dni u sebe, určuje vždycky `seed` */ tvar = seed
): Npc {
  const r = rng(tvar),
    kr = kraj || krajS().id;
  let cid = S.city + '/' + id;
  let c = S.lide[cid];
  // kdo tu stával, odešel nebo už nežije: na jeho místě je dneska někdo jiný
  while (c && (c.mrtvy || obecM(c.mesto) !== obecM(S.city))) c = S.lide[(cid += '~')];
  if (!c && !trader && id[0] === 's') c = znami(r, id) as Clovek;
  // nový člověk má svou tvář i svou povahu, i když stojí na stejném místě
  c ||= novyClovek(cid, cid.endsWith('~') ? rng(hash(cid + tvar)) : r, kr, { obchod: trader });
  return zClovek(id, c, seed, trader);
}
/** Kupec, kterého hráč pozval rádiem: platí líp a ráno přijel s tím, o co si hráč řekl. */
export function pozvany(n: Npc, j: number): Npc {
  n.zvany = 1;
  const v = vezeKupec(j);
  // co mu hráč už dneska odkoupil, to se mu do vozu nevrátí
  if (v && !n.hot.vezl) (add(n.goods, mk(v[0], v[1])), (n.hot.vezl = 1));
  return n;
}
/** Obyvatel bytu, který se odstěhoval nebo už nežije. */
export const odesel = (k: string) => {
  const c = S.lide[S.city + '/' + k];
  return !!c && (!!c.mrtvy || obecM(c.mesto) !== obecM(S.city));
};
/** Kdo je dnes na kterém místě: vrátí-li se tam hráč, najde stejného člověka se stejným zbožím a penězi. */
const DNESNI = new Map<string, { d: number; n: Npc }>();
export function clovekTady(id: string, seed: number, trader = false, tvar = seed): Npc {
  const k = S.city + '/' + id,
    x = DNESNI.get(k);
  // potkal-li ho hráč mezitím jinde, má už u sebe něco jiného
  if (x && x.d === dayN() && ZIVI.has(x.n)) return x.n;
  const n = makeNpc(id, seed, trader, '', tvar);
  DNESNI.set(k, { d: dayN(), n });
  return n;
}
/** Člověk na objednávku (dlužník, adresát dopisu, hlas z rádia): pokaždé stejný, a když má dané jméno nebo věk, sedí k němu i tvář. */
export function objednany(id: string, seed: number, jm = '', o: { vek?: number; zena?: boolean } = {}): Npc {
  const cid = S.city + '/' + id,
    // co je napsané, platí; ze jména se to odhaduje, jen když to nikdo neřekl
    zena = o.zena ?? (jm ? jeZena(jm) : undefined),
    sedi = (c: Clovek) => (zena == null || !!c.f === zena) && (o.vek == null || vekSk(c.vek) === o.vek);
  let i = 0;
  if ((zena != null || o.vek != null) && !S.lide[cid]) while (i < 240 && !sedi(novyClovek(cid, rng(seed + i), krajS().id))) i++;
  // hledá se jen tvář: zboží a peníze na další dny musí být stejné, i když ho hra po načtení už zná a nehledá
  const n = clovekTady(id, seed, false, seed + i);
  if (jm) n.name = n.c!.name = jm;
  return n;
}
/** Protivník, který se vzdal: chlap v síle, a když měl jméno, tak pod ním. */
export function vzdal(id: string, seed: number, byl: string, jm: string, zena: boolean): Npc {
  const cid = S.city + '/' + id,
    kr = krajS().id,
    sedi = (c: Clovek) => c.f === zena && c.vek < 58;
  let i = 0;
  while (i < 60 && !sedi(novyClovek(cid, rng(seed + i), kr))) i++;
  const c = novyClovek(cid, rng(seed + i), kr),
    n = zClovek(id, c, seed);
  if (jm) n.name = c.name = jm;
  n.byl = byl;
  return n;
}
/** Nová nebo načtená hra: nikdo z minula tu nestojí. */
export const zapomenLidi = () => {
  DNESNI.clear();
  ZIVI.clear();
};
/** S kým se hráč dneska mohl potkat. Každý jen jednou: tam, kde ho hráč viděl nebo oslovil naposled. */
const ZIVI = new Set<Npc>();
/** Pro který den má člověk věci a chuť přichystané. */
const DEN = new WeakMap<Npc, { d: number; seed: number }>();
/** Co má dneska u sebe. */
function denni(c: Clovek, seed: number, trader: boolean) {
  const r = rng(hash(seed + 'ranec' + dayN()));
  return { goods: ranec(c, r, trader), rub: trader ? r.int(60, 260) : maRys(c, 'zoufaly') ? r.int(0, 6) : r.int(2, 46) };
}
/** Potkal ho dnes hráč i jinde? Je to pořád on: má tentýž ranec, tutéž náladu a totéž „dnes už ne“. Zapisuje se odteď jen `n`. */
function prevezmi(n: Pick<Npc, 'c'>): Partial<Npc> | null {
  const z = [...ZIVI].find(q => q !== n && q.c === n.c);
  if (!z) return null;
  ZIVI.delete(z);
  if (DEN.get(z)?.d !== dayN()) return null;
  return { goods: z.goods, rub: z.rub, mood: z.mood, gave: z.gave, thr: z.thr, ucet: z.ucet, hot: z.hot };
}
/** Stojí tu od včerejška? S novým dnem má nové věci a „dnes už ne“ ze včerejška neplatí. */
export function novyDen(n: Npc) {
  const x = DEN.get(n);
  if (!x || !n.c || n.byl) return;
  const jinde = prevezmi(n);
  ZIVI.add(n);
  if (jinde) {
    Object.assign(n, jinde);
    x.d = dayN();
  }
  if (x.d === dayN()) return;
  Object.assign(n, denni(n.c, x.seed, n.trader), { mood: 0, gave: 0, thr: 0, ucet: undefined, hot: n.hot.nese ? { nese: n.hot.nese } : {} });
  x.d = dayN();
  DNESNI.set(S.city + '/' + n.id, { d: x.d, n });
}
/** Kdo hráče zná, tomu zůstane, co dneska měl, prodal a dostal, i když se hra zavře. */
export function ulozRance() {
  const d = dayN();
  for (const n of ZIVI) {
    const c = n.c;
    // koho hráč potkal včera, ten dnešek nezná: jeho zboží ani „dnes už ne“ se do nového dne nepíšou
    if (!c || S.lide[c.id] !== c || DEN.get(n)?.d !== d) continue;
    if (n.hired || c.mrtvy) delete c.dnes;
    else c.dnes = [d, n.goods, Math.round(n.rub), Math.round(n.mood * 10) / 10, n.hot, n.gave, Math.round(n.thr * 1000) / 1000, n.ucet];
  }
  for (const c of Object.values(S.lide)) if (c.dnes && c.dnes[0] !== d) delete c.dnes;
}
export function zClovek(id: string, c: Clovek, seed: number, trader = false): Npc {
  // kdo si otevřel stánek, ten prodává, i když ho hráč zná z ulice
  trader ||= !!c.kram;
  // kdo má paměť na tváře, ten pozná to hlavní dřív, než druhý promluví
  if (S.str.includes('pamet') && hlavniRys(c)) odhal(c, hlavniRys(c));
  const jinde = prevezmi({ c }),
    z = c.dnes?.[0] === dayN() ? c.dnes : null,
    ma = z ? { goods: z[1].map(s => ({ ...s })), rub: z[2] } : denni(c, seed, trader),
    n: Npc = {
      id,
      c,
      por: c.por,
      name: c.name,
      f: c.f,
      trait: povaha(c),
      known: !!S.lide[c.id] || S.str.includes('pamet'),
      mood: z ? z[3] : 0,
      ...ma,
      trader,
      line: pozdrav(c),
      asked: 0,
      gave: z ? z[5] : 0,
      stole: false,
      lvl: c.lvl,
      // co se usmlouvalo, platí stejně dlouho jako to, kolikrát se dnes smlouvalo
      thr: z?.[6] || 0,
      ucet: z?.[7],
      hot: z ? { ...z[4] } : {},
      ...jinde
    };
  DEN.set(n, { d: dayN(), seed });
  ZIVI.add(n);
  return n;
}
/** Co si dva lidé dnes prodali a ještě si nevrátili: kolik kusů má kdo od koho a co za kus dal. */
export type Ucet = Record<string, { od: [number, number]; ode: [number, number] }>;
/** Výbava jde kus po kusu: dvě různě ošoupané kytary jsou dvě věci a každá má svou cenu. Opotřebení je až na konci. */
const druhU = (s: St) =>
  [s.i, s.q || 0, s.jm || '', ITEMS[s.i].slot ? hash(JSON.stringify([s.up || 0, s.dil || 0, s.mt || 0, s.m || 0, s.rc || 0])) : coJeTo(s)].join('|') +
  '|';
const klicU = (s: St) => druhU(s) + (ITEMS[s.i].slot ? s.o || 0 : 0);
/** Řádek účtu, ke kterému kus patří. Co hráč koupil a mezitím ošoupal, to je pořád ta koupená věc. */
const radekU = (n: Npc, s: St, mine: boolean): string => {
  const k = klicU(s);
  if (!mine || !ITEMS[s.i].slot || n.ucet?.[k]) return k;
  const d = druhU(s);
  return (
    Object.keys(n.ucet || {}).find(
      q => q.startsWith(d) && n.ucet![q].od[0] > 0 && +q.slice(d.length) < (s.o || 0) && !S.inv.some(x => x !== s && klicU(x) === q)
    ) || k
  );
};
/** Jak tvrdě smlouvá: násobí se tím všechno, co chce za svoje. Níž než na polovinu nikdo nejde. */
export const tvrdost = (n: Npc) =>
  Math.max(0.5, ({ lakomy: 1.12, poctivy: 1, zoufaly: 0.82, lhar: 1, blazen: 0.95, drsny: 1.06, hodny: 0.9 } as any)[n.trait] + (n.thr || 0));
/** Z čeho se skládá cena: kolik stojí běžný kus, kolik jich se jen vrací a za kolik rublů šel každý vrácený z ruky do ruky. */
const rozpis = (n: Npc, s: St, mine: boolean) => {
  const u = n.ucet?.[radekU(n, s, mine)],
    [m, za] = u ? (mine ? u.od : u.ode) : [0, 0];
  return { kus: cenaU(n, s, mine) / s.n, zpet: Math.min(m, s.n), za };
};
/** Vrácený kus se počítá rovnou v rublech: zpátky jde nejlíp za tolik, kolik za něj kdo dal, ať se tenkrát platilo čímkoliv. */
const cenaZpet = (kus: number, za: number, t: number, mine: boolean) => (mine ? Math.min(kus / t, za) : Math.max(kus * t, za));
/** Co leží na miskách: která věc a kolik kusů. */
export type Miska = [St, number][];
/**
 * Kolik hráč v obchodě platí v rublech; záporné = dostane. Běžné zboží se napřed vyruší kus za kus a teprve na rozdíl si ten druhý
 * přirazí. `proti` = za svoje věci chce ten druhý víc, než kolik hráč dává.
 */
export function vyuctuj(n: Npc, dam: Miska, vezmu: Miska): { plati: number; proti: boolean; dava: number } {
  const t = tvrdost(n),
    /** kolik kusů z každého řádku účtu už se v tomhle obchodě vrátilo */ uz: Record<string, number> = {};
  let x = 0,
    vraci = 0,
    dava = 0;
  for (const [L, mine] of [
    [dam, true],
    [vezmu, false]
  ] as [Miska, boolean][])
    for (const [s, k] of L) {
      if (k <= 0) continue;
      const q = { ...s, n: k },
        r = rozpis(n, q, mine),
        kl = mine + radekU(n, q, mine),
        m = n.ucet?.[radekU(n, q, mine)]?.[mine ? 'od' : 'ode'][0] || 0,
        z = Math.min(k, Math.max(0, m - (uz[kl] || 0))),
        zp = z * cenaZpet(r.kus, r.za, t, mine);
      uz[kl] = (uz[kl] || 0) + z;
      if (mine) ((x -= r.kus * (k - z)), (vraci -= zp), (dava += r.kus * k));
      else ((x += r.kus * (k - z) * t), (vraci += zp));
    }
  return { plati: vraci + (x > 0 ? x : x / t), proti: x > 0, dava };
}
/** Kolik rublů stojí misku přidat nebo vzít samotnou: vlastní věci tolik, kolik za ně hráč dostane, cizí tolik, kolik zaplatí. */
export const cenaMisky = (n: Npc, L: Miska, mine: boolean): number => Math.abs((mine ? vyuctuj(n, L, []) : vyuctuj(n, [], L)).plati);
/** Rozdíl v rublech, který se doplatí: kladný platí hráč, záporný ten druhý, a nikdo nedá víc, než má. */
export const doplatek = (plati: number, moje: number, jeho: number): number =>
  plati > 0 ? Math.min(Math.ceil(plati - 1e-6), Math.floor(moje)) : -Math.min(Math.floor(-plati + 1e-6), Math.floor(jeho));
/**
 * Zapíše obchod: `mine` = dal to hráč. Volá se dřív, než věc změní majitele. `proti` = jestli v tom obchodě chtěl ten druhý víc
 * (viz `vyuctuj`): podle toho se pozná, za kolik ta věc doopravdy šla.
 */
export function doUctu(n: Npc, s: St, mine: boolean, proti = !mine) {
  const t = tvrdost(n),
    r = rozpis(n, s, mine),
    bezna = mine ? (proti ? r.kus : r.kus / t) : proti ? r.kus * t : r.kus,
    u = ((n.ucet ||= {})[radekU(n, s, mine)] ||= { od: [0, 0], ode: [0, 0] }),
    // co se vrací, to se z účtu škrtne a je to, jako by se nic nestalo; na druhou stranu přibude jen to, co je navíc
    [z, na] = mine ? [u.od, u.ode] : [u.ode, u.od],
    zpet = Math.min(z[0], s.n),
    navic = s.n - zpet;
  z[0] -= zpet;
  if (!navic) return;
  na[1] = (na[0] * na[1] + navic * bezna) / (na[0] + navic);
  na[0] += navic;
}
/** Hladový platí za jídlo, sběratel za starožitnosti, lakomec za nic. */
const cenaU = (n: Npc, s: St, mine: boolean) => {
  const d = it(s),
    c = n.c;
  // stejné ceny jako na trhu, jen lidé je tolik nehrotí
  let v = val(s) * Math.pow(nasobek(s.i), 0.6);
  if (mine) {
    v *= Math.min(0.95, 0.66 + mod('trade') / 100);
    if (d.food && (n.trait === 'zoufaly' || cityS().danger > 2)) v *= 1.5;
    if (c && maRys(c, 'sberatel') && d.cat === 'cennost') v *= 2;
    if (c && maRys(c, 'opilec') && ['vodka', 'vino'].includes(s.i)) v *= 1.9;
    if (c && maRys(c, 'pobozny') && s.i === 'ikona') v *= 2.4;
    if (c && maRys(c, 'zimomrivy') && d.heat && d.heat > 3) v *= 1.5;
    if (n.trait === 'lakomy') v *= 0.88;
    // víc než dobrý obchodník ani pozvaný kupec nedá: jinak by šlo kupovat u jednoho a prodávat druhému
    if (n.zvany) v = Math.max(v, Math.min(v * (1 + VYS.drazsi), val(s) * Math.pow(nasobek(s.i), 0.6) * 0.95));
  } else {
    v *= Math.max(1, 1.16 - mod('trade') / 100);
    if (n.trait === 'lakomy') v *= 1.15;
    if (n.trait === 'hodny') v *= 0.9;
    if (c) v *= 1 - Math.max(-0.1, Math.min(0.15, c.vz / 400)) + sklon(c.rysy, 'obch') / 500;
  }
  return v;
};
export { has, spend, take, add, mk, R };
