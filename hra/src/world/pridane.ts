// Věci přidané do hotového města: trafostanice, co zůstalo po vyřešených problémech, velké stavby a rozsvícené lampy.
// Rozvržení města se tím nemění: hledá se volné místo a nové věci jdou vždycky až na konec seznamu.
import { KRATER_VAL } from './kratery';
import { vTrati } from './trat-mesta';
import { zaber, type Estate, type Prop } from './estate';
import { PROPS, LIGHTS, propBox } from './props';
import type { PropKind, PropDef } from './props';
import { hash } from '../core/rng';
import type { P2 } from './level';
type Q4 = [number, number, number, number];
/** Co ve městě svítí jen na proud. Ohně, lucerny trhovců a okna lidí svítí i bez něj. */
const LAMPY = new Set(
  (
    'lampa_ulice lucerna hodiny_ulice poutac kiosek tramvaj trolejbus rozhlas telefon_boudy automat_voda plakatovaci_sloup tabule_cti mozaika_zed ' +
    'stela_mesto pomnik_raketa pomnik_tank pomnik_delnik jeviste letni_kino ruske_kolo lanovka jerab jerab_vez staveniste majak minaret vodojem radar ' +
    'antena_talir nadrazi metro silo hraz tezni_vez pumpa chladici_vez rampa vysoka_pec panev ingoty'
  ).split(' ')
);
/** Půdorysy domů. */
export const obrysyDomu = (E: Estate): Q4[] => E.blds.map(b => [b.x, b.z, b.x + (b.dir ? b.D : b.L), b.z + (b.dir ? b.L : b.D)]);
/** Voda, na které se dá plout: řeka nebo jezero, ne zatopená ulice ani kaluž. */
export const hlubina = (E: Estate): Q4[] =>
  (E.voda || []).filter(q => Math.min(q[2] - q[0], q[3] - q[1]) >= 5 && !E.melko?.some(m => m.every((v, i) => v === q[i]))) as Q4[];
/** Volný obdélník co nejblíž bodu. Kolem zůstane metr na průchod, nepřekáží na silnici ani u dveří. */
export function najdiMisto(
  E: Estate,
  k: string,
  x0: number,
  z0: number,
  o: {
    max?: number;
    vyhni?: (x: number, z: number) => boolean;
    ry?: number;
    /** víc místa, než zabere věc sama */ rozmer?: P2;
    /** co smí ustoupit: stromy a drobnosti */ ustoupi?: RegExp;
    /** zády těsně ke stěně domu, nebo bokem těsně u hluboké vody */ opri?: 'dum' | 'voda';
  } = {}
): P2 | null {
  const d = o.rozmer ? { w: o.rozmer[0], d: o.rozmer[1] } : PROPS[k as PropKind];
  if (!d) return null;
  const sw = Math.abs(Math.round(Math.sin(o.ry || 0))) === 1,
    w = sw ? d.d : d.w,
    h = sw ? d.w : d.d,
    L = E.lvl,
    // dlaždice, které drží jen strom nebo lavička
    lehke = new Set<number>(),
    kryje = (R: Q4[] | undefined, a: number, b: number, c: number, e: number) => (R || []).some(q => a < q[2] && c > q[0] && b < q[3] && e > q[1]),
    opora = o.opri === 'dum' ? obrysyDomu(E) : o.opri ? hlubina(E) : [],
    vOpore = (x: number, z: number) => kryje(opora, x, z, x + 1, z + 1),
    zx = -Math.round(Math.sin(o.ry || 0)),
    zz = -Math.round(Math.cos(o.ry || 0)),
    // dlaždice těsně za věcí: u domu celá záda, u vody skoro celý jeden bok
    opreno = (X: number, Z: number) =>
      (o.opri === 'dum' ? [1] : [1, -1]).some(s => {
        const [a, b] = [zx * s, zz * s],
          n = a ? h : w;
        let m = 0;
        for (let i = 0; i < n; i++) if (a ? vOpore(a > 0 ? X + w : X - 1, Z + i) : vOpore(X + i, b > 0 ? Z + h : Z - 1)) m++;
        return m >= n * (o.opri === 'dum' ? 1 : 0.8);
      }),
    jde = (X: number, Z: number) => {
      const a = X - 1,
        b = Z - 1,
        c = X + w + 1,
        e = Z + h + 1;
      if (a < 2 || b < 2 || c > E.w - 2 || e > E.h - 2 || o.vyhni?.(X + w / 2, Z + h / 2)) return false;
      if (o.opri && !opreno(X, Z)) return false;
      if (kryje(E.roads, a, b, c, e) || kryje(E.koleje, a - 1, b - 1, c + 1, e + 1) || vTrati(E, a, b, c, e)) return false;
      if (o.opri === 'voda' ? kryje(E.voda, X, Z, X + w, Z + h) : kryje(E.voda, a, b, c, e)) return false;
      for (let z = b; z < e; z++)
        for (let x = a; x < c; x++) {
          if (!L.solid[L.i(x, z)] || lehke.has(L.i(x, z))) continue;
          // o co se to opírá, to nepřekáží; pod věcí samotnou musí být volno vždycky
          if (!vOpore(x, z) || (x >= X && x < X + w && z >= Z && z < Z + h)) return false;
        }
      if (E.entries.some(q => Math.abs(q.out[0] - X - w / 2) < w / 2 + 4 && Math.abs(q.out[1] - Z - h / 2) < h / 2 + 4)) return false;
      if (E.heaps.some(q => X < q.x + 5 && X + w > q.x - 2 && Z < q.z + 5 && Z + h > q.z - 2)) return false;
      return !E.spots.some(q => q.x > a - 1 && q.x < c + 1 && q.z > b - 1 && q.z < e + 1);
    };
  if (o.ustoupi) {
    for (const p of E.props) {
      if (p.off || !o.ustoupi.test(p.k)) continue;
      const b = propBox(p);
      for (let j = Math.floor(b.z); j < b.z + b.h; j++) for (let i = Math.floor(b.x); i < b.x + b.w; i++) if (L.in(i, j)) lehke.add(L.i(i, j));
    }
    for (const q of E.kratery || []) for (const i of dlazdiceKrateru(E, q)) lehke.add(i);
  }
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
export function pridej(E: Estate, k: string, x: number, z: number, ry = 0, o: { on?: boolean; sta?: boolean; txt?: string } = {}): number {
  const d = PROPS[k as PropKind] as PropDef,
    p: Prop = {
      k: k as PropKind,
      x,
      z,
      ry,
      seed: (hash(k + x + '/' + z) % 1e9) + 1,
      on: o.on,
      ...(o.sta ? { sta: true } : {}),
      ...(o.txt ? { txt: o.txt } : {})
    } as Prop,
    { x: a, z: b, w, h } = propBox(p),
    L = E.lvl;
  zaber(E, p);
  E.props.push(p);
  if (k === 'rampa') uRampy(E, p);
  if (o.on) svetlo(E, p);
  // co k městu přibylo, se pozná podle místa: v pořadí by po něm klíč zdědilo něco jiného
  if (d.box)
    L.boxes.push({
      id: ['u', k, x.toFixed(1), z.toFixed(1)].join('@'),
      bylo: 'u' + L.boxes.length,
      kind: k as PropKind,
      cs: d.cs,
      x: a,
      z: b,
      w,
      d: h,
      tbl: d.box,
      seed: p.seed,
      h: d.h
    });
  return E.props.length - 1;
}
/** Které dlaždice drží díra po bombě. */
export function dlazdiceKrateru(E: Estate, [x, z, d]: [number, number, number]): number[] {
  const k = d * KRATER_VAL + 0.2,
    o: number[] = [];
  for (let j = Math.floor(z - k); j <= z + k; j++)
    for (let i = Math.floor(x - k); i <= x + k; i++) if (E.lvl.in(i, j) && Math.hypot(i + 0.5 - x, j + 0.5 - z) < k) o.push(E.lvl.i(i, j));
  return o;
}
/** Věc, která tu stála špatně: zmizí a místo po ní je volné. */
export function uvolni(E: Estate, p: Prop) {
  const { x, z, w, h } = propBox(p),
    L = E.lvl;
  p.off = true;
  if (!PROPS[p.k]?.solid) return;
  for (let j = Math.floor(z); j < z + h; j++) for (let i = Math.floor(x); i < x + w; i++) if (L.in(i, j)) L.solid[L.i(i, j)] = L.low[L.i(i, j)] = 0;
}
/** K rampě se chodí nakládat a startovat. */
function uRampy(E: Estate, p: Prop) {
  const { z, h } = propBox(p);
  E.spots.push({ x: Math.round(p.x), z: z + h, t: 'rampa', cs: 'Kosmodrom', ic: 'raketa', tx: 'Odsud se startuje.' } as any);
}
/** Na polygonu stojí stará rampa: kosmodrom opraví ji, druhou vedle nestaví. Vrátí ji, když tu je. */
export function opravRampu(E: Estate): Prop | undefined {
  const p = E.props.find(p => (p.k as string) === 'rampa' && !p.off);
  if (!p || E.spots.some(s => s.t === 'rampa')) return p;
  p.on = true;
  svetlo(E, p);
  uRampy(E, p);
  return p;
}
const kde = (p: Prop, l: { x?: number; z?: number }): P2 => {
  const s = Math.sin(p.ry),
    c = Math.cos(p.ry);
  return [p.x + s * (l.z || 0) + c * (l.x || 0), p.z + c * (l.z || 0) - s * (l.x || 0)];
};
/** Bodové světlo k rozsvícené věci. */
export function svetlo(E: Estate, p: Prop) {
  const l = LIGHTS[p.k];
  if (!l) return;
  const [x, z] = kde(p, l);
  E.lamps.push({ x, y: l.y, z, color: l.color, int: l.int, dist: l.dist, flicker: l.flicker, od: p });
}
/** Na hrobě se rozhoří svíčka. */
export function zapal(E: Estate, k: string): Prop | undefined {
  const p = E.props.find(p => (p.k as string) === 'hrob' && `${p.x}/${p.z}` === k);
  if (!p || p.on) return;
  p.on = true;
  svetlo(E, p);
  return p;
}
const bezSvetla = (E: Estate, p: Prop) => {
  const l = LIGHTS[p.k];
  if (!l) return;
  const [x, z] = kde(p, l);
  E.lamps = E.lamps.filter(q => (q.od && q.od !== p) || Math.abs(q.x - x) > 0.05 || Math.abs(q.z - z) > 0.05 || Math.abs(q.y - l.y) > 0.05);
};
/** Sudy a ohniště zapálí, nebo je nechá vyhasnout. Vrátí ty, u kterých se něco změnilo. */
export function ohne(E: Estate, hori: boolean): Prop[] {
  const L = E.props.filter(p => (p.k === 'barel' || p.k === 'ohniste') && !p.off && !p.zhasle && p.on !== hori);
  for (const p of L) {
    bezSvetla(E, p);
    p.on = hori;
    if (hori) svetlo(E, p);
  }
  E.ohen = hori;
  return L;
}
/** O tenhle oheň se nikdo nestará. */
export function vyhasni(E: Estate, p: Prop) {
  bezSvetla(E, p);
  p.on = false;
  p.zhasle = true;
}
/** Hráč ho rozdělal. */
export function rozdelej(E: Estate, p: Prop) {
  delete p.zhasle;
  p.on = true;
  svetlo(E, p);
}
/** Bez proudu zhasne všechno, co nehoří ohněm. Město pak vypadá tak, jak ho ukazuje mapa. */
export function zhasni(E: Estate) {
  for (const p of E.props) {
    if (!LAMPY.has(p.k) || p.vl) continue;
    if (p.on) zhasniLampu(E, p);
    p.on = false;
  }
}
/** Zhasnuté lampy města, od nejbližší k danému bodu. */
export const zhasnute = (E: Estate, x: number, z: number): Prop[] =>
  E.props
    // ingoty se s proudem rozžhaví jen ty čerstvé, ostatní jsou dávno studené
    .filter(p => LAMPY.has(p.k) && !p.on && !p.off && (p.byl || (!p.broken && (p.k as string) !== 'ingoty')))
    .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
/** Svítící lampy na proud, od nejbližší k danému bodu. */
export const sviticiLampy = (E: Estate, x: number, z: number): Prop[] =>
  E.props.filter(p => LAMPY.has(p.k) && p.on && !p.off).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
export function zhasniLampu(E: Estate, p: Prop) {
  bezSvetla(E, p);
  p.on = false;
  p.byl = true;
}
export function rozsvitLampu(E: Estate, p: Prop) {
  p.on = true;
  svetlo(E, p);
}
/** Naskočí celé město. Když chybí proud, svítí jen každá druhá lampa. */
export const rozsvitVse = (E: Estate, stav?: Stav) => zhasnute(E, 0, 0).forEach((p, i) => (!stav || stav.proud >= 30 || i % 2) && rozsvitLampu(E, p));
export const stred = (E: Estate): P2 => {
  const s = E.spots.find(q => q.t === 'trh');
  return s ? [s.x, s.z] : [E.w / 2, E.h / 2];
};
/** Doplní do města trafostanice, věci po problémech a stavby. Vždycky stejně, protože nic nelosuje. */
/** Co je na cedulce trafostanice. */
export const txTrafa = (ok: boolean) => (ok ? 'Bzučí.' : 'Chce kabel, měď a součástky.');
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
export function dopln(
  E: Estate,
  o: {
    trafa: number;
    opravene: number;
    sviti: boolean;
    /** město svítit umí, ale vyhláška ho zatemnila */ tma?: boolean;
    nove?: [string, number, number, number][];
    svicky?: string[];
    stav?: Stav;
  }
) {
  const domov = E.blds[E.home?.b] ? E.entries.find(e => e.b === E.home.b && e.sec === E.home.sec)?.out : null,
    dvur = (x: number, z: number) => !!domov && Math.hypot(x - domov[0], z - domov[1]) < 37;
  // utajený objekt má vlastní zdroj, ten svítí pořád
  E.sviti = o.sviti || E.typ === 'objekt';
  // místo za hlasem svítí tak, jak se tam zrovna žije
  if (!E.sviti && !E.vlastni) zhasni(E);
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
        E.lamps = E.lamps.filter(l => (l.od ? l.od !== p : Math.hypot(l.x - p.x, l.z - p.z) > 3.5));
      }
      E.spots.push({
        x: Math.round(p.x),
        z: Math.round(p.z + 2),
        t: 'trafo' + k,
        cs: 'Trafostanice',
        ic: 'bolt',
        tx: txTrafa(!!(o.opravene & (1 << k)))
      } as any);
    });
  }
  // pitná voda musí být v každém městě, i když není sníh ani proud
  if (!E.vlastni && !E.props.some(p => (p.k as string) === 'studna' && !p.off)) {
    const [x, z] = stred(E),
      p = najdiMisto(E, 'kolonka', x - 6, z + 4, { vyhni: dvur, max: 60 });
    if (p) pridej(E, 'kolonka', p[0], p[1]);
  }
  for (const q of o.nove || []) {
    if (!PROPS[q[0] as PropKind] || (q[0] === 'rampa' && opravRampu(E))) continue;
    if (q[1] < 0) {
      const p = mistoPro(E, q[0], dvur);
      if (!p) continue;
      [q[1], q[2]] = p;
    }
    pridej(E, q[0], q[1], q[2], q[3], { on: true });
  }
  for (const k of o.svicky || []) zapal(E, k);
  if (o.sviti) rozsvitVse(E, o.stav);
  if (o.sviti && o.stav) podleStavu(E, o.stav, dvur);
  if (o.tma) {
    zhasni(E);
    E.sviti = false;
  }
}
/** Kde se obchoduje, tam visí i lístky s prací: nástěnka jinde ve městě nestačí, k trhu patří vlastní. */
export const U_TRHU = 16;
export function nastenkaKTrhu(E: Estate) {
  const T = E.spots.find(q => q.t === 'trh');
  if (!T || E.props.some(p => (p.k as string) === 'nastenka' && !p.off && Math.hypot(p.x - T.x, p.z - T.z) < U_TRHU)) return;
  const domov = E.blds[E.home?.b] ? E.entries.find(e => e.b === E.home.b && e.sec === E.home.sec)?.out : null,
    kde = (max: number) => najdiMisto(E, 'nastenka', T.x, T.z, { max, vyhni: (x, z) => !!domov && Math.hypot(x - domov[0], z - domov[1]) < 37 }),
    // kde je kolem stánků plno, visí o ulici dál
    p = kde(U_TRHU - 5) || kde(30);
  if (p) pridej(E, 'nastenka', p[0], p[1]);
}
/** Kam s novou věcí: hráz k vodě, velké věci na kraj, ostatní k náměstí. */
export function mistoPro(E: Estate, k: string, vyhni?: (x: number, z: number) => boolean): P2 | null {
  const d = PROPS[k as PropKind],
    velka = Math.max(d.w, d.d) > 7,
    v = k === 'hraz' && E.voda?.length ? E.voda[0] : null,
    [x, z] = v ? [(v[0] + v[2]) / 2, v[3] + 6] : velka ? [E.w * 0.7, E.h * 0.3] : stred(E);
  return najdiMisto(E, k, x, z, { max: 110, vyhni }) || najdiMisto(E, k, E.w / 2, E.h / 2, { max: 120 });
}
