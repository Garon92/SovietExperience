// Výtahová šachta: jedno místo na podestě, které je volné na všech patrech vchodu. Dveře i nábytek se mu vyhnou.
import { hash } from '../core/rng';
import { entU } from './estate';
import { obytny, patro } from './domy';
import type { Bld } from './panelak';
import type { Tpl } from './plan';
/** Políčko před dveřmi výtahu v půdorysu a kterým směrem je zeď (o kolik řádků a sloupců). */
export interface Sachta {
  r: number;
  c: number;
  dr: number;
  dc: number;
}
const PODESTY = ['schody', 'chodba', 'vestibul', 'hala_vstup'],
  UZ = new WeakMap<Bld, Record<string, Sachta | null>>();
/** Písmena místností, do kterých se z podesty na patře chodí. */
const dvere = (b: Bld, t: Tpl): [string, string][] => {
  const ma = new Set(t.rows.join(''));
  // do bytů se z podesty chodí vždycky, i když má dům ostatní dveře vypsané
  return [
    ...t.doors.filter(d => d[1] !== '!').map(d => [d[0], d[1]] as [string, string]),
    ...(obytny(b) || !t.doors.length ? [...'qhH'].filter(c => ma.has(c)).map(c => ['0', c] as [string, string]) : [])
  ];
};
/** Co je na patře obsazené: schody, místo pod nimi a vchod z ulice. */
function schody(b: Bld, t: Tpl, f: number): Set<string> {
  const o = new Set<string>(),
    ch = Object.keys(t.map).find(k => t.map[k] === 'schody' && t.rows.some(q => q.includes(k)));
  if (ch) {
    let r0 = 99,
      r1 = -1,
      c0 = 99,
      c1 = -1;
    t.rows.forEach((q, r) => {
      if (!q.includes(ch)) return;
      r0 = Math.min(r0, r);
      r1 = r;
      c0 = Math.min(c0, q.indexOf(ch));
      c1 = Math.max(c1, q.lastIndexOf(ch));
    });
    const zpet = !!b.styl && r1 + 1 < t.rows.length,
      len = r1 - r0 === 3 && !zpet ? 3 : Math.min(3, r1 - r0 - 1);
    for (const c of [c0, c1]) for (let i = 0; i <= len; i++) o.add((zpet ? r0 + i : r1 - i) + '/' + c);
    // mezi rameny je podesta
    for (let c = c0; c <= c1; c++) o.add((zpet ? r0 : r1) + '/' + c);
  }
  if (!f) {
    const u = Math.floor(entU(t));
    for (const c of [u - 1, u]) o.add(t.rows.length - 1 + '/' + c);
  }
  return o;
}
/** Kde má vchod výtah. Hledá se jen mezi vnitřními zdmi; null = pevné místo na všech patrech není. */
export function sachta(b: Bld, sec: number): Sachta | null {
  const uz = UZ.get(b) || {},
    k = sec + '/' + b.floors;
  UZ.set(b, uz);
  if (k in uz) return uz[k];
  const top = b.top?.[sec] ?? b.floors,
    P = Array.from({ length: Math.max(1, top) }, (_, f) => patro(b, sec, f));
  let C: (Sachta & { s: number })[] | null = null;
  for (const [f, t] of P.entries()) {
    const typ = PODESTY.find(q => t.rows.some(r => [...r].some(ch => t.map[ch] === q))),
      plno = schody(b, t, f),
      D = dvere(b, t),
      volne = (a: string, q: string) => !!t.volne?.some(v => v === a + q || v === q + a),
      // kolik je na patře míst pro tytéž dveře: poslední jim výtah nevezme
      mist = (a: string, q: string) => {
        let n = 0;
        t.rows.forEach((x, r) =>
          [...x].forEach((ch, c) => {
            for (const y of [t.rows[r + 1]?.[c], x[c + 1]]) if ((ch === a && y === q) || (ch === q && y === a)) n++;
          })
        );
        return n;
      },
      jde = ({ r, c, dr, dc }: Sachta) => {
        const a = t.rows[r]?.[c],
          q = t.rows[r + dr]?.[c + dc];
        if (!a || !q || a === q || t.map[a] !== typ || plno.has(r + '/' + c) || volne(a, q)) return false;
        return !D.some(d => ((d[0] === a && d[1] === q) || (d[0] === q && d[1] === a)) && mist(a, q) < 4);
      };
    if (!C) {
      C = [];
      for (let r = 0; r < t.rows.length; r++)
        for (let c = 0; c < t.rows[r].length; c++)
          for (const [dr, dc] of [
            [-1, 0],
            [0, -1],
            [0, 1],
            [1, 0]
          ])
            C.push({
              r,
              c,
              dr,
              dc,
              // zdi, na které kamera vidí zepředu, mají přednost
              s: (dr < 0 || dc === (b.dir ? 1 : -1) ? 2 : 0) + (hash([b.id, sec, r, c, dr, dc].join('/')) % 1000) / 1000
            });
    }
    C = C.filter(jde);
  }
  const n = (C || []).sort((x, y) => y.s - x.s)[0];
  return (uz[k] = n ? { r: n.r, c: n.c, dr: n.dr, dc: n.dc } : null);
}
