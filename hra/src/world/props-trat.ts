// Věci u trati: čekárna, cedule se jménem stanice, světelné návěstidlo a výstražný kříž na přejezdu.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { napis } from './dominanty';
type O = { on?: boolean; broken?: boolean; txt?: string };
export const DEF_TRAT = {
  cekarna: { w: 6, d: 3, h: 3.8, solid: true, cs: 'Čekárna' },
  cedule_stanice: { w: 5, d: 1, h: 3, solid: true, cs: 'Jméno stanice' },
  semafor_trat: { w: 1, d: 1, h: 4.6, solid: true, cs: 'Návěstidlo' },
  kriz_prejezd: { w: 1, d: 1, h: 3.1, solid: true, cs: 'Přejezd' },
  maringotka: { w: 7, d: 3, h: 3.6, solid: true, cs: 'Maringotka' }
};
export const SVETLA_TRAT = {
  cekarna: { color: 0xffbb6a, int: 9, dist: 9, y: 2.2, z: 1.9 },
  semafor_trat: { color: 0xff5a34, int: 1.6, dist: 5, y: 3.7, z: 0.4 },
  maringotka: { color: 0xffb45c, int: 7, dist: 8, y: 2.1, z: 1.9 }
};
const BILA = '#d9d2c0',
  KOV = '#4a5054',
  TMAVA = '#23282b';
const prknaSt = (g: GB, r: Rng, w: number, h: number, c: string, z: number) => {
  // svislá prkna na stěně, každé trochu jiné
  const n = Math.round(w / 0.24);
  for (let i = 0; i < n; i++) g.at(-w / 2 + (i + 0.5) * (w / n), 0, z, g => g.box(w / n - 0.015, h + r.f(-0.03, 0), 0.05, c, { j: 0.16 }));
};
export const TRATNI: Record<string, (g: GB, r: Rng, o: O) => void> = {
  cekarna(g, r, o) {
    const barva = r.pick(['#a5844a', '#5f7a62', '#7d8f97', '#96694a']),
      W = 5.3,
      D = 2.3,
      H = 2.35;
    g.box(W + 0.5, 0.22, D + 0.5, '#7f7a70', { j: 0.08 });
    g.at(0, 0.22, -0.1, g => {
      g.box(W, H, D, barva, { j: 0.05, ao: 0.4 });
      prknaSt(g, r, W, H, barva, D / 2 + 0.02);
      for (const x of [-W / 2 + 0.06, W / 2 - 0.06]) g.at(x, 0, D / 2 + 0.05, g => g.box(0.16, H, 0.08, BILA, { j: 0.05 }));
      // dveře a dvě okna, za kterými se topí
      g.at(-1.7, 0, D / 2 + 0.05, g => {
        g.box(1.06, 2.02, 0.09, BILA, { j: 0.05 });
        g.at(0, 0.06, 0.04, g => g.box(0.86, 1.88, 0.06, o.broken ? '#3a3128' : '#5c4531', { j: 0.1 }));
        g.at(0, 1.25, 0.08, g => g.box(0.5, 0.5, 0.03, o.on ? '#ffc069' : '#1c2226', o.on ? { e: 1.7 } : { e: -0.7 }));
        g.at(0.32, 0.95, 0.1, g => g.sph(0.045, '#b9a36a', { e: -0.6, seg: 6 }));
      });
      for (const x of [-0.25, 1.45])
        g.at(x, 0.85, D / 2 + 0.05, g => {
          g.box(1.16, 1.02, 0.09, BILA, { j: 0.05 });
          for (const [a, b] of [
            [-0.27, 0.07],
            [0.27, 0.07],
            [-0.27, 0.53],
            [0.27, 0.53]
          ])
            g.at(a, b, 0.05, g =>
              g.box(0.48, 0.4, 0.03, o.on ? r.pick(['#ffbd62', '#ffb14e', '#ffc878']) : '#1a2125', o.on ? { e: r.f(1.3, 1.9) } : { e: -0.7 })
            );
          g.at(0, -0.08, 0.1, g => g.box(1.3, 0.07, 0.2, BILA, { j: 0.05 }));
        });
      // střecha na dvě strany, komínek
      const s = 0.62;
      for (const k of [-1, 1])
        g.at(0, H + 0.36, k * (D / 4 + 0.16), g => {
          g.rx(k * 0.42);
          g.at(0, -0.05, 0, g => g.box(W + 0.7, 0.09, D / 2 + s, '#4b4038', { j: 0.12 }));
        });
      for (const x of [-W / 2, W / 2]) g.at(x, H, 0, g => g.box(0.1, 0.42, D * 0.7, barva, { j: 0.06 }));
      g.at(1.9, H + 0.1, -0.5, g => g.cyl(0.09, 0.09, 1.25, TMAVA, { seg: 8 }));
      g.at(1.9, H + 1.36, -0.5, g => g.cyl(0.02, 0.17, 0.14, TMAVA, { seg: 8 }));
      // lampa nad dveřmi
      g.at(-1.7, 2.12, D / 2 + 0.3, g => {
        g.cyl(0.05, 0.19, 0.12, KOV, { seg: 10 });
        if (o.on) g.at(0, -0.07, 0, g => g.sph(0.075, '#ffd9a0', { e: 3, seg: 8 }));
      });
    });
    // lavička podél zdi
    g.at(0.75, 0.22, D / 2 + 0.34, g => {
      g.at(0, 0.4, 0, g => g.box(2.1, 0.06, 0.34, '#6b5134', { j: 0.12 }));
      for (const x of [-0.85, 0.85]) g.at(x, 0, 0, g => g.box(0.09, 0.4, 0.3, KOV, { j: 0.05 }));
    });
  },
  cedule_stanice(g, r, o) {
    const cele = o.txt || 'СТАНЦИЯ',
      // dlouhé jméno se zalomí ve spojovníku nebo v mezeře, nikdy uprostřed slova
      zlom =
        cele.length > 16
          ? [...cele.matchAll(/[- ]/g)].map(q => q.index).sort((a, b) => Math.abs(a - cele.length / 2) - Math.abs(b - cele.length / 2))[0]
          : undefined,
      R = zlom === undefined ? [cele] : [cele.slice(0, zlom + (cele[zlom] === '-' ? 1 : 0)), cele.slice(zlom + 1)],
      n = Math.max(...R.map(t => t.length)),
      h = Math.min(R.length > 1 ? 0.3 : 0.42, 26 / (6 * n)),
      W = Math.min(4.8, n * h * 0.99 + 0.7);
    const V = R.length > 1 ? 1.08 : 0.84;
    for (const x of [-W / 2 + 0.3, W / 2 - 0.3]) g.at(x, 0, 0, g => g.box(0.12, 2.06 + V, 0.12, KOV, { e: -0.2 }));
    g.at(0, 1.95, 0.05, g => {
      g.box(W, V, 0.1, '#e4dcc6', { j: 0.05 });
      // jméno je i zezadu: z vlaku se čte stejně jako z nástupiště
      for (const zad of [0, Math.PI])
        g.at(
          0,
          0,
          0,
          g => {
            g.at(0, 0.05, 0.055, g => g.box(W - 0.12, V - 0.1, 0.02, '#1f3550', { j: 0.04 }));
            R.forEach((t, i) =>
              g.at(0, V / 2 - h / 2 + ((R.length - 1) / 2 - i) * 0.46 - (R.length > 1 ? 0.03 : 0), 0.07, g =>
                napis(g, t, h, '#efe8d4', { t: h * 0.17 })
              )
            );
          },
          zad
        );
    });
    void r;
  },
  /** Dům na kolech: prkenná bouda s obloukovou střechou, kamínky a schůdky. Bydlí v ní ti, na které ještě nezbyl byt. */
  maringotka(g, r, o) {
    const barva = r.pick(['#5f7a55', '#8a5f42', '#5d7787', '#9a7f45']),
      W = 5.7,
      D = 2.2,
      H = 1.95,
      Y = 0.72;
    // podvozek, kola a oj
    g.at(0, Y - 0.16, 0, g => g.box(W, 0.16, D - 0.3, TMAVA, { j: 0.06 }));
    for (const x of [-W / 2 + 0.85, W / 2 - 0.85])
      for (const z of [-D / 2 + 0.12, D / 2 - 0.12])
        g.at(x, 0.36, z, g => {
          g.rx(PI2);
          g.at(0, -0.1, 0, g => g.cyl(0.36, 0.36, 0.2, '#1b1a18', { seg: 14, e: -0.5 }));
          g.at(0, -0.12, 0, g => g.cyl(0.17, 0.17, 0.24, '#7c7263', { seg: 10 }));
        });
    g.at(W / 2 + 0.42, 0.42, 0, g => {
      g.rz(-0.22);
      g.box(0.95, 0.08, 0.1, TMAVA);
    });
    g.at(0, Y, 0, g => {
      g.box(W, H, D, barva, { j: 0.06, ao: 0.35 });
      prknaSt(g, r, W, H, barva, D / 2 + 0.02);
      for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) g.at(x, 0, z, g => g.box(0.12, H, 0.12, BILA, { j: 0.06 }));
      g.at(0, H - 0.1, D / 2 + 0.05, g => g.box(W + 0.1, 0.12, 0.05, BILA, { j: 0.05 }));
      // dveře uprostřed, okno na každé straně
      g.at(0.2, 0, D / 2 + 0.05, g => {
        g.box(0.86, 1.78, 0.07, BILA, { j: 0.05 });
        g.at(0, 0.04, 0.03, g => g.box(0.7, 1.68, 0.05, '#4d3c2a', { j: 0.12 }));
        g.at(0, 1.1, 0.06, g => g.box(0.36, 0.4, 0.03, o.on ? '#ffc069' : '#1c2226', o.on ? { e: 1.6 } : { e: -0.7 }));
      });
      for (const x of [-1.55, 1.85])
        g.at(x, 0.72, D / 2 + 0.05, g => {
          g.box(1.02, 0.86, 0.08, BILA, { j: 0.05 });
          for (const a of [-0.23, 0.23])
            g.at(a, 0.08, 0.04, g =>
              g.box(0.41, 0.7, 0.03, o.on ? r.pick(['#ffbd62', '#ffb14e', '#ffc878']) : '#1a2125', o.on ? { e: r.f(1.2, 1.8) } : { e: -0.7 })
            );
          // truhlík s něčím zeleným
          g.at(0, -0.14, 0.12, g => g.box(0.9, 0.14, 0.16, '#6b4d30', { j: 0.12 }));
          for (let i = 0; i < 5; i++)
            g.at(-0.36 + i * 0.18, 0, 0.13, g => g.box(0.1, r.f(0.08, 0.2), 0.08, r.pick(['#4f6a3a', '#5d7a45', '#a8492f']), { j: 0.2 }));
        });
      // oblouková střecha z pěti pruhů plechu
      for (let i = -2; i <= 2; i++)
        g.at(0, H + 0.36 - i * i * 0.085, i * 0.52, g => {
          g.rx(i * 0.3);
          g.at(0, -0.04, 0, g => g.box(W + 0.4, 0.07, 0.6, '#59524a', { j: 0.1 }));
        });
      for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) g.at(x, H, 0, g => g.box(0.08, 0.3, D * 0.62, barva, { j: 0.06 }));
      g.at(-1.9, H + 0.2, -0.45, g => g.cyl(0.08, 0.08, 0.85, TMAVA, { seg: 8 }));
      g.at(-1.9, H + 1.06, -0.45, g => g.cyl(0.02, 0.16, 0.13, TMAVA, { seg: 8 }));
      g.at(0.86, 1.62, D / 2 + 0.16, g => {
        g.box(0.12, 0.2, 0.12, KOV);
        if (o.on) g.at(0, 0.04, 0.02, g => g.box(0.1, 0.12, 0.1, '#ffd9a0', { e: 2.8 }));
      });
    });
    // schůdky a naštípané dřevo
    for (let i = 0; i < 3; i++) g.at(0.2, 0.14 + i * 0.22, D / 2 + 0.52 - i * 0.17, g => g.box(0.8, 0.06, 0.24, '#75593a', { j: 0.14 }));
    for (let i = 0; i < 7; i++)
      g.at(-2.2 + (i % 4) * 0.22 + (i > 3 ? 0.1 : 0), 0.1 + (i > 3 ? 0.18 : 0), D / 2 + 0.3, g => {
        g.rx(PI2);
        g.at(0, -0.25, 0, g => g.cyl(0.1, 0.1, 0.5, r.pick(['#8a6a44', '#a07f55', '#6f5233']), { seg: 7 }));
      });
  },
  semafor_trat(g, r, o) {
    g.box(0.5, 0.2, 0.5, '#7f7a70', { j: 0.1 });
    g.at(0, 0.2, 0, g => g.cyl(0.06, 0.09, 3, BILA, { seg: 10 }));
    for (let i = 0; i < 3; i++) g.at(0, 0.5 + i * 0.85, 0, g => g.cyl(0.085, 0.085, 0.4, TMAVA, { seg: 10 }));
    g.at(0, 3.05, 0.08, g => {
      g.box(0.44, 1.25, 0.2, '#15191b', { j: 0.05 });
      const B = o.on ? ['#1e3a28', '#ff5a34'] : ['#4dff9a', '#3a1610'];
      [0.86, 0.38].forEach((y, i) => {
        g.at(0, y, 0.11, g => {
          g.rx(PI2);
          g.cyl(0.13, 0.13, 0.04, B[i], { seg: 14, e: (i === 0) === !o.on ? 3.2 : -0.5 });
        });
        g.at(0, y + 0.13, 0.2, g => g.box(0.32, 0.03, 0.22, '#15191b'));
      });
    });
    void r;
  },
  kriz_prejezd(g, r, o) {
    g.box(0.42, 0.16, 0.42, '#7f7a70', { j: 0.1 });
    for (let i = 0; i < 6; i++) g.at(0, 0.16 + i * 0.4, 0, g => g.cyl(0.045, 0.045, 0.4, i % 2 ? '#a8392a' : BILA, { seg: 8 }));
    for (const k of [-1, 1])
      g.at(0, 2.62, 0.06, g => {
        g.rz(k * 0.62);
        g.at(0, -0.09, 0, g => g.box(1.25, 0.18, 0.04, BILA, { j: 0.05 }));
        for (const x of [-0.46, 0.46]) g.at(x, -0.09, 0.022, g => g.box(0.3, 0.18, 0.01, '#a8392a', { j: 0.05 }));
      });
    g.at(0, 1.86, 0.07, g => {
      g.box(0.72, 0.28, 0.1, '#15191b', { j: 0.05 });
      for (const x of [-0.2, 0.2])
        g.at(x, 0.14, 0.055, g => {
          g.rx(PI2);
          g.cyl(0.095, 0.095, 0.03, '#5a1a12', { seg: 12, e: -0.5 });
        });
    });
    void r;
    void o;
  }
};
const PI2 = Math.PI / 2;
