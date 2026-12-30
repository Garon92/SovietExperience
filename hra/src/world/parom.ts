// Přívoz přes Kaspik: plochá paluba s autem, sklopná rampa na přídi, vzadu nástavba, komín a nápis ПАРОМ.
import type { GB, V3 } from '../render/geo';
import { dil, plast, tyc } from './auta-dily';
import { napis, valec } from './dominanty';
import { worn } from './props-street';

/** Jak vysoko nad kýlem je paluba, na které auto stojí. */
export const PALUBA = 1.75;
/** Pneumatika na boku nebo záchranný kruh na stěně; `napric` = visí na příčné stěně. */
const kruh = (g: GB, [x, y, z]: V3, R: number, r: number, c: string, napric: boolean) =>
  g.tube(
    Array.from({ length: 13 }, (_, i): V3 => {
      const a = (i / 12) * Math.PI * 2;
      return napric ? [x, y + Math.sin(a) * R, z + Math.cos(a) * R] : [x + Math.cos(a) * R, y + Math.sin(a) * R, z];
    }),
    r,
    c,
    { seg: 6 }
  );
export function parom(g: GB) {
  const T = worn('#2f3a40', 0.42, { s: 4, f: 1.1, low: 1 }),
    B = worn('#d6d0bd', 0.26, { s: 9, f: 1.3 }),
    P = worn('#5a4a42', 0.36, { s: 2, f: 1.6 }),
    K = '#8d8a7e',
    Z = 4.3;
  // trup: řezy od zádi k přídi, k vodě se zužuje
  const rez = (x: number, w: number, dno: number, h: number): V3[] => [
    [x, h, -w],
    [x, 0.95, -w * 0.97],
    [x, dno, -w * 0.7],
    [x, dno, w * 0.7],
    [x, 0.95, w * 0.97],
    [x, h, w]
  ];
  plast(
    g,
    [
      rez(-15.4, Z * 0.86, 0.5, PALUBA),
      rez(-14, Z, 0.05, PALUBA),
      rez(10, Z, 0, PALUBA),
      rez(13.4, Z * 0.94, 0.3, PALUBA),
      rez(15, Z * 0.72, 0.8, PALUBA)
    ],
    T
  );
  dil(g, -0.4, PALUBA - 0.06, 0, 29.4, 0.06, Z * 1.98, P, { rovny: true });
  // červený pruh u čáry ponoru a odřený žlutý na hraně
  for (const s of [-1, 1]) {
    dil(g, -2, 0.8, s * (Z * 0.985), 23.6, 0.16, 0.05, worn('#7c2f26', 0.4, { s: 6, f: 1.4 }), { rovny: true });
    dil(g, -1.4, PALUBA - 0.02, s * Z, 25.6, 0.1, 0.12, worn('#c79a35', 0.45, { s: 8, f: 1.7 }), { rovny: true });
    // zábradlí a pneumatiky na bocích
    for (let x = -6.4; x < 11.6; x += 1.5) tyc(g, [x, PALUBA, s * (Z - 0.06), x, PALUBA + 0.92, s * (Z - 0.06)], 0.025, K, { seg: 4 });
    for (const y of [0.5, 0.92]) tyc(g, [-6.4, PALUBA + y, s * (Z - 0.06), 11.3, PALUBA + y, s * (Z - 0.06)], 0.022, K, { seg: 4 });
    for (let x = -11; x < 12; x += 3.6) {
      kruh(g, [x, 1.28, s * (Z + 0.13)], 0.3, 0.1, '#1d1b19', false);
    }
  }
  // jízdní pruhy, řetězy a oka v palubě
  for (const z of [-1.35, 1.35]) for (let x = -5; x < 12; x += 1.6) dil(g, x, PALUBA, z, 0.9, 0.012, 0.09, '#b8ad8c', { rovny: true });
  // sklopná rampa na přídi, zvednutá
  g.push().t(13.5, PALUBA, 0).rz(1.12);
  dil(g, 1.6, 0, 0, 3.2, 0.14, 5.4, worn('#4c5358', 0.5, { s: 3, f: 1.8 }));
  for (let i = 0; i < 7; i++) dil(g, 0.4 + i * 0.42, 0.14, 0, 0.07, 0.05, 5, K, { rovny: true });
  g.pop();
  for (const s of [-1, 1]) tyc(g, [12.2, PALUBA + 2.6, s * 3, 14.8, PALUBA + 2.8, s * 2.6], 0.035, '#3a3833', { seg: 4 });
  for (const s of [-1, 1]) dil(g, 12.2, PALUBA, s * 3, 0.24, 2.7, 0.24, worn('#c79a35', 0.4, { s: 5, f: 1.5 }));
  // nástavba: dvě patra, můstek, okna do tmy svítí
  dil(g, -10.6, PALUBA, 0, 7, 2.5, 7, B);
  dil(g, -10.6, PALUBA + 2.5, 0, 7.5, 0.12, 7.6, worn('#8a8576', 0.3, { s: 11, f: 1.4 }), { rovny: true });
  dil(g, -9.6, PALUBA + 2.62, 0, 4.2, 2.2, 5.6, B);
  dil(g, -9.4, PALUBA + 4.82, 0, 5, 0.12, 6.2, worn('#8a8576', 0.3, { s: 12, f: 1.4 }), { rovny: true });
  const okno = (x: number, y: number, z: number, w: number, h: number, d: number, sviti = 1) =>
    dil(g, x, y, z, w, h, d, sviti ? '#ffcf8a' : '#28323a', { rovny: true, e: sviti ? 0.7 : 0 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) okno(-13.2 + i * 1.3, PALUBA + 1.2, s * 3.51, 0.6, 0.62, 0.04, i === 1 || i === 4 ? 0 : 1);
    for (let i = 0; i < 3; i++) okno(-10.9 + i * 1.3, PALUBA + 3.45, s * 2.81, 0.95, 0.8, 0.04, i === 0 ? 0 : 1);
    // záchranný člun a kruh
    g.push().t(-12.6, PALUBA + 3.1, s * 3.2);
    dil(g, 0, 0, 0, 2.6, 0.42, 0.9, worn('#b5572c', 0.3, { s: 21, f: 1.6 }), { b: 0.16 });
    g.pop();
    for (const x of [-13.5, -11.7]) tyc(g, [x, PALUBA + 2.6, s * 3.6, x, PALUBA + 4.1, s * 3.6, x, PALUBA + 4.2, s * 3], 0.035, K, { seg: 5 });
    kruh(g, [-6.98, PALUBA + 1.5, s * 2.2], 0.32, 0.075, '#c8462d', true);
    // jméno na boku
    g.push().t(-1.6, 1.02, s * (Z + 0.02));
    if (s < 0) g.ry(Math.PI);
    napis(g, 'ПАРОМ', 0.62, '#d8cfb4', { t: 0.1 });
    g.pop();
  }
  for (let i = 0; i < 5; i++) okno(-7.48, PALUBA + 3.4, -2 + i, 0.04, 0.85, 0.8);
  // komín s modrým pruhem, stožár, radar
  valec(g, [-13, PALUBA + 2.6, 0], [-13.3, PALUBA + 6, 0], 0.72, worn('#3a3d3f', 0.4, { s: 14, f: 1.4 }), 12, { R2: 0.62 });
  valec(g, [-13.18, PALUBA + 4.6, 0], [-13.24, PALUBA + 5.2, 0], 0.7, '#39607a', 12);
  tyc(g, [-9.4, PALUBA + 4.9, 0, -9.4, PALUBA + 8, 0], 0.06, K, { seg: 6 });
  dil(g, -9.4, PALUBA + 6.4, 0, 0.12, 0.12, 2.2, K, { rovny: true });
  dil(g, -9.4, PALUBA + 8, 0, 0.16, 0.2, 0.16, '#ffe9b0', { e: 2.4, rovny: true });
  tyc(g, [-9.4, PALUBA + 7.8, 0, 12.2, PALUBA + 2.8, 0], 0.012, '#4c4a44', { seg: 3 });
  for (let i = 1; i < 6; i++) dil(g, -9.4 + i * 3.6, PALUBA + 7.62 - i * 0.835, 0, 0.1, 0.14, 0.1, '#ffd08a', { e: 1.8, rovny: true });
}
