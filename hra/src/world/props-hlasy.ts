// Věci k místům, kam dovedou hlasy z rádia. Každá je velká a jiná než všechno ve městech, ať se místo pozná zdálky.
// Počátek = střed půdorysu na zemi, čelo k +Z.
import { PI, dk, lp, mx, nz, nz2, q4, t3, pipe, blob, mound, patch, crv, sst, V3, C3 } from './props-street';
import {
  Kresli,
  Svetlo,
  slovnik,
  nos,
  zatek,
  kv,
  valec,
  svitidlo,
  mriz,
  mezi,
  roh,
  rot,
  lano,
  zebrik,
  zabradli,
  krabice,
  okno,
  strana,
  kolo,
  zar,
  napis
} from './dominanty';
const TAU = PI * 2,
  KOST = '#d8cdb2',
  KOV = '#6d7470',
  REZ = '#7b4a30',
  DR = '#7f6343';
export const DEF_HLASY = slovnik({
  zebra_velryby: { w: 8, d: 12, h: 7, solid: false, cs: 'Velrybí brána' },
  kamen_zar: { w: 4, d: 4, h: 2.6, solid: true, cs: 'Kámen z nebe' },
  kapsle: { w: 3, d: 3, h: 2.8, solid: true, cs: 'Kapsle' },
  padak: { w: 11, d: 8, h: 1.2, solid: false, cs: 'Padák' },
  figurina: { w: 1, d: 1, h: 1.8, solid: true, cs: 'Figurína' },
  stozar: { w: 5, d: 5, h: 34, solid: true, cs: 'Vysílač' },
  ponorka: { w: 26, d: 6, h: 7, solid: true, cs: 'Ponorka' },
  letoun: { w: 24, d: 13, h: 7, solid: true, box: 'kufr', cs: 'Letadlo' },
  kopule: { w: 9, d: 9, h: 9, solid: true, cs: 'Hvězdárna' },
  kmen: { w: 8, d: 1, h: 0.9, solid: true, cs: 'Padlý strom' },
  kotva: { w: 2, d: 1, h: 2.2, solid: true, cs: 'Kotva' },
  schranka: { w: 1, d: 1, h: 1.6, solid: true, cs: 'Schránka' },
  sapito: { w: 11, d: 11, h: 9, solid: true, cs: 'Cirkus' },
  vrtna_vez: { w: 6, d: 6, h: 18, solid: true, cs: 'Vrtná věž' },
  girlanda: { w: 7, d: 1, h: 3.7, solid: false, cs: 'Světýlka' },
  svicky: { w: 1, d: 1, h: 0.5, solid: false, cs: 'Svíčky' },
  antenky: { w: 3, d: 3, h: 11, solid: true, cs: 'Antény' },
  buchar: { w: 4, d: 3, h: 6, solid: true, cs: 'Buchar' },
  zvonice: { w: 5, d: 5, h: 15, solid: true, cs: 'Zvonice' },
  jama_ohen: { w: 18, d: 18, h: 4, solid: true, cs: 'Hořící jáma' },
  duna: { w: 9, d: 6, h: 2.2, solid: true, cs: 'Duna' }
});
type K = keyof typeof DEF_HLASY;
export const SVETLA_HLASY: Partial<Record<K, Svetlo>> = {
  zebra_velryby: { color: 0xffa04a, int: 11, dist: 11, y: 2.9, flicker: 0.2 },
  kamen_zar: { color: 0x7fe9d0, int: 34, dist: 17, y: 1.7, flicker: 0.12 },
  kapsle: { color: 0xffb35a, int: 9, dist: 9, y: 1.5, z: 1.9 },
  stozar: { color: 0xff4a34, int: 46, dist: 21, y: 8, z: 2.5 },
  ponorka: { color: 0xffb35a, int: 18, dist: 13, y: 5.6, z: 1.8 },
  letoun: { color: 0xffc27a, int: 22, dist: 14, y: 2.6, z: 3.4, flicker: 0.1 },
  kopule: { color: 0xffc27a, int: 26, dist: 15, y: 6.2, z: 3.6 },
  sapito: { color: 0xffb35a, int: 40, dist: 17, y: 3.4, z: 6 },
  vrtna_vez: { color: 0xffb35a, int: 20, dist: 13, y: 4.4, z: 2.6 },
  girlanda: { color: 0xffb060, int: 15, dist: 10, y: 2.7 },
  svicky: { color: 0xff9a45, int: 4.4, dist: 6, y: 0.7, flicker: 0.35 },
  antenky: { color: 0xffa04a, int: 6, dist: 7, y: 2.4, z: 0.6 },
  buchar: { color: 0xff7a2a, int: 18, dist: 11, y: 1.5, z: 1.4, flicker: 0.3 },
  zvonice: { color: 0xffc27a, int: 34, dist: 17, y: 8.6 },
  jama_ohen: { color: 0xff8a3c, int: 190, dist: 34, y: 3.4, flicker: 0.22 }
};
const ZAROVKY = ['#ffc46a', '#ff8a5a', '#ffe0a0', '#8fd0c0', '#ffb04a'];
/** Provaz žárovek z bodu do bodu. */
const sviticky = (g: Parameters<Kresli>[0], a: V3, b: V3, pr: number, n: number, on: boolean, s = 0) => {
  lano(g, a, b, pr, 0.018, '#1b1815', 9);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    svitidlo(g, lp(a[0], b[0], t), lp(a[1], b[1], t) - pr * 4 * t * (1 - t) - 0.1, lp(a[2], b[2], t), 0.085, ZAROVKY[(i + s) % 5], on, 1.25);
  }
};
export const HLASOVE: Record<K, Kresli> = {
  // díra, která hoří už roky; kreslí se do kráteru, zem nad ní chybí
  jama_ohen(g, r, o) {
    const s = r.f(0, 40),
      on = o.on !== false,
      H = 2;
    patch(
      g,
      44,
      9,
      (u, v) => {
        const a = -u * TAU,
          q = 1 - v,
          R =
            7.1 * q * (1 + (nz2(Math.cos(a) * 1.7 + s, Math.sin(a) * 1.7) - 0.5) * 0.22) +
            (nz(Math.cos(a) * 5 + s, v * 6, Math.sin(a) * 5) - 0.5) * 0.5 * q;
        return [Math.cos(a) * R, -H * (1 - q ** 2.6) + 0.14 + (nz(Math.cos(a) * 6 * q + s, 3, Math.sin(a) * 6 * q) - 0.5) * 0.4 * v, Math.sin(a) * R];
      },
      (p, _, v) => {
        const k = nz2(p[0] * 0.9 + s, p[2] * 0.9, 2) * 0.7 + nz2(p[0] * 2.6, p[2] * 2.6 + s) * 0.3;
        return on
          ? mx(mx('#1c120d', '#c23c10', sst(0.36, 0.56, k + v * 0.12)), '#ffb54a', 0.85 * sst(0.56, 0.74, k + v * 0.1))
          : dk('#2a211b', 0.6 + k);
      },
      { wrap: true, j: 0.03, e: on ? (u, v) => 0.25 + 1.5 * sst(0.05, 0.6, v) : 0 }
    );
    if (!on) return;
    for (let i = 0; i < 74; i++) {
      const a = r.f(0, TAU),
        q = Math.sqrt(r.f(0.02, 0.96)),
        R = 6.7 * q,
        h = r.f(0.9, 2.3) * (i % 7 ? 1 : 1.6);
      g.plamen(Math.cos(a) * R, -H * (1 - q ** 2.6) + 0.05, Math.sin(a) * R, h * r.f(0.55, 0.8), h, r() * 19);
    }
  },
  // přesyp: z jedné strany pozvolný, z druhé se sype; okraj mizí pod zemí, takže přechází do písku kolem
  duna(g, r) {
    const s = r.f(0, 60),
      k = r.f(0.85, 1.2),
      ohyb = r.f(-0.5, 0.5),
      tvar = (x: number, z: number) => {
        // hřeben se vlní; svah po větru je dlouhý, závětrný krátký a strmý
        const h = z - 0.7 - Math.sin(x * 0.55 + s) * 0.55 - ohyb * x * 0.3,
          pr = h > 0 ? Math.max(0, 1 - h / 2.3) ** 1.25 : Math.exp(-((h / 2.7) ** 2)),
          del = Math.exp(-((Math.abs(x) / 4.6) ** 2.6));
        return 2.25 * k * pr * del - 0.2 + (nz2(x * 0.7 + s, z * 0.7) - 0.5) * 0.18;
      };
    patch(
      g,
      34,
      22,
      (u, v) => {
        const x = (u - 0.5) * 16,
          z = (0.5 - v) * 12;
        return [x, Math.max(-0.3, tvar(x, z)), z];
      },
      p => {
        const vlnky = nz2(p[0] * 0.5 + s, p[2] * 6 + Math.sin(p[0] * 0.8) * 1.5);
        return mx(dk('#a08756', 0.72 + 0.36 * vlnky), '#5f5238', 0.75 * (1 - sst(-0.1, 0.75, p[1])));
      },
      { j: 0.03 }
    );
    // z písku trčí, co přikryl
    if (r.ch(0.5)) nos(g, [r.f(-2, 2), 0.2, 2.1], [r.f(-2, 2), 1.7, 2.9], 0.07, 0.07, dk(DR, 0.8));
  },
  // žebra velryby jako chodba, na konci lebka a uprostřed lucerna
  zebra_velryby(g, r, o) {
    const s = r.f(0, 40),
      B = (p: V3): C3 => mx(dk(KOST, lp(0.74, 1.12, nz2(p[0] * 1.4 + s, p[1] * 0.9, p[2] * 1.4))), '#5a5444', 0.75 * sst(1.1, 0, p[1]));
    for (let i = 0; i < 7; i++) {
      const z = -4.6 + i * 1.55,
        k = 1 - Math.abs(i - 2.6) * 0.085,
        H = 6.6 * k;
      for (const m of [-1, 1]) {
        // jedno žebro už povolilo
        const pad = i === 5 && m === 1,
          P = crv(
            pad
              ? [
                  [m * 3.4, 0, z],
                  [m * 4.1, 1.4, z + 0.3],
                  [m * 4.3, 2.5, z + 0.8]
                ]
              : [
                  [m * 3.2 * k, -0.1, z],
                  [m * 3.9 * k, H * 0.36, z + 0.05],
                  [m * 3.3 * k, H * 0.7, z],
                  [m * 1.7 * k, H * 0.94, z - 0.1],
                  [m * 0.45, H, z - 0.25]
                ],
            pad ? 5 : 12
          ),
          n = P.length;
        pipe(
          g,
          P,
          P.map((_, j) => lp(0.27, 0.1, j / (n - 1)) * (0.9 + 0.2 * r())),
          B,
          { seg: 7, cap: true }
        );
      }
    }
    // obratle leží v ose, lebka hlídá vchod
    for (let i = 0; i < 5; i++) {
      g.push()
        .t(r.f(-2.6, 2.6), 0.16, -3.6 + i * 1.9)
        .ry(r.f(0, 3))
        .rx(PI / 2);
      valec(g, [0, 0, -0.16], [0, 0, 0.16], 0.27, B, 9);
      for (const a of [0.4, 2.6, 4.6]) nos(g, [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0], [Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0], 0.13, 0.08, B);
      g.pop();
    }
    g.push().t(0, 0, -5.5);
    for (const m of [-1, 1])
      pipe(
        g,
        crv(
          [
            [m * 0.5, 0.15, -0.3],
            [m * 1.7, 0.3, 0.1],
            [m * 2.3, 0.4, 1.2],
            [m * 1.2, 0.3, 2.6]
          ],
          9
        ),
        [0.34, 0.36, 0.34, 0.32, 0.3, 0.28, 0.25, 0.22, 0.18, 0.14],
        B,
        { seg: 7, cap: true }
      );
    g.push().t(0, 0.62, -0.2);
    blob(g, 1.25, 0.72, 0.85, B, { seg: 11, n: 7, amp: 0.16, s });
    g.pop();
    for (const m of [-0.62, 0.62]) {
      g.push().t(m, 0.72, 0.52);
      blob(g, 0.26, 0.2, 0.14, '#1a1712', { seg: 7, n: 4 });
      g.pop();
    }
    g.pop();
    lano(g, [0, 6.3, -0.7], [0, 3.25, -0.7], 0, 0.014, '#2a241c', 1);
    kv(g, 0, 2.82, -0.7, 0.24, 0.36, 0.24, '#3b3229', { plain: true });
    svitidlo(g, 0, 3, -0.7, 0.15, '#ffb45c', !!o.on, 1.35);
  },
  // spadl z nebe, uvnitř ještě svítí; kolem něj uprostřed zimy vykvetlo
  kamen_zar(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      B = (p: V3): C3 => {
        const a = nz2(p[0] * 2.1 + s, p[1] * 2.1, p[2] * 2.1 + s * 1.3);
        return mx(dk('#2f2b2b', lp(0.6, 1.5, a)), '#5b4a3c', 0.5 * sst(0.55, 0.8, a));
      };
    mound(g, 2.1, 2, 0.55, zatek('#2a211a', { s }), { seg: 16, n: 4, s, amp: 0.3 });
    g.push().t(0, 1.05, 0).rz(0.16);
    blob(g, 1.35, 1.25, 1.2, B, { seg: 15, n: 10, amp: 0.24, s, pow: 0.86 });
    // praskliny, ze kterých to svítí
    const [c, e] = zar('#8ff2da', on ? 1.7 : 0.18, 0.4);
    for (let i = 0; i < 9; i++) {
      let a = r.f(0, TAU),
        v = r.f(-0.5, 0.9);
      const P: V3[] = [];
      for (let k = 0; k < 6; k++) {
        P.push([Math.cos(a) * Math.cos(v) * 1.36, Math.sin(v) * 1.27, Math.sin(a) * Math.cos(v) * 1.22]);
        a += r.f(-0.32, 0.42);
        v += r.f(-0.25, 0.25);
      }
      pipe(g, P, [0.012, 0.05, 0.06, 0.05, 0.035, 0.01], c, { seg: 4, e, j: 0 });
    }
    g.pop();
    for (let i = 0; i < 26; i++) {
      const a = r.f(0, TAU),
        R = r.f(1.55, 2),
        x = Math.cos(a) * R,
        z = Math.sin(a) * R,
        h = r.f(0.16, 0.42);
      nos(g, [x, 0, z], [x + r.f(-0.05, 0.05), h, z], 0.02, 0.02, '#4f6b3f', { cap: false });
      g.push().t(x, h, z);
      blob(g, 0.07, 0.05, 0.07, r.pick(['#d9ecff', '#f3e3ff', '#fff3d0']), { seg: 5, n: 3 });
      g.pop();
    }
    for (let i = 0; i < 5; i++) {
      g.push().t(r.f(-1.8, 1.8), 0.12, r.f(-1.8, 1.8)).ry(r.f(0, 3));
      blob(g, r.f(0.14, 0.32), 0.17, 0.2, B, { seg: 6, n: 4, amp: 0.3, s: s + i });
      g.pop();
    }
  },
  // kosmonaut se vrátil; poklop je otevřený zevnitř
  kapsle(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      T = (p: V3): C3 => {
        const a = nz2(Math.atan2(p[2], p[0]) * 2 + s, p[1] * 0.7, s);
        return mx(dk('#8a7a63', lp(0.7, 1.15, a)), '#1c1714', 0.85 * sst(1.5, 0.2, p[1] + a * 0.9));
      };
    // spálená tráva a vyrytá hlína
    rot(
      g,
      [
        [1.65, 0.015],
        [0.1, 0.03]
      ],
      p => mx('#17120e', '#3a2c20', nz2(p[0] * 2 + s, 1, p[2] * 2)),
      { seg: 18 }
    );
    g.push().t(0, 0.02, 0).rz(-0.13).rx(0.05);
    rot(
      g,
      [
        [0, 0],
        [0.8, 0.03],
        [1.16, 0.2],
        [1.22, 0.42],
        [1.14, 0.9],
        [0.96, 1.5],
        [0.72, 1.98],
        [0.52, 2.18],
        [0, 2.24]
      ],
      T,
      { seg: 20 }
    );
    rot(
      g,
      [
        [1.235, 0.4],
        [1.25, 0.47],
        [1.215, 0.54]
      ],
      '#4b4034',
      { seg: 20 }
    );
    // průzory a nápis
    for (const a of [0.45, 2.7]) {
      g.push().ry(a).t(0, 1.18, 1.06).rx(-0.28);
      valec(g, [0, 0, 0], [0, 0, 0.09], 0.2, '#5d5344', 12);
      const [k, e] = zar('#ffc27a', 1.3);
      rot2(g, 0.14, 0.095, on ? k : '#1a2228', on ? e : -0.7);
      g.pop();
    }
    // poklop odklopený na zem, uvnitř světlo
    g.push().ry(-0.42).t(0, 0.34, 1.21).rx(-0.2);
    const [c, e] = zar('#ffb35a', 1.25);
    q4(
      g,
      [-0.36, 0, 0.05],
      [0.36, 0, 0.05],
      [0.33, 0.86, 0.02],
      [-0.33, 0.86, 0.02],
      on ? c : '#0f0d0b',
      undefined,
      on ? mx(c, '#fff0c0', 0.2) : '#0f0d0b',
      undefined,
      on ? e : 0,
      0
    );
    for (const [a, b] of [
      [
        [-0.4, 0],
        [-0.36, 0.9]
      ],
      [
        [0.4, 0],
        [0.36, 0.9]
      ],
      [
        [-0.38, 0.9],
        [0.38, 0.9]
      ]
    ] as [number, number][][])
      nos(g, [a[0], a[1], 0.06], [b[0], b[1], 0.03], 0.08, 0.1, '#6a5c49');
    g.pop();
    g.pop();
    kv(g, -0.75, 0.02, 1.36, 0.78, 0.09, 0.82, T, { ry: 0.5, rx: 0.08 });
    // rukavice na trávě
    kv(g, 0.95, 0.02, 1.32, 0.24, 0.1, 0.16, '#c9c3b2', { ry: 0.7 });
  },
  // splasklý vrchlík ještě drží vzduch
  padak(g, r) {
    const s = r.f(0, 40),
      N = 14;
    patch(
      g,
      42,
      9,
      (u, v) => {
        const a = -u * TAU,
          R = (1 - v) * (1 + (nz(Math.cos(a) * 1.5 + s, Math.sin(a) * 1.5) - 0.5) * 0.5),
          vl = 0.55 + 0.45 * Math.cos(a * N),
          y = 0.06 + (0.22 + 0.85 * nz2(Math.cos(a) * R * 1.9 + s, Math.sin(a) * R * 1.9 + s)) * sst(1, 0.55, R) * lp(1, vl, 0.35 * R);
        return [Math.cos(a) * R * 5.2, y, Math.sin(a) * R * 3.6];
      },
      (p, u) => {
        const k = Math.floor((((u ?? 0) * N) % 1) * 2);
        return dk(k ? '#c8542c' : '#ded6c2', lp(0.72, 1.14, nz2(p[0] * 1.3 + s, p[1] * 3, p[2] * 1.3)));
      },
      { wrap: true, both: true }
    );
    for (let i = 0; i < 9; i++) {
      const a = lp(-0.7, 0.7, i / 8);
      lano(g, [Math.cos(a) * 4.6, 0.12, Math.sin(a) * 3.2], [5.4, 0.03, r.f(-0.3, 0.3)], 0.02, 0.012, '#cfc7b2', 3);
    }
  },
  // výloha beze skla: stojí a dívá se
  figurina(g, r) {
    const T = r.pick(['#d8c3a5', '#cbb293', '#c9a98a']),
      S = r.pick(['#6d3b32', '#38506a', '#5a6b3c', '#7a6a3a', '#54415f']),
      sukne = r.ch(0.5),
      z = r.f(-0.06, 0.06);
    const t = zatek(T, { s: r.f(0, 40), f: 3, k: 0.35 }),
      st = zatek(S, { s: r.f(0, 40), f: 3, k: 0.4 });
    valec(g, [0, 0, 0], [0, 0.05, 0], 0.28, '#3a3631', 12);
    g.push().t(0, 0.05, 0).rz(z);
    for (const m of [-1, 1]) {
      pipe(
        g,
        [
          [m * 0.09, 0, 0],
          [m * 0.1, 0.42, 0.01],
          [m * 0.09, 0.84, 0]
        ],
        [0.045, 0.058, 0.082],
        sukne ? t : st,
        { seg: 7 }
      );
      // ruce drží tak, jak je kdosi nechal
      const zv = r.f(0, 1) < 0.25 ? 0.5 : 0;
      pipe(
        g,
        [
          [m * 0.2, 1.36, 0],
          [m * 0.27, 1.12 + zv * 0.2, 0.04 + zv * 0.2],
          [m * (0.27 - zv * 0.1), 0.86 + zv, 0.12 + zv * 0.3]
        ],
        [0.052, 0.045, 0.034],
        (p: V3) => (p[1] > 1.1 ? st(p) : t(p)),
        { seg: 6, cap: true }
      );
    }
    if (sukne)
      rot(
        g,
        [
          [0.27, 0.46],
          [0.2, 0.75],
          [0.14, 0.95]
        ],
        st,
        { seg: 12, both: true }
      );
    g.push().t(0, 1.15, 0);
    blob(g, 0.19, 0.32, 0.12, st, { seg: 9, n: 6, pow: 0.85 });
    g.pop();
    valec(g, [0, 1.4, 0], [0, 1.52, 0], 0.045, t, 7);
    g.push().t(0, 1.62, 0.01);
    blob(g, 0.092, 0.125, 0.105, t, { seg: 9, n: 7 });
    g.pop();
    g.pop();
  },
  // příhradový stožár s červenými světly, u paty domek s pultem
  stozar(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      H = 33,
      C = (p: V3): C3 => zatek(Math.floor(p[1] / 4.2) % 2 ? '#c2bba9' : '#a33a2a', { s, f: 1.2, k: 0.5 })(p);
    for (const [x, z] of [
      [-0.8, -0.8],
      [0.8, -0.8],
      [0.8, 0.8],
      [-0.8, 0.8]
    ])
      kv(g, x, 0, z, 0.7, 0.5, 0.7, zatek('#8d877a', { s, low: 0.6 }), { b: 0.05 });
    mriz(g, mezi(roh(-0.8, 0.8, -0.8, 0.8, 0.45), roh(-0.22, 0.22, -0.22, 0.22, H - 3)), 19, 0.12, 0.085, C);
    zebrik(g, [0, 0.6, 0.86], [0, H - 3.4, 0.28], 0.34, 58, '#4d4a45', [1, 0, 0], 0.03);
    valec(g, [0, H - 3, 0], [0, H, 0], 0.07, '#b7b0a0', 7);
    // plošiny a zářiče
    for (const y of [11, 21]) {
      rot(
        g,
        [
          [1.15, y],
          [1.15, y + 0.08],
          [0.2, y + 0.08]
        ],
        '#5a5650',
        { seg: 10, flat: true }
      );
      zabradli(
        g,
        Array.from({ length: 11 }, (_, i) => [Math.cos((i / 10) * TAU) * 1.1, y + 0.08, Math.sin((i / 10) * TAU) * 1.1] as V3),
        0.8,
        '#6a665e',
        { krok: 1 }
      );
    }
    for (let k = 0; k < 4; k++) {
      const y = 24.5 + k * 1.6;
      for (const a of [0, 1, 2, 3]) {
        g.push()
          .t(0, y, 0)
          .ry((a * PI) / 2);
        nos(g, [0, 0, 0.3], [0, 0, 1.2], 0.05, 0.05, '#8d8a80');
        nos(g, [-0.55, 0, 1.2], [0.55, 0, 1.2], 0.05, 0.05, '#c9c4b6');
        g.pop();
      }
    }
    for (const [x, z] of [
      [-2.3, -2.3],
      [2.3, -2.3],
      [2.3, 2.3],
      [-2.3, 2.3]
    ]) {
      kv(g, x, 0, z, 0.5, 0.36, 0.5, '#7d786c', { b: 0.04 });
      lano(g, [x, 0.34, z], [x * 0.2, 14, z * 0.2], 0.18, 0.02, '#26231f', 7);
      lano(g, [x, 0.34, z], [x * 0.13, 23, z * 0.13], 0.3, 0.018, '#26231f', 7);
    }
    for (const [y, R] of [
      [11.4, 0.75],
      [21.4, 0.66],
      [H + 0.1, 0]
    ])
      for (const m of R ? [-1, 1] : [0]) svitidlo(g, m * R, y, R ? 0.6 : 0, 0.3, '#ff4a34', on, 2.4);
    // domek obsluhy
    g.push().t(1.35, 0, 1.55);
    kv(g, 0, 0, 0, 1.5, 1.9, 1.1, zatek('#8f9a90', { s, low: 0.8 }), { b: 0.02 });
    nos(g, [-0.9, 1.98, 0], [0.9, 1.98, 0], 1.4, 0.1, '#4a4640', { n: 2 });
    g.push().t(-0.28, 0.85, 0.62);
    okno(g, r, 0.5, 0.55, { sv: on, nx: 2, ny: 1, hl: 0.05 });
    g.pop();
    kv(g, 0.36, 0, 0.545, 0.5, 1.45, 0.04, '#4d5a52', { plain: true });
    g.pop();
  },
  // trup z poloviny ve vodě; v poklopu věže svítí
  ponorka(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      B = (p: V3): C3 => {
        const a = nz2(p[0] * 0.8 + s, p[1] * 0.5, p[2]);
        return mx(mx(dk('#2c3438', lp(0.75, 1.3, a)), '#6d4a36', 0.7 * sst(1.15, 0.2, p[1] + a * 0.7)), '#55655c', 0.35 * sst(0.7, 0.9, a));
      };
    patch(
      g,
      16,
      26,
      (u, v) => {
        const a = -u * TAU,
          x = lp(-12.8, 12.8, v),
          k = v < 0.1 ? Math.sqrt(sst(-0.004, 0.13, v)) : v > 0.72 ? Math.sqrt(Math.max(0, 1 - ((v - 0.72) / 0.283) ** 2)) : 1;
        return [x, 0.55 + Math.sin(a) * 1.95 * k, Math.cos(a) * 2.35 * k];
      },
      B,
      { wrap: true }
    );
    // paluba, poklopy, lana
    kv(g, 0.6, 2.36, 0, 19.5, 0.22, 1.5, zatek('#3a4244', { s, f: 0.7 }), { b: 0.05 });
    for (const x of [-7.4, -4.6, 7.2]) {
      valec(g, [x, 2.56, 0], [x, 2.68, 0], 0.44, '#525c5c', 12);
      valec(g, [x, 2.68, 0], [x, 2.72, 0], 0.32, '#6a7472', 10);
    }
    zabradli(
      g,
      [
        [-9, 2.58, 0.7],
        [-1.2, 2.58, 0.7]
      ],
      0.75,
      '#7c857f',
      { krok: 1.3, r, chybi: 0.18 }
    );
    zabradli(
      g,
      [
        [4.2, 2.58, 0.7],
        [9.4, 2.58, 0.7]
      ],
      0.75,
      '#7c857f',
      { krok: 1.3, r, chybi: 0.18 }
    );
    // věž
    g.push().t(1.6, 2.5, 0);
    rot2x(g, 2.15, 0.82, 2.5, zatek('#333c40', { s, f: 0.9 }));
    for (const z of [-0.3, 0.3]) valec(g, [-0.4 + z, 2.4, z * 0.5], [-0.4 + z, r.f(3.4, 4.1), z * 0.5], 0.08, '#8a918c', 8);
    valec(g, [0.7, 2.4, 0], [0.7, 3.1, 0], 0.16, '#59625f', 9);
    svitidlo(g, 0.7, 3.2, 0, 0.13, '#ff5a40', on, 1.7);
    for (let i = 0; i < 4; i++) {
      g.push().t(-1.1 + i * 0.62, 1.62, 0.83);
      const [c, e] = zar('#ffc27a', 1.2);
      rot2(g, 0.13, 0.02, on ? c : '#131a1e', on ? e : -0.6);
      g.pop();
    }
    kv(g, -0.1, 0.1, 0.8, 0.62, 1.25, 0.06, on ? zar('#ffb35a', 1.1)[0] : '#14181a', { plain: true, e: on ? zar('#ffb35a', 1.1)[1] : 0 });
    zebrik(g, [1.1, 0, 0.88], [1.1, 2.4, 0.84], 0.36, 8, '#7c857f', [1, 0, 0]);
    g.pop();
    // kormidla na zádi
    for (const m of [-1, 1]) kv(g, -10.9, 0.62, m * 2.2, 1.7, 0.16, 1.5, B);
    kv(g, -11.7, 1.6, 0, 1.6, 1.9, 0.16, B);
    // lano ke břehu
    lano(g, [8.6, 2.7, 0.8], [10.4, 0.05, 2.9], 0.3, 0.035, '#8a7a58', 7);
    lano(g, [-8.2, 2.7, 0.8], [-9.6, 0.05, 2.9], 0.3, 0.035, '#8a7a58', 7);
  },
  // přistálo na břicho; světla v oknech ještě jdou
  letoun(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      B = (p: V3): C3 => {
        const y = p[1],
          a = nz2(p[0] * 0.7 + s, y * 0.8, p[2] + s);
        let c = y > 2.32 ? dk('#d3cfc2', lp(0.82, 1.08, a)) : y > 1.86 ? dk('#3f6076', lp(0.8, 1.15, a)) : dk('#8d918c', lp(0.68, 1.1, a));
        if (y < 0.9) c = mx(c, '#4a3526', 0.7 * sst(0.9, 0.1, y));
        return mx(c, '#2b2622', 0.5 * sst(0.66, 0.86, a));
      },
      R = 1.62;
    mound(g, 11, 2.6, 0.4, zatek('#3a2f25', { s }), { seg: 20, n: 3, s });
    g.push().t(0, 0.1, -2.4).rz(0.025).rx(0.05);
    patch(
      g,
      18,
      30,
      (u, v) => {
        const a = -u * TAU,
          x = lp(-11.4, 11.6, v),
          k = v > 0.86 ? Math.sqrt(Math.max(0, 1 - ((v - 0.86) / 0.141) ** 2)) : v < 0.26 ? lp(0.26, 1, sst(-0.02, 0.27, v)) : 1,
          zd = v < 0.26 ? (0.26 - v) * 3.6 : 0;
        return [x, 1.62 + zd + Math.sin(a) * R * k, Math.cos(a) * R * k];
      },
      B,
      { wrap: true }
    );
    // okénka
    for (let i = 0; i < 22; i++) {
      const x = -6.6 + i * 0.66,
        sv = on && !r.ch(0.22),
        [c, e] = zar(i % 7 ? '#ffc27a' : '#9fd8ff', 1.15);
      if (i === 13) continue;
      g.push()
        .t(x, 2.16, Math.sqrt(R * R - 0.54 ** 2) + 0.03)
        .rx(-0.32);
      kv(g, 0, -0.16, -0.02, 0.28, 0.36, 0.04, '#6f736e', { plain: true });
      q4(
        g,
        [-0.1, -0.12, 0.03],
        [0.1, -0.12, 0.03],
        [0.1, 0.16, 0.03],
        [-0.1, 0.16, 0.03],
        sv ? c : '#1a2329',
        undefined,
        undefined,
        undefined,
        sv ? e : -0.7,
        0
      );
      g.pop();
    }
    // otevřené dveře a skluzavka
    g.push().t(1.98, 1.02, R * 0.99);
    const [dc, de] = zar('#ffb35a', 1.2);
    q4(
      g,
      [-0.42, 0, 0.05],
      [0.42, 0, 0.05],
      [0.4, 1.55, -0.2],
      [-0.4, 1.55, -0.2],
      on ? dc : '#0d0c0b',
      undefined,
      undefined,
      undefined,
      on ? de : 0,
      0
    );
    patch(
      g,
      4,
      7,
      (u, v) => [lp(-0.46, 0.46, u), lp(-0.95, 0.06, v) + Math.abs(u - 0.5) * 0.36 + 0.06 * Math.sin(v * 9), lp(2.9, 0.12, v)],
      p => dk('#c8703a', lp(0.8, 1.12, nz2(p[0] * 2, p[1] * 2, p[2] * 2))),
      { both: true }
    );
    g.pop();
    // kabina
    for (let i = 0; i < 4; i++) {
      const a = lp(-0.75, 0.75, i / 3);
      g.push()
        .t(10.15 - Math.abs(a) * 0.35, 2.55, Math.sin(a) * 1.05)
        .ry(PI / 2 - a)
        .rx(-0.72);
      q4(g, [-0.24, -0.2, 0.06], [0.24, -0.2, 0.06], [0.2, 0.22, 0.06], [-0.2, 0.22, 0.06], '#141c22', undefined, '#41525c', undefined, -0.8, 0);
      g.pop();
    }
    // ocasní plocha
    ploutev(g, B, [
      [-11.2, 2.9],
      [-8.2, 2.9],
      [-9.9, 5.9],
      [-11.7, 5.9]
    ]);
    kv(g, -10.9, 5.7, 0, 1.5, 0.12, 5, B, { b: 0.04 });
    // motory u ocasu
    for (const m of [-1, 1]) {
      valec(g, [-9.1, 2.5, m * 1.95], [-6.4, 2.35, m * 1.95], 0.5, B, 12, { R2: 0.56 });
      g.push()
        .t(-6.38, 2.35, m * 1.95)
        .ry(PI / 2);
      rot2(g, 0.46, 0.02, '#17181a', 0);
      g.pop();
    }
    g.pop();
    // křídlo k divákovi leží na zemi, druhé se ulomilo
    g.push().t(0.4, 0.85, -0.9);
    q5(g, B, [1.9, 0, 0], [-1.7, 0, 0], [-3.4, -0.55, 7], [-2.1, -0.55, 7], 0.2);
    g.pop();
    for (let i = 0; i < 7; i++)
      kv(g, r.f(-9, 9), 0.02, r.f(2.4, 5.8), r.f(0.3, 0.9), r.f(0.05, 0.2), r.f(0.2, 0.6), i % 2 ? B : '#8a6b46', {
        ry: r.f(0, 3),
        rz: r.f(-0.2, 0.2)
      });
  },
  // kopule s otevřenou štěrbinou, dalekohled kouká ven
  kopule(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      Z = zatek('#c3bba6', { s, f: 0.8, low: 1.1 }),
      P = zatek('#7f8b8c', { s, f: 0.7, k: 0.65, spina: '#5d3c28' });
    rot(
      g,
      [
        [4.3, 0],
        [4.3, 0.5],
        [4, 0.56],
        [4, 3.9],
        [4.25, 4],
        [4.25, 4.35],
        [4.1, 4.4]
      ],
      Z,
      { seg: 26 }
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      g.push().ry(a).t(0, 1.7, 4.12);
      if (i !== 7) {
        okno(g, r, 0.8, 1.4, { sv: on && r.ch(0.55), nx: 1, ny: 3, hl: 0.1 });
      }
      g.pop();
    }
    // dveře
    kv(g, 0.4, 0, 4.02, 1.3, 2.5, 0.14, '#5b4632', { b: 0.03 });
    kv(g, 0.4, 2.55, 4.3, 1.9, 0.12, 0.9, '#6a665c', { b: 0.02 });
    svitidlo(g, 1.35, 2.2, 4.2, 0.12, '#ffb45c', on, 1.4);
    // kopule ze segmentů, štěrbina míří doprava dopředu
    const A = PI * 0.25,
      n = 26,
      m = 9;
    patch(
      g,
      n,
      m,
      (u, v) => {
        const a = A + 0.17 + u * (TAU - 0.34),
          b = (v * PI) / 2;
        return [Math.sin(a) * 4.12 * Math.cos(b), 4.38 + 4.1 * Math.sin(b), Math.cos(a) * 4.12 * Math.cos(b)];
      },
      (p, u) => dk(P(p), Math.round((u ?? 0) * n) % 2 ? 0.92 : 1.06),
      { both: true }
    );
    const [sc, se] = zar('#ffb865', 0.85, 0.28);
    patch(
      g,
      2,
      8,
      (u, v) => {
        const a = A - 0.17 + u * 0.34,
          b = (v * PI) / 2;
        return [Math.sin(a) * 3.7 * Math.cos(b), 4.38 + 3.7 * Math.sin(b), Math.cos(a) * 3.7 * Math.cos(b)];
      },
      on ? sc : '#15130f',
      { e: on ? se : 0, both: true }
    );
    for (const k of [-0.19, 0.19])
      pipe(
        g,
        Array.from({ length: 9 }, (_, i) => {
          const b = (i / 8) * (PI / 2);
          return [
            Math.sin(A + k * Math.cos(b * 0.6)) * 4.2 * Math.cos(b),
            4.38 + 4.2 * Math.sin(b),
            Math.cos(A + k * Math.cos(b * 0.6)) * 4.2 * Math.cos(b)
          ] as V3;
        }),
        0.1,
        '#4f5653',
        { seg: 5 }
      );
    // tubus
    g.push().t(0, 4.8, 0).ry(A).rx(-0.72);
    valec(g, [0, 0, 0.6], [0, 0, 5.1], 0.55, zatek('#d5cdb8', { s, k: 0.4 }), 14, { R2: 0.62 });
    valec(g, [0, 0, 4.9], [0, 0, 5.2], 0.68, '#3c403d', 14);
    g.push().t(0, 0, 5.21);
    rot2(g, 0.55, 0.01, '#26404c', -0.9);
    g.pop();
    g.pop();
  },
  // vyvrácený strom; u kořenů hlína, větve ulámané
  kmen(g, r) {
    const s = r.f(0, 40),
      B = (p: V3): C3 =>
        mx(
          dk('#5a4736', lp(0.6, 1.25, nz2(p[0] * 1.2 + s, p[1] * 6, p[2] * 6))),
          '#8a7a62',
          0.5 * sst(0.6, 0.85, nz2(p[0] * 0.6, p[1] * 3 + s, p[2] * 3))
        );
    pipe(
      g,
      [
        [-3.5, 0.42, 0],
        [-1.6, 0.38, 0.05],
        [0.6, 0.34, -0.04],
        [2.6, 0.27, 0.05],
        [3.9, 0.2, 0]
      ],
      [0.4, 0.32, 0.27, 0.19, 0.08],
      B,
      { seg: 9, cap: true }
    );
    for (let i = 0; i < 9; i++) {
      const a = r.f(-0.3, PI + 0.3),
        L = r.f(0.35, 0.85);
      pipe(
        g,
        [
          [-3.45, 0.42, 0],
          [-3.75, 0.42 + Math.sin(a) * L * 0.6, Math.cos(a) * L * 0.6],
          [-3.85, 0.4 + Math.sin(a) * L, Math.cos(a) * L]
        ],
        [0.14, 0.09, 0.02],
        B,
        { seg: 5 }
      );
    }
    for (let i = 0; i < 7; i++) {
      const x = -1.8 + i * 0.75,
        a = r.f(0.3, PI - 0.3),
        L = r.f(0.25, 0.8);
      pipe(
        g,
        [
          [x, 0.36, 0],
          [x + 0.25, 0.36 + Math.sin(a) * L, Math.cos(a) * L]
        ],
        [0.06, 0.02],
        B,
        { seg: 4, cap: true }
      );
    }
    g.push().t(-3.6, 0, 0);
    mound(g, 0.42, 0.5, 0.26, zatek('#2e241b', { s }), { s, n: 2 });
    g.pop();
  },
  kotva(g, r) {
    const s = r.f(0, 40),
      B = zatek('#4a4542', { s, f: 2.4, spina: REZ, k: 0.75 });
    kv(g, 0, 0, -0.16, 1.7, 0.34, 0.6, zatek('#8d877a', { s, low: 0.4 }), { b: 0.04 });
    g.push().t(0, 0.3, 0.02).rx(-0.13).rz(0.1);
    nos(g, [0, 0.05, 0], [0, 1.62, 0], 0.15, 0.15, B, { n: 3 });
    nos(g, [-0.5, 1.4, 0], [0.5, 1.4, 0], 0.1, 0.1, B, { n: 2 });
    for (const m of [-1, 1]) {
      svitidlo(g, m * 0.54, 1.4, 0, 0.085, '#4a4542', false);
      pipe(
        g,
        crv(
          [
            [0, 0.02, 0],
            [m * 0.42, 0.14, 0],
            [m * 0.7, 0.52, 0]
          ],
          6
        ),
        [0.12, 0.115, 0.11, 0.1, 0.085, 0.07, 0.05],
        B,
        { seg: 7, cap: true }
      );
      kv(g, m * 0.66, 0.42, 0, 0.3, 0.28, 0.07, B, { rz: m * -0.5 });
    }
    g.push().t(0, 1.78, 0);
    kolo(g, 0.17, 0.05, B, { lou: 0, seg: 12, naboj: 0.001 });
    g.pop();
    g.pop();
    for (let i = 0; i < 6; i++) {
      g.push()
        .t(-0.12 + i * 0.16, 0.05 + (i ? 0 : 0.5), 0.34 + Math.sin(i * 1.4) * 0.07)
        .rx(i % 2 ? PI / 2 : 0.3);
      kolo(g, 0.1, 0.035, B, { lou: 0, seg: 9, naboj: 0.001 });
      g.pop();
    }
  },
  schranka(g, r) {
    const s = r.f(0, 40),
      B = zatek('#35597c', { s, f: 2.6, k: 0.55 });
    nos(g, [0, 0, -0.08], [0, 1.02, -0.08], 0.09, 0.09, KOV);
    kv(g, 0, 0.86, 0, 0.46, 0.58, 0.28, B, { b: 0.03 });
    nos(g, [-0.27, 1.47, 0.01], [0.27, 1.47, 0.01], 0.38, 0.06, '#28445f');
    kv(g, 0, 1.31, 0.142, 0.34, 0.05, 0.02, '#0e1317', { plain: true });
    kv(g, 0, 0.99, 0.142, 0.3, 0.2, 0.012, '#d9cfae', { plain: true });
    // dopis, který už někdo nestihl vyzvednout
    kv(g, 0.06, 1.33, 0.15, 0.2, 0.1, 0.012, '#efe6cc', { rz: 0.2, rx: 0.4, plain: true });
  },
  // pruhovaný stan, vlaječky a rozsvícený vchod
  sapito(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      N = 18,
      P = (p: V3): C3 => {
        const a = (Math.atan2(p[2], p[0]) / TAU + 1) % 1;
        return dk(
          Math.floor(a * N) % 2 ? '#a8402e' : '#d9ceb2',
          lp(0.72, 1.12, nz2(p[0] * 0.7 + s, p[1] * 0.5, p[2] * 0.7)) * lp(0.75, 1, sst(0, 1.4, p[1]))
        );
      };
    rot(
      g,
      [
        [5.15, 0],
        [5.2, 1],
        [5.25, 2.3]
      ],
      P,
      { seg: 36, a0: -PI / 2 + 0.24, a1: -PI / 2 + TAU - 0.24, both: true }
    );
    rot(
      g,
      [
        [5.5, 2.15],
        [5.35, 2.42],
        [4.1, 3.4],
        [2.7, 4.75],
        [1.4, 6.4],
        [0.55, 7.7],
        [0.12, 8.2]
      ],
      P,
      { seg: 36, both: true }
    );
    valec(g, [0, 7.8, 0], [0, 9, 0], 0.06, '#8a7a58', 6);
    kv(g, 0.34, 8.55, 0, 0.62, 0.36, 0.02, '#d9a441', { plain: true });
    // cípy lemu
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * TAU,
        b = ((i + 1) / 36) * TAU,
        m = (a + b) / 2,
        R = 5.5,
        c = P([Math.cos(m) * R, 2, Math.sin(m) * R]);
      t3(g, [Math.cos(b) * R, 2.16, Math.sin(b) * R], [Math.cos(a) * R, 2.16, Math.sin(a) * R], [Math.cos(m) * R, 1.82, Math.sin(m) * R], c, c, c);
      t3(g, [Math.cos(a) * R, 2.16, Math.sin(a) * R], [Math.cos(b) * R, 2.16, Math.sin(b) * R], [Math.cos(m) * R, 1.82, Math.sin(m) * R], c, c, c);
    }
    // vchod: rozhrnutá plachta a za ní světlo
    const [c, e] = zar('#ffb35a', 1.05);
    q4(
      g,
      [-1.2, 0, 4.7],
      [1.2, 0, 4.7],
      [0.9, 2.5, 4.7],
      [-0.9, 2.5, 4.7],
      on ? c : '#120e0b',
      undefined,
      on ? mx(c, '#ffe9b0', 0.25) : '#120e0b',
      undefined,
      on ? e : 0,
      0
    );
    for (const m of [-1, 1]) {
      nos(g, [m * 1.35, 0, 5.4], [m * 1.35, 2.9, 5.4], 0.12, 0.12, '#8a7a58');
      patch(
        g,
        5,
        5,
        (u, v) => [m * lp(1.3, 0.55 + 0.62 * Math.abs(v - 0.42), u), lp(0, 2.5, v), 5.05 + 0.1 * Math.sin(u * 9)],
        p => dk(m > 0 ? '#a8402e' : '#d9ceb2', lp(0.7, 1.1, nz2(p[0] * 3, p[1], s))),
        { both: true }
      );
    }
    kv(g, 0, 2.86, 5.42, 3.1, 0.62, 0.1, '#7a2f24', { b: 0.02 });
    g.push().t(0, 3, 5.49);
    napis(g, 'ЦИРК', 0.36, '#ffe0a0', { e: on ? 1.1 : 0 } as any);
    g.pop();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.5;
      sviticky(g, [0, 8, 0], [Math.cos(a) * 5.4, 2.4, Math.sin(a) * 5.4], 0.32, 9, on, i);
    }
  },
  // věž na kůlech, stojí i ve vodě
  vrtna_vez(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      K1 = zatek('#6a5a48', { s, f: 1.3, spina: '#2a2119', k: 0.6 }),
      D = zatek(DR, { s, f: 1.4 });
    for (const x of [-2.6, 0, 2.6]) for (const z of [-2.6, 0, 2.6]) valec(g, [x, -0.5, z], [x, 1.5, z], 0.15, zatek('#3d3127', { s }), 7);
    for (let i = 0; i < 12; i++) if (!r.ch(0.06)) kv(g, -2.75 + i * 0.5, 1.46, 0, 0.44, 0.1, 5.9, D, { b: 0.01, rz: r.f(-0.01, 0.01) });
    g.push().t(0, 1.56, 0);
    mriz(g, mezi(roh(-1.9, 1.9, -1.9, 1.9, 0), roh(-0.5, 0.5, -0.5, 0.5, 14.6)), 9, 0.2, 0.13, K1, { chybi: (i, k) => i === 1 && k === 0 });
    kv(g, 0, 14.6, 0, 1.6, 0.14, 1.6, D);
    kolo2(g, 0, 15.1, 0, 0.42, K1);
    valec(g, [0, 0.2, 0], [0, 14.5, 0], 0.08, '#3c3b38', 7);
    zebrik(g, [1.75, 0.2, 1.72], [0.5, 14.2, 0.52], 0.36, 26, K1, [0.7, 0, -0.7]);
    // naviják a sudy
    valec(g, [-1.4, 0.55, -0.9], [-0.1, 0.55, -0.9], 0.42, zatek('#54504a', { s }), 12);
    kv(g, 1.05, 0, -0.9, 0.9, 0.95, 0.8, zatek('#5f6c5e', { s, f: 2 }), { b: 0.04 });
    for (let i = 0; i < 3; i++)
      valec(g, [2.35, 0, 0.3 + i * 0.75], [2.35, 0.85, 0.3 + i * 0.75], 0.3, zatek(i % 2 ? '#7a3f2c' : '#3f5560', { s: s + i, f: 2 }), 10);
    g.pop();
    zabradli(
      g,
      [
        [-2.9, 1.56, 2.9],
        [2.9, 1.56, 2.9],
        [2.9, 1.56, -2.9]
      ],
      0.95,
      '#6a665e',
      { krok: 1.45, r, chybi: 0.12 }
    );
    svitidlo(g, 1.2, 4.4, 1.7, 0.15, '#ffb45c', on, 1.4);
    svitidlo(g, 0, 17.3, 0, 0.17, '#ff5a40', on, 1.8);
  },
  girlanda(g, r, o) {
    const s = r.int(0, 4),
      D = zatek('#6b5437', { s: r.f(0, 40), f: 2 });
    for (const x of [-3.2, 3.2]) {
      nos(g, [x, 0, 0], [x + r.f(-0.06, 0.06), 3.6, 0], 0.09, 0.09, D, { n: 2 });
      kv(g, x, 0, 0, 0.32, 0.16, 0.32, '#5a544a');
    }
    sviticky(g, [-3.2, 3.5, 0], [3.2, 3.5, 0], 0.62, 13, !!o.on, s);
    // vlaječky z hadrů
    for (let i = 1; i < 9; i++) {
      const t = i / 9,
        x = lp(-3.2, 3.2, t),
        y = 3.42 - 0.22 * 4 * t * (1 - t),
        c = ['#a8402e', '#d9ceb2', '#3f6076', '#d9a441'][(i + s) % 4];
      t3(g, [x - 0.14, y, 0], [x, y - 0.3, 0.02], [x + 0.14, y, 0], c);
      t3(g, [x + 0.14, y, 0], [x, y - 0.3, 0.02], [x - 0.14, y, 0], c);
    }
    lano(g, [-3.2, 3.44, 0], [3.2, 3.44, 0], 0.22, 0.012, '#3a3226', 8);
  },
  svicky(g, r, o) {
    const on = !!o.on,
      n = r.int(5, 9);
    for (let i = 0; i < n; i++) {
      const a = r.f(0, TAU),
        R = r.f(0, 0.42),
        x = Math.cos(a) * R,
        z = Math.sin(a) * R,
        h = r.f(0.07, 0.24);
      if (r.ch(0.4)) valec(g, [x, 0, z], [x, h + 0.05, z], 0.07, '#6d8288', 7, { R2: 0.075 });
      valec(g, [x, 0, z], [x, h, z], 0.042, '#e6dcc0', 6);
      if (!on || r.ch(0.12)) continue;
      const [c, e] = zar('#ffc061', 1.9, 0.5);
      g.push().t(x, h + 0.06, z);
      rot(
        g,
        [
          [0.004, -0.05],
          [0.026, -0.01],
          [0.016, 0.05],
          [0, 0.1]
        ],
        c,
        { seg: 5, e, j: 0 }
      );
      g.pop();
    }
  },
  // stožár z trubek a čehokoli, co chytá signál
  antenky(g, r, o) {
    const s = r.f(0, 40),
      B = zatek('#7b766b', { s, f: 2 });
    kv(g, 0, 0, 0, 0.9, 0.3, 0.9, '#7d786c', { b: 0.04 });
    valec(g, [0, 0.2, 0], [0.12, 10.4, 0.05], 0.07, B, 7, { R2: 0.035 });
    for (const [x, z] of [
      [-1.3, -1.2],
      [1.35, -0.9],
      [0.1, 1.35]
    ])
      lano(g, [x, 0.03, z], [0.08, 7.4, 0.02], 0.12, 0.014, '#26231f', 5);
    const yagi = (y: number, a: number, L: number, n: number) => {
      g.push().t(0.06, y, 0.03).ry(a);
      nos(g, [0, 0, -0.35], [0, 0, L], 0.045, 0.045, B);
      for (let i = 0; i < n; i++) {
        const q = lp(0.62, 0.3, i / n);
        nos(g, [-q, 0, -0.25 + (i * L) / n], [q, 0, -0.25 + (i * L) / n], 0.028, 0.028, '#b9b3a4', { cap: false });
      }
      g.pop();
    };
    yagi(9.7, r.f(0.2, 0.9), 1.35, 7);
    yagi(8.4, r.f(2, 3), 1.05, 5);
    yagi(6.9, r.f(4, 5.4), 1.2, 6);
    // poklice místo talíře a cívka z hrnce
    g.push().t(0.1, 5.6, 0.12).ry(0.7).rx(-0.5);
    rot2(g, 0.42, 0.12, '#aab0ae', -0.4);
    g.pop();
    for (let i = 0; i < 5; i++) {
      g.push()
        .t(0.03, 3.1 + i * 0.13, 0)
        .rx(PI / 2);
      kolo(g, 0.26, 0.03, '#b0703a', { lou: 0, seg: 12, naboj: 0.001 });
      g.pop();
    }
    kv(g, 0.05, 1.35, 0.17, 0.46, 0.55, 0.26, zatek('#4f5a50', { s, f: 3 }), { b: 0.03 });
    for (let i = 0; i < 3; i++) svitidlo(g, -0.08 + i * 0.12, 1.72, 0.32, 0.035, i ? '#ffb45c' : '#7fe08a', !!o.on, 1.5);
    lano(g, [0.05, 1.4, 0.2], [0.9, 0.03, 1.2], 0.2, 0.02, '#1b1815', 5);
  },
  // parní buchar: rám, beran a na kovadlině žhavý kus
  buchar(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      B = zatek('#4a4f4c', { s, f: 1.1, spina: REZ, k: 0.6, low: 0.6 });
    kv(g, 0, 0, 0, 3.6, 0.35, 2.5, zatek('#5a5449', { s }), { b: 0.06 });
    for (const m of [-1, 1]) {
      pipe(
        g,
        crv(
          [
            [m * 1.5, 0.3, 0],
            [m * 1.35, 1.7, 0],
            [m * 0.95, 3, 0],
            [m * 0.6, 3.8, 0]
          ],
          8
        ),
        [0.42, 0.38, 0.34, 0.31, 0.3, 0.29, 0.28, 0.28, 0.28],
        B,
        { seg: 8 }
      );
      kv(g, m * 1.5, 0.3, 0, 0.95, 0.3, 1.3, B);
    }
    kv(g, 0, 3.6, 0, 1.75, 0.6, 0.95, B, { b: 0.06 });
    valec(g, [0, 4.1, 0], [0, 5.7, 0], 0.46, B, 14);
    valec(g, [0, 5.6, 0], [0, 5.8, 0], 0.56, '#6d6a62', 14);
    pipe(
      g,
      [
        [0.4, 5.2, 0],
        [1.3, 5.2, 0],
        [1.6, 4.6, -0.3],
        [1.7, 0.3, -0.8]
      ],
      0.1,
      zatek('#7a5b3c', { s }),
      { seg: 7 }
    );
    const zdvih = r.f(0.35, 0.75);
    valec(g, [0, 1.9 + zdvih, 0], [0, 3.8, 0], 0.13, '#a5a69e', 9);
    kv(g, 0, 1.35 + zdvih, 0, 0.8, 0.7, 0.72, zatek('#5d5f5a', { s, f: 2 }), { b: 0.05 });
    kv(g, 0, 0.32, 0, 1, 0.72, 0.9, B, { b: 0.06 });
    const [c, e] = zar('#ff8436', 1.7, 0.4);
    kv(g, 0.05, 1.04, 0, 0.72, 0.2, 0.32, on ? c : '#3a3029', { e: on ? e : 0, ry: 0.2, b: 0.03 });
    // kleště
    nos(g, [0.4, 1.14, 0.1], [1.75, 1.02, 0.9], 0.05, 0.05, '#2f2d2a');
    if (on)
      for (let i = 0; i < 9; i++) {
        g.push().t(r.f(-1.1, 1.1), r.f(0.36, 1.5), r.f(0.5, 1.2));
        rot2(g, 0.025, 0.01, c, e);
        g.pop();
      }
  },
  // bílá zvonice s modrou bání, nahoře visí zvony
  zvonice(g, r, o) {
    const s = r.f(0, 40),
      on = !!o.on,
      Z = zatek('#d6cfbd', { s, f: 0.8, low: 1.3 });
    kv(g, 0, 0, 0, 4.7, 0.5, 4.7, zatek('#8a8374', { s }), { b: 0.06 });
    krabice(g, 4.1, 4.1, 0.5, 7, Z, {
      krok: 0.9,
      w1: 3.9,
      d1: 3.9,
      cx: [[-0.55, 0.55], [-0.35, 0.35], [], []],
      cy: [2.9, 3.5, 4.9],
      dira: (S, x, y) => (S === 0 && Math.abs(x) < 0.55 && y < 2.9) || (S < 2 && Math.abs(x) < 0.35 && y > 3.5 && y < 4.9)
    });
    g.push().t(0, 0.5, 2.03);
    kv(g, 0, 0, -0.16, 1.1, 2.4, 0.08, '#4f3a28', { b: 0.02 });
    svitidlo(g, 0.82, 1.9, 0.12, 0.11, '#ffb45c', on, 1.4);
    g.pop();
    for (const S of [0, 1])
      strana(g, 3.98, 3.98, S, g => {
        g.push().t(0, 3.5, 0);
        okno(g, r, 0.7, 1.4, { sv: on, nx: 1, ny: 3, hl: 0.14 });
        g.pop();
      });
    kv(g, 0, 7, 0, 4.4, 0.3, 4.4, dk('#d6cfbd', 0.9), { b: 0.04 });
    // zvonové patro
    for (const x of [-1.65, 1.65]) for (const z of [-1.65, 1.65]) kv(g, x, 7.3, z, 0.62, 2.5, 0.62, Z, { b: 0.04 });
    kv(g, 0, 9.75, 0, 4.3, 0.42, 4.3, Z, { b: 0.05 });
    nos(g, [-1.6, 9.5, 0], [1.6, 9.5, 0], 0.18, 0.2, '#4f3a28');
    for (const [x, R] of [
      [-0.95, 0.36],
      [0, 0.58],
      [0.95, 0.42]
    ])
      zvonek(g, x, 9.36, 0, R);
    // báň
    const M = zatek('#39607c', { s, f: 1.2, k: 0.45 });
    rot(
      g,
      [
        [2.05, 10.15],
        [1.5, 10.5],
        [1.35, 11],
        [1.75, 11.6],
        [1.8, 12.2],
        [1.35, 12.9],
        [0.65, 13.5],
        [0.2, 14],
        [0.07, 14.5]
      ],
      M,
      { seg: 20 }
    );
    nos(g, [0, 14.4, 0], [0, 15.3, 0], 0.07, 0.07, '#c9a24a');
    nos(g, [-0.24, 15, 0], [0.24, 15, 0], 0.06, 0.06, '#c9a24a');
    lano(g, [0, 8.3, 0], [0.4, 0.9, 2.2], 0, 0.02, '#8a7a58', 1);
  }
};
/** Zvon zavěšený v bodě [x,y,z], R = poloměr věnce. */
function zvonek(g: Parameters<Kresli>[0], x: number, y: number, z: number, R: number) {
  const B = zatek('#8a6a35', { s: x * 3 + 7, f: 2, spina: '#3c5a4c', k: 0.6 });
  g.push().t(x, y - R * 1.9, z);
  rot(
    g,
    [
      [R, 0],
      [R * 0.86, R * 0.22],
      [R * 0.66, R * 0.75],
      [R * 0.56, R * 1.25],
      [R * 0.38, R * 1.55],
      [0, R * 1.62]
    ],
    B,
    { seg: 14, both: true }
  );
  valec(g, [0, R * 1.55, 0], [0, R * 1.95, 0], R * 0.16, '#3f3a33', 6);
  svitidlo(g, 0, -R * 0.02, 0, R * 0.16, '#4a4034', false);
  g.pop();
}
/** Kruhová deska čelem k +Z, vyklenutá o v. */
function rot2(g: Parameters<Kresli>[0], R: number, v: number, c: C3 | string, e: number) {
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      b = ((i + 1) / n) * TAU;
    t3(g, [0, 0, v], [Math.cos(a) * R, Math.sin(a) * R, 0], [Math.cos(b) * R, Math.sin(b) * R, 0], c, c, c, e, 0);
  }
}
/** Oválná věž (půdorys kapka): poloosy a × b, výška h. */
function rot2x(g: Parameters<Kresli>[0], a: number, b: number, h: number, c: (p: V3) => C3) {
  const n = 20,
    P = (u: number, k: number): [number, number] => {
      const q = -u * TAU;
      return [Math.cos(q) * a * k, Math.sin(q) * b * k * (1 - 0.25 * Math.cos(q))];
    };
  patch(
    g,
    n,
    3,
    (u, v) => {
      const [x, z] = P(u, lp(1.05, 0.96, v));
      return [x, v * h, z];
    },
    c,
    { wrap: true }
  );
  patch(
    g,
    n,
    1,
    (u, v) => {
      const [x, z] = P(u, 0.96 * (1 - v));
      return [x, h, z];
    },
    p => dk(c(p), 0.85),
    { wrap: true, flat: true }
  );
}
/** Svislá ploutev v rovině XY tloušťky 0.18. */
function ploutev(g: Parameters<Kresli>[0], c: (p: V3) => C3, P: [number, number][]) {
  const t = 0.09,
    A = P.map(([x, y]) => [x, y, t] as V3),
    B = P.map(([x, y]) => [x, y, -t] as V3),
    k = (p: V3) => c(p);
  q4(g, A[0], A[1], A[2], A[3], k(A[0]), k(A[1]), k(A[2]), k(A[3]));
  q4(g, B[1], B[0], B[3], B[2], k(B[1]), k(B[0]), k(B[3]), k(B[2]));
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    q4(g, A[i], B[i], B[j], A[j], dk(k(A[i]), 0.8), undefined, dk(k(A[j]), 0.9), undefined);
    q4(g, A[j], B[j], B[i], A[i], dk(k(A[i]), 0.8), undefined, dk(k(A[j]), 0.9), undefined);
  }
}
/** Deska z rohů a-b-c-d (nahoře proti směru hodin při pohledu shora) tloušťky t. */
function q5(g: Parameters<Kresli>[0], C: (p: V3) => C3, a: V3, b: V3, c: V3, d: V3, t: number) {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const L = (p: V3, q: V3, k: number): V3 => [lp(p[0], q[0], k), lp(p[1], q[1], k), lp(p[2], q[2], k)],
      A = L(a, d, i / n),
      B = L(b, c, i / n),
      B2 = L(b, c, (i + 1) / n),
      A2 = L(a, d, (i + 1) / n),
      s = (p: V3): C3 => mx(dk('#a9aaa2', 0.8 + 0.35 * nz2(p[0] * 2, p[2] * 2, 1)), '#4a3a2c', 0.3);
    q4(g, B, B2, A2, A, s(B), s(B2), s(A2), s(A));
    for (const [p, q] of [
      [A, A2],
      [B2, B]
    ])
      q4(g, [p[0], p[1] - t, p[2]], [q[0], q[1] - t, q[2]], q, p, dk(s(p), 0.6), undefined, dk(s(q), 0.8), undefined);
  }
  q4(g, [c[0], c[1] - t, c[2]], [d[0], d[1] - t, d[2]], d, c, '#6a665c');
  void C;
}
/** Kladka v ose X. */
function kolo2(g: Parameters<Kresli>[0], x: number, y: number, z: number, R: number, c: (p: V3) => C3) {
  g.push().t(x, y, z);
  kolo(g, R, 0.1, c, { lou: 5, seg: 14 });
  g.pop();
}
