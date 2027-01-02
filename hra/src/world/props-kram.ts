// Vlastní krám ve třech velikostech: stánek pod plachtou, zděný krám a univermag s neonem na střeše.
// Čelo k +Z je otevřené, takže je zvenku vidět na regály; leží na nich opravdu to, co hráč prodává.
// o.txt = „jméno|barva|druh zboží v 1. regálu,druh ve 2. regálu,…|obor“ (prázdný regál = prázdné místo, prázdný obor = smíšené zboží).
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { napis } from './dominanty';

type O = { on?: boolean; broken?: boolean; txt?: string };
export const DEF_KRAM = {
  kram1: { w: 5, d: 3, h: 3.2, solid: true, cs: 'Tvůj stánek' },
  kram2: { w: 8, d: 5, h: 4.8, solid: true, cs: 'Tvůj krám' },
  kram3: { w: 13, d: 7, h: 10.5, solid: true, cs: 'Tvůj univermag' }
};
export const SVETLA_KRAM = {
  kram1: { color: 0xffb765, int: 22, dist: 13, y: 2.6, z: 0.9 },
  kram2: { color: 0xffc27a, int: 34, dist: 17, y: 2.5, z: 2.9 },
  kram3: { color: 0xffd09a, int: 60, dist: 26, y: 2.6, z: 4.6 }
};
/** Barvy vývěsního štítu: podklad, písmena, neon. */
export const BARVY_K: [string, string, string, string][] = [
  ['Červená', '#7d2a22', '#f3e6c8', '#ff5a3c'],
  ['Modrá', '#23405c', '#e8ecdf', '#58b8ff'],
  ['Zelená', '#2f5641', '#f0e8c6', '#5cf0a0'],
  ['Žlutá', '#a3772a', '#2a2016', '#ffc44a']
];
const DREVO = '#6f5236',
  SVETLE = '#94714a',
  KOV = '#565c5f',
  TMA = '#1c1f20',
  PLECH = '#8b9091';
const kus = <A>(r: Rng, L: readonly A[]) => L[Math.floor(r() * L.length)];

// ——— zboží v regálu ———
/** Jedna police dlouhá w, zboží stojí na y = 0 a čelem k +Z. Každý druh má svůj tvar, aby se poznal i zdálky. */
function police(g: GB, r: Rng, co: string, w: number, h: number) {
  if (!co) return;
  const rada = (krok: number, f: (g: GB, i: number) => void, mezera = 0.12) => {
    const n = Math.max(1, Math.floor(w / krok));
    for (let i = 0; i < n; i++) if (r() > mezera) g.at(-w / 2 + (i + 0.5) * (w / n), 0, r.f(-0.03, 0.03), g => f(g, i));
  };
  if (co === 'jidlo')
    return rada(0.2, (g, i) => {
      const k = Math.floor(i / 3) % 4;
      if (k === 0) {
        const c = kus(r, ['#b5b9b4', '#a8322a', '#c9a13c']);
        for (let y = 0; y < Math.min(2, Math.floor(h / 0.15)); y++)
          g.at(0, y * 0.15, 0, g => {
            g.cyl(0.07, 0.07, 0.14, '#a9aea8', { seg: 9, e: -0.4 });
            g.at(0, 0.03, 0, g => g.cyl(0.073, 0.073, 0.08, c, { seg: 9 }));
          });
      } else if (k === 1) {
        g.cyl(0.07, 0.075, 0.2, kus(r, ['#7b8f4a', '#a34f2e', '#c98a3a']), { seg: 8, e: -0.6 });
        g.at(0, 0.2, 0, g => g.cyl(0.06, 0.06, 0.035, '#c9b27a', { seg: 8 }));
      } else if (k === 2) {
        g.box(0.17, 0.12, 0.24, '#9a6535', { j: 0.18 });
        g.at(0, 0.11, 0, g => g.box(0.13, 0.04, 0.2, '#b07c47', { j: 0.15 }));
      } else {
        g.cyl(0.035, 0.05, 0.26, kus(r, ['#35513a', '#6b3f22', '#9fb3ae']), { seg: 8, e: -0.7 });
      }
    });
  if (co === 'leky')
    return rada(0.21, (g, i) => {
      if (i % 3 === 2) {
        g.cyl(0.05, 0.055, 0.17, '#6d3f1f', { seg: 8, e: -0.6 });
        g.at(0, 0.17, 0, g => g.cyl(0.035, 0.035, 0.05, '#e7e2d2', { seg: 8 }));
      } else {
        g.box(0.17, 0.15, 0.12, '#e6e1d2', { j: 0.05 });
        g.at(0, 0.045, 0.062, g => g.box(0.022, 0.07, 0.006, '#b5302a'));
        g.at(0, 0.068, 0.062, g => g.box(0.07, 0.022, 0.006, '#b5302a'));
        if (r() > 0.4) g.at(0.01, 0.15, 0, g => g.box(0.15, 0.1, 0.11, '#cfd9d2', { j: 0.06 }));
      }
    });
  if (co === 'odev')
    return rada(0.34, (g, i) => {
      const c = kus(r, ['#5d6b45', '#7a5a3a', '#54606e', '#7a3f34', '#8d8468']);
      if (i % 4 === 3) {
        // čepice na stojánku
        g.cyl(0.02, 0.05, 0.14, SVETLE, { seg: 6 });
        g.at(0, 0.13, 0, g => g.sph(0.12, '#6b5340', { seg: 9, j: 0.12 }));
      } else
        for (let y = 0; y < Math.min(4, Math.floor(h / 0.08)); y++)
          g.at(r.f(-0.015, 0.015), y * 0.075, 0, g => g.box(0.29, 0.068, 0.26, c, { j: 0.16 }));
    });
  if (co === 'nastroj')
    return rada(0.3, (g, i) => {
      const k = i % 4;
      if (k === 0) {
        // petrolejka
        g.cyl(0.07, 0.08, 0.06, '#7d3a2b', { seg: 9 });
        g.at(0, 0.06, 0, g => g.cyl(0.045, 0.055, 0.13, '#d8c99a', { seg: 8, e: 0.25 }));
        g.at(0, 0.19, 0, g => g.cyl(0.02, 0.06, 0.05, '#7d3a2b', { seg: 8 }));
      } else if (k === 1) {
        g.box(0.26, 0.14, 0.18, '#8e3b2a', { j: 0.08 });
        g.at(0, 0.14, 0, g => g.box(0.18, 0.03, 0.025, KOV));
      } else if (k === 2) {
        g.at(0, 0.03, 0, g => {
          g.rz(1.35);
          g.box(0.035, 0.24, 0.03, SVETLE, { j: 0.1 });
          g.at(0, 0.2, 0, g => g.box(0.12, 0.05, 0.05, KOV, { e: -0.4 }));
        });
      } else {
        g.box(0.12, 0.18, 0.1, '#4d5a4a', { j: 0.08 });
        g.at(0, 0.12, 0.055, g => g.cyl(0.03, 0.03, 0.01, '#d8d2b8', { seg: 8 }));
      }
    });
  if (co === 'zbran')
    return rada(0.62, g => {
      g.at(-0.26, 0.06, 0, g => {
        g.rz(-Math.PI / 2 + 0.05);
        g.box(0.045, 0.2, 0.05, '#6b4526', { j: 0.1 });
        g.at(0, 0.18, 0, g => g.box(0.035, 0.36, 0.035, '#2c2f31', { e: -0.5 }));
      });
      g.at(0, 0, 0, g => g.box(0.5, 0.03, 0.16, '#5a4630', { j: 0.1 }));
    });
  if (co === 'naboje')
    return rada(0.24, () => {
      g.box(0.21, 0.12, 0.16, kus(r, ['#5b6540', '#7d6a45', '#6b5a3c']), { j: 0.1 });
      if (r() > 0.35) g.at(0, 0.12, 0, g => g.box(0.2, 0.11, 0.15, kus(r, ['#5b6540', '#7d6a45']), { j: 0.1 }));
    });
  if (co === 'cennost')
    return rada(0.4, (g, i) => {
      const k = i % 4;
      if (k === 0) {
        // rádio se svítící stupnicí
        g.box(0.34, 0.2, 0.15, '#5a3a22', { j: 0.08 });
        g.at(-0.06, 0.04, 0.077, g => g.box(0.18, 0.12, 0.008, '#a08a5c', { j: 0.1 }));
        g.at(0.1, 0.12, 0.077, g => g.box(0.09, 0.035, 0.008, '#ffd58a', { e: 0.8 }));
      } else if (k === 1) {
        // samovar
        g.cyl(0.06, 0.08, 0.05, '#a7812f', { seg: 9, e: -0.6 });
        g.at(0, 0.05, 0, g => g.lathe([[0.05, 0], [0.1, 0.06], [0.1, 0.15], [0.05, 0.19], [0.03, 0.24]], '#c29a3c', { seg: 11, e: -0.7 })); // prettier-ignore
      } else if (k === 2) {
        for (let b = 0; b < 4; b++)
          g.at(-0.11 + b * 0.07, 0, 0, g => g.box(0.055, r.f(0.17, 0.23), 0.15, kus(r, ['#7a2f28', '#2f4a63', '#3d5c42', '#8a6d35']), { j: 0.08 }));
      } else {
        g.lathe([[0.05, 0], [0.075, 0.06], [0.06, 0.12], [0.05, 0.16], [0.0, 0.2]], '#b83a2c', { seg: 10 }); // prettier-ignore
        g.at(0, 0.115, 0.045, g => g.sph(0.03, '#e8c79c', { seg: 7 }));
      }
    });
  // materiál
  rada(0.3, (g, i) => {
    const k = i % 4;
    if (k === 0) for (let y = 0; y < 3; y++) g.at(0, y * 0.05, 0, g => g.box(0.27, 0.045, 0.24, '#a98a5c', { j: 0.16 }));
    else if (k === 1) {
      g.cyl(0.11, 0.11, 0.05, '#6b4c30', { seg: 10 });
      g.at(0, 0.05, 0, g => g.cyl(0.08, 0.08, 0.1, '#b06a35', { seg: 10, e: -0.4 }));
      g.at(0, 0.15, 0, g => g.cyl(0.11, 0.11, 0.04, '#6b4c30', { seg: 10 }));
    } else if (k === 2) {
      g.box(0.24, 0.16, 0.2, '#7c6748', { j: 0.14 });
      g.at(0, 0.05, 0.102, g => g.box(0.13, 0.06, 0.005, '#d9cfae'));
    } else g.cyl(0.085, 0.095, 0.2, kus(r, ['#46607a', '#8a4a30', '#5f7352']), { seg: 9, e: -0.3 });
  });
}
/** Regál: záda, bočnice a tolik polic, kolik se vejde. Druhy zboží se po policích střídají. */
function regal(g: GB, r: Rng, w: number, h: number, druhy: string[], barva = SVETLE) {
  const n = Math.max(2, Math.round(h / 0.46)),
    k = h / n;
  g.at(0, 0, -0.17, g => g.box(w, h, 0.04, barva, { j: 0.1, ao: 0.1 }));
  for (const x of [-w / 2, w / 2]) g.at(x, 0, 0, g => g.box(0.05, h + 0.04, 0.36, barva, { j: 0.1 }));
  for (let i = 0; i < n; i++)
    g.at(0, i * k + 0.03, 0, g => {
      g.box(w, 0.035, 0.36, barva, { j: 0.1 });
      g.at(0, 0.035, 0.02, g => police(g, r, druhy[(n - 1 - i) % druhy.length] || '', w - 0.12, k - 0.08));
      // cenovky
      if (druhy[(n - 1 - i) % druhy.length])
        for (let q = 0; q < Math.floor(w / 0.5); q++)
          g.at(-w / 2 + 0.25 + q * 0.5 + r.f(-0.04, 0.04), -0.015, 0.185, g => g.box(0.09, 0.05, 0.006, '#efe6c6', { e: 0.1 }));
    });
}
/** Pruhovaná markýza: nahoře u zdi, dole s cípy. */
function markyza(g: GB, w: number, d: number, sklon: number, c1: string, c2: string) {
  const n = Math.round(w / 0.42);
  for (let i = 0; i < n; i++) {
    const a = -w / 2 + (i * w) / n,
      b = -w / 2 + ((i + 1) * w) / n,
      c = i % 2 ? c1 : c2;
    g.quad([a, -sklon, d], [b, -sklon, d], [b, 0, 0], [a, 0, 0], c, { j: 0.06, e: -0.92 });
    g.quad([a, -0.03, 0], [b, -0.03, 0], [b, -sklon - 0.03, d], [a, -sklon - 0.03, d], c, { j: 0.06 }, [0.6, 0.6, 0.6, 0.6]);
    g.quad([a, -sklon - 0.2, d], [b, -sklon - 0.2, d], [b, -sklon, d], [a, -sklon, d], c, { j: 0.06 });
    g.tri([a, -sklon - 0.2, d], [(a + b) / 2, -sklon - 0.3, d], [b, -sklon - 0.2, d], c, { j: 0.06 });
  }
}
/** Váha, sešit a zvonek: na pultu, ať je vidět, že se tu prodává. */
function naPultu(g: GB, x: number, on: boolean) {
  g.at(x, 0, 0, g => {
    g.box(0.34, 0.09, 0.26, '#a9b3ad', { j: 0.05 });
    g.at(0, 0.09, 0, g => g.cyl(0.03, 0.05, 0.16, '#a9b3ad', { seg: 8 }));
    g.at(0, 0.24, 0.02, g => {
      g.rx(-0.25);
      g.box(0.26, 0.2, 0.07, '#a9b3ad', { j: 0.04 });
      g.at(0, 0.02, 0.038, g => g.box(0.21, 0.15, 0.005, on ? '#fff0c4' : '#cfcab6', { e: on ? 0.7 : 0 }));
    });
    for (const s of [-1, 1]) g.at(s * 0.25, 0.11, 0, g => g.cyl(0.13, 0.09, 0.03, '#c9a94e', { seg: 12, e: -0.6 }));
  });
  g.at(x + 0.72, 0, 0.02, g => {
    g.box(0.24, 0.02, 0.18, '#3d4d5c');
    g.at(0, 0.02, 0, g => g.box(0.22, 0.012, 0.16, '#e4dcc0'));
  });
}
/** Holá žárovka na drátě. */
const zarovka = (g: GB, on: boolean, l = 0.4) => {
  g.at(0, -l, 0, g => g.box(0.012, l, 0.012, '#15130f'));
  g.at(0, -l - 0.05, 0, g => g.cyl(0.035, 0.035, 0.06, '#2b2620', { seg: 6 }));
  g.at(0, -l - 0.1, 0, g => g.sph(0.065, on ? '#ffe2a6' : '#9a968a', { e: on ? 3 : -0.5, seg: 8 }));
};
const rozloz = (o: O) => {
  const [jm = 'ЗАРЯ', b = '0', z = '', obor = ''] = (o.txt || '').split('|'),
    [, pod, pis, neon] = BARVY_K[+b] || BARVY_K[0];
  return { jm: jm || 'ЗАРЯ', pod, pis, neon, Z: z.split(','), on: !!o.on, obor };
};
/** Vývěska oboru na tyči: poznat ji musí i ten, kdo jde po druhé straně ulice. Stojí na svém místě, čelem k +Z. */
function vyveska(g: GB, obor: string, on: boolean, tyc = 0.5) {
  const f = VYVESKY[obor];
  if (!f) return;
  g.box(0.07, tyc, 0.07, KOV);
  g.at(0, tyc, 0, g => {
    g.at(0, 0, -0.06, g => g.box(1.06, 1.06, 0.06, '#2b2620', { j: 0.05 }));
    g.at(0, 0.03, -0.025, g => g.box(1, 1, 0.02, '#1b2022', { j: 0.05 }));
    g.at(0, 0.53, 0.02, g => f(g, on));
  });
}
const VYVESKY: Record<string, (g: GB, on: boolean) => void> = {
  // zelený kříž
  leky(g, on) {
    const c = on ? '#1fa354' : '#3c6b50',
      e = { e: on ? 1.1 : -0.2 };
    g.at(0, -0.4, 0, g => g.box(0.27, 0.8, 0.06, c, e));
    g.at(0, -0.135, 0.002, g => g.box(0.8, 0.27, 0.06, c, e));
    if (on) {
      g.at(0, -0.33, 0.034, g => g.box(0.07, 0.66, 0.01, '#c8ffd9', { e: 1.2 }));
      g.at(0, -0.035, 0.036, g => g.box(0.66, 0.07, 0.01, '#c8ffd9', { e: 1.2 }));
    }
  },
  // bublik s mákem
  jidlo(g, on) {
    const K = 24,
      bod = (i: number, r: number, z: number): [number, number, number] => [
        Math.cos((i / K) * Math.PI * 2) * r,
        Math.sin((i / K) * Math.PI * 2) * r,
        z
      ];
    g.tube(Array.from({ length: K + 1 }, (_, i) => bod(i, 0.28, 0.04)), 0.13, on ? '#dc9440' : '#a8742f', { e: on ? 0.4 : -0.3 }); // prettier-ignore
    for (let i = 0; i < K; i++) g.at(...bod(i, 0.28 + (i % 3) * 0.035 - 0.035, 0.155), g => g.box(0.022, 0.022, 0.02, '#2b2018'));
  },
  // klíč a kladivo na ponku
  dilna(g, on) {
    const c = on ? '#c9d3d6' : '#8b9091',
      e = { e: on ? 0.3 : -0.5 },
      oko = (y: number, r: number, od: number, po: number) =>
        g.tube(Array.from({ length: 13 }, (_, i): [number, number, number] => [Math.sin(od + (i / 12) * po) * r, y + Math.cos(od + (i / 12) * po) * r, 0.03]), 0.055, c, e); // prettier-ignore
    g.push();
    g.rz(0.62);
    g.at(0, -0.26, 0, g => g.box(0.11, 0.44, 0.06, c, e));
    // čelisti nahoře otevřené, dole očko
    oko(0.29, 0.13, 0.75, Math.PI * 2 - 1.5);
    oko(-0.33, 0.09, 0, Math.PI * 2);
    g.pop();
    g.push();
    g.rz(-0.72);
    g.at(0, -0.44, 0.08, g => g.box(0.07, 0.72, 0.05, on ? '#c98a4a' : '#94714a', { e: on ? 0.25 : 0 }));
    g.at(0.02, 0.24, 0.07, g => g.box(0.36, 0.14, 0.11, '#6d7679', { e: on ? 0.15 : -0.4 }));
    g.pop();
  },
  // paroží na prkénku
  lov(g, on) {
    const c = on ? '#f0deb0' : '#9a8a68',
      e = { e: on ? 0.5 : -0.2 };
    g.at(0, -0.42, 0, g => g.lathe([[0.1, 0], [0.17, 0.12], [0.13, 0.3], [0, 0.36]], '#7a5632', { seg: 8 })); // prettier-ignore
    for (const s of [-1, 1]) {
      g.tube([[s * 0.05, -0.12, 0.06], [s * 0.2, 0, 0.06], [s * 0.33, 0.14, 0.06], [s * 0.32, 0.38, 0.06]], 0.032, c, e); // prettier-ignore
      g.tube(
        [
          [s * 0.2, 0, 0.06],
          [s * 0.16, 0.2, 0.06]
        ],
        0.026,
        c,
        e
      );
      g.tube(
        [
          [s * 0.32, 0.12, 0.06],
          [s * 0.2, 0.32, 0.06]
        ],
        0.024,
        c,
        e
      );
    }
  },
  // kabát na ramínku
  odev(g, on) {
    const c = on ? '#d98a5c' : '#7a5a3a';
    g.tube([[0, 0.24, 0], [0, 0.34, 0], [0.07, 0.4, 0], [0.11, 0.33, 0]], 0.02, '#c6b27a', { e: on ? 0.6 : -0.4 }); // prettier-ignore
    g.quad([-0.2, -0.42, 0.03], [0.2, -0.42, 0.03], [0.13, 0.2, 0.03], [-0.13, 0.2, 0.03], c, { e: on ? 0.35 : 0 });
    for (const s of [-1, 1]) {
      const a: [number, number, number][] = [[s * 0.12, 0.22, 0.02], [s * 0.36, -0.14, 0.02], [s * 0.25, -0.2, 0.02], [s * 0.12, 0.02, 0.02]]; // prettier-ignore
      g.quad(...((s > 0 ? [...a].reverse() : a) as [(typeof a)[0], (typeof a)[0], (typeof a)[0], (typeof a)[0]]), c, { e: on ? 0.25 : 0 });
    }
    g.at(0, -0.4, 0.045, g => g.box(0.015, 0.56, 0.01, '#2b2018'));
    for (let i = 0; i < 3; i++) g.at(0.045, -0.2 + i * 0.14, 0.05, g => g.box(0.03, 0.03, 0.01, '#f0deb0', { e: on ? 0.6 : 0 }));
  },
  // staré hodiny
  starina(g, on) {
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2,
        b = ((i + 1) / 20) * Math.PI * 2;
      g.tri(
        [0, 0, 0.03],
        [Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0.03],
        [Math.cos(b) * 0.38, Math.sin(b) * 0.38, 0.03],
        on ? '#f6e3b0' : '#a89a78',
        { e: on ? 0.7 : 0 }
      );
    }
    g.tube(Array.from({ length: 21 }, (_, i): [number, number, number] => [Math.cos((i / 20) * Math.PI * 2) * 0.4, Math.sin((i / 20) * Math.PI * 2) * 0.4, 0.03]), 0.035, '#b88a34', { e: -0.5 }); // prettier-ignore
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.at(Math.cos(a) * 0.3, Math.sin(a) * 0.3 - 0.02, 0.04, g => g.box(0.03, 0.04, 0.01, '#2b2018'));
    }
    g.at(0, 0, 0.05, g => g.box(0.03, 0.27, 0.012, '#2b2018'));
    g.at(0.09, -0.01, 0.052, g => g.box(0.2, 0.03, 0.012, '#2b2018'));
  }
};
/** Bedýnky před krámem: jablka, brambory, zelí. */
function bedynka(g: GB, r: Rng, c: string) {
  g.box(0.62, 0.06, 0.44, SVETLE, { j: 0.12 });
  for (const z of [-0.21, 0.21]) g.at(0, 0, z, g => g.box(0.62, 0.26, 0.03, SVETLE, { j: 0.18 }));
  for (const x of [-0.3, 0.3]) g.at(x, 0, 0, g => g.box(0.03, 0.26, 0.42, SVETLE, { j: 0.18 }));
  for (let i = 0; i < 14; i++) g.at(r.f(-0.23, 0.23), r.f(0.14, 0.24), r.f(-0.15, 0.15), g => g.sph(r.f(0.06, 0.085), c, { seg: 7, j: 0.18 }));
}
/** Černá tabule s křídou. */
function tabule(g: GB, r: Rng) {
  g.rx(-0.16);
  g.box(0.62, 0.95, 0.04, SVETLE, { j: 0.12 });
  g.at(0, 0.18, 0.022, g => g.box(0.52, 0.7, 0.01, '#20292a', { e: -0.2 }));
  for (let i = 0; i < 5; i++) {
    const w = r.f(0.18, 0.4);
    g.at(-0.21 + w / 2, 0.74 - i * 0.12, 0.03, g => g.box(w, 0.022, 0.004, kus(r, ['#e8e4d4', '#e8e4d4', '#e0b95a'])));
  }
}
const figurina = (g: GB, r: Rng, c: string, zena: boolean) => {
  g.cyl(0.16, 0.18, 0.04, '#2b2622', { seg: 10 });
  g.at(0, 0.04, 0, g => g.cyl(0.025, 0.025, 0.6, KOV, { seg: 6 }));
  g.at(0, 0.5, 0, g => g.lathe(zena ? [[0.3, 0], [0.19, 0.42], [0.15, 0.5], [0.2, 0.72], [0.17, 0.92], [0.06, 1]] : [[0.22, 0], [0.2, 0.4], [0.24, 0.75], [0.2, 0.95], [0.07, 1.02]], c, { seg: 11, j: 0.06 })); // prettier-ignore
  g.at(0, 1.5, 0, g => g.cyl(0.045, 0.05, 0.12, '#d9c7a8', { seg: 7 }));
  g.at(0, 1.7, 0, g => g.sph(0.11, '#d9c7a8', { seg: 9 }));
  if (r() > 0.4) g.at(0, 1.76, 0, g => g.cyl(0.1, 0.14, 0.1, zena ? '#8d4a3e' : '#4b4238', { seg: 10 }));
};

export const KRAMOVE: Record<string, (g: GB, r: Rng, o: O) => void> = {
  kram1(g, r, o) {
    const { jm, pod, pis, Z, on, obor } = rozloz(o),
      W = 4.4;
    // prkenná podlaha a záda s regálem
    for (let i = 0; i < 9; i++) g.at(-W / 2 + (i + 0.5) * (W / 9), 0, -0.2, g => g.box(W / 9 - 0.02, 0.12, 2.1, DREVO, { j: 0.2 }));
    g.at(0, 0.12, -1.18, g => {
      for (let i = 0; i < 14; i++)
        g.at(-W / 2 + (i + 0.5) * (W / 14), 0, 0, g => g.box(W / 14 - 0.012, 2.35 + r.f(-0.04, 0.02), 0.05, DREVO, { j: 0.22 }));
    });
    for (const x of [-W / 2, W / 2]) for (let i = 0; i < 4; i++) g.at(x, 0.12 + i * 0.3, -0.75, g => g.box(0.05, 0.28, 0.9, DREVO, { j: 0.2 }));
    g.at(-1.05, 0.12, -0.95, g => regal(g, r, 2, 1.75, [Z[0], Z[1]]));
    g.at(1.05, 0.12, -0.95, g => regal(g, r, 2, 1.75, [Z[2], Z[3]]));
    // čtyři sloupky a střecha z plachty
    for (const x of [-W / 2, W / 2]) {
      g.at(x, 0, -1.15, g => g.box(0.11, 2.95, 0.11, '#5b432c', { j: 0.14 }));
      g.at(x, 0, 0.72, g => g.box(0.11, 2.6, 0.11, '#5b432c', { j: 0.14 }));
      g.at(x, 2.5, -0.2, g => g.box(0.08, 0.09, 1.9, '#5b432c', { j: 0.14 }));
    }
    g.at(0, 3.05, -1.35, g => markyza(g, W + 0.5, 1.45, 0.5, pod, '#d8cdb0'));
    // pult: prkna, nahoře svítí váha
    g.at(0, 0.12, 0.62, g => {
      for (let i = 0; i < 12; i++)
        g.at(-W / 2 + 0.12 + (i + 0.5) * ((W - 0.24) / 12), 0, 0.2, g => g.box((W - 0.24) / 12 - 0.012, 0.86, 0.05, pod, { j: 0.16 }));
      g.at(0, 0.86, 0.02, g => g.box(W - 0.1, 0.07, 0.62, SVETLE, { j: 0.12 }));
      g.at(0, 0.93, 0.02, g => {
        naPultu(g, 0.7, on);
        for (let i = 0; i < 3; i++) g.at(-1.7 + i * 0.5, 0, 0.02, g => police(g, r, Z[i % Math.max(1, Z.length)] || '', 0.44, 0.24));
      });
    });
    // cedule na hraně střechy
    g.at(0, 2.42, 0.72, g => {
      const w = Math.min(W - 0.3, jm.length * 0.36 + 0.5);
      g.box(W + 0.3, 0.09, 0.09, '#5b432c', { j: 0.14 });
      g.box(w, 0.5, 0.06, '#3c2c1d', { j: 0.08 });
      g.at(0, 0.04, 0.035, g => g.box(w - 0.1, 0.42, 0.02, pod, { j: 0.06 }));
      g.at(0, 0.12, 0.05, g => napis(g, jm, 0.27, pis, { t: 0.05, e: on ? 0.3 : 0 }));
    });
    for (const x of [-1.95, 1.95]) g.at(x, 2.45, 0.78, g => zarovka(g, on, 0.24));
    g.at(0, 2.5, -0.2, g => zarovka(g, on, 0.3));
    // girlanda praporků
    for (let i = 0; i < 12; i++) {
      const x = -2.3 + (i * 4.6) / 11,
        y = 2.42 - Math.sin((i / 11) * Math.PI) * 0.16;
      if (Math.abs(x) > jm.length * 0.18 + 0.3)
        g.tri([x - 0.1, y, 0.8], [x, y - 0.22, 0.8], [x + 0.1, y, 0.8], kus(r, ['#a8412f', '#c9a13c', '#3f6b7d', '#e0d6ba']), { j: 0.1 });
    }
    g.at(1.62, 2.55, 0.8, g => vyveska(g, obor, on, 0.42));
    // bedýnky a tabule před pultem
    g.at(-1.9, 0.12, 1.22, g => bedynka(g, r, '#a8412f'), 0.1);
    g.at(-1.15, 0, 1.22, g => bedynka(g, r, '#9a7b4c'), -0.06);
    g.at(2.02, 0, 1.25, g => tabule(g, r), -0.2);
  },
  kram2(g, r, o) {
    const { jm, pod, pis, Z, on, obor } = rozloz(o),
      W = 7.4,
      D = 4.2,
      H = 3.2,
      zed = '#b3a287',
      F = D / 2 - 0.3;
    // sokl a podlaha s dlaždicemi
    g.at(0, 0, -0.3, g => g.box(W + 0.3, 0.2, D + 0.2, '#6d675c', { j: 0.08 }));
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 6; j++)
        g.at(-W / 2 + 0.3 + i * 0.6, 0.2, -D / 2 + 0.1 + j * 0.6, g => g.box(0.585, 0.012, 0.585, (i + j) % 2 ? '#8a5a45' : '#c4b594', { j: 0.08 }));
    // tři stěny: zevnitř omítka s barevným pruhem, zvenku cihly
    g.at(0, 0.2, -D / 2 - 0.25, g => {
      g.box(W, H, 0.22, '#8d5a44', { j: 0.08, ao: 0.3 });
    });
    // příčka: před ní se prodává, za ní je sklad
    g.at(0, 0.2, F - 1.85, g => {
      g.box(W - 0.3, 1.3, 0.12, mix(pod), { j: 0.03, e: on ? 0.1 : 0 });
      g.at(0, 1.3, 0, g => g.box(W - 0.3, H - 1.3, 0.12, '#d8caa6', { j: 0.03, e: on ? 0.22 : 0 }));
    });
    for (const s of [-1, 1])
      g.at(s * (W / 2 - 0.1), 0.2, -0.3, g => {
        g.box(0.22, H, D - 0.1, '#8d5a44', { j: 0.08, ao: 0.3 });
        g.at(-s * 0.12, 0, 0, g => g.box(0.02, H, D - 0.2, '#d8caa6', { j: 0.03 }));
        // cihly na boku
        for (let y = 0; y < 12; y++)
          for (let z = 0; z < 6; z++)
            if (r() > 0.45)
              g.at(s * 0.115, 0.06 + y * 0.26, -D / 2 + 0.45 + z * 0.62 + (y % 2) * 0.3, g =>
                g.box(0.02, 0.2, 0.52, kus(r, ['#97614a', '#7d4c38', '#a56f55']), { j: 0.1 })
              );
      });
    // čelo: vlevo výloha, vpravo otevřený výdej, mezi tím sloupky
    const sl = (x: number, w = 0.26) =>
      g.at(x, 0.2, F, g => (g.box(w, H, 0.3, zed, { j: 0.06, ao: 0.3 }), g.at(0, 0, 0.16, g => g.box(w - 0.08, 0.9, 0.02, pod, { j: 0.05 }))));
    sl(-W / 2 + 0.13);
    sl(-0.95);
    sl(W / 2 - 0.13);
    g.at(0, H - 0.4, F, g => g.box(W, 0.6, 0.3, zed, { j: 0.05 }));
    // výloha: sokl, zboží na stupních, sklo jen naznačené rámem
    g.at(-2.25, 0.2, F, g => {
      g.box(2.4, 0.62, 0.26, pod, { j: 0.08 });
      for (const x of [-1.16, 0, 1.16]) g.at(x, 0.62, 0.06, g => g.box(0.06, 1.98, 0.06, '#e2d8bd', { j: 0.04 }));
      g.at(0, 1.98, 0.06, g => g.box(2.4, 0.06, 0.06, '#e2d8bd'));
      g.at(0, 0.62, -0.35, g => {
        g.box(2.3, 0.05, 0.62, '#e9dfc4', { j: 0.03, e: on ? 0.18 : 0 });
        g.at(-0.55, 0.05, 0.1, g => police(g, r, Z[0] || '', 1, 0.3));
        g.at(0.6, 0.05, 0.1, g => police(g, r, Z[1] || Z[0] || '', 1, 0.3));
        g.at(0, 0.05, -0.2, g => g.box(2.2, 0.36, 0.26, '#e9dfc4', { j: 0.03, e: on ? 0.18 : 0 }));
        g.at(0, 0.41, -0.2, g => police(g, r, Z[2] || Z[0] || '', 2, 0.3));
      });
      // papírové hvězdice a závěs ve výloze
      for (let i = 0; i < 4; i++)
        g.at(-0.9 + i * 0.6, 1.98 - r.f(0.25, 0.6), -0.1, g => g.sph(0.07, kus(r, ['#d9b04a', '#b8432f', '#5f8f9a']), { seg: 5, e: on ? 0.4 : 0 }));
    });
    // regály podél zadní stěny
    g.at(-2.25, 0.21, F - 1.52, g => regal(g, r, 2.3, 2.25, [Z[0], Z[1], Z[2]], '#a5835a'));
    g.at(0.25, 0.21, F - 1.52, g => regal(g, r, 2.4, 2.25, [Z[3], Z[4], Z[5]], '#a5835a'));
    g.at(2.55, 0.21, F - 1.52, g => regal(g, r, 2, 2.25, [Z[6], Z[7]], '#a5835a'));
    // pult v otevřeném výdeji
    g.at(1.35, 0.2, F - 0.08, g => {
      g.box(4.1, 0.92, 0.5, pod, { j: 0.07, ao: 0.35 });
      for (let i = 0; i < 6; i++) g.at(-1.7 + i * 0.68, 0.14, 0.26, g => g.box(0.54, 0.64, 0.02, mix(pod), { j: 0.05 }));
      g.at(0, 0.92, 0.02, g => g.box(4.25, 0.07, 0.68, '#d9cfb4', { j: 0.04, e: -0.3 }));
      g.at(0, 0.99, 0.02, g => {
        naPultu(g, 0.95, on);
        // pokladna
        g.at(-1.35, 0, 0, g => {
          g.box(0.46, 0.2, 0.4, '#3a3d3c', { e: -0.4 });
          g.at(0, 0.2, -0.08, g => (g.rx(-0.35), g.box(0.42, 0.24, 0.1, '#4a4e4c', { e: -0.4 })));
          for (let i = 0; i < 8; i++)
            g.at(-0.14 + (i % 4) * 0.09, 0.22 + Math.floor(i / 4) * 0.02, 0.1 - Math.floor(i / 4) * 0.1, g =>
              g.cyl(0.025, 0.025, 0.03, '#e8dfc4', { seg: 6 })
            );
        });
      });
    });
    // střecha s římsou, sněhová deska si lehne sama; komín kouří, když se topí
    g.at(0, H + 0.2, -0.15, g => {
      g.box(W + 0.5, 0.22, D + 0.55, '#7a7263', { j: 0.05 });
      g.at(0, 0.22, D / 2 + 0.16, g => g.box(W + 0.5, 0.5, 0.16, zed, { j: 0.05 }));
    });
    g.at(2.7, H + 0.4, -1.5, g => {
      g.box(0.5, 0.95, 0.5, '#7d4c38', { j: 0.14 });
      g.at(0, 0.95, 0, g => g.box(0.6, 0.1, 0.6, '#5f5a50'));
      if (on) g.kour(0, 1.2, 0, 0.6);
    });
    // štít s písmeny a řadou žárovek
    g.at(0, H + 0.36, D / 2 + 0.16, g => {
      const w = Math.min(W - 0.4, jm.length * 0.62 + 0.9);
      g.box(w, 0.86, 0.12, '#2b2620', { j: 0.04 });
      g.at(0, 0.05, 0.065, g => g.box(w - 0.12, 0.76, 0.02, pod, { j: 0.05 }));
      g.at(0, 0.19, 0.09, g => napis(g, jm, 0.48, pis, { t: 0.085, e: on ? 0.35 : 0.05 }));
      const n = Math.round(w / 0.34);
      for (const y of [0.02, 0.84])
        for (let i = 0; i <= n; i++)
          g.at(-w / 2 + (i * w) / n, y, 0.09, g => g.sph(0.045, on ? '#ffcf7a' : '#8f897a', { e: on ? 1.3 : -0.3, seg: 6 }));
    });
    g.at(W / 2 - 0.55, H + 1.24, D / 2 + 0.05, g => vyveska(g, obor, on, 0.3));
    // markýza nad výdejem a nad výlohou
    g.at(1.35, 3.02, F + 0.16, g => markyza(g, 4.4, 0.5, 0.24, pod, '#ddd3b6'));
    g.at(-2.25, 3.02, F + 0.16, g => markyza(g, 2.6, 0.5, 0.24, pod, '#ddd3b6'));
    for (const x of [-2.2, 0.3, 2.4]) g.at(x, H + 0.1, F - 0.7, g => zarovka(g, on, 0.5));
    // před krámem
    g.at(-3.15, 0, F + 0.62, g => bedynka(g, r, '#a8412f'), 0.08);
    g.at(-2.4, 0, F + 0.62, g => bedynka(g, r, '#7d9150'), -0.05);
    g.at(-1.35, 0, F + 0.6, g => tabule(g, r), 0.15);
  },
  kram3(g, r, o) {
    const { jm, pod, neon, Z, on, obor } = rozloz(o),
      W = 12.2,
      D = 6,
      P = 3.5,
      H2 = 3.1,
      beton = '#b9b2a2',
      F = D / 2 - 0.35;
    // široké schody a podlaha z kamene
    g.at(0, 0, -0.1, g => g.box(W + 0.5, 0.14, D + 0.6, '#7d786c', { j: 0.06 }));
    g.at(0, 0.14, -0.3, g => g.box(W + 0.1, 0.12, D + 0.1, '#928c7e', { j: 0.06 }));
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 7; j++)
        g.at(-5.75 + i * 0.767, 0.26, -2.85 + j * 0.767, g => g.box(0.75, 0.012, 0.75, (i + j) % 2 ? '#6f675a' : '#cfc4a8', { j: 0.05, e: -0.35 }));
    // zadní a boční stěny
    g.at(0, 0.26, -D / 2 - 0.2, g => {
      g.box(W, P + H2, 0.24, beton, { j: 0.05, ao: 0.25 });
      g.at(0, 0, 0.13, g => g.box(W - 0.3, P, 0.02, '#d9cfb0', { j: 0.02, e: on ? 0.08 : 0 }));
      g.at(0, 1.9, 0.15, g => g.box(W - 0.3, 0.1, 0.02, pod));
    });
    for (const s of [-1, 1])
      g.at(s * (W / 2 - 0.1), 0.26, -0.3, g => {
        g.box(0.24, P + H2, D, beton, { j: 0.05, ao: 0.25 });
        // reliéf z kosočtverců
        for (let y = 0; y < 6; y++)
          for (let z = 0; z < 5; z++)
            g.at(s * 0.13, 0.9 + y * 1, -2.3 + z * 1.1, g => {
              g.rx(Math.PI / 4);
              g.at(0, -0.24, 0, g => g.box(0.06, 0.48, 0.48, '#a39b8a', { j: 0.06 }));
            });
      });
    // sloupy podloubí
    for (const x of [-W / 2 + 0.25, -2.05, 2.05, W / 2 - 0.25])
      g.at(x, 0.26, F + 0.1, g => {
        g.box(0.42, P, 0.42, '#cbc3b0', { j: 0.04, ao: 0.3 });
        g.at(0, 0, 0, g => g.box(0.52, 0.3, 0.52, '#6d675a', { j: 0.05 }));
        g.at(0, P - 0.22, 0, g => g.box(0.54, 0.22, 0.54, '#a39b8a', { j: 0.05 }));
      });
    // regály podél zdi: čtyři oddělení, každé má nahoře svítící nápisový pruh
    g.at(0, 0.26, F - 2.6, g => g.box(W - 0.3, P, 0.1, '#d9cfb0', { j: 0.02, e: on ? 0.2 : 0 }));
    [-4.5, -1.5, 1.5, 4.5].forEach((x, i) =>
      g.at(x, 0.27, F - 2.3, g => {
        regal(g, r, 2.7, 2.55, [Z[i * 3], Z[i * 3 + 1], Z[i * 3 + 2]], '#8f7450');
        g.at(0, 2.66, 0.06, g => {
          g.box(2.6, 0.26, 0.16, '#2b2620', { j: 0.03 });
          g.at(0, 0.05, 0.085, g => g.box(2.45, 0.16, 0.01, on ? '#ffd592' : '#8f8773', { e: on ? 0.7 : 0 }));
        });
      })
    );
    // dlouhý prosklený pult přes celé čelo, uprostřed průchod
    for (const s of [-1, 1])
      g.at(s * 3.65, 0.26, F - 0.45, g => {
        g.box(3.6, 0.42, 0.62, pod, { j: 0.05, ao: 0.3 });
        g.at(0, 0.42, 0, g => {
          g.box(3.5, 0.03, 0.56, '#efe5ca', { e: on ? 0.35 : 0 });
          g.at(0, 0.03, 0.06, g => police(g, r, Z[s < 0 ? 12 : 13] || Z[s < 0 ? 0 : 3] || '', 3.3, 0.3));
          for (const x of [-1.76, -0.6, 0.6, 1.76]) g.at(x, 0, 0.29, g => g.box(0.035, 0.5, 0.035, '#c6b27a', { e: -0.6 }));
        });
        g.at(0, 0.92, 0, g => g.box(3.62, 0.05, 0.66, '#c6b27a', { j: 0.03, e: -0.6 }));
      });
    g.at(0, 0.26, F - 0.45, g => {
      g.box(2.6, 0.92, 0.66, '#5b4632', { j: 0.06, ao: 0.3 });
      for (let i = 0; i < 4; i++) g.at(-0.93 + i * 0.62, 0.14, 0.335, g => g.box(0.5, 0.62, 0.02, '#755b40', { j: 0.05 }));
      g.at(0, 0.92, 0, g => g.box(2.75, 0.07, 0.76, '#d9cfb4', { j: 0.03, e: -0.4 }));
      g.at(0, 0.99, 0, g => naPultu(g, -0.6, on));
    });
    // velký lustr
    g.at(0, P + 0.1, 0.2, g => {
      g.at(0, -0.7, 0, g => g.box(0.04, 0.7, 0.04, '#a7812f'));
      g.at(0, -0.8, 0, g => g.cyl(0.5, 0.42, 0.06, '#a7812f', { seg: 16, e: -0.6 }));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.at(Math.cos(a) * 0.46, -0.88, Math.sin(a) * 0.46, g => g.sph(0.09, on ? '#fff0c8' : '#b5b0a0', { e: on ? 2.8 : -0.3, seg: 7 }));
      }
    });
    for (const x of [-4.4, 4.4]) g.at(x, P + 0.2, 0.2, g => zarovka(g, on, 0.6));
    // patro: strop, okna s figurínami, svislá žebra
    g.at(0, P + 0.26, -0.2, g => {
      g.box(W, 0.34, D + 0.35, beton, { j: 0.04 });
      g.at(0, 0.34, D / 2 - 0.1, g => {
        g.box(W, H2 - 0.34, 0.12, on ? '#5b4a33' : '#23282a', { j: 0.03 });
        for (let i = 0; i < 6; i++)
          g.at(-5.05 + i * 2.02, 0.2, 0.07, g => {
            g.box(1.76, 2.2, 0.03, ['#1b2226', kus(r, ['#e8a95c', '#dd9a4c', '#efb869'])][+!!on], { e: on ? 0.5 : -0.7, j: 0.03 });
            g.at(0, 0, 0.14, g => {
              g.box(1.8, 0.07, 0.24, '#8f8877');
              g.at(
                -0.36,
                0.07,
                0,
                g => g.push().s(0.98) && (figurina(g, r, kus(r, ['#7a3f34', '#3f5a6b', '#5d6b45', '#8a6d35']), i % 2 === 0), g.pop())
              );
              g.at(
                0.4,
                0.07,
                0,
                g =>
                  g.push().s(0.98) &&
                  (i % 3 === 1 ? police(g, r, 'cennost', 0.7, 0.5) : figurina(g, r, kus(r, ['#a88a5c', '#54606e', '#6f3b45']), i % 2 === 1), g.pop())
              );
            });
          });
      });
      for (let i = 0; i < 7; i++) g.at(-6.06 + i * 2.02, 0.2, D / 2 + 0.05, g => g.box(0.2, H2, 0.34, '#cbc3b0', { j: 0.04 }));
      // barevný pás s malým nápisem nad podloubím
      g.at(0, -0.02, D / 2 + 0.12, g => {
        g.box(W + 0.2, 0.4, 0.16, pod, { j: 0.04 });
        g.at(0, -0.05, 0.1, g => g.box(W + 0.2, 0.05, 0.03, on ? neon : '#5a554b', { e: on ? 1.1 : 0 }));
      });
      g.at(0, H2 + 0.1, -0.05, g => {
        g.box(W + 0.4, 0.3, D + 0.5, '#8c8576', { j: 0.04 });
        g.at(0, 0.3, D / 2 + 0.1, g => g.box(W + 0.4, 0.12, 0.2, '#a39b8a'));
      });
    });
    // neonová písmena na střeše na lešení
    // s vývěskou na rohu je na písmena o kus míň místa
    const h = Math.min(1.25, (W - (obor ? 4.6 : 1.6)) / (jm.length * 0.99)),
      nw = jm.length * h * 0.98;
    g.at(0, P + H2 + 0.68, F - 0.05, g => {
      const n = Math.max(3, Math.round(nw / 1.4));
      for (let i = 0; i <= n; i++) {
        const x = -nw / 2 + (i * nw) / n;
        g.at(x, 0, -0.12, g => g.box(0.06, h + 0.62, 0.06, KOV));
        g.at(x, 0.1, -0.12, g => (g.rx(-0.6), g.box(0.05, h * 0.95, 0.05, KOV)));
      }
      for (const y of [0.32, h + 0.42]) g.at(0, y, -0.12, g => g.box(nw + 0.2, 0.05, 0.05, KOV));
      g.at(0, 0.42, 0, g => {
        napis(g, jm, h, on ? neon : '#8f8a7c', { t: h * 0.14, hl: 0.12, e: on ? 0.75 : 0 });
        // světlá trubice uprostřed písmene
        if (on) g.at(0, 0, 0.075, g => napis(g, jm, h, '#fff0dc', { t: h * 0.035, e: 1.1 }));
      });
    });
    // na levém rohu vývěska, na pravém hodiny
    g.at(-W / 2 + 0.7, P + H2 + 0.68, F, g => g.push().s(1.35) && (vyveska(g, obor, on, 0.35), g.pop()));
    g.at(W / 2 - 0.9, P + H2 + 0.68, F, g => void (nw < W - 3.4 && hodiny(g, on)));
    // zeleň a lavičky u vchodu
    for (const s of [-1, 1])
      g.at(s * 5.5, 0.14, F + 0.72, g => {
        g.box(0.7, 0.42, 0.44, '#8f8877', { j: 0.08 });
        for (let i = 0; i < 7; i++)
          g.at(r.f(-0.26, 0.26), 0.42, r.f(-0.12, 0.12), g => g.cyl(0.0, 0.1, r.f(0.3, 0.6), '#4d6b45', { seg: 6, j: 0.2 }));
      });
  }
};
const hodiny = (g: GB, on: boolean) => {
  g.box(0.1, 0.5, 0.1, KOV);
  g.at(0, 0.95, 0, g => {
    g.rx(Math.PI / 2);
    g.at(0, -0.09, 0, g => g.cyl(0.5, 0.5, 0.18, TMA, { seg: 20 }));
    g.at(0, 0.09, 0, g => g.cyl(0.44, 0.44, 0.012, on ? '#f2dfb4' : PLECH, { seg: 20, e: on ? 0.22 : 0 }));
  });
  g.at(0, 0.93, 0.115, g => g.box(0.035, 0.32, 0.01, '#1a1714'));
  g.at(0.09, 0.93, 0.115, g => (g.rz(-1.2), g.box(0.03, 0.22, 0.01, '#1a1714')));
};
/** Světlejší odstín štítu na výplně pultu a na soklu. */
function mix(c: string): string {
  const n = parseInt(c.slice(1), 16),
    f = (v: number) => Math.round(v + (216 - v) * 0.22);
  return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join('');
}
