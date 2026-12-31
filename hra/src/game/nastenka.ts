// Nástěnka u vchodu: lístky od lidí z okolí. Odměna vychází z toho, kolik práce to dá a jak moc to ve městě chybí.
import type { Hra } from './base';
import { S, Job, St, add, dayN, mk, val, clamp } from '../core/state';
import { hash, R } from '../core/rng';
import { VYHLASKY } from '../data/vyhlasky';
import { ITEMS } from '../data/items';
import { FOES, JOBF, JOBI } from '../data/rules';
import { MESTO } from '../data/cities';
import { jmeno } from '../data/jmena';
import { bytyPatra, obytny } from '../world/domy';
import { nasobek } from './obchod';
import { zijeTu } from './ulice';
import { hledanaVec, maVchod, popisJob } from './adresa';
import { maVytah } from './umim';

/** Co lidé dávají: věc, jak často a kolik jí nejvýš. Počet dopočítá cena práce. */
const DAVAJI: [string, number, number][] = [
  ['tusonka', 9, 6],
  ['sguscenka', 7, 5],
  ['cokolada', 5, 5],
  ['caj', 6, 4],
  ['cukr', 5, 5],
  ['med', 3, 3],
  ['kava', 2, 3],
  ['naboje9', 7, 16],
  ['naboje12', 7, 14],
  ['naboje762', 5, 14],
  ['obvaz', 6, 5],
  ['jod', 5, 4],
  ['prasky', 4, 4],
  ['penicilin', 3, 3],
  ['lekarnicka', 4, 2],
  ['soucastky', 9, 8],
  ['drat', 7, 8],
  ['hrebiky', 6, 8],
  ['zarovka', 7, 5],
  ['elektronka', 5, 5],
  ['baterie', 6, 5],
  ['latka', 5, 8],
  ['ocel', 5, 6],
  ['cihly', 6, 10],
  ['izolepa', 3, 3],
  ['lano', 3, 2],
  ['filtr', 3, 3],
  ['klice', 3, 2],
  ['cigarety', 6, 8],
  ['kanystr', 3, 1],
  ['radio', 2, 1],
  ['kniha', 2, 3]
];
/** Kus oblečení nebo výbavy ze skříně. */
const VYBAVA =
  'rukavice sala usanka valenky bagancata vatnik batoh helma gp5 nuz sekera lopatka pacidlo pistole vesta holinky brokovnice revolver'.split(' ');

/** Složí odměnu v zadané hodnotě. `krome` = co chce ten, kdo platí: tím platit nebude. */
export function odmena(hodnota: number, krome = '', vybava = 0.35): St[] {
  const o: St[] = [],
    bez = ITEMS[krome];
  let z = hodnota;
  if (R.ch(vybava)) {
    const V = VYBAVA.filter(i => ITEMS[i].val <= z && ITEMS[i].val >= z * 0.42);
    if (V.length) {
      const s = mk(R.pick(V), 1, 30);
      // lepší kousek, než kolik práce stojí, nikdo nedá
      while (s.q && val(s) > z * 1.3) {
        s.q--;
        s.m?.pop();
      }
      o.push(s);
      z -= val(s);
    }
  }
  for (let k = o.length ? 1 : z > 30 && R.ch(0.65) ? 2 : 1; k > 0 && z > 2.5; k--) {
    const cast = k > 1 ? z * R.f(0.42, 0.62) : z,
      V = DAVAJI.filter(([i, , max]) => {
        const d = ITEMS[i],
          n = cast / d.val;
        return i !== krome && !(bez?.cat === 'jidlo' && d.cat === 'jidlo') && !o.some(s => s.i === i) && n >= 0.75 && n <= max + 0.4;
      });
    if (!V.length) break;
    const i = R.w(Object.fromEntries(V.map(x => [x[0], x[1]]))) as string,
      n = Math.max(1, Math.round(cast / ITEMS[i].val));
    add(o, { i, n });
    z -= n * ITEMS[i].val;
  }
  if (o.length) return o;
  // práce stojí víc, než kolik se vejde do dvou věcí: dá se jich víc druhů. To, co ten člověk sám shání, mezi nimi nebude nikdy
  z = hodnota;
  for (let k = 0; k < 4 && (!k || z > 2.5); k++) {
    const nej = DAVAJI.filter(([i]) => i !== krome && !(bez?.cat === 'jidlo' && ITEMS[i].cat === 'jidlo') && !o.some(s => s.i === i))
        .map(([i, , max]) => ({ i, n: clamp(Math.round(z / ITEMS[i].val), 1, max) }))
        .sort((a, b) => Math.abs(a.n * ITEMS[a.i].val - z) - Math.abs(b.n * ITEMS[b.i].val - z))
        .slice(0, 3),
      x = R.pick(nej);
    add(o, { ...x });
    z -= x.n * ITEMS[x.i].val;
  }
  return o;
}
/** Cena jedné hlavy na lístku podle toho, jak je kdo nebezpečný. */
const zaHlavu = (i: string) => 3 + FOES[i].xp * 0.62;

/** Žije jich ve městě aspoň `n`? Ve vchodech, které už patří hráči, nájemníci nejsou. */
export function najemniku(G: Hra, n = 1): boolean {
  const c = G.c;
  for (const b of G.city.blds.filter(obytny))
    for (let s = 0; s < b.tpl.length; s++) {
      if (c.houses[b.id + '/' + s]?.mine || !maVchod(G, b.id + '/' + s)) continue;
      const top = b.top?.[s] ?? b.floors;
      for (let f = 0; f < top; f++)
        for (const x of bytyPatra(b, s, f)) {
          const k = [b.id, s, f, x].join('/'),
            o = G.occ(b.id, s, f, x);
          for (let i = 0; i < (o === 'dva' ? 2 : o === 'najemnik' || o === 'najemnice' ? 1 : 0); i++)
            if (!c.dead[k + ':' + i] && --n <= 0) return true;
        }
    }
  return false;
}
/** Nový lístek, nebo nic, když se zrovna žádný rozumný nenajde. */
export function novyListek(G: Hra, L: Job[]): Job | null {
  const c = G.c,
    ns = 1 + (c.danger - 1) * 0.25 + Math.min(1, dayN() * 0.03),
    mechanik = S.cls === 'elektrikar' || S.dov.mec >= 25,
    k = R.w<Job['k']>({ sezen: 40, zabij: 32, byt: 24, oprav: mechanik ? 12 : 0 }),
    j: Job = { id: 'j' + Math.floor(R() * 1e9), k, i: '', n: 1, h: 0, r: [] };
  let hod = 0;
  if (k === 'sezen') {
    const V = JOBI.filter(x => !L.some(q => q.i === x[0]));
    if (!V.length) return null;
    // nejčastěji chtějí to, čeho je ve městě málo
    j.i = R.w(Object.fromEntries(V.map(x => [x[0], clamp(nasobek(x[0]), 0.4, 3) ** 2])));
    j.n = Math.round(JOBI.find(x => x[0] === j.i)![1] * ns);
    const m = nasobek(j.i);
    if (m > 1.25) j.mal = 1;
    hod = 6 + ITEMS[j.i].val * j.n * 1.45 * clamp(m, 0.8, 2.2);
  } else if (k === 'zabij') {
    // nájemníci jsou jen v bytech a dezertéři, vlci ani psi nežijí všude: takový lístek by nešel splnit
    const V = JOBF.filter(
      x =>
        x[2] <= c.danger &&
        !L.some(q => q.i === x[0]) &&
        (x[0] === 'najemnik' ? najemniku(G, Math.round(x[1] * ns)) : ['pes', 'vlk', 'vojak'].includes(x[0]) ? zijeTu(G, x[0]) : true)
    );
    if (!V.length) return null;
    const f = R.pick(V);
    j.i = f[0];
    j.n = Math.round(f[1] * ns);
    hod = 6 + zaHlavu(j.i) * j.n * (1 + (c.danger - 1) * 0.12);
  } else if (k === 'oprav') {
    // výtah, který nejede, v domě, kam ještě teče proud
    const V = G.city.blds
      .filter(maVytah)
      .flatMap(b => b.tpl.map((_, s) => [b.id, s] as [number, number]))
      .filter(
        ([b, s]) =>
          (G.city.blds[b].top?.[s] ?? G.city.blds[b].floors) > 3 &&
          maVchod(G, b + '/' + s) &&
          G.tece(b, s) &&
          !G.house(b, s).vytah &&
          !G.house(b, s).mine
      )
      .map(q => q.join('/'))
      .filter(q => !L.some(x => x.key === q));
    if (!V.length) return null;
    j.key = R.pick(V);
    hod = 54;
  } else {
    const t = G.volnyByt();
    if (!t || L.some(q => q.key === t || (q.k === 'byt' && hledanaVec(q) === hledanaVec(j)))) return null;
    j.key = t;
    const [b, , f] = t.split('/').map(Number),
      B = G.city.blds[b],
      dal = Math.hypot(B.x - G.me.x, B.z - G.me.z);
    hod = 16 + Math.min(5, f) * 4 + Math.min(26, dal / 6) + c.danger * 3;
  }
  j.hod = Math.round(hod);
  // ve větším městě se platí i penězi
  const velke = (MESTO[c.id.split(/[~#]/)[0]]?.pop || 1) > 1 && !/[~#]/.test(c.id);
  if (velke && R.ch(0.4)) {
    j.rub = Math.max(3, Math.round(hod * R.f(0.35, 0.6)));
    hod -= j.rub;
  }
  j.r = odmena(hod, k === 'sezen' ? j.i : '');
  j.od = jmeno(c.kraj || 'stred', R.ch(0.55), R);
  popisJob(G, j);
  return j;
}
/** Hotový lístek: co za něj člověk dostane, a že se to po domě rozkřikne. */
export const zkusenost = (j: Job) => Math.round(18 + Math.min(90, (j.hod || 40) * 0.6));
/** Kde na chodbě visí ty samé lístky jako na ulici. Jinde po nástěnce zbyla jen stará vyhláška. */
const VEREJNE = new Set(['urad', 'skola', 'poliklinika', 'nemocnice', 'nadrazi', 'kulturak', 'trznice', 'gastronom', 'hotel', 'lazne']);
export const naNastence = (F: { b: { kind: string }; f: number }) => F.f >= 0 && VEREJNE.has(F.b.kind);
/** Co na ní ještě visí: na každé něco jiného a pořád totéž. */
export const vyhlaska = (F: { b: { id: number }; f: number }, p: { x: number; z: number }) =>
  VYHLASKY[(hash([S.city, F.b.id, F.f, p.x, p.z].join('/')) >>> 9) % VYHLASKY.length];
