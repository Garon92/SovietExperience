// Kreslí QR kódy (ISO/IEC 18004): verze 1 až 40, oprava L, text po bajtech a velká písmena s číslicemi.
export interface Qr {
  /** počet čtverečků na stranu */ n: number;
  /** 1 = tmavý */ d: Uint8Array;
}
/** Kus textu: `b` po bajtech, `a` jen znaky z ABC (vejde se o třetinu víc). */
export type Kus = ['a' | 'b', string];
export const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
// opravná slova na blok a počet bloků pro opravu L
const EC = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30], // prettier-ignore
  BL = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25]; // prettier-ignore
/** Kolik slov se vejde do kódu i s opravnými. */
const slov = (v: number) => {
  let r = (16 * v + 128) * v + 64;
  if (v >= 2) {
    const a = Math.floor(v / 7) + 2;
    r -= (25 * a - 10) * a - 55;
    if (v >= 7) r -= 36;
  }
  return r >> 3;
};
const dat = (v: number) => slov(v) - EC[v] * BL[v];
const delka = (m: 'a' | 'b', v: number) => (m === 'b' ? (v < 10 ? 8 : 16) : v < 10 ? 9 : v < 27 ? 11 : 13);
/** Kolik znaků z ABC se vejde do verze `v` za úvod dlouhý `uvod` bajtů. */
export const vejdeA = (v: number, uvod: number) => {
  const b = dat(v) * 8 - (uvod ? 4 + delka('b', v) + uvod * 8 : 0) - 4 - delka('a', v);
  return Math.floor(b / 11) * 2 + (b % 11 >= 6 ? 1 : 0);
};
// ——— Reed-Solomon nad GF(256) ———
const EXP = new Uint8Array(512),
  LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = x;
  LOG[x] = i;
  x = (x << 1) ^ (x & 128 ? 0x11d : 0);
}
const nas = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
const DELITEL = new Map<number, Uint8Array>();
const delitel = (n: number) => {
  let g = DELITEL.get(n);
  if (!g) {
    g = new Uint8Array(n);
    g[n - 1] = 1;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        g[j] = nas(g[j], EXP[i]);
        if (j + 1 < n) g[j] ^= g[j + 1];
      }
    DELITEL.set(n, g);
  }
  return g;
};
const zbytek = (d: Uint8Array, n: number) => {
  const g = delitel(n),
    r = new Uint8Array(n);
  for (const b of d) {
    const f = b ^ r[0];
    r.copyWithin(0, 1);
    r[n - 1] = 0;
    for (let i = 0; i < n; i++) r[i] ^= nas(g[i], f);
  }
  return r;
};
const slova = (K: Kus[], v: number) => {
  const D = dat(v),
    o = new Uint8Array(D);
  let p = 0;
  const pis = (x: number, n: number) => {
    for (let i = n - 1; i >= 0; i--, p++) if ((x >> i) & 1) o[p >> 3] |= 128 >> (p & 7);
  };
  for (const [m, t] of K) {
    if (m === 'b') {
      const b = new TextEncoder().encode(t);
      pis(4, 4);
      pis(b.length, delka('b', v));
      for (const x of b) pis(x, 8);
    } else {
      pis(2, 4);
      pis(t.length, delka('a', v));
      for (let i = 0; i + 1 < t.length; i += 2) pis(ABC.indexOf(t[i]) * 45 + ABC.indexOf(t[i + 1]), 11);
      if (t.length % 2) pis(ABC.indexOf(t[t.length - 1]), 6);
    }
  }
  if (p > D * 8) throw new Error('QR: nevejde se');
  p = Math.min(D * 8, p + 4);
  for (let i = Math.ceil(p / 8), x = 0xec; i < D; i++, x ^= 0xec ^ 0x11) o[i] = x;
  // rozdělit na bloky, dopočítat opravu a proplést
  const n = BL[v],
    e = EC[v],
    vse = slov(v),
    kr = n - (vse % n),
    L = Math.floor(vse / n),
    B: Uint8Array[] = [],
    E: Uint8Array[] = [];
  for (let i = 0, k = 0; i < n; i++) {
    const l = L - e + (i < kr ? 0 : 1);
    B.push(o.subarray(k, k + l));
    E.push(zbytek(o.subarray(k, k + l), e));
    k += l;
  }
  const r = new Uint8Array(vse);
  let k = 0;
  for (let i = 0; i <= L - e; i++) for (const b of B) if (i < b.length) r[k++] = b[i];
  for (let i = 0; i < e; i++) for (const b of E) r[k++] = b[i];
  return r;
};
const MASKY: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  x => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0
];
/** Pevné části (rohy, linky, zarovnání) jsou pro každou velikost stejné, spočítají se jednou. */
const KOSTRY = new Map<number, { n: number; d: Uint8Array; f: Uint8Array }>();
const kostra = (v: number) => {
  let K = KOSTRY.get(v);
  if (K) return K;
  const n = v * 4 + 17,
    d = new Uint8Array(n * n),
    f = new Uint8Array(n * n),
    dej = (x: number, y: number, c: boolean | number) => {
      if (x < 0 || y < 0 || x >= n || y >= n) return;
      d[y * n + x] = c ? 1 : 0;
      f[y * n + x] = 1;
    };
  for (let i = 0; i < n; i++) (dej(6, i, i % 2 === 0), dej(i, 6, i % 2 === 0));
  for (const [cx, cy] of [
    [3, 3],
    [n - 4, 3],
    [3, n - 4]
  ])
    for (let y = -4; y <= 4; y++)
      for (let x = -4; x <= 4; x++) {
        const r = Math.max(Math.abs(x), Math.abs(y));
        dej(cx + x, cy + y, r !== 2 && r !== 4);
      }
  if (v > 1) {
    const a = Math.floor(v / 7) + 2,
      kr = Math.floor((v * 8 + a * 3 + 5) / (a * 4 - 4)) * 2,
      P = [6];
    for (let q = n - 7; P.length < a; q -= kr) P.splice(1, 0, q);
    P.forEach((cx, i) =>
      P.forEach((cy, j) => {
        if ((!i && !j) || (!i && j === a - 1) || (i === a - 1 && !j)) return;
        for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) dej(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
      })
    );
  }
  // místo pro údaj o masce a o verzi
  for (let i = 0; i < 9; i++) (i !== 6 && dej(8, i, 0), i !== 6 && dej(i, 8, 0));
  for (let i = 0; i < 8; i++) (dej(n - 1 - i, 8, 0), dej(8, n - 1 - i, i === 7));
  if (v >= 7) {
    let r = v;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1f25);
    const b = (v << 12) | r;
    for (let i = 0; i < 18; i++) {
      const A = n - 11 + (i % 3),
        B = Math.floor(i / 3);
      dej(A, B, (b >> i) & 1);
      dej(B, A, (b >> i) & 1);
    }
  }
  KOSTRY.set(v, (K = { n, d, f }));
  return K;
};
const popisMasky = (d: Uint8Array, n: number, m: number) => {
  const u = (1 << 3) | m; // 1 = oprava L
  let r = u;
  for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537);
  const b = ((u << 10) | r) ^ 0x5412,
    c = (i: number) => (b >> i) & 1,
    dej = (x: number, y: number, i: number) => (d[y * n + x] = c(i));
  for (let i = 0; i <= 5; i++) dej(8, i, i);
  dej(8, 7, 6);
  dej(8, 8, 7);
  dej(7, 8, 8);
  for (let i = 9; i < 15; i++) dej(14 - i, 8, i);
  for (let i = 0; i < 8; i++) dej(n - 1 - i, 8, i);
  for (let i = 8; i < 15; i++) dej(8, n - 15 + i, i);
};
/** Jak špatně se vzor čte: dlouhé řady a plochy jedné barvy a přesila tmavé. */
const trest = (d: Uint8Array, n: number) => {
  let t = 0,
    tm = 0;
  for (let a = 0; a < 2; a++)
    for (let y = 0; y < n; y++) {
      let l = 0,
        c = -1;
      for (let x = 0; x < n; x++) {
        const q = a ? d[x * n + y] : d[y * n + x];
        if (q === c) {
          if (++l === 5) t += 3;
          else if (l > 5) t++;
        } else ((c = q), (l = 1));
      }
    }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const q = d[y * n + x];
      tm += q;
      if (x && y && q === d[y * n + x - 1] && q === d[(y - 1) * n + x] && q === d[(y - 1) * n + x - 1]) t += 3;
    }
  return t + Math.floor(Math.abs((tm / (n * n)) * 20 - 10)) * 10;
};
export function qr(K: Kus[], v: number, maska?: number): Qr {
  const { n, d: d0, f } = kostra(v),
    s = slova(K, v),
    d = d0.slice();
  let i = 0;
  for (let p = n - 1; p >= 1; p -= 2) {
    if (p === 6) p = 5;
    for (let k = 0; k < n; k++)
      for (let j = 0; j < 2; j++) {
        const x = p - j,
          y = (p + 1) & 2 ? k : n - 1 - k,
          q = y * n + x;
        if (!f[q] && i < s.length * 8) {
          d[q] = (s[i >> 3] >> (7 - (i & 7))) & 1;
          i++;
        }
      }
  }
  let nej: Uint8Array | null = null,
    t0 = Infinity;
  for (let m = 0; m < 8; m++) {
    if (maska !== undefined && m !== maska) continue;
    const o = d.slice();
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!f[y * n + x] && MASKY[m](x, y)) o[y * n + x] ^= 1;
    popisMasky(o, n, m);
    const t = maska !== undefined ? 0 : trest(o, n);
    if (t < t0) ((t0 = t), (nej = o));
  }
  return { n, d: nej! };
}
/** Nejmenší verze, do které se text vejde. */
export const verzePro = (t: string) => {
  const b = new TextEncoder().encode(t).length;
  for (let v = 1; v <= 40; v++) if (4 + delka('b', v) + b * 8 <= dat(v) * 8) return v;
  throw new Error('QR: nevejde se');
};
