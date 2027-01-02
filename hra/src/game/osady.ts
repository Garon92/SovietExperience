// Osady: každé místo mimo domov, kde má hráč byt nebo kde nechal lidi. Vede je správce. Dvůr tam jede dál, poruchy
// i obranu řeší on a po hráči nikdo nic nechce; jednou za týden přijde jeden řádek, co poslali.
import { mista } from './obyvatele';
import type { Hra } from './base';
import { S, City, add, dar, dayN, it, kusy, stat } from '../core/state';
import { rng, hash } from '../core/rng';
import { misto, jeMale, DRUH, Male } from '../data/mista';
import { ZB } from '../data/zbozi';
import { DRUHY_P, podzemiM } from '../data/podzemi';
import { SPRAVCI } from '../data/spravci';
import { jmenoDomu } from '../world/domy';
import { bezSverenych, vejde } from './obchod';
import { skladV, volnoV } from './dvory';
import { zPoRuky } from './doprava';
import { domov, maDomov } from './svet';
import { novyClovek } from './lide';
import { povest } from './rezie';
import { zapis } from './denik';
import { audio } from '../audio/audio';
import { denZast } from './zastavky';
import { denPodz } from './podzemi';
type N = [string, number][];
/** Všechny osady, malé i městské. */
export const osady = () => Object.keys(S.moc.osady);
export const osada = (id: string) => S.moc.osady[id];
/** Co stojí zabydlet byt v novém místě. */
export const cenaBytu = (): N => [
  ['prkna', 6],
  ['zarovka', 2],
  ['drat', 3],
  ['hrebiky', 4]
];
/** Kdo osadu vede. Nikoho nestojí a nikdo se s ním nepotká, jen se podepisuje pod zprávy. */
const spravce = (id: string) => novyClovek(id + '/spravce', rng(hash(S.seed + id + '/spravce')), misto(id)?.kraj).name;
/** Hráč se tu právě zabydlel: první místo je domov, každé další osada. */
export function noveMisto(c: City) {
  if (domov() === c.id) return stat('domovu');
  // kdo se zabydlí v místě, které už osadou je, nezaložil tím druhou
  const nova = !S.moc.osady[c.id];
  staneSeOsadou(c);
  if (nova) stat('osad');
}
/** Místo přebírá správce. Lidé, kteří tu žijí, zůstávají; parta a lidé se jménem jdou s hráčem, leda by tu zůstali všichni. */
export function staneSeOsadou(c: City, vsichni = false) {
  S.moc.osady[c.id] ||= { den: dayN(), kdo: spravce(c.id) };
  c.zle = undefined;
  const d = S.cities[domov()];
  if (!vsichni && d && d !== c && c.crew.length) {
    d.crew.push(...c.crew);
    c.crew = [];
  }
}
/** Kolik lidí si správce do osady přivede. */
const LIDI_OSADY = 12;
/** Správce si dá do pořádku vchod a za ním přijde pár lidí. Když se tam hráč vrátí, v oknech se svítí a z komína se kouří. */
function ozij(c: City) {
  const h = c.houses[c.base.b + '/' + c.base.sec],
    dni = dayN() - S.moc.osady[c.id].den;
  if (!h || dni < 2) return;
  h.el ||= dayN();
  if (dni > 3) h.top ||= dayN();
  if (dni % 2 === 0 && (c.lidi || 0) < Math.min(mista(c), LIDI_OSADY)) c.lidi = (c.lidi || 0) + 1;
  // i pod správcem se počítá, jak dlouho tu lidé žijí: až tu bude domov, umějí se o sebe postarat
  if (c.lidi) {
    c.lidiOd ??= Math.min(dayN(), S.moc.osady[c.id].den + 4);
    c.lidiMax = Math.max(c.lidiMax || 0, c.lidi);
  }
}
/** Z osady je domov: tady se teď žije, sem se vozí dárky a sem chodí lidé. `vsichni` = ve starém domově zůstane každý, kdo tam je. */
export function staneSeDomovem(c: City, vsichni = false) {
  const byl = S.cities[domov()];
  S.dom = c.id;
  delete S.moc.osady[c.id];
  c.lidi ||= 0;
  if (byl && byl !== c) staneSeOsadou(byl, vsichni);
}
// ——— malá místa ———
/** Budovy se správcem, bez kterých z místa osada nebude a které hráč ještě nemá. */
const zbyvaZabrat = (G: Hra) => G.city.blds.filter(b => SPRAVCI[b.kind] && !G.c.houses[b.id + '/0']?.mine);
/** Proč z tohohle místa ještě nejde udělat osadu; '' = jde. */
export function osadaNe(G: Hra): string {
  const m = misto(S.city) as Male;
  if (!jeMale(S.city) || !m) return 'jen malá místa';
  if (!DRUH[m.typ]?.zb) return 'není tu co vyrábět';
  if (osada(S.city) || maDomov(G.c)) return 'už je tvoje';
  if (G.street.some(u => u.side === 'zly' && u.st !== 'mrtvy')) return 'ještě tu někdo je';
  const zb = zbyvaZabrat(G);
  if (!zb.length) return '';
  const N: Record<string, number> = {};
  for (const b of zb) N[jmenoDomu(b).toLowerCase()] = (N[jmenoDomu(b).toLowerCase()] || 0) + 1;
  return `ještě zaber: ${Object.entries(N)
    .map(([k, n]) => (n > 1 ? n + '× ' : '') + k)
    .join(', ')}`;
}
export const CENA_OSADY: N = [
  ['prkna', 10],
  ['tusonka', 4],
  ['drat', 4]
];
export const mamNaOsadu = () => CENA_OSADY.every(([i, n]) => bezSverenych(i) >= n);
export function zalozOsadu(G: Hra): boolean {
  if (osadaNe(G) || !mamNaOsadu()) return false;
  for (const [i, n] of CENA_OSADY) zPoRuky(i, n);
  S.moc.osady[S.city] = { den: dayN(), kdo: spravce(S.city) };
  stat('osad');
  povest('k', 6);
  G.xp(150);
  zapis('stan', `Osada ${misto(S.city)!.cs}`);
  audio.sfx('pila');
  G.pridejVec(S.city, 'vlajky');
  G.checkGoals();
  G.save();
  return true;
}
/** Co malá osada dá za den: [věc, kusů]. */
export const vynosOsady = (id: string) => (osada(id) ? vynosMista(id) : null);
/** Co by to místo dávalo, kdyby osadou bylo. */
export function vynosMista(id: string): [string, number] | null {
  const m = misto(id) as Male,
    zb = m && DRUH[m.typ]?.zb;
  if (!zb) return null;
  const z = ZB[zb[0]];
  return [z.i, Math.max(1, Math.round(zb[1] * z.ks * 0.62 * (dar('osady') ? 1.5 : 1)))];
}
// ——— týden ———
// první den se počítá do týdne taky
const tyden = () => (S.osy ||= { od: dayN() - 1, rub: 0, v: {}, p: {} });
/** Co osada vyrobila nebo prodala, sečte se do nedělní zprávy. `z` = město, z jehož podzemí to přišlo. */
export function doTydne(i: string, n: number, z?: string) {
  const T = tyden();
  if (z) (T.p ||= {})[z] = (T.p[z] || 0) + n;
  else if (i === 'rub') T.rub += n;
  else T.v[i] = (T.v[i] || 0) + n;
}
/**
 * Co se do skladů nevejde, to správci prodají. Prvních pár rublů denně dají snadno, další za čtvrtinu a od `hodne` už jdou skoro zadarmo:
 * víc lidí s penězi v okolí není, takže za každé zdvojnásobení hromady přibude pořád stejně. Vydělávat se má na trhu, ne plným skladem.
 */
export const PREBYTEK = { dil: 0.3, prvni: 40, dal: 0.25, hodne: 2000 };
export const zaPrebytek = (x: number) => {
  const { prvni, dal, hodne } = PREBYTEK,
    m = Math.min(x, hodne);
  return Math.min(m, prvni) + dal * Math.max(0, m - prvni) + (x > hodne ? dal * hodne * Math.log(x / hodne) : 0);
};
/** kolik by dnešní přebytky ze všech dvorů, osad i trati stály, než se sečtou, a co v nich je */
let preb = 0;
const prebV = new Map<string, number>();
export function prodejPrebytek(i: string, n: number) {
  preb += it(i).val * PREBYTEK.dil * n;
  prebV.set(i, (prebV.get(i) || 0) + n);
}
/** Jednou denně za všechno dohromady. Celé rubly, ať zpráva sedí s peněženkou. */
function vyuctujPrebytky(N: string[]) {
  const r = Math.round(zaPrebytek(preb)),
    V = [...prebV]
      .map(([i, n]) => [i, Math.round(n)] as const)
      .filter(q => q[1] > 0)
      .sort((a, b) => it(b[0]).val * b[1] - it(a[0]).val * a[1]);
  preb = 0;
  prebV.clear();
  if (r < 1) return;
  S.rub = Math.round((S.rub + r) * 10) / 10;
  N.push(
    `Prodané přebytky: ${V.slice(0, 6)
      .map(([i, n]) => `${n}× ${it(i).cs}, `)
      .join('')}+${r} ₽`
  );
}
/** Dodávka domů odjinud, v kusech. Uloží se, co se vejde, zbytek se prodá; co už doma leží, to zůstane. */
export function domuPrijde(i: string, n: number, z?: string) {
  const d = S.cities[domov()],
    m = d ? Math.min(n, volnoV(d.id, i), d.id === S.city ? vejde('sklad', i) : Infinity) : 0;
  if (m > 0) {
    add(skladV(d!.id)!, kusy(i, m));
    doTydne(i, m, z);
  }
  if (n > m) prodejPrebytek(i, n - m);
}
/** Den malých osad: co vyrobily, jde rovnou domů. */
export function denOsad(N: string[]) {
  const T = tyden();
  for (const id of osady()) {
    if (S.cities[id] && maDomov(S.cities[id])) ozij(S.cities[id]);
    const v = vynosOsady(id);
    if (v) domuPrijde(...v);
  }
  denZast(N);
  denPodz();
  vyuctujPrebytky(N);
  if (dayN() - T.od < 7) return;
  const V = Object.entries(T.v)
    .sort((a, b) => it(b[0]).val * b[1] - it(a[0]).val * a[1])
    .slice(0, 3)
    .map(([i, n]) => `${n}× ${it(i).cs.toLowerCase()}`);
  if (T.rub >= 1) V.unshift(`+${Math.round(T.rub)} ₽`);
  if (V.length) N.push(`${S.zast && Object.keys(S.zast).length ? (osady().length ? 'Osady a trať' : 'Trať') : 'Osady'} za týden: ${V.join(', ')}`);
  // z podzemí chodí věci pod vlastním jménem, ať je jasné, kde se berou
  const P = Object.entries(T.p || {}).flatMap(([id, n]) => {
    const d = podzemiM(id),
      q = d && DRUHY_P[d].dar;
    return q?.den ? [`${q.cs} (${misto(id)!.cs}): ${n}× ${it(q.den[0]).cs.toLowerCase()}`] : [];
  });
  if (P.length) N.push(`Z podzemí domů za týden: ${P.slice(0, 3).join(', ')}${P.length > 3 ? ' a další' : ''}`);
  S.osy = { od: dayN(), rub: 0, v: {}, p: {} };
}
