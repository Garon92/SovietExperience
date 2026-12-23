// Věci přidané do hotového města: trafostanice, co zůstalo po vyřešených problémech, velké stavby a rozsvícené lampy.
// Rozvržení města se tím nemění: hledá se volné místo a nové věci jdou vždycky až na konec seznamu.
import type { Estate, Prop } from './estate';
import { propBox } from './estate';
import { PROPS, LIGHTS } from './props';
import type { PropKind, PropDef } from './props';
import { hash } from '../core/rng';
import type { P2 } from './level';
type Q4 = [number, number, number, number];
const LAMPY = new Set(['lampa_ulice', 'lucerna', 'hodiny_ulice', 'poutac']);
/** Volný obdélník co nejblíž bodu. Kolem zůstane metr na průchod, nepřekáží na silnici ani u dveří. */
export function najdiMisto(
  E: Estate,
  k: string,
  x0: number,
  z0: number,
  o: { max?: number; vyhni?: (x: number, z: number) => boolean; ry?: number } = {}
): P2 | null {
  const d = PROPS[k as PropKind];
  if (!d) return null;
  const sw = Math.abs(Math.round(Math.sin(o.ry || 0))) === 1,
    w = sw ? d.d : d.w,
    h = sw ? d.w : d.d,
    L = E.lvl,
    kryje = (R: Q4[] | undefined, a: number, b: number, c: number, e: number) => (R || []).some(q => a < q[2] && c > q[0] && b < q[3] && e > q[1]),
    jde = (X: number, Z: number) => {
      const a = X - 1,
        b = Z - 1,
        c = X + w + 1,
        e = Z + h + 1;
      if (a < 2 || b < 2 || c > E.w - 2 || e > E.h - 2 || o.vyhni?.(X + w / 2, Z + h / 2)) return false;
      if (kryje(E.roads, a, b, c, e) || kryje(E.voda, a, b, c, e) || kryje(E.koleje, a - 1, b - 1, c + 1, e + 1)) return false;
      for (let z = b; z < e; z++) for (let x = a; x < c; x++) if (L.solid[L.i(x, z)]) return false;
      if (E.entries.some(q => Math.abs(q.out[0] - X - w / 2) < w / 2 + 4 && Math.abs(q.out[1] - Z - h / 2) < h / 2 + 4)) return false;
      if (E.heaps.some(q => X < q.x + 5 && X + w > q.x - 2 && Z < q.z + 5 && Z + h > q.z - 2)) return false;
      return !E.spots.some(q => q.x > a - 1 && q.x < c + 1 && q.z > b - 1 && q.z < e + 1);
    };
  for (let r = 0; r < (o.max || 70); r++)
    for (let i = -r; i <= r; i++)
      for (const [a, b] of r
        ? [
            [i, -r],
            [i, r],
            [-r, i],
            [r, i]
          ]
        : [[0, 0]]) {
        const X = Math.round(x0 - w / 2) + a,
          Z = Math.round(z0 - h / 2) + b;
        if (jde(X, Z)) return [X + w / 2, Z + h / 2];
      }
  return null;
}
/** Přidá věc: zabere místo, zapne lampu, dá se prohledat. Vrací její pořadí. */
export function pridej(E: Estate, k: string, x: number, z: number, ry = 0, o: { on?: boolean } = {}): number {
  const d = PROPS[k as PropKind] as PropDef,
    p: Prop = { k: k as PropKind, x, z, ry, seed: (hash(k + x + '/' + z) % 1e9) + 1, on: o.on } as Prop,
    { x: a, z: b, w, h } = propBox(p),
    L = E.lvl;
  if (d.solid)
    for (let j = b; j < b + h; j++)
      for (let i = a; i < a + w; i++)
        if (L.in(i, j)) {
          L.solid[L.i(i, j)] = 1;
          L.low[L.i(i, j)] = d.h < 1.25 ? 1 : 0;
        }
  E.props.push(p);
  // k rampě se chodí nakládat a startovat
  if (k === 'rampa') E.spots.push({ x: Math.round(x), z: b + h, t: 'rampa', cs: 'Kosmodrom', ic: 'raketa', tx: 'Odsud se startuje.' } as any);
  if (o.on) svetlo(E, p);
  if (d.box) L.boxes.push({ id: 'u' + L.boxes.length, kind: k as PropKind, cs: d.cs, x: a, z: b, w, d: h, tbl: d.box, seed: p.seed, h: d.h });
  return E.props.length - 1;
}
/** Bodové světlo k rozsvícené věci. */
export function svetlo(E: Estate, p: Prop) {
  const l = LIGHTS[p.k];
  if (!l) return;
  const s = Math.sin(p.ry),
    c = Math.cos(p.ry);
  E.lamps.push({
    x: p.x + s * (l.z || 0) + c * (l.x || 0),
    y: l.y,
    z: p.z + c * (l.z || 0) - s * (l.x || 0),
    color: l.color,
    int: l.int,
    dist: l.dist,
    flicker: l.flicker
  });
}
/** Zhasnuté lampy města, od nejbližší k danému bodu. */
export const zhasnute = (E: Estate, x: number, z: number): Prop[] =>
  E.props.filter(p => LAMPY.has(p.k) && !p.on && !p.off && !p.broken).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
export function rozsvitLampu(E: Estate, p: Prop) {
  p.on = true;
  svetlo(E, p);
}
const stred = (E: Estate): P2 => {
  const s = E.spots.find(q => q.t === 'trh');
  return s ? [s.x, s.z] : [E.w / 2, E.h / 2];
};
/** Doplní do města trafostanice, věci po problémech a stavby. Vždycky stejně, protože nic nelosuje. */
export interface Stav {
  lide: number;
  jidlo: number;
  teplo: number;
  proud: number;
  strach: number;
}
/** Rozsvícené město ukáže na náměstí, jak se mu daří: stánky, nebo prázdno; šachy, nebo pytle s pískem. */
function podleStavu(E: Estate, C: Stav, vyhni: (x: number, z: number) => boolean) {
  const [x, z] = stred(E),
    L: string[] = [];
  if (C.jidlo >= 60) L.push('stanek', 'stanek_melouny');
  else if (C.jidlo < 35) L.push('popelnice', 'sut');
  if (C.teplo < 35) L.push('ohniste', 'ohniste');
  if (C.strach > 60) L.push('prekazky', 'pytle', 'pytle', 'hlidkova_vez');
  else if (C.strach < 35) L.push('sachy', 'lavicka', 'stul_pingpong', 'houpacka');
  if (C.lide >= 60) L.push('jeviste', 'kolotoc');
  L.forEach((k, i) => {
    const a = i * 2.4 + 0.6,
      q = 7 + i * 1.7,
      p = najdiMisto(E, k, x + Math.cos(a) * q, z + Math.sin(a) * q, { max: 24, vyhni });
    if (p) pridej(E, k, p[0], p[1], 0, { on: true });
  });
}
export function dopln(E: Estate, o: { trafa: number; opravene: number; sviti: boolean; nove?: [string, number, number, number][]; stav?: Stav }) {
  const domov = E.blds[E.home?.b] ? E.entries.find(e => e.b === E.home.b && e.sec === E.home.sec)?.out : null,
    dvur = (x: number, z: number) => !!domov && Math.hypot(x - domov[0], z - domov[1]) < 37;
  E.trafo = [];
  if (o.trafa) {
    // co už stojí v zástavbě, se použije; zbytek dostane místo mimo dvůr
    const st = E.props.map((p, i) => [p, i] as const).filter(([p]) => p.k === 'trafostanice' && !p.off && !dvur(p.x, p.z));
    for (const [, i] of st.slice(0, o.trafa)) E.trafo.push(i);
    const kotvy: P2[] = [stred(E), [E.w * 0.78, E.h * 0.24], [E.w * 0.2, E.h * 0.8]];
    for (let k = 0; E.trafo.length < o.trafa && k < kotvy.length; k++) {
      const p =
        najdiMisto(E, 'trafostanice', kotvy[k][0] + 7, kotvy[k][1] - 7, { vyhni: dvur, max: 90 }) ||
        najdiMisto(E, 'trafostanice', kotvy[k][0], kotvy[k][1], { max: 90 });
      if (p) E.trafo.push(pridej(E, 'trafostanice', p[0], p[1]));
    }
    E.trafo.forEach((i, k) => {
      const p = E.props[i];
      if (o.opravene & (1 << k)) {
        if (!p.on) rozsvitLampu(E, p);
      } else {
        p.on = false;
        E.lamps = E.lamps.filter(l => Math.hypot(l.x - p.x, l.z - p.z) > 3.5);
      }
      E.spots.push({
        x: Math.round(p.x),
        z: Math.round(p.z + 2),
        t: 'trafo' + k,
        cs: 'Trafostanice',
        ic: 'bolt',
        tx: o.opravene & (1 << k) ? 'Bzučí.' : 'Chce kabel, měď a součástky.'
      } as any);
    });
  }
  // pitná voda musí být v každém městě, i když není sníh ani proud
  if (!E.props.some(p => (p.k as string) === 'studna' && !p.off)) {
    const [x, z] = stred(E),
      p = najdiMisto(E, 'kolonka', x - 6, z + 4, { vyhni: dvur, max: 60 });
    if (p) pridej(E, 'kolonka', p[0], p[1]);
  }
  for (const q of o.nove || []) {
    if (!PROPS[q[0] as PropKind]) continue;
    if (q[1] < 0) {
      const p = mistoPro(E, q[0], dvur);
      if (!p) continue;
      [q[1], q[2]] = p;
    }
    pridej(E, q[0], q[1], q[2], q[3], { on: true });
  }
  // když chybí proud, svítí jen každá druhá lampa
  if (o.sviti) zhasnute(E, 0, 0).forEach((p, i) => (!o.stav || o.stav.proud >= 30 || i % 2) && rozsvitLampu(E, p));
  if (o.sviti && o.stav) podleStavu(E, o.stav, dvur);
}
/** Kam s novou věcí: hráz k vodě, velké věci na kraj, ostatní k náměstí. */
export function mistoPro(E: Estate, k: string, vyhni?: (x: number, z: number) => boolean): P2 | null {
  const d = PROPS[k as PropKind],
    velka = Math.max(d.w, d.d) > 7,
    v = k === 'hraz' && E.voda?.length ? E.voda[0] : null,
    [x, z] = v ? [(v[0] + v[2]) / 2, v[3] + 6] : velka ? [E.w * 0.7, E.h * 0.3] : stred(E);
  return najdiMisto(E, k, x, z, { max: 110, vyhni }) || najdiMisto(E, k, E.w / 2, E.h / 2, { max: 120 });
}
