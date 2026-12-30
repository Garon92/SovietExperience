// Cesta z prvního kraje: světelná mapa doma, věc od sousedů a trať, která se otevře, když skončí pán kraje.
// Nic z toho není povinné. Kdo chce zůstat doma, tomu se nic nezavře ani neuteče.
import type { Goal } from './base';
import type { City as Mesto } from '../core/state';
import { S, cityS, dayN, has } from '../core/state';
import { CITIES, MESTO } from '../data/cities';
import { HLAVNI } from '../data/moc';
import { ITEMS } from '../data/items';
import { KRAJ } from '../data/kraje';
import { KRAJOVA, KRAJOVE } from '../data/krajove';
import { mn } from '../core/rod';
import { SOUSEDI } from './moc';
import { autaTu, smena } from './obchod';
import { zasobaJen } from './jentady';
import { jeMale, kMestu, odVlaku } from '../data/mista';
import { domov } from './svet';
import { hl } from './hlasy';
import { klicTrati, naTrati, poKolejich, trate, usek } from './koleje';
import { kmM } from './doprava';
import { klicCest, kudyTam, platiCesta } from './kudytam';
import { zapis } from './denik';

// ——— světelná mapa doma ———
/** Z kterých krajů už doma něco má: kraj → den. Kdo hrál dřív, má tam, co už držel. */
export const namape = (): Record<string, number> => (S.mapaD ||= { ...(S.krj || {}) });
const domaKraj = () => S.cities[domov()]?.kraj || '';
/** Kraje, které svítí na mapě, rodný první. */
export const svitiNaMape = (): string[] => {
  const k = domaKraj();
  return [k, ...Object.keys(namape()).filter(x => x !== k)].filter(x => KRAJOVA[x]);
};
/** Kolik cizích krajů už na mapě svítí. Moskva na ní žárovku nemá, kdo v ní bydlí, má cizí všechny. */
export const odjinud = () => svitiNaMape().length - rodny();
const rodny = () => (KRAJOVA[domaKraj()] ? 1 : 0);
/** Přivezl už hráč domů něco odjinud? Že se přistěhoval z jiného kraje, to samo nestačí. */
export const dovezl = () => odjinud() > 0 && !!(namape().pr || S.goals.soused);
/** Co hráč přinesl domů odjinud, rozsvítí na mapě další žárovky. Vrátí všechny kraje, které se právě rozsvítily. */
export function prinesl(): string[] {
  if (!domov() || S.city !== domov() || !S.store) return [];
  const M = namape(),
    L = [S.inv, S.store, ...autaTu().map(a => a.nak)],
    nove = KRAJOVE.filter(k => M[k.kraj] == null && L.some(l => has(l, k.vec) > 0)).map(k => k.kraj);
  for (const k of nove) M[k] = dayN();
  const cizi = nove.filter(k => k !== domaKraj());
  if (cizi.length) M.pr ??= dayN();
  return cizi;
}
/** Mapa na zdi nebo v komoře vždycky ukazuje, co platí teď. 1 = přibyla do komory, 2 = na zdi se něco rozsvítilo. */
export function dorovnejMapu(c: Mesto): 0 | 1 | 2 {
  if (!S.mapaD?.ma && !dovezl()) return 0;
  const txt = svitiNaMape().join(',');
  let je = false,
    zmena = false;
  for (const m of Object.values(S.cities)) {
    for (const L of Object.values(m.puts || {}))
      for (const p of L)
        if (p.k === 'mapa_svaz') {
          je = true;
          if (p.txt !== txt) ((p.txt = txt), (zmena ||= m === c));
        }
    for (const q of m.komora || []) if (q.k === 'mapa_svaz') ((je = true), (q.txt = txt));
  }
  if (je || S.mapaD!.ma) return zmena ? 2 : 0;
  S.mapaD!.ma = 1;
  (c.komora ||= []).unshift({ k: 'mapa_svaz', seed: 1, txt, den: dayN() });
  return 1;
}

/** Věc z dosud zhasnutého kraje, kterou má hráč u sebe nebo ve voze, a mapa doma o ní ještě neví. */
export function vezu(): { kraj: string; vec: string } | null {
  if (!domov()) return null;
  const M = namape(),
    L = [S.inv, ...autaTu().map(a => a.nak), ...(S.vlak && S.store ? [S.store] : [])],
    k = KRAJOVE.find(k => k.kraj !== domaKraj() && M[k.kraj] == null && L.some(l => has(l, k.vec) > 0));
  return k ? { kraj: k.kraj, vec: k.vec } : null;
}

// ——— co by doma chtěli od sousedů ———
interface Soused {
  kraj: string;
  m: string;
  den: number;
  /** palivo na to tu není */ malo?: true;
  /** leží to tady na trhu, nikam se jet nemusí */ tady?: true;
}
// a kde neberou rubly, tam se napřed musí něco prodat
const tiha = (s: { kraj: string; m: string; t: string }) => (!s.t && ITEMS[KRAJOVA[s.kraj].vec].kg > 15 ? 3 : 0) + (smena(s.m) ? 0.7 : 0);
let paS = '',
  paK: ReturnType<typeof kudyTam>[] = [],
  soN: Soused | null = null;
/** Kam je to nejblíž pro věc, kterou doma ještě nemají. Počítá se tím, čím se tam hráč opravdu dostane. */
export function soused(): Soused | null {
  const M = namape(),
    tu = cityS()?.kraj || '';
  // hráč už dojel, kam měl: teď jde o to dojít k pultu, ne jet o město dál
  // na hrázi, letišti ani v sovchoze žádný trh není
  if (tu !== domaKraj() && KRAJOVA[tu] && M[tu] == null && !jeMale(odVlaku(S.city)) && zasobaJen() > 0)
    return { kraj: tu, m: S.city, den: 0, tady: true };
  const p = klicCest() + '|' + Object.keys(M).length;
  if (p === paS && paK.every(platiCesta)) return soN;
  paS = p;
  paK = [];
  // kam vede opravená trať, to může být blíž než město, které je blíž na mapě
  const T = new Set([...trate().flatMap(k => k.split('|')), ...Object.values(S.moc?.trat || {}).flatMap(t => [t.m, t.po])]),
    pocet: Record<string, number> = {};
  const L = CITIES.filter(c => c.kraj !== domaKraj() && M[c.kraj] == null && KRAJOVA[c.kraj] && c.id !== S.city)
    .map(c => ({ c, km: kmM(S.city, c.id) }))
    .sort((a, b) => a.km - b.km)
    // z každého kraje to nejbližší, ať je z čeho vybírat
    .filter(({ c }) => {
      const naT = T.has(c.id) ? c.kraj + '|' : c.kraj;
      return (pocet[naT] = (pocet[naT] || 0) + 1) <= 2;
    })
    .slice(0, 18)
    .map(({ c }) => {
      const k = kudyTam(c.id);
      paK.push(k);
      return { kraj: c.kraj, m: c.id, den: k.den, t: k.t, ...(k.malo ? { malo: k.malo } : {}) };
    })
    // těžký kus se na zádech daleko nenese: pěšky má přednost to, co se vejde do kapsy
    .sort((a, b) => a.den + tiha(a) - b.den - tiha(b));
  // na hrázi nebo v sovchoze cizího kraje: jeho město je za kopcem a pult má plný
  const u = jeMale(odVlaku(S.city)) && L.find(x => x.m === kMestu(S.city) && !(S.cities[x.m] && zasobaJen(x.m) < 1));
  return (soN = u || L[0] || null);
}
const dnu = (d: number) => (d < 0.75 ? 'půl dne' : mn(Math.max(1, Math.round(d)), 'den', 'dny', 'dní'));
/** Úkoly, které vedou ven z rodného kraje: [po kterém úkolu přijdou na řadu, úkol]. */
export function ukolyCesty(): [string, Goal][] {
  const n = domov() ? odjinud() : 0,
    s = n < 14 && domov() ? soused() : null,
    // napřed domov. Kdo to má daleko, tomu se o tom řekne, až když má čím jet, nebo když už se zabydlel
    cas = n > 0 || !!vezu() || (!!s && dayN() >= (s.den <= 4.5 ? 8 : s.den <= 8 ? 14 : 24)),
    v = n < 14 ? vezu() : null,
    h = v
      ? `${ITEMS[v.vec].cs}: máš naloženo. Teď ${S.city === domov() ? 'dojít domů' : `domů, ${MESTO[domov()]?.cs || 'do vlaku'}`}`
      : s?.tady
        ? `${ITEMS[KRAJOVA[s.kraj].vec].cs}: ${S.rub < 1 && !smena(S.city) ? 'na trhu tady, chce to peníze' : smena(S.city) ? 'na trhu tady, napřed tam něco prodej' : 'kup ji tady na trhu'}`
        : s
          ? `${ITEMS[KRAJOVA[s.kraj].vec].cs}: ${MESTO[s.m].cs}, ${KRAJ[s.kraj].cs}, ${dnu(s.den)}${s.malo ? '. Chybí palivo' : ''}`
          : undefined,
    T = Object.values(S.moc?.trat || {}).sort((a, b) => b.den - a.den)[0],
    byl = (k: string) => Object.values(S.cities).some(c => c.kraj === k && c.id !== S.city) || S.cities[S.city]?.kraj === k;
  return [
    ['dilna', { id: 'soused', cs: 'Přivez věc z cizího kraje', ic: 'map', n: 1, have: () => (domov() && dovezl() ? 1 : 0), xp: 260, mimo: !cas, h }],
    [
      'pan',
      {
        id: 'zatrat',
        cs: `Podívej se dál: ${T ? KRAJ[T.k].cs : ''}`,
        ic: 'train',
        n: 1,
        have: () => (T && byl(T.k) ? 1 : 0),
        xp: 420,
        mimo: !T,
        h: T && tratCs(T)
      }
    ],
    ['pan', { id: 'soused5', cs: 'Rozsviť na mapě doma pět cizích krajů', ic: 'map', n: 5, have: () => (domov() ? odjinud() : 0), xp: 1600, h }],
    [
      'kraje5',
      {
        id: 'soused13',
        cs: 'Rozsviť na mapě doma celý Svaz',
        ic: 'star',
        n: KRAJOVE.length - rodny(),
        have: () => (domov() ? odjinud() : 0),
        xp: 7000,
        h
      }
    ]
  ];
}

// ——— trať k sousedům ———
export interface TratDal {
  /** kraj, ke kterému vede */ k: string;
  /** první město za hranicí */ m: string;
  /** kam až je opravená */ po: string;
  den: number;
}
const tratCs = (t: TratDal) => (t.po === t.m ? `z ${kdeH(t)} jezdí vlak do města ${MESTO[t.m].cs}` : `trať je opravená do města ${MESTO[t.po].cs}`);
const kdeH = (t: TratDal) => {
  const k = Object.entries(S.moc?.trat || {}).find(([, q]) => q === t)?.[0] || '';
  return `města ${MESTO[HLAVNI[k]]?.cs || ''}`;
};
/** Tolik kilometrů spraví železničáři sami, když jim v tom nikdo nebrání. Delší trať zůstane kus na hráči. */
const OPRAVI = 700;
/** Pán kraje skončil: z hlavního města pustí trať k sousedům, ke kterým je to nejblíž a kde hráč ještě nebyl. */
export function otevriTrat(kraj: string): TratDal | null {
  const z = HLAVNI[kraj],
    T = S.moc && (S.moc.trat ||= {});
  if (!z || !T || T[kraj] || !naTrati(z)) return null;
  const byl = new Set(Object.values(S.cities).map(c => c.kraj)),
    L = CITIES.filter(c => SOUSEDI(kraj).includes(c.kraj) && naTrati(c.id))
      .map(c => ({ c, p: poKolejich(z, c.id, false) }))
      .filter(x => x.p)
      .sort((a, b) => +byl.has(a.c.kraj) - +byl.has(b.c.kraj) || a.p!.km - b.p!.km)[0];
  if (!L) return null;
  const C = L.p!.L;
  let km = 0,
    po = z;
  for (let i = 1; i < C.length; i++) {
    const k = klicTrati(C[i - 1], C[i]);
    km += usek(C[i - 1], C[i])[2];
    // první úsek vždycky, ať z města aspoň někam něco jede
    if (i > 1 && km > OPRAVI && km - usek(C[i - 1], C[i])[2] > OPRAVI / 2) break;
    if (!trate().includes(k)) trate().push(k);
    // co na trati leželo, to jeho lidi odklidili s sebou
    if (S.zatar) S.zatar = S.zatar.filter(q => q.k !== k);
    po = C[i];
  }
  T[kraj] = { k: L.c.kraj, m: L.c.id, po, den: dayN() };
  // odtamtud se příští večer někdo ozve
  hl().zve = L.c.kraj;
  hl().dal[1] = Math.min(hl().dal[1], S.t);
  zapis('train', `Trať: ${MESTO[z].cs} – ${MESTO[po].cs}. Dál je ${KRAJ[L.c.kraj].cs}`);
  return T[kraj];
}
/** Jedna věta pro hráče. */
export const tratVzkaz = (t: TratDal, kraj: string) =>
  t.po === t.m
    ? `${MESTO[HLAVNI[kraj]].cs}: jezdí vlak do města ${MESTO[t.m].cs}. Tam začíná ${KRAJ[t.k].cs}`
    : `${MESTO[HLAVNI[kraj]].cs}: trať je opravená do města ${MESTO[t.po].cs}. Dál je ${KRAJ[t.k].cs}`;
/** Kdo pána porazil dřív, než se tohle umělo, dostane trať taky. */
export function denTrati(N: string[]) {
  for (const k of Object.keys(S.moc?.sef || {})) {
    if (S.moc!.trat?.[k]) continue;
    const t = otevriTrat(k);
    if (t) N.push(tratVzkaz(t, k));
  }
}
