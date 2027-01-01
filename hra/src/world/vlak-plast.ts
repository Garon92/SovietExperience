// Vlak při pohledu dovnitř: co drží kolem otevřených vagonů. Boky a čela v nátěru soupravy, krytý přechod s měchem a plošina, na kterou se nastupuje.
// Podlahu a zadní stěnu přechodu kreslí patro (interior.ts), zbytek podvozky v jizda-vlaku.ts.
import type { GB } from '../render/geo';
import { MUSTEK, VAG, VAG_D, VAG_L, zacatek } from '../data/vagony';
import { stupen } from '../data/tuning';
import { PI, dk, hx, lp, mx, nz, pn, q4, type C3, type CF, type V3 } from './props-street';
import { zar } from './dominanty';
import { KOV, PLACHTA, dil, had, lak, lat, latka, pancir, prkna, stav, tyc } from './auta-dily';
import { lakN, natV } from './nater3d';
import { bezMechu, DRUHY_VOZU, OTEVRENE, strojUvnitr } from './vozy-pancir';
import { rng } from '../core/rng';
import { hlava, LITINA, MECH, spojka, zahyby } from './spojeni';
import { zavej, zima } from './vlak-zima';

/** Jak vysoko nad podlahu sahá uříznutý bok: víc by zakrylo, co je uvnitř. */
export const BOK_H = 0.56;
/** O kolik rám vozu přesahuje skříň: na tom stojí měch a visí nárazníky. */
const PRESAH = 0.56;
const RYHY = (p: V3): C3 => dk('#46443d', 0.62 + 0.55 * nz(p[0] * 7, 3, p[2] * 7));
const REZ = '#1b1814',
  HRANA = '#7d745e';

/** Rýhovaný plech: tmavý podklad a řady krátkých výstupků na kříž. */
function ryhovany(g: GB, x0: number, x1: number, z0: number, z1: number, y: number, krok = 0.17) {
  q4(g, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], RYHY([x0, 0, z1]), RYHY([x1, 0, z1]), RYHY([x1, 0, z0]), RYHY([x0, 0, z0]), KOV * 0.25);
  const nx = Math.max(1, Math.round((x1 - x0) / krok)),
    nz1 = Math.max(1, Math.round((z1 - z0) / krok));
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < nz1; k++) {
      const x = lp(x0, x1, (i + 0.5) / nx),
        z = lp(z0, z1, (k + 0.5) / nz1),
        d = (i + k) & 1 ? 1 : -1,
        a = 0.045,
        b = 0.012,
        // uprostřed vyšlapané skoro do hladka
        s = Math.min(1, Math.abs(z - (z0 + z1) / 2) / ((z1 - z0) * 0.36));
      q4(
        g,
        [x - a, y + 0.004, z + d * a + b],
        [x + a, y + 0.004, z - d * a + b],
        [x + a, y + 0.004, z - d * a - b],
        [x - a, y + 0.004, z + d * a - b],
        dk('#7a766a', 0.62 + 0.4 * s),
        undefined,
        undefined,
        undefined,
        KOV * 0.6
      );
    }
}
/** Uříznutý bok vozu, jak je vidět zepředu: stejný materiál jako zvenku. y = podlaha, z = líc. */
export function bokUvnitr(g: GB, druh: string, x0: number, y: number, z: number, c: CF, Z: CF, CK: CF) {
  const x1 = x0 + VAG_L,
    y1 = y + BOK_H;
  // podlaha je o kousek výš než práh vozu: bok sahá až k němu
  y -= 0.07;
  if (druh === 'prkna' || druh === 'plosina') {
    prkna(g, x0, x1, y, y1, z, 44, c);
    for (const x of [0.06, 2.4, 4.9, 7.1, 9.6, 11.94])
      lat(g, [x0 + x, y - 0.1, z + 0.03, x0 + x, y1, z + 0.03], 0.06, 0.1, CK, { cap: false, up: [1, 0, 0] });
    for (const [a, b] of [
      [0.06, 2.4],
      [4.9, 2.4],
      [7.1, 9.6],
      [11.94, 9.6]
    ])
      lat(g, [x0 + a, y + 0.02, z + 0.03, x0 + lp(a, b, 0.32), y1 - 0.02, z + 0.03], 0.05, 0.07, CK, { cap: false });
  } else {
    pn(g, [x0, y, z], [x1, y, z], [x1, y1, z], [x0, y1, z], 26, 3, c);
    const n = druh === 'plech' ? 30 : 10;
    for (let i = 0; i <= n; i++) {
      const x = lp(x0 + 0.04, x1 - 0.04, i / n);
      lat(
        g,
        [x, y, z + 0.012, x, y1, z + 0.012],
        druh === 'plech' ? 0.05 : 0.04,
        0.04,
        p => dk(typeof c === 'function' ? c(p, 0, 0) : [0.2, 0.2, 0.2], 0.72),
        { cap: false, up: [1, 0, 0] }
      );
    }
    // řada nýtů u spodní hrany
    for (let i = 0; i < 40; i++)
      dil(g, lp(x0 + 0.15, x1 - 0.15, i / 39), y + 0.07, z + 0.008, 0.035, 0.035, 0.018, '#55534a', { rovny: true, ao: 0 });
  }
  lat(g, [x0 + 0.1, y1 - 0.14, z + 0.015, x1 - 0.1, y1 - 0.14, z + 0.015], 0.02, 0.035, Z, { n: 12, cap: false });
  // řez stěnou: tmavé jádro a světlá hrana
  q4(g, [x0, y1, z], [x1, y1, z], [x1, y1, z - 0.24], [x0, y1, z - 0.24], REZ);
  lat(g, [x0, y1, z + 0.005, x1, y1, z + 0.005], 0.035, 0.03, HRANA, { cap: false });
}
/** Uříznuté čelo vozu na jeho pravém konci: od z0 do z1. */
export function celoUvnitr(g: GB, x: number, y: number, z0: number, z1: number, c: CF, CK: CF) {
  const y1 = y + BOK_H;
  y -= 0.07;
  pn(g, [x, y, z1], [x, y, z0], [x, y1, z0], [x, y1, z1], 5, 3, p =>
    dk(typeof c === 'function' ? c([p[0] + p[2], p[1], p[2]], 0, 0) : [0.2, 0.2, 0.2], 0.8)
  );
  for (const z of [z0 + 0.04, z1 - 0.04]) lat(g, [x + 0.02, y - 0.05, z, x + 0.02, y1, z], 0.05, 0.05, CK, { cap: false });
  q4(g, [x, y1, z1], [x, y1, z0], [x - 0.24, y1, z0], [x - 0.24, y1, z1], REZ);
  lat(g, [x + 0.005, y1, z0, x + 0.005, y1, z1], 0.03, 0.035, HRANA, { cap: false });
}
/** Můstek mezi vozy bez čelní stěny nemá měch, jen sloupky a prověšené řetězy: stejně jako zvenku. */
function retezy(g: GB, x0: number, x1: number, y: number, z: number) {
  for (const X of [x0 + 0.06, x1 - 0.06]) lat(g, [X, y - 0.02, z, X, y + 0.98, z], 0.045, 0.045, '#3a3933', { cap: false });
  for (const h of [0.34, 0.64, 0.94])
    had(g, [x0 + 0.06, y + h, z, (x0 + x1) / 2, y + h - 0.13, z, x1 - 0.06, y + h, z], 8, 0.016, '#6d6552', { seg: 4 });
}
/** Mezi dvěma vozy zvenku: konce rámů, nárazníky, spřáhlo, hadice a přední polovina měchu. x0–x1 = mezera, S = osa trati, HZ = půlka vozu, hz = půlka přechodu. */
export function meziVozyUvnitr(
  g: GB,
  x0: number,
  x1: number,
  y: number,
  S: number,
  HZ: number,
  hz: number,
  up: string[],
  s: number,
  otevreny = false
) {
  const m = (x0 + x1) / 2;
  for (const [a, d] of [
    [x0, 1],
    [x1, -1]
  ]) {
    const b = a + d * PRESAH;
    dil(g, (a + b) / 2, y - 0.42, S, PRESAH, 0.28, HZ * 1.7, LITINA, { rovny: true });
    dil(g, b - d * 0.05, y - 0.46, S, 0.12, 0.4, HZ * 1.86, LITINA, { b: 0.02 });
    // plech na konci rámu, na něm se stojí při spojování
    for (const k of [-1, 1]) {
      const [zA, zB] = k < 0 ? [S - HZ + 0.12, S - hz - 0.1] : [S + hz + 0.1, S + HZ - 0.12];
      ryhovany(g, Math.min(a, b), Math.max(a, b), zA, zB, y - 0.13, 0.19);
      zavej(g, Math.min(a, b) + 0.04, Math.max(a, b) - 0.04, zA + 0.03, zB - 0.03, y - 0.13, 0.09, s + k + d);
      // madlo na čele vozu
      tyc(g, [a + d * 0.1, y - 0.1, S + k * (HZ - 0.3), a + d * 0.1, y + BOK_H + (k < 0 ? 0.5 : -0.06), S + k * (HZ - 0.3)], 0.02, '#6a6558', {
        seg: 5,
        e: KOV * 0.5
      });
      // nárazník: pouzdro, píst a talíř
      const Z = S + k * 1.3,
        rz = (R: number, X0: number, X1: number, c: CF) =>
          g.at(
            (X0 + X1) / 2,
            y - 0.3,
            Z,
            g => (
              g.rz(PI / 2),
              g.t(0, -Math.abs(X1 - X0) / 2, 0),
              g.cyl(R, R, Math.abs(X1 - X0), hx(typeof c === 'function' ? c([X0, 1, Z], 0, 0) : [0.1, 0.1, 0.1]), { seg: 12, e: KOV * 0.25 })
            )
          );
      rz(0.13, b, b + d * 0.16, LITINA);
      rz(0.085, b + d * 0.16, m - d * 0.09, () => [0.16, 0.15, 0.13]);
      rz(0.25, m - d * 0.09, m - d * 0.01, LITINA);
    }
  }
  g.push().t(0, 0, S);
  hlava(g, m, y - 0.36, 1, 0.36);
  hlava(g, m, y - 0.36, -1, 0.36);
  spojka(g, m, y - 0.36, { w: 1 - PRESAH, up });
  g.pop();
  if (otevreny) return retezy(g, x0, x1, y, S + hz + 0.02);
  // přední polovina měchu, uříznutá stejně vysoko jako boky vozů
  const y1 = y + BOK_H;
  latka(g, PLACHTA, () => {
    for (const [a, b, ven] of zahyby(x0 + 0.04, x1 - 0.04, 13)) {
      const z = S + hz + (ven ? 0.15 : 0.02),
        c = MECH(ven);
      pn(g, [a, y - 0.16, z], [b, y - 0.16, z], [b, y1, z], [a, y1, z], 1, 3, c);
      if (ven) q4(g, [b, y - 0.16, z], [b, y - 0.16, z - 0.13], [b, y1, z - 0.13], [b, y1, z], '#100f0e');
      q4(g, [a, y1, z], [b, y1, z], [b, y1, S + hz - 0.05], [a, y1, S + hz - 0.05], ven ? '#4a453c' : '#24211d');
    }
  });
  for (const X of [x0 + 0.05, x1 - 0.05]) lat(g, [X, y - 0.2, S + hz + 0.1, X, y1 + 0.02, S + hz + 0.1], 0.08, 0.16, '#34332e', { up: [1, 0, 0] });
}
/** Schůdky, po kterých se nastupuje: rýhované stupně mezi bočnicemi a madla. x0–x1, z = hrana podlahy. */
export function schodyUvnitr(g: GB, x0: number, x1: number, y: number, z: number, CK: CF) {
  dil(g, (x0 + x1) / 2, y - 0.36, z - 0.02, x1 - x0, 0.34, 0.12, CK, { rovny: true });
  const a = x0 + 0.22,
    b = x1 - 0.22;
  for (const x of [a, b]) {
    // bočnice šikmo dolů a madlo nahoru
    lat(g, [x, y - 0.1, z + 0.06, x, y - 0.98, z + 0.62], 0.04, 0.2, CK, { up: [0, 1, 0] });
    tyc(g, [x, y - 0.5, z + 0.36, x, y + 0.42, z + 0.3, x, y + 0.86, z + 0.06, x, y + 0.86, z - 0.12], 0.024, '#77705f', { seg: 6, e: KOV * 0.5 });
  }
  for (let i = 0; i < 3; i++) {
    const Y = y - 0.3 - i * 0.29,
      zz = z + 0.2 + i * 0.185;
    dil(g, (a + b) / 2, Y - 0.03, zz, b - a, 0.04, 0.26, RYHY, { rovny: true });
    ryhovany(g, a, b, zz - 0.13, zz + 0.13, Y + 0.012, 0.15);
    if (i < 2) zavej(g, a + 0.05, a + (b - a) * 0.42, zz - 0.12, zz + 0.1, Y + 0.01, 0.06, i + 3);
  }
}
export interface LampaP {
  x: number;
  y: number;
  z: number;
  color: number;
  int: number;
  dist: number;
  flicker?: number;
}
/** Žárovka v kleci na zadní stěně. */
function klec(g: GB, x: number, y: number, z: number, sviti: boolean) {
  const [c, e] = zar('#ffb765', 1.5);
  dil(g, x, y + 0.12, z, 0.16, 0.06, 0.14, '#33322d', { b: 0.015 });
  dil(g, x, y, z + 0.02, 0.08, 0.12, 0.08, sviti ? c : '#6f6a58', { b: 0.03, ao: 0, e: sviti ? e : 0 });
  for (const k of [-0.06, 0, 0.06]) lat(g, [x + k, y - 0.03, z + 0.075, x + k, y + 0.13, z + 0.075], 0.01, 0.01, '#2b2a26', { cap: false });
  lat(g, [x - 0.07, y + 0.03, z + 0.075, x + 0.07, y + 0.03, z + 0.075], 0.01, 0.01, '#2b2a26', { cap: false });
}
/** Stěna krytého přechodu zevnitř: měch v záhybech, na okrajích ocelový rám a podél něj madlo. Z očí je stejná i vpředu. */
export function mechUvnitr(zed: GB, x0: number, x1: number, z0: number, y: number) {
  const m = (x0 + x1) / 2;
  const H = 2.3;
  latka(zed, PLACHTA, () => {
    for (const [a, b, ven] of zahyby(x0 + 0.1, x1 - 0.1, 13)) {
      // zevnitř vystupují záhyby, které jsou venku zapadlé
      const z = z0 + (ven ? 0.03 : 0.16),
        c = MECH(!ven),
        T = (p: V3): C3 =>
          mx(
            typeof c === 'function' ? c(p, 0, 0) : [0.1, 0.1, 0.1],
            '#7d8b96',
            zima() ? 0.35 * Math.max(0, 1 - (p[1] - y) / 0.5) * nz(p[0] * 6, p[1] * 6, 2) : 0
          );
      pn(zed, [a, y, z], [b, y, z], [b, y + H, z], [a, y + H, z], 1, 6, T);
      if (!ven) q4(zed, [b, y, z], [b, y, z - 0.13], [b, y + H, z - 0.13], [b, y + H, z], '#0e0d0c');
    }
  });
  for (const X of [x0 + 0.05, x1 - 0.05])
    lat(zed, [X, y, z0 + 0.12, X, y + H + 0.06, z0 + 0.12], 0.1, 0.12, '#3a3933', { cap: false, up: [1, 0, 0] });
  lat(zed, [x0, y + H + 0.05, z0 + 0.12, x1, y + H + 0.05, z0 + 0.12], 0.1, 0.1, '#3a3933');
  // madlo podél měchu
  had(zed, [x0 + 0.12, y + 1.05, z0 + 0.3, m, y + 0.99, z0 + 0.32, x1 - 0.12, y + 1.05, z0 + 0.3], 8, 0.02, '#8a7f66', { seg: 5 });
}
/** Krytý přechod zevnitř: dva rýhované plechy přes sebe, měch a žárovka. Souřadnice patra: x0, zadní stěna z0, šířka w. g = podlaha, zed = zadní stěna. */
export function prechodUvnitr(g: GB, zed: GB, x0: number, delka: number, z0: number, w: number, y: number, k: number, otevreny = false): LampaP {
  const x1 = x0 + delka,
    m = (x0 + x1) / 2,
    z1 = z0 + w;
  // pod plechy je tma, škvírou po stranách táhne
  q4(g, [x0, y - 0.05, z1], [x1, y - 0.05, z1], [x1, y - 0.05, z0], [x0, y - 0.05, z0], '#0b0a09');
  ryhovany(g, x0, m + 0.18, z0 + 0.2, z1 - 0.16, y + 0.004);
  ryhovany(g, m - 0.1, x1, z0 + 0.24, z1 - 0.2, y + 0.024);
  lat(g, [m - 0.1, y + 0.018, z0 + 0.24, m - 0.1, y + 0.018, z1 - 0.2], 0.02, 0.022, '#8a8372', { e: KOV * 0.7 });
  // panty u obou vozů
  for (const X of [x0 + 0.05, x1 - 0.05]) tyc(g, [X, y + 0.03, z0 + 0.22, X, y + 0.03, z1 - 0.18], 0.026, '#5d584c', { seg: 6, e: KOV * 0.5 });
  zavej(g, x0 + 0.1, x1 - 0.12, z0 + 0.17, z0 + 0.62, y + 0.02, 0.13, k * 3 + 1);
  zavej(g, x0 + 0.5, x1 - 0.3, z1 - 0.42, z1 - 0.12, y + 0.02, 0.07, k * 3 + 2);
  if (otevreny) {
    // pod širým nebem: vzadu jen řetězy, svítí sem lampa ze sousedního vozu
    retezy(zed, x0, x1, y, z0 + 0.14);
    return { x: m, y: y + 1.6, z: z0 + 0.8, color: 0xffa858, int: 1.1, dist: 3.4, flicker: 0.12 };
  }
  mechUvnitr(zed, x0, x1, z0, y);
  klec(zed, m, y + 1.92, z0 + 0.22, true);
  return { x: m, y: y + 1.8, z: z0 + 0.6, color: 0xffa858, int: 2.6, dist: 4.2, flicker: 0.12 };
}
/** Otevřená plošina za strojem: tudy se nastupuje. Zábradlí je vzadu a u stroje, vpředu jsou schůdky. */
export function plosinaUvnitr(g: GB, zed: GB, x0: number, delka: number, z0: number, d: number, y: number): LampaP {
  const x1 = x0 + delka,
    z1 = z0 + d,
    T = '#4c493f';
  ryhovany(g, x0, x1, z0 + 0.04, z1 + 0.04, y + 0.004, 0.19);
  for (const z of [z0 + 0.03, z1 + 0.03]) lat(g, [x0, y, z, x1, y, z], 0.07, 0.06, '#35332c');
  lat(g, [x0 + 0.02, y, z0, x0 + 0.02, y, z1], 0.06, 0.07, '#35332c');
  zavej(g, x0 + 0.08, x1 - 0.1, z0 + 0.08, z0 + 0.95, y, 0.17, 7);
  zavej(g, x0 + 0.08, x0 + 0.72, z1 - 1.15, z1 - 0.1, y, 0.12, 9);
  const sloup = (x: number, z: number, h: number) => lat(zed, [x, y, z, x, y + h, z], 0.05, 0.05, T, { cap: false });
  // rohové sloupky nesou stříšku, mezi nimi zábradlí
  sloup(x0 + 0.08, z0 + 0.08, 2.34);
  sloup(x0 + 0.08, z1 - 0.08, 1.0);
  for (const z of [z0 + 1.3, z0 + d - 1.3]) sloup(x0 + 0.08, z, 0.98);
  sloup(x0 + delka / 2, z0 + 0.08, 0.98);
  for (const h of [0.52, 0.98]) {
    lat(zed, [x0 + 0.08, y + h, z0 + 0.08, x0 + 0.08, y + h, z0 + 1.3], 0.035, 0.035, T, { cap: false });
    lat(zed, [x0 + 0.08, y + h, z0 + d - 1.3, x0 + 0.08, y + h, z1 - 0.08], 0.035, 0.035, T, { cap: false });
    lat(zed, [x0 + 0.08, y + h, z0 + 0.08, x1, y + h, z0 + 0.08], 0.035, 0.035, T, { cap: false });
    // průchod ke stroji zavírá řetěz
    had(zed, [x0 + 0.08, y + h, z0 + 1.3, x0 + 0.08, y + h - 0.13, z0 + d / 2, x0 + 0.08, y + h, z0 + d - 1.3], 8, 0.014, '#6d6552', { seg: 4 });
  }
  lat(zed, [x0 + 0.02, y + 2.36, z0 + 0.08, x1, y + 2.36, z0 + 0.08], 0.08, 0.09, '#35332c');
  klec(zed, x0 + 0.2, y + 2.02, z0 + 0.16, true);
  // lopata na sníh a koště opřené v koutě
  tyc(zed, [x1 - 0.34, y + 0.02, z0 + 0.42, x1 - 0.2, y + 1.32, z0 + 0.16], 0.02, '#7d6340', { seg: 5 });
  dil(zed, x1 - 0.36, y + 0.01, z0 + 0.45, 0.3, 0.32, 0.025, '#5c5a50', { rovny: true, e: KOV * 0.5, rx: -0.18 });
  tyc(zed, [x1 - 0.78, y + 0.04, z0 + 0.36, x1 - 0.7, y + 1.24, z0 + 0.15], 0.018, '#7d6340', { seg: 5 });
  dil(zed, x1 - 0.79, y + 0.02, z0 + 0.38, 0.2, 0.24, 0.1, '#8a7040', { b: 0.03 });
  return { x: x0 + 0.5, y: y + 1.9, z: z0 + 0.7, color: 0xffb060, int: 3, dist: 5, flicker: 0.1 };
}
/** Lak a nátěr vozu `i`, jak je vidět zepředu: stejné barvy jako zvenku. */
export function latkyVozu(up: string[], id: string, i: number, y: number) {
  const D = DRUHY_VOZU[id] || DRUHY_VOZU.nakladni,
    q = stav(rng(i * 31 + 7), { on: true, st: 62, up }),
    x = zacatek(i),
    N = natV(up, i, D.b[0], '#8f8669', D.b[1], D.v),
    CK = lak('#2f302c', q, { bl: 0, f: 1.3, k: 0.9, s: i + 2 });
  return { D, q, c: lakN(N, q, { f: x, s: 3 + i, y: [y - 1.1, y + 1.4] }), Z: typeof N.z === 'string' ? hx(N.z) : (N.z as C3), CK };
}
/** Otevřený vůz: žádná stěna, jen nízké bočnice, na kterých se dá opřít o krajinu. Cisterna má místo nich zábradlí. */
function bokOtevreny(
  g: GB,
  id: string,
  x0: number,
  y: number,
  z0: number,
  z1: number,
  c: (p: V3) => C3,
  CK: CF,
  up: string[],
  q: ReturnType<typeof stav>
): LampaP {
  const x1 = x0 + VAG_L,
    op = stupen(up, 'opan'),
    z = z0 + 0.05;
  if (id === 'cisterna') {
    const T = '#4c493f';
    for (let i = 0; i <= 6; i++)
      lat(g, [lp(x0 + 0.06, x1 - 0.06, i / 6), y, z, lp(x0 + 0.06, x1 - 0.06, i / 6), y + 1.02, z], 0.05, 0.05, T, { cap: false });
    for (const h of [0.52, 1.02]) {
      lat(g, [x0 + 0.06, y + h, z, x1 - 0.06, y + h, z], 0.035, 0.035, T, { cap: false });
      for (const x of [x0 + 0.06, x1 - 0.06])
        for (const [a, b] of [
          [z0 + 0.06, z0 + 0.98],
          [z1 - 0.98, z1 - 0.06]
        ])
          lat(g, [x, y + h, a, x, y + h, b], 0.035, 0.035, T, { cap: false });
    }
  } else {
    // sklopné bočnice zevnitř: prkna, svislé výztuhy a petlice; s pancířem jsou z plátů a vyšší
    const H = op > 1 ? 0.94 : op ? 0.74 : 0.54;
    for (let i = 0; i < 6; i++) {
      const a = lp(x0, x1, i / 6) + 0.03,
        b = lp(x0, x1, (i + 1) / 6) - 0.03;
      if (op) pancir(g, [a, y, z, b, y, z, b, y + H, z, a, y + H, z], q, { ny: 4, c, t: 0.04 });
      else
        for (let j = 0; j < 3; j++)
          dil(g, (a + b) / 2, y + 0.02 + j * 0.175, z, b - a, 0.16, 0.05, p => dk(c([p[0], p[1] + j * 3, p[2]]), 0.82 + 0.3 * nz(i * 3 + j, 7)), {
            b: 0.008
          });
      lat(g, [a, y, z + 0.045, a, y + H + 0.03, z + 0.045], 0.05, 0.05, CK, { cap: false, up: [1, 0, 0] });
      dil(g, b - 0.12, y + H - 0.16, z + 0.05, 0.05, 0.14, 0.04, '#6c6a61', { rovny: true, e: KOV });
    }
    lat(g, [x0 + 0.03, y + H + 0.02, z, x1 - 0.03, y + H + 0.02, z], 0.05, 0.08, '#3a3933', { cap: false });
    // čela jsou jen vedle průchodu
    for (const x of [x0 + 0.05, x1 - 0.05])
      for (const Z of [z0 + 0.5, z1 - 0.5]) {
        dil(g, x, y, Z, 0.05, H, 0.96, p => dk(c([p[2], p[1], p[0]]), 0.8), { b: 0.01 });
        lat(g, [x, y + H + 0.02, Z - 0.5, x, y + H + 0.02, Z + 0.5], 0.05, 0.08, '#3a3933', { cap: false });
      }
  }
  zavej(g, x0 + 0.2, x1 - 0.2, z0 + 0.1, z0 + 0.7, y, 0.16, 11);
  // budka na konci vozu: záda, boky a stříška; dopředu je otevřená, ať je vidět, co v ní je
  const B = BUDKA[id];
  if (B) {
    const [a, b] = [x0 + B[0], x0 + B[1]],
      d = z0 + 0.98,
      H = 2.12;
    for (let x = a; x < b - 0.01; x += 0.25)
      dil(g, x + 0.125, y, z0 + 0.1, 0.24, H, 0.04, p => dk(c([p[0], p[1], p[2]]), 0.7 + 0.35 * nz(x * 4, 5)), { rovny: true });
    for (const X of [a + 0.02, b - 0.02])
      for (let k = 0; k < 3; k++)
        dil(g, X, y, z0 + 0.22 + k * 0.25, 0.04, H, 0.24, p => dk(c([p[2], p[1], p[0]]), 0.72 + 0.2 * nz(k, X)), { rovny: true });
    for (const X of [a + 0.04, b - 0.04]) lat(g, [X, y, d, X, y + H + 0.04, d], 0.07, 0.07, CK, { cap: false });
    g.push()
      .t((a + b) / 2, y + H + 0.06, z0 + 0.5)
      .rx(0.09);
    dil(g, 0, 0, 0, b - a + 0.16, 0.05, 0.94, '#2c2d2a', { b: 0.015 });
    g.pop();
    zavej(g, a, b, z0 + 0.1, z0 + 0.8, y + H + 0.1, 0.14, 13);
    klec(g, (a + b) / 2, y + H - 0.24, z0 + 0.3, true);
    return { x: (a + b) / 2, y: y + 1.85, z: z0 + 0.6, color: 0xffb060, int: 6, dist: 6.5, flicker: 0.06 };
  }
  // jinde svítí klec na sloupku
  tyc(g, [x1 - 0.3, y, z0 + 0.2, x1 - 0.3, y + 2.2, z0 + 0.2], 0.035, '#3a3933', { seg: 6 });
  klec(g, x1 - 0.3, y + 2.02, z0 + 0.32, true);
  return { x: x1 - 0.4, y: y + 1.9, z: z0 + 0.7, color: 0xffb060, int: 6, dist: 7, flicker: 0.06 };
}
/** Kde na otevřeném voze stojí budka obsluhy, v metrech od jeho začátku. */
const BUDKA: Record<string, [number, number]> = { svetlomet: [9, 12], jerabovy: [10, 12] };
/** Plášť celé soupravy pro patro: boky a čela všech vozů, přechody i plošina. `kam(x, z)` = díly místnosti, ve které to místo je. */
export function plastVlaku(g: GB, kam: (x: number, z: number) => { g: GB; w: GB }, vag: string[], up: string[], ox: number, oz: number, y: number) {
  const S: (LampaP & { mx: number; mz: number })[] = [],
    z1 = oz + VAG_D,
    P = kam(ox, oz);
  S.push({ ...plosinaUvnitr(P.g, P.g, ox, MUSTEK, oz, VAG_D, y), mx: ox, mz: oz });
  vag.forEach((id, i) => {
    const x = ox + zacatek(i),
      { D, q, c, Z, CK } = latkyVozu(up, id, i, y),
      posledni = i === vag.length - 1;
    if (OTEVRENE.has(VAG[id]?.r)) {
      const O = kam(x + 1, oz);
      S.push({ ...bokOtevreny(O.g, id, x, y, oz, z1, p => c(p), CK, up, q), mx: x + 1, mz: oz });
      O.g.push().t(x, y, oz);
      strojUvnitr(O.g, rng(i * 17 + 5), id, q, { on: true, up, i, f: zacatek(i) });
      O.g.pop();
    }
    bokUvnitr(g, D.s, x, y, z1 + (stupen(up, 'opan') > 1 ? 0.13 : 0.08), c, Z, CK);
    if (posledni) return celoUvnitr(g, x + VAG_L + 0.06, y, oz, z1 + 0.06, c, CK);
    // vedle přechodu je vidět čelo vozu, za ním měch
    celoUvnitr(g, x + VAG_L + 0.06, y, oz, oz + 1, c, CK);
    celoUvnitr(g, x + VAG_L + 0.06, y, z1 - 1, z1 + 0.06, c, CK);
    const M = kam(x + VAG_L, oz + 1);
    S.push({ ...prechodUvnitr(M.g, M.g, x + VAG_L, MUSTEK, oz + 1, VAG_D - 2, y, i, bezMechu(id, vag[i + 1])), mx: x + VAG_L, mz: oz + 1 });
  });
  return S;
}
/** Konec rámu s nárazníky a spřáhlem: před plošinou a za posledním vozem. dir = kam kouká, w = kam až sahají nárazníky. */
export function konecRamu(g: GB, x: number, y: number, S: number, dir: number, w: number, HZ: number) {
  dil(g, x + dir * 0.03, y - 0.5, S, 0.14, 0.44, HZ * 1.9, LITINA, { b: 0.02 });
  for (const k of [-1, 1]) {
    const Z = S + k * 1.1,
      rz = (R: number, a: number, b: number) =>
        g.at(
          x + dir * ((a + b) / 2),
          y - 0.3,
          Z,
          g => (g.rz(PI / 2), g.t(0, -(b - a) / 2, 0), g.cyl(R, R, b - a, '#2b2926', { seg: 12, e: KOV * 0.25 }))
        );
    rz(0.15, 0.08, 0.12);
    rz(0.12, 0.12, w * 0.55);
    rz(0.085, w * 0.55, w - 0.08);
    rz(0.25, w - 0.08, w);
  }
  g.push().t(0, 0, S);
  hlava(g, x + dir * w, y - 0.36, dir, w - 0.14);
  g.pop();
}
