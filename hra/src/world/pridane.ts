// Věci přidané do hotového města: trafostanice, co zůstalo po vyřešených problémech, velké stavby a rozsvícené lampy.
// Rozvržení města se tím nemění: hledá se volné místo a nové věci jdou vždycky až na konec seznamu.
import { KRATER_VAL } from './kratery';
import { vTrati } from './trat-mesta';
import { dropProp, zaber, type Estate, type Prop } from './estate';
import { PROPS, LIGHTS, STAVI, propBox } from './props';
import type { PropKind, PropDef } from './props';
import { hash } from '../core/rng';
import type { P2 } from './level';
type Q4 = [number, number, number, number];
/** Co ve městě svítí jen na proud. Ohně, lucerny trhovců a okna lidí svítí i bez něj. */
const LAMPY = new Set(
  (
    'lampa_ulice lucerna hodiny_ulice poutac kiosek tramvaj trolejbus rozhlas telefon_boudy automat_voda plakatovaci_sloup tabule_cti mozaika_zed ' +
    'stela_mesto pomnik_raketa pomnik_tank pomnik_delnik jeviste letni_kino ruske_kolo lanovka jerab jerab_vez staveniste majak minaret vodojem radar ' +
    'reflektor antena_talir nadrazi metro silo hraz prehrada tezni_vez pumpa chladici_vez chladici_vez_mala rampa vysoka_pec panev ingoty'
  ).split(' ')
);
/** Co velké věci ustoupí: stromy, vraky a drobnosti, na kterých nic nestojí. */
export const USTOUPI =
  /^(smrk|briza|topol|borovice|cypris|saxaul|ker|krovi|parez|lavicka|sut|barel|kamen|panel_lezi|vrak|snehulak|popelnice|kontejner|budka|autobus|pneu|krabice|cihly|prkna)/;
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
    /** hledá se místo pro krám: na svém vlastním stát smí */ kram?: boolean;
    /** kolik metrů od hráčových strojů a pásů; na nich samotných nestojí nikdy nic */ odDvora?: number;
    /** zády těsně ke stěně domu, nebo bokem těsně u hluboké vody */ opri?: 'dum' | 'voda';
  } = {}
): P2 | null {
  const d = o.rozmer ? { w: o.rozmer[0], d: o.rozmer[1] } : PROPS[k as PropKind];
  if (!d) return null;
  const sw = Math.abs(Math.round(Math.sin(o.ry || 0))) === 1,
    w = sw ? d.d : d.w,
    h = sw ? d.w : d.d,
    L = E.lvl,
    dvur = E.dvur?.(o.kram),
    od = o.odDvora || 0,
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
    // pod prádlem se projde, ale nic se do něj nestaví
    pradlo = E.props.filter(p => p.k === 'snura' && !p.off).map(p => propBox(p)),
    jde = (X: number, Z: number) => {
      const a = X - 1,
        b = Z - 1,
        c = X + w + 1,
        e = Z + h + 1;
      if (a < 2 || b < 2 || c > E.w - 2 || e > E.h - 2 || o.vyhni?.(X + w / 2, Z + h / 2)) return false;
      if (o.opri && !opreno(X, Z)) return false;
      if (kryje(E.roads, a, b, c, e) || kryje(E.koleje, a - 1, b - 1, c + 1, e + 1) || vTrati(E, a, b, c, e)) return false;
      if (o.opri === 'voda' ? kryje(E.voda, X, Z, X + w, Z + h) : kryje(E.voda, a, b, c, e)) return false;
      if (dvur?.size)
        for (let z = Z - od; z < Z + h + od; z++) for (let x = X - od; x < X + w + od; x++) if (L.in(x, z) && dvur.has(L.i(x, z))) return false;
      for (let z = b; z < e; z++)
        for (let x = a; x < c; x++) {
          if (!L.solid[L.i(x, z)] || lehke.has(L.i(x, z))) continue;
          // o co se to opírá, to nepřekáží; pod věcí samotnou musí být volno vždycky
          if (!vOpore(x, z) || (x >= X && x < X + w && z >= Z && z < Z + h)) return false;
        }
      if (E.entries.some(q => Math.abs(q.out[0] - X - w / 2) < w / 2 + 4 && Math.abs(q.out[1] - Z - h / 2) < h / 2 + 4)) return false;
      if (pradlo.some(q => X < q.x + q.w && X + w > q.x && Z < q.z + q.h && Z + h > q.z)) return false;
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
export function pridej(
  E: Estate,
  k: string,
  x: number,
  z: number,
  ry = 0,
  o: {
    on?: boolean;
    sta?: boolean;
    txt?: string;
    /** pod čím si schránka pamatuje obsah, i když se věc přestěhuje; '' = prohledat nejde */ schr?: string;
  } = {}
): number {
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
  const stavi = STAVI.test(o.txt || '');
  if (k === 'rampa' && !stavi) uRampy(E, p);
  if (o.on) svetlo(E, p);
  // co k městu přibylo, se pozná podle místa: v pořadí by po něm klíč zdědilo něco jiného
  // do vagonu, kde se bydlí, se po kapsách nechodí
  if (d.box && !stavi && o.schr !== '' && !/^byd/.test(o.txt || ''))
    L.boxes.push({
      id: ['u', k, ...(o.schr ? [o.schr] : [x.toFixed(1), z.toFixed(1)])].join('@'),
      bylo: 'u' + L.boxes.length,
      kind: k as PropKind,
      cs: k === 'hrob' && o.txt ? 'Hrob: ' + o.txt : d.cs,
      x: a,
      z: b,
      w,
      d: h,
      tbl: d.box,
      seed: o.schr ? (hash(k + o.schr) % 1e9) + 1 : p.seed,
      h: d.h
    });
  return E.props.length - 1;
}
/** Kam se pohřbívá: ke hrobům, které tu už jsou, ke kostelu, a kde není nic z toho, na okraj města pod stromy. */
export function mistoHrobu(E: Estate, vyhni?: (x: number, z: number) => boolean): P2 | null {
  const H = E.props.filter(p => (p.k as string) === 'hrob' && !p.off),
    // největší hřbitov je ten, kde je v okolí nejvíc dalších hrobů
    h = H.map(p => [H.filter(q => Math.hypot(q.x - p.x, q.z - p.z) < 14).length, p] as const).sort((a, b) => b[0] - a[0])[0]?.[1],
    K = E.blds.find(b => /kostel|kaple|cerkev/.test(b.kind)),
    kn = K && E.entries.find(e => e.b === K.id)?.out,
    kde: P2 = h ? [h.x, h.z] : kn ? [kn[0], kn[1]] : [E.w * 0.86, E.h * 0.14];
  return najdiMisto(E, 'hrob', kde[0], kde[1], { max: 60, vyhni });
}
/** Hrob se jménem. Svíčku na něj dává až hráč. Vrátí jeho pořadí, nebo -1. */
export function hrobDo(E: Estate, q: Nove, vyhni?: (x: number, z: number) => boolean): number {
  if (q[1] < 0) {
    const m = mistoHrobu(E, vyhni);
    if (!m) return -1;
    [q[1], q[2]] = m;
  }
  return pridej(E, 'hrob', q[1], q[2], q[3], { txt: q[4] });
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
/** Čím věc svítí. Na staveništi visí jedna silná lampa vpředu, ať se staví cokoliv. */
const svetloVeci = (p: Prop) =>
  STAVI.test(p.txt || '') ? { color: 0xffc27a, int: 9, dist: 13, y: 2.6, x: 0, z: PROPS[p.k].d / 2 + 0.5, flicker: undefined } : LIGHTS[p.k];
/** Bodové světlo k rozsvícené věci. */
export function svetlo(E: Estate, p: Prop) {
  const l = svetloVeci(p);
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
export const bezSvetla = (E: Estate, p: Prop) => {
  const l = svetloVeci(p);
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
  if (!p.nask) p.byl = true;
}
export function rozsvitLampu(E: Estate, p: Prop) {
  p.on = true;
  if (!p.byl) p.nask = true;
  svetlo(E, p);
}
/**
 * Naskočí celé město. Když chybí proud, z lamp, které předtím nesvítily, jde jen každá druhá.
 * Co svítilo dřív, svítí zase: rozsvícená ulice vypadá hned stejně, jako až sem hráč přijde příště.
 */
export const rozsvitVse = (E: Estate, stav?: Stav) => naskoci(E, stav).forEach(p => rozsvitLampu(E, p));
/** Které lampy naskočí. Pořadí se bere z místa ve městě, ne podle toho, co zrovna svítí: vyjde to stejně hned i po návratu. */
export function naskoci(E: Estate, stav?: Stav): Prop[] {
  const L = zhasnute(E, 0, 0),
    pul = !!stav && stav.proud < 30;
  return L.filter(p => p.byl || !pul || hash(`${p.k}${Math.round(p.x * 2)}/${Math.round(p.z * 2)}`) % 2);
}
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
    nove?: Nove[];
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
    if (q[0] === 'hrob') {
      hrobDo(E, q, dvur);
      continue;
    }
    if (q[4] !== undefined && PROPS[q[0] as PropKind]) {
      stavbaNaMisto(E, q, dvur);
      continue;
    }
    if (!PROPS[q[0] as PropKind] || (q[0] === 'rampa' && opravRampu(E))) continue;
    // studnu, která tu stojí odjakživa, není potřeba kopat podruhé
    if (q[0] === 'studna' && E.props.some(p => (p.k as string) === 'studna' && !p.off)) continue;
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
/** Kam s novou věcí: velké věci na kraj, ostatní k náměstí. */
export function mistoPro(E: Estate, k: string, vyhni?: (x: number, z: number) => boolean, ustoupi?: RegExp): P2 | null {
  const d = PROPS[k as PropKind],
    // co spadlo z nebe, leží stranou, ne na návsi
    [x, z] = Math.max(d.w, d.d) > 7 || k === 'shoz' ? [E.w * 0.7, E.h * 0.3] : stred(E);
  return najdiMisto(E, k, x, z, { max: 110, vyhni, ustoupi }) || najdiMisto(E, k, E.w / 2, E.h / 2, { max: Math.max(E.w, E.h), vyhni, ustoupi });
}
// ═════════ velké stavby ═════════
/** Věc, která do města přibyla: [co, x, z, otočení, etapa]. Etapu mají jen velké stavby: st0 až st3 se staví, jinak už stojí. */
export type Nove = [string, number, number, number, string?];
/** Když se velké dílo do města nevejde, postaví se menší. */
export const MENSI: Record<string, string> = { chladici_vez: 'chladici_vez_mala', prehrada: 'hraz' };
/** Jak vypadá dílo, když je hotové: nová hráz ani věž nemá rozbitý okraj. */
export const hotove = (k: string) => (/^(chladici_vez|prehrada)$/.test(k) ? 'cele' : '');
/** Hráz stojí napříč řekou, patami na obou březích, dál od mostů, lávek a mola. */
function presReku(E: Estate, k: string, vyhni?: (x: number, z: number) => boolean): [number, number, number] | null {
  const { w: D, d: T } = PROPS[k as PropKind],
    [sx, sz] = stred(E),
    L = E.lvl,
    lehke = new Set<number>(),
    kryje = (R: Q4[] | undefined, a: number, b: number, c: number, e: number) => (R || []).some(q => a < q[2] && c > q[0] && b < q[3] && e > q[1]),
    mokro = (x: number, z: number) => kryje(E.voda, x, z, x + 1, z + 1),
    veci = E.props.filter(p => !p.off && !(USTOUPI.test(p.k) && !mokro(Math.floor(p.x), Math.floor(p.z))));
  for (const p of E.props) {
    if (p.off || !USTOUPI.test(p.k)) continue;
    const b = propBox(p);
    for (let j = b.z; j < b.z + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) if (L.in(i, j)) lehke.add(L.i(i, j));
  }
  let nej: [number, number, number] | null = null,
    kde = Infinity;
  for (const q of hlubina(E)) {
    // řeka teče podél delší strany
    const podelX = q[2] - q[0] >= q[3] - q[1],
      [a0, a1, b0, b1] = podelX ? [q[0], q[2], q[1], q[3]] : [q[1], q[3], q[0], q[2]],
      kraj = podelX ? E.h : E.w;
    // jezero hráz nepotřebuje: řeka vede od kraje mapy, nebo na sebe její kusy navazují
    const konec = podelX ? E.w : E.h,
      tece =
        a0 <= 1 || a1 >= konec - 1 || hlubina(E).some(r => r !== q && (podelX ? r[1] === q[1] && r[3] === q[3] : r[0] === q[0] && r[2] === q[2]));
    if (b1 - b0 > D - 1 || !tece) continue;
    // u široké vody je druhý břeh až za hranou mapy: hráz tam doběhne
    const b = b1 >= kraj - 1 ? b0 - 3 + D / 2 : b0 <= 1 ? b1 + 3 - D / 2 : Math.round((b0 + b1) / 2);
    for (let a = Math.ceil(a0 + T / 2 + 1); a <= a1 - T / 2 - 1; a++) {
      const [x, z] = podelX ? [a, b] : [b, a],
        [w, h] = podelX ? [T, D] : [D, T],
        X = x - w / 2,
        Z = z - h / 2,
        dal = Math.hypot(x - sx, z - sz);
      if (dal >= kde || vyhni?.(x, z)) continue;
      // od mostů dál, k nábřežní ulici smí patou až k obrubníku
      const [mx, mz] = podelX ? [5, 1] : [1, 5];
      if (kryje(E.roads, X - mx, Z - mz, X + w + mx, Z + h + mz) || kryje(E.koleje, X - 3, Z - 3, X + w + 3, Z + h + 3)) continue;
      if (kryje(E.lavky, X - 3, Z - 3, X + w + 3, Z + h + 3) || vTrati(E, X - 1, Z - 1, X + w + 1, Z + h + 1)) continue;
      if (E.kot && Math.hypot(E.kot.p[0] - x, E.kot.p[1] - z) < 26) continue;
      if (E.entries.some(e => e.out[0] > X - 4 && e.out[0] < X + w + 4 && e.out[1] > Z - 4 && e.out[1] < Z + h + 4)) continue;
      if (E.spots.some(s => s.x > X - 3 && s.x < X + w + 3 && s.z > Z - 3 && s.z < Z + h + 3)) continue;
      let jde = true;
      for (let j = Math.floor(Z); jde && j < Z + h; j++)
        for (let i = Math.floor(X); i < X + w; i++)
          if (L.in(i, j) && !mokro(i, j) && L.solid[L.i(i, j)] && !lehke.has(L.i(i, j))) {
            jde = false;
            break;
          }
      if (!jde) continue;
      if (
        veci.some(p => {
          const o = propBox(p);
          return o.x < X + w + 1 && o.x + o.w > X - 1 && o.z < Z + h + 1 && o.z + o.h > Z - 1;
        })
      )
        continue;
      kde = dal;
      // přelivem ke kameře, ať je vidět, jak přes hráz teče voda
      nej = [x, z, podelX ? Math.PI / 2 : 0];
    }
  }
  return nej;
}
/** Parcela pro velkou stavbu: vybere se jednou, na začátku, a na tom místě stavba i zůstane. */
export function parcela(E: Estate, k: string, vyhni?: (x: number, z: number) => boolean): Nove | null {
  for (const v of [k, MENSI[k]]) {
    if (!v) continue;
    if (v === 'prehrada' || v === 'hraz') {
      const p = presReku(E, v, vyhni);
      if (p) return [v, ...p];
      continue;
    }
    if (v === 'lokomotiva') {
      // k nádraží nebo aspoň ke kolejím, a podél nich
      const [sx, sz] = stred(E),
        blizko = (q: Q4): P2 => [Math.min(Math.max(sx, q[0]), q[2]), Math.min(Math.max(sz, q[1]), q[3])],
        t = (E.koleje || [])
          .slice()
          .sort((a, b) => Math.hypot(blizko(a)[0] - sx, blizko(a)[1] - sz) - Math.hypot(blizko(b)[0] - sx, blizko(b)[1] - sz))[0],
        ry = t && t[3] - t[1] > t[2] - t[0] ? Math.PI / 2 : 0,
        p = t && najdiMisto(E, v, ...blizko(t), { max: 45, vyhni, ry, ustoupi: USTOUPI });
      if (p) return [v, p[0], p[1], ry];
    }
    const p = mistoPro(E, v, vyhni, USTOUPI);
    if (p) return [v, p[0], p[1], 0];
  }
  return null;
}
/** Z místa, kde bude velká věc stát, zmizí stromy, vraky a drobnosti. Vrátí, co muselo ustoupit. */
export function ustup(E: Estate, k: string, px: number, pz: number, ry: number): Prop[] {
  const { x, z, w, h } = propBox({ k: k as PropKind, x: px, z: pz, ry }),
    pryc: Prop[] = [];
  E.props.forEach((p, i) => {
    if (p.off || !(USTOUPI.test(p.k) || !PROPS[p.k]?.solid)) return;
    const b = propBox(p);
    if (b.x >= x + w || b.x + b.w <= x || b.z >= z + h || b.z + b.h <= z) return;
    dropProp(E, i);
    pryc.push(p);
  });
  return pryc;
}
/** Postaví velkou stavbu v její etapě. Vrátí ji a s ní i to, co jí muselo ustoupit; když pro ni není místo, tak nic. */
export function stavbaNaMisto(E: Estate, q: Nove, vyhni?: (x: number, z: number) => boolean): { p: Prop; pryc: Prop[] } | null {
  const st = STAVI.test(q[4] || ''),
    stara = q[0] === 'rampa' && q[1] < 0 && E.props.find(p => (p.k as string) === 'rampa' && !p.off);
  if (stara) {
    // rampa, která tu stojí odedávna, se spraví na místě
    E.lamps = E.lamps.filter(l => l.od !== stara);
    stara.on = true;
    stara.txt = st ? 'op' + q[4]!.slice(2) : undefined;
    if (st) svetlo(E, stara);
    else opravRampu(E);
    return { p: stara, pryc: [] };
  }
  if (q[1] < 0) {
    const m = parcela(E, q[0], vyhni);
    if (!m) return null;
    [q[0], q[1], q[2], q[3]] = m;
  }
  const pryc = ustup(E, q[0], q[1], q[2], q[3]);
  return { p: E.props[pridej(E, q[0], q[1], q[2], q[3], { on: true, txt: q[4] })], pryc };
}
