// Kudy by městem projel autobus: od kraje mapy po silnici k zastávce a dál zase ven. Dveře má vpravo, takže směr určuje zastávka.
import type { Estate, Prop } from './estate';
import type { P2 } from './level';
/** Co se dá z cesty odklidit: vraky a harampádí. Všechno ostatní je pro autobus zeď. */
export const ODKLID = new Set(['zigulik', 'vrak', 'pneu', 'barel', 'popelnice', 'kontejner', 'sut_velka', 'sut', 'bedna', 'autobus']);
export const DELKA_BUSU = 9.6;
/** Půl šířky vozu a vzdálenost náprav od středu. */
const SIRKA = 1.3,
  NAPRAVA = 2.5,
  /** poloměr zatáčky a kolik se za ní jede rovně */ R = 5,
  ROVNE = 10,
  /** jak daleko za krajem města vůz vzniká a mizí */ ZA = 34;
export interface Trasa {
  /** body cesty po půl metru, střed vozu */ b: P2[];
  /** kolikátý bod je u zastávky */ stoj: number;
  /** kudy projde kraj města: první a poslední bod na mapě */ od: number;
  do: number;
  /** co v cestě překáží a dá se odklidit (čísla věcí města) */ pr: number[];
  /** zastávka: střed a natočení */ z: [number, number, number];
}
const SMERY: P2[] = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // prettier-ignore
export const jeZastavka = (p: { k: string; off?: unknown }) => !p.off && (p.k === 'zastavka' || p.k === 'mozaika_zast');
/** Na které políčko míří otevřená strana zastávky: −1…1 podle os. */
export const predZast = (p: { ry: number }): P2 => [Math.round(Math.sin(p.ry)), Math.round(Math.cos(p.ry))];
/** Kolem zastávky jede vůz tak, aby ji měl po pravé ruce. */
const smerU = (n: P2) => SMERY.findIndex(([x, z]) => x === -n[1] && z === n[0]);

/** Mřížka pro autobus: 0 volno, 1 překáží něco, co se dá odklidit, 2 tudy ne. `cim` říká, co tam stojí. */
export function mrizka(E: Estate) {
  const { w, h, solid } = E.lvl,
    m = new Uint8Array(w * h),
    cim = new Map<number, number>(),
    silnice = new Uint8Array(w * h);
  for (const [x0, z0, x1, z1] of E.roads)
    for (let z = Math.max(0, Math.floor(z0)); z < Math.min(h, z1); z++)
      for (let x = Math.max(0, Math.floor(x0)); x < Math.min(w, x1); x++) silnice[z * w + x] = 1;
  E.props.forEach((p, i) => {
    // dárek z cest, kulisa příběhu a stavba zůstanou stát: autobus je musí objet
    if (p.off || !ODKLID.has(p.k) || p.dar || p.hl || p.sl || p.sta) return;
    const q = obrys(p);
    for (let z = q[1]; z <= q[3]; z++)
      for (let x = q[0]; x <= q[2]; x++) if (x >= 0 && z >= 0 && x < w && z < h && solid[z * w + x]) cim.set(z * w + x, i);
  });
  // vlastní auta uhnou sama: kde jezdí linka, tam se neparkuje
  for (let i = 0; i < m.length; i++) m[i] = solid[i] && !E.lvl.vozy?.has(i) ? (cim.has(i) ? 1 : 2) : 0;
  return { m, cim, silnice, w, h };
}
const ROZMER: Record<string, P2> = { autobus: [5, 1.5], zigulik: [2.2, 1.2], vrak: [2.4, 1.4], kontejner: [1.4, 1], sut_velka: [2.4, 2] };
function obrys(p: Prop): [number, number, number, number] {
  const [a, b] = ROZMER[p.k] || [0.8, 0.8],
    c = Math.abs(Math.cos(p.ry)),
    s = Math.abs(Math.sin(p.ry)),
    X = a * c + b * s + 0.3,
    Z = a * s + b * c + 0.3;
  return [Math.floor(p.x - X), Math.floor(p.z - Z), Math.floor(p.x + X), Math.floor(p.z + Z)];
}

/** Od políčka u zastávky daným směrem ke kraji města. Vrátí políčka cesty (bez prvního), nebo nic. */
function kKraji(M: ReturnType<typeof mrizka>, x0: number, z0: number, d0: number, zpet: boolean): P2[] | null {
  const { m, silnice, w, h } = M,
    n = w * h * 4,
    cena = new Float32Array(n).fill(1e9),
    odkud = new Int32Array(n).fill(-1),
    fronta: number[][] = [];
  /** kolik stojí vůz širokého tři políčka tady; zatáčka potřebuje místa víc */
  const misto = (x: number, z: number, r: number) => {
    let c = 0;
    for (let a = -r; a <= r; a++)
      for (let b = -r; b <= r; b++) {
        const X = x + a,
          Z = z + b;
        if (X < 0 || Z < 0 || X >= w || Z >= h) continue;
        const q = m[Z * w + X];
        if (q === 2) return -1;
        if (q) c += 5;
      }
    return c;
  };
  const dej = (i: number, c: number, z: number) => {
    if (c >= cena[i]) return;
    cena[i] = c;
    odkud[i] = z;
    (fronta[Math.floor(c)] ||= []).push(i);
  };
  dej((z0 * w + x0) * 4 + d0, 0, -1);
  for (let c = 0; c < fronta.length; c++) {
    const F = fronta[c];
    if (!F) continue;
    for (let j = 0; j < F.length; j++) {
      const i = F[j];
      if (Math.floor(cena[i]) !== c) continue;
      const d = i & 3,
        p = i >> 2,
        x = p % w,
        z = (p / w) | 0,
        X = x + SMERY[d][0],
        Z = z + SMERY[d][1];
      if (X < 0 || Z < 0 || X >= w || Z >= h) {
        // venku: jen po silnici, aby vůz nevyjížděl z louky
        const C: P2[] = [];
        for (let k = i; k >= 0; k = odkud[k]) C.push([(k >> 2) % w, ((k >> 2) / w) | 0]);
        return C.reverse();
      }
      const q = misto(X, Z, 1);
      if (q >= 0 && silnice[Z * w + X]) dej((Z * w + X) * 4 + d, cena[i] + 1 + q, i);
      // zahnout jde až kus od zastávky a jen tam, kde je na to místo
      if (Math.abs(x - x0) + Math.abs(z - z0) < (zpet ? 11 : 9)) continue;
      for (const o of [1, 3]) {
        const e = (d + o) & 3;
        let t = misto(x, z, 2),
          [X2, Z2] = [x, z];
        // za rohem se jede rovně aspoň na délku vozu: na místě se autobus neotočí
        for (let j = 0; j < ROVNE && t >= 0; j++) {
          X2 += SMERY[e][0];
          Z2 += SMERY[e][1];
          const q = X2 < 0 || Z2 < 0 || X2 >= w || Z2 >= h || !silnice[Z2 * w + X2] ? -1 : misto(X2, Z2, 1);
          t = q < 0 ? -1 : t + q + 1;
        }
        if (t >= 0) dej((Z2 * w + X2) * 4 + e, cena[i] + 30 + t, i);
      }
    }
    fronta[c] = undefined as unknown as number[];
  }
  return null;
}
/** Políčka na hladkou čáru po půl metru: rohy se zakulatí. */
function vyhlad(C: P2[], za: [P2, P2]): { b: P2[]; od: number; do: number } {
  const V: P2[] = [C[0]];
  for (let i = 1; i < C.length - 1; i++)
    if ((C[i][0] - C[i - 1][0]) * (C[i + 1][1] - C[i][1]) !== (C[i][1] - C[i - 1][1]) * (C[i + 1][0] - C[i][0])) V.push(C[i]);
  V.push(C[C.length - 1]);
  const B = V.map(([x, z]) => [x + 0.5, z + 0.5] as P2),
    n = B.length - 1;
  const prv: P2 = [B[0][0] + za[0][0] * ZA, B[0][1] + za[0][1] * ZA],
    pos: P2 = [B[n][0] + za[1][0] * ZA, B[n][1] + za[1][1] * ZA];
  const U = [prv, ...B.slice(1, n), pos],
    b: P2[] = [];
  const cara = (a: P2, c: P2) => {
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]),
      k = Math.max(1, Math.round(l * 2));
    for (let i = 0; i < k; i++) b.push([a[0] + ((c[0] - a[0]) * i) / k, a[1] + ((c[1] - a[1]) * i) / k]);
  };
  let a = U[0];
  for (let i = 1; i < U.length - 1; i++) {
    const [p, q, s] = [U[i - 1], U[i], U[i + 1]],
      l1 = Math.hypot(q[0] - p[0], q[1] - p[1]),
      l2 = Math.hypot(s[0] - q[0], s[1] - q[1]),
      r = Math.min(R, l1 / 2, l2 / 2),
      u: P2 = [q[0] - ((q[0] - p[0]) / l1) * r, q[1] - ((q[1] - p[1]) / l1) * r],
      v: P2 = [q[0] + ((s[0] - q[0]) / l2) * r, q[1] + ((s[1] - q[1]) / l2) * r];
    cara(a, u);
    const k = Math.max(2, Math.round(r * 3));
    for (let j = 0; j < k; j++) {
      const t = j / k,
        o = 1 - t;
      b.push([o * o * u[0] + 2 * o * t * q[0] + t * t * v[0], o * o * u[1] + 2 * o * t * q[1] + t * t * v[1]]);
    }
    a = v;
  }
  cara(a, U[U.length - 1]);
  b.push(U[U.length - 1]);
  return { b, od: ZA * 2, do: b.length - 1 - ZA * 2 };
}
/** Kde je a kam se dívá vůz, který má střed u bodu s (desetinné číslo bodu): obě nápravy drží čáru. */
export function pozice(T: Pick<Trasa, 'b'>, s: number): { x: number; z: number; ry: number } {
  const bod = (i: number): P2 => {
    const k = Math.max(0, Math.min(T.b.length - 1.001, i)),
      j = Math.floor(k),
      f = k - j,
      [a, c] = [T.b[j], T.b[j + 1]];
    return [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f];
  };
  const [a, c] = [bod(s + NAPRAVA * 2), bod(s - NAPRAVA * 2)];
  return { x: (a[0] + c[0]) / 2, z: (a[1] + c[1]) / 2, ry: Math.atan2(-(a[1] - c[1]), a[0] - c[0]) };
}
/** Políčka pod vozem. */
export function podVozem(E: Estate, p: { x: number; z: number; ry: number }, vic = 0): number[] {
  const L = E.lvl,
    o = new Set<number>(),
    [c, s] = [Math.cos(p.ry), -Math.sin(p.ry)];
  for (let u = -DELKA_BUSU / 2; u <= DELKA_BUSU / 2 + 0.01; u += 0.6)
    for (const v of [-SIRKA - vic, -0.5, 0.5, SIRKA + vic]) {
      const x = Math.floor(p.x + u * c - v * s),
        z = Math.floor(p.z + u * s + v * c);
      if (L.in(x, z)) o.add(L.i(x, z));
    }
  return [...o];
}
/** Trasa kolem jedné zastávky, nebo nic, když se k ní autobus nedostane. */
export function trasaU(E: Estate, p: { x: number; z: number; ry: number }, M = mrizka(E)): Trasa | null {
  const n = predZast(p),
    d = smerU(n);
  if (d < 0) return null;
  let nej: Trasa | null = null;
  for (const k of [3, 4, 5, 6]) {
    const x = Math.floor(p.x + n[0] * k),
      q = Math.floor(p.z + n[1] * k);
    if (!E.lvl.in(x, q) || !M.silnice[q * M.w + x]) continue;
    const ven = kKraji(M, x, q, d, false),
      sem = ven && kKraji(M, x, q, (d + 2) & 3, true);
    if (!ven || !sem) continue;
    // zatáčka je v hledání krok na místě: dvakrát totéž políčko by čáru rozbilo
    const C = [...sem.slice(1).reverse(), ...ven].filter((p, i, L) => !i || p[0] !== L[i - 1][0] || p[1] !== L[i - 1][1]),
      kraj = (a: P2, b: P2): P2 => [Math.sign(a[0] - b[0]), Math.sign(a[1] - b[1])];
    const T = vyhlad(C, [kraj(C[0], C[1]), kraj(C[C.length - 1], C[C.length - 2])]);
    let stoj = 0,
      md = 1e9;
    T.b.forEach((b, i) => {
      const v = Math.hypot(b[0] - (x + 0.5), b[1] - (q + 0.5));
      if (v < md) ((md = v), (stoj = i));
    });
    // co je opravdu v cestě, se pozná teprve, když se vůz po čáře projede
    const pr = new Set<number>();
    let zed = 0;
    for (let s = T.od; s <= T.do; s += 2)
      for (const i of podVozem(E, pozice(T, s))) {
        if (!M.m[i]) continue;
        const w = M.cim.get(i);
        if (w === undefined) zed++;
        else pr.add(w);
      }
    if (zed) continue;
    const o: Trasa = { ...T, stoj, pr: [...pr], z: [p.x, p.z, p.ry] };
    if (!nej || o.pr.length * 40 + o.b.length < nej.pr.length * 40 + nej.b.length) nej = o;
  }
  return nej;
}
/** Nejlepší zastávka města: nejmíň odklízení a nejblíž k místu, kde na tom záleží. */
export function trasaMesta(E: Estate, kde: P2): Trasa | null {
  const M = mrizka(E);
  let nej: Trasa | null = null,
    nc = 1e9;
  E.props.forEach(p => {
    if (!jeZastavka(p)) return;
    const T = trasaU(E, p, M),
      c = T ? T.pr.length * 30 + Math.hypot(p.x - kde[0], p.z - kde[1]) - (p.k === 'mozaika_zast' ? 200 : 0) : 1e9;
    if (c < nc) ((nej = T), (nc = c));
  });
  return nej;
}
