// Domov může přerůst skutečnost. Co vyrobí továrna, z toho rostou domy: napřed chalupa z prken, potom paneláky, obchod,
// škola a nakonec celá čtvrť za poslední ulicí. Místo si hráč vybere na plánu a dům pak roste každý den o kus.
import type { Goal, Hra } from './base';
import { S, City, House, PristavS, St, add, dayN, kusy, mk, stat } from '../core/state';
import { hash, rng } from '../core/rng';
import type { BK } from '../world/panelak';
import type { P2 } from '../world/level';
import type { Estate } from '../world/estate';
import { DOMY, bytyPatra, maVytah, pudorysy } from '../world/domy';
import { najdiMisto } from '../world/pridane';
import { Parcela, StavbaD, jdeRust, parcely, pristav, rozmer, rozsir, stavenisteU } from '../world/pristavba';
import { mn } from '../core/rod';
import { coDa, PROUD_DOMU } from './vynosy';
import { zapis } from './denik';
import { domov, jeOsada } from './svet';
import { NA_BYT, zije } from './obyvatele';
import { bezRetezu, pamatujVybrane, zbudeP } from './mojeulice';
type Cena = [string, number][];
const c = (s: string): Cena => s.split(' ').map(q => [q.split(':')[0], +q.split(':')[1]]);
export interface DruhS {
  id: string;
  k: BK;
  cs: string;
  /** vchodů a pater */ n: number;
  p: number;
  dni: number;
  cena: Cena;
  t: string;
  /** stačí jeden na celý domov */ jeden?: true;
}
/** Co se dá postavit, od chalupy po věžák, a pak domy pro všechny. */
export const STAVENI: DruhS[] = [
  {
    id: 'chalupa',
    k: 'chalupa',
    cs: 'Chalupa',
    n: 1,
    p: 1,
    dni: 2,
    cena: c('prkna:24 cihly:14 hrebiky:16 sklo:2'),
    t: 'Z prken a cihel. Stačí na ni pila a kladivo.'
  },
  {
    id: 'drevak',
    k: 'drevak',
    cs: 'Dřevěný dům',
    n: 1,
    p: 2,
    dni: 3,
    cena: c('prkna:60 cihly:24 hrebiky:40 sklo:6 trubka:4'),
    t: 'Dvě patra ze dřeva a teplá kamna v každém bytě.'
  },
  {
    id: 'mestan',
    k: 'mestan',
    cs: 'Cihlový dům',
    n: 1,
    p: 4,
    dni: 5,
    cena: c('cihly:120 prkna:40 ocel:16 sklo:12 trubka:8 drat:12'),
    t: 'Vejde se i do úzké mezery mezi domy.'
  },
  {
    id: 'p5',
    k: 'p5',
    cs: 'Pětipatrák',
    n: 2,
    p: 5,
    dni: 7,
    cena: c('panel:40 ocel:30 sklo:30 trubka:20 drat:30'),
    t: 'Dva vchody z panelů. Panely lije betonárka.'
  },
  {
    id: 'vez',
    k: 'vez',
    cs: 'Věžák',
    n: 1,
    p: 14,
    dni: 9,
    cena: c('panel:70 ocel:70 sklo:42 trubka:30 kabel:20'),
    t: 'Málo místa na zemi, hodně oken do tmy.'
  },
  {
    id: 'p9',
    k: 'p9',
    cs: 'Panelák',
    n: 2,
    p: 9,
    dni: 10,
    cena: c('panel:80 ocel:60 sklo:54 trubka:36 kabel:18'),
    t: 'Devět pater a dva vchody. Je vidět přes celé město.'
  },
  {
    id: 'gastronom',
    k: 'gastronom',
    cs: 'Obchod',
    n: 1,
    p: 1,
    dni: 4,
    jeden: true,
    cena: c('cihly:60 ocel:12 sklo:16 zarovka:6'),
    t: 'Ráno se před ním bude stát fronta.'
  },
  {
    id: 'trznice',
    k: 'trznice',
    cs: 'Tržnice',
    n: 1,
    p: 1,
    dni: 5,
    jeden: true,
    cena: c('ocel:40 sklo:24 cihly:60 zarovka:8'),
    t: 'Stánky pod střechou, ať se nemrzne.'
  },
  {
    id: 'skola',
    k: 'skola',
    cs: 'Škola',
    n: 1,
    p: 2,
    dni: 8,
    jeden: true,
    cena: c('panel:30 ocel:24 sklo:40 prkna:40 papir:20'),
    t: 'Děti mají kam chodit a ty se od nich něco dozvíš.'
  },
  {
    id: 'poliklinika',
    k: 'poliklinika',
    cs: 'Poliklinika',
    n: 1,
    p: 3,
    dni: 7,
    jeden: true,
    cena: c('panel:24 ocel:20 sklo:24 latka:20 trubka:16'),
    t: 'Čisté chodby a někdo v bílém plášti.'
  },
  {
    id: 'kotelna',
    k: 'kotelna',
    cs: 'Kotelna',
    n: 1,
    p: 1,
    dni: 5,
    jeden: true,
    cena: c('cihly:80 ocel:30 trubka:40'),
    t: 'Jedno uhlí ohřeje třikrát víc lidí.'
  },
  {
    id: 'kino',
    k: 'kino',
    cs: 'Kino',
    n: 1,
    p: 1,
    dni: 6,
    jeden: true,
    cena: c('cihly:90 ocel:20 latka:30 zarovka:20 prkna:30'),
    t: 'Večer se promítá a je slyšet hudbu až na dvůr.'
  }
];
export const DRUHS: Record<string, DruhS> = Object.fromEntries(STAVENI.map(d => [d.id, d]));
/** Bydlí se v něm, nebo slouží všem? */
export const obytne = (d: { k: string }) => !!DOMY[d.k as BK].byty || !!DOMY[d.k as BK].dum;
export const semeno = (m: City, p: { x: number; z: number }) => (hash(m.seed + '/pristav/' + p.x + '/' + p.z) % 1e9) + 1;
/** Kolik bytů bude v kterém vchodě. Spočítá se z plánu domu, ještě než stojí. */
export function bytuStavby(k: BK, n: number, p: number, sem: number): number[] {
  const D = DOMY[k];
  if (D.dum) return [2];
  if (!D.byty) return [];
  const r = rng(sem),
    b = { ...pudorysy(k, r, n, p, { pod: 0 }), floors: p, kind: k } as any;
  return Array.from({ length: n }, (_, s) => Array.from({ length: p }, (_, f) => bytyPatra(b, s, f).length).reduce((a, x) => a + x, 0));
}
const lidiV = (d: DruhS, sem: number) => bytuStavby(d.k, d.n, d.p, sem).reduce((a, x) => a + x, 0) * NA_BYT;
/** Pro kolik lidí dům bude, když se postaví na tohle místo. Půdorys je na každém trochu jiný a tohle je ten, který tu opravdu vyroste. */
export const lidiTady = (m: City, d: DruhS, q: { x: number; z: number }) => lidiV(d, semeno(m, q));
const ROZPETI: Record<string, [number, number]> = {};
/** Pro kolik lidí takový dům bývá, od nejmenšího po největší. */
export function lidiDruhu(d: DruhS): [number, number] {
  return (ROZPETI[d.id] ||= (() => {
    const L = Array.from({ length: 60 }, (_, i) => lidiV(d, 7 + i * 7919));
    return [Math.min(...L), Math.max(...L)];
  })());
}
/** Kolik dní to potrvá: čím víc lidí doma, tím víc rukou na stavbě. */
export const dniStavby = (m: City, dni: number) =>
  Math.max(1, Math.round(dni * (zije(m) >= 240 ? 0.6 : zije(m) >= 90 ? 0.75 : zije(m) >= 30 ? 0.9 : 1)));
/** Kolik staveb zvládnou lidé najednou. */
export const stavebNaraz = (m: City) => Math.min(4, 1 + Math.floor(zije(m) / 60));
export const rozestavene = (m: City) => (m.pristav || []).filter(p => !p.ok);
/** Kolik pater už stojí. První dny jsou jen základy, střecha přijde až nakonec. */
export function patraTed(p: PristavS): number {
  if (p.ok) return p.p;
  const k = Math.min(1, (dayN() - p.od) / (p.do - p.od));
  return k < 0.2 || p.p < 2 ? 0 : Math.min(p.p - 1, Math.max(1, Math.floor((p.p * (k - 0.1)) / 0.9)));
}
/** Veřejné domy, které si hráč postavil: o každém z nich se povídá dál. */
export const verejnych = (m: City) => (m.pristav || []).filter(p => p.ok && !obytne(p)).length;
/** Veřejný dům, který postavili hráčovi lidé: má být uvnitř zařízený, uklizený a má v něm být živo. */
export const verejnaStavba = (m: City, b: number) => m.pristav?.find(p => p.b === b && p.ok && !obytne(p));
/** Kolik domů domov přibral a kolik má nových čtvrtí; pro mapu a kroniku. */
export const pribylo = (m: City) => (m.pristav || []).filter(p => p.ok).length;
export const noveCtvrti = (m: City) => (m.ctvrte || []).filter(q => q.ok).length;
// ——— scéna ———
const proScenu = (m: City): StavbaD[] =>
  (m.pristav || []).map(p => ({
    k: p.k as BK,
    x: p.x,
    z: p.z,
    d: p.d as 0 | 1,
    n: p.n,
    p: p.p,
    ted: patraTed(p),
    seed: semeno(m, p),
    cisto: !!(p.vyk || p.ok)
  }));
/** Podrží místo pro hráčovy domy, dokud se po městě rozmisťuje, co se mění den ode dne. Vrátí, čím místo zase pustit. */
export function drzMista(m: City, E: Estate): () => void {
  const D: number[] = [],
    L = E.lvl;
  for (const p of m.pristav || []) {
    const [w, h] = rozmer(p.k as BK, p.d as 0 | 1, p.n);
    for (let z = p.z - 1; z < p.z + h + 4; z++)
      for (let x = p.x - 1; x < p.x + w + 4; x++)
        if (L.in(x, z) && !L.solid[L.i(x, z)]) {
          L.solid[L.i(x, z)] = 1;
          D.push(L.i(x, z));
        }
  }
  return () => D.forEach(i => (L.solid[i] = 0));
}
/** Nová čtvrť, hráčovy domy a ruch kolem těch rozestavěných. */
export function postavPristav(m: City, E: Estate) {
  E.pristav = klicPristavu(m);
  for (let i = 0; i < noveCtvrti(m); i++) rozsir(E, i, JMENA[i % JMENA.length]);
  if (!m.pristav?.length) return;
  const L = proScenu(m),
    prvni = E.blds.length;
  pristav(E, L);
  rozeberPod(m, E);
  for (const p of m.pristav) p.vyk = 1;
  stavenisteU(E, L, prvni, (k, x, z, max) => najdiMisto(E, k, x, z, { max, vyhni: (a, b) => naDvore(m, a, b) }));
}
/** Co měl hráč na ulici a teď tam stojí dům, to se rozebralo do skladu: nezmizí to a nepočítá se to do krásy ulice. */
function rozeberPod(m: City, E: Estate) {
  for (const p of E.props) {
    if (!p.ul || !p.off || !m.ulice?.includes(p.ul)) continue;
    m.ulice = m.ulice.filter(v => v !== p.ul);
    pamatujVybrane(m, p.k, m.venku?.['u:' + p.ul[6]]);
    for (const [i, n] of zbudeP(p, m) || []) add(m.id === S.city ? S.store : (m.sklad ||= []), mk(i, n));
    bezRetezu(m, p.ul[6]);
  }
}
const naDvore = (m: City, x: number, z: number) =>
  !!m.yard?.m.some(q => Math.abs(q.x + 1 - x) < 6 && Math.abs(q.z + 1 - z) < 6) ||
  !!m.yard?.b.some(q => Math.abs(q.x - x) < 5 && Math.abs(q.z - z) < 5);
/** Čím se pozná, že scéna vypadá jinak než včera. */
export const klicPristavu = (m: City) => [(m.pristav || []).map(patraTed).join('.'), noveCtvrti(m)].join('/');
/** Kde lidé z domova staví a bydlí, tam už mlha neleží: [x, z, poloměr]. */
export function odkryto(m: City, E: Estate): [number, number, number][] {
  const L: [number, number, number][] = (m.pristav || []).map(p => [...stredStavby(p), 26]);
  for (const q of E.ctvrti || [])
    if (q.id === 'nova') for (let x = q.x0 + 14; x < q.x1 + 14; x += 28) for (let z = q.z0 + 14; z < q.z1 + 14; z += 28) L.push([x, z, 30]);
  return L;
}
// ——— stavba ———
/** Proč teď stavět nejde; prázdné = jde to. */
export function stavetNejde(G: Hra, d: DruhS): string {
  const m = G.c;
  if (jeOsada(m) || m.id !== domov()) return 'staví se jen doma';
  if (d.jeden && rozestavene(m).some(p => p.k === d.k)) return 'už se staví';
  if (d.jeden && ((m.pristav || []).some(p => p.k === d.k) || m.druhy?.includes(d.k))) return 'ten už tu máš';
  if (rozestavene(m).length >= stavebNaraz(m)) return stavebNaraz(m) > 1 ? 'víc staveb najednou lidé nezvládnou' : 'napřed dostav ten rozestavěný';
  return G.can(d.cena) ? '' : 'chybí materiál';
}
/** Kde by dům mohl stát. */
export function pozemky(G: Hra, d: DruhS, max = 8): Parcela[] {
  const m = G.c,
    E = G.city,
    e = E.entries.find(e => e.b === m.base.b && e.sec === m.base.sec);
  if (!e) return [];
  const plno: [number, number, number, number][] = [
    ...(m.yard?.m || []).map(q => {
      const [w, h] = G.yard.size(q.k, q.r);
      return [q.x, q.z, q.x + w, q.z + h] as [number, number, number, number];
    }),
    ...(m.yard?.b || []).map(q => [q.x, q.z, q.x + 1, q.z + 1] as [number, number, number, number]),
    // pod domem by se k potrubí už nikdo nedostal
    ...(m.yard?.tr || []).map(k => [k % 1000, Math.floor(k / 1000), (k % 1000) + 1, Math.floor(k / 1000) + 1] as [number, number, number, number])
  ];
  return parcely(E, d.k, d.n, { od: e.out, plno, max });
}
/** Zaplatí a vykope základy. */
export function zacniStavbu(G: Hra, d: DruhS, q: Parcela): boolean {
  const m = G.c;
  if (stavetNejde(G, d)) return false;
  G.pay(d.cena);
  const dni = dniStavby(m, d.dni);
  m.pristav ||= [];
  m.pristav.push({
    k: d.k,
    x: q.x,
    z: q.z,
    d: q.d,
    n: d.n,
    p: d.p,
    od: dayN(),
    do: dayN() + dni,
    b: Math.max(G.city.blds.length, ...m.pristav.map(p => p.b + 1))
  });
  stat('staveb');
  zapis('crate', `Kope se jáma: ${d.cs}`);
  return true;
}
const vysoky = (p: PristavS) => maVytah({ kind: p.k, floors: p.p } as any);
/** Co po stavbě zbylo v jednom vchodě: dvacetina materiálu, který na ni padl. Dům má `n` vchodů a každý svou bednu. */
export const poStavbe = (k: string, n: number): St[] => {
  const d = STAVENI.find(d => d.k === k);
  return (d?.cena || [])
    .filter(([i]) => i !== 'panel')
    .map(([i, m]) => kusy(i, Math.max(1, Math.round((m * 0.05) / Math.max(1, n)))))
    .slice(0, 4);
};
/** Hotový dům patří domovu celý: jde v něm proud, topí se a nikdo ho nemusí dobývat. */
function dostav(m: City, p: PristavS, N: string[], doma: boolean) {
  const B = bytuStavby(p.k as BK, p.n, p.p, semeno(m, p)),
    d = STAVENI.find(d => d.k === p.k),
    den = dayN();
  for (let s = 0; s < Math.max(1, B.length); s++)
    // výtah se předává v chodu: na nové stavbě není co opravovat
    m.houses[p.b + '/' + s] = {
      klid: 100,
      rules: [],
      known: true,
      mine: true,
      left: 0,
      el: den,
      top: den,
      ...(vysoky(p) ? { vytah: den } : {}),
      byt: B[s] || 0,
      druh: p.k
    } as House;
  if (!B.length) {
    if (!m.druhy?.includes(p.k)) (m.druhy ||= []).push(p.k);
    // druhá kotelna přidá stejně jako ta první
    const kw = PROUD_DOMU[p.k] || 0,
      q = m.kwb?.[p.k] || [0, 0];
    if (kw) (((m.kwb ||= {})[p.k] = [q[0] + 1, q[1] + kw]), (m.kwp = (m.kwp || 0) + kw));
  }
  const byty = B.reduce((a, x) => a + x, 0) * NA_BYT,
    cs = d?.cs || DOMY[p.k as BK].cs;
  N.push(
    `${doma ? '' : 'Doma: '}${cs} stojí${byty ? `, místo pro ${mn(byty, 'člověka', 'lidi', 'lidí')}` : ''}${coDa(p.k) && !byty ? ` (${coDa(p.k)})` : ''}`
  );
  zapis('home', `${cs} stojí${byty ? ` a vejde se do něj ${byty} lidí` : ''}`);
  stat('domuPostaveno');
}
/** Dům dostavěný, když byl hráč pryč, zapomněl, co je zač, a domov pak bez hráče nesklízel. Volá se při načtení. */
export function srovnejPristav() {
  for (const m of Object.values(S.cities))
    for (const p of m.pristav || [])
      if (p.ok) for (const [k, h] of Object.entries(m.houses)) if (h.mine && !h.druh && +k.split('/')[0] === p.b) h.druh = p.k;
}
/** Každé ráno: co je hotové, to se otevře. Platí pro domov i pro místa, kde hráč bydlel dřív. */
export function denStavby(N: string[]) {
  for (const m of Object.values(S.cities)) {
    const doma = m.id === S.city;
    for (const p of rozestavene(m))
      if (p.do <= dayN()) {
        p.ok = 1;
        dostav(m, p, N, doma);
      }
    for (const [i, q] of (m.ctvrte || []).entries())
      if (!q.ok && q.do <= dayN()) {
        q.ok = 1;
        N.push(`Nová čtvrť je otevřená: ${JMENA[i % JMENA.length]}`);
        zapis('map', `Za poslední ulicí začíná nová čtvrť: ${JMENA[i % JMENA.length]}`);
        stat('novychCtvrti');
      }
  }
}
/** Úkoly pro toho, kdo chce velký domov: [po kterém úkolu přijdou na řadu, úkol]. */
export function ukolyDomova(): [string, Goal][] {
  const nej = (f: (m: City) => number) => () => Math.max(0, ...Object.values(S.cities).map(f)),
    lidi = nej(m => m.lidi || 0);
  return [
    ['o20', { id: 'pristav', cs: 'Postav nový dům', ic: 'jerab', n: 1, have: nej(pribylo), xp: 260, h: 'Domov, záložka Domy' }],
    ['pristav', { id: 'lidi50', cs: 'Ať doma žije 50 lidí', ic: 'people', n: 50, have: lidi, xp: 420, h: 'co jim chybí, řekne tlačítko Domov' }],
    ['o60', { id: 'ctvrt', cs: 'Založ novou čtvrť', ic: 'map', n: 1, have: nej(noveCtvrti), xp: 1200, h: 'Domov, záložka Domy' }],
    ['ctvrt', { id: 'lidi200', cs: 'Ať doma žije 200 lidí', ic: 'people', n: 200, have: lidi, xp: 1800 }]
  ];
}
// ——— nová čtvrť ———
/** Jak se čtvrtím bude říkat: v pořadí, jak přibývají. */
export const JMENA = ['Přístav', 'Rozbřesk', 'Lucerna', 'Nové Světlo'];
/** Kolik lidí je potřeba, aby město šlo dál za poslední ulici, a co na to padne. */
export const CTVRT = { lidi: 60, dni: 6, cena: c('cement:160 ocel:60 kabel:24 trubka:40 zarovka:24') };
/** Proč novou čtvrť založit nejde; null = tady už nikdy, město narazilo na kraj. */
export function ctvrtNejde(G: Hra): string | null {
  const m = G.c;
  if ((m.ctvrte || []).some(q => !q.ok)) return 'jedna se už zakládá';
  // ulice venku se může překreslit až později: počítá se i s tím, co už stojí, ale vidět ještě není
  if (!jdeRust(G.city, noveCtvrti(m) - (G.city.ctvrti || []).filter(q => q.id === 'nova').length)) return null;
  if (zije(m) < CTVRT.lidi) return `chce to aspoň ${CTVRT.lidi} lidí`;
  return G.can(CTVRT.cena) ? '' : 'chybí materiál';
}
export function zalozCtvrt(G: Hra): boolean {
  if (ctvrtNejde(G) !== '') return false;
  G.pay(CTVRT.cena);
  const m = G.c,
    dni = dniStavby(m, CTVRT.dni);
  (m.ctvrte ||= []).push({ od: dayN(), do: dayN() + dni });
  zapis('map', 'Za poslední ulicí se vyměřuje nová čtvrť');
  return true;
}
/** Kde dům stojí: střed, kvůli kameře a mapě. */
export const stredStavby = (p: PristavS): P2 => {
  const [w, h] = rozmer(p.k as BK, p.d as 0 | 1, p.n);
  return [p.x + w / 2, p.z + h / 2];
};
