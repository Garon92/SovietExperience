// Hala v obytném domě: patro bez příček, stroje ze dvora pod stropem a dráty po zdech. Kreslí i točí se jen tady.
import * as THREE from 'three';
import { GB } from '../render/geo';
import { hash, rng } from '../core/rng';
import type { WMat } from '../render/materials';
import type { Tpl } from './plan';
import { entU } from './estate';
import type { Floor, Room } from './interior';
import { addCast, addStroj, CASTI, KOUR, STROJE, StrojKind } from './stroje';

/** Co hala vyrábí a jestli zrovna jede. `h` je živý zápis ze hry: patro z něj čte, ať se kola točí, jen když se vyrábí. */
export interface HalaO {
  h: { k: string; st?: string };
  /** jde sem proud: svítí zářivky pod stropem */ proud: boolean;
}
/** Výš se pod strop nevejdou, vysoké stroje se stlačí. */
const STROP = 2.45;
/** Kde je oheň, tam to do tmy svítí. */
const PEC = new Set(['slevarna', 'pekarna', 'konzervarna']);
interface Stroj {
  k: StrojKind;
  x: number;
  z: number;
  ry: number;
  room: number;
  dil?: THREE.Object3D;
}
export interface Vnitrek {
  stroje: Stroj[];
  t: number;
}
/** Co po vybourání příček zůstane, jak bylo: skála kolem štoly a díra v podlaze. */
const NECHAT = new Set(['skala', 'p_zem', 'v_dira']);
/**
 * Po vybourání příček zbudou sály kolem schodů. Schody, obvod domu i dveře ven zůstanou, kde byly: osu vchodu řekne
 * původní půdorys, protože nový už neví, za kterou místností byl. Do každého sálu vedou dveře.
 */
export function bezPricek(t: Tpl, prizemi: boolean, byty: boolean): Tpl {
  const R = t.rows.map(r => [...r]),
    schody = (c: string) => t.map[c] === 'schody',
    // v paneláku je na každou stranu od schodů jeden sál, i když na sebe byty někde dosáhnou
    druh = (c: string) => (byty && c !== c.toUpperCase() ? 'h' : 'H'),
    P = R.map(r => r.map(c => (schody(c) || c === '0' ? '0' : NECHAT.has(t.map[c]) ? c : druh(c)))),
    N = P.map(r => r.map(c => (c === 'H' || c === 'h' ? '' : c))),
    volna = [...'HhIiJjKkLlMmNnOoPpQq'].filter(c => !P.some(r => r.includes(c)) || c === 'H' || c === 'h'),
    saly: string[] = [];
  P.forEach((r, z) =>
    r.forEach((c, x) => {
      if (N[z][x]) return;
      const p = volna.splice(Math.max(0, byty ? volna.indexOf(c) : 0), 1)[0] || c,
        st = [[x, z]];
      saly.push(p);
      N[z][x] = p;
      while (st.length) {
        const [a, b] = st.pop()!;
        for (const [i, j] of [
          [a + 1, b],
          [a - 1, b],
          [a, b + 1],
          [a, b - 1]
        ])
          if (P[j]?.[i] === c && !N[j][i]) ((N[j][i] = p), st.push([i, j]));
      }
    })
  );
  // dveře: od schodů do sálů, a kam schody nesahají, tam ze sousedního sálu
  const sousedi = new Set<string>(),
    maji = new Set(N.some(r => r.includes('0')) ? ['0'] : saly.slice(0, 1)),
    doors: string[] = [];
  N.forEach((r, z) =>
    r.forEach((c, x) => {
      for (const q of [r[x + 1], N[z + 1]?.[x]]) if (q && q !== c) (sousedi.add(c + q), sousedi.add(q + c));
    })
  );
  for (let nove = true; nove;) {
    nove = false;
    for (const s of saly) {
      const od = !maji.has(s) && [...maji].find(m => sousedi.has(m + s));
      if (od) (doors.push(od + s), maji.add(s), (nove = true));
    }
  }
  return {
    ...t,
    rows: N.map(r => r.join('')),
    map: { ...t.map, ...Object.fromEntries(saly.map(s => [s, 'hala' as const])) },
    doors,
    volne: [],
    osa: prizemi ? entU(t) : t.osa
  };
}
/** Rozestaví stroje do řad, ať se mezi nimi dá projít, a kolem nich to, co do dílny patří. */
export function zaridHalu(F: Floor, o: HalaO): Vnitrek {
  const V: Vnitrek = { stroje: [], t: 0 },
    k = o.h.k as StrojKind,
    D = STROJE[k];
  for (const R of F.rooms) {
    if (R.type !== 'hala' || !D) continue;
    const r = rng(hash(F.lvl.id + 'hala' + R.id)),
      sx = D.w + 2,
      sz = D.d + 2;
    let n = 0;
    for (let z = R.z0 + 1; z + D.d < R.z1 && n < 5; z += sz)
      for (let x = R.x0 + 1; x + D.w < R.x1 && n < 5; x += sx) {
        if (!F.vejdeSe(R, x, z, D.w, D.d)) continue;
        V.stroje.push({ k, x: x + D.w / 2, z: z + D.d / 2, ry: 0, room: R.id });
        n++;
      }
    const P = (q: string, c = 1, w?: string) => {
      for (let i = 0; i < c; i++) F.place(R, q as any, { walls: w, r, on: o.proud });
    };
    P('rozvadec', 1, 'NW');
    P('ventilator', 1, 'NW');
    P('regal_dily', 1, 'NW');
    P('bedna', r.int(2, 4), 'NW');
    P('skrinky', r.int(1, 2), 'NW');
    // svítí se nad stroji, ne uprostřed prázdna
    if (o.proud)
      for (const s of V.stroje.filter(q => q.room === R.id).filter((_, i) => i % 2 === 0))
        F.lamps.push({ x: s.x, y: F.y + 2.4, z: s.z + 0.6, color: 0xffd9a0, int: 8, dist: 8, flicker: 0.12, room: R.id });
    if (PEC.has(k))
      for (const s of V.stroje.filter(q => q.room === R.id).slice(0, 2))
        F.lamps.push({ x: s.x, y: F.y + 0.9, z: s.z + 1.3, color: 0xff7a2a, int: 7, dist: 5, flicker: 0.6, room: R.id });
  }
  return V;
}
/** Nehybné části strojů, dráty a šmouhy na podlaze: všechno do společného tvaru místnosti. */
export function kresliHalu(F: Floor, V: Vnitrek, o: HalaO, g0: (id: number) => { g: GB; w: GB }) {
  for (const s of V.stroje) {
    const g = g0(s.room).g,
      D = STROJE[s.k];
    g.at(s.x, 0, s.z, q => {
      // plechový podstavec se žlutým okrajem: kam se nesahá
      const w = D.w + 0.36,
        d = D.d + 0.36;
      q.at(0, 0.012, 0, b => b.box(w + 0.16, 0.02, d + 0.16, '#a8842e'));
      q.at(0, 0.02, 0, b => b.box(w, 0.03, d, '#4a4d4c', { j: 0.05 }));
      q.push();
      q.t(0, 0.05, 0).s(1, Math.min(1, STROP / D.h), 1);
      addStroj(q, s.k, 31 + (hash(s.k + s.x) % 97), { on: o.proud });
      q.pop();
      // přívod od stropu
      q.tube(
        [
          [D.w / 2 - 0.16, 0.9, -D.d / 2 + 0.1],
          [D.w / 2 - 0.1, 1.9, -D.d / 2 + 0.06],
          [D.w / 2 - 0.12, 2.58, -D.d / 2 + 0.1]
        ],
        0.022,
        '#1f1f1f',
        { seg: 5 }
      );
      if (o.proud) q.at(0, 2.42, 0.6, b => b.box(1.15, 0.05, 0.13, '#fff1cf', { e: 0.95 }));
      q.at(0, 2.47, 0.6, b => b.box(1.3, 0.06, 0.2, '#555a58'));
    });
  }
}
/** Kola a hřídele: jeden díl na stroj, točí se v `tocHalu`. */
export function dilyHaly(F: Floor, V: Vnitrek, mat: (room: number) => WMat) {
  for (const s of V.stroje) {
    const c = CASTI[s.k];
    if (!c) continue;
    const g = new GB(7),
      f = Math.min(1, STROP / STROJE[s.k].h),
      o = new THREE.Group();
    addCast(g, s.k);
    const m = new THREE.Mesh(g.build(), mat(s.room));
    m.castShadow = true;
    o.add(m);
    o.position.set(s.x + c.x, F.y + 0.05 + c.y * f, s.z + c.z);
    F.root.add(o);
    s.dil = o;
  }
}
export function tocHalu(V: Vnitrek, o: HalaO, dt: number) {
  if (o.h.st !== 'jede') return;
  V.t += dt;
  V.stroje.forEach((s, i) => {
    const c = CASTI[s.k];
    if (!s.dil || !c) return;
    const a = V.t * c.sp * Math.PI * 2 + i;
    s.dil.rotation[c.ax] = c.kyv ? Math.sin(a) * c.kyv : a;
  });
}
