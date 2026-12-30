// Vybavení, podle kterého se obchod, pošta a radnice poznají i bez cedule: u mléka vratné lahve a konve, u chleba
// dřevěné police s drobky, ve smíšeném zboží zamčená vitrína, na poště třídírna a na radnici plán města.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { napis } from './dominanty';

type O = { on?: boolean; broken?: boolean; txt?: string };
/** Plán na zdi radnice: rozměr města a obrysy domů, 1 = tam už hráč byl, 2 = svítí se tam. Čte ho `plan_ulic`. */
export function planUlic(
  E: { w: number; h: number; sviti?: unknown; blds: { id: number; x: number; z: number; dir: number; L: number; D: number }[] },
  H: Record<string, { known?: boolean; mine?: boolean; el?: unknown }>
): string {
  const S = new Map<number, number>();
  for (const k in H) {
    const b = +k.split('/')[0];
    S.set(b, Math.max(S.get(b) || 0, H[k].el || (E.sviti && H[k].known) ? 2 : H[k].known || H[k].mine ? 1 : 0));
  }
  return `${E.w},${E.h}|` + E.blds.map(b => [b.x, b.z, b.dir ? b.D : b.L, b.dir ? b.L : b.D, S.get(b.id) || 0].map(Math.round).join()).join(';');
}
export const DEF_OBCHOD = {
  prepravky: { w: 2, d: 1, h: 1.5, solid: true, cs: 'Vratné lahve' },
  konve_mleko: { w: 1, d: 1, h: 0.8, solid: true, cs: 'Konve' },
  regal_chleb: { w: 3, d: 1, h: 1.95, solid: true, box: 'zasoby', cs: 'Regál chleba' },
  okno_vydej: { w: 2, d: 1, h: 2.3, solid: true, cs: 'Výdejní okno' },
  haky_uzenin: { w: 3, d: 1, h: 2.2, solid: true, cs: 'Háky uzenin' },
  vitrina_zamek: { w: 2, d: 1, h: 1.7, solid: true, box: 'krabice', cs: 'Zamčená vitrína' },
  kartony: { w: 2, d: 1, h: 1.3, solid: true, cs: 'Prázdné kartony' },
  trideni: { w: 3, d: 1, h: 2.1, solid: true, cs: 'Třídírna dopisů' },
  vozik_posta: { w: 2, d: 1, h: 1.2, solid: true, cs: 'Poštovní vozík' },
  pytle_posta: { w: 2, d: 1, h: 0.8, solid: true, cs: 'Poštovní pytle' },
  plan_ulic: { w: 3, d: 1, h: 2.4, solid: true, cs: 'Plán města' },
  otisky_zed: { w: 2, d: 1, h: 2.4, solid: false, cs: 'Sundané cedule' }
};
export const SVETLA_OBCHOD = {
  okno_vydej: { color: 0xffc98a, int: 1.6, dist: 4, y: 1.6, z: 0.5 },
  vitrina_zamek: { color: 0xffdca0, int: 1.1, dist: 3, y: 1.4, z: 0.5 },
  plan_ulic: { color: 0xffcf8a, int: 1.4, dist: 4, y: 1.7, z: 0.6 }
};
const DR = '#7a5a38',
  DRS = '#94714a',
  DRT = '#54402a',
  DRAT = '#8b9091',
  PLECH = '#a9aeaa',
  PAPIR = '#d9cfb0',
  LEPENKA = ['#a98a5c', '#9a7a4e', '#b59668'];
/** Kolečko pod vozíkem. */
const kolo = (g: GB, x: number, y: number, z: number, R: number) =>
  g.at(x, y, z, g =>
    g
      .push()
      .rx(Math.PI / 2)
      .cyl(R, R, 0.05, '#2b2826', { seg: 9 })
      .pop()
  );

export const OBCHODNI: Record<string, (g: GB, r: Rng, o: O) => void> = {
  // drátěné přepravky na sobě, v nich modrozelené lahve se staniolem
  prepravky(g, r, o) {
    const S: [number, number][] = [
      [-0.62, o.broken ? 2 : 4],
      [0, o.broken ? 1 : 3],
      [0.62, r.int(1, 3)]
    ];
    for (const [x, n] of S)
      for (let k = 0; k < n; k++)
        g.at(x + r.f(-0.02, 0.02), 0.02 + k * 0.34, r.f(-0.03, 0.03), g => {
          for (const y of [0, 0.13, 0.26]) {
            for (const z of [-0.2, 0.2]) g.at(0, y, z, g => g.box(0.54, 0.018, 0.018, DRAT));
            for (const q of [-0.27, 0.27]) g.at(q, y, 0, g => g.box(0.018, 0.018, 0.4, DRAT));
          }
          for (const q of [-0.27, 0.27]) for (const z of [-0.2, 0.2]) g.at(q, 0, z, g => g.box(0.02, 0.3, 0.02, DRAT));
          g.box(0.52, 0.012, 0.38, '#6a6f70');
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 3; j++) {
              if (r.ch(k === n - 1 ? 0.3 : 0.08)) continue;
              const plna = r.ch(0.12);
              g.at(-0.195 + i * 0.13, 0.02, -0.125 + j * 0.125, g => {
                g.cyl(0.05, 0.053, 0.17, plna ? '#e9e6da' : r.pick(['#7fa9b4', '#8fb6b8', '#6f9aa8']), { seg: 7, e: -0.6 });
                g.at(0, 0.17, 0, g => g.cyl(0.026, 0.048, 0.07, plna ? '#e9e6da' : '#7fa9b4', { seg: 7, e: -0.6 }));
                if (plna || r.ch(0.4))
                  g.at(0, 0.24, 0, g => g.cyl(0.031, 0.031, 0.018, r.pick(['#c9ccc8', '#4f9a6a', '#4a78a8']), { seg: 7, e: -0.4 }));
              });
            }
        });
    if (o.broken)
      for (let i = 0; i < 9; i++) g.at(r.f(-0.8, 0.8), 0.005, r.f(0.1, 0.42), g => g.box(0.06, 0.012, 0.04, '#8fb6b8', { e: -0.5 }), r.f(0, 3));
  },
  // hliníkové konve, jedna otevřená s naběračkou
  konve_mleko(g, r, o) {
    const K = (x: number, z: number, vik: boolean) =>
      g.at(x, 0, z, g => {
        g.cyl(0.17, 0.17, 0.42, PLECH, { seg: 12, e: -0.35, j: 0.05 });
        g.at(0, 0.42, 0, g => g.cyl(0.1, 0.17, 0.1, PLECH, { seg: 12, e: -0.35 }));
        g.at(0, 0.52, 0, g => g.cyl(0.115, 0.1, 0.09, PLECH, { seg: 12, e: -0.35 }));
        for (const s of [-1, 1]) g.at(s * 0.17, 0.44, 0, g => g.box(0.03, 0.12, 0.05, '#8b908d', { e: -0.3 }));
        if (vik) g.at(0, 0.61, 0, g => g.cyl(0.06, 0.125, 0.06, '#959b98', { seg: 12, e: -0.35 }));
        else {
          g.at(0, 0.6, 0, g => g.cyl(0.1, 0.1, 0.012, '#26282a', { seg: 12 }));
          g.at(0.08, 0.5, 0.02, g => g.rz(-0.35).box(0.015, 0.36, 0.015, DRAT));
        }
      });
    K(-0.22, -0.18, true);
    K(0.22, -0.14, !o.broken);
    if (o.broken) g.at(0.02, 0.17, 0.24, g => g.rz(Math.PI / 2).cyl(0.17, 0.17, 0.5, PLECH, { seg: 12, e: -0.35 }));
    else K(0, 0.24, r.ch(0.6));
  },
  // šikmé dřevěné police, na nich pár posledních bochníků a pod nimi drobky
  regal_chleb(g, r, o) {
    const W = 2.9;
    for (const x of [-W / 2, 0, W / 2]) g.at(x, 0, -0.08, g => g.box(0.07, 1.86, 0.62, DRT, { j: 0.1 }));
    g.at(0, 1.86, -0.08, g => g.box(W + 0.14, 0.05, 0.68, DR, { j: 0.08 }));
    g.at(0, 0, -0.38, g => g.box(W, 1.86, 0.03, DR, { j: 0.12 }));
    for (let k = 0; k < 4; k++) {
      const y = 0.26 + k * 0.4,
        zlom = !!o.broken && k === 2;
      g.at(0, y, -0.06, g => {
        g.push().rx(0.2);
        if (zlom) g.rz(0.12);
        for (let i = 0; i < 4; i++) g.at(0, 0, -0.22 + i * 0.15, g => g.box(W - 0.06, 0.022, 0.115, DRS, { j: 0.14 }));
        g.at(0, 0, 0.31, g => g.box(W - 0.06, 0.06, 0.02, DR));
        // cedulka s cenou
        for (const x of [-0.9, 0.5]) if (r.ch(0.7)) g.at(x, 0.01, 0.325, g => g.box(0.17, 0.09, 0.006, PAPIR, { j: 0.06 }));
        for (let i = 0; i < 9; i++) {
          if (!r.ch(o.broken ? 0.1 : 0.26)) continue;
          g.at(
            -1.24 + i * 0.31,
            0.022,
            r.f(-0.06, 0.06),
            g => {
              if (k < 2) {
                // cihla černého chleba
                g.box(0.14, 0.13, 0.27, '#5d3a20', { j: 0.14 });
                g.at(0, 0.12, 0, g => g.box(0.11, 0.035, 0.24, '#6f4726', { j: 0.12 }));
              } else {
                // veka
                g.push().s(1, 0.7, 1);
                g.push()
                  .t(0, 0.07, -0.19)
                  .rx(Math.PI / 2);
                g.cyl(0.05, 0.07, 0.38, '#b47c3e', { seg: 7, j: 0.12 });
                g.pop();
                g.pop();
              }
            },
            r.f(-0.12, 0.12)
          );
        }
        g.pop();
      });
    }
    // drobky a jeden papírový pytel od mouky
    for (let i = 0; i < 26; i++)
      g.at(r.f(-1.4, 1.4), 0.003, r.f(0.2, 0.46), g => g.box(0.022, 0.012, 0.018, r.pick(['#b98a50', '#8a5f34', '#caa46a'])), r.f(0, 3));
    g.at(1.12, 0, 0.1, g => {
      g.box(0.34, 0.34, 0.2, '#cfc4a6', { j: 0.1 });
      g.at(0, 0.12, 0.103, g => napis(g, 'МУКА', 0.08, '#6a4a34', { t: 0.018 }));
    });
  },
  // stěna se zasklenou přepážkou a pultíkem, za ní svítí zásobárna
  okno_vydej(g, r, o) {
    const on = !!o.on && !o.broken;
    g.at(0, 0, -0.3, g => {
      g.box(1.9, 1.02, 0.14, '#6f7f78', { j: 0.06 });
      for (const s of [-1, 1]) g.at(s * 0.79, 1.02, 0, g => g.box(0.32, 0.92, 0.14, '#8fa098', { j: 0.06 }));
      g.at(0, 1.94, 0, g => g.box(1.9, 0.34, 0.14, '#8fa098', { j: 0.06 }));
      g.at(0, 1.02, -0.05, g => g.box(1.26, 0.92, 0.02, on ? '#e0b070' : '#1b1d1e', { e: on ? 0.75 : 0, j: 0.04 }));
      // police uvnitř
      for (const y of [1.3, 1.58])
        g.at(0, y, -0.03, g => {
          g.box(1.2, 0.02, 0.03, DRT);
          for (let i = 0; i < 6; i++) if (r.ch(0.35)) g.at(-0.48 + i * 0.19, 0.02, 0, g => g.box(0.13, 0.1, 0.03, '#6b4526', { j: 0.15 }));
        });
      for (const x of [-0.63, 0, 0.63]) g.at(x, 1.02, 0.05, g => g.box(0.045, 0.92, 0.05, '#e4dcc4'));
      g.at(0, 1.02, 0.2, g => g.box(1.5, 0.05, 0.42, DRS, { j: 0.08 }));
      g.at(0, 1.97, 0.075, g => napis(g, 'ВЫДАЧА', 0.17, '#a2382a', { t: 0.034 }));
    });
    g.at(-0.42, 1.07, 0.02, g => g.box(0.3, 0.02, 0.22, PLECH, { e: -0.3 }));
    if (!o.broken) g.at(0.44, 1.07, -0.02, g => g.cyl(0.05, 0.07, 0.05, '#c9a13c', { seg: 9, e: -0.5 }));
  },
  // tyč s háky, na kterých už skoro nic nevisí, a obkládaná zeď za ní
  haky_uzenin(g, r, o) {
    g.at(0, 0.2, -0.42, g => g.box(2.9, 1.9, 0.04, '#8f9a90', { j: 0.05 }));
    for (let i = 0; i < 10; i++) g.at(-1.32 + i * 0.29, 0.2, -0.395, g => g.box(0.012, 1.9, 0.006, '#66706a'));
    for (let k = 1; k < 7; k++) g.at(0, 0.2 + k * 0.29, -0.395, g => g.box(2.9, 0.012, 0.006, '#66706a'));
    // řeznický pult
    g.at(0, 0, 0.02, g => {
      g.box(2.7, 0.82, 0.5, '#8d8a7c', { j: 0.08 });
      for (let i = 0; i < 5; i++) g.at(-1.08 + i * 0.54, 0.08, 0.254, g => g.box(0.5, 0.66, 0.012, i % 2 ? '#7b8a86' : '#84928d', { j: 0.06 }));
      g.at(0, 0.82, 0, g => g.box(2.8, 0.06, 0.62, '#b9bcb6', { e: -0.3, j: 0.04 }));
    });
    for (const s of [-1, 1]) g.at(s * 1.35, 1.1, -0.36, g => g.box(0.05, 0.95, 0.05, DRAT, { e: -0.3 }));
    g.at(0, 1.98, -0.26, g => g.box(2.75, 0.045, 0.045, DRAT, { e: -0.4 }));
    for (let i = 0; i < 12; i++) {
      const x = -1.24 + i * 0.225;
      g.at(x, 1.88, -0.26, g => g.box(0.014, 0.12, 0.014, '#c9ccc8', { e: -0.4 }));
      if (!r.ch(o.broken ? 0.08 : 0.34)) continue;
      const L = r.f(0.3, 0.52),
        c = r.pick(['#7d2f24', '#8f4030', '#6a2a22', '#a35a40']);
      g.at(x, 1.88 - L, -0.26, g => {
        g.cyl(0.036, 0.03, L, c, { seg: 7, j: 0.12 });
        g.at(0, L, 0, g => g.cyl(0.008, 0.03, 0.03, '#d8cfae', { seg: 5 }));
      });
    }
    // váha a papír
    g.at(-0.8, 0.88, 0.04, g => {
      g.box(0.34, 0.1, 0.26, '#8fa9a0', { j: 0.05 });
      g.at(0, 0.1, -0.06, g => g.box(0.3, 0.26, 0.07, '#8fa9a0', { j: 0.05 }));
      g.at(0, 0.15, -0.02, g => g.box(0.24, 0.16, 0.012, '#efe9d6'));
      g.at(0, 0.1, 0.08, g => g.cyl(0.13, 0.13, 0.02, PLECH, { seg: 12, e: -0.4 }));
    });
    g.at(0.7, 0.88, 0.06, g => g.box(0.42, 0.03, 0.32, PAPIR, { j: 0.08 }));
    if (!o.broken) g.at(0.2, 0.88, 0.04, g => g.rz(0).box(0.4, 0.035, 0.3, DRS, { j: 0.1 }));
  },
  // skleněná skříňka s posledním zbožím, na které už nikdo nemá klíč
  vitrina_zamek(g, r, o) {
    const on = !!o.on && !o.broken;
    g.box(1.8, 0.7, 0.62, DRT, { j: 0.1 });
    for (const x of [-0.45, 0.45]) g.at(x, 0.08, 0.315, g => g.box(0.8, 0.54, 0.012, DR, { j: 0.08 }));
    g.at(0, 0.7, -0.29, g => g.box(1.8, 0.92, 0.03, on ? '#c9a26a' : '#4a4034', { e: on ? 0.28 : 0, j: 0.05 }));
    for (const x of [-0.88, 0.88]) for (const z of [-0.28, 0.28]) g.at(x, 0.7, z, g => g.box(0.045, 0.92, 0.045, DRT));
    g.at(0, 1.62, 0, g => g.box(1.86, 0.06, 0.66, DRT, { j: 0.08 }));
    g.at(0, 1.13, 0, g => g.box(1.74, 0.014, 0.52, '#a9c0bd', { e: -0.7 }));
    const Z: ((g: GB) => void)[] = [
      // samovar
      g => {
        g.cyl(0.07, 0.05, 0.05, '#c9983e', { seg: 9, e: -0.5 });
        g.at(0, 0.05, 0, g => g.cyl(0.1, 0.08, 0.18, '#d8a63a', { seg: 10, e: -0.5 }));
        g.at(0, 0.23, 0, g => g.cyl(0.04, 0.09, 0.07, '#c9983e', { seg: 9, e: -0.5 }));
      },
      // tranzistor
      g => {
        g.box(0.3, 0.19, 0.08, '#a2382a', { j: 0.05 });
        g.at(-0.06, 0.03, 0.042, g => g.box(0.15, 0.13, 0.006, '#2b2826'));
        g.at(0.09, 0.08, 0.042, g => g.box(0.08, 0.05, 0.006, '#efe0b0'));
      },
      // budík
      g => {
        g.at(0, 0.09, -0.02, g =>
          g
            .push()
            .rx(Math.PI / 2)
            .cyl(0.085, 0.085, 0.06, '#4a78a8', { seg: 12 })
            .pop()
        );
        g.at(0, 0.09, 0.045, g =>
          g
            .push()
            .rx(Math.PI / 2)
            .cyl(0.066, 0.066, 0.008, '#efe9d6', { seg: 12 })
            .pop()
        );
      },
      // panenka
      g => {
        g.cyl(0.05, 0.1, 0.17, '#c95a6a', { seg: 8 });
        g.at(0, 0.21, 0, g => g.sph(0.058, '#e6bf9a', { seg: 7 }));
        g.at(0, 0.235, -0.012, g => g.sph(0.06, '#d8a63a', { seg: 7 }));
      },
      // holínky
      g => {
        for (const x of [-0.07, 0.07])
          g.at(x, 0, 0, g => (g.box(0.08, 0.27, 0.1, '#23262a', { e: -0.3 }), g.at(0, 0, 0.07, g => g.box(0.08, 0.07, 0.12, '#23262a'))));
      },
      // hrnec
      g => {
        g.cyl(0.11, 0.1, 0.15, '#4f7a8a', { seg: 11, e: -0.4 });
        g.at(0, 0.15, 0, g => g.cyl(0.03, 0.115, 0.03, '#4f7a8a', { seg: 11, e: -0.4 }));
      }
    ];
    const P = r.shuf(Z);
    for (const [i, x] of [-0.6, 0, 0.6].entries()) {
      if (!o.broken || i === 1) g.at(x, 0.7, 0, g => P[i](g));
      if (!o.broken && r.ch(0.75)) g.at(x + r.f(-0.05, 0.05), 1.145, 0, g => P[i + 3](g));
    }
    // visací zámek na petlici, nebo střepy
    if (!o.broken) {
      g.at(0, 1.08, 0.3, g => g.box(0.2, 0.03, 0.02, DRAT, { e: -0.3 }));
      g.at(0, 0.98, 0.32, g => g.box(0.085, 0.09, 0.035, '#b9983e', { e: -0.5 }));
    } else
      for (let i = 0; i < 12; i++)
        g.at(r.f(-0.8, 0.8), 0.005, r.f(0.33, 0.48), g => g.box(r.f(0.04, 0.12), 0.008, 0.05, '#a9c0bd', { e: -0.6 }), r.f(0, 3));
  },
  // vybalené krabice, některé už jen složené na plocho
  kartony(g, r, o) {
    const krab = (x: number, y: number, z: number, w: number, h: number, d: number, ry: number, otevr: boolean) =>
      g.at(
        x,
        y,
        z,
        g => {
          const c = r.pick(LEPENKA);
          g.box(w, h, d, c, { j: 0.08 });
          if (otevr) {
            g.at(0, h - 0.01, 0, g => g.box(w - 0.05, 0.014, d - 0.05, '#4a3a26'));
            for (const s of [-1, 1]) g.at(s * (w / 2 + 0.06), h - 0.04, 0, g => g.rz(-s * 0.7).box(0.16, 0.012, d, c, { j: 0.1 }));
          } else g.at(0, h, 0, g => g.box(0.07, 0.006, d + 0.004, '#cdb88a'));
          g.at(0, h * 0.4, d / 2 + 0.004, g => g.box(w * 0.4, h * 0.22, 0.004, '#6a4f34'));
        },
        ry
      );
    krab(-0.52, 0, -0.06, 0.62, 0.46, 0.56, 0.08, false);
    krab(-0.5, 0.46, -0.08, 0.52, 0.38, 0.48, -0.16, true);
    krab(0.28, 0, 0.02, 0.56, 0.36, 0.5, -0.1, true);
    // složené lepenky opřené o zeď
    for (let i = 0; i < 4; i++)
      g.at(0.72 + i * 0.035, 0.0, -0.2, g => g.rz(0.1 + i * 0.012).box(0.014, r.f(0.8, 1.15), r.f(0.5, 0.7), r.pick(LEPENKA), { j: 0.1 }));
    if (o.broken) krab(0.42, 0, 0.36, 0.4, 0.2, 0.3, 0.7, true);
    // provázek a hoblovačky
    for (let i = 0; i < 14; i++) g.at(r.f(-0.7, 0.8), 0.004, r.f(0.28, 0.46), g => g.box(0.07, 0.01, 0.014, '#d6bf8a'), r.f(0, 3));
  },
  // přihrádky na dopisy s čísly obvodů, stůl a hromádka nedoručených
  trideni(g, r, o) {
    const W = 2.9,
      nx = 10,
      ny = 5;
    g.at(0, 0.86, -0.42, g => g.box(W, 1.2, 0.03, DRT, { j: 0.08 }));
    for (let i = 0; i <= nx; i++) g.at(-W / 2 + (i * W) / nx, 0.86, -0.28, g => g.box(0.025, 1.2, 0.3, DR, { j: 0.08 }));
    for (let k = 0; k <= ny; k++) g.at(0, 0.86 + (k * 1.2) / ny, -0.28, g => g.box(W, 0.022, 0.3, DR, { j: 0.08 }));
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < ny; k++) {
        const x = -W / 2 + ((i + 0.5) * W) / nx,
          y = 0.885 + (k * 1.2) / ny,
          n = o.broken ? r.int(0, 2) : r.int(0, 5);
        for (let q = 0; q < n; q++)
          g.at(
            x + r.f(-0.01, 0.01),
            y + q * 0.022,
            -0.27,
            g => g.box(0.2, 0.018, 0.24, r.pick([PAPIR, '#cbbf9a', '#e4dcc0', '#9fb3c0']), { j: 0.06 }),
            r.f(-0.06, 0.06)
          );
        if ((i + k) % 2) g.at(x, y - 0.018, -0.125, g => g.box(0.1, 0.02, 0.004, '#efe9d6'));
      }
    // stůl
    g.at(0, 0.76, 0.06, g => g.box(W, 0.05, 0.72, DRS, { j: 0.1 }));
    for (const x of [-W / 2 + 0.06, W / 2 - 0.06]) for (const z of [-0.2, 0.34]) g.at(x, 0, z, g => g.box(0.07, 0.76, 0.07, DRT));
    for (let i = 0; i < 26; i++)
      g.at(
        r.f(-1.25, 0.5),
        0.81 + (i % 5) * 0.008,
        r.f(-0.02, 0.32),
        g => g.box(0.2, 0.007, 0.13, r.pick([PAPIR, '#e4dcc0', '#9fb3c0', '#d0a890']), { j: 0.05 }),
        r.f(-1, 1)
      );
    // razítko, polštářek, provázek
    g.at(0.85, 0.81, 0.16, g => g.box(0.2, 0.03, 0.13, '#2f3f6a'));
    g.at(1.1, 0.81, 0.16, g => (g.cyl(0.035, 0.045, 0.05, '#3a2a1c', { seg: 8 }), g.at(0, 0.05, 0, g => g.cyl(0.025, 0.018, 0.1, DR, { seg: 7 }))));
    g.at(1.12, 0.81, -0.02, g => g.cyl(0.07, 0.07, 0.09, '#c9a86a', { seg: 9, j: 0.1 }));
  },
  // plošinový vozík s pytli a balíky
  vozik_posta(g, r, o) {
    for (const x of [-0.6, 0.6]) for (const z of [-0.26, 0.26]) kolo(g, x, 0.11, z, 0.11);
    g.at(0, 0.21, 0, g => g.box(1.56, 0.06, 0.72, DR, { j: 0.12 }));
    for (const z of [-0.3, 0.3]) g.at(-0.78, 0.24, z, g => g.box(0.04, 0.86, 0.04, '#3f5f7a'));
    g.at(-0.78, 1.06, 0, g => g.box(0.04, 0.04, 0.64, '#3f5f7a'));
    if (o.broken) return;
    g.at(0.32, 0.27, 0, g => {
      g.push().s(1, 1, 0.86);
      g.cyl(0.27, 0.34, 0.5, '#8a8468', { seg: 10, j: 0.12 });
      g.at(0, 0.5, 0, g => g.cyl(0.09, 0.26, 0.16, '#7d775c', { seg: 10, j: 0.1 }));
      g.pop();
      g.at(0, 0.2, 0.3, g => napis(g, 'ПОЧТА', 0.1, '#2f3f6a', { t: 0.022 }));
    });
    for (const [x, y, w, h, ry] of [
      [-0.4, 0.27, 0.46, 0.26, 0.1],
      [-0.38, 0.53, 0.36, 0.2, -0.2],
      [-0.42, 0.73, 0.24, 0.13, 0.3]
    ])
      g.at(
        x,
        y,
        0,
        g => {
          g.box(w, h, w * 0.8, r.pick(['#a98a5c', '#b59a6c', '#9c7e54']), { j: 0.08 });
          g.at(0, 0, 0, g => g.box(0.014, h + 0.006, w * 0.8 + 0.008, '#e0d2a4'));
          g.at(0, h * 0.46, 0, g => g.box(w + 0.008, 0.014, w * 0.8 + 0.008, '#e0d2a4'));
          g.at(w * 0.1, h * 0.1, w * 0.4 + 0.006, g => g.box(w * 0.42, h * 0.5, 0.004, '#efe9d6'));
        },
        ry
      );
  },
  pytle_posta(g, r, o) {
    const T = (x: number, z: number, h: number, lezi: boolean) =>
      g.at(
        x,
        0,
        z,
        g => {
          const c = r.pick(['#8a8468', '#7f7a60', '#968e70']);
          if (lezi) {
            g.push()
              .t(-0.3, 0.2, 0)
              .rz(-Math.PI / 2);
            g.cyl(0.2, 0.22, 0.56, c, { seg: 9, j: 0.12 });
            g.pop();
            return;
          }
          g.cyl(0.21, 0.26, h, c, { seg: 9, j: 0.12 });
          g.at(0, h, 0, g => g.cyl(0.05, 0.2, 0.13, c, { seg: 9, j: 0.12 }));
          g.at(0, h + 0.1, 0, g => g.cyl(0.07, 0.05, 0.08, c, { seg: 8, j: 0.12 }));
          g.at(0, h + 0.1, 0, g => g.cyl(0.062, 0.062, 0.025, '#c9b98a', { seg: 8 }));
          g.at(0, h * 0.4, 0.236, g => g.box(0.2, 0.05, 0.02, '#2f3f6a'));
        },
        r.f(-0.4, 0.4)
      );
    T(-0.62, -0.12, 0.46, false);
    T(-0.06, -0.14, 0.52, false);
    T(0.56, 0, 0, true);
    if (!o.broken) T(-0.32, 0.22, 0.34, false);
    // rozsypané dopisy
    for (let i = 0; i < (o.broken ? 16 : 6); i++)
      g.at(
        r.f(-0.7, 0.9),
        0.004 + i * 0.001,
        r.f(0.2, 0.46),
        g => g.box(0.18, 0.006, 0.12, r.pick([PAPIR, '#e4dcc0', '#9fb3c0']), { j: 0.05 }),
        r.f(0, 3)
      );
  },
  // světlejší místa po hodinách a cedulích, v nich hřebíky a jedna cedule, která drží na posledním šroubu
  otisky_zed(g, r, o) {
    const z = -0.47,
      S = '#cfc6a8',
      O = '#8d846a';
    const ram = (x: number, y: number, w: number, h: number) => {
      g.at(x, y, z, g => g.box(w + 0.05, h + 0.05, 0.004, O, { j: 0.05 }));
      g.at(x, y + 0.025, z + 0.004, g => g.box(w, h, 0.004, S, { j: 0.05 }));
      for (const s of [-1, 1]) g.at(x + s * (w / 2 - 0.05), y + h - 0.05, z + 0.012, g => g.box(0.02, 0.02, 0.03, '#4a4640'));
    };
    // kulaté místo po hodinách
    g.at(-0.42, 1.72, z, g => {
      g.push().rx(Math.PI / 2);
      g.cyl(0.35, 0.35, 0.005, O, { seg: 22 });
      g.cyl(0.32, 0.32, 0.01, S, { seg: 22 });
      g.pop();
      g.at(0, 0.24, 0.01, g => g.box(0.025, 0.03, 0.05, '#4a4640'));
      // dva drátky, které šly do hodin
      g.at(-0.02, -0.06, 0.012, g => g.rz(0.5).box(0.01, 0.16, 0.01, '#7a2f26'));
      g.at(0.03, -0.08, 0.012, g => g.rz(-0.4).box(0.01, 0.15, 0.01, '#2b2d30'));
    });
    ram(0.44, 1.86, 0.8, 0.26);
    if (r.ch(0.5)) ram(0.4, 1.32, 0.62, 0.34);
    else
      g.at(0.12, 1.66, z + 0.02, g => {
        g.push().rz(-1.15);
        g.at(0.34, -0.15, 0, g => {
          g.box(0.72, 0.24, 0.02, '#7a2a24', { j: 0.05 });
          g.at(0, 0.08, 0.012, g => napis(g, 'ПРИЁМ', 0.1, '#e6d9b0', { t: 0.02 }));
        });
        g.pop();
      });
    ram(-0.5, 0.9, 0.5, 0.3);
    if (o.broken)
      for (let i = 0; i < 4; i++) g.at(r.f(-0.7, 0.7), 0.004, r.f(-0.3, 0.2), g => g.box(0.16, 0.012, 0.1, '#cfc6a8', { j: 0.1 }), r.f(0, 3));
  },
  // nástěnný plán tohohle města: kde ses byl podívat, tam je dům vybarvený, a kde se svítí, tam žárovička
  plan_ulic(g, r, o) {
    const [roz = '', L = ''] = (o.txt || '').split('|'),
      [w = 100, h = 60] = roz.split(',').map(Number),
      D = L ? L.split(';').map(s => s.split(',').map(Number)) : [],
      W = 2.7,
      H = 1.45,
      m = Math.min((W - 0.2) / Math.max(1, w), (H - 0.16) / Math.max(1, h)),
      y0 = 0.72;
    g.at(0, y0 - 0.08, -0.42, g => g.box(W + 0.16, H + 0.16, 0.06, DRT, { j: 0.08 }));
    g.at(0, y0, -0.385, g => g.box(W, H, 0.012, '#c9bd98', { j: 0.05 }));
    // čtverce sítě
    for (let i = 1; i < 9; i++) g.at(-W / 2 + (i * W) / 9, y0, -0.377, g => g.box(0.006, H, 0.004, '#a99c78'));
    for (let i = 1; i < 5; i++) g.at(0, y0 + (i * H) / 5, -0.377, g => g.box(W, 0.006, 0.004, '#a99c78'));
    for (const [x, z, a, b, s] of D) {
      const X = (x + a / 2 - w / 2) * m,
        Y = y0 + H / 2 - (z + b / 2 - h / 2) * m;
      g.at(X, Y - (b * m) / 2, -0.37, g => g.box(Math.max(0.02, a * m), Math.max(0.02, b * m), 0.012, s ? '#7a4a34' : '#9c9074', { j: 0.05 }));
      if (s === 2) g.at(X, Y, -0.35, g => g.sph(0.02, '#ffd98a', { seg: 6, e: 1 }));
    }
    g.at(0, y0 + H + 0.1, -0.4, g => napis(g, 'ПЛАН ГОРОДА', 0.13, '#efe0b8', { t: 0.026 }));
    // pultík s ukazovátkem a hrnkem tužek
    g.at(0, 0, -0.2, g => {
      g.box(2.5, 0.5, 0.4, DR, { j: 0.1 });
      g.at(0, 0.5, 0, g => g.box(2.6, 0.04, 0.48, DRS, { j: 0.08 }));
    });
    g.at(-0.7, 0.55, -0.1, g => g.box(0.8, 0.018, 0.02, '#c9a06a'), 0.1);
    g.at(0.9, 0.54, -0.14, g => g.cyl(0.04, 0.035, 0.09, '#4a78a8', { seg: 8 }));
    if (o.broken) for (let i = 0; i < 5; i++) g.at(r.f(-1, 1), 0.004, r.f(0.05, 0.4), g => g.box(0.2, 0.006, 0.28, PAPIR, { j: 0.08 }), r.f(0, 3));
  }
};
