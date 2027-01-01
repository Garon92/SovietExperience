// POZOR, PROZRAZUJE: Moskva. Domy, stromy a auta, jak jsou vidět shora z patra věže.
// Jsou to opravdové modely s okny, balkony a sněhem na střeše, jen bez toho, co by z té výšky nikdo nerozeznal.
import { GB } from '../render/geo';
import { Rng } from '../core/rng';
type V3 = [number, number, number];
const PI = Math.PI,
  /** výška patra */ P = 2.8,
  SKLO = '#1b242d',
  JEN = { e: -0.8, j: 0.25 };
/** Okno, které se může rozsvítit: čtyři rohy v souřadnicích domu a natočení (0 = čelo, 1 = pravý bok). */
export type Okenko = [x: number, y: number, z: number, w: number, h: number, bok: 0 | 1];
export type Druh = 'panel' | 'stalin' | 'cihla' | 'urad' | 'nizky';
export interface DumO {
  /** šířka podél X a hloubka podél Z */ w: number;
  d: number;
  pater: number;
  druh: Druh;
  barva: string;
  /** barva parapetů a balkonů */ b2: string;
}
export const BARVY_DOMU: Record<Druh, [string, string][]> = {
  panel: [
    ['#a3a59d', '#5f7d92'],
    ['#b0ab9a', '#a8763f'],
    ['#8f979b', '#d0cfc4'],
    ['#a9a18c', '#6d8a6a'],
    ['#9aa3a6', '#8a4f42']
  ],
  stalin: [
    ['#b8995f', '#d9cba6'],
    ['#a98468', '#d3c2a4'],
    ['#b5a27e', '#e0d6bb'],
    ['#9c7a5c', '#cdbb98']
  ],
  cihla: [
    ['#8d5b46', '#c9bda4'],
    ['#7d5341', '#b8ab95'],
    ['#a98d6a', '#8a5a44']
  ],
  urad: [
    ['#8a9296', '#4d5a62'],
    ['#9c9788', '#5a564c']
  ],
  nizky: [
    ['#8a8478', '#5a5247'],
    ['#7a6250', '#4e4238'],
    ['#6f7a78', '#474f50']
  ]
};
/** Jedna strana domu: stojí v rovině z = 0, střed v nule, `L` široká. */
function strana(g: GB, r: Rng, o: DumO, L: number, okno: (x: number, y: number, w: number, h: number) => void) {
  const { druh, barva, b2, pater } = o,
    H = pater * P + 1;
  if (druh === 'nizky') {
    const n = Math.max(1, Math.floor(L / 4.5));
    for (let i = 0; i < n; i++) {
      const x = -L / 2 + ((i + 0.5) * L) / n;
      g.quad([x - 1.4, 0, 0.05], [x + 1.4, 0, 0.05], [x + 1.4, 2.5, 0.05], [x - 1.4, 2.5, 0.05], r.ch(0.4) ? SKLO : b2, { j: 0.2 });
    }
    return;
  }
  const krok = druh === 'stalin' ? 2.9 : druh === 'urad' ? 2.4 : 3.1,
    n = Math.max(1, Math.floor((L - 0.8) / krok)),
    s = (L - 0.8) / n,
    ow = druh === 'stalin' ? 1.25 : druh === 'urad' ? 1.9 : 1.55,
    oh = druh === 'stalin' ? 1.85 : 1.45,
    // sloupce balkonů: v každém vchodě dva
    bal = druh === 'panel' || druh === 'cihla' ? r.pick([3, 4]) : 0,
    fb = r.int(0, 2);
  const deska = (x: number, y: number, w: number, h: number, z: number, c: string, j = 0.05) =>
    g.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], c, { j });
  if (druh === 'stalin') {
    // hladký sokl, římsa nad přízemím a pod střechou, sloupy mezi okny
    deska(0, 0, L, P + 0.7, 0.04, '#8b8272');
    g.at(0, P + 0.7, 0.16, g => g.box(L + 0.5, 0.35, 0.5, b2, { j: 0.03 }));
    g.at(0, H - 0.9, 0.24, g => g.box(L + 0.9, 0.55, 0.75, b2, { j: 0.03 }));
    for (let i = 0; i <= n; i += 2) g.at(-L / 2 + 0.4 + i * s, P + 1, 0.06, g => g.box(0.5, H - P - 1.9, 0.26, b2, { j: 0.04 }));
  }
  if (druh === 'panel') {
    // spáry mezi panely
    for (let f = 1; f < pater; f++) deska(0, 0.8 + f * P, L, 0.1, 0.03, '#5e5f59');
    for (let i = 1; i < n; i++) deska(-L / 2 + 0.4 + i * s, 0, 0.1, H, 0.03, '#66675f');
  }
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + 0.4 + (i + 0.5) * s,
      lodzie = bal && n > 4 && (i + fb) % bal === 1;
    for (let f = 0; f < pater; f++) {
      const y = 1.05 + f * P + 0.75;
      if (druh === 'urad') {
        deska(x, y - 0.2, s * 0.92, 1.75, 0.03, SKLO);
        okno(x, y - 0.2, s * 0.8, 1.6);
        continue;
      }
      if (lodzie && f) {
        // lodžie: tma za zábradlím, některé někdo zasklil
        deska(x, y - 0.75, s * 0.94, P - 0.1, 0.05, '#2b2d2e');
        g.at(x, y - 0.85, 0.5, g => g.box(s * 0.94, 1.05, 0.95, b2, { j: 0.14, ao: 0.1, top: '#8e8f8a' }));
        if (r.ch(0.35))
          g.quad(
            [x - s * 0.46, y + 0.2, 0.96],
            [x + s * 0.46, y + 0.2, 0.96],
            [x + s * 0.46, y + 1.6, 0.96],
            [x - s * 0.46, y + 1.6, 0.96],
            SKLO,
            JEN
          );
        okno(x, y + 0.3, s * 0.6, 1.15);
        continue;
      }
      if (druh === 'stalin') deska(x, y - 0.22, ow + 0.5, oh + 0.5, 0.05, b2);
      else if (druh === 'cihla') deska(x, y - 0.2, ow + 0.3, 0.2, 0.06, b2);
      g.quad(
        [x - ow / 2, y, 0.08],
        [x + ow / 2, y, 0.08],
        [x + ow / 2, y + oh, 0.08],
        [x - ow / 2, y + oh, 0.08],
        r.ch(0.09) ? '#6b5a44' : SKLO,
        JEN
      );
      // rám uprostřed okna
      deska(x + 0.12, y, 0.09, oh, 0.1, '#b5b2a6');
      okno(x, y, ow, oh);
    }
  }
  if (druh !== 'urad') {
    // vchody se stříškou
    const m = Math.max(1, Math.round(L / 20));
    for (let i = 0; i < m && L > 14; i++) {
      const x = -L / 2 + ((i + 0.5) * L) / m;
      deska(x, 0, 1.7, 2.3, 0.1, '#33291f');
      g.at(x, 2.5, 0.9, g => g.box(2.8, 0.22, 1.8, '#807d73', { j: 0.05 }));
    }
  }
}
/** Dům se středem půdorysu v nule. Kreslí se jen strany, které kamera vidí; tělo je celé, ať vrhá stín. */
export function dumek(g: GB, r: Rng, o: DumO): Okenko[] {
  const { w, d, pater, druh, barva, b2 } = o,
    H = druh === 'nizky' ? 3.4 : pater * P + 1,
    W: Okenko[] = [];
  g.box(w, H, d, barva, { j: 0.05, ao: 0.28, top: '#6b6a64' });
  g.at(0, 0, d / 2, g => strana(g, r, o, w, (x, y, a, b) => W.push([x, y + b / 2, d / 2, a, b, 0])));
  g.at(w / 2, 0, 0, g => strana(g, r, o, d, (x, y, a, b) => W.push([w / 2, y + b / 2, -x, a, b, 1])), PI / 2);
  const sikma = druh === 'stalin' ? r.ch(0.6) : druh === 'cihla' && r.ch(0.45);
  if (sikma) {
    // plechová valba
    const x = w / 2 + 0.4,
      z = d / 2 + 0.4,
      v = Math.min(w, d) * 0.24,
      k = Math.min(x, z) * 0.95,
      a: V3 = w > d ? [-x + k, H + v, 0] : [0, H + v, z - k],
      b: V3 = w > d ? [x - k, H + v, 0] : [0, H + v, -z + k],
      C = r.pick(['#5c4038', '#4a5450', '#5a5650']);
    if (w > d) {
      g.quad([-x, H, z], [x, H, z], b, a, C);
      g.quad([x, H, -z], [-x, H, -z], a, b, C);
      g.tri([x, H, z], [x, H, -z], b, C);
      g.tri([-x, H, -z], [-x, H, z], a, C);
    } else {
      g.quad([x, H, z], [x, H, -z], b, a, C);
      g.quad([-x, H, -z], [-x, H, z], a, b, C);
      g.tri([-x, H, z], [x, H, z], a, C);
      g.tri([x, H, -z], [-x, H, -z], b, C);
    }
    for (let i = r.int(2, 4); i--;)
      g.at(w > d ? r.f(-x + k, x - k) : r.f(-1.5, 1.5), H + v * 0.45, w > d ? r.f(-1.5, 1.5) : r.f(-z + k, z - k), g =>
        g.box(0.9, v * 0.55 + 1.3, 0.8, '#7a5040', { j: 0.1 })
      );
  } else {
    // plochá střecha: atika kolem dokola, budky výtahů, větráky a antény
    const t = 0.35,
      v = druh === 'nizky' ? 0.25 : 0.75;
    for (const q of [-1, 1]) {
      g.at(0, H, (q * (d - t)) / 2, g => g.box(w, v, t, b2, { j: 0.04, ao: 0.1 }));
      g.at((q * (w - t)) / 2, H, 0, g => g.box(t, v, d, b2, { j: 0.04, ao: 0.1 }));
    }
    if (druh !== 'nizky') {
      const n = Math.max(1, Math.round(Math.max(w, d) / 22));
      for (let i = 0; i < n; i++) {
        const q = -0.5 + (i + 0.5) / n;
        g.at(w > d ? q * w : 0, H, w > d ? -d * 0.12 : q * d, g => {
          g.box(3.6, 2.3, 3, barva, { j: 0.05 });
          g.at(0, 2.3, 0, g => g.box(4, 0.2, 3.4, b2, { j: 0.04 }));
        });
        for (let k = 0; k < 2; k++)
          g.at(
            (w > d ? q * w : 0) + r.f(-1, 1) * (w > d ? (w / n) * 0.35 : w * 0.3),
            H,
            r.f(-0.3, 0.3) * (w > d ? d : d / n) + (w > d ? 0 : q * d),
            g => (r.ch(0.5) ? g.box(0.8, 1.3, 0.8, '#77736a', { j: 0.1 }) : g.box(0.12, 3.2, 0.12, '#3c3e40'))
          );
      }
    }
  }
  return W;
}
/** Tovární hala se světlíky a komínem. */
export function tovarna(g: GB, r: Rng, w: number, d: number): Okenko[] {
  const C = r.pick(['#8a5a46', '#7f7a6e', '#87634c']),
    W: Okenko[] = [],
    n = Math.max(2, Math.round(d / 7));
  g.box(w, 9, d, C, { j: 0.05, ao: 0.3, top: '#5f5d57' });
  // pilové světlíky
  for (let i = 0; i < n; i++) {
    const z0 = -d / 2 + (i * d) / n,
      z1 = z0 + d / n - 0.3,
      x = w / 2 - 0.3;
    g.quad([-x, 9, z1], [x, 9, z1], [x, 11.4, z1], [-x, 11.4, z1], '#26323b', JEN);
    g.quad([x, 9, z0], [-x, 9, z0], [-x, 11.4, z1], [x, 11.4, z1], '#5a5852');
    g.tri([x, 9, z1], [x, 9, z0], [x, 11.4, z1], C);
  }
  for (let x = -w / 2 + 3; x < w / 2 - 2; x += 4.4) {
    g.quad([x - 1.4, 2.2, d / 2 + 0.05], [x + 1.4, 2.2, d / 2 + 0.05], [x + 1.4, 6.6, d / 2 + 0.05], [x - 1.4, 6.6, d / 2 + 0.05], SKLO, JEN);
    W.push([x, 4.4, d / 2, 2.8, 4.4, 0]);
  }
  for (let z = -d / 2 + 3; z < d / 2 - 2; z += 4.4)
    g.quad([w / 2 + 0.05, 2.2, z + 1.4], [w / 2 + 0.05, 2.2, z - 1.4], [w / 2 + 0.05, 6.6, z - 1.4], [w / 2 + 0.05, 6.6, z + 1.4], SKLO, JEN);
  g.at(w / 2 - 4, 0, -d / 2 - 4, g => {
    g.cyl(1.2, 2.1, 38, '#8a5b48', { seg: 10, j: 0.03 });
    for (const y of [30, 34]) g.at(0, y, 0, g => g.cyl(1.55, 1.62, 1.6, '#b9b4a8', { seg: 10 }));
  });
  g.at(-w / 2 + 5, 9, 0, g => g.box(5, 5, 6, C, { j: 0.05 }));
  return W;
}
/** Kostel s pěti báněmi: ve čtvrti ho je poznat zdaleka. */
export function kostel(g: GB, r: Rng) {
  const B = r.pick(['#3f5f7a', '#4f6b52', '#a98a4c']);
  g.box(15, 11, 15, '#c9c2b2', { j: 0.03, ao: 0.25, top: '#6a665c' });
  g.at(0, 11, 0, g => g.box(16, 0.5, 16, '#d8d2c4', { j: 0.03 }));
  for (const [x, z, k] of [
    [0, 0, 1],
    [-4.6, -4.6, 0.6],
    [4.6, -4.6, 0.6],
    [-4.6, 4.6, 0.6],
    [4.6, 4.6, 0.6]
  ])
    g.at(x, 11.5, z, g => {
      g.s(k);
      g.cyl(2.1, 2.1, 6, '#cfc8b8', { seg: 10, j: 0.03 });
      g.at(0, 6, 0, g =>
        g.lathe(
          [
            [2.2, 0],
            [3, 1.3],
            [2.7, 2.7],
            [1.1, 4.3],
            [0.12, 5.8]
          ],
          B,
          { seg: 12, j: 0.05 }
        )
      );
      g.at(0, 11.6, 0, g => {
        g.box(0.16, 2.2, 0.16, '#b99a55');
        g.at(0, 1.3, 0, g => g.box(1, 0.16, 0.16, '#b99a55'));
      });
    });
  for (const q of [0, PI / 2])
    g.at(
      0,
      0,
      0,
      g => {
        for (const x of [-4.6, 0, 4.6]) g.quad([x - 0.6, 3.5, 7.55], [x + 0.6, 3.5, 7.55], [x + 0.6, 8, 7.55], [x - 0.6, 8, 7.55], SKLO, JEN);
      },
      q
    );
}
/** Jehličnan. */
export function jehlican(g: GB) {
  g.cyl(0.14, 0.24, 1.6, '#3a2c20', { seg: 5 });
  for (let i = 0; i < 5; i++)
    g.at(0, 1.1 + i * 1.55, 0, g => g.cyl(0.14, 2 - i * 0.34, 2.3, i % 2 ? '#26342c' : '#2d3d32', { seg: 7, j: 0.16, ao: 0.4 }), i * 1.1);
}
/** Listnatý strom: v zimě holé větve, jinak koruna. */
export function listnac(g: GB, r: Rng, zima: boolean) {
  g.cyl(0.12, 0.26, zima ? 5.5 : 4, '#4b4238', { seg: 5 });
  if (!zima) {
    for (let i = 0; i < 5; i++)
      g.at(r.f(-1.1, 1.1), 3.6 + i * 0.75, r.f(-1.1, 1.1), g => g.sph(1.7 - i * 0.16, i % 2 ? '#56613a' : '#66703f', { seg: 6, j: 0.18 }));
    return;
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    g.push()
      .t(0, 2.2 + i * 0.42, 0)
      .ry(a)
      .rz(-0.75 + i * 0.04);
    g.cyl(0.02, 0.09, 3.1 - i * 0.18, '#50473d', { seg: 4 });
    g.at(0, 1.2, 0, g => g.push().rz(0.8).cyl(0.01, 0.05, 1.5, '#5a5147', { seg: 3 }).pop());
    g.pop();
  }
}
/** Auto pod sněhem, předkem do +X. */
export function auticko(g: GB, barva: string, velke = false) {
  if (velke) {
    g.at(0, 0.5, 0, g => g.box(10.5, 2.5, 2.6, barva, { j: 0.05 }));
    g.quad([-4.9, 1.7, 1.34], [4.9, 1.7, 1.34], [4.9, 2.6, 1.34], [-4.9, 2.6, 1.34], SKLO, JEN);
    g.at(0, 0, 0, g => g.box(9.4, 0.6, 2.2, '#1c1c1c'));
    return;
  }
  g.at(0, 0.28, 0, g => g.box(4.1, 0.62, 1.65, barva, { j: 0.05 }));
  g.at(-0.25, 0.9, 0, g => g.box(2.1, 0.56, 1.5, SKLO, { top: barva, j: 0.05 }));
  g.at(0, 0, 0, g => g.box(3.4, 0.4, 1.5, '#17181a'));
}
/** Co stojí v jednom bloku; souřadnice jsou středy půdorysů. */
export interface Kvartal {
  domy: { x: number; z: number; w: number; d: number; co: DumO | 'tovarna' | 'kostel' }[];
  /** kde, jak velký, 1 = jehličnan */ stromy: [number, number, number, 0 | 1][];
  /** kde, natočení, barva, 1 = autobus */ auta: [number, number, number, number, 0 | 1][];
}
export const BARVY_AUT = ['#7c3b30', '#5c6b74', '#b3a88c', '#3f5748', '#8f8f8a', '#a8873f'];
export type DruhBloku = 'obvod' | 'rady' | 'veze' | 'cihly' | 'urady' | 'tovarna' | 'kostel' | 'park' | 'garaze';
const VSECHNY: DruhBloku[] = [
  'obvod',
  'obvod',
  'obvod',
  'rady',
  'rady',
  'rady',
  'veze',
  'veze',
  'cihly',
  'cihly',
  'urady',
  'tovarna',
  'kostel',
  'park',
  'garaze'
];
/** Zaplní blok mezi ulicemi (x0, z0)–(x1, z1) domy, stromy a auty. Nic nepřečnívá a nic se nepotká. */
export function kvartal(r: Rng, x0: number, z0: number, x1: number, z1: number, druh: DruhBloku = r.pick(VSECHNY)): Kvartal {
  const K: Kvartal = { domy: [], stromy: [], auta: [] },
    W = x1 - x0,
    H = z1 - z0,
    volno = (x: number, z: number, w: number, d: number, m = 2) =>
      x - w / 2 >= x0 - 0.01 &&
      x + w / 2 <= x1 + 0.01 &&
      z - d / 2 >= z0 - 0.01 &&
      z + d / 2 <= z1 + 0.01 &&
      !K.domy.some(q => Math.abs(q.x - x) < (q.w + w) / 2 + m && Math.abs(q.z - z) < (q.d + d) / 2 + m),
    dum = (druh: Druh, x: number, z: number, w: number, d: number, pater: number) => {
      if (w < 6 || d < 6 || !volno(x, z, w, d)) return false;
      const [barva, b2] = r.pick(BARVY_DOMU[druh]);
      K.domy.push({ x, z, w, d, co: { w, d, pater, druh, barva, b2 } });
      return true;
    },
    /** domy vedle sebe podél X */ rada = (
      druh: Druh,
      z: number,
      d: number,
      pater: () => number,
      L: () => number,
      mez: () => number,
      a = x0,
      b = x1
    ) => {
      for (let x = a; ;) {
        const w = Math.min(L(), b - x);
        if (w < 10) break;
        dum(druh, x + w / 2, z, w, d, pater());
        x += w + mez();
      }
    };
  if (druh === 'obvod') {
    const p = r.pick([5, 6, 7]);
    rada(
      'stalin',
      z0 + 6,
      12,
      () => p + r.int(0, 1),
      () => r.f(18, 34),
      () => r.pick([2, 2, 6])
    );
    if (H > 40)
      rada(
        'stalin',
        z1 - 6,
        12,
        () => p,
        () => r.f(18, 34),
        () => r.pick([2, 7])
      );
    if (H > 44) for (const x of [x0 + 6, x1 - 6]) dum('stalin', x, (z0 + z1) / 2, 12, H - 32, p);
  } else if (druh === 'rady') {
    const p = r.pick([5, 9, 9, 12]);
    for (let z = z0 + 6; z <= z1 - 6; z += p > 5 ? 22 : 18)
      rada(
        'panel',
        z,
        11.5,
        () => p,
        () => r.f(30, 56),
        () => r.f(5, 9),
        x0 + r.f(0, 5)
      );
  } else if (druh === 'veze') {
    for (let i = 0; i < 9; i++) {
      const s = r.pick([16, 18, 20]);
      dum('panel', r.f(x0 + s / 2, x1 - s / 2), r.f(z0 + s / 2, z1 - s / 2), s, s, r.int(12, 18));
    }
    dum('nizky', x0 + r.f(12, W - 12), z1 - 4.5, 20, 9, 1);
  } else if (druh === 'cihly') {
    for (let z = z0 + 5.5; z <= z1 - 5.5; z += 17)
      rada(
        'cihla',
        z,
        11,
        () => r.pick([4, 5, 5]),
        () => r.f(18, 30),
        () => r.f(4, 8),
        x0 + r.f(0, 4)
      );
  } else if (druh === 'urady') {
    dum('urad', (x0 + x1) / 2, z0 + 8, Math.min(W, r.f(40, 60)), 15, r.int(10, 16));
    dum('urad', x0 + 14, z1 - 9, 26, 17, r.int(3, 5));
    dum('stalin', x1 - 12, z1 - 7, 22, 13, 6);
  } else if (druh === 'tovarna') {
    const w = Math.min(W - 2, 46),
      d = Math.min(H - 16, 26);
    if (w > 16 && d > 12) K.domy.push({ x: x0 + 1 + w / 2, z: z0 + 11 + d / 2, w, d, co: 'tovarna' });
    dum('cihla', x1 - 8, z1 - 7, 14, 12, 3);
    for (let i = 0; i < 4; i++) dum('nizky', r.f(x0 + 8, x1 - 8), r.f(z0 + 5, z1 - 5), 14, 8, 1);
  } else if (druh === 'kostel') {
    if (W > 24 && H > 24) K.domy.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: 17, d: 17, co: 'kostel' });
    dum('cihla', x0 + 11, z0 + 6, 20, 11, 3);
    dum('stalin', x1 - 12, z0 + 6, 22, 12, 5);
  } else if (druh === 'garaze') {
    for (let z = z0 + 4; z < z1 - 20; z += 13) dum('nizky', (x0 + x1) / 2, z, W - 6, 7, 1);
    rada(
      'cihla',
      z1 - 6,
      11,
      () => 5,
      () => r.f(22, 34),
      () => 6
    );
  } else dum('nizky', x0 + r.f(10, W - 10), z0 + 6, 14, 9, 1);
  // ve dvorech garáže a kůlny
  if (druh === 'obvod' || druh === 'cihly' || druh === 'rady')
    for (let i = 0; i < 4; i++) dum('nizky', r.f(x0 + 9, x1 - 9), r.f(z0 + 5, z1 - 5), r.pick([9, 14, 18]), 6, 1);
  const mimo = (x: number, z: number, m: number) => !K.domy.some(q => Math.abs(q.x - x) < q.w / 2 + m && Math.abs(q.z - z) < q.d / 2 + m),
    strom = druh === 'park' ? 46 : druh === 'kostel' ? 26 : druh === 'tovarna' ? 5 : 15;
  for (let i = 0; i < strom; i++) {
    const x = r.f(x0 + 1, x1 - 1),
      z = r.f(z0 + 1, z1 - 1);
    if (mimo(x, z, 1.9)) K.stromy.push([x, z, r.f(0.8, 1.5), r.ch(druh === 'park' ? 0.45 : 0.25) ? 1 : 0]);
  }
  for (let i = r.int(2, 6); i--;) {
    const x = r.f(x0 + 3, x1 - 3),
      z = r.f(z0 + 3, z1 - 3);
    if (mimo(x, z, 3)) K.auta.push([x, z, r.pick([0, PI / 2, PI, 0.12]), r.int(0, BARVY_AUT.length - 1), 0]);
  }
  return K;
}
/** Postaví domy bloku do `g`. `okna` dostane každé okno ve skutečných souřadnicích. */
/** Okna na severních a západních stěnách: shora vidět nejsou, z očí za jižní a východní hranou města ano. */
export function zadKvartalu(g: GB, r: Rng, K: Kvartal, sever: boolean, zapad: boolean) {
  for (const q of K.domy) {
    if (q.co === 'kostel') continue;
    const o = q.co === 'tovarna' ? null : q.co,
      { w, d } = o ?? q;
    for (const [jde, ry, sir, hl] of [
      [sever, PI, w, d],
      [zapad, -PI / 2, d, w]
    ] as const)
      if (jde)
        g.at(
          q.x,
          0,
          q.z,
          g =>
            g.at(0, 0, hl / 2, g => {
              if (o) return void strana(g, r, o, sir, () => {});
              for (let x = -sir / 2 + 3; x < sir / 2 - 2; x += 4.4)
                g.quad([x - 1.4, 2.2, 0.05], [x + 1.4, 2.2, 0.05], [x + 1.4, 6.6, 0.05], [x - 1.4, 6.6, 0.05], SKLO, JEN);
            }),
          ry
        );
  }
}
export function postavKvartal(g: GB, r: Rng, K: Kvartal, okna?: (q: Okenko, dum: number) => void) {
  K.domy.forEach((q, i) =>
    g.at(q.x, 0, q.z, g => {
      const W = q.co === 'tovarna' ? tovarna(g, r, q.w, q.d - 0.01) : q.co === 'kostel' ? (kostel(g, r), []) : dumek(g, r, q.co);
      if (okna) for (const o of W) okna([o[0] + q.x, o[1], o[2] + q.z, o[3], o[4], o[5]], i);
    })
  );
}
