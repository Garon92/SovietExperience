// Den spočítaný po kouskách musí dopadnout stejně jako naráz a mezi kousky nesmí být na hře nic vidět.
import fs from 'node:fs';
import { konec, nova, over, presun, druhe } from './svet';
import { Game } from '../../src/game/game';
import { dnyPryc, dnyPrycPo } from '../../src/game/cestuj';
import { PO, dodelej, klidne, kousek, naraz, type Kousky } from '../../src/core/pokouskach';
import { STAVBY, VYZKUM } from '../../src/data/vyroba';
import { ITEMS } from '../../src/data/items';
import { R, rng } from '../../src/core/rng';
import { S, add, dayN, has, kopie, kusy, mk, spend } from '../../src/core/state';

const DRUHY = Object.keys(STAVBY).filter(k => !['plot', 'brana', 'sonda', 'pas', 'pasP'].includes(k)),
  MAT = Object.keys(ITEMS).filter(i => !ITEMS[i].slot),
  STROJU = 14;
/** Náhoda od téhož začátku: obě cesty musí házet stejně. */
const hazej = (sem: number) => {
  const q = rng(sem) as any;
  for (const k of Object.keys(R)) if (typeof (R as any)[k] === 'function') (R as any)[k] = (...a: any[]) => q[k](...a);
  Math.random = () => q();
};
/** Náhodný dvůr se zásobou ve strojích. */
function osad(Y: any, sem: number) {
  const r = rng(sem);
  let n = 0;
  for (let i = 0; i < 4000 && n < STROJU; i++) {
    const x = r.int(1, Y.E.w - 4),
      z = r.int(1, Y.E.h - 4),
      k = r.pick(DRUHY);
    if (Y.why(k, x, z, 0)) continue;
    const m = Y.put(k, x, z, 0, {}),
      q = (STAVBY as any)[k].recs?.[0];
    for (const [i] of q?.in || []) (m.in ||= {})[i] = r.int(0, 8);
    n++;
    Y.index();
  }
}
/** Hra se dvěma dvory: domov a osada. */
function hra(sem: number) {
  hazej(sem);
  const q = nova('vorkuta', 171995 + sem),
    { G } = q,
    r = rng(sem);
  S.vyz = VYZKUM.map(v => v.id) as any;
  S.store = MAT.map(i => kusy(i, r.pick([0, 3, 40, 200]))).filter(s => s.n > 0);
  osad(G.yard, sem);
  druhe('inta');
  presun(G, 'inta');
  osad(G.yard, sem + 1);
  S.cities.inta.sklad = S.store === S.cities.inta.sklad ? S.store : MAT.map(i => kusy(i, r.pick([0, 20]))).filter(s => s.n > 0);
  presun(G, 'vorkuta');
  const P: any = Game.prototype;
  for (const k of ['pass', 'passKlidne', 'pulnoc']) Object.defineProperty(G, k, { value: P[k], writable: true, configurable: true });
  // z běžícího času tu stačí hodiny a půlnoc
  G.passPo = function* (this: any, min: number): Kousky {
    const d0 = dayN();
    S.t += min;
    if (dayN() !== d0) yield* this.pulnoc();
  };
  hazej(sem + 7);
  return q;
}
/** Co den ve dvorech změnil. Ceny jinde a vzkazy si losuje hra pokaždé znovu. */
const obraz = () => JSON.stringify({ t: S.t, c: S.cities, sk: S.store, inv: S.inv, rub: S.rub, moc: S.moc, vyz: S.vyz });
/** Spočítá to po jednom kousku a po každém se podívá, že hra vidí všechno po svém. */
const krokuj = <T>(g: Kousky<T>, kde: string): [T, number] => {
  const s = S,
    { t, city, store } = S;
  for (let n = 0; ; n++) {
    const q = g.next();
    if (q.done) return [q.value, n];
    if (n < 3 || n % 97 === 0)
      over(S === s && !kopie && S.t === t && S.city === city && S.store === store, `${kde}: po kousku ${n} zůstalo něco přehozené`);
  }
};
// první hra v běhu si teprve chystá tabulky
hra(99);
(globalThis as any).requestAnimationFrame = (f: () => void) => setTimeout(f, 0);
// obří dvůr smí denně měřit jen pár vteřin skutečného času a zbytek nechá na zítřek. Na vytíženém počítači by to
// potkalo i tyhle malé, pokaždé jinak; při porovnávání proto jdou hodiny stokrát pomaleji
const hodiny = performance.now.bind(performance);
performance.now = () => hodiny() / 100;
for (let sem = 1; sem <= 4; sem++) {
  const V: string[] = [],
    Z: string[] = [];
  let kusu = 0;
  for (const jak of ['naraz', 'znovu', 'kousky']) {
    const { G, zpravy } = hra(sem),
      d0 = dayN();
    S.t += 1440 * 2;
    const N = jak === 'kousky' ? (([v, n]) => ((kusu = n), v))(krokuj(dnyPrycPo(G, d0), `cesta ${sem}`)) : dnyPryc(G, d0);
    V.push(obraz());
    Z.push(JSON.stringify([N, zpravy]));
  }
  over(V[0] === V[1] && Z[0] === Z[1], `${sem}: ani dvakrát naráz to nevyjde stejně`);
  over(V[0] === V[2], `${sem}: dva dny na cestě vyšly po kouskách jinak`);
  over(Z[0] === Z[2], `${sem}: zprávy z cesty jsou po kouskách jiné`);
  over(kusu > 40, `${sem}: dva dny měly jen ${kusu} kousků`);
}
performance.now = hodiny;
/** Půlnoc zastihne hráče uprostřed kroků: hra běží dál, den se dopočítá mezi obrázky a minuty, které zatím utekly, se připíšou. */
const KROKU = 30;
const doPulnoci = () => void (S.t = (dayN() + 1) * 1440 - 1 - 1440);
for (let sem = 11; sem <= 13; sem++) {
  const V: string[] = [];
  for (const jak of ['naraz', 'kroky', 'sahne', 'skok', 'ceka']) {
    const { G } = hra(sem);
    doPulnoci();
    const d0 = dayN();
    PO.smi = () => jak !== 'naraz';
    const mas = has(S.store, 'uhli');
    if (jak === 'ceka') await G.passKlidne(2);
    else G.pass(2);
    if (jak === 'naraz' || jak === 'ceka') over(!PO.g && dayN() === d0 + 1, `${jak} ${sem}: den není hotový`);
    else over(!!PO.g, `${jak} ${sem}: půlnoc se spočítala hned celá`);
    if (jak === 'sahne') {
      add(S.store, mk('uhli', 1));
      over(!PO.g, `sahne ${sem}: do skladu se dalo sáhnout uprostřed výpočtu`);
      spend([S.store], 'uhli', 1);
      void mas;
    }
    if (jak === 'skok') {
      const t = S.t;
      G.pass(60, { rest: true });
      over(!PO.g && S.t === t + 60, `skok ${sem}: delší doba nepočkala na rozdělaný den`);
      S.t = t;
    }
    for (let i = 0; i < KROKU; i++) {
      G.pass(0.5);
      if (i % 3 === 0) kousek(0);
    }
    if (jak === 'kroky') over(!!PO.g && PO.dluh > 0, `kroky ${sem}: minuty během výpočtu se nikam nezapsaly`);
    while (!kousek(5));
    const dluh = PO.dluh;
    PO.dluh = 0;
    if (dluh) G.pass(dluh);
    V.push(obraz());
    PO.smi = () => false;
  }
  ['kroky', 'sahne', 'skok', 'ceka'].forEach((k, i) => over(V[i + 1] === V[0], `${k} ${sem}: půlnoc po kouskách vyšla jinak než naráz`));
}
// chyba uprostřed výpočtu hru nezasekne
PO.g = (function* () {
  yield;
  throw Error('schválně');
})();
let spadlo = false;
try {
  dodelej();
} catch {
  spadlo = true;
}
over(spadlo && !PO.g && !PO.uvnitr, 'po chybě zůstal výpočet viset');
PO.smi = () => true;
over(
  (await klidne(
    (function* () {
      yield;
      return 7;
    })()
  )) === 7 && !PO.ceka,
  'klidný výpočet nevrátil výsledek'
);
over(
  naraz(
    (function* () {
      yield;
      return 8;
    })()
  ) === 8,
  'výpočet naráz nevrátil výsledek'
);
// výpočet po kouskách se sám od sebe nerozběhne: kdo ho jen zavolá a nikomu nepředá, ten nespočítal nic
{
  const V: string[] = [],
    dir = (d: string): string[] =>
      fs
        .readdirSync(d, { withFileTypes: true })
        .flatMap(q => (q.isDirectory() ? dir(d + '/' + q.name) : /\.ts$/.test(q.name) ? [d + '/' + q.name] : [])),
    F = dir('src/game')
      .concat(dir('src/ui'), ['src/main.ts'])
      .map(f => [f, fs.readFileSync(f, 'utf8')] as const),
    jmena = new Set(
      F.flatMap(([f, s]) =>
        f.startsWith('src/game') ? [...s.matchAll(/(?:function\*|^ +(?:private )?\*) ?(\w+)[(<]/gm)].map(m => m[1]) : []
      ).filter(j => j !== 'lide')
    );
  over(jmena.size > 10 && jmena.has('behDvora') && jmena.has('passPo'), `výpočtů po kouskách je jen ${jmena.size}`);
  for (const [f, s] of F)
    for (const m of s.matchAll(/(\w+)\(/g)) {
      if (!jmena.has(m[1])) continue;
      const pred = s.slice(Math.max(0, m.index - 90), m.index);
      if (!/(yield\*|naraz\(|klidne\(|pujc\(|zmerene\(|PO\.g =|=>|\*)[^;]*$/.test(pred))
        V.push(`${f}: ${s.slice(m.index - 20, m.index + 40).replace(/\s+/g, ' ')}`);
    }
  over(!V.length, `výpočet, který nikdo nespustí: ${V.join(' | ')}`);
}
konec();
