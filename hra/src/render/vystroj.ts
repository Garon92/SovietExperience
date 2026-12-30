// Výstroj: stupeň a kraj výbavy je vidět na postavě. Od záplat a provazu místo pásku přes kování a lampy až po siluetu,
// kterou má jen nejlepší kus z jednoho kraje. Každý kraj má vlastní; nic z toho není státní znak.
// Stejně jako actors2.ts se připojuje jen přes actors.ts a hodnoty čte až za běhu.
import * as THREE from 'three';
import { clamp, lerp, hash } from '../core/rng';
import { SB, V3, ss, n3, f3, lin, mixc, mul, tone, dark, curve, tab, trim, LATKY } from './actors';
import { wT, wC, wA, wL, HC, SPI, CHE, HEA, URA, ULA, HIPX, shP, arD, AA, CUT, Sty } from './actors';
import { SADY, JMENNE } from './sady';

type V = THREE.Vector3;
type RGB = [number, number, number];
type W = ((p: V, u: number, v: number) => number[]) | number;
const { PI, sin, cos, abs, min, max, floor } = Math;

/** Jak dobrý je který kus: 0 běžný, 1 dobrý, 2 deficit, 3 import, 4 nejlepší; bez čísla se nezdobí. */
export interface Stup {
  telo?: number;
  hlava?: number;
  vesta?: number;
  zada?: number;
  nohy?: number;
  ruce?: number;
  /** kraj, jehož střihem je nejlepší kus ušitý */ kr?: string;
  /** pojmenované věci, které má na sobě */ jm?: string[];
  /** co má natřené a potažené nabílo, ať není na sněhu vidět */ bile?: string[];
  /** čelovka na čepici */ cel?: 1;
}
interface Motiv {
  /** látka pláště a její rub */ l: string;
  r: string;
  /** dvě barvy výšivky */ a: string;
  b: string;
  kov: string;
  /** barva světel */ sv: string;
  /** vzor výšivky 0 až 7 */ vz: number;
}
const M = (l: string, r: string, a: string, b: string, kov: string, sv: string, vz: number): Motiv => ({ l, r, a, b, kov, sv, vz });
export const MOTIV: Record<string, Motiv> = {
  sever: M('#b9b1a0', '#6d5c49', '#2f6f86', '#b5402c', '#8d9498', '#8fe6cf', 0),
  stred: M('#4d3a2e', '#8a3527', '#c9912f', '#6b2a1e', '#c2923e', '#ffb050', 1),
  povolzi: M('#4a5563', '#2c3138', '#c9c2ae', '#8a3b2c', '#a7adb0', '#ffe2a4', 2),
  ural: M('#3d3b3a', '#241f1d', '#3f7d63', '#a35a2a', '#6f7478', '#ff7a2c', 3),
  zsibir: M('#2b2d2f', '#17181a', '#b98a2c', '#59616a', '#5f6468', '#ff9a3c', 2),
  vsibir: M('#4f3a28', '#2f2219', '#8f6a3a', '#5f6f4a', '#7d7466', '#ffb45c', 4),
  jakut: M('#cdd2d3', '#7f93a3', '#5f9fc4', '#2f4f74', '#a9b8c4', '#9fd8ff', 0),
  dalny: M('#34505a', '#1d2a30', '#c98a3a', '#cfd3c6', '#b0703a', '#7fe3d2', 5),
  jih: M('#5c2a22', '#b88a35', '#d9a63a', '#2a1d18', '#b99647', '#ffc04e', 1),
  ukraj: M('#b9ae96', '#6f2a22', '#a8322a', '#26211f', '#a98a4a', '#ffbe5e', 6),
  pobalti: M('#4f5d62', '#2f3a3e', '#d08a2a', '#cfc8b4', '#8f9698', '#ffa62e', 7),
  kavkaz: M('#2a2624', '#5f1f1c', '#c9ccca', '#7a1f1c', '#c4c8c8', '#ffcf8c', 3),
  kazach: M('#b5aa92', '#b8602a', '#c96a2a', '#3f6f8f', '#b4babd', '#bfe2ff', 5),
  asie: M('#3f3a6b', '#8a2f3f', '#d9ad4a', '#b3324a', '#c79a45', '#ffc870', 4),
  moskva: M('#2c3038', '#5a2226', '#a9863c', '#7d8790', '#8a9096', '#ff5a3c', 1)
};
/** Tlumení všech světel na postavě: v noci z nich zůstane jen teplý bod, ne reflektor do očí hráče. */
export const SV = 0.55;
const motiv = (kr?: string): Motiv => MOTIV[kr || ''] || MOTIV.stred;
/** Výšivka: s = kolikátý motiv podél pásu, t = 0 až 1 napříč. 0 podklad, 1 první barva, 2 druhá. */
function vysivka(vz: number, s: number, t: number): number {
  const x = s - floor(s),
    k = abs(x - 0.5) * 2,
    y = abs(t - 0.5) * 2;
  if (y > 0.84) return 2;
  switch (vz) {
    case 0: // lomená čára severu
      return abs(k - t) < 0.24 ? 1 : 0;
    case 1: // kosočtverce s jádrem
      return k + y < 0.36 ? 2 : k + y < 0.86 ? 1 : 0;
    case 2: // vlnky řeky
      return abs(t - 0.5 - 0.24 * sin(s * 2 * PI)) < 0.17 ? 1 : 0;
    case 3: // zuby
      return k < t ? 1 : 0;
    case 4: // plamínky ikatu
      return k < 0.35 + 0.35 * sin(t * PI) ? (k < 0.2 ? 2 : 1) : 0;
    case 5: // tečky a čárky
      return k < 0.45 && y < 0.45 ? 1 : 0;
    case 6: // křížky
      return (k < 0.3 && y < 0.8) || (y < 0.3 && k < 0.8) ? 1 : k > 0.8 && y > 0.45 ? 2 : 0;
    default: // osmicípé hvězdy pletených vzorů
      return max(k, y) < 0.42 || k + y < 0.6 ? 1 : k > 0.86 ? 2 : 0;
  }
}

/** Díly, ze kterých se výstroj skládá, naměřené na jednu postavu. */
export function naradi(g: SB, S: Sty, D: (n: number) => number, H: any, mt: Motiv) {
  const { WO, LE, ME, PL, FU } = LATKY,
    dl: boolean = H.y0 < 0.8,
    wB: W = dl ? wC : wT,
    q0 = V3(),
    /** co má na zádech, tomu se rám a plášť vyhnou */ bat = !!S.pack;
  const na = (th: number, y: number, off: number, raw = false): [number, number, number] => {
    H.pt(th, y, off, q0, raw);
    return [q0.x, q0.y, q0.z];
  };
  // ——— stavební díly ———
  /** Ohnutý plech s odřenou hranou. f dává bod pro u, v; hrany se zatáčejí dovnitř. */
  const plech = (
    f: (u: number, v: number, q: V) => void,
    nu: number,
    nv: number,
    w: W,
    c: string,
    o: { rez?: number; flip?: boolean; k?: number; lem?: string; m?: number } = {}
  ) => {
    const c0 = lin(c),
      kr = lin(o.lem || dark(c, 1.7)),
      rz = lin('#6f3d22'),
      z = o.rez ?? 0.35;
    g.surf(f, {
      nu,
      nv,
      m: o.m ?? ME,
      k: o.k ?? 0.62,
      w,
      flip: o.flip,
      c: (p, u, v) => {
        const e = min(u * nu, (1 - u) * nu, v * nv, (1 - v) * nv),
          r = ss(0.58, 0.76, f3(p.x * 14 + 3, p.y * 14, p.z * 14));
        return mul(mixc(e < 0.5 ? mul(c0, 0.42) : e < 1.5 ? mixc(c0, kr, 0.55) : c0, rz, r * z), 0.88 + 0.24 * n3(p.x * 9, p.y * 9, p.z * 9));
      },
      uv: p => [p.x + p.z, p.y]
    });
  };
  /** Trubka nebo popruh po bodech v prostoru. */
  const trubka = (P: number[][], r: number, c: string, w: W, m = ME, nv = 0, k = 0.8, sir = r) => {
    const K = curve(P),
      s = V3();
    for (const p of P) s.add(q0.set(p[0], p[1], p[2]));
    s.multiplyScalar(1 / P.length);
    g.rope(
      (v, q) => K(v, q),
      () => [r, sir],
      (v, p, q) => q.set(p.x * 0.6, 0.05, p.z + 0.02),
      { nu: 5, nv: nv || D(P.length * 2 + 1), m, k, w, c: tone(c, 0.12, 22) }
    );
  };
  const popruh = (P: number[][], c: string, sir = 0.018, off = 0.02, w: W = wT, m = LE) => {
    const K = curve(P.map(p => [p[0], p[1], 0]));
    g.rope(
      (v, q) => {
        K(v, q);
        H.pt(q.x, q.y, off, q);
      },
      () => [0.006, sir],
      (v, p, q) => q.set(p.x, 0, p.z),
      { nu: 4, nv: D(P.length * 2 + 2), m, w, c: tone(c, 0.14, 20) }
    );
  };
  const krabicka = (th: number, y: number, off: number, w: number, h: number, d: number, c: string, m = LE, e = 0, wf: W = wT) => {
    H.pt(th, y, off, q0);
    g.push().t(q0.x, q0.y, q0.z).ry(th);
    g.part(m, wf, g => g.box(w, h, d, c, { bottom: true, ao: 0.1, e }), m === ME ? 0.8 : 0);
    g.pop();
  };
  /** Svítilna: ry kam se dívá, rx o kolik je sklopená. */
  const lampa = (x: number, y: number, z: number, ry: number, rx: number, r: number, w: W, e = 1.9, c = mt.sv, kov = mt.kov) => {
    g.push()
      .t(x, y, z)
      .ry(ry)
      .rx(PI / 2 + rx);
    g.part(
      ME,
      w,
      g =>
        g.lathe(
          [
            [r * 0.4, -r * 1.05],
            [r * 1.0, -r * 0.5],
            [r * 1.2, r * 0.1],
            [r * 1.02, r * 0.2]
          ],
          kov,
          { seg: 9, ao: 0 }
        ),
      0.85
    );
    g.part(PL, w, g => g.at(0, r * 0.02, 0, g => g.sph(r * 0.92, c, { seg: 8, e: e * SV, ao: 0 })), 0.5);
    g.pop();
  };
  /** Hladká kulička nebo korálek. */
  const kulka = (x: number, y: number, z: number, r: number, c: string, w: W, e = 0, m = PL, k = 0.7) =>
    g.part(m, w, g => g.at(x, y, z, g => g.sph(r, c, { seg: r > 0.03 ? 9 : 6, e: e * SV, ao: 0 })), k);
  /** Ostrý krystal z bodu ve směru (nahoru, do strany, dozadu). */
  const krystal = (x: number, y: number, z: number, rz: number, rx: number, r: number, h: number, c: string, w: W, e: number) => {
    g.push().t(x, y, z).rz(rz).rx(rx);
    g.part(
      PL,
      w,
      g => {
        g.cyl(r, r * 0.72, h * 0.58, c, { seg: 5, e: e * 0.42, ao: 0 });
        g.at(0, h * 0.58, 0, g => g.cyl(0, r, h * 0.42, c, { seg: 5, e: e * 0.62, ao: 0 }));
      },
      0.95
    );
    g.pop();
  };
  /** Váha pláště na zádech: nahoře drží ramen, dole se houpe se sukní. */
  const wP = (p: V) => {
    if (p.y < 1.12) return (typeof wB === 'number' ? [wB, 1] : wC(p, 0, 0)) as number[];
    const k = 0.5 * ss(0.15, 0.27, abs(p.x)) * ss(1.2, 1.38, p.y),
      b = ss(1.12, 1.27, p.y);
    return [SPI, (1 - b) * (1 - k), CHE, b * (1 - k), p.x < 0 ? URA : ULA, k];
  };
  /**
   * Plášť přes ramena a záda. R = [výška, šířka, hloubka] shora dolů, A = půlka oblouku kolem zad, pod batohem se rozestoupí.
   * Lem má výšivku kraje; zar = svítící nit v lemu.
   */
  const plast = (
    R: number[][],
    A: number,
    c: string,
    m: number,
    rub: string,
    o: { nv?: number; lem?: number; zar?: number; vlna?: number; mez?: number } = {}
  ) => {
    const nv = o.nv ?? 9,
      mez = o.mez ?? (bat ? 0.62 : 0),
      vl = o.vlna ?? 0.035,
      c0 = tone(c, 0.22, 8),
      bod = (a: number, v: number, i: number, q: V) => {
        const r = 1 + vl * sin(a * 9 + 1) * ss(0.25, 1, v);
        q.set(sin(a) * (tab(R, v, 1) * r - i), tab(R, v, 0) - i, cos(a) * (tab(R, v, 2) * r - i) - 0.012);
      },
      dily: [number, number][] = mez
        ? [
            [PI - A, PI - mez],
            [PI + mez, PI + A]
          ]
        : [[PI - A, PI + A]];
    for (const [a0, a1] of dily)
      for (const f of [false, true])
        g.surf((u, v, q) => bod(lerp(a0, a1, u), v, f ? 0.014 : 0, q), {
          nu: D(mez ? 10 : 19),
          nv: f ? 4 : nv,
          m,
          w: wP,
          c: f ? tone(rub, 0.14) : (p, u, v, n) => mul(c0(p, u, v, n), 0.78 + 0.3 * ss(0, 0.5, v) + 0.2 * sin(lerp(a0, a1, u) * 9 + 1) * v),
          flip: !f
        });
    // vyšívaný lem po spodním okraji a po stranách
    const sl = o.lem ?? 0.075,
      dno = tab(R, 1, 0),
      vys = R[0][0] - dno;
    if (sl)
      for (const [a0, a1] of dily) {
        const n = Math.round(((a1 - a0) * tab(R, 1, 1)) / 0.062);
        g.surf((u, v, q) => bod(lerp(a0, a1, u), 1 - (v * sl) / vys, -0.006, q), {
          nu: D(max(18, n * 5)),
          nv: 4,
          m: WO,
          w: wP,
          c: (p, u, v) => {
            const i = vysivka(mt.vz, u * n, v);
            return mul(lin(i === 2 ? mt.b : i === 1 ? mt.a : dark(c, 0.7)), 0.85 + 0.3 * n3(p.x * 60, p.y * 60, p.z * 60));
          }
        });
      }
    if (o.zar)
      for (const [a0, a1] of dily)
        g.rope(
          (v, q) => bod(lerp(a0, a1, v), 0.996, -0.008, q),
          () => [0.007, 0.007],
          (v, p, q) => q.set(p.x, 0, p.z),
          { nu: 4, nv: D(mez ? 12 : 22), m: PL, w: wP, e: o.zar * SV, c: tone(mt.sv, 0.3, 16) }
        );
  };
  /** Vyšívaný pás kolem kabátu ve výšce y. */
  const pasVys = (y: number, h: number, off = 0.008, podklad = dark(S.cb, 0.55)) => {
    const r = H.row(y + h / 2),
      n = Math.round((2 * PI * (r[1] + r[2]) * 0.5) / 0.06);
    g.surf((u, v, q) => void H.pt((u - 0.5) * 2 * PI, lerp(y, y + h, v), off + 0.003 * sin(v * PI), q), {
      nu: n * 5,
      nv: 5,
      m: WO,
      w: wB,
      c: (p, u, v) => {
        const i = vysivka(mt.vz, u * n, v);
        return mul(lin(i === 2 ? mt.b : i === 1 ? mt.a : podklad), 0.85 + 0.3 * n3(p.x * 70, p.y * 70, p.z * 70));
      }
    });
  };
  /** Opasek kolem pasu a přezka. */
  const opasek = (c: string, sir: number, prezka = '') => {
    g.rope(
      (v, q) => void H.pt((v - 0.5) * 2 * PI, 1.035, 0.012, q),
      () => [0.008, sir],
      (v, p, q) => q.set(p.x, 0, p.z),
      { nu: 5, nv: D(20), m: LE, w: wT, c: tone(c, 0.16, 20) }
    );
    if (prezka) krabicka(0, 1.035 - sir * 0.9, 0.02, 0.05, sir * 1.8, 0.012, prezka, ME);
  };
  /** Kožešinový límec kolem krku. */
  const limec = (c: string, r: number, tu = 34) =>
    trim(
      g,
      D,
      (v, q) => {
        const a = (v - 0.5) * 2 * PI * 0.94;
        q.set(sin(a) * 0.118, 1.485 - 0.062 * max(0, cos(a)), -0.014 + cos(a) * 0.112);
      },
      r,
      c,
      wT,
      16,
      tu,
      (v, p, q) => q.set(p.x, 0.12, p.z)
    );
  /** Kožešinové manžety na rukávech. */
  const manzety = (c: string, r = 0.017) => {
    for (const s of [-1, 1]) {
      const O = shP(s).addScaledVector(arD(s), 0.5),
        b = V3(cos(AA), s * sin(AA), 0),
        R = 0.055 * CUT[S.body].sl * (S.fem ? 0.93 : 1);
      trim(
        g,
        D,
        (v, q) => {
          q.copy(O).addScaledVector(b, cos(v * 2 * PI) * R);
          q.z += sin(v * 2 * PI) * R;
        },
        r,
        c,
        wA(s, false),
        9,
        9,
        (v, p, q) => q.subVectors(p, O)
      );
    }
  };
  /** Rameno z plechů: n plátů přes sebe, R poloměr. */
  const naramenik = (s: number, n: number, c: string, o: { R?: number; sir?: number; rez?: number; lem?: string; zved?: number } = {}) => {
    const R = o.R ?? 0.09,
      sir = o.sir ?? 0.098;
    for (let i = n - 1; i >= 0; i--) {
      const t0 = -0.62 + i * 0.52,
        t1 = t0 + (n === 1 ? 2.0 : 0.94),
        r1 = R + (n - i) * 0.007;
      plech(
        (u, v, q) => {
          const t = lerp(t0, t1, u),
            e = min(1, u * 5, (1 - u) * 5, v * 4, (1 - v) * 4),
            r = lerp(r1 - 0.022, r1, clamp(e)) + (o.zved ?? 0) * (1 - u) * (i === 0 ? 1 : 0);
          q.set(s * (0.172 + sin(t) * r * 1.08), 1.392 + cos(t) * r, -0.006 + lerp(-sir, sir, v) * (1 - 0.14 * u));
        },
        5,
        4,
        wA(s, false),
        c,
        { rez: o.rez, flip: s > 0, lem: o.lem }
      );
    }
  };
  /** Plát na holeni a na koleni. */
  const holene = (c: string, koleno: boolean, rez = 0.35) => {
    for (const s of [-1, 1]) {
      const X = s * HIPX;
      plech(
        (u, v, q) => {
          const a = lerp(-1.05, 1.05, u),
            e = min(1, u * 4, (1 - u) * 4, v * 5, (1 - v) * 5),
            r = lerp(0.07, 0.098, clamp(e)) + 0.012 * v;
          q.set(X + sin(a) * r, lerp(0.13, 0.41, v), -0.004 + cos(a) * r * 1.02);
        },
        4,
        5,
        wL(s),
        c,
        { rez }
      );
      if (koleno)
        plech(
          (u, v, q) => {
            const a = lerp(-1.0, 1.0, u),
              e = min(1, u * 4, (1 - u) * 4, v * 4, (1 - v) * 4),
              r = lerp(0.064, 0.104, clamp(e));
            q.set(X + sin(a) * r * 0.82, lerp(0.43, 0.575, v), 0.004 + cos(a) * r);
          },
          4,
          4,
          wL(s),
          dark(c, 1.15),
          { rez }
        );
    }
  };
  /** Plát na předloktí. */
  const predlokti = (c: string, t0 = 0.31, t1 = 0.49, rez = 0.3) => {
    for (const s of [-1, 1]) {
      const O = shP(s),
        d = arD(s),
        b = V3(cos(AA), s * sin(AA), 0),
        k = CUT[S.body].sl * (S.fem ? 0.93 : 1);
      plech(
        (u, v, q) => {
          const a = lerp(-1.25, 1.25, u) + (s > 0 ? 0 : PI),
            e = min(1, u * 5, (1 - u) * 5, v * 4, (1 - v) * 4),
            r = (lerp(0.06, 0.054, v) + 0.014) * k * lerp(0.82, 1, clamp(e));
          q.copy(O)
            .addScaledVector(d, lerp(t0, t1, v))
            .addScaledVector(b, cos(a) * r);
          q.z += sin(a) * r;
        },
        5,
        4,
        wA(s, false),
        c,
        { rez }
      );
    }
  };
  /** Lampy v řadě podél zad (vedle batohu nebo na páteři). */
  const pater = (n: number, y0: number, y1: number, r: number, e = 1.6) => {
    for (let i = 0; i < n; i++) {
      const y = lerp(y0, y1, n > 1 ? i / (n - 1) : 0.5);
      for (const s of bat ? [-1, 1] : [0]) {
        const [x, yy, z] = na(PI - s * 0.92, y, 0.022);
        lampa(x, yy, z, PI - s * 0.92, 0, r, wT, e);
      }
    }
  };
  /** Dlouhý vlas na kožešinovém plášti, visí dolů. */
  const hune = (n: number, y0: number, y1: number, A: number, c: string, len: number, R: number[][]) =>
    g.tufts(
      D(n),
      (i, p, d) => {
        const v = g.r(),
          a = PI + (g.r() * 2 - 1) * A,
          y = lerp(y0, y1, v),
          k = clamp((R[0][0] - y) / (R[0][0] - R.at(-1)![0]));
        p.set(sin(a) * tab(R, k, 1), y, cos(a) * tab(R, k, 2) - 0.012);
        d.set(sin(a) * 0.55, -1, cos(a) * 0.55);
      },
      len,
      len * 0.28,
      tone(c, 0.3, 20),
      wP,
      FU
    );

  /** Větev, roh nebo rukojeť: trubka, která se ke konci zužuje. */
  const vetev = (P: number[][], r0: number, r1: number, c: string, w: W, m: number = LATKY.PL, e = 0, nv = 0) => {
    const K = curve(P);
    g.rope(
      (v, q) => K(v, q),
      v => [lerp(r0, r1, v), lerp(r0, r1, v)],
      (v, p, q) => q.set(0.3, 0.1, 1),
      { nu: 6, nv: nv || D(P.length * 2 + 1), m, w, e: e * SV, k: 0.5, c: tone(c, 0.2, 18, (p, u, v) => 0.8 + 0.35 * v) }
    );
  };
  /** Kruh kolem lýtka. */
  const obruc = (s: number, y: number, r: number, c: string, sir: number) =>
    g.rope(
      (v, q) => q.set(s * HIPX + sin(v * 2 * PI) * r, y, -0.004 + cos(v * 2 * PI) * r),
      () => [0.007, sir],
      (v, p, q) => q.set(p.x - s * HIPX, 0, p.z),
      { nu: 4, nv: D(9), m: LE, w: wL(s), c: tone(c, 0.15, 20) }
    );
  return {
    g,
    S,
    D,
    H,
    mt,
    dl,
    wB,
    wP,
    bat,
    na,
    plech,
    trubka,
    popruh,
    krabicka,
    lampa,
    kulka,
    krystal,
    plast,
    pasVys,
    opasek,
    limec,
    manzety,
    naramenik,
    holene,
    predlokti,
    pater,
    hune,
    vetev,
    obruc
  };
}
export type Naradi = ReturnType<typeof naradi>;

/** Nakreslí výstroj na hotové tělo; volá se před zapečením stínů. */
export function vystroj(g: SB, S: Sty, D: (n: number) => number, H: any) {
  const Q = S.stup;
  if (!Q) return;
  const { WO, LE, ME, PL, KN, PD } = LATKY,
    mt = motiv(Q.kr),
    N_ = naradi(g, S, D, H, mt),
    { dl, wB, na, plech, trubka, popruh, krabicka, lampa, kulka, pasVys, opasek, limec, manzety, naramenik, holene, predlokti, obruc } = N_;

  // ——— kabát ———
  const T = Q.telo ?? -1,
    zbroj = !!S.vest;
  if (T === 0) {
    // chudák: záplaty z jiné látky, hrubé stehy, provaz místo pásku, roztřepený lem
    const r0 = hash(S.cb + S.body) % 7,
      zap: [number, number, number, number, string][] = [
        [0.6, 1.13, 0.15, 0.15, '#a8533c'],
        [-0.6, dl ? 0.7 : 0.88, 0.19, 0.17, '#5f7d99'],
        [2.55, 1.18, 0.18, 0.18, '#b39a55'],
        [-2.3, dl ? 0.62 : 0.94, 0.19, 0.16, '#7a5a78']
      ];
    for (const [i, [th, y, w, h, c]] of zap.entries()) {
      const y1 = max(H.y0 + 0.05, y + (((r0 + i) % 3) - 1) * 0.03),
        a = w / 2 / 0.19;
      g.surf(
        (u, v, q) => {
          const e = min(1, u * 5, (1 - u) * 5, v * 5, (1 - v) * 5);
          H.pt(th + lerp(-a, a, u) + 0.12 * (v - 0.5), lerp(y1, y1 + h, v), lerp(-0.003, 0.011, clamp(e)), q);
        },
        {
          nu: 4,
          nv: 4,
          m: i % 2 ? WO : PD,
          w: wB,
          c: tone(c, 0.24, 20, (p, u, v) => (min(u, 1 - u, v, 1 - v) < 0.2 ? 0.72 : 1)),
          uv: p => [p.x + p.z, p.y]
        }
      );
      for (let k = 0; k < 6; k++) {
        const u = k < 3 ? -a : a,
          yy = y1 + h * (0.18 + (k % 3) * 0.32);
        krabicka(th + u, yy, 0.012, 0.03, 0.008, 0.006, '#e0d6b4', KN, 0, wB);
      }
    }
    g.rope(
      (v, q) => void H.pt((v - 0.5) * 2 * PI, 1.03 + 0.012 * sin(v * 9), 0.013, q),
      () => [0.013, 0.016],
      (v, p, q) => q.set(p.x, 0, p.z),
      { nu: 5, nv: D(20), m: KN, w: wT, c: tone('#c4ab74', 0.25, 40), n: 0.3 }
    );
    for (const s of [0, 1])
      trubka(
        [na(0.1 + s * 0.07, 1.03, 0.022), na(0.14 + s * 0.12, 0.96, 0.03), na(0.12 + s * 0.16, 0.87 - s * 0.03, 0.026)],
        0.008,
        '#98825a',
        wT,
        KN
      );
    g.tufts(
      D(30),
      (i, p, d) => {
        const a = g.r() * 2 * PI;
        H.pt(a, H.y0 + 0.012, 0.002, p);
        d.set(p.x * 0.6, -1, p.z * 0.6);
      },
      0.045,
      0.011,
      dark(S.cb, 0.9),
      wB,
      KN
    );
  }
  if (T === 1) {
    // pořádný kus: kožené sedlo přes ramena, loketní záplaty, řemen s brašnou
    g.surf(
      (u, v, q) => {
        const a = (u - 0.5) * 2 * PI;
        H.pt(a, lerp(1.285 + 0.035 * cos(a * 2), 1.452, v), 0.009 + 0.004 * sin(v * PI), q);
      },
      { nu: D(20), nv: 3, m: LE, w: wT, c: tone('#6e4427', 0.2, 12, (p, u, v) => (v < 0.2 ? 0.6 : 1)) }
    );
    for (const s of [-1, 1]) {
      const O = shP(s).addScaledVector(arD(s), 0.285),
        b = V3(cos(AA), s * sin(AA), 0),
        k = CUT[S.body].sl * (S.fem ? 0.93 : 1);
      g.surf(
        (u, v, q) => {
          const a = lerp(-1.25, 1.25, u) - PI / 2,
            e = min(1, u * 5, (1 - u) * 5, v * 5, (1 - v) * 5);
          q.copy(O)
            .addScaledVector(arD(s), lerp(-0.06, 0.06, v))
            .addScaledVector(b, s * cos(a) * 0.062 * k * lerp(0.96, 1.1, clamp(e)));
          q.z += sin(a) * 0.066 * k * lerp(0.96, 1.1, clamp(e));
        },
        { nu: 5, nv: 4, m: LE, w: wA(s, false), c: tone('#5b4230', 0.2, 16), flip: s < 0 }
      );
    }
    popruh(
      [
        [-0.5, 1.45],
        [-0.2, 1.3],
        [0.35, 1.14],
        [0.9, 1.0]
      ],
      '#3f2a1c',
      0.027
    );
    if (!zbroj) opasek('#3f2a1c', 0.028, '#b39c5c');
    krabicka(1.15, 0.86, 0.05, 0.15, 0.15, 0.06, '#6a4a30', LE, 0, wB);
    krabicka(1.15, 0.94, 0.056, 0.156, 0.075, 0.062, '#4f3724', LE, 0, wB);
    krabicka(1.15, 0.93, 0.088, 0.02, 0.026, 0.01, '#b99a4a', ME, 0, wB);
  }
  if (T === 2 || T === 3) {
    // drahý kus: vyšívaný lem kraje, široký opasek; kožešina, a u dovozu k tomu kování a lampa
    pasVys(H.y0 + 0.015, T > 2 ? 0.105 : 0.095);
    if (!zbroj) opasek(T > 2 ? '#3a2a1e' : '#553a26', 0.03, mt.kov);
    if (S.body !== 'kozich' && !zbroj) limec(T > 2 ? '#6b5641' : '#b89f78', T > 2 ? 0.05 : 0.052);
    if (S.body !== 'kozich') manzety(T > 2 ? '#6b5641' : '#b89f78', 0.02);
    if (!zbroj)
      for (const s of [-1, 1]) {
        krabicka(s * 0.95, 0.93, 0.03, 0.075, 0.085, 0.04, '#4b3524');
        krabicka(s * 0.95, 0.975, 0.034, 0.08, 0.042, 0.042, '#3a281b');
      }
  }
  if (T === 3) {
    for (const s of [-1, 1]) {
      naramenik(s, 2, mt.kov, { R: 0.092, rez: 0.18 });
      if (!zbroj) {
        popruh(
          [
            [s * 0.52, 1.44],
            [s * 0.36, 1.3],
            [s * 0.1, 1.17],
            [-s * 0.16, 1.06]
          ],
          '#3a281b',
          0.019,
          0.022
        );
        popruh(
          [
            [PI - s * 0.52, 1.44],
            [PI - s * 0.3, 1.28],
            [PI + s * 0.1, 1.1]
          ],
          '#3a281b',
          0.019,
          0.022
        );
      }
    }
    if (!zbroj) krabicka(0, 1.155, 0.026, 0.066, 0.066, 0.014, mt.kov, ME);
    predlokti(mt.kov);
    lampa(0.196, 1.5, 0.05, 0.12, 0.1, 0.031, wA(1, false), 2.0);
  }
  if (T >= 4) (SADY[Q.kr || ''] || SADY.stred)(N_);

  // ——— vesta a pancíř ———
  const Ve = Q.vesta ?? -1;
  if (S.vest && Ve >= 1) {
    const plat = S.vest === 'plat',
      off = plat ? 0.055 : 0.034;
    // zásobníky přes prsa
    for (const [i, t] of (Ve > 1 ? [-0.5, -0.17, 0.17, 0.5] : [-0.34, 0.34]).entries())
      krabicka(t, plat ? 1.0 : 1.03, off, 0.062, 0.11, 0.045, i % 2 ? '#4a3b28' : '#574631');
    if (Ve >= 2) {
      // kožená obruba a chránič krku
      for (const y of [1.0, 1.4])
        g.rope(
          (v, q) => void H.pt((v - 0.5) * 2 * PI, y, off * 0.8, q),
          () => [0.009, 0.013],
          (v, p, q) => q.set(p.x, 0, p.z),
          { nu: 4, nv: D(20), m: LE, w: wT, c: tone(Ve > 2 ? mt.a : '#6a4c30', 0.16, 20) }
        );
      plech(
        (u, v, q) => {
          const a = lerp(-2.2, 2.2, u) + PI,
            r = lerp(0.128, 0.112, v);
          q.set(sin(a) * r, lerp(1.43, 1.535, v) + 0.02 * cos(a - PI), -0.014 + cos(a) * r * 0.95);
        },
        D(11),
        3,
        wT,
        plat ? mt.kov : '#59604a',
        { m: plat ? ME : LE, rez: 0.2, flip: false }
      );
    }
    if (Ve >= 3) {
      for (const s of [-1, 1]) lampa(...na(s * 0.62, 1.33, off + 0.02), s * 0.5, 0.05, 0.026, wT, 2);
      if (T < 3) for (const s of [-1, 1]) naramenik(s, 2, plat ? mt.kov : '#59604a', { R: plat ? 0.112 : 0.092, rez: 0.2 });
    }
    if (Ve >= 4) {
      // žhavá spára mezi pláty
      for (const y of [1.17, 1.285])
        g.rope(
          (v, q) => void H.pt(lerp(-0.86, 0.86, v), y + 0.018 * cos(v * PI * 4), off + 0.002, q),
          () => [0.0065, 0.0065],
          (v, p, q) => q.set(p.x, 0, p.z),
          { nu: 4, nv: 12, m: PL, w: wT, e: 1.5 * SV, c: tone(mt.sv, 0.25, 30) }
        );
      krabicka(0, 1.2, off + 0.004, 0.07, 0.07, 0.022, mt.kov, ME);
      kulka(...na(0, 1.236, off + 0.028), 0.023, mt.sv, wT, 2);
    }
  }

  // ——— batoh a krosna ———
  const Z = Q.zada ?? -1;
  if (S.pack && Z >= 1) {
    const kro = S.pack === 'krosna',
      r = H.row(1.22),
      z0 = -(r[2] - r[3]) - (kro ? 0.3 : 0.25),
      vr = kro ? 1.62 : 1.45;
    // plechový hrnek a svítilna na popruhu
    g.push().t(0.17, 1.0, z0 + 0.1);
    g.part(
      ME,
      CHE,
      g =>
        g.lathe(
          [
            [0.03, 0],
            [0.034, 0.004],
            [0.036, 0.062],
            [0.033, 0.06]
          ],
          ['#8f9a9a', '#5a7f8f', '#a8483a'][S.v],
          { seg: 9, ao: 0 }
        ),
      0.7
    );
    g.pop();
    if (Z >= 2) {
      // srolovaná plachta po straně a petrolejka
      for (const s of [-1])
        g.rope(
          (v, q) => q.set(s * 0.215, lerp(0.93, 1.36, v), z0 + 0.14),
          v => {
            const e = min(1, min(v, 1 - v) * 30);
            return [0.042 * (0.3 + 0.7 * e), 0.042 * (0.3 + 0.7 * e)];
          },
          (v, p, q) => q.set(1, 0, 0),
          { nu: D(8), nv: 6, m: WO, w: CHE, c: tone(mt.l, 0.18, 14, (p, u, v) => (abs(v - 0.25) < 0.05 || abs(v - 0.75) < 0.05 ? 0.4 : 1)) }
        );
      lampa(0.2, 1.12, z0 + 0.02, 2.6, 0, 0.034, CHE, 1.5, '#ffb254');
    }
    if (Z >= 3) {
      // trubkový rám a prut s praporkem v barvě kraje
      for (const s of [-1, 1])
        trubka(
          [
            [s * 0.17, 0.92, z0 + 0.1],
            [s * 0.18, 1.2, z0 + 0.06],
            [s * 0.17, vr, z0 + 0.1],
            [s * 0.1, vr + 0.07, z0 + 0.12]
          ],
          0.011,
          mt.kov,
          CHE
        );
      trubka(
        [
          [0.17, 1.3, z0 + 0.06],
          [0.185, 1.7, z0 + 0.03],
          [0.21, 2.12, z0 - 0.05]
        ],
        0.006,
        '#4a4d50',
        CHE
      );
      g.surf((u, v, q) => q.set(0.207 - u * 0.02 + 0.006 * sin(u * 9), 2.06 - v * 0.12 * (1 - u * 0.55) - 0.03 * u, z0 - 0.045 - u * 0.2), {
        nu: 5,
        nv: 2,
        m: WO,
        w: CHE,
        c: (p, u, v) => mul(lin(v < 0.34 || v > 0.67 ? mt.a : mt.b), 0.9)
      });
      g.surf((u, v, q) => q.set(0.204 - u * 0.02 + 0.006 * sin(u * 9), 2.06 - v * 0.12 * (1 - u * 0.55) - 0.03 * u, z0 - 0.045 - u * 0.2), {
        nu: 5,
        nv: 2,
        m: WO,
        w: CHE,
        flip: true,
        c: (p, u, v) => mul(lin(v < 0.34 || v > 0.67 ? mt.a : mt.b), 0.7)
      });
    }
    if (Z >= 4)
      // tři lampy nad hlavou nesou vlastní světlo
      for (const x of [-0.12, 0, 0.12]) lampa(x, vr + 0.1 - abs(x) * 0.25, z0 + 0.16, 0, 0.12, 0.034, CHE, 2.2);
  }

  // ——— boty a rukavice ———
  const N = Q.nohy ?? -1;
  if (N === 1) for (const s of [-1, 1]) for (const y of [0.2, 0.32]) obruc(s, y, 0.083, '#4a3323', 0.012);
  if (N >= 2)
    for (const s of [-1, 1])
      trim(
        g,
        D,
        (v, q) => q.set(s * HIPX + sin(v * 2 * PI) * 0.088, 0.425, -0.004 + cos(v * 2 * PI) * 0.09),
        0.022,
        N > 2 ? '#6b5641' : '#a08c6c',
        wL(s),
        10,
        12,
        (v, p, q) => q.set(p.x - s * HIPX, 0, p.z)
      );
  if (N >= 3) holene(N > 3 ? mt.kov : dark(mt.kov, 0.8), true, N > 3 ? 0.1 : 0.35);
  if (N >= 4) for (const s of [-1, 1]) kulka(s * (HIPX + 0.095), 0.3, 0.02, 0.018, mt.sv, wL(s), 1.8);
  const Ru = Q.ruce ?? -1;
  if (S.ruk && Ru >= 2) {
    if (T !== 2 && T !== 3) manzety(Ru > 2 ? '#6b5641' : '#a08c6c', 0.015);
    if (Ru >= 3 && T !== 3) predlokti(Ru > 3 ? mt.kov : dark(mt.kov, 0.8), 0.36, 0.5);
  }

  // ——— čepice ———
  const C = Q.hlava ?? -1;
  if (C >= 1 && S.head !== 'nic' && S.head !== 'natacky' && S.head !== 'kapuce') celo(C);
  if (Q.cel && S.head !== 'nic' && S.head !== 'natacky') celo(-1, true);

  // ——— pojmenované kusy, které mají vlastní znamení ———
  for (const j of Q.jm || []) JMENNE[j]?.(N_);

  /** Ozdoba čepice podle stupně: odznáček, výšivka, brýle, lampa. Výška čela záleží na tvaru čepice. */
  function celo(q: number, svitilna = false) {
    const [y, rx, rz] = (
        {
          usanka: [0.077, 0.122, 0.142],
          papacha: [0.13, 0.133, 0.154],
          helma: [0.07, 0.128, 0.146],
          cepice: [0.062, 0.102, 0.122],
          satek: [0.07, 0.1, 0.118],
          kukla: [0.07, 0.094, 0.112],
          tubetejka: [0.082, 0.1, 0.118],
          tankukla: [0.07, 0.118, 0.138],
          hornicka: [0.066, 0.124, 0.146],
          furazka: [0.082, 0.118, 0.134],
          brigadyrka: [0.066, 0.112, 0.132],
          turban: [0.09, 0.135, 0.15],
          klobouk: [0.085, 0.11, 0.128]
        } as Record<string, number[]>
      )[S.head] ?? [0.07, 0.115, 0.132],
      Y = HC.y + y;
    const pas = (h: number, c: (u: number, v: number, p: V) => RGB, m: number, o = 0.006) =>
      g.surf(
        (u, v, p) => {
          const a = (u - 0.5) * 2 * PI,
            r = o + 0.004 * sin(v * PI);
          p.set(HC.x + sin(a) * (rx + r), Y + (v - 0.5) * h + 0.012 * (1 - cos(a)) * -0.5, HC.z + cos(a) * (rz + r));
        },
        { nu: D(40), nv: 4, m, w: HEA, c: (p, u, v) => c(u, v, p) }
      );
    if (q === 1) pas(0.018, (u, v, p) => mul(lin('#4a3323'), 0.8 + 0.4 * n3(p.x * 40, p.y * 40, p.z * 40)), LE, 0.004);
    if (q === 2 || q >= 4)
      pas(
        0.04,
        (u, v, p) => {
          const i = vysivka(mt.vz, u * 13, v);
          return mul(lin(i === 2 ? mt.b : i === 1 ? mt.a : dark(S.ch || S.cb, 0.6)), 0.9);
        },
        WO
      );
    if (q === 3) {
      // letecké brýle posunuté na čelo
      pas(0.02, () => lin('#3a281b'), LE);
      for (const s of [-1, 1]) {
        g.push()
          .t(HC.x + s * 0.044, Y + 0.008, HC.z + rz * 0.93 + 0.012)
          .ry(s * 0.42)
          .rx(PI / 2 - 0.35);
        g.part(
          ME,
          HEA,
          g =>
            g.lathe(
              [
                [0.024, -0.012],
                [0.037, 0],
                [0.037, 0.018],
                [0.03, 0.022]
              ],
              mt.kov,
              { seg: 10, ao: 0 }
            ),
          0.85
        );
        g.part(LATKY.GL, HEA, g => g.at(0, 0.02, 0, g => g.cyl(0.03, 0.03, 0.003, '#1d2a30', { seg: 10, ao: 0 })), 0);
        g.pop();
      }
    }
    if (svitilna) {
      // čelovka: gumový pásek kolem čepice a svítilna, vedle ozdoby, kterou čepice už má
      const x = (Q!.hlava ?? 0) > 2 ? 0.055 : 0;
      pas(0.02, () => lin('#1e2022'), LE, 0.01);
      lampa(HC.x + x, Y + 0.01, HC.z + rz * (x ? 0.94 : 1) + 0.024, x * 6, -0.05, 0.027, HEA, 2.1, '#fff1cf', '#3a3e42');
    }
    if (q >= 4) lampa(HC.x, Y + 0.012, HC.z + rz + 0.026, 0, -0.05, 0.034, HEA, 2.4);
  }
}
