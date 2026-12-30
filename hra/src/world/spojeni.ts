// Čím vlak drží pohromadě: samočinné spřáhlo, brzdové hadice, kabely, krytý měch a plachta mezi budkou a tendrem.
// Stejné díly kreslí film z cesty, dvůr, obrázky i pohled dovnitř. Nárazníky dvou vozů se dotýkají, čela rámů jsou od sebe 2 × CELO.
import type { GB } from '../render/geo';
import { stupen } from '../data/tuning';
import { PI, dk, lp, mx, nz, pn, q4, type C3, type CF, type V3 } from './props-street';
import { KOV, dil, had, lat, latka, PLACHTA, rotX, tyc } from './auta-dily';

/** Od roviny, kde se nárazníky dotýkají, k čelu rámu. */
export const CELO = 0.36;
/** Mastná litina: skoro černá, na hranách rez. */
export const LITINA = (p: V3): C3 =>
  mx(dk('#2c2926', 0.75 + 0.55 * nz(p[0] * 8 + 3, p[1] * 8, p[2] * 8)), '#5a3322', 0.42 * nz(p[0] * 5, p[1] * 6 + 9, p[2] * 5));
const GUMOVA = '#171614';

/** Polovina samočinného spřáhla na čele vozu: dřík od rámu a hlava s velkým a malým zubem. `x` = kde se dotýkají nárazníky, `dir` = kam čelo kouká.
    Dvě poloviny proti sobě do sebe zapadnou samy. */
export function hlava(g: GB, x: number, y: number, dir: number, drik = 0.2) {
  g.push().t(x - dir * 0.12, y, 0);
  if (dir < 0) g.ry(PI);
  dil(g, -drik / 2, -0.09, 0, drik, 0.18, 0.17, LITINA, { b: 0.02, e: KOV * 0.35 });
  dil(g, 0.05, -0.16, 0, 0.16, 0.32, 0.4, LITINA, { b: 0.035, e: KOV * 0.4 });
  // velký zub se zahnutou špičkou, malý zub proti němu
  dil(g, 0.2, -0.15, 0.14, 0.24, 0.3, 0.12, LITINA, { b: 0.03, e: KOV * 0.4, ry: 0.14 });
  dil(g, 0.29, -0.14, 0.09, 0.09, 0.28, 0.12, LITINA, { b: 0.025, e: KOV * 0.4 });
  dil(g, 0.17, -0.14, -0.155, 0.12, 0.28, 0.1, LITINA, { b: 0.025, e: KOV * 0.4 });
  // odlehčovací táhlo s řetízkem
  tyc(g, [0.0, 0.17, -0.06, -0.06, 0.24, -0.2, -0.1, 0.22, -0.52], 0.013, '#4a4239', { seg: 4 });
  g.pop();
}
export interface SpojO {
  up?: string[];
  /** půlka mezery mezi čely rámů, když je jiná než ve vlaku za jízdy */ w?: number;
  /** elektrické kabely mezi dvěma stroji */ stroje?: boolean;
}
/** Co visí mezi dvěma spojenými vozidly: řetězy, brzdové hadice a kabely. x = kde se dotýkají nárazníky, y = výška osy spřáhla. */
export function spojka(g: GB, x: number, y: number, o: SpojO = {}) {
  const w = o.w ?? CELO;
  // záchytné řetězy: články střídavě naležato a nastojato
  for (const s of [-0.4, 0.4])
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.5) / 9,
        X = x - w + u * w * 2,
        Y = y - 0.1 - 0.2 * Math.sin(u * PI);
      dil(g, X, Y, s, (w * 2) / 8, 0.022, i % 2 ? 0.05 : 0.02, '#3b332b', { rovny: true, e: KOV * 0.4 });
    }
  // brzdové hadice: ocelové koncovky, uprostřed spojka, u rámu červený kohout
  const delsi = w > 0.6 ? 0.12 : 0;
  for (const [s, R] of [
    [0.3, 0.032],
    [-0.27, 0.028]
  ]) {
    const Y = y - 0.02;
    had(g, [x - w, Y, s, x - w * 0.7, Y - 0.12, s, x - 0.06, Y - 0.4 - delsi, s * 0.9, x + 0.06, Y - 0.4 - delsi, s * 0.9, x + w * 0.7, Y - 0.12, s, x + w, Y, s], 10, R, GUMOVA, { seg: 6 }); // prettier-ignore
    dil(g, x, Y - 0.45 - delsi, s * 0.9, 0.15, 0.09, 0.07, '#4b463e', { b: 0.012, e: KOV * 0.6 });
    for (const k of [-1, 1]) {
      rotX(g, x + k * w - (k > 0 ? 0.09 : 0), Y, s, [0.045, 0, 0.045, 0.09], '#3b372f', 7, { e: KOV * 0.4 });
      lat(g, [x + k * (w - 0.05), Y + 0.05, s, x + k * (w - 0.05), Y + 0.13, s + 0.07], 0.018, 0.03, '#7a2a1e');
    }
  }
  if (o.stroje)
    // mnohonásobné řízení: dva silné kabely nad spřáhlem
    for (const s of [-0.62, 0.62]) {
      had(g, [x - w, y + 0.42, s, x - w * 0.4, y + 0.12, s, x + w * 0.4, y + 0.12, s, x + w, y + 0.42, s], 9, 0.038, GUMOVA, { seg: 6 });
      for (const k of [-1, 1]) dil(g, x + k * (w + 0.0), y + 0.34, s, 0.07, 0.16, 0.14, '#4a4a40', { b: 0.015 });
    }
  // topení a elektřina jen tam, kde je vlak má
  if (stupen(o.up, 'kamna') > 1) {
    had(g, [x - w - 0.1, y + 0.02, 0.86, x - w * 0.5, y - 0.3, 0.92, x + w * 0.5, y - 0.3, 0.92, x + w + 0.1, y + 0.02, 0.86], 9, 0.062, '#6a6353', { seg: 8 }); // prettier-ignore
    for (const u of [-0.55, 0, 0.55]) dil(g, x + u * w, y - 0.36 + Math.abs(u) * 0.12, 0.92, 0.035, 0.15, 0.15, '#36332d', { rovny: true });
  }
  if (stupen(o.up, 'osv') > 1) had(g, [x - w - 0.1, 2.9, 0.8, x, 2.5, 0.85, x + w + 0.1, 2.9, 0.8], 7, 0.022, GUMOVA, { seg: 4 });
}
/** Záhyby měchu v řadě: vrátí [od, do, jestli vystupuje]. */
export const zahyby = (x0: number, x1: number, n: number): [number, number, boolean][] =>
  Array.from({ length: n }, (_, i) => [lp(x0, x1, i / n), lp(x0, x1, (i + 1) / n), i % 2 === 0]);
/** Barva měchu: propocená plachta napuštěná gumou, v ohybech prodřená. */
export const MECH =
  (ven: boolean): CF =>
  (p: V3) =>
    mx(
      dk(ven ? '#33302b' : '#191816', 0.8 + 0.45 * nz(p[0] * 7, p[1] * 3 + 4, p[2] * 5)),
      '#6a5a42',
      ven ? 0.2 * nz(p[0] * 11, p[1] * 5, p[2] * 9) : 0
    );
/** Krytý přechod zvenku: rám na čele každého vozu a mezi nimi měch se stříškou. x = střed, w = půlka mezery. */
export function mechVen(g: GB, x: number, w: number, y0 = 1.06, h = 2.02, hz = 0.72) {
  latka(g, PLACHTA, () => {
    for (const [a, b, ven] of zahyby(x - w + 0.05, x + w - 0.05, 7)) {
      const k = ven ? 0.09 : 0,
        c = MECH(ven),
        z = hz + k,
        y1 = y0 + h + k;
      for (const s of [1, -1]) {
        const A: V3 = [a, y0, s * z],
          B: V3 = [b, y0, s * z],
          C: V3 = [b, y1 - 0.16, s * z],
          D: V3 = [a, y1 - 0.16, s * z];
        if (s > 0) pn(g, A, B, C, D, 1, 4, c);
        else pn(g, B, A, D, C, 1, 4, c);
        const E: V3 = [a, y1, s * (z - 0.2)],
          F: V3 = [b, y1, s * (z - 0.2)];
        if (s > 0) q4(g, D, C, F, E, dk(MECHB(c, D), 1.2));
        else q4(g, C, D, E, F, dk(MECHB(c, D), 1.2));
      }
      q4(g, [a, y1, z - 0.2], [b, y1, z - 0.2], [b, y1, 0.2 - z], [a, y1, 0.2 - z], dk(MECHB(c, [a, y1, 0]), 1.35));
      // boky záhybu: aby mezi vlnami nebyla díra
      if (ven)
        for (const [X, f] of [
          [a, -1],
          [b, 1]
        ])
          for (const s of [1, -1]) {
            const P: V3[] = [
              [X, y0, s * z],
              [X, y0, s * hz],
              [X, y1 - 0.16, s * hz],
              [X, y1 - 0.16, s * z]
            ];
            if (s * f > 0) q4(g, P[0], P[1], P[2], P[3], '#121110');
            else q4(g, P[1], P[0], P[3], P[2], '#121110');
          }
    }
  });
  for (const X of [x - w + 0.02, x + w - 0.02]) {
    for (const s of [1, -1])
      lat(g, [X, y0 - 0.02, s * (hz + 0.06), X, y0 + h - 0.02, s * (hz + 0.06)], 0.05, 0.08, '#2e2d29', { cap: false, up: [1, 0, 0] });
    lat(g, [X, y0 + h + 0.03, -hz - 0.02, X, y0 + h + 0.03, hz + 0.02], 0.05, 0.08, '#2e2d29');
    lat(g, [X, y0, -hz - 0.02, X, y0, hz + 0.02], 0.05, 0.08, '#2e2d29');
  }
}
const MECHB = (c: CF, p: V3): C3 => (typeof c === 'function' ? c(p, 0, 0) : [0.1, 0.1, 0.1]);
/** Otevřený můstek mezi vozy, které nemají čelní stěnu: rýhovaný plech a řetěz místo zábradlí. */
export function mustekVen(g: GB, x: number, w: number, y = 1.24) {
  dil(g, x, y, 0, w * 2 + 0.3, 0.035, 0.7, p => dk('#4a4841', 0.7 + 0.5 * nz(p[0] * 9, 2, p[2] * 9)), { rovny: true, e: KOV * 0.4 });
  for (const s of [-0.38, 0.38]) {
    for (const k of [-1, 1]) lat(g, [x + k * (w - 0.02), y, s, x + k * (w - 0.02), y + 0.95, s], 0.03, 0.03, '#3a3832', { cap: false });
    for (const h of [0.5, 0.92]) had(g, [x - w, y + h, s, x, y + h - 0.1, s, x + w, y + h, s], 6, 0.014, '#4a4239', { seg: 4 });
  }
}
/** Nástupní plošina za strojem: podlaha, schůdky na obě strany, zábradlí, stříška a lampa, která je vidět zdaleka. x = střed, L = délka. */
export function plosinaVen(g: GB, x: number, L: number, sviti: boolean, y = 1.2) {
  const a = x - L / 2 + 0.16,
    b = x + L / 2 - 0.16,
    HZ = 1.42,
    T = '#4c493f',
    R: CF = p => dk('#4a4841', 0.7 + 0.5 * nz(p[0] * 9, 2, p[2] * 9));
  dil(g, x, y - 0.2, 0, b - a, 0.16, HZ * 1.86, LITINA, { b: 0.02 });
  dil(g, x, y - 0.03, 0, b - a + 0.1, 0.04, HZ * 2, R, { rovny: true, e: KOV * 0.4 });
  for (const s of [-1, 1]) {
    // schůdky a madla
    for (let i = 0; i < 3; i++) dil(g, x, y - 0.32 - i * 0.29, s * (HZ + 0.1 + i * 0.07), 0.78, 0.04, 0.24, R, { rovny: true, e: KOV * 0.5 });
    for (const X of [x - 0.42, x + 0.42]) {
      lat(g, [X, y - 0.06, s * HZ, X, y - 0.98, s * (HZ + 0.26)], 0.04, 0.16, '#33302b', { up: [0, 1, 0] });
      tyc(g, [X, y - 0.4, s * (HZ + 0.2), X, y + 0.5, s * (HZ + 0.12), X, y + 0.92, s * (HZ - 0.06)], 0.024, '#8a7f66', { seg: 6, e: KOV * 0.5 });
    }
    // sloupky nesou stříšku
    for (const X of [a + 0.05, b - 0.05]) lat(g, [X, y, s * (HZ - 0.08), X, y + 2.3, s * (HZ - 0.08)], 0.05, 0.05, T, { cap: false });
    // lampa v kleci pod stříškou, na každou stranu jedna
    dil(g, x, y + 2.1, s * (HZ - 0.02), 0.2, 0.07, 0.18, '#33322d', { b: 0.015 });
    dil(g, x, y + 1.92, s * (HZ - 0.02), 0.13, 0.19, 0.13, sviti ? '#ffc27a' : '#6f6a58', { b: 0.04, ao: 0, e: sviti ? 1.9 : 0 });
    for (const q of [-0.09, 0, 0.09])
      lat(g, [x + q, y + 1.88, s * (HZ + 0.08), x + q, y + 2.12, s * (HZ + 0.08)], 0.012, 0.012, '#2b2a26', { cap: false });
  }
  dil(g, x, y + 2.3, 0, b - a + 0.24, 0.05, HZ * 2.06, '#34352f', { b: 0.02 });
  // průchod ke stroji zavírá řetěz
  for (const h of [0.52, 0.94]) had(g, [b, y + h, -HZ + 0.1, b, y + h - 0.14, 0, b, y + h, HZ - 0.1], 8, 0.014, '#6d6552', { seg: 4 });
  if (sviti) dil(g, x, y + 0.002, 0, b - a - 0.1, 0.005, HZ * 1.6, '#6e4a26', { rovny: true, ao: 0, e: 0.35 });
}
/** Mezi budkou a tendrem: sklopný plech, tažné oje, hadice na vodu a po stranách plachta, ať topiči netáhne na záda.
    xT = čelo tendru, xB = zadek budky. */
export function tendrBudka(g: GB, xT: number, xB: number, c: CF, vrak: boolean) {
  const m = (xT + xB) / 2,
    d = xB - xT;
  // oje pod podlahou a dva záchytné řetězy
  dil(g, m, 0.94, 0, d + 0.3, 0.13, 0.3, LITINA, { b: 0.02, e: KOV * 0.3 });
  for (const s of [-0.5, 0.5]) {
    dil(g, m, 1.0, s, d + 0.2, 0.05, 0.07, LITINA, { rovny: true, e: KOV * 0.3 });
    if (!(vrak && s > 0)) had(g, [xT - 0.05, 0.98, s * 1.7, m - 0.1, 0.62, s * 1.75, m + 0.12, 0.62, s * 1.75, xB + 0.1, 1.12, s * 1.7], 9, 0.055, GUMOVA, { seg: 7 }); // prettier-ignore
  }
  if (vrak) return;
  // sklopný plech s pantem: jedna strana leží na tendru
  g.push().t(m, 1.5, 0).rz(-0.03);
  dil(g, 0, 0, 0, d + 0.24, 0.035, 1.5, p => dk('#4f4c44', 0.65 + 0.6 * nz(p[0] * 9, 1, p[2] * 9)), { rovny: true, e: KOV * 0.45 });
  g.pop();
  tyc(g, [xB + 0.08, 1.53, -0.76, xB + 0.08, 1.53, 0.76], 0.028, '#5d574b', { seg: 6, e: KOV * 0.6 });
  // křídla budky protažená k tendru
  for (const s of [1, -1]) {
    const z = 1.372 * s,
      F = (a: V3, b: V3, e: V3, f: V3) => (s > 0 ? pn(g, a, b, e, f, 2, 3, c) : pn(g, b, a, f, e, 2, 3, c));
    F([xB - 0.26, 1.5, z], [xB + 0.02, 1.5, z], [xB + 0.02, 2.5, z], [xB - 0.26, 2.2, z]);
    lat(g, [xB - 0.27, 1.48, z, xB - 0.27, 2.22, z], 0.05, 0.05, '#57513f', { cap: false });
    lat(g, [xB - 0.27, 2.21, z, xB, 2.5, z], 0.05, 0.05, '#57513f', { cap: false });
    // plachta visí ze střechy, dole je přivázaná k tendru: záhyby jdou shora dolů
    latka(g, PLACHTA, () => {
      const n = 7,
        Z = (u: number, v: number) => s * (1.33 + 0.035 * Math.sin(u * 19 + v * 2) + 0.05 * Math.sin(v * PI)),
        X = (u: number, v: number) => lp(xT - 0.04, xB + 0.03, u) + 0.03 * Math.sin(v * 7 + s),
        Y = (v: number) => lp(1.62, 3.5, v);
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 6; k++) {
          const u0 = i / n,
            u1 = (i + 1) / n,
            v0 = k / 6,
            v1 = (k + 1) / 6,
            P: V3[] = [
              [X(u0, v0), Y(v0), Z(u0, v0)],
              [X(u1, v0), Y(v0), Z(u1, v0)],
              [X(u1, v1), Y(v1), Z(u1, v1)],
              [X(u0, v1), Y(v1), Z(u0, v1)]
            ],
            b = (u: number, v: number): C3 =>
              mx(dk('#4a4a38', 0.62 + 0.5 * (0.5 + 0.5 * Math.sin(u * 19 + 1.2)) + 0.25 * nz(u * 5, v * 6, s)), '#2c2820', 0.4 * (1 - v));
          // rub je o kousek blíž k topeništi a prosvěcuje ho žár
          const R = P.map((p): V3 => [p[0], p[1], p[2] - s * 0.025]),
            zar = dk('#7a4422', 0.5 + 0.5 * v0),
            [A, B] = s > 0 ? [P, R] : [R, P];
          q4(g, A[0], A[1], A[2], A[3], s > 0 ? b(u0, v0) : zar, s > 0 ? b(u1, v0) : zar, s > 0 ? b(u1, v1) : zar, s > 0 ? b(u0, v1) : zar);
          q4(g, B[1], B[0], B[3], B[2], s > 0 ? zar : b(u1, v0), s > 0 ? zar : b(u0, v0), s > 0 ? zar : b(u0, v1), s > 0 ? zar : b(u1, v1));
        }
    });
    for (const y of [1.7, 2.3, 2.9])
      had(g, [xT - 0.02, y, s * 1.35, xT + 0.12, y - 0.04, s * 1.4, xT + 0.2, y + 0.02, s * 1.37], 5, 0.012, '#8a7a56', { seg: 4 });
  }
}
/** Čelní plošina krytého vozu: prodloužený rám s rýhovaným plechem, zábradlí a kolo ruční brzdy. x0 < x1, stěna vozu je na straně `stena`. */
export function plosinka(g: GB, x0: number, x1: number, y: number, stena: -1 | 1, c: CF) {
  const m = (x0 + x1) / 2,
    kraj = stena < 0 ? x1 : x0;
  dil(g, m, y - 0.2, 0, x1 - x0, 0.16, 2.3, LITINA, { rovny: true });
  dil(g, m, y - 0.03, 0, x1 - x0, 0.035, 2.5, p => dk('#4a4740', 0.65 + 0.6 * nz(p[0] * 9, 3, p[2] * 9)), { rovny: true, e: KOV * 0.4 });
  for (const z of [-1.18, -0.45, 0.45, 1.18]) lat(g, [kraj, y, z, kraj, y + 0.92, z], 0.035, 0.035, c, { cap: false });
  for (const s of [1, -1]) {
    for (const h of [0.5, 0.92]) lat(g, [kraj, y + h, s * 0.45, kraj, y + h, s * 1.18], 0.03, 0.03, c, { cap: false });
    for (const h of [0.5, 0.92]) lat(g, [x0, y + h, s * 1.18, x1, y + h, s * 1.18], 0.03, 0.03, c, { cap: false });
  }
  // ruční brzda na sloupku
  const X = kraj - (stena < 0 ? 0.12 : -0.12);
  tyc(g, [X, y, 0.82, X, y + 1.12, 0.82], 0.022, '#4a463c', { seg: 5 });
  g.push().t(X, y + 1.14, 0.82);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * PI * 2,
      b = ((i + 1) / 10) * PI * 2;
    lat(g, [Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17, Math.cos(b) * 0.17, 0, Math.sin(b) * 0.17], 0.024, 0.024, '#7a2a1e', { cap: false });
    if (i % 3 === 0) lat(g, [0, 0, 0, Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17], 0.016, 0.016, '#7a2a1e', { cap: false });
  }
  g.pop();
}
