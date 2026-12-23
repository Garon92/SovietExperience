// Lidé na místě: kdo tu dneska stojí, co má v ranci a co si o věcech myslí při obchodu.
import { rng, R, hash } from '../core/rng';
import { S, St, Clovek, add, mk, val, mod, has, cityS, spend, take, it, krajS, dayN } from '../core/state';
import { Trait, SAY } from '../data/rules';
import { nasobek } from './obchod';
import { novyClovek, pozdrav, ranec, znami, maRys, sklon } from './lide';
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
  hired?: boolean;
  beaten?: boolean;
  gone?: boolean;
  /** id směnky, kterou hráči dluží */ dluzi?: string;
}
export const say = (k: string) => R.pick(SAY[k] || ['…']);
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
export const povaha = (c: Clovek): Trait =>
  (['poctivy', 'lakomy', 'zoufaly', 'lhar', 'blazen', 'drsny', 'hodny'] as Trait[]).find(x => c.rysy.includes(x)) ||
  c.rysy.map(x => STARE[x]).find(Boolean) ||
  'poctivy';
/** Postaví člověka na místo. Stejné místo = stejný člověk, dokud neodejde; někdy se potká známý. */
export function makeNpc(id: string, seed: number, trader = false, kraj = ''): Npc {
  const r = rng(seed),
    kr = kraj || krajS().id,
    cid = S.city + '/' + id;
  let c = S.lide[cid];
  if (!c && !trader && id[0] === 's') c = znami(r) as Clovek;
  c ||= novyClovek(cid, r, kr, { obchod: trader });
  return zClovek(id, c, seed, trader);
}
/** Kdo je dnes na kterém místě: vrátí-li se tam hráč, najde stejného člověka se stejným zbožím a penězi. */
const DNESNI = new Map<string, { d: number; n: Npc }>();
export function clovekTady(id: string, seed: number, trader = false): Npc {
  const k = S.city + '/' + id,
    x = DNESNI.get(k);
  if (x && x.d === dayN()) return x.n;
  const n = makeNpc(id, seed, trader);
  DNESNI.set(k, { d: dayN(), n });
  return n;
}
/** Nová nebo načtená hra: nikdo z minula tu nestojí. */
export const zapomenLidi = () => DNESNI.clear();
export function zClovek(id: string, c: Clovek, seed: number, trader = false): Npc {
  const r = rng(hash(seed + 'ranec'));
  return {
    id,
    c,
    por: c.por,
    name: c.name,
    f: c.f,
    trait: povaha(c),
    known: !!S.lide[c.id] || S.str.includes('pamet'),
    mood: 0,
    goods: ranec(c, r, trader),
    rub: trader ? r.int(60, 260) : maRys(c, 'zoufaly') ? r.int(0, 6) : r.int(2, 46),
    trader,
    line: pozdrav(c),
    asked: 0,
    gave: 0,
    stole: false,
    lvl: c.lvl,
    thr: 0,
    hot: {}
  };
}
/** Kolik si člověk cení věci: hladový platí za jídlo, sběratel za starožitnosti, lakomec za nic. */
export const worth = (n: Npc, s: St, mine: boolean) => {
  const d = it(s),
    c = n.c;
  // stejné ceny jako na trhu, jen lidé je tolik nehrotí
  let v = val(s) * Math.pow(nasobek(s.i), 0.6);
  if (mine) {
    v *= 0.62 + mod('trade') / 260;
    if (d.food && (n.trait === 'zoufaly' || cityS().danger > 2)) v *= 1.5;
    if (c && maRys(c, 'sberatel') && d.cat === 'cennost') v *= 2;
    if (c && maRys(c, 'opilec') && ['vodka', 'vino'].includes(s.i)) v *= 1.9;
    if (c && maRys(c, 'pobozny') && s.i === 'ikona') v *= 2.4;
    if (c && maRys(c, 'zimomrivy') && d.heat && d.heat > 3) v *= 1.5;
    if (n.trait === 'lakomy') v *= 0.88;
  } else {
    v *= 1.18 - mod('trade') / 420;
    if (n.trait === 'lakomy') v *= 1.15;
    if (n.trait === 'hodny') v *= 0.9;
    if (c) v *= 1 - Math.max(-0.1, Math.min(0.15, c.vz / 400)) + sklon(c.rysy, 'obch') / 500;
  }
  return v;
};
export { has, spend, take, add, mk, R };
