// Jak dlouho a čím by to hráči trvalo nejrychleji: počítá to stejný plán cesty jako mapa, ať rádio slibuje totéž co ona.
import { S, dayN, maJm, tihne, um } from '../core/state';
import { AUT } from '../data/auta';
import { autaTu, naplneno, poRuce, prelozeno, smena, bezSverenych } from './obchod';
import { cim, jeSpoj, planCesty } from './doprava';
import { jizdne, navicVlak, stojici, trate } from './koleje';
import { volniTu, zdravy } from './parta';
import { naVlaku, vlakJa } from './souprava';
import { cestaV } from './vliv';
import { expresV } from './expres';
import { strojuNavic } from './sila-vlaku';

export interface Kudy {
  den: number;
  /** druh vozidla; prázdné = po svých, „spoj“ = osobní vlak */ t: string;
  /** palivo na to tu není */ malo?: true;
}
/** Čím vším se dá jezdit. */
const PALIVA = [...new Set(Object.values(AUT).flatMap(a => (a.pali ? [a.pali[0]] : [])))];
/** Odhad a k němu ceny jízdenek a jestli na ně tehdy bylo: peníze se mění pořád, ale vadí to jen přes tuhle mez. */
type Zapis = Kudy & { j?: [number, boolean][]; /** jak dlouho by to trvalo bez expresu */ bez?: number };
let klic = '',
  M = new Map<string, Zapis>();
/** Na čem odhad stojí. Když se nic z toho nezmění, platí ten starý. */
export const klicCest = () =>
  [
    S.seed,
    S.city,
    dayN(),
    Math.floor((S.t % 1440) / 180),
    trate().length,
    S.zatar?.length || 0,
    // co je v nádržích a na skladě: po dotankování musí rádio i mapa říkat totéž
    ...PALIVA.map(i => Math.floor(poRuce(i))),
    S.zamky?.includes('maso') ? 'z' : '',
    // osobní vlak, který už stojí u nástupiště, tam bude dřív
    stojici(),
    navicVlak()?.z || '',
    // expres jezdí obden: když odjede, platí až ten další
    ...expresV(S.city).map(x => Math.round((S.t + x.odj) / 10)),
    S.parta.length,
    // vlaku chybí ruce, dokud někdo leží
    S.parta.filter(zdravy).length,
    // co z cesty pěšky dělá jinou cestu: výbava, náklad a co hráč umí
    poRuce('lyze') > 0 ? 'l' : '',
    poRuce('kompas') > 0 ? 'k' : '',
    ['spacak', 'varic', 'zapalky', 'udice'].map(i => +(poRuce(i) > 0)).join(''),
    S.eq.nohy?.i || '',
    tihne().toFixed(3),
    ['rizTeren', 'rizSnih', 'rizVlak', 'rizLet'].map(i => +um(i)).join(''),
    maJm('sever') ? 's' : '',
    maJm('srdceledu') ? 'l' : '',
    cestaV(),
    smena() ? 1 : 0,
    // vánice zavírá silnice
    S.van && S.t >= S.van.od && S.t < S.van.do ? S.van.kr : '',
    // rozbitou trať si vlak spraví z toho, co je po ruce, a na četu na trati počká
    ...['ocel', 'kolej', 'prkna', 'hrebiky', 'drevo'].map(i => Math.min(400, bezSverenych(i))),
    (S.prace || []).map(p => p.k + p.do).join(),
    S.vlak ? 1 : 0,
    // z vlaku se jede vlakem, který na žádném nádraží mezi auty není
    ...(naVlaku() ? [vlakJa()!] : autaTu()).map(
      a =>
        `${a.id}${a.t}${a.st < 8 ? 'x' : a.st < 40 ? 'p' : 'j'}${a.up.join()}${prelozeno(a) ? 'n' : ''}${naplneno(a.nak) > 4 ? 4 : ''}${a.trasa ? 't' : ''}${a.vag?.join('.') || 0}${a.lok?.map(l => l.t + (l.st < 8 ? 'x' : '')).join('.') || 0}.${strojuNavic(a)}${a.nad ? Math.round(a.nad * 10) : ''}`
    )
  ].join('/');
/** Zapomene spočítané cesty; jen pro měření rychlosti. */
export const zapomenCesty = () => {
  klic = '';
};
/** Platí spočítaná cesta i s penězi, které má hráč teď? */
export const platiCesta = (o: Zapis) => !o.j || o.j.every(([k, ma]) => S.rub >= k === ma);
export function kudyTam(m: string): Zapis {
  const k = klicCest();
  if (k !== klic) {
    klic = k;
    M = new Map();
  }
  let o = M.get(m);
  if (o && platiCesta(o)) return o;
  o = undefined;
  if (m === S.city) return { den: 0, t: '' };
  const G = { c: S.cities[S.city] } as any;
  const j: [number, boolean][] = [];
  let bez: number | undefined;
  for (const a of cim(m)) {
    const c = planCesty(G, m, a),
      ex = a?.t === 'expres';
    if (jeSpoj(a)) j.push([jizdne(c.km, ex), S.rub >= jizdne(c.km, ex)]);
    if (c.ne) continue;
    if (!ex) bez = Math.min(bez ?? Infinity, c.den);
    const malo = !!c.pal && c.pal[2] < c.pal[1];
    // kdo nemá čím topit, zatím nejede, ale palivo se sežene spíš než jiné auto
    if (!o || c.den + (malo ? 0.5 : 0) < o.den + (o.malo ? 0.5 : 0)) o = { den: c.den, t: a?.t || '', ...(malo ? { malo } : {}) };
  }
  o ||= { den: planCesty(G, m, null).den, t: '' };
  if (j.length) o.j = j;
  if (o.t === 'expres') o.bez = bez ?? planCesty(G, m, null).den;
  M.set(m, o);
  return o;
}
export const dnyTam = (m: string) => kudyTam(m).den;
/** Expres jezdí obden: podle něj se lhůty nedávají, jen ten, kdo ho chytne, má náskok. */
export const dnyBezExpresu = (m: string) => kudyTam(m).bez ?? kudyTam(m).den;
/** Kolikátého dne tam hráč nejdřív bude. */
export const denPrijezdu = (m: string) => Math.floor(S.t / 1440 + kudyTam(m).den) + 1;
/** Čím by se tam jelo: ikona a slovo. */
export const cimTam = (k: Kudy): [string, string] =>
  k.t === 'spoj'
    ? ['train', 'osobním vlakem']
    : k.t === 'expres'
      ? ['train', 'expresem']
      : k.t
        ? [AUT[k.t].ic || 'truck', AUT[k.t].cs]
        : ['walk', 'po svých a stopem'];
