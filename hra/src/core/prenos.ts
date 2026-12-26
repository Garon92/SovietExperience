// Zásilka: rozehraná hra rozsypaná do kousků, které se promítají jako QR kódy a druhé zařízení je čte kamerou.
// Kousek nese buď jeden díl, nebo součet několika dílů. Stačí jich zachytit o pár víc, než je dílů, a je jedno které.
import { vejdeA } from './qr';
/** 41 znaků, které QR ukládá úsporně a které v adrese nic neznamenají. Dva bajty jsou tři znaky. */
const Z = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ*+-./',
  CIS = new Map([...Z].map((c, i) => [c, i]));
export const doZ = (b: Uint8Array) => {
  let o = '';
  for (let i = 0; i < b.length; i += 2) {
    const v = i + 1 < b.length ? (b[i] << 8) | b[i + 1] : b[i];
    o += Z[v % 41] + Z[Math.floor(v / 41) % 41];
    if (i + 1 < b.length) o += Z[Math.floor(v / 1681)];
  }
  return o;
};
export const zeZ = (t: string): Uint8Array | null => {
  const o = new Uint8Array(Math.floor(t.length / 3) * 2 + (t.length % 3 ? 1 : 0));
  if (t.length % 3 === 1) return null;
  for (let i = 0, k = 0; i < t.length; i += 3) {
    const a = CIS.get(t[i]),
      b = CIS.get(t[i + 1]),
      c = i + 2 < t.length ? CIS.get(t[i + 2]) : 0;
    if (a === undefined || b === undefined || c === undefined) return null;
    const v = a + b * 41 + c * 1681;
    if (i + 2 < t.length) {
      if (v > 65535) return null;
      o[k++] = v >> 8;
    } else if (v > 255) return null;
    o[k++] = v & 255;
  }
  return o;
};
const CRC = new Uint32Array(256).map((_, i) => {
  for (let k = 0; k < 8; k++) i = i & 1 ? (i >>> 1) ^ 0xedb88320 : i >>> 1;
  return i;
});
export const crc = (b: Uint8Array) => {
  let c = -1;
  for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8);
  return ~c >>> 0;
};
/** hlavička: druh, kontrolní součet celé zásilky, její délka a číslo kousku */
const HL = 11,
  DRUH = 0x51;
/** Z kterých dílů je kousek složený. Prvních `k` kousků jsou díly samotné, ty další náhodné součty. */
export const slozeni = (n: number, k: number): Uint32Array => {
  const m = new Uint32Array((k + 31) >> 5);
  if (n < k) {
    m[n >> 5] |= 1 << (n & 31);
    return m;
  }
  // míchá se násobením: s pouhými posuny a xory by součty byly na sobě závislé a zásilka by se nikdy nesložila
  for (let i = 0; i < m.length; i++) {
    let x = Math.imul(n, 0x9e3779b1) + Math.imul(i + 1, 0x85ebca6b) + k;
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
    m[i] = x ^ (x >>> 16);
  }
  if (k & 31) m[m.length - 1] &= (1 << (k & 31)) - 1;
  if (!m.some(Boolean)) m[0] = 1;
  return m;
};
const pricti = (a: Uint8Array, b: Uint8Array) => {
  for (let i = 0; i < a.length; i++) a[i] ^= b[i];
};
export interface Zasilka {
  /** počet dílů */ k: number;
  /** text n-tého kousku */ kus: (n: number) => string;
}
/** Rozdělí data tak, aby se kousek vešel do QR verze `v` za úvod `uvod` bajtů. */
export function zabal(data: Uint8Array, v: number, uvod: number): Zasilka {
  const z = vejdeA(v, uvod),
    d = Math.floor(z / 3) * 2 - HL,
    k = Math.max(1, Math.ceil(data.length / d)),
    c = crc(data),
    L = Array.from({ length: k }, (_, i) => {
      const o = new Uint8Array(d);
      o.set(data.subarray(i * d, (i + 1) * d));
      return o;
    });
  return {
    k,
    kus: n => {
      const o = new Uint8Array(HL + d),
        t = o.subarray(HL),
        m = slozeni(n, k);
      o.set([DRUH, c >>> 24, c >>> 16, c >>> 8, c, data.length >>> 16, data.length >>> 8, data.length, n >>> 16, n >>> 8, n]);
      for (let i = 0; i < k; i++) if ((m[i >> 5] >>> (i & 31)) & 1) pricti(t, L[i]);
      return doZ(o);
    }
  };
}
/** Skládá zásilku z toho, co kamera chytila. */
export class Prijem {
  k = 0;
  /** kolik kousků k něčemu bylo */ mam = 0;
  private id = -1;
  private len = 0;
  private R: ({ m: Uint32Array; d: Uint8Array } | undefined)[] = [];
  private videl = new Set<number>();
  /** Vrátí hotová data, `true` když kousek pomohl, `false` když ne, `null` když to vůbec není zásilka. */
  dej(t: string): Uint8Array | boolean | null {
    const o = zeZ(t);
    if (!o || o.length <= HL || o[0] !== DRUH) return null;
    const id = ((o[1] << 24) | (o[2] << 16) | (o[3] << 8) | o[4]) >>> 0,
      len = (o[5] << 16) | (o[6] << 8) | o[7],
      n = (o[8] << 16) | (o[9] << 8) | o[10],
      d = o.slice(HL),
      k = Math.max(1, Math.ceil(len / d.length));
    // druhá strana začala posílat něco jiného nebo jinak hustě
    if (id !== this.id || k !== this.k) {
      this.id = id;
      this.k = k;
      this.len = len;
      this.mam = 0;
      this.R = [];
      this.videl.clear();
    }
    if (this.videl.has(n) || this.mam === k) return false;
    this.videl.add(n);
    const m = slozeni(n, k);
    for (let i = 0; i < k; i++) {
      if (!((m[i >> 5] >>> (i & 31)) & 1)) continue;
      const r = this.R[i];
      if (!r) {
        this.R[i] = { m, d };
        return ++this.mam === k ? this.hotovo() : true;
      }
      for (let j = 0; j < m.length; j++) m[j] ^= r.m[j];
      pricti(d, r.d);
    }
    return false;
  }
  private hotovo(): Uint8Array | false {
    const { k, R } = this,
      o = new Uint8Array(this.len);
    let D = 0;
    for (let i = k - 1; i >= 0; i--) {
      const r = R[i]!;
      D = r.d.length;
      for (let j = i + 1; j < k; j++) if ((r.m[j >> 5] >>> (j & 31)) & 1) pricti(r.d, R[j]!.d);
    }
    for (let i = 0; i < k; i++) o.set(R[i]!.d.subarray(0, Math.max(0, this.len - i * D)), i * D);
    if (crc(o) === this.id) return o;
    // něco se přečetlo špatně: začít znovu je jistější než hádat co
    this.id = -1;
    this.mam = 0;
    return false;
  }
}
const proud = async (b: Uint8Array, s: any) => new Uint8Array(await new Response(new Blob([b as any]).stream().pipeThrough(s)).arrayBuffer());
export const stlac = (t: string) => proud(new TextEncoder().encode(t), new CompressionStream('deflate-raw'));
export const roztahni = async (b: Uint8Array) => new TextDecoder().decode(await proud(b, new DecompressionStream('deflate-raw')));
