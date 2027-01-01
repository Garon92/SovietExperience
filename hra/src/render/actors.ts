// Postavy ve hře: lidé, nájemníci, psi, vlci, krysy, medvědi, kočky a sobi. Jedna postava = jedna kostěná síť (SkinnedMesh) + věc v ruce.
// Novější zbraně, oděvy, čepice, zvířata, činnosti a vzhledy soupeřů i šéfů jsou v actors2.ts, tady se jen připojují.
// Tvary skládá GB (rozšířená o hladké plochy a kosti), kreslí je wmat (rozšířený o látky: prošívání, kožešina, šum v obličeji…).
// Animace počítá kód: póza = cíle rukou a nohou → dvoukloubová IK. Chodidla y=0, čelem k +Z.
// Rychlosti při speed 1 (hra ať dá speed = skutečná / tahle): člověk chůze 1,3 m/s, běh 3,6 · nájemník 0,5 / 1,0 · pes a vlk 1,0 / 4,5 · krysa 0,4 / 1,6
// · medvěd 1,5 / 3,8 · kočka 1,3 / 3,5 · sob 1,5 / 4,5.
// sit: kořen je střed sedadla ve výšce 0,45 m · die: zůstane ležet · hand: +Z míří ven z hlavně / baterky.
// hreje: sud patří asi 0,6 m před postavu · prace: kladívko dopadá 0,6 m před ni ve výšce 0,95 m (hand = hlavička) · spi: na zádech, střed těla v kořeni, hlava k −Z.
// Věc v ruce se při hreje, prace a spi schová, kouri má cigaretu v levé. Zvířata tyhle čtyři činnosti neumí, místo nich stojí nebo sedí.
import * as THREE from 'three';
import { GB, type Odlitek } from './geo';
import { wmat, WU, WMat } from './materials';
import { rng, clamp, lerp, smooth } from '../core/rng';
import { pouzdro, remen, sitovka, svitidlo, visiTed, zalohaNa, type Svitidlo, type Visi, type Zaloha } from './zaveseno';
import { nastroje2, Nastroj, drz, rana, sedni, lehni, telo2, hlava2, tvar2, krosna, plat, povlak, zver2, Zver } from './actors2';
import { hreje, kouri, prace, spi, cigareta, uhlik, UHLIK, znaky, looks2, naZadech } from './actors2';
import { vystroj, Stup } from './vystroj';
import { pokryvka, kovStupne } from './pokryvky';
import { delkaTlumice, nastavby, ozdob, Zbr } from './zbrane';
import { KONANI, nastrojK, rekvizityK, schova, neseTed, drziNese, vekPozy, hlavaVeku } from './konani';
import type { Cinnost, Nese, Hudba, Rek } from './konani';

export type Body =
  | 'vatnik'
  | 'kabat'
  | 'kozich'
  | 'parka'
  | 'bunda'
  | 'zupan'
  | 'natelnik'
  | 'svetr'
  | 'plast'
  | 'oblek' /* gumový ochranný oblek s kapucí */
  | 'chalat'
  | 'uniforma'
  | 'cerkeska'
  | 'monterky'
  | 'maskac';
export type Head =
  | 'nic'
  | 'usanka'
  | 'satek'
  | 'cepice'
  | 'kapuce'
  | 'helma'
  | 'kukla'
  | 'natacky'
  | 'brigadyrka'
  | 'papacha'
  | 'tubetejka'
  | 'tankukla'
  | 'hornicka' /* přilba se svítící lampou */
  | 'furazka'
  | 'turban'
  | 'klobouk';
export type Face = 'oblicej' | 'vousy' | 'bryle' | 'sala' | 'respirator' | 'gp5' | 'static' | 'svarbryle' | 'obvaz' | 'kominek' | 'kukla';
export type Hand =
  | null
  | 'nuz'
  | 'sekera'
  | 'pacidlo'
  | 'hasak'
  | 'pistole'
  | 'brokovnice'
  | 'puska'
  | 'samopal'
  | 'baterka'
  | 'klice'
  | 'molotov'
  // obouruční a sečné: kladivo a krumpáč shora, kosa, hokejka a veslo kolem sebe
  | 'kladivo'
  | 'krumpac'
  | 'kosa'
  | 'hokejka'
  | 'kytara'
  | 'veslo'
  | 'kotva'
  | 'zhavice'
  | 'lopatka'
  | 'obusek'
  | 'savle'
  // střelné; kuše je tichá a zášleh nemá
  | 'revolver'
  | 'raketnice'
  | 'obrez'
  | 'kuse'
  | 'ppsh'
  | 'rpk'
  | 'sks'
  | 'svd';
export interface Look {
  kind: 'clovek' | 'najemnik' | 'pes' | 'vlk' | 'krysa' | 'medved' | 'kocka' | 'jelen' /* sob */;
  body?: Body;
  head?: Head;
  face?: Face;
  hand?: Hand;
  pack?: boolean | 'krosna' | 'avoska';
  /** zbraň, kterou má v záloze: na zádech, nebo u boku */ zal?: Zaloha;
  /** baterka nebo lampa, kterou má na sobě */ lampa?: Svitidlo;
  /** 0 mladý až 3 starý */ leta?: number;
  /** co mu zůstalo v obličeji */ stopa?: 'jizva' | 'mraz' | 'saze';
  vest?: boolean | 'plat';
  legs?: 'kalhoty' | 'valenky' | 'boty' | 'papuce' | 'holinky';
  female?: boolean;
  fat?: number;
  tall?: number;
  col?: { body?: string; head?: string; legs?: string; skin?: string; akcent?: string /* lem čepice, šerpa, výložky */; vlasy?: string };
  seed: number;
  /** false = holé ruce i v zimním */ rukavice?: boolean;
  /** co na postavě ulpělo */ povlak?: 'saze' | 'jinovatka' | 'zar';
  /** ozdoby, které má jen jedna postava */ znak?: string;
  /** účes z pasu; bez něj ho vylosuje seed */ strih?: 'ne' | 'jezek' | 'kratke' | 'patka' | 'delsi' | 'dlouhe' | 'cop';
  /** vousy z pasu; bez nich rozhoduje obličej a seed */ vous?: 'ne' | 'strniste' | 'knir' | 'kozi' | 'kratke' | 'plne' | 'dlouhe';
  /** jak dobrou výbavu má na sobě; bez toho je oblečení obyčejné */ stup?: Stup;
  /** jak dobrá je věc v ruce */ zb?: Zbr;
  /** co nese, když zrovna nic nedělá */ nese?: Nese;
  /** na co hraje */ hudba?: Hudba;
  /** co má pod sebou, když sedí mimo lavičku */ pod?: 'spalek' | 'bedna' | 'vedro';
  /** dítě má větší hlavu, starý chodí shrbený */ vek?: 'dite' | 'stary';
}
const STRIH = {
    ne: [0, 0, 0.06],
    jezek: [0, 0, 0.72],
    kratke: [1, 0, 0.95],
    patka: [2, 0, 0.95],
    delsi: [2, 1, 0.95],
    dlouhe: [2, 2, 0.95],
    cop: [3, 3, 0.95]
  },
  VOUS = { ne: -1, strniste: -1, knir: -1, kratke: 0, plne: 1, dlouhe: 2, kozi: 3 };
export type Anim =
  | 'idle'
  | 'walk'
  | 'run'
  | 'search'
  | 'aim'
  | 'attack'
  | 'shoot'
  | 'hit'
  | 'die'
  | 'sit'
  | 'talk'
  /* jen lidé: nad sudem, s cigaretou, s kladívkem u pasu, na zádech se středem těla v místě postavy */
  | 'hreje'
  | 'kouri'
  | 'prace'
  | 'spi'
  /* další z konani.ts */
  | Cinnost;
export interface Actor {
  root: THREE.Group;
  /** kolikrát při práci udeřil, zabral nebo zametl */ rany: number;
  look: Look;
  height: number;
  hand: THREE.Object3D /* ústí hlavně nebo baterka */;
  play(a: Anim, o?: { speed?: number; once?: () => void }): void;
  update(dt: number): void;
  setLook(l: Partial<Look>): void;
  setDim(v: number): void;
  /** Světlý okraj a spodní hranice jasu: vlastní postava má být poznat i ve stínu a za tmy. 0 = nic. */
  setRim(v: number): void;
  /** Kde má zrovna hlavu, v metrech ve světě. */ hlava?(): V;
  /** Jde přikrčená. */ pliz?: boolean;
  /** Je vidět jen od pasu nahoru: stojí v okně a nohy má za parapetem. */ setPul?(on: boolean): void;
  /** Tmavá linka kolem postavy, tloušťka v metrech; 0 = žádná. */
  setLinka(w: number): void;
  /** Barva, kterou postava prosvítá skrz to, co stojí před ní; null = neprosvítá. */
  setObrys(c: number | null, hrac?: boolean): void;
  dispose(): void;
}

type V = THREE.Vector3;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const { PI, sin, cos, abs, min, max, exp, sqrt, floor, round, sign, hypot, atan2 } = Math,
  pow = (a: number, b: number) => (a < 0 && b % 1 ? 0 : Math.pow(a, b));
const ss = (a: number, b: number, x: number) => smooth(clamp((x - a) / (b - a))),
  gs = (x: number, s: number) => exp((-x * x) / (s * s));

// ───────────────────────── šum
const hh = (i: number, j: number, k: number) => {
  let h = Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function n3(x: number, y: number, z: number) {
  const i = floor(x),
    j = floor(y),
    k = floor(z);
  let a = x - i,
    b = y - j,
    c = z - k;
  a = a * a * (3 - 2 * a);
  b = b * b * (3 - 2 * b);
  c = c * c * (3 - 2 * c);
  return lerp(
    lerp(lerp(hh(i, j, k), hh(i + 1, j, k), a), lerp(hh(i, j + 1, k), hh(i + 1, j + 1, k), a), b),
    lerp(lerp(hh(i, j, k + 1), hh(i + 1, j, k + 1), a), lerp(hh(i, j + 1, k + 1), hh(i + 1, j + 1, k + 1), a), b),
    c
  );
}
const f3 = (x: number, y: number, z: number) => n3(x, y, z) * 0.62 + n3(x * 2.3 + 5, y * 2.3 + 9, z * 2.3) * 0.38;

// ───────────────────────── látky (číslo ve třetí složce atributu am)
const PL = 0,
  SK = 1,
  WO = 2,
  QU = 3,
  FU = 4,
  LE = 5,
  ME = 6,
  RU = 7,
  KN = 8,
  FL = 9,
  ST = 10,
  TV = 11,
  GL = 12,
  HA = 13,
  FA = 14,
  BA = 15,
  VS = 16,
  PD = 17,
  WD = 18,
  FB = 19,
  CH = 20,
  MK = 21,
  /** kudrlinky beránka */ KR = 22,
  /** pletený severský vzor */ NV = 23,
  /** tvídová rybí kost */ TV2 = 24;
export const LATKY = { PL, SK, WO, QU, FU, LE, ME, RU, KN, FL, ST, TV, GL, HA, FA, BA, VS, PD, WD, FB, CH, MK, KR, NV, RK: TV2 };

const LIGHT = 1.8; // postavy jsou o něco světlejší než svět, aby v šeru nezanikly
// ───────────────────────── stavebnice s kostmi
type RGB = [number, number, number];
type Wf = (p: V, u: number, v: number) => number[];
type Cf = (p: V, u: number, v: number, n: V) => RGB;
interface SO {
  nu: number;
  nv: number;
  m: number;
  w: Wf | number;
  c: Cf | string;
  uv?: (p: V, u: number, v: number) => [number, number];
  k?: number;
  e?: number;
  flip?: boolean;
  sw?: boolean; /* vlas jde podél u */
}
const tc = new THREE.Color(),
  linc: Record<string, RGB> = {};
const lin = (h: string): RGB => (linc[h] ||= (tc.set(h), [tc.r, tc.g, tc.b]));
const mixc = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mul = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];
/** Barva s malířskou nerovností; f = další násobek podle místa. */
const tone = (h: string, amp = 0.16, fr = 7, f?: (p: V, u: number, v: number) => number): Cf => {
  const b = lin(h);
  return (p, u, v) => mul(b, (1 + (f3(p.x * fr + 3.1, p.y * fr, p.z * fr + 7) - 0.5) * 2 * amp) * (f ? f(p, u, v) : 1));
};
class SB extends GB {
  bi: number[] = [];
  bw: number[] = [];
  am: number[] = [];
  /** Trojúhelníky. Hladké plochy vrcholy sdílejí (třetina práce při stavbě i pro kartu), ostatní tvary jdou po řadě. */
  private ix: number[] = [];
  private po = 0;
  private wt(w: number[]) {
    this.bi.push(w[0] ?? 0, w[2] ?? 0, w[4] ?? 0, w[6] ?? 0);
    this.bw.push(w[1] ?? 0, w[3] ?? 0, w[5] ?? 0, w[7] ?? 0);
  }
  /** Vrcholy, které ještě v žádném trojúhelníku nejsou, jdou po třech za sebou. */
  private rada() {
    for (const n = this.pos.length / 3; this.po < n; this.po++) this.ix.push(this.po);
  }
  /** Přidá vrcholy, na které se budou trojúhelníky odkazovat; vrátí číslo prvního. */
  private vrcholy(P: V[], N: V[], C: RGB[], W: number[][], A: [number, number][], m: number, k: number, e: number): number {
    this.rada();
    const z = this.po;
    for (let i = 0; i < P.length; i++) {
      const p = P[i],
        n = N[i],
        q = C[i];
      this.pos.push(p.x, p.y, p.z);
      this.nor.push(n.x, n.y, n.z);
      this.col.push(q[0], q[1], q[2]);
      this.emi.push(e);
      this.wt(W[i]);
      this.am.push(A[i][0], A[i][1], m, k);
    }
    this.po += P.length;
    return z;
  }
  /** Hladká plocha f(u,v); vektor du×dv míří ven (flip = naopak). */
  surf(f: (u: number, v: number, o: V) => void, o: SO) {
    const { nu, nv } = o,
      P: V[] = [],
      N: V[] = [],
      C: RGB[] = [],
      W: number[][] = [],
      A: [number, number][] = [],
      a = V3(),
      b = V3(),
      c = V3(),
      d = V3(),
      e = 2e-3,
      col = typeof o.c === 'string' ? tone(o.c) : o.c,
      wf =
        typeof o.w === 'number'
          ? (() => {
              const x = [o.w as number, 1];
              return () => x;
            })()
          : o.w;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv,
          p = V3(),
          n = V3();
        f(u, v, p);
        const at = (v: number) => {
          f(u + e, v, a);
          f(u - e, v, b);
          f(u, v + e, c);
          f(u, v - e, d);
          n.crossVectors(a.sub(b), c.sub(d));
        };
        at(v);
        if (n.lengthSq() < 1e-15) at(v < 0.5 ? v + 0.04 : v - 0.04);
        if (n.lengthSq() < 1e-17) n.set(0, 1, 0);
        n.normalize();
        if (o.flip) n.negate();
        P.push(p);
        N.push(n);
        C.push(col(p, u, v, n));
        W.push(wf(p, u, v));
        A.push(o.uv ? o.uv(p, u, v) : [u, v]);
      }
    if (!o.uv) {
      let lu = 0,
        lv = 0;
      for (let j = 0; j <= nv; j++) {
        let q = 0;
        for (let i = 0; i < nu; i++) q += P[j * (nu + 1) + i].distanceTo(P[j * (nu + 1) + i + 1]);
        lu = max(lu, q);
      }
      for (let i = 0; i <= nu; i++) {
        let q = 0;
        for (let j = 0; j < nv; j++) q += P[j * (nu + 1) + i].distanceTo(P[(j + 1) * (nu + 1) + i]);
        lv = max(lv, q);
      }
      for (const a of A) {
        const x = a[0] * lu,
          y = a[1] * lv;
        if (o.sw) {
          a[0] = y;
          a[1] = x;
        } else {
          a[0] = x;
          a[1] = y;
        }
      }
    }
    const z = this.vrcholy(P, N, C, W, A, o.m, o.k ?? 0, o.e ?? 0),
      tri = (i: number, j: number, k: number) => {
        a.subVectors(P[j], P[i]);
        b.subVectors(P[k], P[i]);
        if (c.crossVectors(a, b).lengthSq() >= 1e-13) this.ix.push(z + i, z + j, z + k);
      };
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = j * (nu + 1) + i,
          r = q + 1,
          s = r + nu + 1,
          t = q + nu + 1;
        if (o.flip) {
          tri(q, s, r);
          tri(q, t, s);
        } else {
          tri(q, r, s);
          tri(q, s, t);
        }
      }
    return this;
  }
  /** Provaz / pásek / límec: průřez ra×rb tažený po dráze, out = kam míří „ven“. */
  rope(path: (v: number, o: V) => void, r: (v: number, a: number) => [number, number], out: (v: number, p: V, o: V) => void, o: SO & { n?: number }) {
    const P = V3(),
      T = V3(),
      Q = V3(),
      N = V3(),
      B = V3();
    return this.surf((u, v, q) => {
      path(v, P);
      path(v + 1e-3, T);
      path(v - 1e-3, Q);
      T.sub(Q).normalize();
      out(v, P, N);
      N.addScaledVector(T, -N.dot(T)).normalize();
      B.crossVectors(T, N);
      const a = u * PI * 2,
        [ra, rb] = r(v, a),
        k = o.n ? 1 + (n3(P.x * 60 + cos(a) * 2, P.y * 60 + sin(a) * 2, P.z * 60) - 0.5) * o.n : 1;
      q.copy(P)
        .addScaledVector(N, cos(a) * ra * k)
        .addScaledVector(B, sin(a) * rb * k);
    }, o);
  }
  /** Běžné tvary GB (kvádr, válec…) dostanou kost a látku. */
  part(m: number, w: Wf | number, f: (g: SB) => void, k = 0) {
    const i0 = this.pos.length / 3,
      p = V3(),
      n = V3();
    f(this);
    for (let i = i0; i < this.pos.length / 3; i++) {
      p.fromArray(this.pos, i * 3);
      n.fromArray(this.nor, i * 3);
      this.wt(typeof w === 'number' ? [w, 1] : w(p, 0, 0));
      this.am.push(abs(n.x) > 0.7 ? p.z : p.x, abs(n.y) > 0.7 ? p.z : p.y, m, k);
    }
    return this;
  }
  /** Hladké tělo z implicitní plochy (surface nets): svaly a klouby do sebe přecházejí plynule. */
  iso(
    f: (x: number, y: number, z: number) => number,
    lo: number[],
    hi: number[],
    st: number[],
    m: number,
    w: Wf,
    c: Cf,
    uv: (p: V, n: V) => [number, number]
  ) {
    const [nx, ny, nz] = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / st[k]) + 1),
      F = new Float32Array(nx * ny * nz),
      I = (i: number, j: number, k: number) => i + nx * (j + ny * k),
      id = new Int32Array(nx * ny * nz).fill(-1),
      P: V[] = [],
      N: V[] = [],
      C: RGB[] = [],
      W: number[][] = [],
      A: [number, number][] = [],
      e = 0.005;
    for (let k = 0; k < nz; k++)
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[I(i, j, k)] = f(lo[0] + i * st[0], lo[1] + j * st[1], lo[2] + k * st[2]);
    const g = V3(),
      grad = (p: V, o: V) =>
        o.set(f(p.x + e, p.y, p.z) - f(p.x - e, p.y, p.z), f(p.x, p.y + e, p.z) - f(p.x, p.y - e, p.z), f(p.x, p.y, p.z + e) - f(p.x, p.y, p.z - e));
    for (let k = 0; k < nz - 1; k++)
      for (let j = 0; j < ny - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          let n = 0,
            X = 0,
            Y = 0,
            Z = 0;
          for (let a = 0; a < 8; a++)
            for (let q = 0; q < 3; q++) {
              if ((a >> q) & 1) continue;
              const b = a | (1 << q),
                u = F[I(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))],
                v = F[I(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))];
              if (u < 0 === v < 0) continue;
              const t = u / (u - v);
              X += (a & 1) + (q === 0 ? t : 0);
              Y += ((a >> 1) & 1) + (q === 1 ? t : 0);
              Z += (a >> 2) + (q === 2 ? t : 0);
              n++;
            }
          if (!n) continue;
          const p = V3(lo[0] + (i + X / n) * st[0], lo[1] + (j + Y / n) * st[1], lo[2] + (k + Z / n) * st[2]);
          for (let r = 0; r < 2; r++) {
            const d = f(p.x, p.y, p.z);
            grad(p, g);
            const l = g.length() / (2 * e);
            if (l > 0.2) p.addScaledVector(g.normalize(), clamp(-d / l, -st[0] * 0.5, st[0] * 0.5));
          }
          p.y = max(p.y, 0.001);
          const q = V3();
          grad(p, q).normalize();
          id[I(i, j, k)] = P.length;
          P.push(p);
          N.push(q);
          C.push(c(p, 0, 0, q));
          W.push(w(p, 0, 0));
          A.push(uv(p, q));
        }
    const z = this.vrcholy(P, N, C, W, A, m, 0, 0),
      quad = (a: number, b: number, c: number, d: number, up: boolean) => {
        if (a < 0 || b < 0 || c < 0 || d < 0) return;
        if (!up) [b, d] = [d, b];
        const kratsi = P[a].distanceToSquared(P[c]) < P[b].distanceToSquared(P[d]);
        a += z;
        b += z;
        c += z;
        d += z;
        if (kratsi) this.ix.push(a, b, c, a, c, d);
        else this.ix.push(a, b, d, b, c, d);
      };
    for (let k = 1; k < nz - 1; k++)
      for (let j = 1; j < ny - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          const o = F[I(i, j, k)] < 0,
            q = (a: number, b: number, c: number) => id[I(i - a, j - b, k - c)];
          if (o !== F[I(i + 1, j, k)] < 0) quad(q(0, 1, 1), q(0, 0, 1), q(0, 0, 0), q(0, 1, 0), o);
          if (o !== F[I(i, j + 1, k)] < 0) quad(q(1, 0, 1), q(1, 0, 0), q(0, 0, 0), q(0, 0, 1), o);
          if (o !== F[I(i, j, k + 1)] < 0) quad(q(1, 1, 0), q(0, 1, 0), q(0, 0, 0), q(1, 0, 0), o);
        }
    return this;
  }
  /** Chomáče: malé jehlany trčící z plochy, dělají chlupatý obrys. */
  tufts(n: number, at: (i: number, p: V, d: V) => void, len: number, wid: number, h: string | Cf, w: Wf | number, m = FU) {
    const p = V3(),
      d = V3(),
      s = V3(),
      t = V3(),
      q = V3();
    for (let i = 0; i < n; i++) {
      at(i, p, d);
      d.normalize();
      const b = typeof h === 'string' ? lin(h) : h(p, 0, 0, d);
      s.set(d.y, -d.z, d.x).cross(d).normalize();
      t.crossVectors(d, s);
      const L = len * (0.6 + this.r() * 0.8),
        W = wid * (0.7 + this.r() * 0.6),
        k = 0.84 + this.r() * 0.42,
        a0 = this.r() * 6,
        V: V[] = [0, 1, 2].map(j =>
          V3()
            .copy(p)
            .addScaledVector(s, cos(a0 + j * 2.094) * W)
            .addScaledVector(t, sin(a0 + j * 2.094) * W)
            .addScaledVector(d, -0.004)
        );
      q.copy(p).addScaledVector(d, L);
      const ww = typeof w === 'number' ? [w, 1] : w(p, 0, 0);
      for (let j = 0; j < 3; j++) {
        const A = V[j],
          B = V[(j + 1) % 3],
          nn = V3().crossVectors(V3().subVectors(B, A), V3().subVectors(q, A)).normalize().addScaledVector(d, 0.5).normalize();
        [A, B, q].forEach((P, l) => {
          const c = k * (l == 2 ? 1.18 : 0.8);
          this.pos.push(P.x, P.y, P.z);
          this.nor.push(nn.x, nn.y, nn.z);
          this.col.push(b[0] * c, b[1] * c, b[2] * c);
          this.emi.push(0);
          this.wt(ww);
          this.am.push(P.x * 2 + j * 0.02, l == 2 ? L : 0, m, 0);
        });
      }
    }
    return this;
  }
  /** Zapečené stíny od ostatních částí těla (koule) a ztmavení k zemi. */
  bake(S: number[][], top: number, foot = 0.7) {
    for (let i = 0; i < this.pos.length; i += 3) {
      const x = this.pos[i],
        y = this.pos[i + 1],
        z = this.pos[i + 2],
        a = this.nor[i],
        b = this.nor[i + 1],
        c = this.nor[i + 2];
      let o = 0;
      for (const s of S) {
        const X = s[0] - x,
          Y = s[1] - y,
          Z = s[2] - z,
          D = sqrt(X * X + Y * Y + Z * Z),
          r = s[3];
        if (D < r * 1.12 || D > r * 5) continue;
        const k = (a * X + b * Y + c * Z) / D;
        if (k > -0.15) o += ((k + 0.15) * r * r) / (D * D);
      }
      const g = (1 / (1 + o * 1.05)) * lerp(foot, 1.06, ss(0, top * 0.72, y)) * (0.9 + 0.13 * b) * LIGHT;
      for (let j = 0; j < 3; j++) this.col[i + j] *= g;
    }
    return this;
  }
  done(skin: boolean) {
    this.rada();
    const g = super.build(),
      F = THREE.Float32BufferAttribute;
    g.setIndex(this.ix);
    g.setAttribute('am', new F(this.am, 4));
    if (skin) {
      g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(this.bi, 4));
      g.setAttribute('skinWeight', new F(this.bw, 4));
    }
    g.computeBoundingBox();
    return g;
  }
}

// ───────────────────────── materiál: wmat + látky postav. Vzory jsou v souřadnicích těla (neplavou, když postava jde).
const F_PARS = `
varying vec4 vAm; varying vec3 vLp,vLn; uniform float uATime,uSeed,uTv,uRim;
float ah(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float an(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ah(i),ah(i+vec2(1.,0.)),f.x),mix(ah(i+vec2(0.,1.)),ah(i+vec2(1.,1.)),f.x),f.y); }
float ael(vec2 p,vec2 c,vec2 r){ return length((p-c)/r); }`;
const F_COL = `
int aI=int(vAm.z+.5); vec2 aU=vAm.xy; float aK=vAm.w,aH=0.,aGl=.05,aGp=8.; vec3 aEm=vec3(0.);
float aPx=max(length(dFdx(vViewPosition)),length(dFdy(vViewPosition)));
{ vec4 s1=texture2D(uNoise,vec2(vLp.x+vLp.z*.73,vLp.y*.6)*1.1+uSeed*.37),s2=texture2D(uNoise,vec2(vLp.z*.9-vLp.x*.7,vLp.y*.8)*3.7+uSeed*.71);
  float sf=(aI==1||aI==14||aI==12||aI==11)?.3:1.;
  diffuseColor.rgb*=mix(1.,(.80+.40*s1.r)*(.82+.36*s2.r),sf); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.62,.50),s1.a*.36*sf);
  float cr=an(vec2(aU.x*12.+aU.y*8.,aU.y*17.-aU.x*5.));
  if(aI==2){ float w=an(aU*420.)*.5+an(aU*vec2(150.,90.))*.5,f=1.-smoothstep(.002,.009,aPx),c=an(vec2(aU.x*9.+aU.y*13.,aU.y*21.)); diffuseColor.rgb*=(1.+(w-.5)*.4*f)*(.84+.32*c); aH=w*.0016*f+c*.008; }
  else if(aI==3){ vec2 q=aU+vec2((an(aU*vec2(9.,14.))-.5)*.008,0.); float w=abs(sin(3.14159*q.x/.054)),pk=an(vec2(aU.x*20.,aU.y*64.)),f=1.-smoothstep(.016,.034,aPx); diffuseColor.rgb*=mix(1.,(.52+.60*smoothstep(0.,.6,w))*(.86+.28*pk),f*.95); aH=(pow(w,.55)*.011+(pk-.5)*.005*(1.1-w))*f+cr*.004; }
  else if(aI==4){ float a=an(vec2(aU.x*230.,aU.y*30.)),b=an(vec2(aU.x*85.+7.,aU.y*22.+an(aU*40.)*2.)),c=an(aU*vec2(46.,34.)+3.),f=1.-smoothstep(.003,.012,aPx),t=mix(.5,a*.5+b*.5,f); diffuseColor.rgb*=.60+.42*t+.38*c; aH=t*.006*f+c*.012; }
  else if(aI==5){ float w=an(aU*vec2(90.,70.)); diffuseColor.rgb*=.76+.36*cr+.14*w; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.65+.012,smoothstep(.60,.92,s2.g*.45+cr*.55)*.55); aH=cr*.006+w*.0012; aGl=.30*(1.-aK); aGp=15.; }
  else if(aI==18){ float g=an(vec2(aU.x*170.+an(aU*vec2(20.,9.))*4.,aU.y*9.)),h=an(vec2(aU.x*60.,aU.y*5.+3.)); diffuseColor.rgb*=.62+.34*g+.36*h; aH=g*.0012; aGl=.26; aGp=18.; }
  else if(aI==6){ float r=smoothstep(.45,.8,s1.a*.5+s2.r*.55); diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.4*s2.b),vec3(.17,.068,.030)*(.6+.8*s2.g),r*.55*(1.-aK)); aGl=.55*(1.-r*.7); aGp=24.; }
  else if(aI==7){ diffuseColor.rgb*=.80+.36*cr; aGl=.26; aGp=12.; aH=cr*.008; }
  else if(aI==8){ float s=aU.x/.016,q=abs(fract(s)-.5)*2.,r=fract(aU.y/.013+q*.55),f=1.-smoothstep(.005,.013,aPx); diffuseColor.rgb*=mix(.95,.52+.60*(1.-q)+.20*r,f)*(.85+.3*an(aU*30.)); aH=(1.-q*q)*.0045*f; }
  else if(aI==9){ vec2 g=aU/.060; g.x+=.5*mod(floor(g.y),2.); vec2 id=floor(g),q=fract(g)-.5; float h=ah(id+3.1),h2=ah(id+7.7); q+=(vec2(ah(id),h2)-.5)*.26; float a=atan(q.y,q.x)+h*6.28,d=length(q)/(.30+.10*h2),pe=.90+.12*cos(a*5.),fl=smoothstep(pe,pe-.16,d); vec2 l=mat2(cos(h*6.28),sin(h*6.28),-sin(h*6.28),cos(h*6.28))*q; float lf=smoothstep(1.,.6,length((l-vec2(.34,.03))/vec2(.16,.075)))+smoothstep(1.,.6,length((l+vec2(.33,.06))/vec2(.15,.07)));
    vec3 b=diffuseColor.rgb,fc=h<.45?vec3(.40,.050,.040):h<.75?vec3(.50,.26,.070):vec3(.60,.53,.40); if(b.r>b.g*2.2&&fc.g<.06)fc=vec3(.58,.49,.35); b=mix(b,vec3(.070,.125,.060),min(lf,1.)*.8); b=mix(b,fc*(.55+.55*smoothstep(0.,.8,d))*(.85+.3*an(q*30.)),fl*.92); b=mix(b,vec3(.42,.27,.08),smoothstep(.30,.18,d)*.8); diffuseColor.rgb=mix(b,mix(diffuseColor.rgb,vec3(.32,.16,.09),.28),smoothstep(.02,.05,aPx)); aH=cr*.008; diffuseColor.rgb*=.78+.42*cr; }
  else if(aI==10){ float w=aU.y/.034+(an(aU*18.)-.5)*.35,f=1.-smoothstep(.016,.034,aPx),k=smoothstep(.42,.54,fract(w))*smoothstep(1.,.93,fract(w)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.040,.055,.095),mix(.42,k,f)*.9); aH=cr*.007; diffuseColor.rgb*=.80+.38*cr; }
  else if(aI==16){ float w=aU.x/.032+(an(aU*14.)-.5)*.22,f=1.-smoothstep(.014,.03,aPx),k=smoothstep(.60,.70,fract(w))*smoothstep(1.,.92,fract(w)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.42,.36,.27),diffuseColor.rgb*.35,step(.16,dot(diffuseColor.rgb,vec3(.33)))),mix(.3,k,f)*.72); aH=cr*.008; diffuseColor.rgb*=.78+.42*cr; }
  else if(aI==17){ vec2 w=fract(aU/.056); float f=1.-smoothstep(.02,.05,aPx); vec2 k=smoothstep(vec2(.52),vec2(.60),w)*smoothstep(vec2(1.),vec2(.92),w),l=smoothstep(.05,.0,abs(w-.25)); diffuseColor.rgb*=mix(.7,1.-.36*k.x-.36*k.y,f); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.40,.24),max(l.x,l.y)*.6*f); aH=an(aU*vec2(24.,30.))*.006; }
  else if(aI==13){ float a=an(vec2(aU.x*260.,aU.y*30.)),b=an(vec2(aU.x*80.+3.,aU.y*16.)),f=1.-smoothstep(.003,.012,aPx),t=mix(.5,a*.55+b*.45,f); diffuseColor.rgb*=.55+.85*t; aH=t*.006*f+b*.004; aGl=.10; aGp=12.; }
  else if(aI==12){ float d=length(aU); diffuseColor.rgb*=.5+.5*d; aGl=1.8; aGp=50.; aEm+=vec3(.62,.72,.80)*(smoothstep(.42,.12,length(aU-vec2(-.30,.40)))*.34+smoothstep(.20,.05,length(aU-vec2(.36,-.34)))*.12); }
  else if(aI==11){ // nájemník: celý obličej je televizní šum, okraj se rozpadá do kůže
    float fr=floor(uATime*22.),f=1.-smoothstep(.006,.02,aPx); vec2 p=vec2(aU.x/.95,(aU.y+.05)/.88); float r=pow(pow(abs(p.x),2.4)+pow(abs(p.y),2.4),.4167)+(an(aU*7.+fr*.37)-.5)*.20*f, on=smoothstep(.0,.02,vLp.z)*smoothstep(1.02,.90,r);
    vec2 c=floor((aU*.5+.5)*vec2(34.,46.)); float n=ah(c+vec2(mod(fr*7.13,97.),mod(fr*3.71,89.)+uSeed*31.)),bg=an(aU*vec2(2.0,2.8)+vec2(uSeed*17.,uATime*6.)),ba=smoothstep(.20,0.,abs(fract(aU.y*.40-uATime*.37+uSeed)-.5)),sc=.80+.20*sin(aU.y*92.);
    float s=mix(.42+.3*bg,pow(n,1.7),.35+.6*f)*(.50+.80*bg)+ba*.32; float hi=.55+.45*an(vec2(uATime*2.3,uSeed*9.)); vec2 e=vec2(abs(aU.x)-.37,aU.y-.15); s*=1.-.72*hi*smoothstep(1.15,.45,length(e/vec2(.22,.15))); s*=1.-.62*hi*smoothstep(1.1,.4,length((aU+vec2(0.,.46))/vec2(.28,.085))); s*=1.-.25*smoothstep(.12,.02,abs(aU.x))*step(-.3,aU.y)*step(aU.y,.1);
    aEm+=mix(vec3(.07,.19,.48),vec3(.70,.87,1.),clamp(s*1.3,0.,1.))*(.22+2.3*s)*sc*on*(.88+.12*sin(uATime*31.+uSeed*50.)); diffuseColor.rgb*=mix(1.,.10,on)*mix(1.,.45,smoothstep(.0,.02,vLp.z)*smoothstep(1.35,.95,r)); }
  else if(aI==19){ vec3 p=vLp; float wy=aU.x,x=abs(p.x),f=1.-smoothstep(.003,.012,aPx),t=mix(an(vec2(p.z*24.+an(p.yz*34.)*1.6,(p.y+x*.8)*210.)),an(vec2((p.z*.9+x)*240.,p.y*24.+an(p.zy*34.)*1.6)),wy),c=mix(an(vec2(p.z*15.+3.,p.y*52.+x*34.)),an(vec2((p.z+x)*58.,p.y*14.)),wy); t=mix(.5,t,f); diffuseColor.rgb*=.46+.50*t+.62*c; aH=(t*.003+c*.007)*(1.-smoothstep(.002,.006,aPx)); aGl=.07; aGp=9.; }
  else if(aI==20){ // chalát: široké barevné pruhy s roztřepeným okrajem
    float x=aU.x/.158+(an(vec2(aU.x*44.,aU.y*60.))-.5)*.09+(an(vec2(aU.x*9.,aU.y*5.))-.5)*.16,q=fract(x),f=1.-smoothstep(.03,.08,aPx); vec3 b=diffuseColor.rgb,d=b.r>b.b*1.25?vec3(.050,.115,.185):vec3(.290,.050,.036),e=vec3(.50,.39,.21);
    float k=smoothstep(.36,.40,q)*smoothstep(.70,.66,q),l=smoothstep(.33,.36,q)*smoothstep(.41,.38,q)+smoothstep(.65,.68,q)*smoothstep(.73,.70,q),m=smoothstep(.82,.85,q)*smoothstep(.98,.95,q);
    b=mix(b,d,k*f); b=mix(b,e,clamp(l+m*.85,0.,1.)*f); diffuseColor.rgb=b*(.76+.44*cr); aH=cr*.008; aGl=.12; aGp=10.; }
  else if(aI==21){ // zimní maskáč: ostré šedohnědé fleky na bílé
    vec2 q=aU*vec2(1.,.82); float a=an(q*12.+uSeed*9.),b=an(q*vec2(33.,27.)+4.),k=smoothstep(.585,.62,a*.70+b*.30),f=1.-smoothstep(.03,.08,aPx); diffuseColor.rgb*=.84+.30*cr; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.40,.385,.32),mix(.25,k,f)*.92); aH=cr*.010; }
  else if(aI==22){ // beránek: drobné kudrlinky, světlé hřbety a tmavé stíny
    vec2 q=aU*62.,i=floor(q),z=fract(q),w=vec2(9.); float d=9.,h=0.,f=1.-smoothstep(.006,.022,aPx); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)),r=o+vec2(ah(i+o),ah(i+o+17.3))-z; float l=dot(r,r); if(l<d){ d=l; w=r; h=ah(i+o+5.1); } }
    d=sqrt(d); float s=.5+.5*sin(atan(w.y,w.x)+d*11.+h*6.28); diffuseColor.rgb*=mix(1.,(.34+1.15*s*s)*(1.12-.55*d)*(.72+.6*h),f); aH=((.8-d)*.010+s*.0035)*f; aGl=.10+.22*aK; aGp=10.; }
  else if(aI==23){ // pletený vzor po očkách: klikaté linky a kosočtverce s červeným jádrem
    float y=vLp.y-1.632,ok=.0058,f=1.-smoothstep(.003,.010,aPx); vec2 o=vec2(floor(aU.x/ok)+.5,floor(y/ok)+.5),z=vec2(fract(aU.x/ok),fract(y/ok)); float k=abs(fract(o.x/12.)-.5)*2.,t=(o.y*ok-.088)/.042,m=abs(t-.5)*2.; vec3 bi=mix(vec3(.62,.57,.47),vec3(.72,.42,.08),aK),cv=mix(vec3(.40,.050,.036),vec3(.30,.20,.05),aK);
    if(t>0.&&t<1.){ if(abs(k+m-1.)<.21) diffuseColor.rgb=bi; else if(k+m<.42) diffuseColor.rgb=cv; } else if((t<-.12&&t>-.26)||(t>1.12&&t<1.26)) diffuseColor.rgb=bi; else if(t>1.36&&t<1.52&&mod(o.x,3.)<1.) diffuseColor.rgb=bi;
    float v=abs(z.x-.5)*2.,r=fract(z.y+v*.5); diffuseColor.rgb*=mix(1.,.62+.42*r+.16*(1.-v),f)*(.86+.28*an(aU*30.)); aH=(1.-v*v)*.0022*f; }
  else if(aI==24){ // rybí kost
    float s=aU.x/.018,q=fract(s),z=abs(q-.5)*2.,f=1.-smoothstep(.002,.007,aPx),l=abs(fract((aU.y+z*.009)/.0062)-.5)*2.; diffuseColor.rgb*=mix(1.,.62+.72*smoothstep(.25,.75,l),f)*(.86+.28*cr); aH=l*.0007*f; }
  if(uTv>0.&&aI!=11){ vec3 d=vec3(0.,1.585,.20)-vLp; float q=dot(d,d); aEm+=diffuseColor.rgb*vec3(.55,.95,1.75)*uTv*(.72+.28*an(vec2(uATime*13.,uSeed*7.)))*max(dot(normalize(d),normalize(vLn))+.12,0.)/(1.+q*22.); }
  if(aI==14||aI==15||aI==1){ aGl=.09; aGp=8.; }
  if(aI==14||aI==15){ float fr=smoothstep(.0,.03,vLp.z); vec2 q=vec2(abs(aU.x),aU.y); float md=mod(aK+.01,10.),fe=step(9.5,mod(aK+.01,20.)),le=floor(mod(aK+.01,100.)/20.),st=floor(mod(aK+.01,1000.)/100.); vec3 sk=diffuseColor.rgb;
    sk*=1.-.30*smoothstep(1.35,.30,ael(q,vec2(.37,.16),vec2(.25,.14)))*fr; sk*=1.+.16*smoothstep(1.,.2,ael(q,vec2(.46,-.10),vec2(.20,.13)))*fr+.14*smoothstep(1.,.2,ael(aU,vec2(0.,.0),vec2(.07,.22)))*fr;
    sk=mix(sk,sk*vec3(1.24,.76,.64),fr*(smoothstep(1.2,.2,ael(q,vec2(.52,-.14),vec2(.26,.18)))*.5+smoothstep(1.2,.2,ael(aU,vec2(0.,-.12),vec2(.15,.14)))*.55));
    float ey=smoothstep(1.,.72,ael(q,vec2(.36,.140),vec2(.150,.052))); sk=mix(sk,vec3(.30,.26,.215),ey*fr*.6); sk=mix(sk,vec3(.030,.024,.019),smoothstep(1.,.55,ael(q,vec2(.352,.145),vec2(.072,.060)))*fr*.95); sk*=1.-.70*smoothstep(1.,.35,ael(q,vec2(.36,.192+(.36-q.x)*.10),vec2(.18,.026)))*fr; sk*=1.-.22*smoothstep(1.,.3,abs(length((q-vec2(.36,.15))/vec2(.21,.15))-1.)*4.)*step(aU.y,.12)*fr;
    sk*=1.-.55*smoothstep(1.,.45,ael(q,vec2(.37,.335+(q.x-.37)*-.20),vec2(.24-.03*fe,.052-.022*fe)))*fr;
    sk*=1.-.34*smoothstep(1.,.3,ael(q,vec2(.155,-.12),vec2(.055,.16)))*fr; sk*=1.-.55*smoothstep(1.,.3,ael(q,vec2(.075,-.240),vec2(.065,.036)))*fr; sk*=1.-.30*smoothstep(1.,.2,ael(aU,vec2(0.,-.300),vec2(.17,.045)))*fr;
    vec3 lp=mix(sk*vec3(1.05,.64,.56),vec3(.26,.055,.048),fe*.55); sk=mix(sk,lp,smoothstep(1.,.5,ael(aU,vec2(0.,-.475),vec2(.27,.085)))*fr*.8); sk*=1.-.66*smoothstep(1.,.35,ael(aU,vec2(0.,-.465),vec2(.29,.026)))*fr; sk*=1.-.30*smoothstep(1.,.3,ael(aU,vec2(0.,-.62),vec2(.20,.06)))*fr;
    sk*=1.-.26*smoothstep(1.,.3,abs(length((q-vec2(-.05,-.42))/vec2(.46,.40))-1.)*7.)*step(aU.y,-.12)*fr*(1.-fe); sk*=1.-.16*(1.-fe)*smoothstep(.6,.1,abs(sin((aU.y+aU.x*aU.x*.12)*34.)))*smoothstep(.40,.52,aU.y)*smoothstep(.85,.70,aU.y)*smoothstep(.6,.3,q.x)*fr;
    if(md>.5) sk*=1.-(.30+.22*an(aU*90.))*smoothstep(-.18,-.42,aU.y+abs(aU.x)*.12)*fr;
    if(le>1.5){ // roky: propadlé tváře, váčky, rýhy od nosu, čelo a vějířky u očí
      float L=(le-1.)*.5*fr,f=1.-smoothstep(.003,.011,aPx),y=(-.20-aU.y)/.44,n=an(aU*vec2(7.,5.)+uSeed*3.);
      sk*=1.-.40*L*smoothstep(1.1,.25,ael(q,vec2(.63,-.36),vec2(.21,.27))); sk*=1.+.16*L*smoothstep(1.,.2,ael(q,vec2(.58,-.03),vec2(.24,.12)));
      sk*=1.-.50*L*smoothstep(.040,.006,abs(q.x-(.20+.23*pow(clamp(y,0.,1.),.75))))*smoothstep(-.02,.15,y)*smoothstep(1.05,.75,y);
      sk*=1.-.42*L*smoothstep(.30,.05,abs(ael(q,vec2(.36,.115),vec2(.17,.115))-1.))*smoothstep(.10,.03,aU.y);
      float w=abs(fract((aU.y-.045*cos(aU.x*3.2)+.02*n)*9.)-.5)*2.; sk*=1.-.44*L*smoothstep(.72,.98,w)*smoothstep(.42,.50,aU.y)*smoothstep(.86,.74,aU.y)*smoothstep(.62,.40,q.x)*(.55+.7*n);
      vec2 e=q-vec2(.50,.135); float r=length(e),a=atan(e.y,e.x); sk*=1.-.46*L*f*smoothstep(.55,.95,abs(sin(a*7.5+1.57)))*smoothstep(.06,.11,r)*smoothstep(.27,.17,r)*smoothstep(.85,.55,abs(a));
      sk=mix(sk,vec3(dot(sk,vec3(.36,.42,.22)))*vec3(1.09,.99,.88),.20*L); }
    if(st>.5&&st<1.5){ // jizva přes obočí a tvář, stažená stehy
      float x=aU.x-(.44+.055*sin(aU.y*5.+.6)),d=abs(x),m=smoothstep(-.56,-.44,aU.y)*smoothstep(.58,.44,aU.y)*fr; sk=mix(sk,sk*vec3(1.16,.92,.88)+.02,smoothstep(.10,.03,d)*m*.8);
      sk=mix(sk,vec3(.30,.075,.058),smoothstep(.026,.008,d+.012*an(aU*vec2(9.,26.)))*m*.92); sk*=1.-.42*m*smoothstep(.085,.06,d)*smoothstep(.30,.42,abs(fract(aU.y*7.5)-.5)); aH+=smoothstep(.05,.0,d)*m*.0016; }
    else if(st>1.5&&st<2.5){ // omrzliny na nose a na lících
      float n=an(aU*9.+4.)*.6+an(aU*23.)*.4,m=max(smoothstep(1.25,.35,ael(aU,vec2(0.,-.13),vec2(.17,.16))+n*.55),smoothstep(1.25,.35,ael(q,vec2(.58,-.13),vec2(.24,.17))+n*.75))*fr;
      sk=mix(sk,vec3(.27,.075,.060),m*.72); sk=mix(sk,vec3(.10,.035,.036),smoothstep(.62,.95,m)*smoothstep(.45,.65,n)*.6); }
    else if(st>2.5){ // saze, co už nepustí
      float n=an(aU*vec2(6.,4.)+9.)*.65+an(aU*vec2(19.,13.))*.35; sk=mix(sk,vec3(.026,.023,.020),fr*.58*smoothstep(.42,.86,n+.14*smoothstep(1.2,.2,ael(q,vec2(.55,-.22),vec2(.3,.3))))); }
    if(aI==15){ float rn=pow(pow(abs(aU.x)/.70,3.)+pow(abs(aU.y-.155)/.20,3.),.333),sl=smoothstep(1.,.86,rn)*fr; float s=aU.x/.13,k=abs(fract(s)-.5)*2.,f=1.-smoothstep(.003,.010,aPx); float kq=floor((aK+.01)/1000.); /* kukla z batohu: vlna a obšití průzoru podle jakosti */ vec3 kb=kq==1.?vec3(.075,.064,.050):kq==3.?vec3(.016,.034,.052):kq==4.?vec3(.040,.024,.056):kq==5.?vec3(.012,.011,.012):vec3(.026,.027,.030),kl=kq==4.?vec3(.52,.54,.58):kq==5.?vec3(.62,.36,.06):vec3(.16,.022,.018); vec3 kn=kb*(.7+.9*(1.-k)*f+.5*an(aU*7.)); if(kq>1.5) kn=mix(kn,kl,smoothstep(1.24,1.16,rn)*fr); diffuseColor.rgb=mix(kn,sk*.92,sl); aH=(1.-k)*.003*f*(1.-sl); } else diffuseColor.rgb=sk; }
}`;
const F_BUMP = `
if(aH!=0.){ vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float dt=dot(sx,r1); vec3 g=sign(dt)*(dFdx(aH)*r1+dFdy(aH)*r2); normal=normalize(abs(dt)*normal-g*1.15); }`;
const F_GLOSS = `
{ float aL=dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(.3333))/max(dot(diffuseColor.rgb,vec3(.3333)),.02); float sp=pow(max(dot(normal,normalize(vec3(-.45,.60,.66))),0.),aGp)*aGl,fr=pow(1.-max(normal.z,0.),3.2); outgoingLight+=min(aL,1.6)*(sp*vec3(1.,.96,.88)+fr*.075*vec3(.62,.72,.85));
  if(uRim>0.){ float hr=pow(1.-max(normal.z,0.),1.7)*(.30+.70*clamp(normal.y*.8+.4,0.,1.)); outgoingLight=max(outgoingLight,diffuseColor.rgb*.16*uRim+vec3(.010,.012,.015)*uRim); outgoingLight+=vec3(.20,.225,.25)*hr*uRim*(1.-min(aL,1.)*.85); } }`;
type AMat = WMat & { a: { uSeed: { value: number }; uTv: { value: number }; uRim: { value: number } } };
function amat(mask: boolean, share?: AMat): AMat {
  const m = wmat({ grunge: 0, mask }) as AMat;
  if (share) m.u = share.u;
  m.a = share ? share.a : { uSeed: { value: 0 }, uTv: { value: 0 }, uRim: { value: 0 } };
  const base = m.onBeforeCompile,
    key = 'actor2|' + m.customProgramCacheKey();
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r);
    Object.assign(sh.uniforms, m.u, { uATime: WU.uTime, uSeed: m.a.uSeed, uTv: m.a.uTv, uRim: m.a.uRim });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 am; varying vec4 vAm; varying vec3 vLp,vLn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vAm=am; vLp=position; vLn=normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + F_PARS)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + F_COL)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + F_BUMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=aEm;')
      .replace('#include <envmap_fragment>', '#include <envmap_fragment>\n' + F_GLOSS);
  };
  return m;
}

/** Tenká tmavá linka kolem postavy: odlepí ji od stejně světlé země. Obrácený plášť, o kousek nafouknutý. */
function linkaMat(w: { value: number }) {
  const m = new THREE.MeshBasicMaterial({ color: 0x080706, fog: false, side: THREE.BackSide });
  m.onBeforeCompile = sh => {
    sh.uniforms.uSir = w;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uSir;')
      .replace('#include <skinning_vertex>', '#include <skinning_vertex>\n transformed+=normalize(objectNormal)*uSir;');
  };
  m.customProgramCacheKey = () => 'linka';
  return m;
}
/** Kreslí se jen tam, kde je něco před postavou: šikmé pruhy, ať je poznat, že za tím stojí. */
function obrysMat() {
  const m = new THREE.MeshBasicMaterial({ depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false, side: THREE.FrontSide });
  m.onBeforeCompile = sh => {
    // kousek ke kameře: bota ve sněhu ještě není schovaná postava
    sh.vertexShader = sh.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n mvPosition.z+=.55; gl_Position=projectionMatrix*mvPosition;'
    );
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'void main() {\n if(fract((gl_FragCoord.x+gl_FragCoord.y)*.125)>.62) discard;');
  };
  m.customProgramCacheKey = () => 'obrys';
  return m;
}

// ───────────────────────── kostra člověka (bind póza: ruce mírně od těla)
const PEL = 0,
  SPI = 1,
  CHE = 2,
  HEA = 3,
  URA = 4 /* +1 předloktí +2 ruka */,
  ULA = 7,
  THR = 10 /* +1 lýtko +2 chodidlo */,
  THL = 13,
  SKI = 16 /* 8 panelů sukně */,
  SKJ = 24 /* jejich spodky */,
  NB = 32;
const AA = 0.24,
  UA = 0.285,
  FO = 0.255,
  SHX = 0.19,
  SHY = 1.405,
  HIPX = 0.098,
  HIPY = 0.93,
  KNY = 0.5,
  ANY = 0.085,
  THL_ = HIPY - KNY,
  SHN = KNY - ANY;
const shP = (s: number) => V3(s * SHX, SHY, -0.005),
  arD = (s: number) => V3(s * sin(AA), -cos(AA), 0);
const PIV: V[] = (() => {
  const o = [V3(0, 0.95, 0), V3(0, 1.04, 0), V3(0, 1.19, 0), V3(0, 1.5, -0.012)];
  for (const s of [-1, 1]) {
    const S = shP(s),
      d = arD(s);
    o.push(S, S.clone().addScaledVector(d, UA), S.clone().addScaledVector(d, UA + FO));
  }
  for (const s of [-1, 1]) o.push(V3(s * HIPX, HIPY, 0), V3(s * HIPX, KNY, 0), V3(s * HIPX, ANY, 0));
  for (const [y, a, b] of [
    [0.93, 0.165, 0.135],
    [0.62, 0.205, 0.175]
  ])
    for (let k = 0; k < 8; k++) {
      const t = (k * PI) / 4;
      o.push(V3(sin(t) * a, y, cos(t) * b));
    }
  return o;
})();

// váhy kostí
const wT: Wf = p => {
  const a = ss(0.97, 1.1, p.y),
    b = ss(1.12, 1.27, p.y);
  return [PEL, 1 - a, SPI, a * (1 - b), CHE, a * b];
};
const wC: Wf = p => {
  if (p.y > 0.94) return wT(p, 0, 0);
  const t = ss(0.94, 0.72, p.y),
    a = ((atan2(p.x / 0.165, p.z / 0.135) / PI) * 4 + 8) % 8,
    i = floor(a) % 8,
    j = (i + 1) % 8,
    f = a - floor(a),
    l = ss(0.69, 0.55, p.y);
  return t < 1
    ? [PEL, 1 - t, SKI + i, t * (1 - f), SKI + j, t * f]
    : [SKI + i, (1 - f) * (1 - l), SKI + j, f * (1 - l), SKJ + i, (1 - f) * l, SKJ + j, f * l];
};
const wN: Wf = p => {
  const k = ss(1.455, 1.545, p.y);
  return [CHE, 1 - k, HEA, k];
};
const wA = (s: number, hand = true): Wf => {
  const S = shP(s),
    d = arD(s),
    b = s < 0 ? URA : ULA;
  return p => {
    const t = (p.x - S.x) * d.x + (p.y - S.y) * d.y,
      e = ss(UA - 0.05, UA + 0.05, t),
      h = hand ? ss(UA + FO - 0.025, UA + FO + 0.012, t) : 0,
      c = ss(0.185, 0.115, abs(p.x)) * ss(1.32, 1.38, p.y);
    return c > 0 ? [CHE, c, b, 1 - c] : [b, 1 - e, b + 1, e * (1 - h), b + 2, e * h];
  };
};
const wL = (s: number): Wf => {
  const b = s < 0 ? THR : THL;
  return p => {
    const q = ss(0.88, 0.99, p.y),
      k = ss(0.56, 0.44, p.y),
      m = ss(0.125, 0.075, p.y);
    return [PEL, q, b, (1 - q) * (1 - k), b + 1, (1 - q) * k * (1 - m), b + 2, (1 - q) * k * m];
  };
};

// ───────────────────────── vzhled → konkrétní volby (aby stejné vzhledy sdílely geometrii)
const PAL: Record<string, string[]> = {
  vatnik: ['#7c7a5c', '#6c725f', '#857660', '#5f666c'],
  kabat: ['#7a7061', '#66666a', '#6f6151', '#5e5f58'],
  kozich: ['#9a7752', '#86654a', '#a5875f'],
  parka: ['#69705c', '#5d6a72', '#7a6c52', '#75584e'],
  bunda: ['#5a453a', '#4a4a4c', '#664e39'],
  zupan: ['#8f4a4a', '#5c6a84', '#7d7050', '#6a5a74'],
  natelnik: ['#c4beaa', '#b5b1a2'],
  svetr: ['#77694f', '#5b6472', '#7d4f3c'],
  plast: ['#767f66', '#5f6a62', '#898463'],
  // tmavší než kůže, jinak z dálky vypadá jako holá hlava
  usanka: ['#54402f', '#3f352d', '#6a6257', '#5f4529'],
  satek: ['#9a3f3c', '#46566e', '#aa9f86', '#5d7760'],
  cepice: ['#5d6c7e', '#8f4642', '#6c6d60', '#5c5c62'],
  helma: ['#656d55', '#5c6358'],
  kukla: ['#2c2d30', '#38393b'],
  brigadyrka: ['#5d5a52', '#6f5f43', '#4b5058'],
  legs: ['#5a5850', '#665e4e', '#4e545e', '#676354'],
  pyzama: ['#8794a5', '#a39d8b', '#8f7c84'],
  hair: ['#3f3227', '#5a4430', '#292420', '#755f42', '#9a9388', '#9c5c34', '#d6d2c6'],
  oblek: ['#8d9682', '#7f8a7c', '#99998a'],
  chalat: ['#9a3a34', '#3b5f86', '#7a3f6a', '#a0702c'],
  uniforma: ['#74704f', '#66704f', '#6d6a5c'],
  cerkeska: ['#45444c', '#6f4a3a', '#8a8272', '#3f4a5c'],
  monterky: ['#42689a', '#4d7a68', '#5a6f8f'],
  maskac: ['#b9bcb5', '#aeb2ac'],
  papacha: ['#4a3a30', '#322c2a', '#ada491', '#8d7a64'],
  tubetejka: ['#262a36', '#3c2a3c', '#1f4038'],
  tankukla: ['#55473a', '#44474c'],
  hornicka: ['#c4611f', '#b3962c', '#aaa798'],
  furazka: ['#66704f', '#505a68'],
  turban: ['#b3aa92', '#a34336', '#5f8a90'],
  klobouk: ['#5c4a3a', '#403d3c', '#7d6b50']
};
const defs = (l: Look): Required<Look> => {
  const t = l.kind === 'najemnik',
    q = l.kind !== 'clovek' && !t;
  return {
    kind: l.kind,
    body: l.body ?? (t ? 'zupan' : 'vatnik'),
    head: l.head ?? (q ? 'nic' : t ? (l.female ? 'natacky' : 'nic') : 'usanka'),
    face: l.face ?? (t ? 'static' : 'oblicej'),
    hand: l.hand ?? null,
    pack: l.pack === 'krosna' || l.pack === 'avoska' ? l.pack : !!l.pack,
    zal: l.zal,
    lampa: l.lampa,
    leta: l.leta,
    stopa: l.stopa,
    vest: l.vest === 'plat' ? l.vest : !!l.vest,
    legs: l.legs ?? (t ? 'papuce' : 'boty'),
    female: !!l.female,
    fat: l.fat ?? 0,
    tall: l.tall ?? 1,
    col: l.col ?? {},
    seed: l.seed ?? 1,
    rukavice: l.rukavice ?? true,
    povlak: l.povlak,
    znak: l.znak,
    strih: l.strih,
    vous: l.vous,
    stup: l.stup,
    zb: l.zb,
    nese: l.nese,
    hudba: l.hudba,
    pod: l.pod,
    vek: l.vek
  };
};
function style(l: Required<Look>) {
  const r = rng(l.seed * 7919 + 13),
    pick = (k: string) => {
      const a = PAL[k];
      return a[floor(r() * a.length)];
    },
    cb = pick(l.body),
    ch = PAL[l.head] ? pick(l.head) : '',
    lg = pick(l.legs === 'papuce' ? 'pyzama' : 'legs'),
    hair = pick('hair'),
    a = r(),
    b = r(),
    c = r(),
    d = r(),
    e = r(),
    head = l.body === 'oblek' && l.head === 'nic' ? 'kapuce' : l.head, // gumový oblek má kapuci na hlavě
    st = STRIH[l.strih];
  return {
    kind: l.kind,
    body: l.body,
    head,
    face: l.face,
    legs: l.legs,
    pack: l.pack === 'avoska' ? false : l.pack,
    leta: l.leta && l.leta > 1 ? l.leta : undefined,
    stopa: l.stopa,
    vest: l.vest,
    fem: l.female,
    fat: round(l.fat * 5) / 5,
    cb: nabilo(stupBarva(l.col.body ?? cb, l.stup?.telo), l, 'telo'),
    ch:
      head === 'nic'
        ? (l.col.head ?? hair)
        : nabilo(
            stupBarva(l.col.head ?? (head === 'kapuce' ? (l.col.body ?? cb) : ch || hair), head === 'kapuce' ? l.stup?.telo : l.stup?.hlava),
            l,
            head === 'kapuce' ? 'telo' : 'hlava'
          ),
    cl:
      l.col.legs ??
      (l.body === 'oblek' || l.body === 'monterky' || l.body === 'maskac' ? nabilo(stupBarva(l.col.body ?? cb, l.stup?.telo), l, 'telo') : lg),
    sk: l.col.skin ?? ['#bd8f70', '#b28466', '#c39b7e', '#a57a5e'][floor(a * 4)],
    hair: l.col.vlasy ?? hair,
    hs: st ? st[0] : floor(b * 4) /* 0 vyholený 1 krátký 2 rozcuchaný 3 kouty / drdol */,
    strih: l.strih,
    dl: st ? st[1] : l.female ? (floor(b * 4) === 3 ? 3 : 1) : 0 /* 0 krátké 1 na krk 2 dlouhé 3 svázané */,
    must: l.vous ? (l.vous === 'knir' ? 2 : l.vous === 'ne' ? 0 : 1) : floor(c * 3) /* 0 hladký 1 strniště 2 knír */,
    vo: l.vous ? VOUS[l.vous] : l.face === 'vousy' ? floor(d * 3) : -1 /* plnovous: -1 žádný 0 krátký 1 plný 2 dlouhý 3 bradka */,
    v: floor(d * 3),
    /** pes, který nevypadá jako pes z ulice */ srst: l.kind === 'pes' ? l.col.body : undefined,
    pom: e < 0.5,
    ak: l.col.akcent,
    ruk: l.rukavice,
    pov: l.povlak,
    znak: l.znak,
    stup: l.stup
  };
}
export type Sty = ReturnType<typeof style>;

// ───────────────────────── oblečení: řádky [y, šířka, hloubka, posun z] odspodu nahoru
const TOP = [
  [1.0, 0.178, 0.138, 0.004],
  [1.1, 0.184, 0.143, 0.008],
  [1.22, 0.198, 0.15, 0.008],
  [1.32, 0.206, 0.149, 0.003],
  [1.385, 0.199, 0.134, -0.006],
  [1.432, 0.167, 0.113, -0.012],
  [1.468, 0.117, 0.092, -0.013],
  [1.5, 0.078, 0.074, -0.011],
  [1.53, 0.062, 0.06, -0.008]
];
const CUT: Record<Body, { rows: number[][]; b: number; m: number; f: number; sl: number; zv?: number /* rukáv se k zápěstí rozšiřuje */ }> = {
  vatnik: {
    rows: [
      [0.695, 0.206, 0.176, 0.002],
      [0.725, 0.213, 0.182, 0.002],
      [0.86, 0.205, 0.168, 0.004],
      [0.98, 0.186, 0.147, 0.006],
      [1.04, 0.181, 0.142, 0.006]
    ],
    b: 0.02,
    m: QU,
    f: 0.007,
    sl: 1.12
  },
  kabat: {
    rows: [
      [0.36, 0.268, 0.236, -0.012],
      [0.4, 0.266, 0.234, -0.012],
      [0.58, 0.24, 0.208, -0.008],
      [0.78, 0.216, 0.18, 0],
      [0.92, 0.198, 0.158, 0.004],
      [1.03, 0.178, 0.138, 0.006]
    ],
    b: 0.012,
    m: WO,
    f: 0.026,
    sl: 1.05
  },
  kozich: {
    rows: [
      [0.47, 0.266, 0.232, -0.004],
      [0.51, 0.264, 0.232, -0.004],
      [0.7, 0.236, 0.2, 0],
      [0.88, 0.213, 0.174, 0.004],
      [1.03, 0.194, 0.152, 0.006]
    ],
    b: 0.03,
    m: LE,
    f: 0.013,
    sl: 1.18
  },
  parka: {
    rows: [
      [0.6, 0.226, 0.192, 0],
      [0.64, 0.232, 0.197, 0],
      [0.8, 0.222, 0.184, 0.002],
      [0.93, 0.206, 0.165, 0.004],
      [1.03, 0.188, 0.148, 0.006]
    ],
    b: 0.032,
    m: WO,
    f: 0.016,
    sl: 1.2
  },
  bunda: {
    rows: [
      [0.875, 0.166, 0.128, 0.002],
      [0.91, 0.174, 0.134, 0.004],
      [0.965, 0.198, 0.156, 0.006],
      [1.03, 0.194, 0.152, 0.008]
    ],
    b: 0.012,
    m: LE,
    f: 0.012,
    sl: 1.04
  },
  zupan: {
    rows: [
      [0.38, 0.238, 0.204, -0.006],
      [0.42, 0.236, 0.202, -0.006],
      [0.6, 0.216, 0.182, -0.002],
      [0.8, 0.2, 0.163, 0.002],
      [0.93, 0.187, 0.148, 0.004],
      [1.03, 0.172, 0.134, 0.006]
    ],
    b: 0.008,
    m: VS,
    f: 0.022,
    sl: 1.06
  },
  natelnik: {
    rows: [
      [0.86, 0.17, 0.13, 0.004],
      [0.9, 0.176, 0.134, 0.004],
      [1.03, 0.169, 0.131, 0.008]
    ],
    b: -0.01,
    m: ST,
    f: 0.008,
    sl: 0.8
  },
  svetr: {
    rows: [
      [0.8, 0.178, 0.14, 0.004],
      [0.84, 0.19, 0.151, 0.004],
      [0.92, 0.188, 0.148, 0.005],
      [1.03, 0.177, 0.137, 0.008]
    ],
    b: 0.008,
    m: KN,
    f: 0.01,
    sl: 1.06
  },
  plast: {
    rows: [
      [0.42, 0.304, 0.266, -0.01],
      [0.46, 0.302, 0.264, -0.01],
      [0.66, 0.276, 0.24, -0.008],
      [0.86, 0.25, 0.212, -0.002],
      [1.03, 0.23, 0.186, 0.002]
    ],
    b: 0.038,
    m: RU,
    f: 0.03,
    sl: 1.24
  },
  oblek: {
    rows: [
      [0.7, 0.216, 0.184, 0.002],
      [0.73, 0.226, 0.193, 0.002],
      [0.87, 0.222, 0.186, 0.004],
      [0.955, 0.206, 0.168, 0.006],
      [1.0, 0.186, 0.146, 0.007],
      [1.05, 0.206, 0.166, 0.007]
    ],
    b: 0.034,
    m: RU,
    f: 0.02,
    sl: 1.26
  },
  chalat: {
    rows: [
      [0.32, 0.27, 0.234, -0.01],
      [0.36, 0.27, 0.234, -0.01],
      [0.58, 0.246, 0.21, -0.006],
      [0.8, 0.22, 0.182, 0],
      [0.93, 0.204, 0.162, 0.004],
      [1.03, 0.186, 0.145, 0.006]
    ],
    b: 0.024,
    m: CH,
    f: 0.024,
    sl: 1.2,
    zv: 0.12
  },
  uniforma: {
    rows: [
      [0.46, 0.256, 0.222, -0.01],
      [0.5, 0.254, 0.22, -0.01],
      [0.68, 0.232, 0.196, -0.006],
      [0.86, 0.208, 0.17, 0],
      [0.96, 0.192, 0.152, 0.004],
      [1.03, 0.177, 0.137, 0.006]
    ],
    b: 0.014,
    m: WO,
    f: 0.018,
    sl: 1.06
  },
  cerkeska: {
    rows: [
      [0.4, 0.286, 0.254, -0.012],
      [0.44, 0.283, 0.251, -0.012],
      [0.62, 0.252, 0.219, -0.008],
      [0.8, 0.218, 0.183, -0.002],
      [0.95, 0.182, 0.146, 0.004],
      [1.03, 0.164, 0.128, 0.006]
    ],
    b: 0.01,
    m: WO,
    f: 0.03,
    sl: 1.08,
    zv: 0.34
  },
  monterky: {
    rows: [
      [0.99, 0.166, 0.128, 0.006],
      [1.03, 0.171, 0.133, 0.008]
    ],
    b: 0.004,
    m: KN,
    f: 0.01,
    sl: 1.04
  },
  maskac: {
    rows: [
      [0.52, 0.268, 0.234, -0.006],
      [0.56, 0.27, 0.236, -0.006],
      [0.74, 0.25, 0.214, 0],
      [0.92, 0.226, 0.186, 0.004],
      [1.03, 0.206, 0.165, 0.006]
    ],
    b: 0.032,
    m: MK,
    f: 0.022,
    sl: 1.24
  }
};
/** Obrys oblečení: bod pláště pro úhel th (0 = vpředu, + vlevo postavy), výšku y a odsazení off. */
function hull(S: Sty) {
  const C = CUT[S.body],
    fat = S.fat,
    fem = S.fem,
    y0 = C.rows[0][0],
    R = [...C.rows, ...TOP.filter(t => t[0] > C.rows.at(-1)![0] + 0.02)].map(([y, a, b, c]) => {
      const up = ss(1.36, 1.46, y),
        be = gs(y - 1.03, 0.2) * fat,
        k = C.b * (y > 1.04 ? 1 - up * 0.8 : 0);
      let A = a + k + be * 0.075,
        B = b + k + be * 0.085,
        Z = c + be * 0.045;
      if (fem) {
        A *= lerp(1, 0.93, ss(1.0, 1.25, y)) * lerp(1.05, 1, ss(0.8, 1.0, y)) * (1 - 0.07 * gs(y - 1.07, 0.09));
        Z += 0.012 * gs(y - 1.27, 0.07);
        B += 0.01 * gs(y - 1.27, 0.07);
      }
      return [y, A, B, Z];
    }),
    o = [0, 0, 0, 0],
    sd = S.v * 11.3 + S.body.length;
  const row = (y: number) => {
    let i = 0;
    while (i < R.length - 2 && y > R[i + 1][0]) i++;
    const a = R[i],
      b = R[i + 1],
      p = R[max(0, i - 1)],
      q = R[min(R.length - 1, i + 2)],
      h = b[0] - a[0],
      t = clamp((y - a[0]) / h, -0.2, 1.1),
      t2 = t * t,
      t3 = t2 * t;
    for (let k = 1; k < 4; k++) {
      const m0 = i ? ((b[k] - p[k]) / (b[0] - p[0])) * h : b[k] - a[k],
        m1 = i < R.length - 2 ? ((q[k] - a[k]) / (q[0] - a[0])) * h : b[k] - a[k];
      o[k] = (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * m1;
    }
    return o;
  };
  const fold = (th: number, y: number) => {
    const lo = ss(1.0, y0 + 0.02, y),
      w = th + (n3(th * 1.3 + sd, y * 3.1, 2.2) - 0.5) * 0.9;
    return (
      C.f *
      (lo * (sin(w * 7 + sd) * 0.62 + (n3(sin(th) * 3 + sd, y * 2.4, cos(th) * 3) - 0.5) * 1.1) +
        (1 - lo) * (n3(sin(th) * 5 + y * 5 + sd, y * 10, cos(th) * 4) - 0.5) * 0.9) *
      (1 - ss(1.38, 1.46, y))
    );
  };
  const pt = (th: number, y: number, off: number, q: V, raw = false) => {
    const r = row(y),
      s = sin(th),
      c = cos(th),
      a = r[1],
      b = r[2],
      X = sign(s) * pow(abs(s), 0.88),
      Z = sign(c) * pow(abs(c), 0.88),
      f = off + (raw ? 0 : fold(th, y)),
      n = hypot(s / a, c / b) || 1;
    return q.set(X * a + (s / a / n) * f, y, r[3] + Z * b + (c / b / n) * f);
  };
  return { pt, row, fold, y0, C, R };
}
const dark = (h: string, k: number) => '#' + tc.set(h).multiplyScalar(k).getHexString();
/** K čemu barva kusu s úrovní táhne: přimíchaná barva, kolik jí a násobek sytosti. Stejná řada jako obrázky věcí (tools/kiln/items/jakost.ts). */
const STUPNICE: ([string, number, number] | undefined)[] = [
    ['#7d7462', 0.42, 0.55],
    undefined,
    ['#24465c', 0.36, 1.2],
    ['#33263f', 0.66, 1.05],
    ['#1a1817', 0.84, 1]
  ],
  hsl = { h: 0, s: 0, l: 0 },
  tcs = new THREE.Color();
/** Barva látky, kůže či kovu podle toho, jak dobrý kus to je; bez stupně zůstane, jaká je. */
/** Bílé maskování: látka natřená a potažená plátnem, původní barva sotva prosvítá. */
const nabilo = (h: string, l: { stup?: Stup }, k: string) =>
  l.stup?.bile?.includes(k) ? '#' + tc.set(h).lerp(tcs.set('#e4e8e6'), 0.84).getHexString() : h;
const stupBarva = (h: string, q?: number) => {
  const d = q == null ? undefined : STUPNICE[q];
  if (!d) return h;
  tc.set(h).lerp(tcs.set(d[0]), d[1]).getHSL(hsl);
  return '#' + tc.setHSL(hsl.h, Math.min(1, hsl.s * d[2]), hsl.l).getHexString();
};
/** Hladká křivka danými body, v = 0..1. */
const curve = (P: number[][]) => {
  const n = P.length - 1;
  return (v: number, o: V) => {
    const x = clamp(v, -0.01, 1.01) * n,
      i = clamp(floor(x), 0, n - 1),
      t = x - i,
      p = P[max(0, i - 1)],
      a = P[i],
      b = P[i + 1],
      q = P[min(n, i + 2)],
      c = (k: number) =>
        0.5 * (2 * a[k] + (b[k] - p[k]) * t + (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k]) * t * t + (3 * a[k] - p[k] - 3 * b[k] + q[k]) * t * t * t);
    return o.set(c(0), c(1), c(2));
  };
};
/** Hodnoty řádku tabulky pro v = 0..1. */
const tab = (T: number[][], v: number, k: number) => {
  const x = clamp(v) * (T.length - 1),
    i = min(floor(x), T.length - 2);
  return lerp(T[i][k], T[i + 1][k], x - i);
};

const Q0 = V3(),
  Q1 = V3();
type Path = (v: number, o: V) => void;
type Out = (v: number, p: V, o: V) => void;
/** Kožešinový lem podél dráhy: zvlněný váleček + chomáče. */
function trim(g: SB, D: (n: number) => number, path: Path, r: number, c: string, w: Wf | number, nv: number, tu: number, out: Out, flat = 1.15) {
  g.rope(path, () => [r, r * flat], out, { nu: D(6), nv: D(nv), m: FU, w, c: tone(c, 0.2, 34), sw: true, n: 0.55 });
  const T = V3();
  g.tufts(
    D(tu),
    (i, p, d) => {
      const v = g.r();
      path(v, p);
      out(v, p, T);
      T.normalize();
      d.set((g.r() - 0.5) * 1.3, (g.r() - 0.6) * 1.3, (g.r() - 0.5) * 1.3).addScaledVector(T, 0.8);
      p.addScaledVector(T, r * 0.72);
      p.y += (g.r() - 0.5) * r * 1.2;
    },
    r * 0.62,
    r * 0.3,
    c,
    w
  );
}
function buildHuman(S: Sty, det: number) {
  const g = new SB(S.v + 1),
    D = (n: number) => round(det == 2 ? n * 1.75 : n > 6 ? n * 0.88 : n),
    H = hull(S),
    C = H.C,
    // montérky: trup a rukávy patří svetru pod nimi
    cb = S.body === 'monterky' ? (S.ak ?? ['#8f4238', '#8b8168', '#5f6a78'][S.v]) : S.cb,
    mud = lin('#4a4033'),
    sk = S.sk;
  const mat = S.body === 'zupan' && S.fem ? FL : S.body === 'natelnik' && S.v == 2 ? KN : C.m,
    bodyCol: Cf = (p, u, v) => {
      const th = atan2(p.x, p.z),
        b = tone(cb, 0.2, 6)(p, u, v, p),
        k = 1 + clamp(H.fold(th, p.y) / (C.f + 1e-4), -1, 1) * 0.32,
        d = ss(H.y0 + 0.22, H.y0, p.y) * 0.5 * (H.y0 < 0.8 ? 1 : 0.4);
      return mixc(mul(b, k), mud, d);
    };
  const long = H.y0 < 0.8,
    wB: Wf = long ? wC : p => (p.y > 0.94 ? wT(p, 0, 0) : wC(p, 0, 0)),
    uvC = (p: V): [number, number] => [atan2(p.x, p.z) * (p.y > 1.2 ? min(0.2, hypot(p.x, p.z) * 1.12) : 0.2), p.y];
  // trup a plášť; první pruh = lem zahnutý dovnitř
  {
    const nu = D(long ? 24 : 20),
      ys = [...H.R.map(r => r[0])];
    if (H.y0 < 0.65) ys.splice(2, 0, (ys[1] + ys[2]) / 2);
    const nv = ys.length,
      yAt = (v: number) => {
        const x = v * nv - 1;
        if (x < 0) return ys[0];
        const i = min(floor(x), nv - 2);
        return lerp(ys[i], ys[i + 1], x - i);
      };
    g.surf(
      (u, v, q) => {
        const th = (u - 0.5) * 2 * PI,
          x = v * nv;
        H.pt(th, yAt(v), 0, q);
        if (x < 1) {
          const k = lerp(0.5, 1, clamp(x));
          q.x *= k;
          q.z *= k;
          q.y += (1 - x) * 0.02;
        }
      },
      { nu, nv, m: mat, w: wB, c: (p, u, v, n) => (v * nv < 0.5 ? mul(lin(cb), 0.14) : bodyCol(p, u, v, n)), uv: uvC }
    );
  }
  // záplata na plášti: kapsa, légа, klopa — okraje sednou na látku a jsou odřené do světla
  const patch = (ta: number, tb: number, y0: number, y1: number, off: number, c: Cf | string, m: number, nu = 2, nv = 2, slope = 0) => {
    // zrcadlená kapsa by jinak byla naruby: lícem dovnitř a zvenku černá
    const t0 = min(ta, tb),
      t1 = max(ta, tb);
    g.surf(
      (u, v, q) => {
        const e = min(u, 1 - u, v, 1 - v) * 9;
        H.pt(lerp(t0, t1, u) + slope * (v - 0.5), lerp(y0, y1, v), lerp(-0.004, off, clamp(e)), q);
      },
      { nu: nu + 2, nv: nv + 2, m, w: wB, c, uv: uvC }
    );
  };
  const button = (th: number, y: number, c = '#4a4438', r = 0.011) => {
    H.pt(th, y, 0.008, Q0);
    const p = Q0.clone();
    g.part(
      ME,
      wB,
      g => {
        g.push()
          .t(p.x, p.y, p.z)
          .ry(th)
          .rx(PI / 2);
        g.lathe(
          [
            [r, 0],
            [r * 0.8, 0.006]
          ],
          c,
          { seg: 6, ao: 0 }
        );
        g.pop();
      },
      0.6
    );
  };
  const ring = (y: number, h: number, th: number, c: Cf | string, m: number, nu = 18, off = 0.006, w: Wf = wT) =>
    g.surf(
      (u, v, q) => {
        const a = (u - 0.5) * 2 * PI,
          b = v * PI;
        H.pt(a, y + (v - 0.5) * h, off + sin(b) * th, q);
      },
      { nu: D(nu), nv: 3, m, w, c, uv: uvC }
    );
  const belt = (y: number, c = '#4a3625', bu = '#8a7a52') => {
    ring(y, 0.044, 0.011, c, LE, 18, 0.006);
    H.pt(0, y, 0.021, Q0);
    const p = Q0.clone();
    g.part(ME, wT, g => g.at(p.x, p.y - 0.021, p.z, g => g.box(0.05, 0.042, 0.008, bu)));
  };
  const radial: Out = (v, p, o) => o.set(p.x, 0.1, p.z),
    top = 1.43,
    neckRing =
      (y: number, a: number, b: number, z = -0.012): Path =>
      (v, o) => {
        const t = (v - 0.5) * 2 * PI;
        o.set(sin(t) * a, y - cos(t) * 0.018, z + cos(t) * b);
      };
  const collar = (y: number, a: number, b: number, h: number, th: number, m: number, k = 0.95) =>
    g.rope(
      neckRing(y, a, b),
      () => [th, h],
      (v, p, o) => o.set(p.x, 0, p.z),
      { nu: 6, nv: D(13), m, w: wN, c: tone(dark(cb, k), 0.15), sw: true }
    );
  /** Ležatý límec: od krku ven a dolů, vpředu rozevřený. */
  const lay = (y: number, r0: number, r1: number, drop: number, open: number, m: number, k: number, back = 0) =>
    g.surf(
      (u, v, q) => {
        const t = (u - 0.5) * 2 * PI * open + (back ? PI : 0),
          r = lerp(r0, r1, v),
          f = max(0, cos(t));
        q.set(sin(t) * r * 1.12, y - v * drop - 0.012 * (1 - v) * cos(t) + sin(v * PI) * 0.015, -0.014 + cos(t) * r * (0.9 - 0.18 * v * f));
      },
      { nu: D(16), nv: 3, m, w: wN, c: tone(dark(cb, k), 0.14, 9, (p, u, v) => (v > 0.9 ? 1.25 : 1)), flip: true }
    );
  const lapel = (y0: number, y1: number, w0: number, w1: number, m: number, k: number) => {
    for (const s of [-1, 1])
      g.surf(
        (u, v, q) => {
          const y = lerp(y0, y1, v),
            wd = lerp(w0, w1, pow(v, 0.85)) * (v > 0.86 ? 1 - (v - 0.86) * 2.4 : 1);
          H.pt(s * (0.02 + u * wd), y, 0.01 + 0.009 * sin(u * PI) + u * 0.005, q);
        },
        { nu: 3, nv: 6, m, w: wT, c: tone(dark(cb, k), 0.14, 9, (p, u) => (u > 0.9 ? 1.3 : 1)), uv: uvC, flip: s < 0 }
      );
  };
  const hoodDown = (m: number, k: number, r = 0.04) =>
    g.surf(
      (u, v, q) => {
        const t = lerp(-0.64, 0.64, u) * PI + PI,
          b = sin(v * PI);
        q.set(sin(t) * (0.112 + b * r), 1.515 - v * 0.125 + b * 0.014, -0.022 + cos(t) * (0.097 + b * (r + 0.035)));
      },
      { nu: D(13), nv: 5, m, w: wT, c: tone(dark(cb, k), 0.15, 9, (p, u, v) => 0.75 + 0.4 * sin(v * PI)), flip: true }
    );

  // střihy
  if (S.body === 'vatnik') {
    patch(-0.05, 0.09, H.y0 + 0.03, top, 0.009, tone(dark(cb, 0.85), 0.15), WO, 1, 8);
    for (let i = 0; i < 5; i++) button(0.025, 0.82 + i * 0.135, '#6a6250');
    collar(1.495, 0.085, 0.083, 0.036, 0.015, QU);
    for (const s of [-1, 1]) patch(s * 0.78, s * 1.2, 0.82, 0.95, 0.011, tone(dark(cb, 0.82), 0.12), QU, 1, 1);
    if (S.v < 2) belt(1.045);
  } else if (S.body === 'kabat') {
    patch(-0.16, 0.11, H.y0 + 0.02, 1.34, 0.008, tone(dark(cb, 0.92), 0.15), WO, 2, 9);
    for (let i = 0; i < 4; i++) for (const t of [-0.36, 0.28]) button(t * (i == 3 ? 1.35 : 1), 0.8 + i * 0.165, '#9a8347', 0.014);
    patch(
      -0.52,
      0.52,
      1.27,
      1.485,
      0.003,
      S.v == 0 ? tone('#b9b3a0', 0.12) : S.v == 1 ? tone('#5e4a44', 0.2) : tone('#5d6149', 0.14),
      S.v == 0 ? ST : S.v == 1 ? KN : WO,
      3,
      3
    );
    lapel(1.06, 1.462, 0.1, 0.64, WO, 0.74);
    lay(1.545, 0.076, 0.156, 0.092, 0.93, WO, 0.8);
    belt(1.035, dark(cb, 0.66), '#8a7a52');
    patch(PI - 0.22, PI + 0.22, 0.985, 1.06, 0.014, tone(dark(cb, 0.8)), WO, 1, 1);
    for (const s of [-1, 1]) patch(s * 0.72, s * 1.14, 0.83, 0.905, 0.012, tone(dark(cb, 0.8)), WO, 1, 1, 0.06);
  } else if (S.body === 'kozich') {
    const fur = '#cdbf9f';
    trim(
      g,
      D,
      (v, o) => {
        H.pt((v - 0.5) * 2 * PI, H.y0 + 0.02, 0.004, o);
      },
      0.025,
      fur,
      wC,
      22,
      30,
      radial
    );
    trim(
      g,
      D,
      (v, o) => {
        H.pt(0.02 * sin(v * 9), lerp(H.y0 + 0.03, 1.42, v), 0.004, o);
      },
      0.02,
      fur,
      wC,
      9,
      14,
      (v, p, o) => o.set(p.x * 0.2, 0, 1),
      1.7
    );
    const col = neckRing(1.482, 0.11, 0.1, -0.018);
    trim(
      g,
      D,
      (v, o) => {
        col(v, o);
        o.y -= 0.02 * cos((v - 0.5) * 2 * PI);
      },
      0.04,
      fur,
      wN,
      15,
      30,
      radial
    );
    if (S.v != 1) belt(1.04, '#4a3322');
    for (const s of [-1, 1]) patch(s * 0.78, s * 1.2, 0.82, 0.9, 0.012, tone(dark(cb, 0.72)), LE, 1, 1);
  } else if (S.body === 'parka') {
    patch(-0.09, 0.09, H.y0 + 0.02, top, 0.011, tone(dark(cb, 0.84), 0.12), WO, 1, 7);
    for (let i = 0; i < 4; i++) button(0.0, 0.74 + i * 0.17, '#8d8060');
    for (const s of [-1, 1]) {
      patch(s * 0.45, s * 1.12, 0.7, 0.86, 0.02, tone(dark(cb, 0.9)), WO, 2, 2);
      patch(s * 0.43, s * 1.14, 0.855, 0.9, 0.027, tone(dark(cb, 0.76)), WO, 1, 1);
      patch(s * 0.42, s * 0.86, 1.19, 1.31, 0.015, tone(dark(cb, 0.84)), WO, 1, 1);
    }
    ring(1.03, 0.02, 0.004, dark(cb, 0.5), WO, 16, 0.004);
    collar(1.502, 0.092, 0.088, 0.042, 0.017, WO);
    if (S.head !== 'kapuce') {
      hoodDown(WO, 0.84);
      trim(
        g,
        D,
        (v, o) => {
          const t = lerp(-0.68, 0.68, v) * PI + PI;
          o.set(sin(t) * 0.124, 1.525 + 0.014 * cos(t), -0.018 + cos(t) * 0.114);
        },
        0.026,
        '#a08c69',
        wT,
        14,
        30,
        radial
      );
    }
  } else if (S.body === 'bunda') {
    ring(0.9, 0.06, 0.011, tone(dark(cb, 0.72), 0.1), KN, 18, 0.01, wT);
    patch(-0.035, 0.035, 0.92, top, 0.01, tone('#8d8a7c', 0.1), ME, 1, 4);
    for (const s of [-1, 1]) patch(s * 0.36, s * 0.84, 1.165, 1.205, 0.012, tone(dark(cb, 0.55)), LE, 1, 1, s * 0.1);
    lapel(1.24, 1.462, 0.06, 0.6, LE, 0.85);
    lay(1.538, 0.074, 0.134, 0.072, 0.9, LE, 0.92);
  } else if (S.body === 'zupan') {
    // výstřih s nátělníkem, šálový límec, šňůra
    patch(
      -0.3,
      0.3,
      1.19,
      1.475,
      0.004,
      (p, u, v) => (p.y > 1.41 ? mul(lin(sk), 0.85) : mul(lin(S.fem ? '#7d6f76' : '#96907f'), 0.82 + 0.2 * n3(p.x * 40, p.y * 25, 1))),
      WO,
      3,
      3
    );
    for (const s of [-1, 1])
      g.surf(
        (u, v, q) => {
          const y = lerp(1.0, 1.475, v),
            a = s * (lerp(0.02, 0.4, pow(v, 1.3)) + (u - 0.2) * lerp(0.18, 0.38, v));
          H.pt(a, y, 0.011 + 0.012 * sin(u * PI), q);
        },
        { nu: 3, nv: 7, m: WO, w: wT, c: tone(dark(cb, S.fem ? 0.5 : 0.55), 0.16), uv: uvC, flip: s < 0 }
      );
    lay(1.522, 0.078, 0.124, 0.052, 0.74, WO, 0.55, 1);
    ring(1.035, 0.036, 0.014, tone(dark(cb, 0.48), 0.2), WO);
    for (const s of [-1, 1])
      g.rope(
        (v, o) => {
          H.pt(0.14 + s * 0.05 + v * s * 0.05, 1.03 - v * (0.3 + s * 0.05), 0.022 + v * 0.012, o);
        },
        v => [0.009, 0.011 + 0.004 * v],
        (v, p, o) => o.set(0, 0, 1),
        { nu: 4, nv: 3, m: WO, w: wC, c: tone(dark(cb, 0.45)) }
      );
    for (const s of [-1, 1]) patch(s * 0.55, s * 1.1, 0.76, 0.9, 0.014, bodyCol, mat, 1, 1);
    patch(-0.1, -0.055, H.y0 + 0.02, 1.02, 0.007, tone(dark(cb, 0.42)), WO, 1, 5);
  } else if (S.body === 'natelnik') {
    // holá ramena a hrudník nad nátělníkem, šle
    g.surf(
      (u, v, q) => {
        H.pt((u - 0.5) * 2 * PI, lerp(1.33, 1.53, v), 0.003, q);
      },
      {
        nu: D(18),
        nv: 6,
        m: SK,
        w: wT,
        c: (p, u, v) => {
          const st = gs(abs(p.x) - 0.105, 0.02) * ss(1.47, 1.43, p.y),
            low = p.y < 1.335 + 0.03 * abs(sin(atan2(p.x, p.z)));
          return low || st > 0.5 ? mul(lin(cb), 0.9) : mul(lin(sk), 0.9 + 0.18 * n3(p.x * 20, p.y * 20, p.z * 20));
        }
      }
    );
    for (const s of [-1, 1])
      for (const b of [0, 1])
        g.rope(
          (v, o) => {
            const y = lerp(0.92, 1.462, v),
              t = b ? PI - s * lerp(0.3, 0.6, v) : s * lerp(0.62, 0.64, v);
            H.pt(t, y, 0.006, o);
          },
          () => [0.003, 0.015],
          (v, p, o) => o.set(p.x * 0.3, 0, p.z),
          { nu: 4, nv: 5, m: LE, w: wT, c: tone('#5b4934', 0.12) }
        );
  } else if (S.body === 'plast') {
    patch(-0.05, 0.11, H.y0 + 0.02, 1.4, 0.01, tone(dark(cb, 0.82), 0.12), RU, 1, 8);
    for (let i = 0; i < 6; i++) button(0.03, 0.56 + i * 0.15, '#c0b8a0', 0.011);
    g.surf(
      (u, v, q) => {
        const t = (u - 0.5) * 2 * PI,
          r = pow(v, 0.7),
          f = 1 + 0.05 * sin(t * 6 + S.v);
        q.set(sin(t) * lerp(0.082, 0.268, r) * f, 1.525 - v * 0.235 - r * r * 0.02 * (1 + cos(t * 2)), -0.012 + cos(t) * lerp(0.078, 0.208, r) * f);
      },
      {
        nu: D(20),
        nv: 5,
        m: RU,
        w: p => {
          const k = ss(1.47, 1.53, p.y);
          return [CHE, 1 - k, HEA, k];
        },
        c: tone(cb, 0.22, 6, (p, u, v) => (v > 0.95 ? 1.35 : 0.85 + 0.2 * sin(u * 37.7))),
        flip: true
      }
    );
    if (S.head !== 'kapuce') hoodDown(RU, 0.8, 0.036);
  } else telo2({ g, S, D, H, cb, sk, wB, uvC, patch, button, ring, belt, radial, neckRing, collar, lay, lapel, hoodDown });

  // rukávy (od krku přes rameno po zápěstí), ruce
  const bare = S.body === 'natelnik',
    zv = C.zv ?? 0,
    lem = S.body === 'chalat' ? (S.ak ?? '#c9a13e') : S.body === 'maskac' ? dark(cb, 0.8) : dark(cb, 0.66),
    glove =
      bare || S.body === 'zupan' || S.body === 'svetr' || !S.ruk
        ? ''
        : stupBarva(S.body === 'oblek' ? '#2e3230' : S.stup?.ruce != null ? '#a02a24' : ['#5a4433', '#5d6457', '#46464a'][S.v], S.stup?.ruce),
    /** palčáky z batohu jsou pletené s bílým vzorem */ palcaky = !!glove && S.stup?.ruce != null && S.body !== 'oblek';
  for (const s of [-1, 1]) {
    const O = shP(s),
      d = arD(s),
      sd = V3(cos(AA), s * sin(AA), 0),
      w = wA(s, false),
      k = C.sl * (S.fem ? 0.93 : 1) * (1 + S.fat * 0.08),
      on = (t: number, r: number) => [O.x + d.x * t, O.y + d.y * t, -0.005, r],
      T = [
        [s * 0.095, 1.402, -0.007, 0.046],
        [s * 0.136, 1.415, -0.007, 0.058],
        [s * 0.168, 1.412, -0.007, 0.066],
        [s * 0.193, 1.391, -0.006, 0.07],
        [s * 0.207, 1.352, -0.005, 0.072],
        on(0.1, 0.07),
        on(0.18, 0.066),
        on(0.25, 0.062),
        on(0.3, 0.062),
        on(0.36, 0.061),
        on(0.44, 0.057),
        on(0.505, 0.054),
        on(0.528, 0.052),
        on(0.518, 0.03)
      ],
      n = T.length - 1,
      P0 = curve(T);
    const wr = (v: number, a: number) => (n3(sin(a) * 2 + 4, v * 15 + s * 3 + S.v, cos(a) * 2) - 0.5) * (0.024 * gs(v - 0.62, 0.2) + 0.01);
    g.rope(
      P0,
      (v, a) => {
        const r =
          tab(T, v, 3) * lerp(min(k, 1.04), k, ss(0.3, 0.52, v)) * (bare && v > 0.55 ? 0.9 : 1) * (1 + zv * ss(0.5, 0.95, v)) +
          (bare ? wr(v, a) * 0.2 : wr(v, a));
        return [r * 1.03, r];
      },
      (v, p, o) => o.set(0, 0, 1),
      {
        nu: D(10),
        nv: n * (det == 2 ? 2 : 1),
        m: bare ? SK : mat === ST ? WO : mat,
        w,
        c: bare
          ? (p, u, v) => mul(lin(sk), 0.82 + 0.3 * n3(p.x * 14, p.y * 14, p.z * 14))
          : (p, u, v) => mixc(mul(tone(cb, 0.2, 8)(p, u, v, p), 1 + wr(v, u * 2 * PI) * 22), mud, ss(0.78, 1, v) * 0.25)
      }
    );
    const wrs = O.clone().addScaledVector(d, UA + FO),
      P = (a: number, b: number, c: number, q = V3()) =>
        q
          .copy(wrs)
          .addScaledVector(d, a)
          .addScaledVector(sd, b)
          .add(Q1.set(0, 0, c)),
      HB = (s < 0 ? URA : ULA) + 2,
      hz = glove ? tone(glove, 0.2, 20) : tone(sk, 0.12, 20),
      bily = lin((S.stup?.ruce ?? 0) > 3 ? '#e0aa3c' : '#d9cfba'),
      hc: Cf = palcaky
        ? (p, u, v, n) => {
            // hvězdička na hřbetu a dva pruhy u zápěstí
            const t = V3().subVectors(p, wrs),
              a = t.dot(d),
              x = abs(t.z),
              y = abs(a - 0.058);
            return a < 0.012 || (a > 0.02 && a < 0.028) || (min(x, y) < 0.0035 && max(x, y) < 0.02) || (abs(x - y) < 0.004 && x < 0.014)
              ? bily
              : hz(p, u, v, n);
          }
        : hz,
      hm = glove ? (palcaky || S.v == 1 ? KN : LE) : SK,
      cuffOut: Out = (v, p, o) => o.copy(p).sub(wrs).addScaledVector(d, 0.026);
    if (S.body === 'kozich')
      trim(
        g,
        D,
        (v, o) => {
          const a = v * 2 * PI;
          P(-0.026, sin(a) * 0.06, cos(a) * 0.064, o);
        },
        0.019,
        '#cdbf9f',
        w,
        9,
        10,
        cuffOut
      );
    else if (!bare)
      g.rope(
        (v, o) => {
          const a = v * 2 * PI,
            R = 0.05 * k * (1 + zv);
          P(-0.024, sin(a) * R, cos(a) * R, o);
        },
        () => [0.008, 0.022],
        cuffOut,
        { nu: 4, nv: D(9), m: S.body === 'bunda' || S.body === 'parka' ? KN : WO, w, c: tone(lem, 0.15), sw: true }
      );
    // dlaň, sevřené prsty, palec (palec míří dopředu, dlaň k tělu)
    const el = (f: (x: number, y: number, z: number, q: V) => V, nu: number, nv: number, wf: Wf | number, c: Cf, flip: boolean) =>
      g.surf(
        (u, v, q) => {
          const a = u * 2 * PI,
            b = (v - 0.5) * PI,
            x = cos(b);
          f(sin(a) * x, sin(b), cos(a) * x, q);
        },
        { nu: D(nu), nv: D(nv), m: hm, w: wf, c, flip }
      );
    el((x, y, z, q) => P(0.052 + y * 0.062, x * 0.025 - s * 0.004, z * (0.043 + 0.004 * y), q), palcaky ? 16 : 7, palcaky ? 14 : 5, wA(s), hc, true);
    el(
      (x, y, z, q) => P(0.096 + x * 0.026, -s * 0.02 + z * 0.026, y * 0.044 + 0.001, q),
      6,
      5,
      HB,
      (p, u, v, n) => mul(hc(p, u, v, n), 0.74 + 0.34 * abs(sin(v * 12.6))),
      false
    );
    el((x, y, z, q) => P(0.06 + y * 0.036, -s * 0.023 + x * 0.0145 - s * y * 0.006, 0.038 + z * 0.0155 + y * 0.006, q), 5, 4, HB, hc, true);
  }

  // nohy: teplé kalhoty, bota od paty ke špičce, holeň
  const cl = S.cl,
    bo = S.legs,
    pyj = bo === 'papuce',
    val = bo === 'valenky',
    hol = bo === 'holinky',
    tr = bo === 'boty' || val || hol,
    skryt = H.y0 < 0.66 && (hol || !!S.znak || 'chalat uniforma cerkeska maskac'.includes(S.body)),
    lm = skryt ? mat : pyj ? VS : S.body === 'oblek' ? RU : S.body === 'maskac' ? MK : WO;
  if (H.y0 > 0.66)
    g.surf(
      (u, v, q) => {
        const y = lerp(0.77, 1.05, v),
          a = (u - 0.5) * 2 * PI,
          e = ss(-0.1, 0.75, v);
        q.set(sin(a) * lerp(0.08, 0.174 + S.fat * 0.05, e) * (S.fem ? 1.05 : 1), y, cos(a) * lerp(0.055, 0.13 + S.fat * 0.05, e));
      },
      {
        nu: D(14),
        nv: 4,
        m: lm,
        w: p => {
          const k = ss(0.94, 0.8, p.y) * 0.45;
          return [PEL, 1 - k, p.x < 0 ? THR : THL, k];
        },
        c: tone(cl, 0.18),
        uv: p => [atan2(p.x, p.z) * 0.17, p.y]
      }
    );
  for (const s of [-1, 1]) {
    const w = wL(s),
      b = s < 0 ? THR : THL,
      X = s * HIPX,
      fk = 1 + S.fat * 0.22,
      T = hol
        ? [
            [0.37, 0.066],
            [0.43, 0.082],
            [0.47, 0.091],
            [0.55, 0.086],
            [0.65, 0.094],
            [0.78, 0.101 * fk],
            [0.94, 0.088 * fk]
          ]
        : tr
          ? [
              [0.33, 0.066],
              [0.375, 0.09],
              [0.43, 0.093],
              [0.52, 0.085],
              [0.64, 0.094],
              [0.78, 0.101 * fk],
              [0.94, 0.088 * fk]
            ]
          : pyj
            ? [
                [0.115, 0.072],
                [0.15, 0.076],
                [0.3, 0.072],
                [0.46, 0.073],
                [0.62, 0.083],
                [0.78, 0.094 * fk],
                [0.94, 0.086 * fk]
              ]
            : [
                [0.04, 0.068],
                [0.075, 0.079],
                [0.18, 0.073],
                [0.34, 0.074],
                [0.48, 0.08],
                [0.64, 0.092],
                [0.79, 0.1 * fk],
                [0.94, 0.088 * fk]
              ],
      n = T.length - 1;
    // pod dlouhým novým oděvem jsou stehna štíhlejší a v jeho barvě: když koleno v běhu vyjede skrz sukni, není to vidět
    if (skryt) for (const r of T) r[1] *= lerp(1, 0.74, ss(0.46, 0.6, r[0]));
    const wr = (y: number, a: number) =>
      (n3(sin(a) * 2 + s, y * 18, cos(a) * 2 + S.v) - 0.5) * (0.012 + 0.024 * gs(y - T[0][0] - 0.05, 0.09) + 0.014 * gs(y - 0.5, 0.07));
    g.surf(
      (u, v, q) => {
        const y = tab(T, v, 0),
          a = (u - 0.5) * 2 * PI,
          r = tab(T, v, 1) + wr(y, a);
        q.set(X + sin(a) * r * 0.96 - s * 0.008 * ss(0.6, 0.9, y), y, cos(a) * r * 1.04 + 0.002);
      },
      {
        nu: D(10),
        nv: D(n),
        m: lm,
        w,
        c: (p, u, v, q) => {
          const c = mixc(mul(tone(cl, 0.22, 9)(p, u, v, q), 1 + wr(p.y, (u - 0.5) * 2 * PI) * 20), mud, ss(0.6, 0.1, p.y) * 0.45);
          return skryt ? mixc(c, bodyCol(p, u, v, q), ss(H.y0 + 0.01, H.y0 + 0.08, p.y)) : c;
        },
        uv: (p, u, v) => [u * 0.5, p.y]
      }
    );
    const bc = stupBarva(
        val
          ? S.stup?.nohy != null
            ? '#847b6b'
            : ['#857c6d', '#5c5650', '#6d6458'][S.v]
          : pyj
            ? ['#7a3634', '#46566c', '#6b563c'][S.v]
            : hol
              ? S.stup?.nohy != null
                ? '#25272a'
                : ['#3b4a42', '#31353b', '#5b4a30'][S.v]
              : bo === 'boty'
                ? '#38302a'
                : ['#4a382b', '#3a342e', '#54412f'][S.v],
        S.stup?.nohy
      ),
      bm = val ? WO : pyj ? PD : hol ? RU : LE,
      /** valenky z batohu mají gumové galoše s červeným lemem jako na obrázku */ galose = val && S.stup?.nohy != null;
    const F = val
        ? [
            [-0.091, 0.001, 0.03],
            [-0.084, 0.04, 0.1],
            [-0.05, 0.054, 0.13],
            [0.0, 0.055, 0.13],
            [0.06, 0.054, 0.115],
            [0.12, 0.056, 0.092],
            [0.17, 0.052, 0.078],
            [0.205, 0.036, 0.058],
            [0.217, 0.001, 0.016]
          ]
        : [
            [-0.085, 0.001, 0.03],
            [-0.08, 0.03, 0.085],
            [-0.055, 0.04, 0.105],
            [-0.01, 0.043, 0.112],
            [0.045, 0.042, 0.096],
            [0.095, 0.048, 0.078],
            [0.145, 0.051, 0.066],
            [0.185, 0.042, 0.055],
            [0.207, 0.024, 0.04],
            [0.214, 0.001, 0.014]
          ],
      m = F.length - 1;
    g.surf(
      (u, v, q) => {
        const z = tab(F, v, 0),
          wd = tab(F, v, 1),
          h = tab(F, v, 2) * (pyj && z < 0 ? lerp(0.45, 1, ss(-0.05, 0.03, z)) : 1),
          a = u * 2 * PI,
          c = cos(a),
          sn = sin(a),
          y = h * 0.5 * (1 + sign(c) * pow(abs(c), 0.72));
        q.set(X + sign(sn) * pow(abs(sn), 0.72) * wd * (y < 0.02 ? 1.07 : 1) + s * 0.007 * ss(0.04, 0.15, z), y, z);
      },
      {
        nu: D(galose ? 18 : 9),
        nv: D(m),
        m: bm,
        k: 0.72,
        w: p => {
          const k = ss(0.075, 0.125, p.y);
          return [b + 2, 1 - k, b + 1, k];
        },
        c: (p, u, v, q) =>
          val && galose && p.y < 0.066
            ? p.y > 0.054
              ? lin('#a5281f')
              : lin('#17181a')
            : p.y < 0.02
              ? mul(lin(hol ? '#a08a5c' : S.stup?.nohy != null ? '#5d4a30' : '#2a241e'), 0.8)
              : mixc(tone(bc, 0.2, 16)(p, u, v, q), mud, ss(0.07, 0.02, p.y) * 0.5),
        flip: true
      }
    );
    if (pyj) {
      g.surf(
        (u, v, q) => {
          const a = (u - 0.5) * 2 * PI;
          q.set(X + sin(a) * 0.038, lerp(0.05, 0.16, v), -0.012 + cos(a) * 0.044);
        },
        { nu: 7, nv: 2, m: SK, w, c: tone(sk, 0.1) }
      );
      if (S.fem)
        g.tufts(
          D(12),
          (i, p, d) => {
            p.set(X, 0.062, 0.135);
            d.set(g.r() - 0.5, 0.8, g.r() - 0.3);
          },
          0.022,
          0.01,
          '#c9b99f',
          b + 2
        );
    }
    if (tr) {
      const hi = hol ? 0.45 : 0.4,
        R = hol
          ? [
              [0.06, 0.056],
              [0.13, 0.06],
              [0.22, 0.069],
              [0.33, 0.081],
              [hi - 0.018, 0.09],
              [hi, 0.093],
              [hi - 0.008, 0.062]
            ]
          : val
            ? [
                [0.06, 0.058],
                [0.12, 0.066],
                [0.2, 0.072],
                [0.3, 0.078],
                [hi - 0.015, 0.082],
                [hi, 0.08],
                [hi - 0.006, 0.055]
              ]
            : [
                [0.07, 0.05],
                [0.13, 0.053],
                [0.2, 0.059],
                [0.3, 0.068],
                [hi - 0.015, 0.074],
                [hi, 0.075],
                [hi - 0.006, 0.055]
              ],
        cr = (y: number, a: number) => (n3(sin(a) * 2 + s, y * 32, cos(a) * 2) - 0.5) * 0.016 * gs(y - 0.15, 0.1);
      g.surf(
        (u, v, q) => {
          const y = tab(R, v, 0),
            a = (u - 0.5) * 2 * PI,
            r = tab(R, v, 1) + cr(y, a);
          q.set(X + sin(a) * r, y, -0.006 + cos(a) * r * 1.06);
        },
        {
          nu: D(9),
          nv: D(R.length - 1),
          m: bm,
          k: 0.6,
          w,
          c: (p, u, v, q) =>
            mul(tone(bc, 0.2, 12)(p, u, v, q), (v > 0.84 ? (hol && v < 0.9 ? 1.7 : 0.55) : 1) * (1 + cr(p.y, (u - 0.5) * 2 * PI) * 30))
        }
      );
    }
  }

  // krk a hlava, výstroj
  g.surf(
    (u, v, q) => {
      const a = (u - 0.5) * 2 * PI;
      q.set(sin(a) * 0.058, lerp(1.43, 1.575, v), lerp(-0.012, 0.0, v) + cos(a) * 0.06);
    },
    { nu: D(9), nv: 2, m: SK, w: wN, c: tone(dark(sk, 0.8), 0.08) }
  );
  buildHead(g, S, D);
  if (S.pack === 'krosna') krosna(g, S, D, H);
  else if (S.pack) buildPack(g, S, D, H);
  if (S.vest === 'plat') plat(g, S, D, H, uvC);
  else if (S.vest) {
    const vc = stupBarva('#4a5236', S.stup?.vesta),
      kovV = kovStupne(S.stup?.vesta ?? 0),
      mez = (x: number, n: number) => (x < 1 ? x * 0.07 : x > n - 1 ? 1 - 0.07 * (n - x) : lerp(0.07, 0.93, (x - 1) / (n - 2))),
      latka = tone(vc, 0.14, 9);
    // tělo vesty s vodorovnými popruhy, nahoře i dole olemované; nad pasem má výřezy na ruce
    const vyrez = (t: number, y: number) => ss(0.5, 0.78, abs(sin(t))) * ss(1.2, 1.29, y);
    g.surf(
      (u, v, q) => {
        const t = (u - 0.5) * 2 * PI,
          y = lerp(1.0, 1.4, v);
        H.pt(t, y, lerp(0.016 + 0.012 * sin(clamp(v) * PI), -0.03, vyrez(t, y)), q);
      },
      {
        nu: D(30),
        nv: D(16),
        m: WO,
        w: wT,
        c: (p, u, v, n) => {
          const e = vyrez((u - 0.5) * 2 * PI, lerp(1.0, 1.4, v));
          return mul(
            latka(p, u, v, n),
            v < 0.05 || v > 0.95 || (e > 0.12 && e < 0.9) ? 0.5 : p.y > 1.2 && ((p.y - 1.2) / 0.034) % 1 < 0.42 ? 0.7 : 1
          );
        },
        uv: uvC
      }
    );
    /** Našitá kapsa s ostrou hranou a klopou. */
    const kapsa = (t0: number, t1: number, y0: number, y1: number, o: number, kl = 0.64) => {
      const nu = 5,
        nv = 6;
      g.surf(
        (u, v, q) => {
          const e = clamp(min(u * nu, (1 - u) * nu, v * nv, (1 - v) * nv));
          H.pt(lerp(t0, t1, mez(u * nu, nu)), lerp(y0, y1, mez(v * nv, nv)), lerp(0.02, o + (v > kl ? 0.005 : 0), e), q);
        },
        {
          nu,
          nv,
          m: WO,
          w: wT,
          c: (p, u, v, n) => mul(latka(p, u, v, n), min(u * nu, (1 - u) * nu, v * nv, (1 - v) * nv) < 0.5 ? 0.42 : v > kl ? 1.12 : 0.86),
          uv: uvC
        }
      );
      const q = V3();
      H.pt((t0 + t1) / 2, lerp(y0, y1, kl + 0.06), o + 0.007, q);
      g.part(ME, wT, g => g.at(q.x, q.y, q.z, g => g.sph(0.0068, kovV, { seg: 5, ao: 0 })), 0.9);
    };
    for (const x of [-0.72, -0.35, 0.02, 0.39]) kapsa(x, x + 0.32, 1.012, 1.178, 0.076);
    kapsa(-0.62, -0.16, 1.225, 1.335, 0.046);
    kapsa(PI - 0.5, PI + 0.5, 1.1, 1.36, 0.044, 0.8);
    for (const s of [-1, 1])
      g.rope(
        (v, o) => {
          const a = lerp(-0.95, 0.95, v);
          H.pt(a > 0 ? s * 0.42 : PI - s * 0.42, 1.352 + 0.146 * cos(a * 1.6), 0.018, o);
          o.z = lerp(-0.13, 0.13, (a + 0.95) / 1.9);
          o.x = s * 0.105;
        },
        () => [0.0095, 0.03],
        (v, p, o) => o.set(0, 1, p.z * 3),
        { nu: 5, nv: D(6), m: WO, w: wT, c: tone(dark(vc, 0.82)) }
      );
    // přezky na ramenních popruzích
    for (const s of [-1, 1]) {
      const q = V3();
      H.pt(s * 0.42, 1.365, 0.034, q);
      g.part(ME, wT, g => g.at(q.x, q.y, q.z, g => g.ry(s * 0.42).box(0.034, 0.024, 0.007, kovV, { ao: 0 })), 0.9);
    }
  }
  if (S.znak) znaky(g, S, D, H);
  if (S.stup) vystroj(g, S, D, H);
  const sph = [
    [0, 1.63, 0, 0.1],
    [0, 1.36, 0, 0.15],
    [0, 1.2, 0, 0.155],
    [0, 1.03, 0, 0.15],
    [0, 0.88, 0, 0.15]
  ];
  if (long) for (let y = 0.76; y > H.y0 + 0.08; y -= 0.16) sph.push([0, y, 0, 0.18]);
  for (const s of [-1, 1]) {
    const O = shP(s),
      d = arD(s);
    for (const t of [0.06, 0.2, 0.34, 0.47, 0.6]) sph.push([O.x + d.x * t, O.y + d.y * t, 0, 0.055]);
    for (const y of [0.72, 0.56, 0.4, 0.25, 0.1]) sph.push([s * HIPX, y, 0, 0.065]);
  }
  if (S.pack) sph.push([0, 1.18, -0.27, 0.15]);
  if (S.head === 'usanka') sph.push([0, 1.75, 0, 0.1]);
  if (S.pov) povlak(g, S);
  g.bake(sph, 1.75, 0.7);
  return g.done(true);
}

// ───────────────────────── hlava, čepice, masky
const HC = V3(0, 1.632, 0.006),
  HR = [0.0815, 0.1225, 0.103];
function buildHead(g: SB, S: Sty, D: (n: number) => number) {
  const ten = S.face === 'static',
    fem = S.fem,
    sk = S.sk,
    hr = lin(S.hair),
    full = S.face === 'gp5',
    bal = (S.head === 'kukla' || S.face === 'kukla') && !ten && !full,
    w = HEA,
    at = (x: number, y: number, z: number, q: V) => q.set(HC.x + x, HC.y + y, HC.z + z),
    ro: Out = (v, p, o) => o.set(p.x - HC.x, 0, p.z - HC.z),
    wNk: Wf = p => {
      const k = ss(1.45, 1.54, p.y);
      return [CHE, 1 - k, HEA, k];
    };
  const skull = (u: number, v: number, q: V, off = 0, plain = false) => {
    const t = u * 2 - 1,
      th = PI * sign(t) * pow(abs(t), 1.25),
      ph = lerp(-1.42, 1.5708, v),
      c = cos(ph),
      sx = sin(th) * c,
      sy = sin(ph),
      sz = cos(th) * c,
      fr = ss(0.05, 0.75, sz);
    let x = sx * (HR[0] + off),
      y = sy * (HR[1] + off),
      z = sz * (HR[2] + off);
    const lw = ss(-0.05, -0.95, sy);
    x *= 1 - lw * (fem ? 0.34 : 0.24);
    z += lw * fr * 0.01;
    if (sz < 0 && sy < 0) z *= 1 - lw * 0.35;
    if (off < 0.02 && !plain) {
      const k = 1 - off / 0.02;
      z +=
        k *
        fr *
        (0.025 * gs(x, 0.0135) * gs(y + 0.018, 0.024) +
          0.013 * gs(x, 0.011) * gs(y - 0.013, 0.03) +
          0.007 * gs(y - 0.04, 0.015) * gs(x, 0.05) -
          0.013 * gs(abs(x) - 0.03, 0.017) * gs(y - 0.018, 0.015) +
          0.006 * gs(x, 0.026) * gs(y + 0.057, 0.014) +
          0.008 * gs(x, 0.022) * gs(y + 0.1, 0.016));
      x += k * sign(x) * 0.005 * gs(y + 0.006, 0.022) * fr;
    }
    at(x, y, z, q);
  };
  const hatted = S.head !== 'nic' && S.head !== 'natacky',
    scalp: Cf = (p, u, v, n) => {
      const y = (p.y - HC.y) / HR[1],
        z = (p.z - HC.z) / HR[2],
        b = tone(sk, 0.07, 18)(p, u, v, n),
        h = max(ss(0.62, 0.74, y + max(0, -z) * 0.2), ss(-0.02, -0.25, z) * ss(-0.62, -0.4, y));
      return mixc(b, mul(hr, 0.8), h * (S.strih ? STRIH[S.strih][2] : S.hs == 0 && !hatted && !fem ? 0.35 : 0.95));
    };
  if (full) {
    // GP-5: gumová maska přes celou hlavu, kulaté zorníky, filtr
    const qo = S.stup?.oblicej,
      rc = qo != null ? stupBarva('#8d8e80', qo) : S.v == 1 ? '#4d5046' : '#a9ab9b';
    g.surf(
      (u, v, q) => {
        skull(u, v, q, 0.0075);
        const x = q.x - HC.x,
          y = q.y - HC.y,
          f = ss(0.02, 0.08, q.z - HC.z);
        q.z += f * (0.016 * gs(x, 0.03) * gs(y + 0.045, 0.03) + 0.007 * gs(abs(x) - 0.034, 0.024) * gs(y - 0.014, 0.026));
        q.x += sign(x) * f * 0.005 * gs(y + 0.05, 0.03);
      },
      {
        nu: D(16),
        nv: D(11),
        m: RU,
        w,
        c: tone(rc, 0.12, 14, p => 1 - 0.35 * gs(p.y - HC.y + 0.035, 0.012) * ss(0.03, 0.09, p.z - HC.z)),
        uv: p => [p.x, p.y]
      }
    );
    for (const s of [-1, 1]) {
      const a = s * 0.3,
        cx = HC.x + s * 0.036,
        cy = HC.y + 0.014,
        cz = HC.z + 0.099;
      g.push()
        .t(cx, cy, cz)
        .ry(a)
        .rx(PI / 2 - 0.06);
      g.part(
        ME,
        w,
        g =>
          g.lathe(
            [
              [0.0335, -0.006],
              [0.0335, 0.006],
              [0.028, 0.01]
            ],
            (qo ?? 0) > 2 ? kovStupne(qo!) : '#8a8776',
            { seg: D(10), ao: 0 },
            false
          ),
        (qo ?? 0) > 2 ? 0.95 : 0.4
      );
      g.pop();
      g.surf(
        (u, v, q) => {
          const t = u * 2 * PI,
            r = (1 - v) * 0.0295,
            h = 0.006 + 0.007 * (1 - (1 - v) * (1 - v)),
            X = cos(t) * r,
            Y = sin(t) * r;
          q.set(cx + X * cos(a) + h * sin(a), cy + Y, cz - X * sin(a) + h * cos(a));
        },
        { nu: D(10), nv: 2, m: GL, w, c: '#1d2422', uv: (p, u, v) => [cos(u * 2 * PI) * (1 - v), sin(u * 2 * PI) * (1 - v)] }
      );
    }
    g.push()
      .t(HC.x, HC.y - 0.058, HC.z + 0.103)
      .rx(PI / 2 + 0.42);
    g.part(RU, w, g => g.cyl(0.024, 0.028, 0.02, dark(rc, 0.8), { seg: D(8), ao: 0 }));
    g.t(0, 0.016, 0);
    g.part(
      ME,
      w,
      g =>
        g.lathe(
          [
            [0.043, 0],
            [0.046, 0.004],
            [0.046, 0.062],
            [0.043, 0.068],
            [0.018, 0.07]
          ],
          qo != null ? stupBarva('#4b5a3c', qo) : '#6d7760',
          { seg: D(11), ao: 0.1 }
        ),
      0.5
    );
    g.pop();
  } else {
    const o = bal ? 0.005 : 0;
    g.surf((u, v, q) => skull(u, v, q, o, ten), {
      nu: D(16),
      nv: D(11),
      m: ten ? TV : bal ? BA : FA,
      w,
      c: ten ? (p, u, v, n) => mul(scalp(p, u, v, n), 0.7) : bal ? tone(sk, 0.07, 18) : scalp,
      uv: p => [(p.x - HC.x) / 0.0775, (p.y - HC.y) / 0.117],
      // co kreslí tvar: strniště, žena, roky a co v obličeji zůstalo
      k:
        (fem ? 10 : 0) +
        (S.vo >= 0 ? 1 : fem ? 0 : min(1, S.must)) +
        20 * (S.leta || 0) +
        100 * (S.stopa ? ['jizva', 'mraz', 'saze'].indexOf(S.stopa) + 1 : 0) +
        (bal && S.stup?.oblicej != null ? 1000 * (S.stup.oblicej + 1) : 0)
    });
    if (bal) {
      // kukla jde až přes krk, dole má lem s barevným proužkem
      const qo = S.stup?.oblicej ?? 1,
        vlna = tone(stupBarva('#26272a', qo), 0.2, 18),
        prouz = lin(qo > 3 ? '#e0aa3c' : qo > 2 ? '#c9ccd2' : '#8e2820');
      g.surf(
        (u, v, q) => {
          const a = u * 2 * PI,
            r = lerp(0.066, 0.078, v * v);
          at(sin(a) * r, lerp(-0.085, -0.185, v), -0.014 + cos(a) * r * 1.08, q);
        },
        { nu: D(12), nv: 9, m: KN, w: wNk, c: (p, u, v, n) => (v > 0.5 && v < 0.68 ? prouz : vlna(p, u, v, n)), flip: true }
      );
    }
  }
  if (!full && !bal && !['satek', 'kapuce', 'usanka'].includes(S.head))
    for (const s of [-1, 1])
      g.surf(
        (u, v, q) => {
          const a = u * 2 * PI,
            b = (v - 0.5) * PI;
          at(s * (0.082 + cos(b) * sin(a) * 0.009), -0.004 + sin(b) * 0.033, -0.008 + cos(b) * cos(a) * 0.018, q);
        },
        { nu: 5, nv: 4, m: SK, w, c: tone(dark(sk, 0.92), 0.1), flip: s > 0 }
      );

  // skořápka kolem hlavy: pól míří dopředu, a = kolem obličeje (0 = temeno), rim = kde začíná u obličeje
  const shell = (
    rim: (a: number) => number,
    off: (a: number, t: number) => number,
    o: { nu: number; nv: number; a0?: number; a1?: number; c: Cf | string; m: number; nz?: number; nf?: number; sw?: boolean }
  ) =>
    g.surf(
      (u, v, q) => {
        const a = lerp(o.a0 ?? -PI, o.a1 ?? PI, u),
          t = lerp(rim(a), PI - 0.02, v),
          E = off(a, v),
          st = sin(t);
        let x = st * sin(a) * (HR[0] + E);
        const y = st * cos(a) * (HR[1] + E),
          z = cos(t) * (HR[2] + E);
        if (y < 0) x *= 1 - ss(0, -0.11, y) * 0.2;
        const F = o.nf ?? 60,
          k = o.nz ? 1 + (n3(x * F + 9, y * F, z * F) - 0.5) * o.nz : 1;
        at(x * k, y * k, z * k, q);
      },
      { nu: o.nu, nv: o.nv, m: o.m, w, c: o.c, sw: o.sw }
    );
  /** Cíp šátku nebo kapuce splývající na ramena. */
  const skirt = (r0: number, r1: number, z1: number, drop: number, back: number, m: number, c: Cf, wav = 0.06) =>
    g.surf(
      (u, v, q) => {
        const t = (u - 0.5) * 2 * PI,
          b = max(0, -cos(t)),
          r = pow(v, 0.8),
          f = 1 + wav * sin(t * 7) * v;
        q.set(HC.x + sin(t) * lerp(r0, r1, r) * f, 1.55 - v * (drop + b * back) - r * 0.03, -0.01 + cos(t) * lerp(r0 * 0.98, z1, r) * f + r * 0.008);
      },
      { nu: D(18), nv: 4, m, w: wNk, c, flip: true }
    );
  const hc = S.ch,
    hair = tone(S.hair, 0.25, 26);
  /** Vlasy pod temenem: na krk, dlouhé na záda, nebo cop přes rameno. */
  const zezadu = () => {
    if (S.dl === 3)
      return g.rope(
        curve([
          [HC.x - 0.03, HC.y - 0.035, HC.z - 0.1],
          [HC.x - 0.092, HC.y - 0.092, HC.z - 0.05],
          [HC.x - 0.112, HC.y - 0.13, HC.z + 0.045],
          [HC.x - 0.1, HC.y - 0.2, HC.z + 0.142],
          [HC.x - 0.088, HC.y - 0.33, HC.z + 0.178]
        ]),
        v => {
          const r = (0.0165 + 0.0045 * abs(sin(v * 22))) * (v > 0.94 ? 0.55 : 1);
          return [r, r * 1.15];
        },
        ro,
        { nu: D(6), nv: D(22), m: HA, w: wNk, c: tone(S.hair, 0.3, 40, (p, u, v) => 0.74 + 0.4 * abs(sin(v * 22))) }
      );
    const L = S.dl === 2 ? 0.3 : fem ? 0.16 : 0.115,
      sir = S.dl === 2 ? 0.7 : 0.62,
      ven = S.dl === 2 ? 0.05 : 0.008;
    g.surf(
      (u, v, q) => {
        const a = lerp(-sir, sir, u),
          t = a * PI + PI,
          kr = 1 - 0.12 * n3(u * 9, 3, 1) * v;
        at(sin(t) * (0.092 + (ven + 0.004) * v), lerp(0.02, 0.02 - L * kr, v), -0.008 + cos(t) * (0.102 + ven * v), q);
      },
      { nu: D(14), nv: S.dl === 2 ? 7 : 4, m: HA, w: wNk, c: tone(S.hair, 0.3, 30, (p, u) => 0.82 + 0.3 * n3(u * 30, 1, 2)), flip: true }
    );
  };
  // dlouhé vlasy koukají i zpod čepice
  if (S.strih && S.dl && !full && ['usanka', 'cepice', 'brigadyrka', 'helma'].includes(S.head)) zezadu();
  if (S.head === 'nic' && !full && !bal) {
    if (S.dl) {
      shell(
        a => 0.86 + 0.3 * abs(sin(a)) * (abs(a) > 1.2 ? 1.2 : 1),
        () => 0.012,
        { nu: D(14), nv: D(6), a0: -2.2, a1: 2.2, c: hair, m: HA, nz: 0.1, sw: false }
      );
      if (S.strih) zezadu();
      else if (S.hs == 3 || ten)
        g.surf(
          (u, v, q) => {
            const a = u * 2 * PI,
              b = (v - 0.5) * PI;
            at(cos(b) * sin(a) * 0.042, 0.064 + sin(b) * 0.038, -0.104 + cos(b) * cos(a) * 0.038, q);
          },
          { nu: D(8), nv: 5, m: HA, w, c: hair }
        );
      else
        g.surf(
          (u, v, q) => {
            const t = lerp(-0.62, 0.62, u) * PI + PI;
            at(sin(t) * (0.092 + 0.012 * v), lerp(0.02, -0.14, v), -0.008 + cos(t) * (0.102 + 0.008 * v), q);
          },
          { nu: D(12), nv: 4, m: HA, w: wNk, c: hair, flip: true }
        );
    } else if (S.strih === 'jezek') {
      shell(
        a => 0.88 + 0.08 * abs(sin(a)) + (abs(a) > 1.35 ? 0.42 : 0) * ss(1.3, 1.6, abs(a)),
        () => 0.003,
        { nu: D(14), nv: D(6), a0: -1.9, a1: 1.9, c: tone(S.hair, 0.4, 90), m: HA, nz: 0.05 }
      );
    } else if (S.hs > 0 && S.face !== 'obvaz' && S.face !== 'kominek') {
      shell(
        a =>
          (S.strih === 'patka'
            ? 0.6 + 0.2 * abs(sin(a - 0.35))
            : S.hs == 3
              ? 0.62 + 0.42 * gs(abs(a) - 0.62, 0.34) + 0.15 * abs(sin(a))
              : 0.82 + 0.1 * abs(sin(a))) +
          (abs(a) > 1.35 ? 0.42 : 0) * ss(1.3, 1.6, abs(a)),
        () => (S.hs == 2 ? 0.014 : 0.007),
        { nu: D(14), nv: D(6), a0: -1.95, a1: 1.95, c: hair, m: HA, nz: S.hs == 2 ? 0.22 : 0.06 }
      );
      if (S.hs == 2)
        g.tufts(
          D(34),
          (i, p, d) => {
            const a = g.r() * 6.28,
              b = g.r() * 0.9 + 0.45;
            d.set(cos(a) * cos(b), sin(b), sin(a) * cos(b) - 0.2);
            at(d.x * 0.088, d.y * 0.128, d.z * 0.108, p);
          },
          0.024,
          0.012,
          S.hair,
          w,
          HA
        );
    }
  } else if (S.head === 'satek') {
    const c = tone(hc, 0.22, 14, (p, u, v) => 1 - 0.3 * ss(0.12, 0, v));
    shell(
      a => 0.8 + 0.36 * pow(abs(sin(a / 2)), 1.3) + 0.06 * sin(abs(a) * 3),
      (a, v) => 0.013 + 0.01 * sin(v * PI) + 0.004 * sin(a * 9 + v * 5),
      { nu: D(18), nv: D(6), c, m: FL }
    );
    skirt(0.074, 0.212, 0.166, 0.118, 0.12, FL, tone(hc, 0.22, 14));
    g.surf(
      (u, v, q) => {
        const a = u * 2 * PI,
          b = (v - 0.5) * PI;
        at(cos(b) * sin(a) * 0.03, -0.136 + sin(b) * 0.024, 0.075 + cos(b) * cos(a) * 0.024, q);
      },
      { nu: 7, nv: 4, m: FL, w, c: tone(dark(hc, 0.8)) }
    );
    for (const s of [-1, 1])
      g.rope(
        (v, o) => {
          at(s * (0.012 + v * 0.055), -0.138 - v * 0.105, 0.082 + sin(v * 2) * 0.034, o);
        },
        v => [0.008, 0.012 + 0.022 * v],
        (v, p, o) => o.set(0, 0.3, 1),
        { nu: 5, nv: 3, m: FL, w: wNk, c: tone(dark(hc, 0.85)) }
      );
  } else if (S.head === 'kapuce') {
    const m = S.body === 'plast' || S.body === 'oblek' ? RU : S.body === 'maskac' ? MK : WO,
      rim = (a: number) => 0.58 + 0.52 * pow(abs(sin(a / 2)), 1.6),
      off = (a: number, v: number) => 0.03 + 0.024 * sin(v * PI) + (abs(a) < 1 ? 0.012 * cos(a * 1.5) * sin(v * PI) : 0) + 0.005 * sin(a * 7 + v * 6);
    shell(rim, off, { nu: D(20), nv: D(7), c: tone(hc, 0.2, 10, (p, u, v) => 0.78 + 0.3 * v + (v < 0.02 ? 0.3 : 0)), m });
    g.surf(
      (u, v, q) => {
        const a = lerp(-PI, PI, u),
          t = lerp(rim(a) + 0.24, rim(a), v),
          E = lerp(0.01, 0.03, v),
          s = sin(t);
        let x = s * sin(a) * (HR[0] + E);
        const y = s * cos(a) * (HR[1] + E);
        if (y < 0) x *= 1 - ss(0, -0.11, y) * 0.2;
        at(x, y, cos(t) * (HR[2] + E), q);
      },
      { nu: D(16), nv: 1, m, w, c: () => mul(lin(hc), 0.16), flip: false }
    );
    skirt(0.086, 0.19, 0.154, 0.1, 0.05, m, tone(hc, 0.2, 10), 0.04);
    if (S.body === 'parka')
      trim(
        g,
        D,
        (v, o) => {
          const a = lerp(-2.5, 2.5, v),
            t = rim(a) - 0.03,
            E = 0.04,
            s = sin(t);
          at(s * sin(a) * (HR[0] + E), s * cos(a) * (HR[1] + E), cos(t) * (HR[2] + E), o);
        },
        0.023,
        '#a08c69',
        w,
        18,
        40,
        (v, p, o) => o.set(p.x - HC.x, p.y - HC.y, (p.z - HC.z) * 0.8)
      );
  } else if (S.head === 'natacky') {
    // natáčky v řadách, šátek jen naznačený vlasy
    shell(
      a => 0.84 + 0.26 * abs(sin(a)),
      () => 0.01,
      { nu: D(12), nv: D(5), a0: -2.1, a1: 2.1, c: hair, m: HA }
    );
    const cc = ['#a4737e', '#6a8296', '#ab9a62', '#7f9270'];
    let i = 0;
    for (const [e, n, o] of [
      [1.02, 1, 0],
      [0.62, 3, 0.55],
      [0.22, 3, 0.62],
      [-0.25, 3, 0.66],
      [-0.75, 3, 0.62]
    ] as number[][])
      for (let k = 0; k < n; k++) {
        const a = (k - (n - 1) / 2) * o,
          d = V3(sin(a), cos(a) * cos(1.35 - e), cos(a) * sin(e)).normalize();
        g.push().t(HC.x + d.x * 0.102, HC.y + 0.012 + d.y * 0.133, HC.z + d.z * 0.117);
        g.M.multiply(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d)));
        g.rz(PI / 2).t(0, -0.028, 0);
        g.part(PL, w, g =>
          g.lathe(
            [
              [0.017, 0],
              [0.0195, 0.004],
              [0.0195, 0.052],
              [0.017, 0.056]
            ],
            cc[(i++ + S.v) % 4],
            { seg: 7, j: 0.12, ao: 0.1 }
          )
        );
        g.pop();
      }
  } else if (S.head !== 'nic') {
    const o = { g, S, D, at, ro, wNk, skull, shell, skirt, hc, hair, zezadu };
    if (!pokryvka(o)) hlava2(o);
  }

  // obličej: vousy, knír, brýle, šála, respirátor
  const mous = (c: Cf, r0: number, dr: number, L: number) => {
    for (const s of [-1, 1])
      g.surf(
        (u, v, q) => {
          const a = u * 2 * PI,
            t = v,
            r = sin(PI * pow(clamp(t), 0.68)) * r0 + 0.0015;
          at(s * t * L, -0.041 - t * t * dr + cos(a) * r, 0.1135 - t * t * 0.024 + sin(a) * r, q);
        },
        { nu: 5, nv: D(4), m: HA, w, c, flip: s > 0 }
      );
  };
  const brada = S.vo === 3;
  if (S.vo >= 0 && ['vousy', 'oblicej', 'bryle'].includes(S.face)) {
    const L = [0.03, 0.075, 0.165, 0.035][S.vo],
      sir = brada ? 0.4 : 1.42,
      c = tone(S.hair, 0.28, 34, (p, u, v) => 0.72 + 0.5 * v);
    g.surf(
      (u, v, q) => {
        const a = lerp(-sir, sir, u),
          c = cos(a),
          t = clamp(v),
          len = lerp(0.055, 0.094 + L, pow(max(0, c), 0.8)),
          y = (brada ? -0.062 : -0.031) - 0.01 * c + 0.054 * pow(abs(sin(a)), 3) - t * len * (brada ? 0.75 : 1),
          bu = sin(pow(t, 0.75) * PI * 0.92),
          rx = 0.078 * (1 - ss(-0.04, -0.16 - L, y) * 0.55),
          rz = 0.103 - t * 0.022;
        at(sin(a) * (rx + bu * 0.015), y, c * (rz + bu * (0.025 + L * 0.1)) + (t > 0.92 ? (-0.03 * (t - 0.92)) / 0.08 : 0) + L * 0.12 * t, q);
      },
      {
        nu: D(14),
        nv: D(7),
        m: HA,
        w: p => {
          const k = ss(1.38, 1.5, p.y);
          return [CHE, (1 - k) * 0.5, HEA, 0.5 + k * 0.5];
        },
        c,
        flip: true
      }
    );
    g.tufts(
      D(brada ? 12 : 30 + L * 160),
      (i, p, d) => {
        const a = (g.r() - 0.5) * (brada ? 0.7 : 2.5),
          c = cos(a),
          t = 0.35 + g.r() * 0.62,
          len = lerp(0.055, 0.094 + L, pow(max(0, c), 0.8));
        at(sin(a) * (0.082 - t * 0.022), -0.034 - t * len, c * (0.113 - t * 0.012 + L * 0.1) + L * 0.12 * t, p);
        d.set(sin(a) * 0.35, -1, c * 0.28);
      },
      0.026 + L * 0.12,
      0.01,
      S.hair,
      w,
      HA
    );
    mous(c, brada ? 0.008 : 0.011, 0.03, brada ? 0.04 : 0.048);
  } else if (!fem && !ten && !full && !bal && S.must == 2 && (S.face === 'oblicej' || S.face === 'bryle'))
    mous(tone(S.hair, 0.28, 34), 0.0125, 0.026, 0.046);
  if (S.face === 'svarbryle' || S.face === 'obvaz' || S.face === 'kominek') tvar2({ g, S, D, at, ro, wNk, skull, shell, skirt, hc, hair });
  if (S.face === 'bryle')
    for (const s of [-1, 1]) {
      const cx = HC.x + s * 0.032,
        cy = HC.y + 0.014,
        cz = HC.z + 0.11,
        a = s * 0.16;
      g.push()
        .t(cx, cy, cz)
        .ry(a)
        .rx(PI / 2);
      g.part(PL, w, g =>
        g.lathe(
          [
            [0.0255, -0.002],
            [0.0255, 0.003],
            [0.021, 0.003]
          ],
          '#3b2d22',
          { seg: D(9), ao: 0 },
          false
        )
      );
      g.pop();
      g.surf(
        (u, v, q) => {
          const t = u * 2 * PI,
            r = (1 - v) * 0.0215,
            X = cos(t) * r;
          q.set(cx + X * cos(a), cy + sin(t) * r, cz + 0.001 - X * sin(a) + 0.003 * v);
        },
        { nu: D(9), nv: 1, m: GL, w, c: '#6a726f', uv: (p, u, v) => [cos(u * 2 * PI) * (1 - v), sin(u * 2 * PI) * (1 - v)] }
      );
      g.part(PL, w, g => {
        g.tube(
          [
            [HC.x + s * 0.055, cy + 0.002, cz - 0.012],
            [HC.x + s * 0.083, cy + 0.002, HC.z]
          ],
          0.0022,
          '#3b2d22',
          { seg: 4 }
        );
        if (s > 0)
          g.tube(
            [
              [HC.x - 0.008, cy + 0.004, cz + 0.004],
              [HC.x + 0.008, cy + 0.004, cz + 0.004]
            ],
            0.0024,
            '#3b2d22',
            { seg: 4 }
          );
      });
    }
  if (S.face === 'sala') {
    const qo = S.stup?.oblicej,
      c = qo != null ? stupBarva('#2b3f63', qo) : ['#8f3833', '#67755f', '#7d7360'][S.v],
      pruh = [lin(qo != null && qo > 3 ? '#e0aa3c' : '#d9cfb8'), lin('#a5322a')],
      zaklad = tone(c, 0.22, 16);
    for (const [y, a, b, r, z] of [
      [-0.07, 0.087, 0.1, 0.025, 0.006],
      [-0.114, 0.096, 0.098, 0.029, -0.002],
      [-0.15, 0.108, 0.102, 0.028, -0.01]
    ] as number[][])
      g.rope(
        (v, o) => {
          const t = (v - 0.5) * 2 * PI;
          at(sin(t) * a, y + 0.01 * cos(t) + 0.006 * sin(t * 2 + y * 40), z + cos(t) * b, o);
        },
        v => [r * 0.66 + 0.003 * sin(v * 30), r],
        ro,
        { nu: 7, nv: D(14), m: KN, w: wNk, c: tone(c, 0.22, 16) }
      );
    g.rope(
      (v, o) => {
        at(0.05 + v * 0.02, -0.15 - v * 0.2, 0.092 + sin(v * 2.2) * 0.058, o);
      },
      () => [0.009, 0.034],
      (v, p, o) => o.set(0.1, 0, 1),
      {
        nu: 5,
        nv: qo != null ? 22 : 4,
        m: KN,
        w: CHE,
        // konec šály má bílé a červené pruhy jako na obrázku
        c:
          qo != null
            ? (p, u, v) => (v < 0.3 ? zaklad(p, u, v, p) : mul(pruh[floor((v - 0.3) * 8.5) % 2], 0.8 + 0.4 * n3(p.x * 60, p.y * 60, p.z * 60)))
            : zaklad
      }
    );
  }
  if (S.face === 'respirator') {
    const c = S.v == 0 ? '#d6d2c1' : '#6a7669';
    g.surf(
      (u, v, q) => {
        const a = u * 2 * PI,
          r = v,
          x = sin(a) * r * 0.05,
          y = -cos(a) * r * 0.048,
          h = sqrt(max(0, 1 - r * r));
        at(x * (y > 0 ? 1 - y * 6 : 1), -0.054 + y, 0.084 + h * 0.058 - abs(x) * 0.45, q);
      },
      { nu: D(11), nv: D(4), m: S.v == 0 ? WO : RU, w, c: tone(c, 0.1, 20), uv: p => [p.x, p.y], flip: true }
    );
    for (const s of [-1, 1]) {
      g.push()
        .t(HC.x + s * 0.042, HC.y - 0.062, HC.z + 0.105)
        .ry(s * 0.75)
        .rx(PI / 2 + 0.12);
      g.part(
        ME,
        w,
        g =>
          g.lathe(
            [
              [0.028, 0],
              [0.03, 0.003],
              [0.03, 0.021],
              [0.025, 0.024]
            ],
            S.v == 0 ? '#a9a698' : '#8f4a40',
            { seg: D(9), ao: 0 }
          ),
        0.7
      );
      g.pop();
      g.part(PL, w, g =>
        g.tube(
          [
            [HC.x + s * 0.048, HC.y - 0.042, HC.z + 0.074],
            [HC.x + s * 0.088, HC.y - 0.018, HC.z - 0.01],
            [HC.x + s * 0.062, HC.y + 0.01, HC.z - 0.09]
          ],
          0.004,
          '#3b3a35',
          { seg: 4 }
        )
      );
    }
  }
}
function buildPack(g: SB, S: Sty, D: (n: number) => number, H: ReturnType<typeof hull>) {
  const vlastni = S.stup?.zada != null,
    c = nabilo(stupBarva(vlastni ? '#7d6a42' : ['#75714f', '#626c4d', '#80704f'][S.v], S.stup?.zada), S, 'zada'),
    back = H.row(1.22),
    z0 = -(back[2] - back[3]) - 0.012,
    bag = (cx: number, cy: number, cz: number, a: number, h: number, b: number, col: string, nu: number, nv: number, e = 0.42) =>
      g.surf(
        (u, v, q) => {
          const t = u * 2 * PI,
            p = (v - 0.5) * PI,
            s = sin(t),
            k = cos(t),
            r = pow(max(0, cos(p)), 0.34),
            y = sign(sin(p)) * pow(abs(sin(p)), 0.62);
          q.set(
            cx + sign(s) * pow(abs(s), e) * a * r * (1 + 0.05 * (1 - y)),
            cy + y * h,
            cz + sign(k) * pow(abs(k), e) * b * r * (1 - 0.1 * y) + (n3(s * 3 + cx * 9, y * 4, k * 3) - 0.5) * 0.018
          );
        },
        {
          nu: D(nu),
          nv: D(nv),
          m: WO,
          w: CHE,
          c: tone(col, 0.22, 9, p => 0.72 + 0.36 * ss(cy - h, cy + h, p.y)),
          uv: p => [abs(p.x) + abs(p.z), p.y]
        }
      );
  bag(0, 1.165, z0 - 0.085, 0.15, 0.2, 0.094, c, 16, 8);
  for (const s of [-1, 1]) bag(s * 0.166, 1.1, z0 - 0.08, 0.036, 0.098, 0.062, dark(c, 0.86), 9, 5);
  bag(0, 1.085, z0 - 0.186, 0.104, 0.09, 0.03, dark(c, 0.88), 10, 5);
  g.surf(
    (u, v, q) => {
      const x = (u - 0.5) * 0.31,
        t = v;
      q.set(x * (1 - 0.06 * t), 1.37 - t * t * 0.17 + 0.006 * cos(x * 20), z0 - 0.01 - sin(min(1, t * 1.25) * 1.5708) * 0.19 - 0.003);
    },
    { nu: 4, nv: D(6), m: WO, w: CHE, c: tone(dark(c, 1.12), 0.2, 9, (p, u, v) => (v > 0.93 ? 0.7 : 1)), uv: (p, u, v) => [p.x, v * 0.3] }
  );
  for (const s of [-1, 1]) {
    g.part(LE, CHE, g =>
      g.tube(
        [
          [s * 0.07, 1.26, z0 - 0.203],
          [s * 0.072, 1.18, z0 - 0.22],
          [s * 0.072, 1.11, z0 - 0.22]
        ],
        0.01,
        '#54402c',
        { seg: 4 }
      )
    );
    g.part(ME, CHE, g => g.at(s * 0.072, 1.155, z0 - 0.226, g => g.box(0.026, 0.022, 0.009, vlastni ? kovStupne(S.stup!.zada!) : '#a39c86')), 0.9);
  }
  // deka srolovaná nahoře
  const by = 1.418,
    bz = z0 - 0.08,
    R = 0.06;
  g.rope(
    (v, o) => o.set(lerp(-0.175, 0.175, v), by, bz),
    v => {
      const e = min(1, min(v, 1 - v) * 40);
      return [R * (0.25 + 0.75 * e) * (1 + 0.03 * sin(v * 40)), R * (0.25 + 0.75 * e)];
    },
    (v, p, o) => o.set(0, 1, 0),
    {
      nu: D(9),
      nv: D(9),
      m: S.v == 1 ? WO : PD,
      w: CHE,
      c: vlastni
        ? (p, u, v) => mul(lin(abs(abs(v - 0.5) - 0.36) < 0.025 ? '#94372e' : '#85817a'), 0.85 + 0.3 * n3(p.x * 40, p.y * 40, p.z * 40))
        : tone(['#8f4a42', '#8a8670', '#627689'][S.v], 0.16, 12),
      sw: true
    }
  );
  for (const x of [-0.095, 0.095])
    g.rope(
      (v, o) => {
        const a = v * 2 * PI;
        o.set(x, by + cos(a) * R * 1.03, bz + sin(a) * R * 1.03);
      },
      () => [0.004, 0.012],
      (v, p, o) => o.set(0, p.y - by, p.z - bz),
      { nu: 4, nv: D(8), m: LE, w: CHE, c: '#4a3626' }
    );
  // popruhy přes ramena
  for (const s of [-1, 1]) {
    const C = curve([
        [s * 0.1, 1.4, z0 + 0.01],
        [s * 0.108, 1.487, -0.066],
        [s * 0.114, 1.5, 0.004],
        [s * 0.122, 1.45, 0.1],
        [s * 0.128, 1.33, 0.165],
        [s * 0.142, 1.2, 0.168],
        [s * 0.185, 1.09, 0.1],
        [s * 0.2, 1.05, -0.02]
      ]),
      q0 = V3();
    g.rope(
      (v, o) => {
        C(v, o);
        if (o.y < 1.42 && o.z > 0.02) {
          H.pt(atan2(o.x / 0.2, o.z / 0.15), o.y, 0.012, q0);
          o.copy(q0);
        }
      },
      () => [0.008, 0.021],
      (v, p, o) => o.set(p.x * 0.4, ss(1.36, 1.47, p.y) * 1.2, p.z),
      { nu: 4, nv: D(11), m: LE, w: wT, c: tone('#66503a', 0.16, 20) }
    );
  }
}

// ───────────────────────── věci v ruce (prostor nástroje: úchop v počátku, +Y nahoru, +Z dopředu)
/** Umí postava tuhle věc držet? */ export const maNastroj = (h: string) => h in TOOL;
const TOOL: Record<string, Nastroj> = {
  ...nastroje2(),
  nuz: {
    cls: 'nuz',
    tip: [0, 0.17, 0],
    b: g => {
      g.part(LE, 0, g =>
        g
          .t(0, -0.055, 0)
          .lathe(
            [
              [0.011, 0],
              [0.014, 0.02],
              [0.012, 0.09],
              [0.015, 0.105]
            ],
            '#3d2a1c',
            { seg: 7 }
          )
          .t(0, 0.055, 0)
      );
      g.part(
        ME,
        0,
        g => {
          g.t(0, 0.05, 0);
          g.box(0.012, 0.006, 0.05, '#6b6555');
          const q = '#a9aba6';
          g.quad([0.002, 0.006, 0.018], [0.002, 0.006, -0.014], [0.001, 0.15, -0.012], [0.001, 0.17, 0.0], q)
            .quad([-0.002, 0.006, -0.014], [-0.002, 0.006, 0.018], [-0.001, 0.17, 0], [-0.001, 0.15, -0.012], q)
            .quad([0.002, 0.006, -0.014], [-0.002, 0.006, -0.014], [-0.001, 0.15, -0.012], [0.001, 0.15, -0.012], '#6f716c')
            .quad([-0.002, 0.006, 0.018], [0.002, 0.006, 0.018], [0.001, 0.17, 0], [-0.001, 0.17, 0], '#d5d8d4');
        },
        0.7
      );
    }
  },
  sekera: {
    cls: 'mel',
    tip: [0, 0.44, 0.06],
    b: g => {
      g.rope(
        (v, o) => o.set(0, -0.13 + v * 0.6, 0.01 * sin(v * 5)),
        v => [0.012 + 0.004 * (v < 0.06 ? 1 : 0), 0.017 + (v < 0.06 ? 0.006 : 0)],
        (v, p, o) => o.set(1, 0, 0),
        { nu: 7, nv: 7, m: WD, w: 0, c: tone('#8a6a45', 0.2, 18) }
      );
      g.part(
        ME,
        0,
        g => {
          const y = 0.4,
            a = '#5b5f5c',
            b = '#b4b8b4';
          const S = [
            [0.017, -0.03, 0.035, -0.035],
            [0.013, -0.032, 0.036, 0.03],
            [0.002, -0.062, 0.055, 0.115]
          ];
          for (const s of [-1, 1])
            for (let i = 0; i < 2; i++) {
              const A = S[i],
                B = S[i + 1],
                c = i ? b : a,
                P: any = [
                  [s * A[0], y + A[1], A[3]],
                  [s * B[0], y + B[1], B[3]],
                  [s * B[0], y + B[2], B[3]],
                  [s * A[0], y + A[2], A[3]]
                ];
              s > 0 ? g.quad(P[1], P[0], P[3], P[2], c) : g.quad(P[0], P[1], P[2], P[3], c);
            }
          g.quad([-0.017, y + 0.035, -0.035], [-0.013, y + 0.036, 0.03], [0.013, y + 0.036, 0.03], [0.017, y + 0.035, -0.035], a)
            .quad([-0.013, y + 0.036, 0.03], [-0.002, y + 0.055, 0.115], [0.002, y + 0.055, 0.115], [0.013, y + 0.036, 0.03], b)
            .quad([0.017, y - 0.03, -0.035], [0.013, y - 0.032, 0.03], [-0.013, y - 0.032, 0.03], [-0.017, y - 0.03, -0.035], a)
            .quad([0.017, y - 0.03, -0.035], [-0.017, y - 0.03, -0.035], [-0.017, y + 0.035, -0.035], [0.017, y + 0.035, -0.035], a);
        },
        0.3
      );
    }
  },
  pacidlo: {
    cls: 'mel',
    tip: [0, 0.52, 0.05],
    b: g =>
      g.rope(
        (v, o) => {
          const t = v * 1.22;
          t < 1
            ? o.set(0, -0.12 + t * 0.6, 0)
            : (() => {
                const a = ((t - 1) / 0.22) * 2.5;
                o.set(0, 0.48 + sin(a) * 0.042, 0.042 - cos(a) * 0.042);
              })();
        },
        v => [v > 0.94 ? 0.006 : 0.0115, v > 0.94 ? 0.017 : v < 0.05 ? 0.018 : 0.0115],
        (v, p, o) =>
          o
            .set(0, 0, 1)
            .applyAxisAngle(V3(1, 0, 0), 0)
            .add(V3(0.001, 0, 0)),
        { nu: 6, nv: 16, m: ME, w: 0, k: 0.2, c: tone('#7c3428', 0.25, 22, p => (p.y > 0.46 || p.y < -0.07 ? 0.55 : 1)) }
      )
  },
  hasak: {
    cls: 'mel',
    tip: [0, 0.36, 0.03],
    b: g => {
      g.part(
        ME,
        0,
        g => {
          g.push().t(0, -0.12, 0);
          g.lathe(
            [
              [0.014, 0],
              [0.017, 0.02],
              [0.013, 0.08],
              [0.012, 0.32]
            ],
            '#8a2f26',
            { seg: 7 }
          );
          g.t(0, 0.32, 0).box(0.026, 0.1, 0.04, '#6d6a63');
          g.at(0, 0.085, 0.03, g => g.box(0.024, 0.022, 0.055, '#7c7972'));
          g.at(0, 0.03, 0.034, g => g.box(0.022, 0.02, 0.042, '#5c5a54'));
          g.at(0, -0.03, 0.012, g => g.cyl(0.019, 0.019, 0.028, '#4a4843', { seg: 8 }));
          g.pop();
        },
        0.25
      );
    }
  },
  pistole: {
    cls: 'pis',
    tip: [0, 0.046, 0.15],
    lg: [0, -0.03, 0.012],
    b: g => {
      g.part(
        ME,
        0,
        g => {
          g.at(0, 0.03, 0.045, g => g.box(0.024, 0.03, 0.16, '#3a3c3d'));
          g.at(0, 0.052, 0.125, g => g.box(0.004, 0.01, 0.006, '#222'));
          g.at(0, 0.04, 0.125, g => {
            g.rx(PI / 2);
            g.cyl(0.007, 0.007, 0.01, '#1a1a1a', { seg: 6 });
          });
        },
        0.8
      );
      g.part(LE, 0, g => {
        g.push().t(0, -0.06, -0.022).rx(0.18);
        g.box(0.026, 0.095, 0.042, '#4b2f1f');
        g.pop();
      });
      g.part(
        ME,
        0,
        g =>
          g.tube(
            [
              [0, 0.028, 0.06],
              [0, 0.004, 0.055],
              [0, 0.0, 0.02]
            ],
            0.003,
            '#2a2b2b',
            { seg: 4 }
          ),
        0.8
      );
    }
  },
  brokovnice: {
    cls: 'gun',
    tip: [0, 0.055, 0.8],
    lg: [0, 0.018, 0.34],
    b: g => gun(g, { L: 0.72, r: 0.0135, two: true, wood: '#74503a', stock: 0.33, fore: [0.13, 0.4], mag: 0 })
  },
  puska: {
    cls: 'gun',
    tip: [0, 0.055, 0.88],
    lg: [0, 0.014, 0.33],
    b: g => gun(g, { L: 0.8, r: 0.01, two: false, wood: '#7d5a40', stock: 0.34, fore: [0.05, 0.62], mag: 1, sling: true, bolt: true })
  },
  samopal: {
    cls: 'gun',
    tip: [0, 0.05, 0.62],
    lg: [0, 0.02, 0.29],
    b: g => gun(g, { L: 0.54, r: 0.0085, two: false, wood: '#8a5c3c', stock: 0.27, fore: [0.18, 0.36], mag: 2, sling: true })
  },
  baterka: {
    cls: 'bat',
    tip: [0, 0.012, 0.165],
    b: g => {
      g.push()
        .t(0, 0.01, -0.055)
        .rx(PI / 2);
      g.part(
        ME,
        0,
        g =>
          g.lathe(
            [
              [0.016, 0],
              [0.019, 0.006],
              [0.019, 0.13],
              [0.021, 0.135],
              [0.031, 0.175],
              [0.032, 0.205],
              [0.029, 0.208]
            ],
            '#5b6058',
            { seg: 9, ao: 0 },
            false
          ),
        0.5
      );
      g.t(0, 0.203, 0);
      g.part(PL, 0, g => g.cyl(0.026, 0.029, 0.002, '#ffd9a0', { seg: 9, e: 1, ao: 0 }));
      g.pop();
    }
  },
  klice: {
    cls: 'kli',
    tip: [0, -0.12, 0],
    b: g => {
      g.rope(
        (v, o) => {
          const a = v * 2 * PI;
          o.set(sin(a) * 0.055, -0.05 + cos(a) * 0.055, 0);
        },
        () => [0.0042, 0.0042],
        (v, p, o) => o.set(p.x, p.y + 0.05, 0),
        { nu: 5, nv: 14, m: ME, w: 0, k: 0.6, c: '#8d8a80' }
      );
      for (let i = 0; i < 9; i++) {
        const a = PI + (i - 4) * 0.26,
          L = 0.055 + g.r() * 0.035;
        g.push()
          .t(sin(a) * 0.055, -0.05 + cos(a) * 0.055, ((i % 3) - 1) * 0.006)
          .rz((g.r() - 0.5) * 0.5 - sin(a) * 0.25)
          .ry(g.r() * 2)
          .rx(PI);
        g.part(
          ME,
          0,
          g => {
            g.box(0.005, L, 0.003, i % 3 ? '#a3987a' : '#7d7f80');
            g.at(0, 0, 0, g => g.box(0.017, 0.017, 0.004, i % 3 ? '#b09c5e' : '#8d8f90'));
            g.at(0.006, L - 0.018, 0, g => g.box(0.01, 0.014, 0.003, '#8d8f90'));
          },
          0.7
        );
        g.pop();
      }
    }
  },
  molotov: {
    cls: 'mol',
    tip: [0, 0.2, 0],
    b: g => {
      g.part(RU, 0, g =>
        g
          .push()
          .t(0, -0.085, 0)
          .lathe(
            [
              [0.026, 0],
              [0.031, 0.005],
              [0.031, 0.125],
              [0.024, 0.155],
              [0.0125, 0.185],
              [0.012, 0.225],
              [0.014, 0.235]
            ],
            '#3f5a36',
            { seg: 9, ao: 0.35 }
          )
          .pop()
      );
      g.part(WO, 0, g =>
        g.tube(
          [
            [0, 0.14, 0],
            [0.004, 0.175, 0.006],
            [0.016, 0.195, 0.012]
          ],
          0.009,
          '#cbbd9d',
          { seg: 5 }
        )
      );
      g.part(PL, 0, g => {
        g.push().t(0.012, 0.178, 0.01);
        g.lathe(
          [
            [0.012, 0],
            [0.021, 0.022],
            [0.014, 0.055],
            [0.004, 0.092],
            [0, 0.105]
          ],
          '#ff9a35',
          { seg: 6, e: 1, ao: -0.6 },
          false
        );
        g.pop();
      });
    }
  }
};
function gun(
  g: SB,
  o: { L: number; r: number; two: boolean; wood: string; stock: number; fore: [number, number]; mag: number; sling?: boolean; bolt?: boolean }
) {
  const y = 0.045,
    st = '#34373a',
    wd = tone(o.wood, 0.22, 16);
  g.part(
    ME,
    0,
    g => {
      for (const x of o.two ? [-0.0135, 0.0135] : [0]) {
        g.push()
          .t(x, y + 0.01, 0.08)
          .rx(PI / 2);
        g.lathe(
          [
            [o.r * 1.15, 0],
            [o.r, 0.12],
            [o.r, o.L - 0.01],
            [o.r * 0.8, o.L]
          ],
          st,
          { seg: 7, ao: 0 },
          true
        );
        g.pop();
      }
      g.at(0, y - 0.026, 0.045, g => g.box(o.two ? 0.042 : 0.034, 0.052, 0.2, '#3d3f40'));
      g.at(0, y + 0.016, 0.08 + o.L - 0.035, g => g.box(0.004, 0.016, 0.008, '#222'));
      if (o.bolt) {
        g.push()
          .t(0.018, y + 0.006, 0.03)
          .rz(-1.1);
        g.cyl(0.005, 0.005, 0.05, '#7d7f80', { seg: 5 });
        g.t(0, 0.05, 0).sph(0.01, '#7d7f80', { seg: 5 });
        g.pop();
      }
      if (o.mag == 2) {
        g.push()
          .t(0, y + 0.028, 0.16)
          .rx(PI / 2);
        g.cyl(0.0075, 0.0075, 0.22, st, { seg: 6 });
        g.pop();
      }
    },
    0.8
  );
  if (o.mag == 2)
    g.rope(
      (v, q) => q.set(0, 0.022 - v * 0.165, 0.115 + v * v * 0.07),
      () => [0.024, 0.012],
      (v, p, q) => q.set(0, 0, 1),
      { nu: 6, nv: 4, m: ME, w: 0, k: 0.6, c: '#4a3226' }
    );
  g.part(
    ME,
    0,
    g =>
      g.tube(
        [
          [0, 0.018, 0.075],
          [0, -0.012, 0.062],
          [0, -0.012, 0.022],
          [0, 0.016, 0.012]
        ],
        0.003,
        '#26282a',
        { seg: 4 }
      ),
    0.8
  );
  g.rope(
    (v, q) => {
      const t = lerp(o.fore[0], o.fore[1], v);
      q.set(0, y - 0.01, t);
    },
    v => [0.021 - 0.004 * v, o.two ? 0.024 : 0.019],
    (v, p, q) => q.set(0, 1, 0),
    { nu: 7, nv: 3, m: WD, w: 0, c: wd }
  );
  if (o.mag == 2)
    g.rope(
      (v, q) => q.set(0, 0.018 - v * 0.085, 0.008 - v * 0.03),
      () => [0.016, 0.012],
      (v, p, q) => q.set(0, 0, 1),
      { nu: 6, nv: 2, m: WD, w: 0, c: wd }
    );
  g.rope(
    (v, q) => q.set(0, lerp(0.034, -0.038, smooth(clamp(v))) + (o.mag == 2 ? 0.012 : 0), 0.0 - v * o.stock),
    v => [lerp(0.019, 0.052, ss(0.15, 1, v)) * (v > 0.985 ? 0.2 : 1), lerp(0.015, 0.019, v) * (v > 0.985 ? 0.2 : 1)],
    (v, p, q) => q.set(0, 1, 0),
    { nu: 8, nv: 8, m: WD, w: 0, c: wd }
  );
  if (o.sling)
    g.rope(
      (v, q) => q.set(0.01, lerp(-0.02, 0.02, v) - sin(v * PI) * 0.12, lerp(-o.stock * 0.8, 0.08 + o.L * 0.62, v)),
      () => [0.003, 0.011],
      (v, p, q) => q.set(1, 0, 0),
      { nu: 4, nv: 8, m: LE, w: 0, c: '#4a3a28' }
    );
}

// ───────────────────────── čtyřnožci
const bPEL = 0,
  bSPI = 1,
  bCHE = 2,
  bNEC = 3,
  bHEA = 4,
  bJAW = 5,
  bTA1 = 6,
  bTA2 = 7,
  bFR = 8,
  bFL = 11,
  bHR = 14,
  bHL = 17,
  NBB = 20;
export interface Dim {
  s: number;
  piv: V[];
  rows: number[][];
  neck: [number, number];
  ear: number;
  tail: number;
  furry: number;
  h: number;
  /** o kolik je hlezno za tlapkou */ hk?: number;
  /** přední nohy se lámou v koleni dopředu */ kol?: boolean;
  /** délka kroku a cvalu v sekundách */ Tw?: number;
  Tr?: number;
  /** tlama před kloubem hlavy, poloměr pro ořez */ tl?: number;
  R?: number;
}
function beast(kind: string): Dim {
  const rat = kind === 'krysa',
    wolf = kind === 'vlk',
    s = rat ? 1 : wolf ? 1.22 : 1,
    p = (x: number, y: number, z: number) => V3(x * s, y * s, z * s);
  if (rat) {
    const o = [
      p(0, 0.062, -0.055),
      p(0, 0.068, -0.01),
      p(0, 0.058, 0.04),
      p(0, 0.058, 0.065),
      p(0, 0.055, 0.085),
      p(0, 0.046, 0.095),
      p(0, 0.05, -0.105),
      p(0, 0.022, -0.2)
    ];
    for (const x of [-1, 1]) o.push(p(x * 0.026, 0.048, 0.05), p(x * 0.03, 0.026, 0.036), p(x * 0.028, 0.012, 0.052));
    for (const x of [-1, 1]) o.push(p(x * 0.03, 0.05, -0.055), p(x * 0.036, 0.032, -0.03), p(x * 0.034, 0.016, -0.062));
    return {
      s,
      piv: o,
      rows: [
        [-0.118, 0.008, 0.01, 0.046],
        [-0.1, 0.03, 0.03, 0.05],
        [-0.06, 0.042, 0.044, 0.058],
        [-0.01, 0.04, 0.042, 0.064],
        [0.035, 0.032, 0.034, 0.058],
        [0.07, 0.024, 0.026, 0.056]
      ],
      neck: [0.024, 0.022],
      ear: 0.02,
      tail: 0.0065,
      furry: 0.5,
      h: 0.12
    };
  }
  const o = [
    p(0, 0.47, -0.22),
    p(0, 0.475, -0.02),
    p(0, 0.465, 0.17),
    p(0, 0.51, 0.27),
    p(0, 0.635, 0.385),
    p(0, 0.612, 0.425),
    p(0, 0.505, -0.305),
    p(0, 0.4, -0.44)
  ];
  for (const x of [-1, 1]) o.push(p(x * 0.07, 0.4, 0.215), p(x * 0.078, 0.255, 0.16), p(x * 0.07, 0.062, 0.185));
  for (const x of [-1, 1]) o.push(p(x * 0.066, 0.435, -0.215), p(x * 0.078, 0.29, -0.14), p(x * 0.072, 0.155, -0.29));
  return {
    s,
    piv: o,
    rows: [
      [-0.345, 0.018, 0.026, 0.485],
      [-0.31, 0.062, 0.072, 0.48],
      [-0.225, 0.08, 0.102, 0.47],
      [-0.09, 0.07, 0.084, 0.48],
      [0.04, 0.086, 0.112, 0.462],
      [0.15, 0.098, 0.14, 0.448],
      [0.24, 0.09, 0.13, 0.468],
      [0.3, 0.066, 0.092, 0.505]
    ].map(r => r.map(v => v * s)),
    neck: wolf ? [0.112, 0.082] : [0.076, 0.06],
    ear: wolf ? 0.078 : 0.072,
    tail: wolf ? 0.046 : 0.02,
    furry: wolf ? 1.5 : 0.7,
    h: 0.74 * s
  };
}
const DIM: Record<string, Dim> = {},
  ZV: Record<string, Zver | null> = {},
  zver = (k: string) => (ZV[k] === undefined ? (ZV[k] = zver2(k)) : ZV[k]),
  dimOf = (k: string) => (DIM[k] ||= zver(k)?.dim ?? beast(k));
/** Pes a vlk: svaly jako zúžené válečky [ax,ay,az,ra, bx,by,bz,rb, kost, zúžení do stran, vlas dolů]. */
function buildDog(S: Sty, det: number) {
  const g = new SB(S.v + 5),
    D = (n: number) => round(det == 2 ? n * 1.75 : n > 6 ? n * 0.88 : n),
    d = dimOf(S.kind),
    wolf = S.kind === 'vlk',
    s = d.s,
    P = d.piv,
    bily = !!S.srst && lin(S.srst)[0] > 0.4,
    base = wolf ? ['#7b7e85', '#63666e', '#857d72'][S.v] : (S.srst ?? ['#8a6b46', '#5a4d40', '#8a7352'][S.v]),
    belly = wolf ? '#bdb9b2' : bily ? '#d8c4ba' : S.srst ? '#8f8f70' : '#b0966e',
    back = wolf ? '#2c2e35' : bily ? '#8e8580' : S.srst ? '#2b3026' : ['#46382a', '#2e2823', '#54432f'][S.v],
    bare = bily ? '#c98f86' : '#9c6e60';
  const w = wolf ? 1 : 0,
    K: number[][] = [
      [0, 0.478, -0.272, 0.074, 0, 0.487, -0.15, 0.08, bPEL, 1.18, 0],
      [0, 0.487, -0.15, 0.08 - 0.004 * (1 - w), 0, 0.48, 0.01, 0.086 + 0.008 * w, bSPI, 1.22, 0],
      [0, 0.48, 0.01, 0.086 + 0.008 * w, 0, 0.452, 0.15, 0.116 + 0.01 * w, bCHE, 1.25, 0],
      [0, 0.452, 0.15, 0.116 + 0.01 * w, 0, 0.466, 0.232, 0.092 + 0.018 * w, bCHE, 1.18, 0],
      [0, 0.54, 0.02, 0.034, 0, 0.556, 0.165, 0.038 + 0.012 * w, bCHE, 1, 0],
      [0, 0.5, 0.212, 0.084 + 0.036 * w, 0, 0.626, 0.356, 0.056 + 0.03 * w, bNEC, 1.12, 0.35],
      [0, 0.47, 0.25, 0.06 + 0.03 * w, 0, 0.575, 0.372, 0.036 + 0.03 * w, bNEC, 1.1, 0.6],
      [0, 0.65, 0.388, 0.049 + 0.007 * w, 0, 0.644, 0.428, 0.044 + 0.006 * w, bHEA, 1, 0],
      [0.024 + 0.006 * w, 0.63, 0.405, 0.031 + 0.012 * w, 0.015, 0.622, 0.452, 0.022 + 0.005 * w, bHEA, 1, 0],
      [0, 0.631, 0.452, 0.027 + 0.004 * w, 0, 0.616, 0.538, 0.0215 + 0.003 * w, bHEA, 0.92, 0],
      [0.017, 0.664, 0.428, 0.014, 0.011, 0.654, 0.455, 0.008, bHEA, 1, 0],
      [0.046, 0.5, 0.165, 0.056, 0.066, 0.385, 0.214, 0.05, bFR, 1.1, 0.8],
      [0.066, 0.385, 0.214, 0.046, 0.074, 0.262, 0.16, 0.031, bFR, 1, 1],
      [0.074, 0.262, 0.16, 0.031, 0.068, 0.085, 0.182, 0.0185, bFR + 1, 1, 1],
      [0.068, 0.085, 0.182, 0.019, 0.068, 0.03, 0.198, 0.0185, bFR + 2, 1, 1],
      [0.068, 0.02, 0.2, 0.0215, 0.068, 0.017, 0.23, 0.0175, bFR + 2, 1, 0.2],
      [0.046, 0.452, -0.232, 0.082, 0.07, 0.318, -0.158, 0.044, bHR, 1.12, 0.8],
      [0.07, 0.318, -0.158, 0.04, 0.069, 0.168, -0.286, 0.02, bHR + 1, 1, 1],
      [0.069, 0.168, -0.286, 0.0195, 0.068, 0.04, -0.262, 0.0165, bHR + 2, 1, 1],
      [0.068, 0.02, -0.256, 0.0205, 0.068, 0.016, -0.224, 0.0165, bHR + 2, 1, 0.2],
      ...(wolf
        ? [
            [0, 0.508, -0.31, 0.032, 0, 0.42, -0.425, 0.052, bTA1, 1, 0.6],
            [0, 0.42, -0.425, 0.052, 0, 0.3, -0.505, 0.044, bTA2, 1, 1],
            [0, 0.3, -0.505, 0.044, 0, 0.225, -0.52, 0.012, bTA2, 1, 1]
          ]
        : [
            [0, 0.508, -0.31, 0.027, 0, 0.415, -0.43, 0.021, bTA1, 1, 0.6],
            [0, 0.415, -0.43, 0.021, 0, 0.305, -0.505, 0.014, bTA2, 1, 1]
          ])
    ];
  const L = K.map(c => {
      const X = c[4] - c[0],
        Y = c[5] - c[1],
        Z = c[6] - c[2];
      return [...c, X, Y, Z, 1 / (X * X + Y * Y + Z * Z), c[0] + X / 2, c[1] + Y / 2, c[2] + Z / 2, hypot(X, Y, Z) / 2 + max(c[3], c[7])];
    }),
    ds = new Float32Array(K.length);
  const cone = (c: number[], x: number, y: number, z: number) => {
    const px = x - c[0],
      py = y - c[1],
      pz = z - c[2],
      t = clamp((px * c[11] + py * c[12] + pz * c[13]) * c[14]),
      a = (px - c[11] * t) * c[9],
      b = py - c[12] * t,
      e = pz - c[13] * t;
    return (sqrt(a * a + b * b + e * e) - lerp(c[3], c[7], t)) / (1 + (c[9] - 1) * 0.6);
  };
  // tělo a hlava se slévají měkce, tlapky a nohy proti sobě ne
  const sdf = (X: number, Y: number, Z: number) => {
    const x = abs(X) / s,
      y = Y / s,
      z = Z / s;
    let r = 1;
    for (let i = 0; i < L.length; i++) {
      const c = L[i],
        k = i < 7 ? 0.045 : i < 11 ? 0.018 : 0.026,
        dx = x - c[15],
        dy = y - c[16],
        dz = z - c[17],
        bo = c[18] + r + k + 0.03;
      if (dx * dx + dy * dy + dz * dz > bo * bo) continue;
      const v = cone(c, x, y, z),
        h = max(k - abs(r - v), 0) / k;
      r = min(r, v) - h * h * k * 0.25;
    }
    if (r < 0.03 && r > -0.05) {
      const fu = (wolf ? 0.02 : 0.007) * (y > 0.3 ? 1 : 0.3) * (z > 0.4 && y > 0.55 ? 0.35 : 1);
      r -= (n3(x * 26 + 3, y * 34 + z * 12, z * 17 + S.v * 9) - 0.5) * fu;
      if (!wolf) r -= 0.0045 * sin(z * 100 + y * 16) * gs(z - 0.06, 0.1) * gs(y - 0.46, 0.06);
    }
    return r * s;
  };
  const wt: Wf = p => {
    const x = p.x / s,
      y = p.y / s,
      z = p.z / s,
      B: Record<number, number> = {};
    let m = 1;
    for (let i = 0; i < L.length; i++) m = min(m, (ds[i] = cone(L[i], abs(x), y, z)));
    for (let i = 0; i < L.length; i++) {
      const q = exp(-(ds[i] - m) / (i < 7 ? 0.02 : 0.011));
      if (q < 0.02) continue;
      let b = L[i][8];
      if (b >= bFR && x > 0) b += 3;
      B[b] = (B[b] || 0) + q;
    }
    const o = Object.entries(B)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4),
      t = o.reduce((a, b) => a + b[1], 0);
    return o.flatMap(([b, q]) => [+b, q / t]);
  };
  const uv = (p: V): [number, number] => {
    const x = abs(p.x) / s,
      y = p.y / s,
      z = p.z / s;
    let a = 0,
      b = 0;
    for (const c of L) {
      const q = exp(-max(0, cone(c, x, y, z)) / 0.015);
      a += q * c[10];
      b += q;
    }
    return [b ? a / b : 0, 0];
  };
  const fur: Cf = (p, u, v, n) => {
    const x = p.x / s,
      y = p.y / s,
      z = p.z / s,
      q = f3(x * 13, y * 15, z * 11 + S.v * 5),
      up = clamp(n.y * 0.5 + 0.5),
      leg = ss(0.36, 0.22, y),
      hd = ss(0.36, 0.42, z) * ss(0.54, 0.6, y);
    let c = mixc(lin(belly), lin(base), ss(0.18, 0.52, up + (q - 0.5) * 0.35 + leg * 0.15));
    c = mixc(c, lin(back), ss(0.66, 0.95, up + (q - 0.5) * 0.4) * (1 - hd * 0.5) * 0.9);
    if (wolf) {
      c = mixc(c, lin('#c2b8a6'), hd * ss(0.655, 0.625, y) * ss(0.52, 0.46, z) * 0.75);
      c = mixc(c, lin('#a39d92'), leg * 0.5);
      c = mixc(c, lin('#2f2d2f'), ss(-0.44, -0.5, z) * 0.7);
    } else {
      const m = ss(0.62, 0.74, n3(x * 10 + S.v * 7, y * 9, z * 9)) * (1 - hd);
      c = mixc(c, mul(lin(bare), 0.85), m * 0.7);
      c = mixc(c, lin(back), hd * ss(0.46, 0.53, z) * 0.7);
    }
    return mul(c, (0.8 + 0.4 * q) * (y < 0.035 ? 0.6 : 1));
  };
  const q = det == 2 ? 0.95 : wolf ? 1.42 : 1.3,
    st = [0.017 * q, 0.027 * q, 0.0195 * q];
  g.iso(
    sdf,
    [-0.165 * s - 0.0085 * q * s, -0.02 * s, (wolf ? -0.6 : -0.55) * s],
    [0.18 * s, 0.74 * s, 0.6 * s],
    st.map(v => v * s),
    FB,
    wt,
    fur,
    uv
  );
  // čelist, zuby, nos, oči, uši
  const at = (x: number, y: number, z: number, o = V3()) => o.set(x * s, y * s, z * s);
  g.surf(
    (u, v, o) => {
      const a = u * 2 * PI,
        t = clamp(v),
        z = lerp(0.42, 0.528, t),
        r = sin(PI * pow(t, 0.75) * 0.9 + 0.2) * 0.0165 + 0.003;
      at(sin(a) * r * 1.05, 0.598 - t * 0.006 + cos(a) * r * 0.6, z, o);
    },
    { nu: 6, nv: 4, m: FB, w: bJAW, c: tone(wolf ? '#a59a88' : '#4f4132', 0.2, 30), uv: () => [0, 0] }
  );
  for (const x of [-1, 1])
    for (const z of [0.528, 0.505])
      g.part(PL, bHEA, g =>
        g
          .push()
          .t(x * 0.0125 * s, 0.606 * s, z * s)
          .rx(PI)
          .cyl(0, 0.003 * s, 0.0125 * s, '#d8cfb4', { seg: 4 })
          .pop()
      );
  g.part(RU, bHEA, g =>
    g
      .push()
      .t(0, 0.6265 * s, 0.553 * s)
      .s(1.25, 0.95, 0.9)
      .sph(0.012 * s, '#1b1714', { seg: 7 })
      .pop()
  );
  for (const x of [-1, 1]) {
    const ey = V3(x * 0.034 * s, 0.659 * s, 0.454 * s);
    for (let r = 0; r < 5; r++) {
      const v = sdf(ey.x, ey.y, ey.z),
        e = 0.004;
      ey.x -= ((sdf(ey.x + e, ey.y, ey.z) - sdf(ey.x - e, ey.y, ey.z)) / (2 * e)) * v;
      ey.z -= ((sdf(ey.x, ey.y, ey.z + e) - sdf(ey.x, ey.y, ey.z - e)) / (2 * e)) * v;
    }
    g.part(PL, bHEA, g =>
      g.at(ey.x, ey.y, ey.z, g =>
        g.sph((bily ? 0.0085 : 0.007) * s, wolf ? '#ffc25a' : bily ? '#e8ece6' : '#c08f48', { seg: 6, e: wolf ? 1.1 : bily ? 0.5 : 0.2 })
      )
    );
    const fl = !wolf && (x > 0 || S.v == 0) ? 1 : 0,
      H = d.ear,
      E = curve(
        fl
          ? [
              [x * 0.032, 0.672, 0.386],
              [x * 0.046, 0.714, 0.384],
              [x * 0.06, 0.722, 0.404],
              [x * 0.07, 0.688, 0.42]
            ]
          : [
              [x * 0.03, 0.672, 0.388],
              [x * 0.036, 0.672 + H * 0.4, 0.384],
              [x * 0.041, 0.672 + H * 0.8, 0.38],
              [x * 0.042, 0.672 + H * 1.12, 0.378]
            ]
      );
    g.rope(
      (v, o) => {
        E(v, o);
        o.multiplyScalar(s);
      },
      (v, a) => {
        const r = pow(max(0, 1 - pow(clamp(v), 1.6)), 0.8) + 0.03,
          f = cos(a) > 0.2 ? 0.25 : 1;
        return [0.0095 * r * f * s, 0.029 * r * s];
      },
      (v, p, o) => o.set(x * 0.45, fl * 0.4, 1),
      {
        nu: D(8),
        nv: D(4),
        m: FB,
        w: bHEA,
        c: (p, u, v, n) => {
          const inn = cos(u * 2 * PI) > 0.5 && v < 0.85;
          return inn ? mul(lin(wolf ? '#8d7f70' : '#8a5f50'), 0.7) : mul(lin(back), 1.15);
        },
        uv: () => [1, 0]
      }
    );
  }
  // srst: hříva, hřbet, ocas, boky; barvu bere z místa, kde roste
  const T = (n: number, len: number, wid: number, f: (o: V, q: V) => void) =>
    g.tufts(
      D(n),
      (i, p, q) => {
        const o = V3(),
          e = 0.006 * s;
        f(o, q);
        for (let r = 0; r < 4; r++) {
          const v = sdf(o.x, o.y, o.z),
            gx = sdf(o.x + e, o.y, o.z) - sdf(o.x - e, o.y, o.z),
            gy = sdf(o.x, o.y + e, o.z) - sdf(o.x, o.y - e, o.z),
            gz = sdf(o.x, o.y, o.z + e) - sdf(o.x, o.y, o.z - e),
            l = hypot(gx, gy, gz) || 1;
          o.x -= (gx / l) * v;
          o.y -= (gy / l) * v;
          o.z -= (gz / l) * v;
          if (r == 3) q.normalize().addScaledVector(V3(gx, gy, gz).multiplyScalar(1 / l), 0.42);
        }
        p.copy(o);
      },
      len * s,
      wid * s,
      (p, u, v, n) => mul(fur(p, 0, 0, V3(0, clamp((p.y / s - 0.42) * 5, -1, 1), 0)), 1.12),
      wt,
      FB
    );
  T(wolf ? 56 : 22, wolf ? 0.046 : 0.024, wolf ? 0.01 : 0.0065, (o, q) => {
    const t = g.r(),
      a = (g.r() - 0.5) * 5.6,
      r = 0.1 * s;
    o.set(sin(a) * r, lerp(0.49, 0.62, t) * s + cos(a) * r * 0.7, lerp(0.18, 0.35, t) * s - cos(a) * r * 0.5);
    q.set((g.r() - 0.5) * 0.5, -0.45, -1);
  });
  T(wolf ? 36 : 26, wolf ? 0.038 : 0.02, wolf ? 0.0095 : 0.006, (o, q) => {
    const x = g.r() - 0.5;
    o.set(x * 0.13 * s, 0.6 * s, lerp(-0.3, 0.22, g.r()) * s);
    q.set(x * 0.6, -0.1, -1);
  });
  T(wolf ? 30 : 8, wolf ? 0.046 : 0.018, wolf ? 0.01 : 0.005, (o, q) => {
    const t = g.r(),
      a = g.r() * 6.28,
      r = 0.05 * s;
    o.set(sin(a) * r, lerp(0.5, 0.24, t) * s + cos(a) * r * 0.5, lerp(-0.32, -0.52, t) * s + cos(a) * r * 0.5);
    q.set((g.r() - 0.5) * 0.8, -1, -0.55 + (g.r() - 0.5) * 0.5);
  });
  T(wolf ? 30 : 12, wolf ? 0.036 : 0.018, wolf ? 0.009 : 0.0055, (o, q) => {
    const x = g.r() < 0.5 ? -1 : 1,
      h = g.r();
    if (h < 0.5) {
      o.set(x * 0.07 * s, lerp(0.34, 0.44, g.r()) * s, lerp(-0.3, -0.2, g.r()) * s);
    } else o.set(x * 0.03 * g.r() * s, 0.33 * s, lerp(-0.02, 0.22, g.r()) * s);
    q.set((g.r() - 0.5) * 0.4, -1, -0.7);
  });
  const S2: number[][] = [
    [0, 0.47 * s, -0.2 * s, 0.085 * s],
    [0, 0.47 * s, -0.05 * s, 0.08 * s],
    [0, 0.46 * s, 0.1 * s, 0.1 * s],
    [0, 0.47 * s, 0.2 * s, 0.1 * s],
    [0, 0.645 * s, 0.41 * s, 0.045 * s]
  ];
  for (const x of [-1, 1]) for (const z of [0.18, -0.22]) for (const y of [0.33, 0.2, 0.08]) S2.push([x * 0.072 * s, y * s, z * s, 0.028 * s]);
  g.bake(S2, 0.7 * s, 0.66);
  return g.done(true);
}
function buildBeast(S: Sty, det: number) {
  // krysa
  const g = new SB(S.v + 5),
    D = (n: number) => round(det == 2 ? n * 1.75 : n > 6 ? n * 0.88 : n),
    d = dimOf(S.kind),
    P = d.piv,
    base = ['#574b42', '#463d38', '#5f5346'][S.v],
    belly = '#7d6e62',
    back = '#352d29',
    R = d.rows,
    n = R.length - 1;
  const wB: Wf = p => {
    const a = ss(P[0].z + 0.02, P[1].z, p.z),
      b = ss(P[1].z + 0.02, P[2].z, p.z),
      c = ss(P[2].z + 0.05, P[3].z + 0.05, p.z) * 0.7;
    return [bPEL, 1 - a, bSPI, a * (1 - b), bCHE, a * b * (1 - c), bNEC, a * b * c];
  };
  const fur: Cf = p => {
    const y = clamp((p.y - P[1].y) / 0.26 + 0.5),
      q = f3(p.x * 14, p.y * 14, p.z * 14),
      h = f3(p.x * 90, p.y * 90, p.z * 40);
    let c = mixc(lin(belly), lin(base), ss(0.1, 0.55, y + (q - 0.5) * 0.4));
    c = mixc(c, lin(back), ss(0.55, 0.85, y + (h - 0.5) * 0.5) * 0.85);
    return mul(c, 0.7 + 0.6 * h);
  };
  g.surf(
    (u, v, q) => {
      const x = clamp(v * n, 0, n),
        i = min(floor(x), n - 1),
        t = x - i,
        L = (k: number) => lerp(R[i][k], R[i + 1][k], t),
        a = u * 2 * PI,
        z = L(0),
        k = 1 + (n3(sin(a) * 4 + 3, z * 40, cos(a) * 4) - 0.5) * 0.12;
      q.set(sin(a) * L(1) * k, L(3) + cos(a) * L(2) * k * (cos(a) < 0 ? 1 : 0.96), z);
    },
    { nu: D(13), nv: D(n * 1.6), m: FB, w: wB, c: fur, uv: () => [0, 0], flip: true }
  );
  g.surf(
    (u, v, q) => {
      const a = u * 2 * PI,
        t = clamp(v),
        z = lerp(0.055, 0.15, t),
        r = [0.026, 0.025, 0.021, 0.014, 0.007, 0.001],
        x = t * 5,
        i = min(floor(x), 4),
        R = lerp(r[i], r[i + 1], x - i);
      q.set(sin(a) * R, 0.056 - t * 0.016 + cos(a) * R * 0.95, z);
    },
    {
      nu: D(8),
      nv: D(6),
      m: FB,
      w: p => {
        const k = ss(0.055, 0.085, p.z);
        return [bNEC, 1 - k, bHEA, k];
      },
      c: fur,
      uv: () => [0, 0],
      flip: true
    }
  );
  for (const x of [-1, 1]) {
    g.surf(
      (u, v, q) => {
        const a = u * 2 * PI,
          b = (v - 0.5) * PI;
        q.set(x * (0.0185 + cos(b) * cos(a) * 0.0125), 0.0755 + sin(b) * 0.0135, 0.086 + cos(b) * sin(a) * 0.0035);
      },
      { nu: 6, nv: 4, m: SK, w: bHEA, c: (p, u, v, n) => mul(lin('#b07e74'), n.z > 0 ? 1.1 : 0.55), flip: x > 0 }
    );
    g.part(PL, bHEA, g => g.at(x * 0.0165, 0.06, 0.118, g => g.sph(0.0034, '#e0683c', { seg: 5, e: 0.22 })));
  }
  g.part(SK, bHEA, g => g.at(0, 0.041, 0.15, g => g.sph(0.004, '#b0786c', { seg: 5 })));
  for (const x of [-1, 1])
    for (const hind of [false, true]) {
      const b = (hind ? bHR : bFR) + (x < 0 ? 0 : 3),
        A = P[b],
        B = P[b + 1],
        C = P[b + 2],
        w: Wf = p => {
          const k = ss(B.y + 0.006, B.y - 0.006, p.y),
            m = ss(C.y + 0.004, C.y - 0.0024, p.y);
          return [b, 1 - k, b + 1, k * (1 - m), b + 2, k * m];
        },
        F = V3(C.x, 0, C.z + 0.01),
        K = [V3(A.x * 0.72, A.y + 0.004, A.z), A, B, C, V3(F.x, 0.004, F.z)],
        r = hind ? [0.015, 0.02, 0.012, 0.006, 0.005] : [0.01, 0.013, 0.009, 0.005, 0.005];
      g.rope(
        (v, o) => {
          const t = clamp(v) * 4,
            i = min(floor(t), 3);
          o.lerpVectors(K[i], K[i + 1], t - i);
        },
        v => {
          const t = clamp(v) * 4,
            i = min(floor(t), 3),
            R = lerp(r[i], r[i + 1], smooth(t - i));
          return [R * 1.12, R * 0.8];
        },
        (v, p, o) => o.set(0, 0, 1),
        { nu: D(5), nv: D(4), m: PL, w, c: p => mixc(lin('#a0726a'), fur(p, 0, 0, p), ss(0.02, 0.035, p.y)) }
      );
      g.surf(
        (u, v, q) => {
          const a = u * 2 * PI,
            t = (v - 0.5) * PI,
            k = 0.28;
          q.set(F.x + cos(t) * sin(a) * 0.024 * k, max(0.001, 0.017 * k + sin(t) * 0.02 * k), F.z + (0.016 + cos(t) * cos(a) * 0.038) * k);
        },
        { nu: D(5), nv: 3, m: SK, w: b + 2, c: tone('#a0726a', 0.2, 30) }
      );
    }
  const A = P[bTA1],
    B = P[bTA2],
    dir = V3().subVectors(B, A).normalize();
  g.rope(
    (v, o) =>
      o
        .copy(A)
        .addScaledVector(dir, v * 0.2 - 0.02)
        .add(V3(0, 0.01 * sin(v * 3), 0)),
    v => {
      const r = d.tail * (1 - 0.82 * v) * (v > 0.97 ? 0.3 : 1);
      return [r, r];
    },
    (v, p, o) => o.set(0, 0.8, -0.6),
    {
      nu: D(4),
      nv: D(7),
      m: SK,
      w: p => {
        const k = ss(-0.05, 0.05, V3().subVectors(p, B).dot(dir));
        return [bTA1, 1 - k, bTA2, k];
      },
      c: tone('#96695f', 0.15, 60)
    }
  );
  g.bake(
    [
      [0, 0.058, -0.04, 0.035],
      [0, 0.058, 0.03, 0.03]
    ],
    0.1,
    0.62
  );
  return g.done(true);
}

// ───────────────────────── společná paměť geometrií
const GC = new Map<string, { g: THREE.BufferGeometry; n: number; t: number }>();
let tick = 0;
function take(key: string, make: () => THREE.BufferGeometry) {
  let e = GC.get(key);
  if (!e) {
    e = { g: make(), n: 0, t: 0 };
    GC.set(key, e);
  }
  e.n++;
  e.t = ++tick;
  return e.g;
}
function give(key: string) {
  const e = GC.get(key);
  if (!e) return;
  e.n--;
  if (GC.size > 60) {
    const f = [...GC].filter(x => x[1].n <= 0).sort((a, b) => a[1].t - b[1].t);
    for (const [k, x] of f.slice(0, GC.size - 60)) {
      x.g.dispose();
      GC.delete(k);
    }
  }
}

// ───────────────────────── póza (čísla, která se dají míchat)
const RX = 0,
  RY = 1,
  RZ = 2,
  RP = 3,
  RW = 4,
  RR = 5,
  RS = 6,
  HX = 7,
  HY = 8,
  HZ = 9,
  HP = 10,
  HW = 11,
  HRo = 12,
  SP = 13,
  SW = 14,
  SR = 15,
  CP = 16,
  CW = 17,
  CR = 18,
  NP = 19,
  NW = 20,
  NR = 21,
  NS = 22,
  AR = 23 /* ven, nahoru, dopředu, sklon, stočení, náklon, pevnost, loket ven */,
  AL = 31,
  LR = 39 /* ven, výška kotníku, dopředu, sklon, stočení, koleno ven */,
  LL = 45,
  LG = 51,
  JW = 52,
  TW = 53,
  TU = 54,
  NP_ = 55;
export type Pose = Float32Array;
export interface Ctx {
  l: Required<Look>;
  cls: string;
  sd: number;
  spd: number;
  /** jak moc právě žhne cigareta */ zar?: number;
  /** jak je roztažený měch */ mech?: number;
  /** kde je právě list lopaty nebo sněhová koule */ list?: [number, number, number];
  /** rány při práci a kde byl cyklus minule */ rany?: number;
  mu?: number;
  /** umírá vleže */ lezi?: boolean;
  ph: number;
  /** věc v ruce */ nt?: Nastroj | null;
}
const kf = (k: number, a: number[][]) => {
  if (k <= a[0][0]) return a[0][1];
  for (let i = 1; i < a.length; i++) if (k < a[i][0]) return lerp(a[i - 1][1], a[i][1], smooth((k - a[i - 1][0]) / (a[i][0] - a[i - 1][0])));
  return a.at(-1)![1];
};
const n1 = (t: number, s: number) => n3(t, s * 7.7, 3.3) * 2 - 1;
const set = (P: Pose, i: number, ...v: number[]) => {
  for (let j = 0; j < v.length; j++) P[i + j] = v[j];
};

function stand(P: Pose) {
  P.fill(0);
  P[HY] = -0.012;
  P[NS] = 0.55;
  for (const a of [AR, AL]) set(P, a, 0.082, -0.5, 0.05, 0, 0, 0, 0, 0.34);
  for (const l of [LR, LL]) set(P, l, 0.108, ANY, 0, 0, 0.18, 0.12);
}
/** Držení věci v ruce: lo = v klidu, go = při pohybu, up = připraven / míří. */
function hold(P: Pose, c: Ctx, m: 'lo' | 'go' | 'up', t: number) {
  const w = c.cls,
    ten = c.l.kind === 'najemnik';
  if (drz(P, c, m, t)) return;
  if (w === 'gun') {
    P[LG] = 1;
    if (m === 'up') {
      set(P, AR, -0.05, -0.045, 0.235, 0.02, 0, 0, 1, 0.9);
      P[AL + 7] = 0.5;
    } else if (m === 'go') {
      set(P, AR, -0.01, -0.3, 0.2, -0.62, 0.95, 0, 1, 0.8);
      P[AL + 7] = 0.7;
    } else {
      set(P, AR, 0.0, -0.345, 0.165, 0.62, 0.55, 0, 1, 0.7);
      P[AL + 7] = 0.5;
    }
  } else if (w === 'pis') {
    if (m === 'up') {
      set(P, AR, -0.165, 0.015, 0.465, 0.0, 0.06, 0, 1, 0.7);
      P[LG] = 1;
      P[AL + 7] = 0.7;
    } else set(P, AR, 0.055, -0.455, 0.175, 0.95, 0.1, 0, 0.8, 0.5);
  } else if (w === 'bat') {
    if (m === 'up') set(P, AR, -0.02, -0.1, 0.43, 0.06, 0.02, 0, 1, 0.5);
    else set(P, AR, 0.015, -0.3, 0.31, 0.14, 0.0, 0, 1, 0.45);
  } else if (w === 'mol') {
    if (m === 'up') {
      set(P, AR, 0.13, 0.12, -0.02, -0.45, 0, 0, 1, 0.9);
      set(P, AL, 0.04, -0.02, 0.44, 0, 0, 0, 0, 0.5);
    } else set(P, AR, 0.06, -0.33, 0.26, 0.0, 0.1, 0, 0.9, 0.5);
  } else if (w === 'kli') {
    set(P, AR, 0.06, -0.36, 0.24, 0, 0, 0, 0, 0.5);
  } else if (w === 'mel' || w === 'nuz') {
    if (m === 'up') {
      set(P, AR, 0.115, -0.105, 0.235, w === 'nuz' ? 0.75 : -0.55, 0.25, 0, 1, 0.9);
      set(P, AL, -0.015, -0.12, 0.33, 0, 0, 0, 0, 0.8);
    } else set(P, AR, 0.092, -0.48, 0.085, 0, 0, 0, 0, 0.4);
  } else if (m === 'up' && !ten) {
    set(P, AR, -0.02, -0.085, 0.275, 0, 0, 0, 0, 0.9);
    set(P, AL, -0.03, -0.04, 0.345, 0, 0, 0, 0, 0.9);
  }
  if (ten && !w) {
    if (m === 'up') {
      set(P, AR, 0.03, -0.1 + 0.02 * sin(t * 2.1), 0.43, 0, 0, 0, 0, 0.8);
      set(P, AL, 0.05, -0.05 + 0.02 * sin(t * 1.7 + 1), 0.4, 0, 0, 0, 0, 0.8);
    } else {
      P[AR + 2] += 0.06;
      P[AL + 2] += 0.11;
      P[AL + 1] += 0.04;
      P[AR] += 0.01;
    }
  }
}
function tenant(P: Pose, c: Ctx, t: number, k = 1) {
  // shrbení, hlava na stranu, občasné trhnutí
  const s = c.sd % 2 > 1 ? 1 : -1,
    w = t * 0.31 + c.sd,
    j = pow(max(0, n3(floor(w * 9), c.sd * 9, 1) - 0.8) * 5, 1) * exp(-((w * 9) % 1) * 5);
  P[SP] += 0.1 * k;
  P[CP] += 0.13 * k;
  P[NR] += (0.2 + 0.05 * sin(t * 0.6)) * s * k;
  P[NP] += 0.1 * k;
  P[CR] += 0.05 * s * k;
  P[NW] += j * 0.7 * s;
  P[NR] -= j * 0.4 * s;
  P[AR + 1] += j * 0.03;
}
function gait(P: Pose, l: number, p: number, A: number, lift: number, st: number, hs: number, toe: number) {
  p -= floor(p);
  let z: number,
    y = 0,
    a = 0;
  if (p < st) {
    const q = p / st;
    z = A * (0.46 - q);
    a = q < 0.12 ? -hs * (1 - q / 0.12) : q > 0.62 ? pow((q - 0.62) / 0.38, 2) * toe : 0;
  } else {
    const q = (p - st) / (1 - st);
    z = A * (-0.54 + smooth(q));
    y = lift * pow(sin(PI * pow(q, 0.82)), 1.2);
    a = q < 0.4 ? lerp(toe, toe * 0.45, q / 0.4) : lerp(toe * 0.45, -hs, (q - 0.4) / 0.6);
  }
  P[l + 1] = ANY + y + (a > 0 ? sin(a) * 0.115 : sin(-a) * 0.045);
  P[l + 2] = z + (a > 0 ? 0.115 * (1 - cos(a)) : 0);
  P[l + 3] = a;
}
const HUMAN: Record<Anim, (P: Pose, t: number, k: number, c: Ctx) => void> = {
  idle(P, t, k, c) {
    stand(P);
    const s = c.sd,
      b = sin(t * 1.65 + s),
      w = sin(t * 0.36 + s * 3);
    P[CP] = 0.025 + b * 0.014;
    P[HX] = w * 0.016;
    P[HRo] = w * 0.022;
    P[SR] = -w * 0.03;
    P[HW] = 0.05 * sin(s * 9);
    P[NW] = clamp(n1(t * 0.27, s) * 1.5, -0.75, 0.75) * 0.7;
    P[NP] = 0.03 + n1(t * 0.33, s + 5) * 0.13;
    P[AR + 1] += b * 0.005;
    P[AL + 1] += b * 0.005;
    hold(P, c, 'lo', t);
    if (c.l.kind === 'najemnik') {
      P[LR + 2] = 0.03;
      P[LL + 2] = -0.03;
      tenant(P, c, t);
      P[HX] *= 1.6;
      P[SR] += 0.04 * sin(t * 0.8);
      return;
    }
    const q = (c.sd * 1.7) % 1 > 0.5 ? 1 : -1,
      fr = q > 0 ? LR : LL,
      st = q > 0 ? LL : LR,
      m = c.cls ? (P[LG] ? 9 : 0) : c.l.vest || c.l.body === 'plast' ? 0 : floor(c.sd * 31) % 3,
      sh = clamp(n1(t * 0.55, s + 2) * 3 - 1.2) * sin(t * 21) * 0.004; // sh = zatřese se zimou
    P[HX] += 0.026 * q;
    P[HRo] -= 0.05 * q;
    P[SR] += 0.05 * q;
    P[HY] -= 0.006;
    P[fr] += 0.035;
    P[fr + 2] = 0.085;
    P[fr + 4] = 0.42;
    P[fr + 5] = 0.2;
    P[st] -= 0.015;
    P[st + 2] = -0.025;
    P[AL] -= 0.006;
    P[AL + 2] += 0.012;
    if (m === 1) {
      const r = 0.013 * sin(t * 5.2) * clamp(n1(t * 0.4, s) * 3);
      set(P, AR, -0.15, -0.372 + r, 0.178 + sh, 0, 0, 0, 0, 0.95);
      set(P, AL, -0.14, -0.388 - r, 0.196, 0, 0, 0, 0, 0.95);
      P[CP] += 0.035;
    } else if (m === 2) {
      for (const a of [AR, AL]) set(P, a, -0.022, -0.478, 0.078 + sh, 0, 0, 0, 0, 0.95);
      P[CP] += 0.04;
      P[SP] += 0.02;
    }
    P[CR] += sh * 2;
  },
  walk(P, t, k, c) {
    stand(P);
    const f = c.ph,
      a = f * 2 * PI,
      ten = c.l.kind === 'najemnik',
      q = pow(c.spd, 0.45),
      sn = sin(a),
      cs = cos(a);
    if (ten) {
      const A = 0.5 * q;
      gait(P, LR, f, A, 0.01, 0.7, 0.02, 0.1);
      gait(P, LL, f + 0.5, A * 0.72, 0.022, 0.74, 0.03, 0.16);
      P[LL + 4] = 0.5;
      P[HY] = -0.045 - 0.012 * cos(a * 2);
      P[HX] = -0.04 * sn;
      P[HRo] = -0.06 * sn;
      P[HW] = 0.1 * cs;
      P[SR] = 0.05 * sn;
      P[CW] = -0.06 * cs;
      P[AR + 2] += -0.045 * cs;
      P[AL + 2] += 0.035 * cs;
      hold(P, c, 'lo', t);
      tenant(P, c, t, 1.15);
      return;
    }
    const A = 1.3 * 1.06 * 0.62 * q,
      F = c.l.female ? 0.85 : 1;
    gait(P, LR, f, A, 0.075, 0.62, 0.3, 0.72);
    gait(P, LL, f + 0.5, A, 0.075, 0.62, 0.3, 0.72);
    for (const l of [LR, LL]) {
      P[l] = 0.085 * F;
      P[l + 4] = 0.13;
    }
    P[HY] = -0.036 - 0.017 * cos(a * 2);
    P[HX] = -0.017 * sn;
    P[HRo] = -0.045 * sn;
    P[HW] = 0.11 * cs;
    P[HP] = 0.035;
    P[SP] = 0.035;
    P[SR] = 0.04 * sn;
    P[CW] = -0.24 * cs;
    P[CP] = 0.03;
    P[NW] = 0.1 * cs;
    P[NS] = 0.75;
    set(P, AR, 0.08, -0.492 + 0.02 * abs(cs), 0.05 - 0.165 * cs, 0, 0, 0, 0, 0.32);
    set(P, AL, 0.08, -0.492 + 0.02 * abs(cs), 0.05 + 0.165 * cs, 0, 0, 0, 0, 0.32);
    hold(P, c, 'go', t);
    if (c.cls === 'mel' || c.cls === 'nuz' || c.cls === 'sav') P[AR + 2] -= 0.11 * cs;
    if (P[LG]) P[CW] *= 0.4;
    if (c.cls) {
      P[AR + 1] += 0.008 * cos(a * 2);
      P[CW] *= c.cls === 'bat' ? 0.45 : 1;
    }
  },
  run(P, t, k, c) {
    stand(P);
    const f = c.ph,
      a = f * 2 * PI,
      sn = sin(a),
      cs = cos(a),
      ten = c.l.kind === 'najemnik',
      q = pow(c.spd, 0.45);
    if (ten) {
      const A = 0.62 * q;
      gait(P, LR, f, A, 0.03, 0.62, 0.05, 0.25);
      gait(P, LL, f + 0.5, A * 0.85, 0.05, 0.64, 0.05, 0.3);
      P[HY] = -0.06 - 0.02 * cos(a * 2);
      P[HX] = -0.045 * sn;
      P[HRo] = -0.08 * sn;
      P[HP] = 0.1;
      P[SR] = 0.07 * sn;
      P[CW] = -0.1 * cs;
      hold(P, c, 'up', t);
      tenant(P, c, t, 1.3);
      return;
    }
    const A = 3.6 * 0.68 * 0.37 * q;
    gait(P, LR, f, A, 0.3, 0.37, 0.12, 0.95);
    gait(P, LL, f + 0.5, A, 0.3, 0.37, 0.12, 0.95);
    for (const l of [LR, LL]) {
      P[l] = 0.075;
      P[l + 4] = 0.08;
      P[l + 2] += 0.04;
    }
    const b = cos(2 * a - 2.3);
    P[HY] = -0.055 - 0.032 * b;
    P[HX] = -0.012 * sn;
    P[HW] = 0.2 * cs;
    P[HP] = 0.13;
    P[SP] = 0.09;
    P[CP] = 0.05;
    P[CW] = -0.42 * cs;
    P[HRo] = -0.03 * sn;
    P[NS] = 0.85;
    P[NP] = -0.02;
    set(P, AR, 0.055, -0.265 - 0.03 * cs, 0.165 - 0.215 * cs, 0, 0, 0, 0, 0.4);
    set(P, AL, 0.055, -0.265 + 0.03 * cs, 0.165 + 0.215 * cs, 0, 0, 0, 0, 0.4);
    hold(P, c, 'go', t);
    if (c.cls === 'mel' || c.cls === 'nuz' || c.cls === 'pis') set(P, AR, 0.075, -0.33, 0.15 - 0.16 * cs, 0, 0, 0, c.cls === 'pis' ? 0.3 : 0, 0.5);
    if (P[LG]) {
      P[CW] *= 0.5;
      P[AR + 1] += 0.02 * b;
    }
  },
  search(P, t, k, c) {
    stand(P);
    const a = sin(t * 3.1 + c.sd),
      b = sin(t * 3.1 + 1.9 + c.sd),
      n = n1(t * 0.5, c.sd);
    P[HY] = -0.435;
    P[HZ] = -0.1;
    P[HP] = 0.2;
    P[SP] = 0.24;
    P[CP] = 0.2 + 0.03 * n;
    P[CW] = 0.12 * n1(t * 0.4, 2);
    P[NP] = 0.28;
    P[NW] = 0.35 * n;
    P[NS] = 0.35;
    set(P, LR, 0.115, 0.075, -0.5, 1.15, 0.06, 0.05);
    set(P, LL, 0.13, ANY, 0.19, 0, 0.2, 0.25);
    set(P, AR, -0.03, -0.4 + 0.06 * a, 0.3 + 0.09 * b, 0, 0, 0, 0, 0.7);
    set(P, AL, -0.04, -0.41 - 0.06 * a, 0.31 - 0.08 * b, 0, 0, 0, 0, 0.7);
    if (c.cls === 'bat') {
      set(P, AR, 0.02, -0.1, 0.3, 0.55, 0.25, 0, 1, 0.6);
    }
    if (c.l.kind === 'najemnik') tenant(P, c, t, 0.6);
  },
  aim(P, t, k, c) {
    stand(P);
    const b = sin(t * 1.9 + c.sd),
      w = c.cls,
      g = w === 'gun';
    hold(P, c, 'up', t);
    if (c.l.kind === 'najemnik') {
      P[HY] = -0.05;
      P[HX] = 0.03 * sin(t * 1.1);
      set(P, LL, 0.12, ANY, 0.1, 0, 0.3, 0.1);
      set(P, LR, 0.12, ANY, -0.08, 0, 0.2, 0.1);
      tenant(P, c, t, 1.2);
      P[NP] -= 0.1;
      return;
    }
    set(P, LL, 0.12, ANY, 0.185, 0, 0.06, 0.1);
    set(P, LR, 0.135, ANY, -0.165, 0, 0.55, 0.25);
    P[HY] = -0.052 + b * 0.003;
    P[HW] = g ? -0.45 : -0.28;
    P[SP] = 0.05;
    P[CP] = 0.07 + b * 0.008;
    P[CW] = g ? -0.36 : w === 'pis' ? 0.08 : -0.12;
    P[NS] = 0.9;
    P[NP] = g ? 0.1 : 0.03;
    P[NR] = g ? 0.14 : 0;
    const y = P[HW] + P[CW];
    if (P[AR + 6] > 0.5 && !c.nt?.ty) P[AR + 4] -= y;
    if (g) {
      P[AR] += 0.0;
      P[AR + 3] -= P[SP] + P[CP];
    } else if (w === 'pis' || w === 'bat' || w === 'obr') P[AR + 3] -= P[SP] + P[CP];
    if (!w || w === 'mel' || w === 'nuz' || w === 'sav' || c.nt?.ty) {
      P[HX] = 0.012 * sin(t * 2.3);
      P[AR + 1] += 0.012 * b;
      P[AL + 1] += 0.012 * sin(t * 1.9 + 1);
    }
    if (w === 'mel' || w === 'nuz' || !w) P[HY] -= 0.02;
  },
  attack(P, t, k, c) {
    HUMAN.aim(P, t, k, c);
    const w = c.cls,
      ten = c.l.kind === 'najemnik',
      T = [0, 0.34, 0.52, 0.64, 1],
      q = (...v: number[]) =>
        kf(
          k,
          T.map((x, i) => [x, v[i]])
        );
    if (w === 'mol') {
      P[AR] = q(0.13, 0.16, -0.1, -0.14, 0.06);
      P[AR + 1] = q(0.12, 0.2, 0.12, -0.25, -0.33);
      P[AR + 2] = q(-0.02, -0.16, 0.46, 0.4, 0.25);
      P[AR + 3] = q(-0.45, -1.1, 0.6, 1.1, 0);
      P[CW] = q(-0.12, -0.55, 0.35, 0.45, 0);
      P[SP] = q(0.05, -0.14, 0.26, 0.22, 0.05);
      P[AL + 1] = q(-0.02, 0.05, -0.35, -0.42, -0.45);
      P[AL + 2] = q(0.44, 0.46, 0.1, 0.05, 0.05);
      P[LL + 2] = q(0.18, 0.22, 0.28, 0.28, 0.18);
      return;
    }
    if (w === 'gun') {
      P[AR] = q(-0.05, 0.04, -0.14, -0.14, -0.05);
      P[AR + 1] = q(-0.045, -0.2, -0.02, -0.02, -0.045);
      P[AR + 2] = q(0.235, 0.12, 0.42, 0.4, 0.235);
      P[AR + 3] = q(-0.1, -1.0, -1.25, -1.2, -0.1);
      P[AR + 4] = q(0.8, 0.9, 0.3, 0.3, 0.8);
      P[CW] = q(-0.36, -0.55, 0.25, 0.2, -0.36);
      P[HZ] = q(0, -0.03, 0.14, 0.13, 0);
      return;
    }
    if (ten && (!w || w === 'kli')) {
      P[AR] = q(0.03, 0.12, -0.08, -0.06, 0.03);
      P[AL] = q(0.05, 0.12, -0.08, -0.06, 0.05);
      P[AR + 1] = q(-0.1, 0.16, -0.02, -0.12, -0.1);
      P[AL + 1] = q(-0.05, 0.2, 0.02, -0.08, -0.05);
      P[AR + 2] = q(0.43, 0.2, 0.5, 0.46, 0.43);
      P[AL + 2] = q(0.4, 0.18, 0.5, 0.46, 0.4);
      P[SP] = q(0.15, -0.06, 0.42, 0.38, 0.15);
      P[HZ] = q(0, -0.05, 0.2, 0.19, 0);
      P[LL + 2] = q(0.1, 0.1, 0.34, 0.34, 0.1);
      P[NP] = q(0, -0.25, 0.2, 0.2, 0);
      return;
    }
    if (rana(P, k, c, q)) return;
    const stab = w === 'nuz',
      fist = !w;
    P[AR] = q(0.115, stab || fist ? 0.1 : 0.17, -0.15, -0.17, 0.115);
    P[AR + 1] = q(-0.105, stab || fist ? -0.2 : 0.23, stab ? -0.06 : fist ? 0.02 : -0.2, stab ? -0.09 : fist ? 0.0 : -0.34, -0.105);
    P[AR + 2] = q(0.235, stab || fist ? 0.02 : -0.05, 0.5, stab || fist ? 0.47 : 0.42, 0.235);
    if (!fist) {
      P[AR + 3] = stab ? q(0.75, 1.2, 1.45, 1.4, 0.75) : q(-0.55, -2.0, 0.55, 1.0, -0.55);
      P[AR + 4] = q(0.4, 0.3, -0.1, -0.3, 0.4);
    }
    P[CW] = q(-0.12, -0.62, 0.48, 0.52, -0.12);
    P[HW] = q(-0.28, -0.42, 0.02, 0.05, -0.28);
    P[SP] = q(0.05, -0.1, 0.3, 0.32, 0.05);
    P[HZ] = q(0, -0.05, 0.15, 0.15, 0);
    P[HY] = q(-0.07, -0.05, -0.11, -0.12, -0.07);
    P[LL + 2] = q(0.185, 0.2, 0.36, 0.36, 0.185);
    P[LL + 1] = ANY + q(0, 0.03, 0, 0, 0);
    P[AL] = q(-0.015, 0.02, 0.1, 0.12, -0.015);
    P[AL + 1] = q(-0.12, -0.06, -0.3, -0.33, -0.12);
    P[AL + 2] = q(0.33, 0.38, 0.06, 0.02, 0.33);
  },
  shoot(P, t, k, c) {
    HUMAN.aim(P, t, k, c);
    const w = c.cls,
      p = w === 'pis',
      n = c.nt?.dav ?? (c.l.hand === 'samopal' ? 3 : 1),
      big = c.nt?.raz ?? (c.l.hand === 'brokovnice' ? 1.5 : n > 1 ? 0.55 : 1);
    let e = 0;
    for (let i = 0; i < n; i++) {
      const u = t - i * 0.095;
      if (u > 0) e += (u < 0.022 ? u / 0.022 : exp(-(u - 0.022) * (n > 1 ? 20 : 9))) * big;
    }
    P[AR + 3] -= e * (p ? 0.42 : 0.13);
    P[AR + 2] -= e * (p ? 0.045 : 0.05);
    P[AR + 1] += e * (p ? 0.045 : 0.012);
    P[CP] -= e * 0.06;
    P[SP] -= e * 0.035;
    P[CW] -= e * 0.06;
    P[HZ] -= e * 0.018;
    P[NP] -= e * 0.03;
  },
  hit(P, t, k, c) {
    HUMAN.idle(P, t, k, c);
    const s = (c.sd * 10) % 2 > 1 ? 1 : -1,
      e = t < 0.06 ? t / 0.06 : exp(-(t - 0.06) * 7.5);
    P[SP] -= 0.2 * e;
    P[CP] -= 0.22 * e;
    P[CW] += 0.42 * s * e;
    P[SR] += 0.14 * s * e;
    P[HZ] -= 0.085 * e;
    P[HY] -= 0.075 * e;
    P[NP] -= 0.2 * e;
    P[NW] += 0.4 * s * e;
    P[NS] = lerp(P[NS], 0.1, e);
    P[AR] += 0.1 * e;
    P[AL] += 0.12 * e;
    P[AR + 1] += 0.12 * e;
    P[AL + 1] += 0.16 * e;
    P[AR + 2] += 0.1 * e;
    P[AL + 2] += 0.12 * e;
    P[LR + 2] -= 0.16 * e;
    P[LR + 1] += 0.02 * e;
  },
  die(P, t, k, c) {
    stand(P);
    const fwd = !c.lezi && (naZadech(c.l) || floor(c.sd * 97) % 2 == 0),
      s = floor(c.sd * 53) % 2 ? 1 : -1,
      f = pow(clamp((k - 0.16) / 0.56), 1.9),
      imp = k > 0.72 ? exp(-(k - 0.72) * 16) * sin((k - 0.72) * 46) : 0,
      b = kf(k, [
        [0, 0],
        [0.16, 1],
        [0.45, 1],
        [0.8, 0]
      ]),
      z = ss(0.35, 0.8, k),
      fall = f + imp * 0.03;
    P[NS] = 0.5 * (1 - z);
    P[RW] = s * 0.28 * z;
    P[HY] = -0.012 - 0.1 * b - 0.26 * sin(PI * ss(0.12, 0.85, k));
    P[SP] = (fwd ? 0.3 : -0.16) * b;
    P[CP] = (fwd ? 0.25 : -0.2) * b;
    if (fwd) {
      P[RP] = 1.53 * fall;
      P[RY] = lerp(0, 0.165, z);
      P[RZ] = -0.35 * z;
      P[HP] = -0.04 * z;
      P[NW] = s * 1.05 * z;
      P[NP] = 0.3 * b - 0.12 * z;
      P[CR] = s * 0.06 * z;
      set(P, LR, lerp(0.108, 0.15, z), lerp(ANY, 0.11, z), lerp(0, 0.02, z), 1.05 * z, 0.3, 0.15);
      set(P, LL, lerp(0.108, 0.19, z), lerp(ANY, 0.3, z), lerp(0, 0.05, z), 1.2 * z, 0.5, lerp(0.12, 1.1, z));
      set(P, AR, lerp(0.1, 0.2, z), lerp(-0.42, s > 0 ? 0.3 : -0.3, z), lerp(0.2, 0.1, z), 0, 0, 0, 0, lerp(0.6, 1.2, z));
      set(P, AL, lerp(0.1, 0.24, z), lerp(-0.42, s > 0 ? -0.22 : 0.33, z), lerp(0.2, 0.1, z), 0, 0, 0, 0, lerp(0.6, 1.2, z));
    } else {
      P[RP] = -1.55 * fall;
      P[RY] = lerp(0, 0.165, z);
      P[RZ] = 0.45 * z;
      P[NW] = s * 0.75 * z;
      P[NP] = -0.25 * b + 0.05 * z;
      P[CR] = -s * 0.08 * z;
      P[HRo] = s * 0.05 * z;
      set(P, LR, lerp(0.108, 0.15, z), lerp(ANY, 0.1, z), lerp(0, -0.07, z), 0.55 * z, lerp(0.18, 0.85, z), 0.2);
      set(P, LL, lerp(0.108, 0.2, z), lerp(ANY, 0.36, z), lerp(0, -0.06, z), 0.1, lerp(0.18, 0.5, z), lerp(0.12, 0.75, z));
      set(P, AR, lerp(0.12, 0.33, z), lerp(-0.4, s > 0 ? 0.22 : -0.33, z), lerp(0.18, -0.095, z), 0, 0, 0, 0, 1.1);
      set(P, AL, lerp(0.12, 0.2, z), lerp(-0.4, s > 0 ? -0.33 : 0.3, z), lerp(0.18, s > 0 ? 0.11 : -0.09, z), 0, 0, 0, 0, 1.1);
    }
    lehni(P, c, z, !!fwd);
  },
  sit(P, t, k, c) {
    stand(P);
    const b = sin(t * 1.5 + c.sd),
      ten = c.l.kind === 'najemnik';
    P[HY] = -0.405;
    P[HZ] = -0.02;
    P[HP] = -0.08;
    P[SP] = 0.1;
    P[CP] = 0.09 + b * 0.012;
    P[NP] = 0.06 + n1(t * 0.2, c.sd) * 0.08;
    P[NW] = ten ? 0 : n1(t * 0.22, c.sd + 2) * 0.5;
    set(P, LR, 0.125, ANY, 0.43, 0, 0.14, 0.22);
    set(P, LL, 0.13, ANY, 0.4, 0, 0.2, 0.25);
    set(P, AR, 0.02, -0.375 + b * 0.003, 0.275, 0, 0, 0, 0, 0.75);
    set(P, AL, 0.02, -0.375 + b * 0.003, 0.275, 0, 0, 0, 0, 0.75);
    if (c.cls === 'gun') {
      set(P, AR, 0.0, -0.33, 0.2, 0.1, 1.0, 0, 1, 0.8);
      P[LG] = 1;
    }
    sedni(P, c);
    if (ten) {
      tenant(P, c, t, 0.7);
      P[NR] *= 0.5;
    }
  },
  talk(P, t, k, c) {
    HUMAN.idle(P, t, k, c);
    if (c.cls === 'gun' || c.cls === 'obr' || c.nt?.ty) {
      P[NP] += 0.06 * sin(t * 3.7);
      return;
    }
    const g = ss(0.42, 0.62, n3(t * 0.55, c.sd * 5, 0)),
      h = ss(0.45, 0.65, n3(t * 0.47 + 9, c.sd * 5, 4)),
      a = sin(t * 4.3 + c.sd),
      b = sin(t * 3.4);
    const L = (i: number, k: number, x: number) => {
      P[i] = lerp(P[i], 0.055 + 0.05 * b, k);
      P[i + 1] = lerp(P[i + 1], -0.27 + 0.035 * x, k);
      P[i + 2] = lerp(P[i + 2], 0.25 + 0.03 * x, k);
    };
    if (!c.cls || c.cls === 'mel') L(AR, g, a);
    L(AL, h, b);
    P[NP] += 0.07 * sin(t * 3.9) * (0.4 + g * 0.6);
    P[NR] += 0.06 * sin(t * 1.3);
    P[CW] += 0.07 * sin(t * 1.1);
    P[NW] *= 0.5;
  },
  hreje,
  kouri,
  prace,
  spi,
  ...KONANI
};
const DUR: Partial<Record<Anim, number>> = { attack: 0.74, shoot: 0.42, hit: 0.46, die: 1.25 };
/** O kolik se hlava zakloní, aby byl obličej pod pokrývkou vidět i shora. */ const KLON: Record<string, number> = {
  brigadyrka: 0.3,
  usanka: 0.09,
  helma: 0.1,
  kapuce: 0.08,
  cepice: 0.05,
  furazka: 0.27,
  klobouk: 0.3,
  hornicka: 0.14,
  papacha: 0.1,
  turban: 0.07,
  tankukla: 0.06
};

// čtyřnožci: AR/AL = přední pravá/levá (dopředu, zdvih, sklon), LR/LL = zadní
function paw(P: Pose, l: number, p: number, A: number, lift: number, st: number) {
  p -= floor(p);
  if (p < st) {
    const q = p / st;
    P[l] = A * (0.5 - q);
    P[l + 1] = 0;
    P[l + 2] = q > 0.7 ? (q - 0.7) * 1.6 : 0;
  } else {
    const q = (p - st) / (1 - st);
    P[l] = A * (-0.5 + smooth(q));
    P[l + 1] = lift * sin(PI * pow(q, 0.8));
    P[l + 2] = lerp(0.9, -0.15, smooth(q));
  }
}
const BEAST: Partial<Record<Anim, (P: Pose, t: number, k: number, c: Ctx) => void>> = {
  idle(P, t, k, c) {
    P.fill(0);
    const b = sin(t * 2.6 + c.sd);
    P[HY] = b * 0.003;
    P[CP] = b * 0.01;
    P[NW] = clamp(n1(t * 0.4, c.sd) * 1.6, -0.8, 0.8) * 0.8;
    P[NP] = 0.05 + n1(t * 0.5, c.sd + 3) * 0.25;
    P[TW] = sin(t * 5 + c.sd) * 0.25 * ss(0.45, 0.6, n3(t * 0.3, c.sd, 0));
    P[TU] = c.l.kind === 'vlk' ? -0.1 : 0.1;
    P[AL] = 0.02;
    P[LR] = -0.03;
    P[LL] = 0.04;
    if (c.l.kind === 'krysa') {
      P[NP] = -0.1 + 0.15 * n1(t * 2.5, c.sd);
      P[NW] *= 1.2;
    }
  },
  walk(P, t, k, c) {
    P.fill(0);
    const f = c.ph,
      a = f * 2 * PI,
      rat = c.l.kind === 'krysa',
      q = pow(c.spd, 0.45),
      A = (rat ? 0.05 : 0.42) * q,
      h = rat ? 0.01 : 0.055;
    paw(P, LL, f, A, h, 0.64);
    paw(P, AL, f + 0.26, A, h, 0.64);
    paw(P, LR, f + 0.5, A, h, 0.64);
    paw(P, AR, f + 0.76, A, h, 0.64);
    P[HY] = -0.006 + 0.006 * cos(a * 2) * (rat ? 0.3 : 1);
    P[HRo] = 0.035 * sin(a);
    P[CR] = -0.03 * sin(a + 0.8);
    P[SW] = 0.05 * sin(a);
    P[CW] = -0.05 * sin(a);
    P[NP] = 0.14 + 0.04 * cos(a * 2);
    P[NW] = 0.05 * sin(a);
    P[TW] = 0.22 * sin(a);
    P[TU] = 0.05;
  },
  run(P, t, k, c) {
    P.fill(0);
    const f = c.ph,
      a = f * 2 * PI,
      rat = c.l.kind === 'krysa',
      q = pow(c.spd, 0.45),
      A = (rat ? 0.085 : 0.56) * q,
      h = rat ? 0.018 : 0.13;
    paw(P, LR, f, A, h, 0.3);
    paw(P, LL, f + 0.1, A, h, 0.3);
    paw(P, AR, f + 0.47, A, h, 0.3);
    paw(P, AL, f + 0.59, A, h, 0.3);
    const s = rat ? 0.22 : 1;
    P[HY] = (0.012 + 0.03 * sin(a - 0.6)) * s;
    P[HP] = 0.11 * cos(a + 0.4);
    P[SP] = -0.15 * cos(a + 0.2);
    P[CP] = -0.1 * cos(a - 0.3);
    P[NP] = 0.2 + 0.14 * cos(a);
    P[TU] = 0.35 + 0.2 * sin(a);
    P[TW] = 0.1 * sin(a);
  },
  search(P, t, k, c) {
    BEAST.idle(P, t, k, c);
    const r = c.l.kind === 'krysa';
    P[NP] = r ? 0.35 : 1.28 + 0.1 * sin(t * 6);
    P[CP] = r ? 0.1 : 0.16;
    P[NW] = 0.35 * sin(t * 1.3 + c.sd);
    P[HY] = r ? 0 : -0.015;
    P[TW] = 0.3 * sin(t * 7);
    P[AL] = r ? 0.01 : 0.07;
    P[JW] = 0.05;
  },
  aim(P, t, k, c) {
    P.fill(0);
    const r = c.l.kind === 'krysa',
      b = sin(t * 7 + c.sd);
    P[HY] = r ? -0.004 : -0.04;
    P[HP] = r ? 0 : -0.05;
    P[CP] = r ? -0.1 : 0.1 + b * 0.006;
    P[NP] = r ? -0.35 : 0.62;
    P[NW] = 0.12 * sin(t * 0.9);
    P[JW] = r ? 0.25 : 0.2 + 0.05 * b;
    P[TU] = -0.25;
    P[TW] = 0.05 * b;
    const s = r ? 0.1 : 1;
    P[AR] = 0.06 * s;
    P[AL] = -0.04 * s;
    P[LR] = -0.06 * s;
    P[LL] = 0.05 * s;
    P[HX] = 0.004 * b * s;
  },
  attack(P, t, k, c) {
    BEAST.aim(P, t, k, c);
    const s = c.l.kind === 'krysa' ? 0.22 : 1,
      q = (...v: number[]) =>
        kf(
          k,
          [0, 0.26, 0.46, 0.6, 1].map((x, i) => [x, v[i]])
        );
    P[HZ] = q(0, -0.1, 0.34, 0.3, 0) * s;
    P[HY] += q(0, -0.04, 0.06, 0.0, 0) * s;
    P[HP] = q(-0.05, 0.06, -0.26, -0.12, -0.05);
    P[CP] = q(0.1, 0.16, -0.16, 0.05, 0.1);
    P[NP] = q(0.62, 0.75, -0.05, 0.35, 0.62);
    P[JW] = q(0.2, 0.1, 0.75, 0.05, 0.2);
    for (const l of [AR, AL]) {
      P[l] += q(0, -0.1, 0.36, 0.3, 0) * s;
      P[l + 1] = q(0, 0, 0.17, 0, 0) * s;
      P[l + 2] = q(0, 0, 0.5, 0, 0);
    }
    for (const l of [LR, LL]) {
      P[l] += q(0, 0, 0.02, 0.12, 0) * s;
      P[l + 2] = q(0, 0, 0.5, 0.1, 0);
    }
    P[TU] = q(-0.2, -0.2, 0.4, 0.2, -0.2);
  },
  shoot(P, t, k, c) {
    BEAST.attack(P, t, k, c);
  },
  hit(P, t, k, c) {
    BEAST.idle(P, t, k, c);
    const e = t < 0.05 ? t / 0.05 : exp(-(t - 0.05) * 7),
      s = c.l.kind === 'krysa' ? 0.2 : 1;
    P[HY] -= 0.06 * e * s;
    P[HZ] -= 0.1 * e * s;
    P[CW] += 0.35 * e;
    P[SW] += 0.25 * e;
    P[NP] -= 0.5 * e;
    P[NW] += 0.6 * e;
    P[JW] = 0.6 * e;
    P[TU] = -0.5 * e;
    P[HRo] = 0.15 * e;
  },
  die(P, t, k, c) {
    P.fill(0);
    const r = c.l.kind === 'krysa',
      s = r ? 0.2 : dimOf(c.l.kind).s,
      f = pow(clamp((k - 0.12) / 0.5), 1.8),
      z = ss(0.2, 0.75, k),
      im = k > 0.62 ? exp(-(k - 0.62) * 18) * sin((k - 0.62) * 44) * 0.05 : 0;
    P[RR] = (1.5 + im) * f;
    P[RX] = 0.32 * z * s;
    P[RY] = (r ? 0.2 : 0.085) * z * s;
    P[HY] = -0.05 * sin(PI * z) * s;
    P[NP] = lerp(-0.3, 0.25, z);
    P[NW] = -0.12 * z;
    P[JW] = 0.25 * z;
    P[TU] = -0.1;
    P[AR] = 0.13 * z * s;
    P[AL] = 0.2 * z * s;
    P[LR] = -0.1 * z * s;
    P[LL] = -0.02 * z * s;
    for (const l of [AR, AL, LR, LL]) {
      P[l + 2] = 0.5 * z;
      P[l + 1] = 0.03 * z * s;
    }
  },
  sit(P, t, k, c) {
    P.fill(0);
    const s = c.l.kind === 'krysa' ? 0.12 : dimOf(c.l.kind).s,
      b = sin(t * 2.4 + c.sd);
    P[HY] = -0.235 * s;
    P[HP] = -0.62;
    P[HZ] = 0.045 * s;
    P[SP] = -0.05;
    P[CP] = 0.1;
    P[NP] = 0.52 + b * 0.02 + n1(t * 0.4, c.sd) * 0.1;
    P[NW] = n1(t * 0.35, c.sd) * 0.8;
    P[LR] = 0.11 * s;
    P[LL] = 0.11 * s;
    P[LR + 2] = P[LL + 2] = -1.0;
    P[AR] = -0.06 * s;
    P[AL] = -0.05 * s;
    P[TU] = 0.9;
    P[TW] = 0.3 * sin(t * 6) * ss(0.4, 0.6, n3(t * 0.4, c.sd, 1));
  },
  talk(P, t, k, c) {
    BEAST.idle(P, t, k, c);
    const b = max(0, sin(t * 6.5)) * ss(0.35, 0.5, n3(t * 0.8, c.sd, 2));
    P[NP] = -0.12 - 0.16 * b;
    P[JW] = 0.5 * b;
    P[CP] = -0.05 * b;
    P[HZ] = 0.015 * b;
    P[TW] = 0.3 * sin(t * 8);
  }
};
/** Pohyby zvířete. Lidské činnosti neumí: místo nich stojí, místo spánku sedí nebo leží. */
const pohyby = (k: string) => {
  const t = { ...BEAST, ...zver(k)?.pohyb };
  t.hreje = t.kouri = t.prace = t.idle;
  for (const c in KONANI) t[c as Cinnost] = t.idle;
  t.shoot = t.attack;
  t.spi ||= t.sit;
  return t;
};

// ───────────────────────── řešič
const qe = new THREE.Euler(0, 0, 0, 'YXZ'),
  qm = new THREE.Matrix4(),
  E = (p: number, y: number, r: number, q: THREE.Quaternion) => q.setFromEuler(qe.set(p, y, r, 'YXZ')),
  bx = V3(),
  by = V3(),
  bz = V3();
const basis = (d: V, b: V, q: THREE.Quaternion) => {
  bx.copy(d);
  by.copy(b).addScaledVector(d, -b.dot(d));
  if (by.lengthSq() < 1e-8) by.set(0.01, 0.3, 1).addScaledVector(d, -(d.x * 0.01 + d.y * 0.3 + d.z));
  by.normalize();
  bz.crossVectors(bx, by);
  return q.setFromRotationMatrix(qm.makeBasis(bx, by, bz));
};
const td = V3(),
  tp = V3(),
  tq = new THREE.Quaternion();
/** Dvě kosti a,b z S do T (T se případně přitáhne na dosah), kloub míří k pole. */
function ik(S: V, T: V, a: number, b: number, pole: V, J: V) {
  td.subVectors(T, S);
  let L = td.length();
  const mx = (a + b) * 0.9985,
    mn = abs(a - b) + 0.03 * (a + b);
  if (L > mx || L < mn) {
    const n = L > mx ? mx : mn;
    if (L < 1e-5) td.set(0, -1, 0);
    td.multiplyScalar(n / max(L, 1e-5));
    L = n;
    T.copy(S).add(td);
  }
  td.divideScalar(L);
  const x = (a * a - b * b + L * L) / (2 * L),
    h = sqrt(max(0, a * a - x * x));
  tp.copy(pole).addScaledVector(td, -pole.dot(td)).normalize();
  J.copy(S).addScaledVector(td, x).addScaledVector(tp, h);
}
interface LimbB {
  u: THREE.Quaternion;
  f: THREE.Quaternion;
  a: number;
  b: number;
}
const limbBind = (S: V, J: V, T: V, pole: V): LimbB => ({
  u: basis(J.clone().sub(S).normalize(), pole, new THREE.Quaternion()).clone().invert(),
  f: basis(T.clone().sub(J).normalize(), pole, new THREE.Quaternion()).clone().invert(),
  a: J.distanceTo(S),
  b: T.distanceTo(J)
});
const HB = [URA, ULA].map(b => limbBind(PIV[b], PIV[b + 1], PIV[b + 2], V3(0, 0, -1))),
  LB = [THR, THL].map(b => limbBind(PIV[b], PIV[b + 1], PIV[b + 2], V3(0, 0, 1)));
const RX90 = new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), PI / 2),
  RX90i = RX90.clone().invert(),
  RZa = [-1, 1].map(s => new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), s * AA)),
  RZi = RZa.map(q => q.clone().invert());
const GRIP = [-1, 1].map(s => {
  const d = arD(s),
    o = V3().addScaledVector(d, 0.086);
  o.x += -s * cos(AA) * 0.012;
  o.y += -s * s * sin(AA) * 0.0;
  return o;
});
const pal = V3(),
  t1 = V3(),
  t2 = V3(),
  t3 = V3(),
  t4 = V3(),
  t5 = V3(),
  t6 = V3(),
  qa = new THREE.Quaternion(),
  qb = new THREE.Quaternion(),
  qc = new THREE.Quaternion(),
  qd = new THREE.Quaternion(),
  UPV = V3(0, 1, 0);

/** Jak se věc drží: střelná před sebou v obou rukou, dlouhá za násadu oběma, ostatní jednou rukou. */
export const drzeni = (h: Hand): 'strelna' | 'obe' | 'jedna' | null =>
  !h || h === 'klice' ? null : /gun|pis/.test(TOOL[h].cls) ? 'strelna' : /dlo|kos/.test(TOOL[h].cls) ? 'obe' : 'jedna';
export function makeActor(look: Look, o: { mask?: boolean; detail?: 1 | 2 } = {}): Actor {
  const det = o.detail ?? 1,
    root = new THREE.Group(),
    rig = new THREE.Group();
  root.add(rig);
  let L = defs(look);
  const quad = L.kind !== 'clovek' && L.kind !== 'najemnik',
    dim = quad ? dimOf(L.kind) : null,
    piv = quad ? dim!.piv : PIV,
    nb = quad ? NBB : NB;
  const mat = amat(!!o.mask),
    mat2 = amat(!!o.mask, mat),
    bones: THREE.Bone[] = [],
    inv: THREE.Matrix4[] = [];
  for (let i = 0; i < nb; i++) {
    const b = new THREE.Bone();
    b.position.copy(piv[i]);
    bones.push(b);
    rig.add(b);
    inv.push(new THREE.Matrix4().makeTranslation(-piv[i].x, -piv[i].y, -piv[i].z));
  }
  const skel = new THREE.Skeleton(bones, inv),
    mesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), mat);
  mesh.boundingSphere = new THREE.Sphere(V3(0, quad ? 0.35 : 0.85, 0), quad ? (dim!.R ?? 1.3) : 1.75);
  mesh.castShadow = mesh.receiveShadow = true;
  // napřed svět, pak obrys, nakonec lidé: za člověkem se nikdo neschovává, jen za domem nebo věcí
  let rad = 2;
  mesh.renderOrder = rad;
  rig.add(mesh);
  mesh.bind(skel, new THREE.Matrix4());
  const grip = new THREE.Group(),
    hand = new THREE.Object3D();
  let obr: THREE.SkinnedMesh | null = null,
    obC: number | null = null,
    lin: THREE.SkinnedMesh | null = null;
  const linW = { value: 0 };
  let tool: THREE.Mesh | null = null,
    gk = '',
    tk = '';
  if (quad) {
    bones[bHEA].add(hand);
    hand.position.set(0, 0, dim!.tl ?? 0.16 * dim!.s);
  } else {
    bones[URA + 2].add(grip);
    grip.position.copy(GRIP[0]);
    grip.quaternion.copy(RZa[0]).multiply(RX90);
    grip.add(hand);
  }
  const A = {} as Actor,
    ctx: Ctx = { l: L, cls: '', sd: ((L.seed * 0.61803 + 0.137) % 1) * 10, spd: 1, ph: (L.seed * 0.377) % 1 };
  const cur = new Float32Array(NP_),
    from = new Float32Array(NP_),
    tgt = new Float32Array(NP_),
    table = quad ? pohyby(L.kind) : HUMAN;
  let an: Anim = 'idle',
    loop: Anim = 'idle',
    time = (L.seed * 1.37) % 7,
    fade = 1,
    fadeT = 0.2,
    pl = 0,
    once: (() => void) | undefined,
    ended = false,
    first = true;
  const sk = new Float32Array(16),
    skv = new Float32Array(16),
    spring = (i: number, go: number, dt: number, k: number, d: number) => {
      if (first || dt <= 0) {
        sk[i] = go;
        skv[i] = 0;
      } else {
        const st = min(dt, 0.04);
        skv[i] += ((go - sk[i]) * k - skv[i] * d) * st;
        sk[i] += skv[i] * st;
        if (sk[i] < go - 0.07) sk[i] = go - 0.07;
      }
      return sk[i];
    };

  // rekvizity činností a věci, které člověk nese: do pravé pěsti, do levé, na hrudník, nebo na zem vedle něj
  const rek: [string, THREE.Mesh, Rek?][] = [];
  let leva: THREE.Group | null = null,
    hrud: THREE.Group | null = null,
    uh: THREE.Mesh | null = null,
    rekA = '';
  const doLeve = () => {
    if (!leva) {
      leva = new THREE.Group();
      leva.position.copy(GRIP[1]);
      leva.quaternion.copy(RZa[1]).multiply(RX90);
      bones[ULA + 2].add(leva);
    }
    return leva;
  };
  const naHrud = () => {
    if (!hrud) {
      hrud = new THREE.Group();
      hrud.position.copy(PIV[CHE]).negate();
      bones[CHE].add(hrud);
    }
    return hrud;
  };
  /** Co má postava pověšené na sobě: záloha, síťovka, lampa. */
  const vis: [string, THREE.Object3D, number][] = [];
  let boky: THREE.Group | null = null,
    visK = '';
  const vyrob = (h: string, zb?: Zbr) =>
    take('tool|' + h + (zb ? '|' + [zb.q, zb.kr, zb.jm, ...(zb.up || [])].join() : ''), () => {
      const g = new SB(3);
      TOOL[h].b(g);
      if (zb) (ozdob(g, h, zb), nastavby(g, h, zb, TOOL[h].tip));
      return g.done(false);
    });
  function zaveseni() {
    const Z = L.zal && TOOL[L.zal.h] ? L.zal : null,
      klic = [
        Z && [Z.h, Z.zb?.q, Z.zb?.kr, Z.zb?.jm, ...(Z.zb?.up || [])].join(),
        L.lampa?.k,
        !!L.lampa?.on,
        L.pack,
        L.body,
        L.vest,
        L.fat,
        L.female
      ].join('|');
    if (klic === visK) return;
    visK = klic;
    for (const [k, m] of vis.splice(0)) {
      m.removeFromParent();
      for (const q of k.split('\n')) give(q);
    }
    const kam = (k: 'hrud' | 'boky') => {
        if (k === 'hrud') return naHrud();
        if (!boky) {
          boky = new THREE.Group();
          boky.position.copy(PIV[PEL]).negate();
          bones[PEL].add(boky);
        }
        return boky;
      },
      sit = (geo: THREE.BufferGeometry) => {
        const m = new THREE.Mesh(geo, mat2);
        m.castShadow = m.receiveShadow = true;
        m.renderOrder = rad;
        return m;
      },
      dej = (v: Visi) => {
        const m = sit(
          take('visi|' + v.k, () => {
            const g = new SB(5);
            v.b(g);
            return g.done(false);
          })
        );
        m.position.set(...v.p);
        kam(v.kost).add(m);
        vis.push(['visi|' + v.k, m, v.houpe || 0]);
      };
    if (Z) {
      const k = 'tool|' + Z.h + (Z.zb ? '|' + [Z.zb.q, Z.zb.kr, Z.zb.jm, ...(Z.zb.up || [])].join() : ''),
        geo = vyrob(Z.h, Z.zb),
        B = geo.boundingBox!,
        kde = zalohaNa(L, B),
        m = sit(geo),
        o = new THREE.Group();
      o.position.set(...kde.p);
      if (kde.q) o.quaternion.copy(kde.q);
      o.add(m);
      let K = k;
      if (kde.pouzdro) {
        const kp = 'visi|pouzdro|' + k;
        o.add(
          sit(
            take(kp, () => {
              const g = new SB(5);
              pouzdro(g, B);
              return g.done(false);
            })
          )
        );
        K += '\n' + kp;
      } else if (L.pack !== true && L.pack !== 'krosna') dej(remen(L));
      kam(kde.kost).add(o);
      vis.push([K, o, 0]);
    }
    if (L.pack === 'avoska') dej(sitovka(L));
    if (L.lampa) dej(svitidlo(L, L.lampa));
  }
  /** Čím ruce zrovna vládnou: nástroj činnosti, nebo vlastní věc. */
  const nastroj = () => {
    const T = nastrojK(an) || (L.hand && !schova(an) ? TOOL[L.hand] : null);
    ctx.nt = T;
    ctx.cls = T ? T.cls : '';
    return T;
  };
  const spicka = () => {
    const T = nastroj(),
      t = an === 'prace' ? TOOL.kladivko : T;
    hand.position.set(...(t ? t.tip : ([0, 0, 0.03] as [number, number, number])));
    if (t === T && L.hand && L.zb?.up?.includes('tlumic')) hand.position.z += delkaTlumice(L.hand);
  };
  const rekvizity = (a: Anim | '') => {
    const klic = a && [a, neseTed(a, L.nese) ? L.nese + L.seed : '', L.pod, L.hudba].join();
    if (klic === rekA) return;
    rekA = klic;
    uh = null;
    for (const [k, m] of rek.splice(0)) {
      m.removeFromParent();
      give(k);
    }
    const dej = (k: string, kam: THREE.Object3D, f: (g: SB) => void, stin = false) => {
      const m = new THREE.Mesh(
        take(k, () => {
          const g = new SB(3);
          f(g);
          return g.done(false);
        }),
        mat2
      );
      m.castShadow = m.receiveShadow = stin;
      m.renderOrder = rad;
      kam.add(m);
      rek.push([k, m]);
      return m;
    };
    if (a === 'prace') dej('tool|kladivko', grip, TOOL.kladivko.b, true);
    if (a === 'kouri') {
      dej('rek|cigareta', doLeve(), cigareta);
      uh = dej('rek|uhlik', doLeve(), uhlik);
      uh.position.set(...UHLIK);
    }
    if (a) {
      const T = nastrojK(a);
      if (T) dej('konani|' + a, grip, T.b, true);
      for (const r of rekvizityK(a, L)) {
        const m = dej('rek|' + r.k, r.kam === 'prava' ? grip : r.kam === 'leva' ? doLeve() : r.kam === 'hrud' ? naHrud() : rig, r.b, r.stin);
        if (r.p) m.position.set(...r.p);
        if (r.r) m.rotation.set(r.r[0], r.r[1], r.r[2], 'YXZ');
        rek[rek.length - 1][2] = r;
      }
    }
    spicka();
  };

  function dress() {
    const st = style(L),
      key = quad ? [L.kind, st.v, det].join() : JSON.stringify(st) + det;
    if (key !== gk) {
      if (gk) give(gk);
      gk = key;
      mesh.geometry = take(key, () => (quad ? (zver(L.kind)?.stav ?? (L.kind === 'krysa' ? buildBeast : buildDog))(st, det) : buildHuman(st, det)));
    }
    const h = quad ? null : L.hand,
      zb = L.zb,
      k = h ? 'tool|' + h + (zb ? '|' + [zb.q, zb.kr, zb.jm, ...(zb.up || [])].join() : '') : '';
    if (k !== tk) {
      if (tool) {
        grip.remove(tool);
        give(tk);
        tool = null;
      }
      tk = k;
      if (h) {
        tool = new THREE.Mesh(
          take(k, () => {
            const g = new SB(3);
            TOOL[h].b(g);
            if (zb) (ozdob(g, h, zb), nastavby(g, h, zb, TOOL[h].tip));
            return g.done(false);
          }),
          mat2
        );
        tool.castShadow = tool.receiveShadow = true;
        tool.renderOrder = rad;
        grip.add(tool);
      }
    }
    if (!quad) {
      zaveseni();
      bones[HEA].scale.setScalar(hlavaVeku(L));
      rekvizity(an);
      spicka();
    }
    mat.a.uSeed.value = (L.seed * 0.7548) % 1;
    mat.a.uTv.value = !quad && L.face === 'static' ? 1.3 : 0;
    const f = L.tall * (L.female ? 0.955 : 1);
    rig.scale.setScalar(quad ? L.tall * (0.94 + ((L.seed * 0.311) % 1) * 0.12) : f);
    A.height = quad ? dim!.h * rig.scale.x : (mesh.geometry.boundingBox!.max.y + 0.01) * f;
    A.look = { ...L };
  }

  /** O kolik je která ruka pootočená kolem dlouhé násady, aby zápěstí drželo směr předloktí. */ const fi = [0, 0];
  const kolem = (i: number, smer: V, Q: THREE.Quaternion) => {
    t5.copy(smer).applyQuaternion(qd.copy(Q).invert());
    if (hypot(t5.x, t5.z) > 0.12 * t5.length()) fi[i] = atan2(t5.x, t5.z);
    return qd.setFromAxisAngle(UPV, fi[i]);
  };
  function solveHuman(P: Pose, dt: number) {
    E(P[RP], P[RW], P[RR], rig.quaternion);
    if (P[RS]) rig.quaternion.multiply(qa.setFromAxisAngle(UPV, P[RS]));
    rig.position.set(P[RX], P[RY], P[RZ]);
    const B = bones,
      put = (i: number, par: number, p: number, y: number, r: number) => {
        t1.subVectors(piv[i], piv[par]).applyQuaternion(B[par].quaternion);
        B[i].position.copy(B[par].position).add(t1);
        B[i].quaternion.copy(B[par].quaternion).multiply(E(p, y, r, qa));
      };
    B[PEL].position.set(P[HX], 0.95 + P[HY], P[HZ]);
    E(P[HP], P[HW], P[HRo], B[PEL].quaternion);
    put(SPI, PEL, P[SP], P[SW], P[SR]);
    put(CHE, SPI, P[CP], P[CW], P[CR]);
    put(HEA, CHE, 0, 0, 0);
    B[HEA].quaternion.slerp(qb.identity(), clamp(P[NS])).multiply(E(P[NP], P[NW], P[NR], qa));
    const Qc = B[CHE].quaternion;
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        a = i ? AL : AR,
        b = i ? ULA : URA,
        S = B[b].position;
      t1.subVectors(piv[b], piv[CHE]).applyQuaternion(Qc);
      S.copy(B[CHE].position).add(t1);
      const T = B[b + 2].position;
      T.set(s * P[a], P[a + 1], P[a + 2])
        .applyQuaternion(Qc)
        .add(S);
      const lg = i && P[LG] > 0 && ctx.nt?.lg,
        ty = !!ctx.nt?.ty,
        J = B[b + 1].position,
        po = P[a + 7];
      pal.set(s * sin(po), -0.55, -cos(po)).applyQuaternion(Qc);
      if (lg && ty) {
        // levá ruka na násadě: dvakrát zpřesní natočení podle toho, odkud předloktí opravdu jde
        qa.copy(B[URA + 2].quaternion).multiply(grip.quaternion);
        t2.set(lg[0], lg[1], lg[2])
          .applyQuaternion(qa)
          .add(t3.copy(GRIP[0]).applyQuaternion(B[URA + 2].quaternion))
          .add(B[URA + 2].position);
        t6.copy(T);
        t1.subVectors(t2, S);
        for (let j = 0; j < 2; j++) {
          qb.copy(qa)
            .multiply(kolem(1, t1, qa))
            .multiply(RX90i)
            .multiply(RZi[1]);
          t3.copy(GRIP[1]).applyQuaternion(qb);
          T.copy(t6).lerp(t3.subVectors(t2, t3), clamp(P[LG]));
          ik(S, T, HB[i].a, HB[i].b, pal, J);
          t1.subVectors(T, J);
        }
      } else if (ty && !i && P[a + 6] > 0) {
        // u dlouhé násady udávají první tři čísla pěst, ne zápěstí
        qa.copy(Qc).multiply(E(P[a + 3], P[a + 4], P[a + 5], qc));
        t6.copy(T);
        t1.subVectors(T, S);
        for (let j = 0; j < 2; j++) {
          qb.copy(qa)
            .multiply(kolem(0, t1, qa))
            .multiply(RX90i)
            .multiply(RZi[0]);
          T.copy(t6).addScaledVector(t3.copy(GRIP[0]).applyQuaternion(qb), -clamp(P[a + 6]));
          ik(S, T, HB[i].a, HB[i].b, pal, J);
          t1.subVectors(T, J);
        }
      } else if (lg) {
        qa.copy(B[URA + 2].quaternion).multiply(grip.quaternion);
        t2.set(lg[0], lg[1], lg[2])
          .applyQuaternion(qa)
          .add(t3.copy(GRIP[0]).applyQuaternion(B[URA + 2].quaternion))
          .add(B[URA + 2].position);
        qb.copy(qa)
          .multiply(E(0, 0, ctx.cls === 'pis' ? 0.35 : -1.15, qc))
          .multiply(RX90i)
          .multiply(RZi[1]);
        t3.copy(GRIP[1]).applyQuaternion(qb);
        t2.sub(t3);
        T.lerp(t2, clamp(P[LG]));
      }
      ik(S, T, HB[i].a, HB[i].b, pal, J);
      B[b].quaternion.copy(basis(t1.subVectors(J, S).normalize(), pal, tq)).multiply(HB[i].u);
      B[b + 1].quaternion.copy(basis(t1.subVectors(T, J).normalize(), pal, tq)).multiply(HB[i].f);
      const Qh = B[b + 2].quaternion.copy(B[b + 1].quaternion);
      if (lg) Qh.slerp(qb, clamp(P[LG]));
      else if (P[a + 6] > 0) {
        if (ty && !i) qc.copy(qb);
        else
          qc.copy(Qc)
            .multiply(E(P[a + 3], P[a + 4] * (i ? -1 : 1), P[a + 5], qa))
            .multiply(RX90i)
            .multiply(RZi[i]);
        Qh.slerp(qc, clamp(P[a + 6]));
      }
      if (!i) {
        grip.quaternion.copy(RZa[0]).multiply(RX90);
        if (ty) grip.quaternion.multiply(qd.setFromAxisAngle(UPV, -fi[0]));
      }
    }
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        l = i ? LL : LR,
        b = i ? THL : THR,
        S = B[b].position;
      t1.subVectors(piv[b], piv[PEL]).applyQuaternion(B[PEL].quaternion);
      S.copy(B[PEL].position).add(t1);
      const T = B[b + 2].position.set(s * P[l] + P[HX] * 0.0, P[l + 1], P[l + 2]),
        yw = P[l + 4] * s,
        kn = P[l + 5] * s + yw * 0.6 + P[HW] * 0.5;
      pal.set(sin(kn), 0.12, cos(kn));
      const J = B[b + 1].position;
      ik(S, T, LB[i].a, LB[i].b, pal, J);
      B[b].quaternion.copy(basis(t1.subVectors(J, S).normalize(), pal, tq)).multiply(LB[i].u);
      B[b + 1].quaternion.copy(basis(t1.subVectors(T, J).normalize(), pal, tq)).multiply(LB[i].f);
      E(P[l + 3], yw, 0, B[b + 2].quaternion);
    }
    // sukně kabátu: horní panel uhýbá stehnu, spodní visí nebo uhýbá lýtku, zbytek dodá pružina
    if (hem > 0.1) {
      const Qp = B[PEL].quaternion;
      qb.copy(Qp).slerp(E(0, P[HW], 0, qa), 0.85 * (1 - clamp(abs(P[RP]))));
      t3.set(0, 1, 0).applyQuaternion(qb);
      for (let k = 0; k < 8; k++) {
        const a = (k * PI) / 4,
          sn = sin(a),
          cs = cos(a),
          bo = B[SKI + k],
          lo = B[SKJ + k],
          px = sn * sn * sn,
          pl = hypot(px, cs) || 1,
          sd = 1 - 0.75 * pow(abs(sn), 4);
        t1.subVectors(piv[SKI + k], piv[PEL]).applyQuaternion(Qp);
        bo.position.copy(B[PEL].position).add(t1);
        t2.set(px / pl, 0, cs / pl).applyQuaternion(qb);
        let u1 = 0;
        for (let i = 0; i < 2; i++) {
          const w = clamp(0.72 + sn * (i ? 1 : -1) * 0.75);
          if (w < 0.05) continue;
          t4.subVectors(B[(i ? THL : THR) + 1].position, bo.position);
          u1 = max(u1, atan2(t4.dot(t2) + 0.035, max(0.1, -t4.dot(t3))) * w * sd);
        }
        const A1 = spring(k, clamp(u1, -0.05, 1.62), dt, 190, 17);
        t4.set(-cs / pl, 0, px / pl);
        bo.quaternion.copy(qb).multiply(qa.setFromAxisAngle(t4, A1));
        if (hem < 0.26) continue;
        t1.subVectors(piv[SKJ + k], piv[SKI + k]).applyQuaternion(bo.quaternion);
        lo.position.copy(bo.position).add(t1);
        let u2 = A1 < 0.5 ? A1 : lerp(0.5, -0.05, ss(0.5, 1.15, A1));
        for (let i = 0; i < 2; i++) {
          const w = clamp(0.72 + sn * (i ? 1 : -1) * 0.75),
            b = i ? THL : THR;
          if (w < 0.05) continue;
          t1.lerpVectors(B[b + 1].position, B[b + 2].position, 0.75).sub(lo.position);
          const d = -t1.dot(t3);
          if (d > 0.05) u2 = max(u2, atan2(t1.dot(t2) + 0.055, d) * w * sd);
        }
        lo.quaternion.copy(qb).multiply(qa.setFromAxisAngle(t4, spring(k + 8, clamp(u2, -0.1, 1.7), dt, 120, 11)));
      }
    }
    if (tool && ctx.cls === 'kli') {
      grip.getWorldQuaternion(qa);
      root.getWorldQuaternion(qb);
      tool.quaternion
        .copy(qa.invert())
        .multiply(qb)
        .multiply(E(0.12 * sin(time * 3.1), 0, 0.15 * sin(time * 2.3), qc));
      hand.position.set(0, -0.1, 0);
    }
    for (const [, m, r] of rek) {
      if (!r) continue;
      if (r.visi) {
        // visí rovně dolů a s krokem se zhoupne
        const jde = an === 'walk' || an === 'run';
        m.parent!.getWorldQuaternion(qa);
        root.getWorldQuaternion(qb);
        m.quaternion
          .copy(qa.invert())
          .multiply(qb)
          .multiply(
            E((jde ? 0.11 : 0.02) * sin(jde ? ctx.ph * 4 * PI : time * 1.7), 0, (jde ? 0.05 : 0.015) * sin(jde ? ctx.ph * 2 * PI : time * 1.3), qc)
          );
      }
      r.hyb?.(m, time, ctx);
    }
  }
  const PB = quad ? [bFR, bFL, bHR, bHL].map(b => limbBind(piv[b], piv[b + 1], piv[b + 2], b < bHR && !dim!.kol ? V3(0, 0, -1) : V3(0, 0, 1))) : [],
    PO = quad ? [bFR, bFL, bHR, bHL].map(b => piv[b + 2]) : [];
  const hk = quad ? (dim!.hk ?? 0.038 * dim!.s * (L.kind === 'krysa' ? 0.25 : 1)) : 0;
  function solveBeast(P: Pose) {
    const B = bones;
    E(P[RP], P[RW], P[RR], rig.quaternion);
    rig.position.set(P[RX], P[RY], P[RZ]);
    const put = (i: number, par: number, p: number, y: number, r: number) => {
      t1.subVectors(piv[i], piv[par]).applyQuaternion(B[par].quaternion);
      B[i].position.copy(B[par].position).add(t1);
      B[i].quaternion.copy(B[par].quaternion).multiply(E(p, y, r, qa));
    };
    B[bPEL].position.copy(piv[bPEL]).add(t1.set(P[HX], P[HY], P[HZ]));
    E(P[HP], P[HW], P[HRo], B[bPEL].quaternion);
    put(bSPI, bPEL, P[SP], P[SW], P[SR]);
    put(bCHE, bSPI, P[CP], P[CW], P[CR]);
    put(bNEC, bCHE, P[NP], P[NW] * 0.5, 0);
    put(bHEA, bNEC, -P[NP] * 0.55, P[NW] * 0.6, P[NR]);
    put(bJAW, bHEA, P[JW], 0, 0);
    put(bTA1, bPEL, P[TU] - P[HP] * 0.5, P[TW], 0);
    put(bTA2, bTA1, P[TU] * 0.6, P[TW] * 1.2, 0);
    [bFR, bFL, bHR, bHL].forEach((b, i) => {
      const hind = i > 1,
        l = [AR, AL, LR, LL][i],
        par = hind ? bPEL : bCHE,
        S = B[b].position;
      t1.subVectors(piv[b], piv[par]).applyQuaternion(B[par].quaternion);
      S.copy(B[par].position).add(t1);
      const C = PO[i],
        a = P[l + 2],
        h = C.y;
      E(a, 0, 0, B[b + 2].quaternion);
      const T = B[b + 2].position.set(C.x + P[l + 3], P[l + 1], C.z + P[l]);
      t1.set(0, h, hind ? -hk : 0).applyQuaternion(B[b + 2].quaternion);
      t1.z += hind ? hk : 0;
      T.add(t1);
      if (P[RR] == 0 && T.y < 0.01) T.y = 0.01;
      pal.set(0, 0, hind || dim!.kol ? 1 : -1).applyQuaternion(B[par].quaternion);
      const J = B[b + 1].position;
      ik(S, T, PB[i].a, PB[i].b, pal, J);
      B[b].quaternion.copy(basis(t1.subVectors(J, S).normalize(), pal, tq)).multiply(PB[i].u);
      B[b + 1].quaternion.copy(basis(t1.subVectors(T, J).normalize(), pal, tq)).multiply(PB[i].f);
    });
  }
  let hem = 0;
  function start(a: Anim, sp: number, cb?: () => void) {
    const mv = (x: Anim) => x === 'walk' || x === 'run';
    if (a === an && !DUR[a] && !ended) {
      ctx.spd = sp;
      once = cb;
      return;
    }
    from.set(cur);
    fade = first ? 1 : 0;
    ctx.lezi = a === 'die' && an === 'spi';
    fadeT = ctx.lezi ? 0.5 : DUR[a] ? (a === 'die' ? 0.16 : 0.07) : DUR[an] ? 0.2 : a === 'spi' || an === 'spi' ? 0.9 : 0.24;
    if (!DUR[a]) loop = a;
    if (DUR[a] || (!mv(a) && mv(an))) time = ctx.lezi ? DUR.die! * 0.8 : DUR[a] ? 0 : time;
    an = a;
    ctx.spd = sp;
    once = cb;
    ended = false;
    if (tool) tool.visible = true;
    if (!quad) rekvizity(a);
  }
  Object.assign(A, {
    root,
    look: { ...L },
    rany: 0,
    height: 1.75,
    hand,
    play(a: Anim, q: { speed?: number; once?: () => void } = {}) {
      start(a, q.speed ?? 1, q.once);
    },
    update(dt: number) {
      const ten = L.kind === 'najemnik',
        T =
          an === 'walk'
            ? quad
              ? L.kind === 'krysa'
                ? 0.2
                : (dim!.Tw ?? 0.66)
              : ten
                ? 1.42
                : 1.06
            : an === 'run'
              ? quad
                ? L.kind === 'krysa'
                  ? 0.18
                  : (dim!.Tr ?? 0.42)
                : ten
                  ? 1.0
                  : 0.68
              : 0;
      const d = DUR[an];
      if (T) {
        ctx.ph = (ctx.ph + (dt * pow(max(0.05, ctx.spd), 0.55)) / T) % 1;
        time += dt;
      } else time += dt * ctx.spd;
      const k = d ? min(1, time / d) : 0;
      table[an](tgt, d && an === 'die' ? min(time, d) : time, k, ctx);
      if (!quad) {
        if (neseTed(an, L.nese)) drziNese(tgt, time, ctx, an);
        if (L.vek) vekPozy(tgt, ctx, an);
        A.rany = ctx.rany || 0;
        // přikrčení: boky dolů, kolena pokrčená, trup dopředu a hlava nahoru, ruce u těla
        pl += ((A.pliz && (an === 'walk' || an === 'idle' || an === 'talk') ? 1 : 0) - pl) * min(1, dt * 7);
        if (pl > 0.01) {
          tgt[HY] -= 0.235 * pl;
          tgt[HZ] -= 0.06 * pl;
          tgt[HP] += 0.3 * pl;
          tgt[SP] += 0.3 * pl;
          tgt[CP] += 0.24 * pl;
          tgt[NP] -= 0.5 * pl;
          tgt[LR] += 0.035 * pl;
          tgt[LL] += 0.035 * pl;
          for (const a of [AR, AL]) {
            tgt[a + 1] += 0.06 * pl;
            tgt[a + 2] += 0.09 * pl;
          }
        }
      }
      if (!quad && an !== 'die' && an !== 'search' && an !== 'spi') tgt[NP] -= KLON[L.head] ?? 0.04;
      fade = min(1, fade + dt / fadeT);
      const f = smooth(fade);
      if (f < 1) for (let i = 0; i < NP_; i++) cur[i] = lerp(from[i], tgt[i], f);
      else cur.set(tgt);
      if (tool)
        tool.visible = !(
          (ctx.cls === 'mol' && an === 'attack' && k >= 0.5) ||
          an === 'hreje' ||
          an === 'prace' ||
          an === 'spi' ||
          schova(an) ||
          neseTed(an, L.nese) ||
          (an === 'search' && ctx.nt?.ty)
        );
      if (vis.length) {
        const ukaz = visiTed(an),
          jde = an === 'walk' || an === 'run' ? (an === 'run' ? 1.7 : 1) : 0.12;
        for (const [, m, h] of vis) {
          m.visible = ukaz;
          if (h) m.rotation.x = -cur[HP] + h * jde * sin(ctx.ph * 2 * PI + 0.6);
        }
      }
      if (uh) uh.scale.setScalar(0.85 + 0.95 * (ctx.zar || 0) + 0.1 * sin(time * 9));
      hem = quad ? 0 : 0.93 - CUT[L.body].rows[0][0];
      quad ? solveBeast(cur) : solveHuman(cur, dt);
      first = false;
      if (d && k >= 1 && !ended) {
        ended = true;
        const cb = once,
          was = an;
        once = undefined;
        if (was !== 'die') start(loop, 1);
        cb?.();
      }
    },
    setLook(l: Partial<Look>) {
      // kdo sáhne po zbrani, ten odloží, co nesl
      L = defs({ ...L, ...(l.hand ? { nese: undefined } : {}), ...l, kind: L.kind });
      ctx.l = L;
      dress();
    },
    hlava: () => (root.updateWorldMatrix(true, true), bones[quad ? bHEA : HEA].getWorldPosition(V3())),
    setPul(on: boolean) {
      if (!quad) for (let i = THR; i < NB; i++) bones[i].scale.setScalar(on ? 0.001 : 1);
    },
    setDim(v: number) {
      mat.u.uDim.value = v;
    },
    setRim(v: number) {
      mat.a.uRim.value = v;
    },
    setLinka(w: number) {
      linW.value = w;
      if (!lin) {
        if (!w) return;
        lin = new THREE.SkinnedMesh(mesh.geometry, linkaMat(linW));
        lin.boundingSphere = mesh.boundingSphere;
        rig.add(lin);
        lin.bind(skel, new THREE.Matrix4());
      }
      lin.geometry = mesh.geometry;
      lin.visible = w > 0;
    },
    setObrys(c: number | null, hrac = false) {
      // hráč patří ke světu, ať je vidět, kdo stojí za ním
      const r = hrac ? 0.6 : 2;
      if (r !== rad) {
        rad = r;
        mesh.renderOrder = rad;
        if (tool) tool.renderOrder = rad;
        for (const [, m] of rek) m.renderOrder = rad;
      }
      if (c === obC && (c == null || obr?.geometry === mesh.geometry)) return;
      obC = c;
      if (c == null) {
        if (obr) obr.visible = false;
        return;
      }
      if (!obr) {
        obr = new THREE.SkinnedMesh(mesh.geometry, obrysMat());
        obr.boundingSphere = mesh.boundingSphere;
        obr.renderOrder = hrac ? 0.3 : 1;
        rig.add(obr);
        obr.bind(skel, new THREE.Matrix4());
      }
      obr.geometry = mesh.geometry;
      obr.visible = true;
      (obr.material as THREE.MeshBasicMaterial).color.setHex(c);
    },
    dispose() {
      root.removeFromParent();
      if (gk) give(gk);
      if (tk) give(tk);
      if (!quad) rekvizity('');
      for (const [k] of vis.splice(0)) for (const q of k.split('\n')) give(q);
      gk = tk = '';
      skel.dispose();
      (obr?.material as THREE.Material)?.dispose();
      (lin?.material as THREE.Material)?.dispose();
      mat.dispose();
      mat2.dispose();
    }
  } as Partial<Actor>);
  dress();
  A.update(0);
  return A;
}

/** Hotové vzhledy, stejná jména jako portréty. */
export const LOOKS: Record<string, Look> = {
  hornik: {
    kind: 'clovek',
    body: 'vatnik',
    head: 'usanka',
    face: 'oblicej',
    legs: 'boty',
    col: { body: '#5b5c50', head: '#6b523c', skin: '#9c7a62' },
    seed: 3
  },
  doktorka: {
    kind: 'clovek',
    body: 'kabat',
    head: 'satek',
    face: 'bryle',
    legs: 'valenky',
    female: true,
    col: { body: '#87806c', head: '#b3ab98' },
    seed: 8
  },
  zlodejka: {
    kind: 'clovek',
    body: 'bunda',
    head: 'cepice',
    face: 'sala',
    legs: 'kalhoty',
    female: true,
    hand: 'nuz',
    col: { head: '#3c4654' },
    seed: 6
  },
  veteran: { kind: 'clovek', body: 'kabat', head: 'nic', face: 'vousy', legs: 'boty', hand: 'puska', col: { body: '#666049' }, seed: 23 },
  babka: {
    kind: 'clovek',
    body: 'vatnik',
    head: 'satek',
    face: 'oblicej',
    legs: 'valenky',
    female: true,
    fat: 0.6,
    tall: 0.9,
    col: { head: '#7e2b2b', body: '#4c5560' },
    seed: 7
  },
  deda: { kind: 'clovek', body: 'kozich', head: 'usanka', face: 'vousy', legs: 'valenky', tall: 0.97, seed: 25 },
  obchodnik: {
    kind: 'clovek',
    body: 'kozich',
    head: 'usanka',
    face: 'oblicej',
    legs: 'valenky',
    fat: 0.8,
    pack: true,
    col: { head: '#6e5136' },
    seed: 47
  },
  kluk: {
    kind: 'clovek',
    body: 'parka',
    head: 'cepice',
    face: 'oblicej',
    legs: 'kalhoty',
    tall: 0.9,
    fat: 0.2,
    col: { body: '#66705a', head: '#5d6c7e' },
    seed: 44
  },
  vojak: { kind: 'clovek', body: 'kabat', head: 'helma', face: 'oblicej', legs: 'boty', hand: 'samopal', col: { body: '#6b6450' }, seed: 14 },
  zek: { kind: 'clovek', body: 'vatnik', head: 'nic', face: 'oblicej', legs: 'boty', hand: 'hasak', col: { body: '#4d5257' }, seed: 4 },
  vedkyne: { kind: 'clovek', body: 'plast', head: 'kapuce', face: 'respirator', legs: 'boty', female: true, hand: 'baterka', seed: 12 },
  pop: { kind: 'clovek', body: 'kabat', head: 'kapuce', face: 'vousy', legs: 'boty', col: { body: '#3a383b' }, seed: 45 },
  maskovany: { kind: 'clovek', body: 'plast', head: 'kapuce', face: 'gp5', legs: 'boty', pack: true, hand: 'brokovnice', seed: 8 },
  opilec: {
    kind: 'clovek',
    body: 'parka',
    head: 'cepice',
    face: 'vousy',
    legs: 'valenky',
    fat: 0.4,
    hand: 'molotov',
    col: { head: '#7d3330' },
    seed: 30
  },
  najemnik: { kind: 'najemnik', body: 'zupan', head: 'nic', face: 'static', legs: 'papuce', seed: 8 },
  najemnice: { kind: 'najemnik', body: 'zupan', head: 'natacky', face: 'static', legs: 'papuce', female: true, fat: 0.5, seed: 37 },
  domovnik: {
    kind: 'najemnik',
    body: 'vatnik',
    head: 'brigadyrka',
    face: 'static',
    legs: 'boty',
    hand: 'klice',
    fat: 0.8,
    tall: 1.12,
    col: { body: '#54504a' },
    seed: 11
  },
  pes: { kind: 'pes', seed: 1 },
  vlk: { kind: 'vlk', seed: 2 },
  krysa: { kind: 'krysa', seed: 3 },
  maroder: { kind: 'clovek', body: 'bunda', head: 'kukla', face: 'oblicej', legs: 'boty', hand: 'samopal', vest: true, pack: true, seed: 25 },
  lupic: { kind: 'clovek', body: 'parka', head: 'kukla', face: 'oblicej', legs: 'kalhoty', hand: 'pacidlo', col: { body: '#3f444c' }, seed: 1 },
  ...looks2()
};

// společná stavebnice pro actors2.ts
export { nabilo, stupBarva, SB, V3, ss, gs, n3, f3, lin, mixc, mul, tone, dark, curve, tab, trim, gun };
export { wT, wC, wN, wA, wL, HC, HR, PEL, SPI, CHE, HEA, URA, ULA, THR, THL, SKI, SKJ, HIPX, shP, arD, AA, CUT };
export { RX, RY, RZ, RP, RW, RR, RS, HX, HY, HZ, HP, HW, HRo, SP, SW, SR, CP, CW, CR, NP, NW, NR, NS, AR, AL, LR, LL, LG, JW, TW, TU, ANY };
export { kf, n1, set, stand, hold, gait, paw, HUMAN, TOOL };
export { sedne } from './konani';

/** Zbraň tak, jak ji drží postava, jako obyčejný tvar pro věc na zdi. Osa `o` vede od úseku `a` do `b`, `d` je její výška. */
export interface ZbranTvar {
  /** osa, podél které je zbraň dlouhá */ o: 'y' | 'z';
  /** střed, těžiště (kde je topůrko) a rozměry */ s: [number, number, number];
  t: [number, number, number];
  r: [number, number, number];
  tvar: Odlitek;
}
const naZed = new Map<string, ZbranTvar | null>();
export function zbranOdlitek(h: string, q = 0, kr?: string, jm?: string, up?: string[]): ZbranTvar | null {
  const k = [h, q, kr, jm, ...(up || [])].join();
  if (naZed.has(k)) return naZed.get(k)!;
  let t: ZbranTvar | null = null;
  if (TOOL[h]) {
    const s = new SB(3);
    TOOL[h].b(s);
    ozdob(s, h, { q, kr, jm });
    nastavby(s, h, { q, up }, TOOL[h].tip);
    const i = s.done(false),
      g = i.toNonIndexed(),
      B = i.boundingBox!,
      o = B.max.y - B.min.y > B.max.z - B.min.z ? 'y' : 'z',
      A = (n: string) => g.attributes[n].array as Float32Array,
      med = (c: number) => {
        const L = A('position')
          .filter((_, i) => i % 3 === c)
          .sort();
        return L[L.length >> 1];
      };
    t = {
      o,
      t: [med(0), med(1), med(2)],
      s: [(B.max.x + B.min.x) / 2, (B.max.y + B.min.y) / 2, (B.max.z + B.min.z) / 2],
      r: [B.max.x - B.min.x, B.max.y - B.min.y, B.max.z - B.min.z],
      tvar: { p: A('position'), n: A('normal'), c: A('color'), e: A('emi') }
    };
    i.dispose();
    g.dispose();
  }
  naZed.set(k, t);
  return t;
}
