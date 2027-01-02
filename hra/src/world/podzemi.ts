// POZOR, PROZRAZUJE: podzemí velkých měst zevnitř. Půdorys, zdi, voda ve stoce, trubky, světlo z šachet.
import * as THREE from 'three';
import type { Tpl, RT } from './plan';
import type { Rng } from '../core/rng';
import type { GB } from '../render/geo';
import type { Floor, Put, Room } from './interior';
import type { PO, Zar } from './zarizeni';
import type { P2 } from './level';
import { rng } from '../core/rng';
import { DRUHY_P, druhMistnosti, type DruhP } from '../data/podzemi';
import { pipe } from './props-street';
import type { Podlaha, Stena, Povrch } from './povrchy';
import { WU, wmat } from '../render/materials';

const PISMENA = 'ABCDEFGIJKLMNOPQRSTUVWYZabcdefgijklmnopqrstuvwyz';
/** Místnosti, které musí být v každém podzemí, a k nim komory. */
interface Chci {
  t: RT;
  w: [number, number];
  h: [number, number];
  /** kam se smí připojit: chodba, zatopená komora, cokoliv */ k?: 'chodba' | 'voda';
}
/** Půdorys: schody ze sklepa, chodby, tři šachty, strojovna, čerpadla a za zatopenou komorou srdce. */
export function pudorysP(d: DruhP, seed: number): Tpl {
  for (let i = 0; i < 120; i++) {
    const t = zkus(d, rng(seed + i * 7919));
    if (t) return t;
  }
  throw new Error('podzemí ' + d + ' ' + seed);
}
function zkus(d: DruhP, r: Rng): Tpl | null {
  const D = DRUHY_P[d],
    W = d === 'sul' ? 50 : 44,
    H = d === 'sul' ? 38 : 34,
    skala = !!D.skala,
    ZEM = 'X',
    M: string[][] = Array.from({ length: H }, () => Array(W).fill(ZEM)),
    map: Record<string, RT> = { '0': 'schody', X: skala ? 'skala' : 'p_zem', H: ('p_' + d) as RT },
    dvere: string[] = [],
    volne: string[] = [],
    b = D.sir;
  let n = 0;
  const volno = (x0: number, z0: number, w: number, h: number, okraj = 1, smi: string[] = []) => {
    if (x0 < 1 || z0 < 1 || x0 + w > W - 1 || z0 + h > H - 1) return false;
    for (let z = z0 - okraj; z < z0 + h + okraj; z++)
      for (let x = x0 - okraj; x < x0 + w + okraj; x++) if (M[z]?.[x] && M[z][x] !== ZEM && !smi.includes(M[z][x])) return false;
    return true;
  };
  const put = (x0: number, z0: number, w: number, h: number, c: string) => {
    for (let z = Math.max(1, z0); z < Math.min(H - 1, z0 + h); z++)
      for (let x = Math.max(1, x0); x < Math.min(W - 1, x0 + w); x++) if (M[z][x] === ZEM) M[z][x] = c;
  };
  const cara = (P: P2[]) => {
    for (let i = 1; i < P.length; i++) {
      const [a, c] = [P[i - 1], P[i]];
      put(Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.abs(a[0] - c[0]) + b, Math.abs(a[1] - c[1]) + b, 'H');
    }
  };
  if (D.tvar === 'okruh') {
    const x0 = r.int(7, 9),
      x1 = W - r.int(9, 11),
      z0 = r.int(8, 9),
      z1 = H - r.int(11, 12);
    // okruh s jedním zalomeným rohem a spojkou uprostřed
    const zx = r.int(12, 16),
      zz = z0 + r.int(4, 5);
    cara([
      [x0, zz],
      [zx, zz],
      [zx, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
      [x0, zz]
    ]);
    const m = r.int(23, 28);
    cara([
      [m, z0],
      [m, z1]
    ]);
  } else if (D.tvar === 'hreben') {
    const z = r.int(14, 17);
    cara([
      [3, z],
      [W - 6, z]
    ]);
    let s = r.ch(0.5) ? 1 : -1;
    for (let x = r.int(7, 9); x < W - 8; x += r.int(8, 10), s = -s)
      cara([
        [x, z],
        [x, z + s * r.int(7, 10)]
      ]);
  } else if (D.tvar === 'had') {
    const P: P2[] = [[3, r.int(6, 10)]];
    let dolu = r.ch(0.5);
    while (P[P.length - 1][0] < W - 10) {
      const [x, z] = P[P.length - 1],
        nx = Math.min(W - 6, x + r.int(6, 9));
      P.push([nx, z]);
      P.push([nx, Math.max(4, Math.min(H - 8, z + (dolu ? 1 : -1) * r.int(6, 11)))]);
      dolu = !dolu;
    }
    cara(P);
    // mateční štola se vrací kratší cestou
    const a = P[1],
      c = P[Math.min(P.length - 2, 5)];
    if (Math.abs(a[1] - c[1]) > 4)
      cara([
        [a[0], a[1]],
        [a[0], c[1]],
        [c[0], c[1]]
      ]);
  } else if (D.tvar === 'mriz') {
    const X = [5, 13, 21, 29, 37].map(x => x + r.int(-1, 1)),
      Z = [5, 13, 21, 28].map(z => z + r.int(-1, 1));
    for (let j = 0; j < Z.length; j++)
      for (let i = 0; i < X.length; i++) {
        // první řada a sloupec drží mřížku pohromadě, zbytek je napůl zavalený
        if (i < X.length - 1 && (j === 1 || r.ch(0.52)))
          cara([
            [X[i], Z[j]],
            [X[i + 1], Z[j]]
          ]);
        if (j < Z.length - 1 && (i === 2 || r.ch(0.52)))
          cara([
            [X[i], Z[j]],
            [X[i], Z[j + 1]]
          ]);
      }
    // co nedrží s hlavní křižovatkou, zasypat
    const D0 = new Set<string>(),
      Q: P2[] = [[X[2], Z[1]]];
    while (Q.length) {
      const [x, z] = Q.pop()!,
        k = x + ',' + z;
      if (D0.has(k) || M[z]?.[x] !== 'H') continue;
      D0.add(k);
      Q.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
    }
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (M[z][x] === 'H' && !D0.has(x + ',' + z)) M[z][x] = ZEM;
  } else {
    // růst: začíná se křižovatkou uprostřed
    const x = r.int(17, 23),
      z = r.int(13, 17);
    put(x, z, b + 3, b + 2, 'H');
  }
  /** Připojí místnost k chodbě (nebo k dané místnosti). Ve skále vede ke každé krátký krk. */
  const pripoj = (q: Chci, uz: string[]): string | null => {
    const K: { x: number; z: number; w: number; h: number; nx: number; nz: number; nw: number; nh: number; c: string; s: number }[] = [];
    // jen buňky na kraji toho, k čemu se připojuje: každou stranu zkusit s pár velikostmi
    const U0: [number, number, number, number][] = [];
    for (let z = 1; z < H - 1; z++)
      for (let x = 1; x < W - 1; x++)
        if (uz.includes(M[z][x]))
          for (const [dx, dz] of [
            [0, -1],
            [0, 1],
            [-1, 0],
            [1, 0]
          ])
            if (M[z + dz][x + dx] === ZEM) U0.push([x, z, dx, dz]);
    const U = r.shuf(U0);
    for (let pokus = 0; pokus < U.length * 4 && K.length < 14; pokus++) {
      const [x, z, dx, dz] = U[pokus % U.length],
        w = r.int(...q.w),
        h = r.int(...q.h),
        c = M[z][x];
      const krk = skala || D.tvar === 'rust' ? r.int(D.tvar === 'rust' ? 2 : 1, D.tvar === 'rust' ? 5 : 2) : 0,
        // krk dva metry široký, místnost za ním
        sx = x,
        sz = z,
        nx = dx ? (dx > 0 ? sx + 1 : sx - krk) : sx,
        nz = dz ? (dz > 0 ? sz + 1 : sz - krk) : sz,
        nw = dx ? krk : 2,
        nh = dz ? krk : 2,
        px = r.int(0, Math.max(0, w - 2)),
        pz = r.int(0, Math.max(0, h - 2)),
        X = dx ? (dx > 0 ? sx + 1 + krk : sx - krk - w) : sx - px,
        Z = dz ? (dz > 0 ? sz + 1 + krk : sz - krk - h) : sz - pz;
      // druhá buňka krku musí taky sousedit s tím, k čemu se připojuje
      if (dz ? M[z][x + 1] !== c : M[z + 1]?.[x] !== c) continue;
      if (krk) {
        if (!volno(nx, nz, nw, nh, 0)) continue;
        // po stranách krku nesmí nic být
        if (dz ? !volno(nx - 1, nz, nw + 2, nh, 0) : !volno(nx, nz - 1, nw, nh + 2, 0)) continue;
        if (!volno(X, Z, w, h, 1)) continue;
      } else {
        if (!volno(X, Z, w, h, 0)) continue;
      }
      K.push({ x: X, z: Z, w, h, nx, nz, nw, nh, c, s: r() });
    }
    const k = K.sort((a, c) => a.s - c.s)[0];
    if (!k || n >= PISMENA.length) return null;
    const L = PISMENA[n++];
    put(k.x, k.z, k.w, k.h, L);
    map[L] = q.t;
    if (skala && k.w > 4 && k.h > 3)
      for (const [a, c] of [
        [k.x, k.z],
        [k.x + k.w - 1, k.z],
        [k.x, k.z + k.h - 1],
        [k.x + k.w - 1, k.z + k.h - 1]
      ])
        if (
          r.ch(0.75) &&
          ![
            [0, 1],
            [0, -1],
            [1, 0],
            [-1, 0]
          ].some(([p, s]) => a + p >= k.nx && a + p < k.nx + k.nw && c + s >= k.nz && c + s < k.nz + k.nh)
        )
          M[c][a] = ZEM;
    if (k.nw && k.nh) {
      // krk patří k chodbě; u růstu má každý vlastní písmeno, ať v něm není vidět skrz celé podzemí
      const N = PISMENA[n++];
      if (!N) return null;
      put(k.nx, k.nz, k.nw, k.nh, N);
      map[N] = ('p_' + d) as RT;
      volne.push(k.c + N, N + L);
    } else if (q.t === 'schody') dvere.push(k.c + L);
    else dvere.push(k.c + L);
    return L;
  };
  const okoli = () => (D.tvar === 'rust' ? ['H', ...Object.keys(map).filter(q => map[q] === 'p_' + d + '2')] : ['H']);
  // schody: vždycky chodba 4×4, vstup zepředu (na jih od nich)
  let sch = false;
  for (let i = 0; i < 900 && !sch; i++) {
    const x = r.int(2, W - 7),
      z = r.int(2, H - 9);
    if (M[z + 4]?.[x + 1] !== 'H' || M[z + 4]?.[x + 2] !== 'H' || !volno(x, z, 4, 4, 0) || (skala && !volno(x - 1, z - 1, 6, 5, 0))) continue;
    for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) M[z + j][x + k] = '0';
    dvere.push('H0');
    sch = true;
  }
  if (!sch) return null;
  const kom = (D.tvar === 'rust' ? 7 : 5) + r.int(0, 1),
    velka: Pick<Chci, 'w' | 'h'> = d === 'sul' ? { w: [7, 10], h: [6, 7] } : d === 'klaster' ? { w: [3, 5], h: [3, 4] } : { w: [5, 8], h: [4, 6] };
  if (D.tvar === 'rust') for (let i = 0; i < 4; i++) if (!pripoj({ t: ('p_' + d + '2') as RT, ...velka }, okoli())) return null;
  // zatopená komora a za ní srdce: jinudy se tam nedá
  const voda = pripoj({ t: 'p_voda', w: [5, 6], h: [4, 5] }, okoli());
  if (!voda) return null;
  const sr = pripoj({ t: ('p_' + d + '3') as RT, w: [9, 11], h: [7, 8] }, [voda]);
  if (!sr) return null;
  for (const t of ['p_stroj', 'p_cerp', 'p_sachta', 'p_sachta', 'p_sachta'] as RT[])
    if (!pripoj({ t, w: t === 'p_sachta' ? [3, 3] : [5, 6], h: t === 'p_sachta' ? [3, 3] : [4, 5] }, okoli())) return null;
  let m = 0;
  for (let i = D.tvar === 'rust' ? 4 : 0; i < kom; i++) if (pripoj({ t: ('p_' + d + '2') as RT, ...velka }, okoli())) m++;
  if (m < 2) return null;
  return { rows: M.map(q => q.join('')), map, doors: dvere, volne };
}

// ——— z čeho to je ———
const PV: Record<DruhP, [Podlaha, Stena, string?]> = {
  stoky: ['cihlak', 'klenba'],
  kryt: ['beton', 'nater', '#4a6450'],
  kata: ['vapenec', 'skala'],
  klaster: ['hlina', 'skala'],
  sul: ['solna', 'skala'],
  karez: ['pisek', 'skala'],
  led: ['ledova', 'skala'],
  kolektor: ['rost', 'trubky'],
  sklepeni: ['kocky', 'goticka'],
  lazne: ['tyrkys', 'mozaika', '#2f8f8a']
};
/** Povrch místnosti v podzemí. Společné místnosti si ho berou od druhu města. */
export function povrchP(T: string, d: DruhP | undefined): Povrch | undefined {
  const k = druhMistnosti(T) || d;
  if (!k || !T.startsWith('p_')) return;
  const [p, s, c] = PV[k];
  // lampy rozsvítí až agregát: o tom rozhoduje patro, tady je jen kde a jaké
  const l = DRUHY_P[k].lampa;
  if (T === 'p_stroj') return { p: 'plech', s: s === 'skala' ? s : 'cihla', z: [0xffb060, 9, 9, 1] };
  if (T === 'p_cerp') return { p: 'plech', s: s === 'skala' ? s : 'kachle', z: [0xbfe4ff, 8, 9, 1] };
  if (T === 'p_sachta') return { p, s, c, z: [l, 4, 6, 0.5] };
  if (T.endsWith('3')) return { p: k === 'kryt' ? 'sach' : p, s, c, z: [l, 13, 14, 1] };
  return { p, s, c, z: [l, T.endsWith('2') ? 8 : 9, T.endsWith('2') ? 9 : 12, T === 'p_voda' ? 0.6 : 0.9] };
}
/** Barva skály kolem štol. */
export const skalaP = (d: DruhP | undefined) => (d ? DRUHY_P[d].skala : undefined);

// ——— co je v místnostech navíc: kreslí se rovnou do patra ———
const koho = (F: Floor) => F.b.podz!.d;
/** Střední řada chodby: stoka má uprostřed vodu, kolektor rošt. */
function stredy(R: Room): Set<string> {
  const o = new Set<string>(),
    je = new Set(R.cells.map(c => c.join()));
  for (const [x, z] of R.cells) {
    const v = je.has(x - 1 + ',' + z) && je.has(x + 1 + ',' + z),
      s = je.has(x + ',' + (z - 1)) && je.has(x + ',' + (z + 1));
    if (v && s) {
      // křižovatka nebo vnitřek: jen skutečný střed tříproudé chodby
      const v2 = je.has(x - 2 + ',' + z) || je.has(x + 2 + ',' + z),
        s2 = je.has(x + ',' + (z - 2)) || je.has(x + ',' + (z + 2));
      if (v2 || s2) o.add(x + ',' + z);
    }
  }
  return o;
}
/** Káríz je široký na dva: podél jedné stěny se jde a podél druhé teče voda. */
function strouha(R: Room): Set<string> {
  const o = new Set<string>(),
    je = new Set(R.cells.map(c => c.join()));
  for (const [x, z] of R.cells) if (je.has(x - 1 + ',' + z) && je.has(x + ',' + (z - 1)) && je.has(x - 1 + ',' + (z - 1))) o.add(x + ',' + z);
  return o;
}
/** Oblouk ve zdi, kterým kanál odtéká do tmy, a mříž, co kdysi šla zvednout. */
function oblouk(F: Floor, C: P2[], w: GB) {
  const x0 = Math.min(...C.map(c => c[0])),
    Z = C.filter(c => c[0] === x0).map(c => c[1]),
    z0 = Math.min(...Z),
    z1 = Math.max(...Z) + 1;
  if (z1 - z0 < 2 || F.lvl.edge(x0, z0, -1, 0) !== 1) return;
  const c = (z0 + z1) / 2,
    r = Math.min(1.3, (z1 - z0) / 2 - 0.12);
  // tma za obloukem: sloupce podle kružnice
  for (let i = 0; i < 14; i++) {
    const z = -r + ((i + 0.5) * 2 * r) / 14,
      h = 0.25 + Math.sqrt(r * r - z * z);
    w.at(x0 + 0.075, 0, c + z, g => g.box(0.03, h, (2 * r) / 14 + 0.004, '#07090a', { j: 0 }));
  }
  // kamenný věnec
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    w.at(x0 + 0.1, 0.25 + Math.sin(a) * (r + 0.1) - 0.13, c + Math.cos(a) * (r + 0.1), g => {
      g.push().t(0, 0.13, 0).rx(-a);
      g.t(0, -0.13, 0).box(0.14, 0.26, 0.4, i % 2 ? '#6e6a5e' : '#7d796c', { j: 0.12 });
      g.pop();
    });
  }
  for (const s of [-1, 1]) w.at(x0 + 0.1, 0, c + s * (r + 0.1), g => g.box(0.14, 0.26, 0.26, '#6a665a', { j: 0.12 }));
  // mříž
  for (let i = 1; i < 6; i++) {
    const z = -r + (i * 2 * r) / 6,
      h = 0.25 + Math.sqrt(r * r - z * z);
    w.at(x0 + 0.13, 0.32, c + z, g => g.box(0.035, h - 0.3, 0.035, '#3d2f26', { j: 0.1 }));
  }
}
export function kresliP(F: Floor, G: (id: number) => { g: GB; w: GB }) {
  const d = koho(F),
    L = F.lvl,
    r = rng(F.b.id * 131 + 7);
  for (const R of F.rooms) {
    const T = R.type as string;
    if (!T.startsWith('p_') || T === 'p_zem') continue;
    const { g, w } = G(R.id),
      chodba = T === 'p_' + d;
    g.push().t(0, F.y, 0);
    w.push().t(0, F.y, 0);
    const kan = T === 'p_stoky3' ? KANAL.get(F) : undefined,
      S = kan
        ? new Set(kan.map(c => c.join()))
        : chodba && (d === 'stoky' || d === 'kolektor')
          ? stredy(R)
          : chodba && d === 'karez'
            ? strouha(R)
            : new Set<string>();
    if (kan) oblouk(F, kan, w);
    for (const [x, z] of R.cells) {
      const zdN = L.edge(x, z, 0, -1) === 1 || skalaZa(F, x, z - 1),
        zdW = L.edge(x, z, -1, 0) === 1 || skalaZa(F, x - 1, z);
      // stoka: obruba podél vody
      if (S.has(x + ',' + z) && (d === 'stoky' || d === 'karez'))
        for (const [a, c, sir, hl, px, pz] of [
          [0, -1, 1, 0.14, 0.5, 0.06],
          [0, 1, 1, 0.14, 0.5, 0.94],
          [-1, 0, 0.14, 1, 0.06, 0.5],
          [1, 0, 0.14, 1, 0.94, 0.5]
        ])
          if (!S.has(x + a + ',' + (z + c)))
            g.at(x + px, 0, z + pz, g =>
              g.box(sir, 0.09, hl, d === 'karez' ? '#8a6c48' : '#5d5a50', { top: d === 'karez' ? '#a78558' : '#75726a', j: 0.1 })
            );
      if (S.has(x + ',' + z) && d === 'kolektor') {
        // roury jdou ke každému sousedovi; kde se vedení větví nebo láme, kryje spoj litinová skříň
        const je = (a: number, b: number) => S.has(x + a + ',' + (z + b)),
          [zap, vych, sev, jih] = [je(-1, 0), je(1, 0), je(0, -1), je(0, 1)],
          vod = zap || vych,
          svi = sev || jih,
          kus = (a: [number, number], b: [number, number]) =>
            pipe(
              g,
              [
                [x + a[0], 0.09, z + a[1]],
                [x + b[0], 0.09, z + b[1]]
              ],
              0.085,
              '#6e5a48',
              { seg: 6 }
            );
        for (const q of [0.3, 0.7]) {
          if (vod || !svi) kus([zap || !svi ? 0 : 0.5, q], [vych || !svi ? 1 : 0.5, q]);
          if (svi) kus([q, sev || !vod ? 0 : 0.5], [q, jih || !vod ? 1 : 0.5]);
        }
        if (vod && svi)
          g.at(x + 0.5, 0, z + 0.5, g => {
            g.box(0.78, 0.24, 0.78, '#4c4438', { top: '#5f5546', j: 0.06 });
            for (const [a, b] of [
              [-0.3, -0.3],
              [0.3, -0.3],
              [-0.3, 0.3],
              [0.3, 0.3]
            ])
              g.at(a, 0.24, b, g => g.cyl(0.035, 0.035, 0.02, '#8a7a5c', { seg: 6 }));
          });
      }
      // led a sůl: rampouchy a krystaly u zdi
      if ((d === 'led' || d === 'sul') && (zdN || zdW) && r.ch(d === 'led' ? 0.3 : 0.2)) {
        const cx = x + (zdW ? 0.16 : r.f(0.2, 0.8)),
          cz = z + (zdN ? 0.16 : r.f(0.2, 0.8)),
          k = r.int(3, 5);
        for (let i = 0; i < k; i++) {
          const a = r.f(0, 6.28),
            h = r.f(0.14, d === 'led' ? 0.7 : 0.42),
            q = r.f(0.03, 0.08),
            c = d === 'led' ? r.pick(['#a9cfe2', '#8bb8d0', '#c4e2ee']) : r.pick(['#e6d6cf', '#d9b9b2', '#efe6de']);
          g.at(cx + Math.cos(a) * 0.14, 0, cz + Math.sin(a) * 0.14, g => {
            g.push().rx(r.f(-0.35, 0.35)).rz(r.f(-0.35, 0.35));
            g.cyl(0.004, q, h, c, { seg: 5, e: -0.75, j: 0.08 } as any);
            g.pop();
          });
        }
      }
      // rampouchy nebo krápníky od stropu, jen na zadní zdi, ať nezakrývají cestu
      if ((d === 'led' || d === 'kata' || d === 'stoky') && zdN && r.ch(d === 'led' ? 0.5 : 0.16))
        for (let i = 0; i < 3; i++) {
          const h = r.f(0.2, d === 'led' ? 0.8 : 0.34),
            X = x + r.f(0.1, 0.9);
          w.at(X, 2.5 - h, z + 0.2, w =>
            w.cyl(0.05, 0.004, h, d === 'led' ? '#b5d8e8' : '#8f8468', { seg: 5, e: d === 'led' ? -0.8 : -0.1, j: 0.06 } as any)
          );
        }
    }
    if (T === 'p_voda' && !F.o.pz?.vo) {
      // čára na zdi, kam až voda sahá
      for (const [x, z] of R.cells) {
        if (L.edge(x, z, 0, -1) === 1)
          w.quad([x, 0.44, z + 0.075], [x + 1, 0.44, z + 0.075], [x + 1, 0.5, z + 0.075], [x, 0.5, z + 0.075], '#1d2a24');
        if (L.edge(x, z, -1, 0) === 1)
          w.quad([x + 0.075, 0.44, z + 1], [x + 0.075, 0.44, z], [x + 0.075, 0.5, z], [x + 0.075, 0.5, z + 1], '#1d2a24');
      }
    }
    g.pop();
    w.pop();
  }
}
const skalaZa = (F: Floor, x: number, z: number) => F.room(x, z)?.type === 'skala';

// ——— voda ———
/** Černá voda: pomalu tece, lesknou se na ní lampy a po vlnkách běží slabé světlo. */
const VODA = `{ vec2 q=vWp.xz; float a=texture2D(uNoise,q*vec2(.13,.19)+vec2(uTime*.021,-uTime*.013)).r, b=texture2D(uNoise,q*vec2(.11,.08)-vec2(uTime*.017,uTime*.01)).g;
 float v=smoothstep(.42,.66,a*.6+b*.4), w=sin(q.x*5.3+a*7.+uTime*1.1)*.5+sin(q.y*6.7-b*8.+uTime*.8)*.35+sin((q.x+q.y)*11.+(a+b)*9.-uTime*1.7)*.15; diffuseColor.rgb*=mix(.7,1.6,v)+.9*smoothstep(.6,.95,w*.5+.5); gGl=max(gGl,.5); /* pod zemí se nemá odrážet žádná obloha, jen lampy */ gOb=.22; gMo=0.; gH+=w*.004+(a+b)*.012; }`;
export function vodaMesh(cells: P2[], y: number, barva: string, o: { u?: { uDim: { value: number }; uCutY: { value: number } } } = {}): THREE.Mesh {
  const c = new THREE.Color(barva),
    P: number[] = [],
    N: number[] = [],
    C: number[] = [],
    E: number[] = [];
  for (const [x, z] of cells) {
    P.push(x, y, z + 1, x + 1, y, z + 1, x + 1, y, z, x, y, z + 1, x + 1, y, z, x, y, z);
    for (let i = 0; i < 6; i++) {
      N.push(0, 1, 0);
      C.push(c.r, c.g, c.b);
      E.push(0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('emi', new THREE.Float32BufferAttribute(E, 1));
  const m = wmat({ grunge: 0, key: 'podvoda', frag: VODA });
  if (o.u) {
    m.u.uDim = o.u.uDim;
    m.u.uCutY = o.u.uCutY;
  }
  const q = new THREE.Mesh(g, m);
  q.receiveShadow = true;
  return q;
}
// ——— světlo ze šachty ———
/** Sloup denního světla pod poklopem: nahoře jasný, dole se rozplyne; v zimě jím padá sníh. */
export function sloupSvetla(x: number, z: number, y: number, barva: number, s = 1, sir = 1): THREE.Mesh {
  const g = new THREE.CylinderGeometry(0.42 * sir, 1.05 * sir, 3.4, 20, 1, true);
  g.translate(x, y + 1.7, z);
  const m = new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(barva) }, s: { value: s }, y0: { value: y }, t: WU.uTime, n: WU.uNoise },
    vertexShader:
      'varying vec3 p; varying vec3 v; varying vec3 q; void main(){ p=position; q=normal; vec4 w=modelViewMatrix*vec4(position,1.); v=normalMatrix*normal; gl_Position=projectionMatrix*w; }',
    fragmentShader:
      'uniform vec3 c; uniform float s,y0,t; uniform sampler2D n; varying vec3 p; varying vec3 v; varying vec3 q; void main(){ float h=(p.y-y0)/3.4; float o=pow(abs(normalize(v).z),2.2); float k=texture2D(n,vec2(atan(q.x,q.z)*.32,p.y*.16-t*.03)).r; float a=o*(.10+.42*h*h)*(.55+.9*k)*s*smoothstep(0.,.12,h); gl_FragColor=vec4(c*a,1.); }',
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });
  const o = new THREE.Mesh(g, m);
  o.renderOrder = 4;
  return o;
}
/** Co stojí v místnostech. Důležité věci mají přesné místo, ostatní si ho najdou. */
type Fn = (z: Zar, d: DruhP) => void;
const CHODBA: Record<DruhP, Fn> = {
  stoky({ N, m, P }) {
    N('p_vpust', 3, { walls: 'NW' });
    N('p_lampa', 3, { walls: 'NW' });
    m(0.6, () => P('sut'));
    m(0.5, () => P('bedna', { walls: 'NW' }));
  },
  kryt({ N, P, m }) {
    N('p_trubky', 3, { walls: 'NW' });
    N('p_masky', 2, { walls: 'NW' });
    P('nastenka', { walls: 'NW' });
    m(0.6, () => P('sudy_voda', { walls: 'NWSE' }));
  },
  kata({ N, P, m }) {
    N('p_stojka', 6, { walls: 'NW' });
    N('p_lampa', 2, { walls: 'NW' });
    N('sut', 2);
    m(0.6, () => P('uhelny_vozik'));
  },
  klaster({ N }) {
    N('p_nika', 3, { walls: 'NW' });
  },
  sul({ N, P, m }) {
    N('p_krystaly', 3, { walls: 'NWSE' });
    N('p_stojka', 3, { walls: 'NW' });
    m(0.5, () => P('uhelny_vozik'));
  },
  karez({ N, P, m }) {
    N('dzbany', 2, { walls: 'NW' });
    N('p_nika', 3, { walls: 'NW' });
    m(0.4, () => P('krabice'));
  },
  led({ N, P, m }) {
    N('p_ledkus', 4, { walls: 'NWSE' });
    N('p_lampa', 3, { walls: 'NW' });
    m(0.5, () => P('uhelny_vozik'));
  },
  kolektor({ N, P, m }) {
    N('p_trubky', 6, { walls: 'NW' });
    N('p_ventil', 3, { walls: 'NW' });
    m(0.5, () => P('krabice'));
  },
  sklepeni({ N, P }) {
    N('p_lampa', 1, { walls: 'NW' });
    P('p_nika', { walls: 'NW' });
  },
  lazne({ N }) {
    N('p_nika', 1, { walls: 'NW' });
    N('dzbany', 1, { walls: 'NW' });
  }
};
const KOMORA: Record<DruhP, Fn> = {
  stoky({ P, N, m, r, F }) {
    P('p_stavidlo', { walls: 'NW', on: !!F.o.pz?.vo });
    P(r.pick(['palanda', 'ponk', 'police_kompoty']), { walls: 'NW' });
    P('barel', { mid: true, on: true });
    N('bedna', 2);
    m(0.5, () => P('kufr'));
    m(0.5, () => P('p_houby', { walls: 'NW' }));
    P('sut');
  },
  kryt({ M, N, P, m }) {
    P('p_pumpa', { walls: 'NW' });
    M('palanda_voj', 3, 2, { okraj: 1, n: 6, sance: 0.8 }) || N('palanda_voj', 3);
    N('p_masky', 1, { walls: 'NW' });
    P('lekar', { walls: 'NW' });
    m(0.6, () => P('bedna'));
    m(0.5, () => P('p_vzduch', { walls: 'NW' }));
  },
  kata({ P, N, m }) {
    N('p_kvadry', 2);
    P('bedna');
    m(0.6, () => P('kufr'));
    m(0.5, () => P('lucerna', { on: true }));
    m(0.5, () => P('sudy_vino', { walls: 'NW' }));
  },
  klaster({ P, m }) {
    P('p_luzko_kamen', { walls: 'NW' }) || P('p_luzko_kamen');
    P('p_nika', { walls: 'NW' });
    m(0.5, () => P('truhla_malovana'));
    m(0.4, () => P('knihovna', { walls: 'NW' }));
  },
  sul({ N, P, m }) {
    N('p_krystaly', 4, { walls: 'NWSE' });
    P('p_solsocha', { mid: true });
    N('bedna', 2);
    m(0.5, () => P('vrtacka'));
    m(0.6, () => P('lucerna', { on: true }));
  },
  karez({ N, P, m }) {
    // podle čeho se tu žilo, má místo první; džbány se vejdou všude
    P('truhla_malovana', { walls: 'NW' }) || P('truhla_malovana');
    m(0.6, () => P('lehatko_jurta', { walls: 'NW' }) || P('lehatko_jurta'));
    N('dzbany', 2, { walls: 'NW' });
    m(0.6, () => P('ohniste', { mid: true, on: true }));
    P('krabice');
  },
  led({ N, P, m }) {
    m(0.4, () => P('sane_naklad'));
    N('p_maso', 2, { walls: 'NW' });
    N('ledove_bloky', 2);
    N('bedna', 2);
  },
  kolektor({ N, P, m, r }) {
    // žluté kolo: obtok, kterým voda odteče i bez čerpadla
    N('p_ventil', 2, { walls: 'NW', on: true });
    N('p_trubky', 2, { walls: 'NW' });
    P(r.pick(['palanda', 'pohovka']), { walls: 'NW' });
    P('bedna');
    m(0.5, () => P('p_houby', { walls: 'NW' }));
    m(0.5, () => P('rozvadec', { walls: 'NW' }));
  },
  sklepeni({ N, P, m }) {
    P('p_sudvelky', { walls: 'NW' }) || P('p_sudvelky');
    m(0.6, () => P('truhla_malovana', { walls: 'NW' }) || P('truhla_malovana'));
    N('sudy_vino', 2, { walls: 'NW' });
    P('bedna');
    m(0.6, () => P('p_lampa', { walls: 'NW' }));
  },
  lazne({ P, N, m, F }) {
    P('p_bazenek', { mid: true, on: !!F.o.pz?.sr });
    N('dzbany', 1, { walls: 'NW' });
    P('p_lehatko_kamen', { walls: 'NW' });
    m(0.6, () => P('skrin', { walls: 'NW' }));
  }
};
/** Kanál v podzemním přístavu: voda od lodí až pod oblouk ve zdi. */
const KANAL = new WeakMap<Floor, P2[]>();
function kanal(F: Floor, R: Room): Put | null {
  const L = F.lvl,
    mx = Math.round((R.x0 + R.x1) / 2 - 2.5);
  for (const y of [R.z0, R.z0 + 1])
    for (const x of [mx, mx + 1, mx - 1])
      for (const s of ['WE', 'W', 'E']) {
        const C = R.cells.filter(
            ([a, b]) =>
              b <= y + 2 &&
              !(b >= y && a >= x && a < x + 5) &&
              (b < y ? s === 'WE' || (s === 'W' ? a < x + 5 : a >= x) : a < x ? s.includes('W') : s.includes('E'))
          ),
          I = C.map(([a, b]) => L.i(a, b));
        // voda vede ke zdi a nezatopí dveře
        if (!C.some(([a, b]) => b === y && (a < x ? L.edge(a, b, -1, 0) : L.edge(a, b, 1, 0)) === 1)) continue;
        if (I.some(i => L.solid[i] || F.keep.has(i))) continue;
        for (const i of I) L.solid[i] = L.low[i] = 1;
        const p = F.conn(R, []) && F.polozka(R, 'ps_stoky', x, y, 0, { on: !!F.o.pz?.sr });
        if (p) {
          for (let b = 0; b < 3; b++) for (let a = 0; a < 5; a++) C.push([x + a, y + b]);
          KANAL.set(F, C);
          return p;
        }
        for (const i of I) L.solid[i] = L.low[i] = 0;
      }
  return null;
}
/** Zařídí místnost podzemí. Vrací pravdu, když ji zná. */
export function zaridP(z: Zar): boolean {
  const { F, R } = z,
    // nástěnné lampy visí na stejném drátu jako stropní: rozsvítí se, až když běží agregát
    sviti = (k: string, o: PO = {}) => (k === 'p_lampa' ? { ...o, on: !!F.o.pz?.sv } : o),
    P: Zar['P'] = (k, o) => z.P(k, sviti(k, o)),
    N: Zar['N'] = (k, n, o) => z.N(k, n, sviti(k, o)),
    d = koho(F),
    T = R.type as string,
    B = (F.body ||= {}),
    L = F.lvl,
    pz = F.o.pz,
    /** co je důležité, musí stát: přednostně ke zdi, jinak kdekoliv */ musi = (k: string, id: string, walls = 'NW') => {
      const p = P(k, { walls }) || P(k) || P(k, { mid: true });
      if (p) B[id] = [p.x, p.z, p.ry];
      return p;
    };
  if (T === 'p_zem') return true;
  if (T === 'p_sachta') {
    const i = F.rooms.filter(q => q.type === R.type && q.id < R.id).length;
    musi('p_zebrik', 'z' + i);
    return true;
  }
  if (T === 'p_stroj') {
    const p = musi('p_agregat', 'stroj');
    if (p) p.on = !!pz?.sv;
    P('ponk', { walls: 'NW' }) || P('ponk');
    P('rozvadec', { walls: 'NW', on: !!pz?.sv });
    N('sudy_nafty', 1);
    P('bedna');
    return true;
  }
  if (T === 'p_cerp') {
    const p = musi('p_cerpadlo', 'cerp');
    if (p) p.on = !!pz?.vo;
    P('regal_dily', { walls: 'NW' }) || P('regal_dily');
    N('p_trubky', 2, { walls: 'NW' });
    P('p_ventil', { walls: 'NW' });
    return true;
  }
  if (T === 'p_voda') {
    if (!pz?.vo)
      for (const [x, y] of R.cells) {
        const i = L.i(x, y);
        L.solid[i] = L.low[i] = 1;
      }
    else {
      N('bedna', 2);
      P('truhla_malovana', { walls: 'NW' });
      P('sut');
    }
    return true;
  }
  if (T === 'p_' + d + '3') {
    const x = Math.round((R.x0 + R.x1) / 2 - 2.5),
      y = R.z0 + (d === 'karez' || d === 'lazne' ? 2 : 1);
    const p = (d === 'stoky' && kanal(F, R)) || F.polozka(R, 'ps_' + d, x, y, 0, { on: !!pz?.sr }, true) || P('ps_' + d, { mid: true });
    if (p) B.srdce = [p.x, p.z, p.ry];
    if (d === 'klaster' || d === 'sklepeni' || d === 'karez') N('p_nika', 2, { walls: 'NW' });
    if (d === 'kryt' || d === 'kolektor') N('p_trubky', 2, { walls: 'NW' });
    if (d === 'led') N('p_ledkus', 3);
    if (d === 'sul') N('p_krystaly', 4);
    if (d === 'stoky') N('p_lampa', 2, { walls: 'NW' });
    if (d === 'lazne') N('p_lehatko_kamen', 2, { walls: 'NW' });
    N('kufr', 1);
    N('truhla_malovana', 1, { walls: 'NW' });
    return true;
  }
  if (T === 'p_' + d) {
    // krk k místnosti je krátký, ten zůstane prázdný
    if (R.cells.length > 14) CHODBA[d]({ ...z, P, N }, d);
    return true;
  }
  if (T === 'p_' + d + '2') {
    KOMORA[d]({ ...z, P, N }, d);
    return true;
  }
  return false;
}
/** Buňky vody ve stoce (tece pořád) a v zatopené komoře (dokud ji hráč neodčerpá). */
export function vodyP(F: Floor): { tece: { R: Room; c: P2[] }[]; stoji: { R: Room; c: P2[] }[] } {
  const d = koho(F),
    tece: { R: Room; c: P2[] }[] = [],
    stoji: { R: Room; c: P2[] }[] = [];
  for (const R of F.rooms) {
    if (R.type === 'p_voda') stoji.push({ R, c: R.cells });
    else if (((R.type as string) === 'p_stoky' || (R.type as string) === 'p_karez') && R.cells.length > 14) {
      const S = [...(d === 'karez' ? strouha(R) : stredy(R))].map(q => q.split(',').map(Number) as P2);
      if (S.length) tece.push({ R, c: S });
    } else if ((R.type as string) === 'p_stoky3' && KANAL.has(F)) tece.push({ R, c: KANAL.get(F)! });
  }
  return { tece, stoji };
}
