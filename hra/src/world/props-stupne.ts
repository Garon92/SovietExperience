// Co na vybavení domova přibude s druhým a třetím stupněm. Kreslí se navrch na základní kus, půdorys zůstává stejný
// a všechno stojí na vlastních nohách: kus může stát i uprostřed místnosti, kde není zeď, na které by viselo.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { PI, TAU, V3, bb, blob, crv, disc, dk, hx, pipe, worn } from './props-street';
const Z0 = -0.48,
  MOSAZ = '#a88a48',
  MED = '#a8643a',
  KOV = '#8d9291',
  TMAVA = '#26241f';
type Kr = (g: GB, r: Rng, st: number, sviti: boolean) => void;
const tyc = (g: GB, q: number, c: string, ...p: V3[]) => pipe(g, p, q, c, { seg: 6 }),
  /** kulatý budík čelem do místnosti */
  budik = (g: GB, x: number, y: number, z: number, R: number, sviti = false) => {
    g.push().t(x, y, z);
    disc(g, R * 1.2, '#1a1815', { seg: 12 });
    g.t(0, 0, 0.004);
    disc(g, R, sviti ? '#e0b45a' : '#d9d2b8', { seg: 12, e: sviti ? 0.3 : 0 });
    g.t(0, 0, 0.004).rz(-0.7);
    g.box(R * 0.14, R * 0.8, 0.003, '#7a1f16');
    g.pop();
  },
  /** žárovka v plechovém stínidle, míří dolů */
  stinidlo = (g: GB, x: number, y: number, z: number, R: number, c: string, sviti: boolean) =>
    g.at(x, y, z, g => {
      g.cyl(R * 0.25, R, R * 0.75, c, { seg: 12 });
      g.at(0, 0.005, 0, g => g.sph(R * 0.42, sviti ? '#ffdf9c' : '#8a8474', { seg: 8, e: sviti ? 2.4 : 0 }));
    }),
  /** malý květináč nebo bedýnka se zelení */
  zelen = (g: GB, r: Rng, n: number, w: number, d: number, h: number, C: string[]) => {
    for (let i = 0; i < n; i++)
      g.at(((i + 0.5) / n - 0.5) * w + r.f(-0.02, 0.02), 0, r.f(-d / 2, d / 2), g =>
        blob(g, 0.06, h * r.f(0.7, 1.1), 0.06, r.pick(C), { seg: 6, n: 3, half: true })
      );
  };
export const STUPNE: Record<string, Kr> = {
  // 2: obezdívka, která drží teplo, a plechová zástěna; 3: kotlík s rozvodem topení pro celý vchod
  kamna(g, r, st) {
    const z = -0.12;
    for (const x of [-0.33, 0.33])
      for (let i = 0; i < 5; i++)
        g.at(x, i * 0.092, z - 0.02 + (i % 2) * 0.03, g => {
          for (const q of [-0.125, 0.125])
            g.at(0, 0, q, g => g.box(0.11, 0.084, 0.235, r.pick(['#8f4a33', '#9c5439', '#7f4230', '#a35c40']), { j: 0.06 }));
        });
    g.at(0, 0.02, Z0 + 0.03, g => bb(g, 0.9, 1.05, 0.015, worn('#6f7472', 0.2, { s: r.f(0, 40) }), { b: 0.004 }));
    if (st < 3) return;
    // vyrovnávací nádrž na dvou nohách, trubky k topení, budík a kohouty
    for (const x of [-0.42, -0.16]) tyc(g, 0.016, TMAVA, [x, 0.02, Z0 + 0.1], [x, 1.3, Z0 + 0.1]);
    g.push()
      .t(-0.46, 1.42, Z0 + 0.15)
      .rz(-PI / 2);
    g.cyl(0.125, 0.125, 0.36, hx('#587068'), { seg: 14, j: 0.04 });
    for (const y of [0.03, 0.31]) g.at(0, y, 0, g => g.cyl(0.132, 0.132, 0.022, MOSAZ, { seg: 14 }));
    g.pop();
    budik(g, -0.29, 1.42, Z0 + 0.29, 0.05);
    for (const [x, c] of [
      [0.36, MED],
      [0.44, '#7d3a2c']
    ] as [number, string][]) {
      tyc(g, 0.02, c, [x, 0.02, Z0 + 0.1], [x, 2.2, Z0 + 0.1]);
      g.at(x, 0.98, Z0 + 0.13, g => {
        g.push().rx(PI / 2);
        g.cyl(0.05, 0.05, 0.02, '#a03a28', { seg: 10 });
        g.pop();
      });
    }
    tyc(
      g,
      0.018,
      MED,
      ...crv(
        [
          [-0.12, 1.42, Z0 + 0.13],
          [0.1, 1.42, Z0 + 0.1],
          [0.36, 1.5, Z0 + 0.1]
        ],
        6
      )
    );
    tyc(
      g,
      0.018,
      '#7d3a2c',
      ...crv(
        [
          [-0.3, 1.3, Z0 + 0.13],
          [-0.3, 0.9, Z0 + 0.1],
          [-0.2, 0.62, z - 0.12]
        ],
        6
      )
    );
  },
  // 2: lampa, bruska a šuplíčky na šroubky; 3: stojanová vrtačka a svěrák na hřídele
  ponk(g, r, st, sviti) {
    const y = 0.84;
    for (const x of [-0.8, 0.8]) tyc(g, 0.014, TMAVA, [x, 1.7, Z0 + 0.02], [x, 1.79, Z0 + 0.02]);
    g.at(0, 1.77, Z0 + 0.12, g => g.box(1.76, 0.03, 0.24, '#6f5334', { j: 0.08 }));
    for (let i = 0; i < 8; i++)
      g.at(-0.77 + i * 0.2, 1.8, Z0 + 0.13, g => {
        g.box(0.175, 0.15, 0.18, r.pick(['#4f6a58', '#7a4a34', '#566a7a', '#8a7440']), { j: 0.05 });
        g.at(0, 0.05, 0.092, g => g.box(0.08, 0.045, 0.006, '#d8cfae'));
      });
    tyc(g, 0.012, TMAVA, [0.86, y, -0.36], [0.86, 1.4, -0.36], [0.56, 1.58, -0.18]);
    stinidlo(g, 0.55, 1.46, -0.17, 0.11, '#3f5a48', sviti);
    // dvoukotoučová bruska
    g.at(0.25, y, -0.3, g => {
      g.box(0.16, 0.08, 0.14, '#3c4a50');
      for (const x of [-0.1, 0.1])
        g.at(x, 0.12, 0, g => {
          g.push().rz(PI / 2);
          g.at(0, -0.02, 0, g => g.cyl(0.085, 0.085, 0.04, '#a39b88', { seg: 14 }));
          g.pop();
        });
      g.at(0, 0.075, 0, g => g.box(0.12, 0.09, 0.1, '#4c6470'));
    });
    if (st < 3) return;
    // stojanová vrtačka
    g.at(-0.24, y, -0.26, g => {
      g.box(0.26, 0.035, 0.28, '#3d4b46');
      tyc(g, 0.028, '#c3c5bd', [0, 0.03, -0.08], [0, 0.72, -0.08]);
      g.at(0, 0.24, 0.02, g => g.cyl(0.1, 0.1, 0.02, KOV, { seg: 12 }));
      g.at(0, 0.48, 0.02, g => bb(g, 0.16, 0.2, 0.32, worn('#4d7a68', 0.15, { s: r.f(0, 40) }), { b: 0.02 }));
      tyc(g, 0.026, '#c3c5bd', [0, 0.48, 0.08], [0, 0.4, 0.08]);
      tyc(g, 0.007, '#d8d8cc', [0, 0.4, 0.08], [0, 0.3, 0.08]);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + 0.4;
        tyc(g, 0.007, KOV, [0.09, 0.56, 0.08], [0.1, 0.56 + Math.sin(a) * 0.13, 0.08 + Math.cos(a) * 0.13]);
        g.at(0.1, 0.56 + Math.sin(a) * 0.13, 0.08 + Math.cos(a) * 0.13, g => g.sph(0.018, '#7a1f16', { seg: 6 }));
      }
    });
    // druhá lampa a hotová práce v bedýnce
    tyc(g, 0.012, TMAVA, [-0.86, y, -0.36], [-0.86, 1.4, -0.36], [-0.5, 1.58, -0.18]);
    stinidlo(g, -0.49, 1.46, -0.17, 0.11, '#3f5a48', sviti);
  },
  // 2: regál s látkami a nitěmi; 3: kožich na ramínku, kůže a lampa
  siciak(g, r, st, sviti) {
    for (const x of [-0.45, 0.45]) tyc(g, 0.014, TMAVA, [x, 0, Z0 + 0.03], [x, st > 2 ? 2.2 : 1.62, Z0 + 0.03]);
    g.at(0, 1.3, Z0 + 0.13, g => g.box(0.94, 0.026, 0.25, '#7a5230', { j: 0.08 }));
    const L = ['#8a3a34', '#44617a', '#b0a27c', '#5c7350', '#7a5a78', '#b5843c'];
    for (let i = 0; i < 5; i++) {
      g.push()
        .t(-0.36 + i * 0.125, 1.326 + 0.055, Z0 + 0.02)
        .rx(PI / 2);
      g.cyl(0.055, 0.055, 0.23, r.pick(L), { seg: 10, j: 0.06 });
      g.pop();
    }
    for (let i = 0; i < 2; i++) {
      g.push()
        .t(-0.3 + i * 0.125, 1.43 + 0.055, Z0 + 0.02)
        .rx(PI / 2);
      g.cyl(0.055, 0.055, 0.23, r.pick(L), { seg: 10, j: 0.06 });
      g.pop();
    }
    for (let i = 0; i < 4; i++) g.at(0.27 + (i % 2) * 0.09, 1.326, Z0 + 0.08 + (i >> 1) * 0.1, g => g.cyl(0.026, 0.03, 0.085, r.pick(L), { seg: 8 }));
    if (st < 3) return;
    tyc(g, 0.013, KOV, [-0.45, 2.18, Z0 + 0.03], [0.45, 2.18, Z0 + 0.03]);
    // kožich: huňaté tělo, rukávy a límec
    g.at(-0.17, 1.48, Z0 + 0.13, g => {
      tyc(g, 0.006, KOV, [0, 0.64, -0.08], [0, 0.7, -0.09]);
      const K = ['#5f4330', '#6d4e38', '#543a2a'];
      for (let j = 0; j < 4; j++) g.at(0, 0.0 + j * 0.14, 0, g => blob(g, 0.2 - j * 0.012, 0.11, 0.1, K[j % 3], { seg: 9, n: 4 }));
      for (const x of [-1, 1])
        for (let j = 0; j < 3; j++)
          g.at(x * (0.17 + (2 - j) * 0.028), 0.12 + j * 0.13, 0.02, g => blob(g, 0.065, 0.09, 0.07, K[(j + 1) % 3], { seg: 7, n: 3 }));
      g.at(0, 0.54, 0.03, g => blob(g, 0.12, 0.055, 0.09, '#c9b891', { seg: 9, n: 3 }));
    });
    // stažená kůže přes hrazdu
    g.at(0.27, 1.62, Z0 + 0.06, g => {
      for (let i = 0; i < 4; i++)
        g.at(-0.105 + i * 0.07, (i % 2) * 0.06 - 0.02, 0, g =>
          g.box(0.072, 0.58 - (i % 2) * 0.06, 0.02, r.pick(['#8a5c38', '#7d5030', '#96683f']), { j: 0.07 })
        );
    });
    tyc(g, 0.01, TMAVA, [0.4, 0.75, -0.34], [0.4, 1.1, -0.34], [0.22, 1.2, -0.16]);
    stinidlo(g, 0.21, 1.08, -0.15, 0.085, '#8a3a34', sviti);
  },
  // 2: bedýnky s natí před truhlíkem; 3: patro navíc, rajčata na provázcích a další žárovka
  truhlik(g, r, st, sviti) {
    for (let k = 0; k < 3; k++)
      g.at(-0.56 + k * 0.5, 0, 0.3, g => {
        g.box(0.42, 0.17, 0.27, '#8a6a42', { j: 0.1 });
        g.at(0, 0.165, 0, g => {
          g.box(0.37, 0.012, 0.22, '#33251a');
          if (k === 1)
            for (let i = 0; i < 4; i++)
              g.at(-0.13 + i * 0.088, 0.03, r.f(-0.05, 0.05), g =>
                blob(g, 0.06, 0.075, 0.06, r.pick(['#7fa65a', '#90b468', '#6f9850']), { seg: 8, n: 3 })
              );
          else zelen(g, r, 6, 0.32, 0.12, k ? 0.13 : 0.17, ['#4f8038', '#5f9244', '#457030']);
        });
      });
    if (st < 3) return;
    for (const x of [-0.92, 0.92]) tyc(g, 0.018, '#5a4632', [x, 0, Z0 + 0.05], [x, 2.12, Z0 + 0.05]);
    g.at(0, 1.62, Z0 + 0.16, g => {
      g.box(1.84, 0.03, 0.26, '#6b5236', { j: 0.08 });
      for (let i = 0; i < 6; i++)
        g.at(-0.76 + i * 0.305, 0.03, 0, g => {
          g.cyl(0.085, 0.06, 0.13, '#a35a38', { seg: 10, j: 0.05 });
          g.at(0, 0.13, 0, g => zelen(g, r, 3, 0.13, 0.08, 0.2, ['#5c8f40', '#4c7c36', '#74a24e']));
          // převisy přes okraj police
          if (i % 2)
            for (let j = 0; j < 3; j++)
              g.at(r.f(-0.05, 0.05), -0.02 - j * 0.09, 0.12 + j * 0.008, g =>
                blob(g, 0.05, 0.055, 0.035, r.pick(['#5c8f40', '#6d9c4a']), { seg: 6, n: 2 })
              );
        });
    });
    tyc(g, 0.012, '#5a4632', [-0.92, 2.1, Z0 + 0.05], [0.92, 2.1, Z0 + 0.05]);
    // rajčata šplhají po provázcích na obou koncích
    for (const x of [-0.82, 0.82])
      for (let i = 0; i < 7; i++) {
        const y = 0.55 + i * 0.15;
        g.at(x + Math.sin(i * 2.1) * 0.05, y, -0.2 + Math.cos(i * 1.7) * 0.04, g => {
          blob(g, 0.08, 0.075, 0.07, r.pick(['#4f8038', '#5f9244']), { seg: 6, n: 3 });
          if (i % 2) g.at(x > 0 ? -0.06 : 0.06, -0.02, 0.07, g => g.sph(0.036, r.pick(['#c8402a', '#d8582e', '#b8341f']), { seg: 8 }));
        });
      }
    tyc(g, 0.007, TMAVA, [0, 2.1, Z0 + 0.05], [0, 2.06, -0.1]);
    stinidlo(g, 0, 1.98, -0.1, 0.13, '#4c6a5a', sviti);
  },
  // 2: operační lampa a stolek s nástroji; 3: kyslík a mytí rukou
  lekar(g, r, st, sviti) {
    g.at(0.86, 0, Z0 + 0.12, g => {
      g.cyl(0.12, 0.15, 0.03, '#c9c6b8', { seg: 10 });
      tyc(g, 0.018, '#c9c6b8', [0, 0.02, 0], [0, 1.72, 0], [-0.42, 1.86, 0.26]);
      g.at(-0.46, 1.66, 0.29, g => {
        g.cyl(0.07, 0.2, 0.12, '#dcd8c8', { seg: 14 });
        for (let i = 0; i < 5; i++)
          g.at(Math.cos((i / 5) * TAU) * 0.1, 0.004, Math.sin((i / 5) * TAU) * 0.1, g =>
            g.sph(0.04, sviti ? '#fff0c4' : '#8f8b7c', { seg: 7, e: sviti ? 2.2 : 0 })
          );
      });
    });
    // stolek s nástroji na kolečkách
    g.at(-0.68, 0, 0.32, g => {
      for (const x of [-0.17, 0.17]) for (const z of [-0.11, 0.11]) tyc(g, 0.01, KOV, [x, 0.02, z], [x, 0.62, z]);
      for (const y of [0.22, 0.6]) g.at(0, y, 0, g => g.box(0.4, 0.018, 0.28, '#d6d3c6', { j: 0.03 }));
      g.at(-0.06, 0.62, 0, g => {
        g.box(0.2, 0.03, 0.15, KOV);
        for (let i = 0; i < 4; i++) g.at(-0.06 + i * 0.04, 0.03, 0, g => g.box(0.01, 0.008, 0.11, '#e6e6de'));
      });
      g.at(0.12, 0.62, 0.02, g => g.cyl(0.028, 0.034, 0.1, '#7a4a24', { seg: 8 }));
      g.at(0, 0.24, 0, g => g.box(0.26, 0.09, 0.18, '#e4e0d2'));
    });
    if (st < 3) return;
    // kyslíková láhev s redukcí a hadičkou k lůžku
    g.at(0.62, 0, Z0 + 0.14, g => {
      g.cyl(0.1, 0.1, 0.98, '#4f86a8', { seg: 14, j: 0.03 });
      g.at(0, 0.98, 0, g => g.sph(0.1, '#4f86a8', { seg: 14 }));
      g.at(0, 1.06, 0, g => g.cyl(0.03, 0.035, 0.09, MOSAZ, { seg: 8 }));
      budik(g, 0, 1.14, 0.06, 0.042);
      tyc(
        g,
        0.008,
        '#a04a34',
        ...crv(
          [
            [0, 1.1, 0.04],
            [-0.12, 0.9, 0.16],
            [-0.3, 0.8, 0.24],
            [-0.36, 0.72, 0.3]
          ],
          8
        )
      );
    });
    // lékárnička s křížem a druhá police plná lahviček nad skříní
    g.at(-0.62, 1.78, Z0 + 0.15, g => {
      for (let i = 0; i < 7; i++)
        g.at(-0.2 + i * 0.068, 0, r.f(-0.05, 0.05), g =>
          g.cyl(0.024, 0.028, r.f(0.09, 0.15), r.pick(['#7a4a24', '#8fb0a8', '#d8d4c4', '#4f6a58', '#a8643a']), { seg: 8 })
        );
    });
  },
  // 2: bedny s náboji a pás přes regál; 3: kulomet nad pažbami a neprůstřelná vesta
  zbrojnice(g, r, st) {
    const bedna = (x: number, y: number, z: number, a: number) =>
        g.at(
          x,
          y,
          z,
          g => {
            bb(g, 0.42, 0.19, 0.24, worn('#56663c', 0.16, { s: r.f(0, 40) }), { b: 0.01 });
            for (const q of [-0.13, 0.13]) g.at(q, 0.02, 0.122, g => g.box(0.03, 0.14, 0.008, '#33392a'));
            g.at(0, 0.075, 0.123, g => g.box(0.12, 0.05, 0.006, '#d6cfae'));
          },
          a
        ),
      naboj = (g: GB, x: number, y: number, z: number) =>
        g.at(x, y, z, g => {
          g.cyl(0.013, 0.014, 0.075, MOSAZ, { seg: 7 });
          g.at(0, 0.075, 0, g => g.cyl(0.003, 0.012, 0.035, MED, { seg: 7 }));
        });
    bedna(0.24, 0, 0.3, -0.12);
    bedna(0.22, 0.195, 0.29, 0.1);
    // nábojový pás visí z police
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      naboj(g, -0.4 + t * 0.8, 1.48 - Math.sin(t * PI) * 0.17, Z0 + 0.28);
    }
    if (st < 3) return;
    for (const x of [-0.43, 0.43]) tyc(g, 0.016, '#6b4c2c', [x, 1.6, Z0 + 0.05], [x, 2.08, Z0 + 0.05]);
    for (const x of [-0.43, 0.43]) tyc(g, 0.012, KOV, [x, 1.98, Z0 + 0.05], [x, 1.98, Z0 + 0.16], [x, 2.03, Z0 + 0.17]);
    g.at(0, 2.02, Z0 + 0.13, g => {
      tyc(g, 0.02, '#33383a', [-0.62, 0, 0], [0.1, 0, 0]);
      tyc(g, 0.013, '#33383a', [-0.5, -0.045, 0], [-0.1, -0.045, 0]);
      g.at(0.12, -0.055, 0, g => g.box(0.32, 0.1, 0.055, '#3a4043', { j: 0.05 }));
      g.at(0.12, 0.05, 0, g => g.cyl(0.14, 0.14, 0.03, '#2e3335', { seg: 16 }));
      g.at(0.38, -0.085, 0, g => g.box(0.24, 0.1, 0.045, '#7a4526', { j: 0.07 }));
      g.at(0.2, -0.15, 0, g => g.box(0.035, 0.1, 0.03, '#7a4526'));
      for (const x of [-1, 1]) tyc(g, 0.007, '#33383a', [-0.46, -0.01, 0], [-0.4 + x * 0.03, -0.2, 0.05 * x]);
    });
    // vesta s pláty opřená o regál
    g.at(-0.27, 0, 0.26, g => {
      g.push().rx(-0.16);
      bb(g, 0.36, 0.46, 0.09, worn('#4c5638', 0.1, { s: r.f(0, 40) }), { b: 0.025 });
      for (const x of [-0.12, 0.12]) g.at(x, 0.44, 0, g => g.box(0.09, 0.12, 0.07, '#424b30'));
      for (let i = 0; i < 3; i++) g.at(-0.115 + i * 0.115, 0.06, 0.055, g => g.box(0.1, 0.15, 0.035, '#5c6644', { j: 0.06 }));
      g.at(0, 0.3, 0.05, g => g.box(0.24, 0.1, 0.012, '#3a4229'));
      g.pop();
    });
  },
  // 2: police se zesilovačem a hodinami; 3: osciloskop a rámová anténa
  vysilacka(g, r, st, sviti) {
    for (const x of [-0.84, 0.84]) tyc(g, 0.014, TMAVA, [x, 0.76, Z0 + 0.04], [x, st > 2 ? 1.95 : 1.8, Z0 + 0.04]);
    g.at(0, 1.62, Z0 + 0.14, g => g.box(1.74, 0.028, 0.26, '#5f4126', { j: 0.08 }));
    // zesilovač se svítícími elektronkami
    g.at(-0.52, 1.648, Z0 + 0.14, g => {
      bb(g, 0.48, 0.085, 0.22, worn('#5a6660', 0.12, { s: r.f(0, 40) }), { b: 0.01 });
      for (let i = 0; i < 5; i++)
        g.at(-0.18 + i * 0.09, 0.085, 0, g => {
          g.cyl(0.026, 0.028, 0.02, TMAVA, { seg: 8 });
          g.at(0, 0.02, 0, g => g.cyl(0.018, 0.026, i % 2 ? 0.1 : 0.13, sviti ? '#ff9a42' : '#a8a698', { seg: 9, e: sviti ? 0.9 : 0 }));
        });
    });
    // hodiny s moskevským časem
    g.at(0.02, 1.8, Z0 + 0.14, g => {
      g.push()
        .t(0, 0, -0.03)
        .rx(PI / 2);
      g.cyl(0.14, 0.14, 0.05, '#5c4030', { seg: 16 });
      g.pop();
      g.push().t(0, 0, 0.024);
      disc(g, 0.12, '#e4dec8', { seg: 16 });
      g.pop();
      g.push().t(0, 0, 0.03).rz(-0.6);
      g.box(0.012, 0.07, 0.003, TMAVA);
      g.pop();
      g.push().t(0, 0, 0.032).rz(0.9);
      g.box(0.008, 0.1, 0.003, TMAVA);
      g.pop();
    });
    // cívkový magnetofon
    g.at(0.5, 1.648, Z0 + 0.15, g => {
      bb(g, 0.46, 0.26, 0.17, worn('#7a746a', 0.08, { s: r.f(0, 40) }), { b: 0.012 });
      for (const x of [-0.11, 0.11]) {
        g.push().t(x, 0.155, 0.09);
        disc(g, 0.085, '#3a2a20', { seg: 14 });
        g.t(0, 0, 0.004);
        disc(g, 0.036, '#c8c4b4', { seg: 10 });
        g.pop();
      }
      for (let i = 0; i < 4; i++) g.at(-0.12 + i * 0.08, 0.025, 0.088, g => g.box(0.05, 0.025, 0.012, i ? '#d8d0b8' : '#a03a28'));
    });
    if (st < 3) return;
    // osciloskop na stole vpravo vzadu
    g.at(0.72, 0.78, -0.3, g => {
      bb(g, 0.26, 0.3, 0.3, worn('#4c5a5e', 0.12, { s: r.f(0, 40) }), { b: 0.014 });
      g.push().t(0, 0.19, 0.153);
      disc(g, 0.09, '#141a16', { seg: 14 });
      g.t(0, 0, 0.003);
      disc(g, 0.076, sviti ? '#3f9a5c' : '#2c3a30', { seg: 14, e: sviti ? 0.6 : 0 });
      g.pop();
      if (sviti)
        for (let i = 0; i < 9; i++)
          g.at(-0.06 + i * 0.015, 0.185 + Math.sin(i * 1.4) * 0.03, 0.16, g => g.box(0.012, 0.012, 0.003, '#c8ffd0', { e: 1.5 }));
      for (const x of [-0.07, 0, 0.07]) g.at(x, 0.05, 0.155, g => g.sph(0.016, '#d0c8b0', { seg: 6 }));
    });
    // rámová anténa na stožárku
    g.at(-0.02, 0, 0, g => {
      const K = (R: number): V3[] =>
        Array.from({ length: 25 }, (_, i) => [Math.cos((i / 24) * TAU) * R, 2.32 + Math.sin((i / 24) * TAU) * R, Z0 + 0.1]);
      tyc(g, 0.014, MOSAZ, ...K(0.27));
      tyc(g, 0.008, MED, ...K(0.23));
      tyc(g, 0.016, TMAVA, [0, 1.65, Z0 + 0.07], [0, 2.59, Z0 + 0.09]);
    });
  },
  // 2: rozvaděč na stojanu a kanystry; 3: druhý agregát nad prvním a akumulátory
  generator(g, r, st, sviti) {
    for (const x of [-0.42, 0.42]) tyc(g, 0.018, TMAVA, [x, 0, Z0 + 0.05], [x, 1.98, Z0 + 0.05]);
    g.at(0, st > 2 ? 1.5 : 1.02, Z0 + 0.1, g => {
      bb(g, 0.86, 0.46, 0.1, worn('#6d7a72', 0.14, { s: r.f(0, 40) }), { b: 0.012 });
      for (const x of [-0.27, 0, 0.27]) budik(g, x, 0.34, 0.056, 0.062, sviti);
      for (let i = 0; i < 5; i++) {
        g.at(-0.3 + i * 0.15, 0.2, 0.06, g => g.sph(0.018, sviti ? (i === 4 ? '#ff6a3a' : '#8dff9a') : '#5a5a50', { seg: 7, e: sviti ? 1.6 : 0 }));
        g.at(-0.3 + i * 0.15, 0.06, 0.055, g => {
          g.box(0.05, 0.1, 0.02, '#1f2220');
          g.push()
            .t(0, 0.05, 0.02)
            .rx(i % 2 ? -0.5 : 0.5);
          g.box(0.016, 0.055, 0.016, '#c8c4b4');
          g.pop();
        });
      }
    });
    for (const [x, c] of [
      [-0.4, '#7a3428'],
      [-0.22, '#56663c']
    ] as [number, string][])
      g.at(x, 0, 0.33, g => {
        bb(g, 0.15, 0.3, 0.22, worn(c, 0.2, { s: r.f(0, 40) }), { b: 0.018 });
        g.at(0, 0.3, 0, g => g.box(0.03, 0.03, 0.14, dk(c, 0.7) as any));
      });
    if (st < 3) return;
    // patro ze svařeného úhelníku a na něm druhý motor
    for (const x of [-0.42, 0.42]) tyc(g, 0.018, TMAVA, [x, 0, 0.18], [x, 0.86, 0.18], [x, 0.86, Z0 + 0.05]);
    g.at(0, 0.85, -0.15, g => g.box(0.9, 0.03, 0.62, '#4a4f4c', { j: 0.06 }));
    g.at(-0.1, 0.88, -0.13, g => {
      g.at(-0.12, 0, 0, g => bb(g, 0.26, 0.24, 0.3, worn('#6b6a62', 0.25, { s: 4 }), { b: 0.015 }));
      for (let i = 0; i < 5; i++) g.at(-0.12, 0.24 + i * 0.026, 0, g => g.box(0.23, 0.015, 0.26, '#56554e'));
      g.push()
        .t(0.02, 0.13, 0)
        .rz(-PI / 2);
      g.cyl(0.12, 0.12, 0.27, hx('#3f5f74'), { seg: 14, j: 0.04 });
      g.pop();
      g.at(-0.12, 0.38, 0, g => bb(g, 0.34, 0.12, 0.26, worn('#8f3a2e', 0.2, { s: 9 }), { b: 0.03 }));
    });
    for (let i = 0; i < 2; i++)
      g.at(0.32, 0.88, -0.28 + i * 0.24, g => {
        bb(g, 0.17, 0.2, 0.2, worn('#2c2c2a', 0.08, { s: i }), { b: 0.01 });
        for (const q of [-0.05, 0.05]) g.at(0, 0.2, q, g => g.cyl(0.016, 0.018, 0.03, q > 0 ? '#a03a28' : KOV, { seg: 7 }));
      });
    tyc(
      g,
      0.012,
      '#a03a28',
      ...crv(
        [
          [0.32, 1.1, -0.23],
          [0.38, 1.3, -0.26],
          [0.3, 1.5, Z0 + 0.14]
        ],
        6
      )
    );
    // výfuk vzhůru
    tyc(g, 0.03, '#4c4038', [-0.36, 1.05, -0.2], [-0.47, 1.2, -0.3], [-0.47, 2.3, Z0 + 0.08]);
  }
};
