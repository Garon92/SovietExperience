// Věci zastávek na trati: příhradový most, vodní jeřáb, mechanické návěstidlo, nákladní rampa a vagony, které skončily vedle kolejí.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { nos } from './dominanty';
import { addProp } from './props';
import { vuzZvenku } from './vagony3d';
import type { PropKind } from './props';
type O = { on?: boolean; broken?: boolean; txt?: string };
type V3 = [number, number, number];
export const DEF_ZAST = {
  most_trat: { w: 30, d: 6, h: 6.4, solid: false, cs: 'Železniční most' },
  jerab_vodni: { w: 1, d: 2, h: 4, solid: true, cs: 'Vodní jeřáb' },
  navestidlo: { w: 1, d: 1, h: 7.2, solid: true, cs: 'Návěstidlo' },
  rampa_trat: { w: 16, d: 4, h: 4.4, solid: true, cs: 'Nákladní rampa' },
  vagon_lezi: { w: 16, d: 4, h: 3, solid: true, box: 'kufr', cs: 'Převrácený vagon' },
  vagon_vrak: { w: 13, d: 4, h: 4.4, solid: true, box: 'kufr', cs: 'Vykolejený vagon' },
  zarazka_trat: { w: 1, d: 3, h: 1.3, solid: true, cs: 'Zátaras' },
  zavej_trat: { w: 9, d: 5, h: 1.7, solid: true, cs: 'Závěj' }
};
export const SVETLA_ZAST = {
  most_trat: { color: 0xffc67a, int: 9, dist: 16, y: 5, z: 1.4 },
  navestidlo: { color: 0x7dffb0, int: 2.4, dist: 7, y: 5.4, z: 0.5 },
  rampa_trat: { color: 0xffbd6a, int: 8, dist: 12, y: 3, z: 1.6 }
};
const OCEL = ['#5a686c', '#64716f', '#55625f'],
  REZ = ['#7a4a33', '#6b4230', '#84553a'],
  KAMEN = ['#8a857a', '#7d786e', '#948e82'],
  PRKNO = ['#6b563e', '#5d4a35', '#786248'],
  TMAVA = '#23282b',
  PI2 = Math.PI / 2;
/** Jedno příhradové pole mostu: dva boky, příčníky a ztužení nahoře. Leží od x = -L/2 do L/2. */
function pole(g: GB, r: Rng, L: number, rez: number, { H = 4.7, n = 6, nyty = true } = {}) {
  const c = () => (r.ch(rez) ? r.pick(REZ) : r.pick(OCEL)),
    B = 2.35,
    k = L / n;
  for (const z of [-B, B]) {
    const P = (i: number, h: number): V3 => [-L / 2 + i * k, h, z],
      vrch = (i: number) => (i === 1 || i === n - 1 ? H * 0.86 : H);
    nos(g, P(0, 0.35), P(n, 0.35), 0.26, 0.42, c(), { n: 6, e: -0.25 });
    nos(g, P(0, 0.35), P(1, vrch(1)), 0.24, 0.3, c(), { e: -0.25 });
    nos(g, P(n, 0.35), P(n - 1, vrch(n - 1)), 0.24, 0.3, c(), { e: -0.25 });
    for (let i = 1; i < n - 1; i++) nos(g, P(i, vrch(i)), P(i + 1, vrch(i + 1)), 0.26, 0.3, c(), { e: -0.25 });
    for (let i = 1; i < n; i++) {
      nos(g, P(i, 0.35), P(i, vrch(i)), 0.15, 0.17, c(), { cap: false, e: -0.2 });
      if (i < n - 1) nos(g, P(i, i < n / 2 ? vrch(i) : 0.35), P(i + 1, i < n / 2 ? 0.35 : vrch(i + 1)), 0.1, 0.14, c(), { cap: false, e: -0.2 });
      // styčníkové plechy s nýty
      for (const h of nyty ? [0.45, vrch(i) - 0.08] : [])
        g.at(-L / 2 + i * k, h - 0.22, z + (z > 0 ? 0.14 : -0.14), g => {
          g.box(0.62, 0.46, 0.04, c(), { j: 0.08 });
          for (const a of [-0.2, 0, 0.2])
            for (const b of [0.1, 0.34]) g.at(a, b, z > 0 ? 0.03 : -0.03, g => g.box(0.05, 0.05, 0.03, '#8b8578', { e: -0.3 }));
        });
    }
  }
  // příčníky pod kolejí a ztužení nad vlakem
  for (let i = 0; i <= n; i++) nos(g, [-L / 2 + i * k, 0.2, -B], [-L / 2 + i * k, 0.2, B], 0.2, 0.3, c(), { cap: false });
  for (let i = 1; i < n; i++) {
    const h = i === 1 || i === n - 1 ? H * 0.86 : H;
    nos(g, [-L / 2 + i * k, h, -B], [-L / 2 + i * k, h, B], 0.14, 0.16, c(), { cap: false });
    if (i < n - 1) nos(g, [-L / 2 + i * k, h, i % 2 ? -B : B], [-L / 2 + (i + 1) * k, h, i % 2 ? B : -B], 0.08, 0.1, c(), { cap: false });
  }
}
/** Železniční most od břehu na druhou stranu řeky: kamenné pilíře a dlouhá příhradová pole. `p` = kde na břehu začíná, svisle = vede po ose z. */
export function mostPres(g: GB, r: Rng, p: V3, L: number, svisle: boolean) {
  const n = Math.max(1, Math.round(L / 22)),
    k = L / n;
  g.at(...p, g => {
    // osa x modelu míří od břehu na vodu
    if (svisle) g.ry(-PI2);
    for (let i = 0; i <= n; i++) {
      const kraj = !i;
      for (let y = 0; y < 3; y++)
        for (let q = 0; q < 4; q++)
          g.at(i * k + r.f(-0.04, 0.04) + (kraj ? 0.5 : 0), -0.95 + y * 0.44, (q - 1.5) * 1.5, g =>
            g.box(kraj ? 2.6 : 2.1, 0.42, 1.46, r.pick(KAMEN), { j: 0.12 })
          );
      // návodní hrana pilíře láme led
      if (!kraj) for (const s of [-1, 1]) g.at(i * k, -0.95, s * 3.35, g => g.ry(PI2 / 2).box(1.45, 1.05, 1.45, r.pick(KAMEN), { j: 0.1 }));
    }
    for (let i = 0; i < n; i++) g.at((i + 0.5) * k, 0, 0, g => pole(g, r, k - 0.5, 0.26, { H: 5.9, n: 8, nyty: i < 2 }));
    // lávka pro strážného po straně k městu
    for (let x = 1; x < Math.min(L, 46); x += 2.44)
      if (!r.ch(0.05)) g.at(x + 1.2, 0.42, 2.95, g => g.box(2.36, 0.06, 0.8, r.pick(PRKNO), { j: 0.16 }));
  });
}
export const ZASTAVKOVE: Record<string, (g: GB, r: Rng, o: O) => void> = {
  /** Vagon vedle kolejí, který se dá zachránit: jeho vlastní druh, nakloněný a zabořený do štěrku. */
  vagon_vrak(g, r, o) {
    g.push().t(0, -0.34, 0).rx(0.1).rz(r.f(-0.035, 0.035));
    vuzZvenku(g, o.txt || 'nakladni', 0, { i: 1 });
    g.pop();
    for (let i = 0; i < 26; i++)
      g.at(
        r.f(-6.2, 6.2),
        0,
        (i % 2 ? 1 : -1) * r.f(1.1, 1.75),
        g => g.box(r.f(0.2, 0.55), r.f(0.12, 0.34), r.f(0.2, 0.5), r.pick(KAMEN), { j: 0.14 }),
        r.f(0, 3)
      );
  },
  most_trat(g, r, o) {
    // pilíře z kvádrů: na krajích a uprostřed řeky
    for (const x of [-14.6, 0, 14.6])
      for (let y = 0; y < 3; y++)
        for (let i = 0; i < 4; i++)
          g.at(x + r.f(-0.04, 0.04), -0.9 + y * 0.42, (i - 1.5) * 1.42, g => g.box(x ? 1.5 : 1.9, 0.4, 1.38, r.pick(KAMEN), { j: 0.12 }));
    g.at(-7.3, 0, 0, g => pole(g, r, 14.2, o.broken ? 0.5 : 0.22));
    if (!o.broken) g.at(7.3, 0, 0, g => pole(g, r, 14.2, 0.12));
    else {
      // spadlé pole leží jedním koncem v řece, koleje drží dřevěné kozy
      g.at(7.9, -0.9, -2.6, g => {
        g.rz(-0.13);
        g.rx(-0.34);
        pole(g, r, 14.2, 0.85);
      });
      for (let i = 0; i < 6; i++)
        g.at(1.9 + i * 2.35, 0, 0, g => {
          for (const s of [-1, 1]) {
            nos(g, [r.f(-0.08, 0.08), -1.1, s * 1.75], [0, 0.12, s * 1.05], 0.2, 0.2, r.pick(PRKNO));
            nos(g, [0, -0.7, s * 1.6], [0.02, -0.1, -s * 1.1], 0.07, 0.14, r.pick(PRKNO), { cap: false });
          }
          g.at(0, -0.02, 0, g => g.box(0.26, 0.2, 2.7, r.pick(PRKNO), { j: 0.12 }), r.f(-0.05, 0.05));
        });
      for (const z of [-1.5, 1.5])
        for (let i = 0; i < 6; i++)
          if (!r.ch(0.2)) g.at(2.4 + i * 2.2, 0.1, z, g => g.box(2.1, 0.07, 0.3, r.pick(PRKNO), { j: 0.2 }), r.f(-0.06, 0.06));
    }
    // lávka pro strážného a lampy na sloupcích
    for (let i = 0; i < 12; i++) if (!o.broken || i < 6) g.at(-13.4 + i * 2.44, 0.42, 2.95, g => g.box(2.36, 0.06, 0.8, r.pick(PRKNO), { j: 0.16 }));
    for (const x of o.broken ? [-13.6] : [-13.6, 0, 13.6])
      g.at(x, 0.4, 2.7, g => {
        g.cyl(0.05, 0.06, 4.7, TMAVA, { seg: 8 });
        g.at(0, 4.6, 0.3, g => {
          g.box(0.08, 0.06, 0.6, TMAVA);
          g.at(0, -0.1, 0.24, g => g.cyl(0.06, 0.2, 0.13, TMAVA, { seg: 10 }));
          if (o.on) g.at(0, -0.16, 0.24, g => g.sph(0.1, '#ffd79a', { e: 3.2, seg: 8 }));
        });
      });
  },
  jerab_vodni(g, r, o) {
    const c = o.broken ? '#6b4a38' : '#3f5a50';
    g.box(1.1, 0.3, 1.1, r.pick(KAMEN), { j: 0.1 });
    g.at(0, 0.3, 0, g => {
      g.cyl(0.19, 0.26, 0.5, c, { seg: 12 });
      g.at(0, 0.5, 0, g => g.cyl(0.13, 0.15, 2.3, c, { seg: 12 }));
      for (const y of [0.9, 1.8]) g.at(0, y, 0, g => g.cyl(0.2, 0.2, 0.09, TMAVA, { seg: 12 }));
      // rameno s hadicí nad tendrem
      g.tube([[0, 2.75, 0], [0, 3.15, 0.2], [0, 3.3, 0.9], [0, 3.24, 2.3], [0, 2.95, 2.76]], 0.11, c, { seg: 8 } as object); // prettier-ignore
      g.at(0, 1.95, 2.78, g => g.cyl(0.13, 0.17, 0.95, '#2a2521', { seg: 10 }));
      nos(g, [0, 3.55, 0], [0, 3.24, 2.3], 0.03, 0.03, TMAVA, { cap: false });
      g.at(0, 2.8, 0, g => g.cyl(0.05, 0.05, 0.8, TMAVA, { seg: 8 }));
      // kolo ventilu
      g.at(0.24, 1.2, 0, g => {
        g.rz(PI2);
        g.cyl(0.24, 0.24, 0.05, '#a8392a', { seg: 14 });
      });
      if (!o.broken)
        for (let i = 0; i < 3; i++) g.at(r.f(-0.06, 0.06), 1.5 - i * 0.12, 2.78, g => g.cyl(0.015, 0.03, 0.4, '#cfe4ee', { seg: 5, e: -0.6 }));
    });
  },
  /** Křídlové návěstidlo: rameno vodorovně = stát, šikmo nahoru = volno. */
  navestidlo(g, r, o) {
    const c = o.broken ? '#8a7565' : '#cfc9bb';
    g.box(0.7, 0.26, 0.7, r.pick(KAMEN), { j: 0.1 });
    for (const [x, z] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]] as [number, number][]) nos(g, [x * 1.6, 0.2, z * 1.6], [x, 6.6, z], 0.05, 0.05, c); // prettier-ignore
    for (let i = 0; i < 9; i++) {
      const y = 0.5 + i * 0.68,
        q = 0.2 - i * 0.008;
      nos(g, [-q, y, q], [q, y + 0.6, q], 0.03, 0.03, c, { cap: false });
      nos(g, [q, y, -q], [q, y + 0.6, q], 0.03, 0.03, c, { cap: false });
    }
    g.at(0, 6.6, 0, g => g.cyl(0.02, 0.2, 0.3, TMAVA, { seg: 8 }));
    g.at(0, 5.95, 0.24, g => {
      g.rz(o.broken ? -0.7 : o.on ? 0.72 : 0);
      g.at(0.95, -0.15, 0, g => g.box(1.7, 0.3, 0.05, '#b03a2a', { j: 0.06 }));
      g.at(1.42, -0.15, 0.03, g => g.box(0.2, 0.3, 0.02, '#e8e0cc'));
      g.at(1.86, -0.21, 0, g => g.box(0.34, 0.42, 0.05, '#b03a2a', { j: 0.06 }));
      // brýle s barevným sklem
      g.at(-0.26, -0.14, 0, g => g.box(0.34, 0.3, 0.05, TMAVA));
    });
    g.at(-0.24, 5.5, 0.2, g => {
      g.box(0.26, 0.36, 0.26, TMAVA);
      if (!o.broken)
        g.at(0, 0.18, 0.15, g => {
          g.rx(PI2);
          g.cyl(0.1, 0.1, 0.04, o.on ? '#5dffa0' : '#ff5a34', { seg: 12, e: 3 });
        });
    });
    // žebřík a táhlo
    for (let i = 0; i < 14; i++) g.at(0, 0.6 + i * 0.4, -0.3, g => g.box(0.36, 0.03, 0.03, TMAVA));
    for (const s of [-0.18, 0.18]) nos(g, [s, 0.2, -0.36], [s, 6.1, -0.28], 0.03, 0.03, TMAVA, { cap: false });
  },
  rampa_trat(g, r, o) {
    const W = 15.4;
    for (let i = 0; i < 8; i++) g.at(-W / 2 + 0.96 + i * 1.925, 0, 0, g => g.box(1.9, 1.05, 3.3, r.pick(KAMEN), { j: 0.07, ao: 0.3 }));
    g.at(0, 1.05, 0, g => {
      for (let i = 0; i < 22; i++)
        if (!o.broken || !r.ch(0.22)) g.at(-W / 2 + 0.36 + i * 0.7, 0, 0, g => g.box(0.67, 0.08, 3.4, r.pick(PRKNO), { j: 0.14 }));
      for (let i = 0; i < 5; i++) {
        const x = -W / 2 + 0.5 + i * ((W - 1) / 4);
        g.at(x, 0.08, -1.4, g => g.box(0.18, 2.8, 0.18, r.pick(PRKNO), { j: 0.1 }));
        nos(g, [x, 2.4, -1.4], [x, 2.95, 0.4], 0.1, 0.12, r.pick(PRKNO));
      }
      for (let i = 0; i < 11; i++)
        if (!o.broken || !r.ch(0.35))
          g.at(-W / 2 + 0.7 + i * 1.4, 2.98, -0.1, g => {
            g.rx(-0.16);
            g.box(1.38, 0.06, 3.5, r.ch(0.3) ? r.pick(REZ) : '#59605f', { j: 0.1 });
          });
      // bedny, sudy a váha
      for (let i = 0; i < 7; i++) {
        const x = -W / 2 + 1.2 + r.f(0, W - 2.4);
        g.at(
          x,
          0.08,
          r.f(-0.9, 0.5),
          g => g.box(r.f(0.7, 1.1), r.f(0.55, 0.9), 0.8, r.pick(['#7d6442', '#6d583a', '#5a6a4a']), { j: 0.12 }),
          r.f(-0.2, 0.2)
        );
      }
      for (let i = 0; i < 3; i++) g.at(W / 2 - 1 - i * 0.7, 0.08, 0.9, g => g.cyl(0.29, 0.29, 0.86, r.pick(['#5a4a3a', '#4a5a60']), { seg: 12 }));
      for (const x of [-W / 4, W / 4])
        g.at(x, 2.7, 0.2, g => {
          g.cyl(0.05, 0.24, 0.16, TMAVA, { seg: 10 });
          if (o.on) g.at(0, -0.09, 0, g => g.sph(0.1, '#ffd79a', { e: 3, seg: 8 }));
        });
    });
    for (let i = 0; i < 3; i++) g.at(W / 2 + 0.05 - 0.3 * i, 0, 1.75 + 0.02, g => g.box(0.3, 0.9 - i * 0.28, 0.3, r.pick(KAMEN), { j: 0.1 }));
  },
  vagon_lezi(g, r, o) {
    g.at(0, 1.45, -1.6, g => {
      g.rx(1.38);
      addProp(g, (r.ch(0.5) ? 'vagon_osobni' : 'vagon_nakladni') as PropKind, r.int(1, 90), { bezKoleji: true, broken: true } as object);
    });
    // vyrytá zem a rozházený náklad
    for (let i = 0; i < 12; i++)
      g.at(
        r.f(-7.4, 7.4),
        0,
        r.f(1.2, 2.3),
        g => g.box(r.f(0.4, 1.1), r.f(0.12, 0.34), r.f(0.4, 0.8), r.pick(['#4d4034', '#5a4c3c', '#3f362d']), { j: 0.2 }),
        r.f(0, 3)
      );
    for (let i = 0; i < 4; i++)
      g.at(r.f(-6.5, 6.5), 0, r.f(1.7, 2.4), g => g.box(0.8, 0.5, 0.6, r.pick(['#7d6442', '#6d583a']), { j: 0.14 }), r.f(0, 3));
    void o;
  },
  /** Sníh nafoukaný přes koleje: hřeben a za ním jazyky. */
  zavej_trat(g, r) {
    for (let i = 0; i < 15; i++) {
      const u = i / 14 - 0.5,
        h = 1.45 * (1 - Math.abs(u) * 1.5) + 0.25;
      g.at(u * 8.6, -0.35, r.f(-0.5, 0.5), g => {
        g.s(1, Math.max(0.3, h) / 1.1, 1.7);
        g.sph(r.f(0.95, 1.25), r.pick(['#dfe8f0', '#d3dee9', '#e6edf3']), { seg: 9 });
      });
    }
    for (let i = 0; i < 9; i++)
      g.at(r.f(-4.2, 4.2), -0.3, r.f(1.3, 2.3) * (i % 2 ? 1 : -1), g => {
        g.s(1.5, 0.45, 1);
        g.sph(r.f(0.6, 1), r.pick(['#dfe8f0', '#cfdbe7']), { seg: 8 });
      });
    // z hřebene čouhá to, co vítr strhl
    for (let i = 0; i < 4; i++)
      nos(g, [-2.4 + i * 1.5, 0.5, 0.3], [-2 + i * 1.5 + r.f(-0.4, 0.4), 1.5 + r.f(0, 0.4), r.f(-0.3, 0.6)], 0.05, 0.05, '#4d3d2c', { cap: false });
  },
  /** Kláda, pražce a drát přes koleje. */
  zarazka_trat(g, r) {
    for (let i = 0; i < 4; i++)
      g.at(r.f(-0.2, 0.2), 0.24 + (i > 1 ? 0.3 : 0), 0, g => {
        g.rx(PI2);
        g.at(0, -1.6, 0, g => g.cyl(0.16, 0.19, 3.2, r.pick(['#6b5237', '#5a4530', '#7a6044']), { seg: 8 }));
      }, r.f(-0.16, 0.16)); // prettier-ignore
    for (const z of [-1, 0.9]) {
      nos(g, [-0.5, 0, z], [0.45, 1.25, z + 0.1], 0.1, 0.1, '#6d625a');
      nos(g, [0.5, 0, z], [-0.45, 1.25, z - 0.1], 0.1, 0.1, '#6d625a');
    }
    for (let i = 0; i < 9; i++) nos(g, [Math.sin(i) * 0.3, 0.75 + Math.cos(i * 2) * 0.18, -1.4 + i * 0.3], [Math.sin(i + 1) * 0.3, 0.75 + Math.cos(i * 2 + 2) * 0.18, -1.1 + i * 0.3], 0.02, 0.02, '#8b857a', { cap: false }); // prettier-ignore
  }
};
