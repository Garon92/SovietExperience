// Pokrývky hlavy, které hráč opravdu nosí. Každá je postavená podle svého obrázku v batohu, ať ji na postavě hned pozná:
// ušanka má zvednuté klapky a hvězdu, tankistická kukla podélné válce a sluchátka, papacha kudrlinky a červené dno.
// Úroveň mění látku, kování a hvězdu, ne tvar. Stejně jako actors2.ts se připojuje jen přes actors.ts a hodnoty čte za běhu.
import * as THREE from 'three';
import { lerp } from '../core/rng';
import { SB, V3, ss, n3, f3, lin, mixc, mul, tone, dark, curve, tab, stupBarva, LATKY, HC, HEA, CHE } from './actors';
import { dynko, podbradek, type Hlava } from './actors2';

type V = THREE.Vector3;
type RGB = [number, number, number];
const { PI, sin, cos, abs, min, max, sqrt } = Math;
/** Kov na lemech a přezkách podle úrovně: obyčejný šedne, dovoz se leskne, nejlepší kus je zlatý. */
export const kovStupne = (q: number) => (q > 3 ? '#e0aa3c' : q > 2 ? '#c9ccd2' : q > 1 ? '#a9a99c' : '#7f7c70');
/** Kožešina: tmavý podklad a světlejší konce chlupů. */
const srst = (c: string, k = 2.1) => {
  const a = mul(lin(c), 0.62),
    b = mul(lin(c), k);
  return (p: V): RGB => mixc(a, b, ss(0.36, 0.72, f3(p.x * 74, p.y * 58, p.z * 74)));
};
/** Pěticípá hvězda na čele: x, y, z od středu hlavy, sklon dozadu. */
function hvezda(o: Hlava, x: number, y: number, z: number, sklon: number, r: number, c: string, lem: string) {
  const { g } = o,
    kus = (r: number, d: number, c: string) => {
      for (let i = 0; i < 5; i++) {
        const b = (k: number, R: number): [number, number, number] => {
          const a = PI / 2 + ((i * 2 + k) * PI) / 5;
          return [cos(a) * R, sin(a) * R, d];
        };
        g.quad([0, 0, d + r * 0.24], b(-1, r * 0.42), b(0, r), b(1, r * 0.42), c, { ao: 0 } as any);
      }
    };
  g.push()
    .t(HC.x + x, HC.y + y, HC.z + z)
    .rx(-sklon);
  g.part(
    LATKY.ME,
    HEA,
    () => {
      kus(r * 1.28, 0, lem);
      kus(r, r * 0.12, c);
    },
    0.95
  );
  g.pop();
}
/** Tenký lem kolem hlavy ve výšce y. */
function lem(o: Hlava, y: (a: number) => number, rx: number, rz: number, r: number, c: string, m: number, zs = -0.006) {
  o.g.rope(
    (v, q) => {
      const a = (v - 0.5) * 2 * PI;
      o.at(sin(a) * rx, y(a), zs + cos(a) * rz, q);
    },
    () => [r, r],
    o.ro,
    { nu: 5, nv: o.D(20), m, w: HEA, k: m === LATKY.ME ? 0.95 : 0, c }
  );
}
/** Motoristické brýle posunuté na čelo: kožené lůžko, dvě skla těsně u sebe a řemínek dokola. */
function bryleNaCele(o: Hlava, y: number, rx: number, rz: number, sklon: number, kov: string) {
  const { g, D, at, ro } = o,
    { LE, ME, GL } = LATKY,
    w = HEA;
  g.rope(
    (v, q) => {
      const a = (v - 0.5) * 2 * PI;
      at(sin(a) * (rx + 0.002), y - 0.016 * (1 - cos(a)) * 0.5, -0.006 + cos(a) * (rz + 0.002), q);
    },
    () => [0.0035, 0.0095],
    ro,
    { nu: 4, nv: D(20), m: LE, w, c: tone('#2e2119', 0.14, 26) }
  );
  for (const s of [-1, 1]) {
    const a = s * 0.3,
      X = HC.x + s * 0.0335,
      Y = HC.y + y + 0.003,
      Z = HC.z - 0.006 + rz * 0.955;
    g.push()
      .t(X, Y, Z)
      .ry(a)
      .rx(PI / 2 - sklon);
    g.part(LE, w, g =>
      g.lathe(
        [
          [0.034, -0.012],
          [0.0345, 0.004],
          [0.029, 0.009]
        ],
        '#3a2a1e',
        { seg: D(9), ao: 0 }
      )
    );
    g.part(
      ME,
      w,
      g =>
        g.lathe(
          [
            [0.0285, 0.004],
            [0.0295, 0.013],
            [0.0245, 0.0155]
          ],
          kov,
          { seg: D(9), ao: 0 },
          false
        ),
      0.95
    );
    g.pop();
    const c = cos(sklon),
      e = sin(sklon);
    g.surf(
      (u, v, q) => {
        const t = u * 2 * PI,
          r = (1 - v) * 0.025,
          x = cos(t) * r,
          yy = sin(t) * r,
          h = 0.0135 + 0.004 * v;
        // sklo leží ve stejné rovině jako obruba: nakloněné dozadu a pootočené do strany
        const zz = h * c - yy * e,
          y2 = yy * c + h * e;
        q.set(X + x * cos(a) + zz * sin(a), Y + y2, Z - x * sin(a) + zz * cos(a));
      },
      { nu: D(10), nv: 2, m: GL, w, c: '#27343a', uv: (p, u, v) => [cos(u * 2 * PI) * (1 - v), sin(u * 2 * PI) * (1 - v)] }
    );
  }
}

function usanka(o: Hlava) {
  const { g, S, D, at, ro, hc } = o,
    { WO, LE, FU } = LATKY,
    w = HEA,
    q = S.stup?.hlava ?? -1,
    /** cizí lidé je někdy nosí spuštěné */ dolu = q < 0 && S.v === 2,
    dno = q < 0 ? dark(hc, 0.72) : stupBarva('#4c3d2e', q),
    c = srst(hc);
  dynko(
    o,
    [
      [0.055, 0.09, 0.111],
      [0.122, 0.095, 0.115],
      [0.16, 0.086, 0.104],
      [0.179, 0.062, 0.074],
      [0.186, 0.03, 0.036],
      [0.187, 0, 0]
    ],
    D(16),
    5,
    q > 3 || S.v === 1 ? LE : WO,
    tone(dno, 0.14, 14, (p, u) => (abs(sin(u * 2 * PI)) < 0.1 || abs(cos(u * 2 * PI)) < 0.08 ? 0.6 : 1))
  );
  /** Kožešinový díl mezi úhly a0 a a1: výška středu, půlka výšky a tloušťka. */
  const dil = (a0: number, a1: number, y: number, h: number, rx: number, rz: number, th: number, n: number) => {
    const P = (v: number, q: V) => {
      const a = lerp(a0, a1, v);
      return at(sin(a) * rx, y, -0.006 + cos(a) * rz, q);
    };
    g.rope(
      P,
      v => {
        const e = sqrt(max(0, 1 - Math.pow(abs(v * 2 - 1), 9)));
        return [th * (0.35 + 0.65 * e) * (e ? 1 : 0.2), h * (0.72 + 0.28 * e)];
      },
      ro,
      { nu: D(9), nv: D(n), m: FU, w, c, sw: true, n: 0.34 }
    );
    const T = V3();
    g.tufts(
      D(n * 3),
      (i, p, d) => {
        P(0.04 + g.r() * 0.92, p);
        ro(0, p, T);
        T.normalize();
        d.set(g.r() - 0.5, g.r() - 0.62, g.r() - 0.5).addScaledVector(T, 0.85);
        p.addScaledVector(T, th * 0.72);
        p.y += (g.r() - 0.5) * h * 1.7;
      },
      0.015,
      0.0075,
      '#' + new THREE.Color(hc).multiplyScalar(1.45).getHexString(),
      w
    );
  };
  dil(-0.76, 0.76, 0.105, 0.05, 0.111, 0.131, 0.021, 9);
  dil(2.28, 2 * PI - 2.28, 0.074, 0.044, 0.1, 0.12, 0.02, 9);
  for (const s of [-1, 1])
    if (!dolu) dil(s * 0.84, s * 2.22, 0.106, 0.054, 0.114, 0.124, 0.02, 8);
    else {
      dil(s * 0.84, s * 2.22, 0.082, 0.032, 0.103, 0.12, 0.02, 8);
      const F = curve([
        [HC.x + s * 0.1, HC.y + 0.07, HC.z - 0.014],
        [HC.x + s * 0.107, HC.y + 0.02, HC.z - 0.012],
        [HC.x + s * 0.106, HC.y - 0.045, HC.z - 0.006],
        [HC.x + s * 0.096, HC.y - 0.112, HC.z + 0.004]
      ]);
      g.rope(
        F,
        v => {
          const e = v > 0.78 ? sqrt(max(0, 1 - Math.pow((v - 0.78) / 0.225, 2))) : 1;
          return [0.0215 * e, lerp(0.056, 0.049, v) * e];
        },
        (v, p, q) => q.set(s, 0, 0),
        { nu: D(8), nv: D(7), m: FU, w, c, n: 0.36 }
      );
    }
  if (!dolu) {
    // tkanice svázaná nahoře
    const tk = '#241b14';
    for (const s of [-1, 1]) {
      g.rope(
        curve([
          [HC.x + s * 0.112, HC.y + 0.158, HC.z],
          [HC.x + s * 0.062, HC.y + 0.189, HC.z + 0.003],
          [HC.x, HC.y + 0.197, HC.z + 0.004]
        ]),
        () => [0.0028, 0.0058],
        (v, p, q) => q.set(p.x * 0.4, 1, 0),
        { nu: 4, nv: 5, m: WO, w, c: tk }
      );
      g.rope(
        curve([
          [HC.x, HC.y + 0.197, HC.z + 0.004],
          [HC.x + s * 0.026, HC.y + 0.208, HC.z + 0.022],
          [HC.x + s * 0.034, HC.y + 0.197, HC.z + 0.036],
          [HC.x + s * 0.008, HC.y + 0.194, HC.z + 0.012]
        ]),
        () => [0.0028, 0.0052],
        (v, p, q) => q.set(0, 1, 0.2),
        { nu: 4, nv: 7, m: WO, w, c: tk }
      );
    }
  }
  if (S.v !== 2 || q >= 0) hvezda(o, 0, 0.107, 0.146, 0.05, 0.0175, q > 3 ? '#f0bc4a' : '#c2261c', q > 2 ? kovStupne(q) : '#d2a04a');
}
function helma(o: Hlava) {
  const { g, S, D, at, hc } = o,
    { ME, PL } = LATKY,
    w = HEA,
    q = S.stup?.hlava ?? -1,
    R = [
      [0.024, 0.129, 0.148],
      [0.033, 0.13, 0.149],
      [0.062, 0.119, 0.138],
      [0.1, 0.108, 0.126],
      [0.138, 0.085, 0.101],
      [0.163, 0.049, 0.058],
      [0.171, 0, 0]
    ],
    f = tone(hc, q > 1 ? 0.08 : 0.2, 12),
    rez = lin('#6e3a1e'),
    vlna = (a: number) => 0.024 + 0.014 * cos(a);
  g.surf(
    (u, v, q) => {
      const a = (u - 0.5) * 2 * PI,
        y = tab(R, v, 0);
      at(sin(a) * tab(R, v, 1), y + (y < 0.05 ? 0.014 * cos(a) : 0), -0.008 + cos(a) * tab(R, v, 2), q);
    },
    {
      nu: D(18),
      nv: D(8),
      m: ME,
      w,
      k: q > 1 ? 0.95 : 0.72,
      c: (p, u, v, n) => {
        const c = f(p, u, v, n);
        return q === 0 ? mixc(c, rez, ss(0.47, 0.6, f3(p.x * 21, p.y * 21, p.z * 21)) * 0.9) : c;
      }
    }
  );
  g.surf(
    (u, v, q) => {
      const a = (u - 0.5) * 2 * PI;
      at(sin(a) * lerp(0.08, 0.128, v), 0.03 + 0.014 * cos(a), -0.008 + cos(a) * lerp(0.1, 0.147, v), q);
    },
    { nu: D(12), nv: 1, m: PL, w, c: () => [0.012, 0.012, 0.01], flip: true }
  );
  lem(o, vlna, 0.1295, 0.1485, 0.0042, q > 2 ? kovStupne(q) : dark(hc, 0.72), ME, -0.008);
  g.part(
    ME,
    w,
    g => {
      for (const s of [-1, 1])
        for (const a of [0.92, 1.6, 2.35])
          g.at(HC.x + sin(a) * s * 0.1145, HC.y + 0.082, HC.z - 0.008 + cos(a) * 0.133, g =>
            g.sph(0.0052, q > 2 ? kovStupne(q) : '#8d8f84', { seg: 5, ao: 0 })
          );
    },
    0.9
  );
  podbradek(o, '#5f3d26');
  if (q === 3) bryleNaCele(o, 0.092, 0.111, 0.129, 0.5, kovStupne(3));
  else hvezda(o, 0, 0.097, 0.123, 0.5, 0.0235, q > 3 ? '#f0bc4a' : '#c2261c', q > 3 ? '#8f6a24' : dark(hc, 0.8));
}
function papacha(o: Hlava) {
  const { S, D, hc } = o,
    { FU, WO, KR } = LATKY,
    q = S.stup?.hlava ?? -1,
    t = S.znak === 'sef_kavkaz' ? 0.315 : 0.222,
    R = [
      [0.036, 0.096, 0.115],
      [0.041, 0.118, 0.138],
      [0.095, 0.125, 0.146],
      [t * 0.68, 0.129, 0.149],
      [t * 0.93, 0.127, 0.145],
      [t, 0.108, 0.124],
      [t - 0.012, 0.1, 0.115],
      [t - 0.006, 0, 0]
    ],
    dno = tone(o.S.ak ?? '#a8322a', 0.1),
    kriz = q === 3 ? '#c9ccd2' : '#d8a640';
  dynko(
    o,
    R,
    D(26),
    14,
    q < 0 && S.v === 1 ? FU : KR,
    tone(hc, 0.24, 30),
    (a, v, p) => {
      const k = v > 0.86 ? 1 : 1 + (n3(p.x * 52 + 3, p.y * 46, p.z * 52) - 0.5) * 0.11;
      p.x = HC.x + (p.x - HC.x) * k;
      p.z = HC.z + (p.z - HC.z) * k;
      p.y += (1 - v) * 0.012 * cos(a);
    },
    { k: q > 1 ? 1 : 0 }
  );
  // látkové dno s křížem ze stuhy
  dynko(
    o,
    [
      [t - 0.006, 0.101, 0.116],
      [t + 0.001, 0.07, 0.08],
      [t + 0.004, 0, 0]
    ],
    D(16),
    3,
    WO,
    dno
  );
  for (const b of [PI / 4, -PI / 4])
    o.g.rope(
      (v, p) => {
        const r = lerp(-1, 1, v);
        o.at(sin(b) * r * 0.1, t + 0.0045 - 0.009 * r * r, -0.006 + cos(b) * r * 0.115, p);
      },
      () => [0.002, 0.0075],
      (v, p, n) => n.set(0, 1, 0),
      { nu: 4, nv: 6, m: WO, w: HEA, c: kriz }
    );
}
function tankukla(o: Hlava) {
  const { g, S, D, at, wNk, shell, hc } = o,
    { LE, ME, RU } = LATKY,
    w = HEA,
    q = S.stup?.hlava ?? -1,
    kov = kovStupne(q),
    c2 = dark(hc, 0.72),
    KDE = [0, 0.46, -0.46, 0.92, -0.92],
    /** podélné vycpané válce přes temeno */ val = (a: number) => {
      let r = 0;
      for (const k of KDE) r = max(r, sqrt(max(0, 1 - Math.pow((a - k) / 0.205, 2))));
      return r;
    },
    okraj = (a: number) => 0.74 + 0.36 * Math.pow(abs(sin(a / 2)), 1.5),
    f = tone(hc, 0.16, 20);
  shell(okraj, (a: number, v: number) => 0.013 + 0.021 * val(a) * ss(0.0, 0.1, v) * ss(0.86, 0.62, v), {
    nu: D(48),
    nv: D(10),
    a0: -2.4,
    a1: 2.4,
    m: LE,
    c: (p: V, u: number, v: number, n: V) => mul(f(p, u, v, n), 0.5 + 0.75 * max(val(lerp(-2.4, 2.4, u)), abs(lerp(-2.4, 2.4, u)) > 1.16 ? 0.62 : 0))
  });
  // čelní válec dokola obličeje
  const obl = (a: number, E: number, q: V) => {
    const t = okraj(a),
      s = sin(t);
    return at(s * sin(a) * (0.0815 + E), s * cos(a) * (0.1225 + E), cos(t) * (0.103 + E), q);
  };
  g.rope(
    (v, p) => void obl(lerp(-1.55, 1.55, v), 0.016, p),
    () => [0.0135, 0.017],
    (v, p, n) => n.set(p.x - HC.x, (p.y - HC.y) * 0.8, p.z - HC.z),
    { nu: D(6), nv: D(18), m: LE, w, c: tone(c2, 0.14, 24) }
  );
  if (q > 2)
    g.rope(
      (v, p) => void obl(lerp(-1.55, 1.55, v), 0.0315, p),
      () => [0.0028, 0.0028],
      (v, p, n) => n.set(p.x - HC.x, p.y - HC.y, p.z - HC.z),
      { nu: 4, nv: D(18), m: ME, w, k: 0.95, c: kov }
    );
  for (const s of [-1, 1]) {
    // bočnice až pod bradu
    g.surf(
      (u, v, p) => {
        const a = lerp(0.98, 2.5, u);
        at(s * sin(a) * (0.092 + 0.007 * sin(v * PI)), lerp(0.03, -0.112, v), cos(a) * 0.1 + 0.002, p);
      },
      { nu: D(6), nv: 4, m: LE, w: wNk, c: tone(hc, 0.14, 18), flip: s > 0 }
    );
    // sluchátko: kožený věnec, kovová miska s dírkami
    g.push()
      .t(HC.x + s * 0.088, HC.y - 0.006, HC.z - 0.008)
      .rz((-s * PI) / 2);
    g.part(LE, w, g =>
      g.lathe(
        [
          [0.05, -0.004],
          [0.054, 0.009],
          [0.05, 0.021],
          [0.038, 0.026],
          [0.034, 0.02]
        ],
        c2,
        { seg: D(12), ao: 0 }
      )
    );
    g.part(
      ME,
      w,
      g =>
        g.lathe(
          [
            [0.035, 0.018],
            [0.032, 0.029],
            [0.018, 0.034],
            [0.0, 0.035]
          ],
          q > 2 ? kov : '#4b4d4b',
          { seg: D(10), ao: 0 }
        ),
      0.9
    );
    g.part(RU, w, g => {
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3;
        g.at(cos(a) * 0.02, 0.0335, sin(a) * 0.02, g => g.sph(0.0036, '#0f0f10', { seg: 4, ao: 0 }));
      }
    });
    g.pop();
  }
  // řemínek s přezkou a kabel od sluchátek
  podbradek(o, '#6a452b');
  g.part(ME, w, g => g.at(HC.x + 0.071, HC.y - 0.066, HC.z + 0.052, g => g.ry(0.9).box(0.02, 0.022, 0.005, kov, { ao: 0 })), 0.95);
  g.rope(
    curve([
      [HC.x - 0.104, HC.y - 0.045, HC.z - 0.012],
      [HC.x - 0.118, HC.y - 0.11, HC.z + 0.006],
      [HC.x - 0.12, HC.y - 0.18, HC.z + 0.055],
      [HC.x - 0.1, HC.y - 0.26, HC.z + 0.128]
    ]),
    () => [0.0052, 0.0052],
    (v, p, n) => n.set(-1, 0, 0.3),
    { nu: 5, nv: 9, m: RU, w: wNk, c: '#1b1c1e' }
  );
  g.part(ME, CHE, g => g.at(HC.x - 0.097, HC.y - 0.275, HC.z + 0.134, g => g.cyl(0.008, 0.008, 0.026, kov, { seg: 7, ao: 0 })), 0.9);
  if (q > 2) bryleNaCele(o, 0.1, 0.112, 0.124, 0.55, kov);
}
function kulich(o: Hlava) {
  const { g, S, D, at, ro, hc } = o,
    { KN, NV, FU } = LATKY,
    w = HEA,
    q = S.stup?.hlava ?? -1,
    vzor = q >= 0;
  g.surf(
    (u, v, p) => {
      const a = (u - 0.5) * 2 * PI,
        t = min(1, max(0, v)) * 1.5708,
        r = Math.pow(max(0, cos(t)), 0.6);
      at(sin(a) * 0.092 * r, 0.046 + sin(t) * 0.124, -0.008 + cos(a) * 0.112 * r - 0.012 * v, p);
    },
    { nu: D(16), nv: D(8), m: vzor ? NV : KN, w, k: q > 3 ? 1 : 0, c: tone(hc, vzor ? 0.08 : 0.18, 14) }
  );
  g.rope(
    (v, p) => {
      const a = (v - 0.5) * 2 * PI;
      at(sin(a) * 0.0925, 0.058 + cos(a) * 0.008, -0.006 + cos(a) * 0.112, p);
    },
    () => [0.0115, 0.0285],
    ro,
    { nu: 7, nv: D(18), m: KN, w, c: tone(dark(hc, 0.8), 0.12), sw: true }
  );
  if (!S.pom && !vzor) return;
  const P = V3(HC.x, HC.y + 0.192, HC.z - 0.022),
    barvy = vzor ? ['#ddd5c0', hc, q > 3 ? '#e0aa3c' : '#b0392c'] : ['#c9bca2'];
  g.surf(
    (u, v, p) => {
      const a = u * 2 * PI,
        b = (v - 0.5) * PI;
      p.set(P.x + cos(b) * sin(a) * 0.03, P.y + sin(b) * 0.029, P.z + cos(b) * cos(a) * 0.03);
    },
    { nu: D(7), nv: 5, m: FU, w, c: tone(barvy[0], 0.25, 50) }
  );
  for (const c of barvy)
    g.tufts(
      D(vzor ? 22 : 26),
      (i, p, d) => {
        d.set(g.r() - 0.5, g.r() - 0.4, g.r() - 0.5).normalize();
        p.copy(P).addScaledVector(d, 0.027);
      },
      0.0125,
      0.0066,
      c,
      w
    );
}
function kepka(o: Hlava) {
  const { g, S, D, at, hc } = o,
    { WO, RK, ME } = LATKY,
    w = HEA,
    q = S.stup?.hlava ?? -1,
    m = q >= 0 ? RK : WO,
    // široké dýnko z osmi dílů přepadá dopředu přes kšilt
    R = [
      [0.048, 0.0935, 0.1125],
      [0.058, 0.102, 0.121],
      [0.08, 0.123, 0.141],
      [0.11, 0.129, 0.146],
      [0.137, 0.109, 0.122],
      [0.153, 0.064, 0.072],
      [0.158, 0.012, 0.014],
      [0.158, 0, 0]
    ],
    f = tone(hc, 0.14, 14);
  dynko(
    o,
    R,
    D(24),
    D(8),
    m,
    (p: V, u: number, v: number, n: V) => mul(f(p, u, v, n), v > 0.3 && abs(sin(u * 8 * PI)) < 0.16 ? 0.66 : 1),
    (a, v, p) => {
      const k = ss(0.2, 0.6, v);
      p.y -= cos(a) * 0.026 * k;
      p.z += 0.012 * k;
      p.y += 0.006 * abs(cos(a * 4)) * k * (1 - v);
    }
  );
  for (const d of [false, true])
    g.surf(
      (u, v, p) => {
        const a = lerp(-1.0, 1.0, u),
          r = 0.046 * v * Math.pow(max(0, cos(a * 1.25)), 0.5);
        at(sin(a) * (0.094 + r * 0.45), 0.06 - v * 0.01 - (d ? 0.006 : 0) - abs(sin(a)) * 0.004, -0.006 + cos(a) * 0.113 + r, p);
      },
      { nu: D(10), nv: 3, m, w, c: tone(dark(hc, d ? 0.4 : 0.8), 0.1), flip: !d }
    );
  g.part(
    q > 2 ? ME : WO,
    w,
    g => g.at(HC.x, HC.y + 0.159, HC.z + 0.006, g => g.sph(0.009, q > 2 ? kovStupne(q) : dark(hc, 0.7), { seg: 6, ao: 0 })),
    0.9
  );
}
function tubetejka(o: Hlava) {
  const q = o.S.stup?.hlava ?? -1;
  lem(o, a => 0.047 - 0.002 * cos(a * 4), 0.0995, 0.1185, 0.0052, q === 3 ? '#c9ccd2' : q > 3 ? '#f0bc4a' : '#c89a3e', q > 2 ? LATKY.ME : LATKY.KN);
}
/** Nakreslí pokrývku hlavy; false = tu tahle dílna nedělá. */
export function pokryvka(o: Hlava): boolean {
  const f = { usanka, helma, papacha, tankukla, cepice: kulich, brigadyrka: kepka }[o.S.head as 'usanka'];
  f?.(o);
  if (o.S.head === 'tubetejka') tubetejka(o); // vyšívané dýnko kreslí hlava2, tady jen šňůra po okraji
  return !!f;
}
export { srst };
export type { SB };
