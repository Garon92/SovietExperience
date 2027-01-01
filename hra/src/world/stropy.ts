/** Co je v patře vidět jen z očí: jižní a východní stěny, strop, šachta nad schody, skutečná okna a dveře na ulici. */
import * as THREE from 'three';
import { GB } from '../render/geo';
import { hash, rng, type Rng } from '../core/rng';
import type { WMat } from '../render/materials';
import type { Floor, Room } from './interior';
import { E_WALL, E_WIN } from './level';
import { kusSkaly, povrchDomu, stena } from './povrchy';
import { jeVestibul } from './metro-vestibul';
import { kresliPodestu } from './podesta';
import { skalaP } from './podzemi';
import { klenbaStanice, klenbaTunelu, coJeDole } from './moskva-metro';
import { mechUvnitr } from './vlak-plast';
import { bezMechu, OTEVRENE } from './vozy-pancir';
import { MUSTEK, VAG_L, vlakTed } from '../data/vagony';
import type { StylBytu } from './stylbytu';
import type { RT } from './plan';

export interface ProOci {
  F: Floor;
  /** líc zdi v místnosti R na jižní nebo východní hraně dlaždice */ lic: (
    g: GB,
    R: Room,
    x: number,
    z: number,
    s: 'S' | 'E',
    e: number,
    r: Rng
  ) => void;
  styl: (R: Room) => StylBytu | undefined;
  /** materiály zdí jednotlivých místností */ mat: WMat[];
  vpredu: Set<string>;
  /** z nich ta, před kterými stojí skříň: závěs by jí trčel z boku */ zastavene: Set<string>;
  zpet: boolean;
  okenVpredu: (f: (x: number, z: number, s: 'S' | 'E') => void) => void;
}
/** Pod zemí jsou i zděné a betonové prostory: tam strop není skála. */
const ZDENE = new Set<RT>([
  'p_kryt',
  'p_kryt2',
  'p_kryt3',
  'p_stroj',
  'p_cerp',
  'p_kolektor',
  'p_kolektor2',
  'p_kolektor3',
  'p_stoky',
  'p_stoky2',
  'p_stoky3'
] as RT[]);
/** Výška stropu nad podlahou. */
export const STROP = 2.62;
type Druh = 'omitka' | 'prkna' | 'beton' | 'plech' | 'klenba' | 'plst';
/** Nad čím strop není: dvůr a střecha jsou pod nebem. */
const BEZ = new Set<RT>(['v_strecha', 'nadvori', 'p_zem', 'skala']);
/** Druhá strana dveří: shora ji nikdo neuvidí, z očí ano. Uvnitř bytu mají dveře obyčejný nátěr a kukátko. */
export function zadekDveri(g: GB, c: string, byt: boolean) {
  const deska = (a: number, b: number, k: number, z: number, sh: [number, number, number, number]) =>
    g.quad([-k, a, z], [k, a, z], [k, b, z], [-k, b, z], c, { j: 0.03 }, sh);
  for (const [a, b] of [
    [0.18, 0.85],
    [1.05, 1.85]
  ]) {
    deska(a, b, 0.32, 0.031, [0.72, 0.72, 0.8, 0.8]);
    deska(a + 0.04, b - 0.04, 0.28, 0.036, [0.95, 0.95, 1.1, 1.1]);
  }
  g.at(-0.34, 0.98, 0.05, g => g.box(0.05, 0.05, 0.05, '#a8a08a'));
  g.at(-0.3, 0.99, 0.075, g => g.box(0.13, 0.025, 0.02, '#a8a08a'));
  if (byt) {
    g.at(0, 1.47, 0.04, g => g.box(0.035, 0.035, 0.02, '#3a3530'));
    g.at(-0.3, 1.2, 0.045, g => g.box(0.1, 0.07, 0.03, '#6d6a60'));
  }
}
function strop(T: RT, pv: ReturnType<typeof povrchDomu>, S?: StylBytu): [Druh, string] {
  if (S) return ['omitka', S.stav === 'ok' ? '#a4a69f' : '#878a84'];
  const s = pv?.s;
  if (T.startsWith('p_stoky')) return ['klenba', '#5a4a3e'];
  if (T.startsWith('p_')) return ['beton', '#5c5a53'];
  if (s === 'plst') return ['plst', '#8a7f6a'];
  if (s === 'prkna' || s === 'srub' || (s === 'tapeta' && pv!.p === 'prkna')) return ['prkna', '#5f4a32'];
  if (s === 'plech') return ['plech', '#565a58'];
  if (s === 'cihla' || s === 'kamen' || s === 'goticka' || s === 'klenba') return ['klenba', s === 'kamen' ? '#6f6a5e' : '#7b7264'];
  if (s === 'beton' || s === 'trubky' || ['sklep', 'sklad', 'kotle'].includes(T)) return ['beton', '#66645c'];
  return ['omitka', '#969992'];
}
/** Bod na obvodu místnosti: vede se po něm lišta nebo trubka. */
const plocha = (g: GB, x0: number, z0: number, x1: number, z1: number, y: number, c: string, j = 0.05, sh?: [number, number, number, number]) =>
  g.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], c, { j }, sh);

export function postavOci(D: ProOci): THREE.Group {
  const { F } = D,
    L = F.lvl,
    G = new THREE.Group(),
    vlak = F.b.kind === 'souprava',
    metro = F.b.stanic != null && F.f < 0;
  if (metro) {
    const { s, t } = coJeDole(F.f),
      o = t >= 0 ? klenbaTunelu(t) : klenbaStanice(s);
    o.position.set(L.ox, F.y, L.oz);
    G.add(o);
    return G;
  }
  // vagon má okna po obou stranách, proti sobě
  if (vlak)
    for (const R of F.rooms)
      for (const [x, z] of R.cells) if (z === L.oz && L.edge(x, z, 0, -1) === E_WIN) D.vpredu.add([x, L.oz + L.h - 1, 'S'].join());
  D.okenVpredu((x, z, s) => {
    // skříň postavená před oknem by v něm trčela; rostlina nebo lampa ho nezakryje a ve vlastním bytě hráč ví, že tam okno je
    const i = L.i(x, z),
      k = [x, z, s].join();
    if (!L.solid[i] || L.low[i] || F.skrz(x, z)) D.vpredu.add(k);
    else if (F.o.own?.has(F.room(x, z)?.flat || 0)) {
      D.vpredu.add(k);
      D.zastavene.add(k);
    }
  });
  const S = F.podesta ? [F.podesta.strop, F.jine?.tiles] : [F.up?.tiles, F.jine?.tiles],
    diry = new Set(S.flatMap(q => q?.map(p => p.join()) ?? []));
  for (const R of F.rooms) {
    if (BEZ.has(R.type) && R.type !== 'nadvori' && R.type !== 'v_strecha') continue;
    const g = new GB(hash(L.id + 'oci' + R.id) || 1),
      r = rng(hash(L.id + '/oci/' + R.id)),
      S = D.styl(R),
      pv = F.nova || R.type === 'hala' ? povrchDomu(R.type, F.b) : undefined;
    const skala = F.b.podz && F.f === -2 ? skalaP(F.b.podz.d) : undefined,
      venku = vlak && (OTEVRENE.has(R.type) || R.type === 'p_zem');
    if (F.podesta?.R === R) kresliPodestu(g, F, F.podesta, F.y, true, F.f + 1 < F.vrch - 1);
    else if (F.down && F.room(...F.down.tiles[0]) === R && !F.rooms.some(q => jeVestibul(F.b, F.f, q))) dolu(g, D, F.down.tiles);
    if (vlak && R.type === 'w_tambur') prechod(g, D, R, r);
    else if (!venku)
      for (const [x, z] of R.cells) {
        for (const s of ['N', 'W', 'S', 'E'] as const) podklad(g, F, D, x, z, s);
        for (const s of ['S', 'E'] as const) {
          const ven = F.exit?.some(p => p[0] === x && p[1] === z) && (s === 'S' ? !F.side && !L.in(x, z + 1) : !!F.side && !L.in(x + 1, z));
          if (ven) {
            vychod(g, F, x, z, s);
            continue;
          }
          const [nx, nz] = s === 'S' ? [x, z + 1] : [x + 1, z];
          if (F.room(nx, nz)?.type === 'skala' || (F.b.podz && F.f === -2 && !L.in(nx, nz))) {
            // kus skály je kreslený pro pohled od jihu: otočí se o půl kruhu celá mapa, ať na sebe sousední kusy navazují
            g.push().t(0, F.y, 0).ry(Math.PI);
            kusSkaly(g, -nx - 1, -nz - 1, 2.75, r, s === 'S', s === 'E', skala);
            g.pop();
            continue;
          }
          const e = D.vpredu.has([x, z, s].join()) ? E_WIN : s === 'S' ? L.edge(x, z, 0, 1) : L.edge(x, z, 1, 0);
          if (!e) continue;
          D.lic(g, R, x, z, s, e, r);
          if (e === E_WIN) spaleta(g, F.y, x, z, s, k => D.vpredu.has((s === 'S' ? [x - k, z, s] : [x, z + k, s]).join()));
        }
        for (const s of ['N', 'W'] as const)
          if (L.edge(x, z, s === 'W' ? -1 : 0, s === 'N' ? -1 : 0) === E_WIN)
            spaleta(g, F.y, x, z, s, k =>
              s === 'N' ? L.in(x + k, z) && L.edge(x + k, z, 0, -1) === E_WIN : L.in(x, z - k) && L.edge(x, z - k, -1, 0) === E_WIN
            );
      }
    if (skala && F.rooms.some(q => q.type === 'skala') && !ZDENE.has(R.type)) stropSkaly(g, F, R, skala, diry);
    else if (!BEZ.has(R.type) && !venku && !(vlak && R.type === 'w_tambur')) {
      const [d, c] = strop(R.type, pv, S);
      kresliStrop(g, F, R, d, c, r, diry, S, pv?.s === 'omitka' ? pv.c : undefined);
      if (!vlak && d !== 'plst') svetla(g, F, R, r, diry);
    }
    const P = vlak ? undefined : F.pojistky;
    if (P && F.room(P.x, P.z) === R) pojistky(g, F.y, P.x, P.z, P.s);
    if (!g.tris) continue;
    if (!BEZ.has(R.type) && !vlak) vikoProtiSlunci(g, F, R, diry, vyska(F, R) + (R.type === 'jurta' ? JURTA : 0));
    const m = new THREE.Mesh(g.build(), D.mat[R.id]);
    m.castShadow = m.receiveShadow = true;
    G.add(m);
  }
  for (const q of S) if (q?.length) sachta(G, D, q);
  return G;
}
/** Krytý přechod mezi vozy: měch i vpředu, čelo dalšího vozu a nízký strop z plechu. Plošina za strojem má jen stříšku. */
function prechod(g: GB, D: ProOci, R: Room, r: Rng) {
  const { F } = D,
    L = F.lvl,
    i = Math.round((R.x0 - L.ox) / (VAG_L + MUSTEK)) - 1,
    plosina = i < 0,
    otevreny = !plosina && bezMechu(vlakTed.vag[i], vlakTed.vag[i + 1]);
  for (const [x, z] of R.cells) {
    const e = L.edge(x, z, 1, 0);
    if (e) D.lic(g, R, x, z, 'E', e, r);
  }
  if (otevreny) return;
  const y = F.y + (plosina ? STROP : 2.34);
  if (!plosina) {
    // druhá stěna je první otočená o půl kruhu
    g.push()
      .t(R.x0 + R.x1, 0, R.z0 + R.z1)
      .ry(Math.PI);
    mechUvnitr(g, R.x0, R.x1, R.z0, F.y);
    g.pop();
  }
  const o = plosina ? 0.1 : 0;
  for (let x = R.x0; x < R.x1; x += 0.25) {
    const k = Math.round((x - R.x0) * 4) & 1;
    plocha(g, x, R.z0 - o, x + 0.25, R.z1 + o, y + (plosina ? 0 : k * 0.09), plosina ? '#4c4a42' : k ? '#2b2822' : '#4a453b', 0.05);
    if (!plosina) g.quad([x, y, R.z1], [x, y + 0.09, R.z1], [x, y + 0.09, R.z0], [x, y, R.z0], '#1d1b17', { j: 0 });
  }
}
/** Strop ve skále: hrbolatý, u zdí se sklání a zajíždí za ně. */
function stropSkaly(g: GB, F: Floor, R: Room, barvy: string[], diry: Set<string>) {
  const sum = (a: number, b: number) => {
      const s = Math.sin(a * 91.7 + b * 47.3) * 43758.5453;
      return s - Math.floor(s);
    },
    volno = (x: number, z: number) => {
      const q = F.room(Math.floor(x), Math.floor(z));
      return !!q && q.type !== 'skala';
    },
    // výška v rozích půlmetrové sítě: kde se bod dotýká skály, je strop nízko
    v = (X: number, Z: number): [number, number, number] => {
      const kraj = [-0.01, 0.01].some(a => [-0.01, 0.01].some(b => !volno(X / 2 + a, Z / 2 + b)));
      return [X / 2 + (sum(X, Z) - 0.5) * 0.16, F.y + (kraj ? 2.16 : 2.44) + sum(Z + 3, X) * 0.2, Z / 2 + (sum(Z, X + 5) - 0.5) * 0.16];
    };
  const kus = (X: number, Z: number) => {
    const c = barvy[Math.floor(sum(X + 9, Z) * barvy.length) % barvy.length],
      [a, b, d, e] = [v(X, Z), v(X + 1, Z), v(X + 1, Z + 1), v(X, Z + 1)];
    g.tri(a, b, d, c, { j: 0.14 });
    g.tri(a, d, e, c, { j: 0.14 });
  };
  const doma = new Set(R.cells.map(q => q.join()));
  for (const [x, z] of R.cells) {
    if (diry.has([x, z].join())) continue;
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1]
    ])
      kus(x * 2 + a, z * 2 + b);
    // za hranou pokračuje půl metru do skály
    for (let a = -1; a < 3; a++)
      for (let b = -1; b < 3; b++) {
        if (a >= 0 && a < 2 && b >= 0 && b < 2) continue;
        const [X, Z] = [x + Math.floor(a / 2), z + Math.floor(b / 2)];
        if (!doma.has([X, Z].join()) && !volno(X + 0.5, Z + 0.5)) kus(x * 2 + a, z * 2 + b);
      }
  }
}
/** Velká místnost v přízemním domě nemá nad sebou nic než střechu: strop je vysoko. */
const VYSOKY = 4.5;
function vyska(F: Floor, R: Room) {
  return F.f === 0 && F.b.floors === 1 && !F.hala && R.cells.length >= 56 && !jeObydli(R.type) ? VYSOKY : STROP;
}
const jeObydli = (T: RT) => ['obyvak', 'loznice', 'kuchyn', 'predsin', 'koupelna', 'svetnice', 'sin', 'jurta', 'chodba', 'schody'].includes(T);
/** Stín stropu začíná až kus pod ním. Druhá, neviditelná vrstva výš drží slunce venku i v rohu u zdi. */
function vikoProtiSlunci(g: GB, F: Floor, R: Room, diry: Set<string>, h: number) {
  const y = F.y + h + 0.45,
    L = F.lvl;
  for (const [x, z] of R.cells) {
    if (diry.has([x, z].join())) continue;
    plocha(
      g,
      x - (L.in(x - 1, z) ? 0 : 0.4),
      z - (L.in(x, z - 1) ? 0 : 0.4),
      x + (L.in(x + 1, z) ? 1 : 1.4),
      z + (L.in(x, z + 1) ? 1 : 1.4),
      y,
      '#111111',
      0
    );
  }
}
/** Posune se do roviny zdi: x podél ní, z do místnosti. Stejně jako zeď v patře. */
function kZdi(g: GB, y: number, x: number, z: number, s: 'N' | 'W' | 'S' | 'E') {
  if (s === 'N') g.t(x, y, z);
  else if (s === 'W') g.t(x, y, z + 1).ry(Math.PI / 2);
  else if (s === 'S') g.t(x + 1, y, z + 1).ry(Math.PI);
  else g.t(x + 1, y, z).ry(-Math.PI / 2);
}
/** Schody dolů: shora stačily vršky stupňů nad černou deskou, z očí je vidět celé rameno až do tmy. */
function dolu(g: GB, D: ProOci, T: [number, number][]) {
  const n = T.length,
    [x, z] = T[n - 1],
    dno = -2.62;
  g.push().t(x + 0.5, D.F.y, z + 0.5);
  if (D.F.side) g.ry(Math.PI / 2);
  if (D.zpet) g.ry(Math.PI);
  for (let i = 0; i < n * 4; i++) {
    const h = (i + 1) * 0.155 + 0.03,
      k = Math.max(0.16, 0.62 - i * 0.045);
    g.at(0, dno, i / 4 - 0.375, g => g.box(0.98, -h - dno, 0.25, '#4b4943', { top: '#6a675e', j: 0.04, ao: 1 - k }));
  }
  const s = '#3d3b36';
  g.quad([-0.49, dno, n - 0.5], [0.49, dno, n - 0.5], [0.49, 0, n - 0.5], [-0.49, 0, n - 0.5], s, { j: 0.04 }, [0.1, 0.1, 0.8, 0.8]);
  g.quad([0.49, dno, n - 0.5], [-0.49, dno, n - 0.5], [-0.49, 0, n - 0.5], [0.49, 0, n - 0.5], s, { j: 0.04 }, [0.1, 0.1, 0.8, 0.8]);
  for (const q of [-0.5, 0.5])
    for (const k of [1, -1])
      g.quad(
        [q, dno, k > 0 ? -0.5 : n - 0.5],
        [q, dno, k > 0 ? n - 0.5 : -0.5],
        [q, 0, k > 0 ? n - 0.5 : -0.5],
        [q, 0, k > 0 ? -0.5 : n - 0.5],
        s,
        { j: 0.04 },
        [0.1, 0.1, 0.8, 0.8]
      );
  // zábradlí shora jen viselo nad dírou
  for (let i = 0; i < n; i++) {
    const p = 0.49 * (D.zpet ? -1 : 1);
    g.tube(
      [
        [p, 0, i - 0.45],
        [p, 0.9, i - 0.45]
      ],
      0.014,
      '#3a3a38',
      { seg: 4 }
    );
  }
  g.pop();
}
/** Malta za kachlíky, prkny a cihlami: spárami by jinak bylo vidět ven. */
function podklad(g: GB, F: Floor, D: ProOci, x: number, z: number, s: 'N' | 'W' | 'S' | 'E') {
  const L = F.lvl,
    [a, b] = s === 'N' ? [0, -1] : s === 'S' ? [0, 1] : s === 'W' ? [-1, 0] : [1, 0],
    e = D.vpredu.has([x, z, s].join()) ? E_WIN : L.edge(x, z, a, b);
  // skála má líc hrbolatý a souvislý: rovná deska by z něj vylézala
  if (F.room(x + a, z + b)?.type === 'skala' || (F.b.podz && F.f === -2 && !L.in(x + a, z + b) && (s === 'S' || s === 'E'))) return;
  if ((e !== E_WALL && e !== E_WIN) || F.exit?.some(p => p[0] === x && p[1] === z && !L.in(x + a, z + b))) return;
  g.push();
  kZdi(g, F.y, x, z, s);
  for (const [p, q] of e === E_WIN
    ? [
        [0, 0.87],
        [2.33, STROP]
      ]
    : [[0, STROP]])
    g.quad([0, p, 0.012], [1, p, 0.012], [1, q, 0.012], [0, q, 0.012], '#4a463d', { j: 0.03 });
  g.pop();
}
/** Tloušťka zdi kolem okna. */
function spaleta(g: GB, y: number, x: number, z: number, s: 'N' | 'W' | 'S' | 'E', vedle: (k: number) => boolean) {
  const c = '#a39d8c',
    a = 0.06,
    b = -0.22;
  g.push();
  kZdi(g, y, x, z, s);
  if (!vedle(-1)) g.quad([0, 0.88, a], [0, 0.88, b], [0, 2.32, b], [0, 2.32, a], c, { j: 0.03 }, [1, 0.8, 0.8, 1]);
  if (!vedle(1)) g.quad([1, 0.88, b], [1, 0.88, a], [1, 2.32, a], [1, 2.32, b], c, { j: 0.03 }, [0.8, 1, 1, 0.8]);
  g.quad([0, 2.32, b], [1, 2.32, b], [1, 2.32, a], [0, 2.32, a], c, { j: 0.03 }, [0.7, 0.7, 0.9, 0.9]);
  // venkovní parapet
  g.quad([0, 0.87, -0.14], [1, 0.87, -0.14], [1, 0.84, -0.36], [0, 0.84, -0.36], '#7d8084', { j: 0.05 });
  g.pop();
}
/** Rozvaděč u vchodu: plechová skříňka s pojistkami a elektroměrem, trubka s dráty vede ke stropu. */
function pojistky(g: GB, y: number, x: number, z: number, s: 'N' | 'W' | 'S' | 'E') {
  const c = '#5d6a66',
    t = '#46504d';
  g.push();
  kZdi(g, y, x, z, s);
  g.at(0.5, 1.1, 0.07, g => {
    g.box(0.46, 0.62, 0.13, c, { ao: 0.18 });
    // dvířka: pootevřená lišta, panty a zámek
    g.at(0, 0.02, 0.07, g => g.box(0.41, 0.57, 0.014, '#6a7873', { ao: 0.1, j: 0.05 }));
    for (const q of [0.1, 0.44]) g.at(-0.2, q, 0.08, g => g.box(0.03, 0.07, 0.02, t));
    g.at(0.16, 0.27, 0.082, g => g.box(0.03, 0.06, 0.02, '#a8a08a'));
    // okénko elektroměru
    g.at(-0.02, 0.33, 0.08, g => g.box(0.2, 0.17, 0.012, '#211f1b'));
    g.at(-0.02, 0.4, 0.088, g => g.box(0.15, 0.045, 0.006, '#d9d2b8'));
    // výstražný štítek
    g.at(-0.02, 0.09, 0.08, g => g.box(0.11, 0.13, 0.006, '#c9a23a'));
    g.at(-0.02, 0.11, 0.085, g => g.box(0.022, 0.085, 0.004, '#8c2f1e'));
  });
  for (const q of [-0.1, 0.06]) g.at(0.5 + q, 1.72, 0.045, g => g.box(0.035, STROP - 1.72, 0.035, '#3d423f', { ao: 0.1 }));
  g.at(0.48, 2.1, 0.04, g => g.box(0.28, 0.03, 0.05, t));
  g.pop();
}
/** Otevřený vchod na ulici: překlad, zárubeň a křídlo opřené o zeď. */
function vychod(g: GB, F: Floor, x: number, z: number, s: 'S' | 'E') {
  const E = F.exit!,
    je = (k: number) => E.some(p => (s === 'S' ? p[0] === x - k && p[1] === z : p[1] === z + k && p[0] === x)),
    d = '#4a3422';
  g.push();
  kZdi(g, F.y, x, z, s);
  g.quad([0, 2.2, 0.06], [1, 2.2, 0.06], [1, STROP, 0.06], [0, STROP, 0.06], '#8f8a7a', { j: 0.05 });
  g.at(0.5, 2.14, -0.02, g => g.box(1, 0.12, 0.24, d, { ao: 0.1 }));
  // zárubeň je jen po krajích: vchod bývá na dvě dlaždice
  const kraj = [!je(-1) || undefined, !je(1) ? false : undefined].filter(q => q !== undefined) as boolean[];
  for (const k of kraj) g.at(k ? 0.05 : 0.95, 0, -0.02, g => g.box(0.1, 2.14, 0.24, d, { ao: 0.15 }));
  // křídlo ven, na ulici
  for (const k of kraj.slice(0, 1))
    g.at(
      k ? 0.1 : 0.9,
      0.02,
      -0.14,
      g => {
        g.t(k ? 0.43 : -0.43, 0, 0);
        g.box(0.86, 2.06, 0.05, '#6a4a30', { ao: 0.15 });
        for (const q of [1, -1])
          for (const [a, b] of [
            [0.2, 0.9],
            [1.1, 1.86]
          ])
            g.at(0, (a + b) / 2 - 0.02, q * 0.03, g => g.box(0.58, b - a, 0.012, '#54381f', { j: 0.05 }));
      },
      k ? 1.85 : -1.85
    );
  g.pop();
}
function kresliStrop(g: GB, F: Floor, R: Room, d: Druh, c: string, r: Rng, diry: Set<string>, S?: StylBytu, omitka?: string) {
  const H = F.y + vyska(F, R),
    L = F.lvl,
    w = R.x1 - R.x0,
    h = R.z1 - R.z0,
    podelX = w >= h;
  if (d === 'plst') return void jurta(g, F, R, c);
  if (H > F.y + STROP) {
    // zdi jdou nad okny dál nahoru
    const doma = new Set(R.cells.map(q => q.join()));
    for (const [x, z] of R.cells)
      for (const [s, a, b] of [
        ['N', 0, -1],
        ['S', 0, 1],
        ['W', -1, 0],
        ['E', 1, 0]
      ] as const) {
        if (doma.has([x + a, z + b].join())) continue;
        g.push();
        kZdi(g, F.y, x, z, s);
        const k = d === 'klenba' ? '#6b4436' : d === 'plech' ? '#4d5557' : d === 'prkna' ? '#59442e' : omitka || '#7f8078';
        g.quad([0, STROP - 0.02, 0.055], [1, STROP - 0.02, 0.055], [1, H - F.y, 0.055], [0, H - F.y, 0.055], k, { j: 0.05 }, [1, 1, 0.7, 0.7]);
        g.quad([0, STROP - 0.05, 0.1], [1, STROP - 0.05, 0.1], [1, STROP + 0.06, 0.1], [0, STROP + 0.06, 0.1], '#55534b', { j: 0.04 });
        g.quad([0, STROP + 0.06, 0.1], [1, STROP + 0.06, 0.1], [1, STROP + 0.06, 0.05], [0, STROP + 0.06, 0.05], '#6a685f', { j: 0.04 });
        g.quad([0, STROP - 0.05, 0.05], [1, STROP - 0.05, 0.05], [1, STROP - 0.05, 0.1], [0, STROP - 0.05, 0.1], '#3a382f', { j: 0.04 });
        g.pop();
      }
  }
  for (const [x, z] of R.cells) {
    if (diry.has([x, z].join())) continue;
    if (d === 'prkna') {
      for (let i = 0; i < 4; i++) {
        const a = i / 4,
          k = ['#5f4a32', '#6a5338', '#574229', '#64502f'][(i * 3 + (podelX ? z : x)) & 3];
        if (podelX) plocha(g, x, z + a + 0.006, x + 1, z + a + 0.244, H, k, 0.06);
        else plocha(g, x + a + 0.006, z, x + a + 0.244, z + 1, H, k, 0.06);
      }
      plocha(g, x, z, x + 1, z + 1, H + 0.02, '#15100b', 0);
      continue;
    }
    if (d === 'plech') {
      for (let i = 0; i < 2; i++) plocha(g, x + i / 2, z, x + (i + 1) / 2, z + 1, H, c, 0.06, i ? [0.9, 1.05, 1.05, 0.9] : [1.05, 0.9, 0.9, 1.05]);
      continue;
    }
    // dolů od podlahy jde jen málo světla a hnědé: bílý strop by vyšel jako hliněný
    // těsně nad žárovkou se naopak přibere, jinak by z ní byla jen bílá skvrna
    const zar = F.lamps.filter(l => l.room === R.id && Math.abs(l.y - F.y - 2.3) < 0.01),
      s = (X: number, Z: number) =>
        (d === 'omitka' ? 1.55 : 1.25) * zar.reduce((a, l) => a * (1 - 0.62 * Math.exp(-((l.x - X) ** 2 + (l.z - Z) ** 2) / 1.1)), 1);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++)
        plocha(g, x + i / 2, z + j / 2, x + (i + 1) / 2, z + (j + 1) / 2, H, c, d === 'omitka' ? 0.025 : 0.06, [
          s(x + i / 2, z + j / 2),
          s(x + (i + 1) / 2, z + j / 2),
          s(x + (i + 1) / 2, z + (j + 1) / 2),
          s(x + i / 2, z + (j + 1) / 2)
        ]);
  }
  // panelový dům má strop z desek a mezi nimi spáru, sklep trámy a trubky, srub trámy
  const pres = (krok: number, f: (q: number) => void) => {
    const a = podelX ? R.x0 : R.z0,
      b = podelX ? R.x1 : R.z1;
    for (let q = a + krok / 2; q < b - 0.3; q += krok) f(q);
  };
  const tram = (q: number, sir: number, vys: number, k: string) => {
    // jen nad vlastní podlahou: místnost nemusí být obdélník
    for (const [x, z] of R.cells)
      if ((podelX ? Math.floor(q) === x : Math.floor(q) === z) && !diry.has([x, z].join()))
        g.at(podelX ? q : x + 0.5, H - vys, podelX ? z + 0.5 : q, g => g.box(podelX ? sir : 1, vys, podelX ? 1 : sir, k, { ao: 0.1, j: 0.05 }));
  };
  if (d === 'prkna') pres(1.5, q => tram(q, 0.16, 0.15, '#4a3623'));
  if (d === 'klenba') pres(2, q => tram(q, 0.3, 0.12, '#625b4f'));
  if (d === 'plech') pres(2, q => tram(q, 0.1, 0.18, '#3c403f'));
  if (d === 'beton') {
    pres(2.5, q => tram(q, 0.26, 0.14, '#5c5a53'));
    // potrubí pod stropem podél delší zdi
    const o = 0.28;
    for (const [x, z] of R.cells) {
      if (podelX ? z !== R.z0 : x !== R.x0) continue;
      const A: [number, number, number] = podelX ? [x, H - 0.3, z + o] : [x + o, H - 0.3, z],
        B: [number, number, number] = podelX ? [x + 1, H - 0.3, z + o] : [x + o, H - 0.3, z + 1];
      g.tube([A, B], 0.055, '#7a5040', { seg: 7 });
      g.tube(
        [A, B].map(p => (podelX ? [p[0], p[1] + 0.03, p[2] + 0.17] : [p[0] + 0.17, p[1] + 0.03, p[2]])) as [number, number, number][],
        0.035,
        '#6d706a',
        { seg: 6 }
      );
    }
  }
  if (S) {
    // strop prozradí, co je nad ním: kudy teklo, tam je hnědá mapa
    if (r.ch(S.stav === 'ok' ? 0.25 : 0.8)) {
      const [x, z] = r.pick(R.cells);
      if (!diry.has([x, z].join())) mapa(g, x + 0.5, z + 0.5, r.f(0.22, 0.46), H - 0.004, r);
    }
    // u zdí oblouček malby
    for (const [x, z] of R.cells)
      for (const [a, b] of [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0]
      ])
        if (L.edge(x, z, a, b) && !diry.has([x, z].join()))
          g.at(x + 0.5 + a * 0.405, H - 0.05, z + 0.5 + b * 0.405, g => g.box(a ? 0.08 : 1, 0.05, b ? 0.08 : 1, '#99927f', { j: 0.02 }));
  }
}
/** Skvrna od zatečení: světlý střed a tmavý okraj. */
function mapa(g: GB, x: number, z: number, R: number, y: number, r: Rng) {
  const n = 11,
    B = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2,
        q = R * r.f(0.7, 1.15);
      return [Math.cos(a) * q, Math.sin(a) * q] as const;
    });
  for (let i = 0; i < n; i++) {
    const [a, b] = [B[i], B[(i + 1) % n]];
    g.tri([x, y, z], [x + a[0], y, z + a[1]], [x + b[0], y, z + b[1]], '#8a7a58', { j: 0.02 });
    g.quad(
      [x + a[0] * 0.86, y - 0.002, z + a[1] * 0.86],
      [x + a[0], y - 0.002, z + a[1]],
      [x + b[0], y - 0.002, z + b[1]],
      [x + b[0] * 0.86, y - 0.002, z + b[1] * 0.86],
      '#6b5636',
      { j: 0.04 }
    );
  }
}
/** Žárovka na drátě: svítí tam, kde shora svítilo světlo pod stropem; jinde visí jen zhaslá. */
function svetla(g: GB, F: Floor, R: Room, r: Rng, diry: Set<string>) {
  const H = F.y + vyska(F, R),
    nad = F.lamps.filter(l => l.room === R.id && Math.abs(l.y - F.y - 2.3) < 0.01),
    zar = (x: number, z: number, c?: number) => {
      const d = H - F.y - STROP + 0.24 + r.f(0, 0.08);
      g.at(x, H - 0.03, z, g => g.box(0.09, 0.03, 0.09, '#8d8878'));
      g.tube(
        [
          [x, H, z],
          [x, H - d, z]
        ],
        0.008,
        '#2a2826',
        { seg: 4 }
      );
      g.at(x, H - d - 0.03, z, g => g.box(0.045, 0.06, 0.045, '#2f2c28'));
      g.at(x, H - d - 0.075, z, g =>
        g.sph(0.042, c === undefined ? '#8f8b80' : '#' + c.toString(16).padStart(6, '0'), { seg: 8, e: c === undefined ? 0 : 2.6 })
      );
    };
  if (nad.length) for (const l of nad) zar(l.x, l.z, l.color);
  else {
    const w = R.x1 - R.x0,
      h = R.z1 - R.z0;
    if (w < 2 && h < 2) return;
    const n = Math.max(1, Math.round(Math.max(w, h) / 5));
    for (let i = 0; i < n; i++) {
      const x = w >= h ? R.x0 + (w * (i + 0.5)) / n : (R.x0 + R.x1) / 2,
        z = w >= h ? (R.z0 + R.z1) / 2 : R.z0 + (h * (i + 0.5)) / n;
      if (F.room(Math.floor(x), Math.floor(z)) === R && !diry.has([Math.floor(x), Math.floor(z)].join())) zar(x, z);
    }
  }
}
/** Nad schody nahoru strop není: šachta vede do tmy dalšího patra. */
function sachta(G: THREE.Group, D: ProOci, T: [number, number][]) {
  const { F } = D,
    g = new GB(7),
    a = F.y + STROP,
    b = a + 1.9,
    je = (x: number, z: number) => T.some(p => p[0] === x && p[1] === z);
  for (const [x, z] of T) {
    for (const s of ['N', 'W', 'S', 'E'] as const) {
      const [p, q] = s === 'N' ? [0, -1] : s === 'S' ? [0, 1] : s === 'W' ? [-1, 0] : [1, 0];
      if (je(x + p, z + q)) continue;
      g.push();
      kZdi(g, 0, x, z, s);
      g.quad([0, a, 0], [1, a, 0], [1, b, 0], [0, b, 0], '#8a8676', { j: 0.05 }, [0.9, 0.9, 0.12, 0.12]);
      g.pop();
    }
    plocha(g, x, z, x + 1, z + 1, b, '#070706', 0);
  }
  const R = F.room(...T[0]);
  if (!R) return;
  const m = new THREE.Mesh(g.build(), D.mat[R.id]);
  m.castShadow = m.receiveShadow = true;
  G.add(m);
}
/** O kolik se střecha jurty zvedne ke kouřovému otvoru. */
const JURTA = 1.3;
/** Jurta: střecha se zvedá po tyčích ke kouřovému otvoru, kterým je vidět nebe. */
function jurta(g: GB, F: Floor, R: Room, c: string) {
  const H = F.y + STROP,
    cx = (R.x0 + R.x1) / 2,
    cz = (R.z0 + R.z1) / 2,
    rx = (R.x1 - R.x0) / 2,
    rz = (R.z1 - R.z0) / 2,
    V = JURTA,
    n = 24,
    o = 0.17,
    b = (i: number, k: number, v: number): [number, number, number] => {
      const a = (i / n) * Math.PI * 2,
        // stěny jsou do čtverce, otvor nahoře je kulatý: střecha musí sahat až do rohů
        m = k > 0.9 ? 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) : 1;
      return [cx + Math.cos(a) * rx * k * m, H + v, cz + Math.sin(a) * rz * k * m];
    };
  for (let i = 0; i < n; i++) {
    g.quad(b(i, 1.03, 0), b(i + 1, 1.03, 0), b(i + 1, o, V), b(i, o, V), c, { j: 0.05 }, [0.9, 0.9, 1.05, 1.05]);
    g.tube([b(i, 0.98, -0.02), b(i, o, V - 0.04)], 0.022, '#8a4a2c', { seg: 5 });
  }
  // čtvrtý roh, který shora stojí v řezu
  g.push()
    .t(R.x1, F.y, R.z1 - 0.62)
    .ry((-3 * Math.PI) / 4);
  stena(
    (g, x0, y0, x1, y1, z, c, sh) => g.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c, { j: 0.06 }, sh),
    g,
    'plst',
    undefined,
    0,
    0.62 * Math.SQRT2,
    0,
    2.62,
    0.02,
    rng(hash(F.lvl.id))
  );
  g.pop();
  g.tube(
    Array.from({ length: n + 1 }, (_, i) => b(i, o, V - 0.02)),
    0.05,
    '#7a3f26',
    { seg: 6 }
  );
  // v otvoru je nebe a přes něj dřevěný kříž
  for (let i = 0; i < n; i++) g.tri([cx, H + V + 0.06, cz], b(i, o, V + 0.06), b(i + 1, o, V + 0.06), '#ffffff', { e: 9, j: 0 });
  for (const i of [0, 4, 8]) g.tube([b(i, o, V), [cx, H + V + 0.03, cz], b(i + n / 2, o, V)], 0.028, '#7a3f26', { seg: 5 });
}
