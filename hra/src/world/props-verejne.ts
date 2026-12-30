// Věci, podle kterých se pozná, čemu která místnost veřejné budovy sloužila: žebřiny, telefonní ústředna, maskérský stolek…
// Počátek = střed půdorysu na podlaze, záda k −Z (zeď), čelo k +Z.
import type { GB } from '../render/geo';
import { PI, TAU, dk, disc, lp, nz, patch, q4, type V3 } from './props-street';
import { napis, rot, slovnik, zar, zatek, type Kresli, type Svetlo } from './dominanty';
import { B2, KOV, dil, lat, tyc } from './auta-dily';
import { fosna, kontr, lahev, ob } from './props-vnitrek';
import { FURN } from './props-furniture';
export const DEF_VEREJNE = slovnik({
  zebriny: { w: 3, d: 1, h: 2.5, solid: false, cs: 'Žebřiny' },
  kos_basket: { w: 2, d: 1, h: 2.7, solid: false, cs: 'Koš' },
  vitrina: { w: 2, d: 1, h: 1.7, solid: true, cs: 'Vitrína' },
  rysovaci_prkno: { w: 2, d: 1, h: 1.6, solid: true, cs: 'Rýsovací prkno' },
  zrcadlo_herec: { w: 2, d: 1, h: 1.7, solid: true, cs: 'Maskérský stolek' },
  spojovatelka: { w: 3, d: 1, h: 1.9, solid: true, cs: 'Telefonní ústředna' },
  lis_tisk: { w: 2, d: 1, h: 1.6, solid: true, cs: 'Tiskařský lis' },
  klice_vratny: { w: 2, d: 1, h: 2, solid: false, cs: 'Tabule s klíči' },
  platno: { w: 6, d: 1, h: 2.7, solid: false, cs: 'Plátno' },
  tv_vchod: { w: 1, d: 1, h: 2.1, solid: false, cs: 'Televize pro vchod' },
  vytah: { w: 1, d: 1, h: 2.3, solid: false, cs: 'Výtah' }
});
/** Kde na plátně končí rám a začíná obraz. */
export const PLATNO = { w: 5.3, h: 2.02, y: 0.6 };
type K = keyof typeof DEF_VEREJNE;
/** Visí na zdi: skříň ani jiná vysoká věc před ně nesmí. */
export const NA_ZDI_VEREJNE: K[] = ['zebriny', 'kos_basket', 'klice_vratny', 'platno', 'tv_vchod', 'vytah'];
export const SVETLA_VEREJNE: Partial<Record<K, Svetlo>> = {
  vytah: { color: 0xffc070, int: 0.8, dist: 3, y: 1.7, z: 0.5 },
  tv_vchod: { color: 0x8fc7ff, int: 3.4, dist: 6.5, y: 1.65, z: 0.55, flicker: 0.6 },
  vitrina: { color: 0xffdca0, int: 1.3, dist: 3.2, y: 1.4, z: 0.5 },
  rysovaci_prkno: { color: 0xffe0a8, int: 1.8, dist: 4, y: 1.7, z: 0.4 },
  zrcadlo_herec: { color: 0xffc880, int: 2.4, dist: 4.5, y: 1.3, z: 0.5 },
  spojovatelka: { color: 0xffb870, int: 1.4, dist: 4, y: 1.2, z: 0.6 }
};
const D1 = '#8a5c34',
  D2 = '#6a4326',
  MOS = '#b08a3c';
export const VEREJNE: Record<K, Kresli> = {
  vytah(g, r, o) {
    const jede = !!o.on,
      s = r.f(0, 40),
      Z = -0.47,
      RAM = '#4c4a44',
      KR = zatek('#7d4a34', { s, k: 0.5, f: 0.8 });
    // ocelový rám, dvě plechová křídla a v každém úzké okénko
    for (const x of [-0.47, 0.47]) dil(g, x, 0, Z, 0.07, 2.12, 0.12, RAM, { rovny: true, e: KOV });
    dil(g, 0, 2.08, Z, 1.01, 0.09, 0.12, RAM, { rovny: true, e: KOV });
    for (const x of [-1, 1]) {
      const sp = !jede && x > 0 ? 0.05 : 0;
      dil(g, x * 0.218 + sp, 0.02, Z + 0.005, 0.425, 2.05, 0.05, KR, { b: 0.008, e: KOV });
      ob(g, x * 0.218 + sp - 0.055, 1.18, x * 0.218 + sp + 0.055, 1.78, Z + 0.034, jede ? '#ffd48a' : '#14130f', jede ? 1.5 : 0);
      for (const y of [1.33, 1.48, 1.63]) tyc(g, [x * 0.218 + sp - 0.06, y, Z + 0.04, x * 0.218 + sp + 0.06, y, Z + 0.04], 0.006, RAM, { seg: 4 });
      // nakopnutý spodek
      ob(g, x * 0.218 + sp - 0.19, 0.05, x * 0.218 + sp + 0.19, 0.3, Z + 0.033, '#5a5852');
    }
    // spára, madlo a nad dveřmi číslo patra
    ob(g, -0.008, 0.03, jede ? 0.008 : 0.06, 2.06, Z + 0.036, '#0d0c0a');
    tyc(g, [-0.05, 0.95, Z + 0.06, -0.05, 1.12, Z + 0.06], 0.012, '#a89a70', { seg: 5, e: KOV });
    dil(g, 0, 2.18, Z + 0.02, 0.34, 0.13, 0.05, '#1b1a17', { rovny: true });
    if (jede) for (const x of [-0.08, 0, 0.08]) ob(g, x - 0.02, 2.215, x + 0.02, 2.275, Z + 0.05, x ? '#5a3a18' : '#ff9a3a', x ? 0 : 2.2);
    if (!jede) {
      // cedule na provázku, kterou tu někdo pověsil dávno před válkou
      g.push()
        .t(0.02, 1.02, Z + 0.075)
        .rz(r.f(-0.16, 0.16));
      ob(g, -0.2, -0.11, 0.2, 0.11, 0, '#cfc6a8');
      g.t(0, -0.02, 0.006);
      g.at(0, 0.035, 0, g => napis(g, 'НЕ', 0.055, '#7a2018', { t: 0.011, gap: 1.35 }));
      g.at(0, -0.045, 0, g => napis(g, 'РАБОТАЕТ', 0.045, '#7a2018', { t: 0.009, gap: 1.25 }));
      g.pop();
    }
  },
  tv_vchod(g, r, o) {
    const s = r.f(0, 40),
      F = fosna(D1, s, 0, 0.3);
    // police na dvou konzolách, dečka, na ní přijímač a drát do zásuvky
    dil(g, 0, 1.2, -0.22, 0.96, 0.05, 0.52, F, { b: 0.012 });
    for (const x of [-0.36, 0.36]) {
      dil(g, x, 0.92, -0.46, 0.05, 0.28, 0.04, D2, { rovny: true });
      tyc(g, [x, 0.95, -0.44, x, 1.19, -0.04], 0.016, KOV, { seg: 5 });
    }
    ob(g, -0.34, 1.12, 0.34, 1.2, 0.045, '#d8cfb8');
    g.push().t(0, 0.8, -0.06).s(0.9);
    FURN.televize(g, r, { ...o, broken: false });
    g.pop();
    tyc(g, [0.3, 1.25, -0.44, 0.42, 0.35, -0.47], 0.008, '#1a1613', { seg: 4 });
    dil(g, 0.42, 0.28, -0.47, 0.1, 0.1, 0.03, '#d8d2c0', { rovny: true });
  },
  zebriny(g, r, o) {
    const s = r.f(0, 40),
      F = fosna('#a8794a', s, 1, 0.3),
      P = fosna('#c09058', s + 3, 0, 0.35);
    // čtyři stojky a příčky, z nichž pár chybí
    for (const x of [-1.45, -0.5, 0.5, 1.45]) dil(g, x, 0.02, -0.4, 0.06, 2.44, 0.14, F, { b: 0.012 });
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 13; i++) {
        if (r.ch(o.broken ? 0.4 : 0.06)) continue;
        const y = 0.16 + i * 0.175 + (i > 11 ? 0.06 : 0),
          x = -0.975 + k * 0.975,
          sk = r.ch(0.05) ? 0.12 : 0;
        tyc(g, [x - 0.45, y, -0.33, x + 0.45, y - sk, -0.33 + sk], 0.018, P, { seg: 5 });
      }
  },
  platno(g, r, o) {
    const s = r.f(0, 40),
      D = fosna('#3a2a20', s, 0, 0.3),
      cip = o.broken || r.ch(0.4);
    // rám, plátno napnuté na skobách a po stranách sametové závěsy
    for (const y of [PLATNO.y - 0.06, PLATNO.y + PLATNO.h + 0.06]) dil(g, 0, y - 0.04, -0.4, PLATNO.w + 0.2, 0.08, 0.07, D, { b: 0.012 });
    for (const x of [-PLATNO.w / 2 - 0.06, PLATNO.w / 2 + 0.06]) dil(g, x, PLATNO.y - 0.08, -0.4, 0.08, PLATNO.h + 0.16, 0.07, D, { b: 0.012 });
    patch(
      g,
      24,
      10,
      (u, v) => {
        // utržený cíp se překlápí dolů
        const k = cip ? Math.max(0, u + v - 1.82) * 2.6 : 0;
        return [(u - 0.5) * PLATNO.w, PLATNO.y + v * PLATNO.h - k * 0.5, -0.36 + k * 0.22 + 0.006 * Math.sin(u * 40 + s) * Math.sin(v * PI)];
      },
      (p, u, v) => dk('#cfc8b4', 0.86 + 0.16 * nz(p[0] * 1.4 + s, p[1] * 1.8) - (v < 0.06 || u < 0.02 || u > 0.98 ? 0.16 : 0))
    );
    for (const S of [-1, 1])
      patch(
        g,
        12,
        4,
        (u, v) => [S * (PLATNO.w / 2 + 0.02 + u * 0.24), 0.28 + v * 2.42, -0.33 + (Math.round(u * 12) % 2 ? 0.035 : -0.02) * (1.2 - v * 0.6)],
        (p, u, v) => dk('#7c1f24', (Math.round(u * 12) % 2 ? 1.15 : 0.62) * lp(0.8, 1.05, v)),
        { flat: true }
      );
  },
  kos_basket(g, r, o) {
    // deska na dvou vzpěrách, obroučka a zbytek síťky
    for (const x of [-0.45, 0.45]) tyc(g, [x, 2.0, -0.48, x, 2.18, -0.2], 0.022, '#5a5e5c', { seg: 5, e: KOV });
    dil(g, 0, 1.85, -0.18, 1.5, 0.82, 0.04, dk('#cfc6ac', 0.95), { b: 0.01 });
    ob(g, -0.72, 1.88, 0.72, 2.64, -0.155, '#d8d0b8');
    for (const [x0, y0, x1, y1] of [
      [-0.28, 1.98, 0.28, 2.02],
      [-0.28, 2.34, 0.28, 2.38],
      [-0.28, 2.02, -0.24, 2.34],
      [0.24, 2.02, 0.28, 2.34]
    ])
      ob(g, x0, y0, x1, y1, -0.15, '#7a2c22');
    g.push().t(0, 1.96, 0.08);
    if (o.broken) g.rx(0.5);
    tyc(g, Array.from({ length: 15 }, (_, i) => [Math.cos((i / 14) * TAU) * 0.2, 0, Math.sin((i / 14) * TAU) * 0.2]).flat(), 0.014, '#b0482a', {
      seg: 5,
      e: KOV * 0.5
    });
    for (let i = 0; i < 10; i++) {
      if (r.ch(0.35)) continue;
      const a = (i / 10) * TAU,
        b = a + 0.3;
      tyc(g, [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2, Math.cos(b) * 0.12, -r.f(0.16, 0.36), Math.sin(b) * 0.12], 0.006, '#c8c0a8', { seg: 3 });
    }
    g.pop();
  },
  vitrina(g, r, o) {
    const s = r.f(0, 40),
      F = fosna(D2, s, 0, 0.3);
    // podstavec, sklo se čtyřmi sloupky a uvnitř tři exponáty na látce
    dil(g, 0, 0, 0, 1.9, 0.78, 0.8, F, { b: 0.02 });
    dil(g, 0, 0.78, 0, 1.96, 0.05, 0.86, fosna(D1, s + 4, 0, 0.35), { b: 0.012 });
    dil(g, 0, 0.83, 0, 1.8, 0.03, 0.7, r.pick(['#6a2430', '#24443c', '#3a3258']), { rovny: true });
    for (const x of [-0.93, 0.93]) for (const z of [-0.38, 0.38]) dil(g, x, 0.83, z, 0.035, 0.75, 0.035, MOS, { rovny: true, e: KOV });
    dil(g, 0, 1.56, 0, 1.92, 0.04, 0.82, F, { b: 0.01 });
    const v = r.shuf([0, 1, 2, 3, 4]).slice(0, 3);
    v.forEach((k, i) => {
      g.push()
        .t(-0.58 + i * 0.58, 0.86, r.f(-0.08, 0.08))
        .ry(r.f(-0.3, 0.3));
      if (k === 0) rot(g, B2([0.13, 0, 0.15, 0.05, 0.06, 0.1, 0.05, 0.2, 0.17, 0.42, 0.15, 0.42]), '#c89c44', { seg: 10, e: KOV });
      else if (k === 1) {
        rot(g, B2([0.12, 0, 0.12, 0.05, 0.03, 0.07, 0.03, 0.14]), D1, { seg: 8 });
        rot(g, B2([0, 0.14, 0.12, 0.19, 0.16, 0.3, 0.12, 0.41, 0, 0.46]), (p: V3) => dk('#4a7a8a', lp(0.6, 1.3, nz(p[0] * 9, p[1] * 9))), {
          seg: 12,
          e: -0.4
        });
      } else if (k === 2) {
        dil(g, 0, 0, 0, 0.34, 0.04, 0.24, '#d8ccaa', { rovny: true });
        for (let q = 0; q < 3; q++) disc4(g, -0.1 + q * 0.1, 0.05, 0, 0.038, q === 1 ? '#a8a8a0' : '#c09a48');
      } else if (k === 3) {
        // model lodi
        patch(g, 8, 3, (u, w) => [(u - 0.5) * 0.42, 0.05 + w * 0.09, Math.sin(u * PI) * 0.07 * (w - 0.5) * 2], '#7a4a2c');
        tyc(g, [0, 0.1, 0, 0, 0.4, 0], 0.008, D1, { seg: 4 });
        q4(g, [0, 0.14, 0.004], [0.15, 0.16, 0.004], [0.004, 0.36, 0.004], [0, 0.36, 0.004], '#d8d0b8');
      } else {
        dil(g, 0, 0, 0, 0.1, 0.3, 0.1, '#8a8478', { b: 0.02 });
        rot(g, B2([0.05, 0.3, 0.1, 0.36, 0.1, 0.46, 0, 0.53]), '#b8b0a0', { seg: 9 });
      }
      g.pop();
    });
    if (o.broken)
      for (let i = 0; i < 7; i++)
        (g
          .push()
          .t(r.f(-0.8, 0.8), 0.875, r.f(-0.3, 0.3))
          .rx(-PI / 2),
          disc(g, r.f(0.02, 0.06), '#9fbab8', { seg: 3, e: -0.9 }),
          g.pop());
    else
      for (const z of [0.39])
        q4(g, [-0.9, 0.85, z], [-0.62, 0.85, z], [-0.36, 1.55, z], [-0.52, 1.55, z], dk('#8fb0b0', 0.55), undefined, undefined, undefined, -1);
    if (o.on) {
      const [k, e] = zar('#ffe0a0', 0.9);
      dil(g, 0, 1.535, 0, 1.5, 0.02, 0.05, k, { rovny: true, e });
    }
  },
  rysovaci_prkno(g, r, o) {
    const s = r.f(0, 40),
      F = fosna(D1, s, 0, 0.3);
    // litinové nohy, skloněná deska s výkresem, příložník a lampa na rameni
    for (const x of [-0.6, 0.6]) {
      dil(g, x, 0, 0, 0.09, 0.05, 0.72, '#33352f', { b: 0.012, e: KOV * 0.4 });
      tyc(g, [x, 0.05, 0, x, 0.86, -0.04], 0.03, '#3c3e38', { seg: 6, e: KOV * 0.4 });
    }
    tyc(g, [-0.6, 0.3, 0, 0.6, 0.3, 0], 0.018, '#3c3e38', { seg: 5, e: KOV * 0.4 });
    g.push()
      .t(0, 1.0, 0)
      .rx(0.95 - PI / 2 + 0.35);
    dil(g, 0, -0.5, -0.02, 1.7, 1.0, 0.045, F, { b: 0.012 });
    const modrak = r.ch(0.5),
      P = modrak ? '#2a4f7a' : '#d4cbae',
      L = modrak ? '#a8c0d8' : '#4a4a48';
    ob(g, -0.72, -0.42, 0.72, 0.42, 0.03, P);
    const car = (x0: number, y0: number, x1: number, y1: number) =>
      ob(g, Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1) + 0.008, Math.max(y0, y1) + 0.008, 0.034, L);
    car(-0.55, -0.25, 0.3, -0.25);
    car(-0.55, 0.2, 0.3, 0.2);
    for (let i = 0; i < 5; i++) car(-0.55 + i * 0.21, -0.25, -0.55 + i * 0.21, 0.2);
    car(-0.55, 0.0, 0.3, 0.0);
    for (let i = 0; i < 4; i++) car(0.42, -0.3 + i * 0.06, 0.66, -0.3 + i * 0.06);
    dil(g, 0, -0.32, 0.035, 1.6, 0.05, 0.015, '#b8904a', { rovny: true });
    if (r.ch(0.6)) q4(g, [0.3, 0.05, 0.04], [0.6, 0.05, 0.04], [0.3, 0.3, 0.04], [0.3, 0.3, 0.04], '#b0a060', undefined, undefined, undefined, -0.4);
    g.pop();
    tyc(g, [0.78, 0.95, -0.25, 0.82, 1.55, -0.3, 0.42, 1.72, 0.02], 0.014, '#4a4c46', { seg: 5, e: KOV });
    g.push().t(0.42, 1.66, 0.03);
    rot(g, B2([0.11, -0.05, 0.05, 0.06, 0, 0.08]), '#3f5a48', { seg: 10 });
    if (o.on) {
      const [k, e] = zar('#ffe4ac', 1);
      rot(g, B2([0, -0.045, 0.09, -0.045]), k, { seg: 8, e });
    }
    g.pop();
  },
  zrcadlo_herec(g, r, o) {
    const s = r.f(0, 40),
      F = fosna('#7a4a34', s, 0, 0.35);
    dil(g, 0, 0.72, 0, 1.8, 0.05, 0.7, F, { b: 0.014 });
    for (const x of [-0.65, 0.65]) {
      dil(g, x, 0, 0, 0.42, 0.72, 0.6, fosna(D2, s + x, 1, 0.25), { b: 0.014 });
      for (const y of [0.12, 0.42])
        (ob(g, x - 0.17, y, x + 0.17, y + 0.22, 0.305, '#80523a'), dil(g, x, y + 0.1, 0.31, 0.06, 0.02, 0.02, MOS, { rovny: true, e: KOV }));
    }
    // zrcadlo v rámu, kolem žárovky: pár jich ještě drží
    dil(g, 0, 0.8, -0.36, 1.5, 0.86, 0.05, F, { b: 0.014 });
    ob(g, -0.62, 0.88, 0.62, 1.58, -0.33, o.broken ? '#3c4a4c' : '#7c9294', o.on ? 0.05 : -0.8);
    q4(g, [-0.5, 0.88, -0.325], [-0.3, 0.88, -0.325], [0.12, 1.58, -0.325], [-0.08, 1.58, -0.325], '#a8bcbc', undefined, undefined, undefined, -0.8);
    const [k, e] = zar('#ffd890', 1.1);
    for (let i = 0; i < 5; i++)
      for (const x of [-0.69, 0.69]) {
        const zije = !!o.on && !r.ch(0.3);
        g.push().t(x, 0.92 + i * 0.16, -0.31);
        rot(g, B2([0, -0.035, 0.035, 0, 0, 0.035]), zije ? k : '#6a6250', { seg: 6, e: zije ? e : -0.5 });
        g.pop();
      }
    // líčidla, hřeben a hlava na paruku
    for (let i = 0; i < 5; i++)
      dil(g, -0.5 + i * 0.13, 0.77, r.f(0.02, 0.2), 0.05, 0.04, 0.05, r.pick(['#a83a44', '#c08a9a', '#d8c8a0', '#4a3a5a']), { rovny: true });
    lahev(g, 0.2, 0.77, -0.05, 0.16, '#6a3a5a');
    g.push().t(0.58, 0.77, -0.02);
    rot(g, B2([0.07, 0, 0.05, 0.06, 0.05, 0.12, 0.1, 0.18, 0.11, 0.28, 0, 0.37]), '#cbb89c', { seg: 10 });
    rot(g, B2([0.118, 0.2, 0.13, 0.28, 0.08, 0.38, 0, 0.4]), r.pick(['#6a3a1e', '#2a2220', '#a88a4a']), { seg: 9 });
    g.pop();
  },
  spojovatelka(g, r, o) {
    const s = r.f(0, 40),
      F = fosna(D2, s, 1, 0.3),
      on = !!o.on;
    // tři pracoviště: svislé pole se zdířkami, pult s kolíčky a šňůry mezi nimi
    dil(g, 0, 0, -0.2, 2.94, 1.85, 0.44, F, { b: 0.02 });
    dil(g, 0, 0.68, 0.2, 2.94, 0.07, 0.46, fosna(D1, s + 3, 0, 0.35), { b: 0.014 });
    for (const x of [-1.44, -0.48, 0.48, 1.44]) dil(g, x, 0, 0.2, 0.05, 0.68, 0.42, F, { b: 0.01 });
    for (let k = 0; k < 3; k++) {
      const x = -0.96 + k * 0.96;
      ob(g, x - 0.43, 0.84, x + 0.43, 1.72, 0.025, '#24262a');
      for (let j = 0; j < 7; j++)
        for (let i = 0; i < 10; i++) {
          const X = x - 0.38 + i * 0.084,
            Y = 1.0 + j * 0.095;
          ob(g, X - 0.016, Y - 0.016, X + 0.016, Y + 0.016, 0.03, '#8a7a4c', KOV * 0.6);
        }
      for (let i = 0; i < 10; i++)
        kontr(g, x - 0.38 + i * 0.084, 1.66, 0.032, 0.03, 0.03, r.pick(['#ffb060', '#ff6a4a', '#90e0a0']), on && r.ch(0.35));
      for (let i = 0; i < 7; i++) {
        const X = x - 0.3 + i * 0.1;
        dil(g, X, 0.75, 0.22, 0.022, 0.07, 0.022, r.pick(['#a83a30', '#30303a', '#b0a070']), { rovny: true });
        if (r.ch(0.5)) {
          const X1 = x - 0.38 + r.int(0, 9) * 0.084,
            Y1 = 1.0 + r.int(0, 6) * 0.095,
            m = Math.min(0.9, Y1 - 0.12);
          tyc(
            g,
            [X, 0.8, 0.22, lp(X, X1, 0.4), m, 0.3, lp(X, X1, 0.8), lp(m, Y1, 0.6), 0.16, X1, Y1, 0.04],
            0.009,
            r.pick(['#6a2a24', '#2c3a34', '#8a7a4a']),
            { seg: 4 }
          );
        }
      }
    }
    // sluchátka odložená na pultu
    g.push()
      .t(0.1, 0.77, 0.34)
      .ry(0.6)
      .rx(-PI / 2);
    tyc(g, Array.from({ length: 9 }, (_, i) => [Math.cos((i / 8) * PI) * 0.1, Math.sin((i / 8) * PI) * 0.1, 0]).flat(), 0.009, '#2a2a2c', { seg: 4 });
    for (const x of [-0.1, 0.1]) {
      g.push().t(x, 0, 0.012);
      disc(g, 0.036, '#1c1c1e', { seg: 8 });
      g.pop();
    }
    g.pop();
  },
  lis_tisk(g, r) {
    const L = '#2c3430';
    // litinový rám, válec, stůl s vysázenou stránkou a stoh hotových listů
    dil(g, 0, 0, 0, 1.5, 0.1, 0.76, L, { b: 0.03, e: KOV * 0.3 });
    for (const x of [-0.62, 0.62]) {
      dil(g, x, 0.1, 0, 0.12, 0.85, 0.56, L, { b: 0.03, e: KOV * 0.3 });
      dil(g, x, 0.95, -0.1, 0.12, 0.5, 0.26, L, { b: 0.03, e: KOV * 0.3 });
    }
    dil(g, 0, 0.8, 0.06, 1.16, 0.06, 0.66, '#565c56', { b: 0.01, e: KOV * 0.6 });
    ob3(g, -0.5, -0.18, 0.5, 0.32, 0.87, '#8a8a80');
    for (let i = 0; i < 9; i++) for (const x of [-0.46, -0.13, 0.2]) ob3(g, x, -0.15 + i * 0.05, x + 0.26, -0.12 + i * 0.05, 0.874, '#1e1e20');
    g.push()
      .t(-0.56, 1.18, -0.1)
      .rz(-PI / 2);
    rot(g, B2([0, 0, 0.15, 0, 0.15, 1.12, 0, 1.12]), (p: V3) => dk('#3a3c3a', lp(0.7, 1.2, nz(p[1] * 6, p[0] * 6))), { seg: 14, e: KOV * 0.7 });
    g.pop();
    // kolo s klikou
    g.push()
      .t(0.74, 0.95, -0.1)
      .ry(PI / 2);
    tyc(g, Array.from({ length: 17 }, (_, i) => [Math.cos((i / 16) * TAU) * 0.36, Math.sin((i / 16) * TAU) * 0.36, 0]).flat(), 0.026, '#4a504a', {
      seg: 5,
      e: KOV * 0.6
    });
    for (let i = 0; i < 6; i++)
      lat(g, [0, 0, 0, Math.cos((i / 6) * TAU) * 0.35, Math.sin((i / 6) * TAU) * 0.35, 0], 0.03, 0.02, '#4a504a', { e: KOV * 0.5 });
    tyc(g, [0.2, 0.28, 0, 0.2, 0.28, 0.14], 0.02, D1, { seg: 5 });
    g.pop();
    const n = r.int(3, 7);
    for (let i = 0; i < n; i++)
      dil(g, -0.72 + r.f(-0.02, 0.02), i * 0.05, 0.38 + r.f(-0.02, 0.02), 0.34, 0.045, 0.24, dk('#cfc6a8', 0.85 + 0.05 * (i % 3)), { rovny: true });
  },
  klice_vratny(g, r, o) {
    const s = r.f(0, 40);
    dil(g, 0, 1.05, -0.45, 1.7, 0.85, 0.05, fosna(D2, s, 0, 0.35), { b: 0.014 });
    ob(g, -0.79, 1.1, 0.79, 1.84, -0.42, '#3c5044');
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 10; i++) {
        const x = -0.7 + i * 0.156,
          y = 1.76 - j * 0.18;
        dil(g, x, y, -0.41, 0.012, 0.012, 0.03, MOS, { rovny: true, e: KOV });
        ob(g, x - 0.03, y + 0.02, x + 0.03, y + 0.045, -0.415, '#cfc6a8');
        // co visí a co už si někdo odnesl
        if (r.ch(o.broken ? 0.75 : 0.35)) continue;
        tyc(g, [x, y, -0.39, x + r.f(-0.01, 0.01), y - 0.08, -0.39], 0.007, r.ch(0.5) ? '#a89a70' : '#8a8c88', { seg: 4, e: KOV });
        dil(g, x + 0.008, y - 0.095, -0.392, 0.024, 0.022, 0.008, '#a89a70', { rovny: true, e: KOV });
      }
    // knížka návštěv na provázku
    dil(g, 0.55, 0.92, -0.4, 0.3, 0.05, 0.12, '#5a2a28', { rovny: true });
  }
};
/** Kotouček na vodorovné ploše. */
function disc4(g: GB, x: number, y: number, z: number, R: number, c: string) {
  g.push()
    .t(x, y, z)
    .rx(-PI / 2);
  disc(g, R, c, { seg: 10, e: KOV });
  g.pop();
}
/** Obdélník na vodorovné ploše. */
function ob3(g: GB, x0: number, z0: number, x1: number, z1: number, y: number, c: string) {
  q4(g, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c);
}
