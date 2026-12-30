// Co lidé dělají rukama, když žijí svůj život: odhazují sníh, zametají, štípou dříví, myjí okno, hrají, čtou, koulují se.
// A co kdo nese: vedra na vahadle, avosku, kufr, náruč dřeva, saně, kočárek. Připojuje se jen přes actors.ts.
// Pózy jsou psané ve světě postavy (stopy u nuly, čelem k +Z) a na čísla kostry je převede hrudnik(); nahoře jsou jen
// funkce a popisy, hodnoty z actors.ts se čtou až za běhu.
import * as THREE from 'three';
import type { GB } from './geo';
import { clamp, lerp } from '../core/rng';
import { SB, ss, n3, lin, mul, tone, dark, LATKY } from './actors';
import { RY, HX, HY, HZ, HP, HW, HRo, SP, SW, SR, CP, CW, CR, NP, NW, NR, NS, AR, AL, LR, LL, LG, ANY } from './actors';
import { kf, n1, set, stand, HUMAN, TOOL, Pose, Ctx, Anim, Look } from './actors';
import { nasada, deska, Nastroj } from './actors2';

const { PI, sin, cos, abs, max, floor } = Math;
/** Činnosti, které umí jen lidé. Sedí se na tom, co je pod postavou: na lavičce, nebo na tom, co má v `Look.pod`. */
export type Cinnost =
  | 'hazi' /* odhazuje sníh */
  | 'mete'
  | 'seka' /* štípe dříví na špalku */
  | 'myje' /* okno nebo zeď před sebou */
  | 'klepe' /* koberec */
  | 'vesi' /* prádlo na šňůru */
  | 'pumpuje'
  | 'hraje' /* vsedě na nástroj; buben ve stoje */
  | 'cte' /* vsedě noviny */
  | 'ji' /* vsedě z ešusu */
  | 'uohne' /* sedí a hřeje se */
  | 'mava'
  | 'tanci'
  | 'kouluje' /* dítě hází koule před sebe */
  | 'skace' /* dítě přes švihadlo */
  | 'leze' /* po žebříku před sebou */
  | 'slape'; /* jede na kole */
export type Nese =
  | 'vedra'
  | 'koromyslo'
  | 'taska'
  | 'kufr'
  | 'drevo'
  | 'bedna'
  | 'pytel'
  | 'kanystr'
  | 'hul'
  | 'sane'
  | 'kocarek'
  | 'miminko'
  | 'tranzistor'
  | 'lucerna'
  | 'lopata';
export type Hudba = 'harmonika' | 'kytara' | 'balalajka' | 'dombra' | 'buben' | 'bici' | 'cello' | 'klavir';

/** Věc, která k činnosti patří a není to nástroj v pravé pěsti. */
export interface Rek {
  k: string;
  kam: 'prava' | 'leva' | 'hrud' | 'zem';
  b: (g: SB) => void;
  /** visí z ruky rovně dolů, ať se ruka kývá jak chce */ visi?: boolean;
  /** posun a otočení proti místu, kam patří */ p?: [number, number, number];
  r?: [number, number, number];
  stin?: boolean;
  /** hýbe se sama */ hyb?: (m: THREE.Object3D, t: number, c: Ctx) => void;
}

// ───────────────────────── převod ze světa postavy do čísel kostry
const E = new THREE.Euler(0, 0, 0, 'YXZ'),
  qP = new THREE.Quaternion(),
  qC = new THREE.Quaternion(),
  qi = new THREE.Quaternion(),
  qt = new THREE.Quaternion(),
  vC = new THREE.Vector3(),
  vt = new THREE.Vector3();
const eul = (p: number, y: number, r: number, q: THREE.Quaternion) => q.setFromEuler(E.set(p, y, r, 'YXZ'));
/** Kde je po předklonu a otočení trupu hrudník. Volá se, až jsou trup a boky hotové. */
function hrudnik(P: Pose) {
  eul(P[HP], P[HW], P[HRo], qP);
  vC.set(0, 0.09, 0).applyQuaternion(qP);
  vC.x += P[HX];
  vC.y += 0.95 + P[HY];
  vC.z += P[HZ];
  qC.copy(qP).multiply(eul(P[SP], P[SW], P[SR], qt));
  vC.add(vt.set(0, 0.15, 0).applyQuaternion(qC));
  qC.multiply(eul(P[CP], P[CW], P[CR], qt));
  qi.copy(qC).invert();
}
/** Ruka na místo ve světě postavy. */
function ruka(P: Pose, a: number, x: number, y: number, z: number, lok = 0.7) {
  const s = a === AR ? -1 : 1;
  vt.set(s * 0.19, 0.215, -0.005)
    .applyQuaternion(qC)
    .add(vC);
  vt.set(x - vt.x, y - vt.y, z - vt.z).applyQuaternion(qi);
  set(P, a, s * vt.x, vt.y, vt.z, 0, 0, 0, 0, lok);
}
/** Pravá pěst s nástrojem: místo a natočení ve světě postavy. */
function pest(P: Pose, x: number, y: number, z: number, p: number, yw: number, r: number, lok = 0.7) {
  ruka(P, AR, x, y, z, lok);
  E.setFromQuaternion(qt.copy(qi).multiply(eul(p, yw, r, qP)), 'YXZ');
  // stejné natočení jde zapsat dvojím způsobem; bere se ten bez přetočení, jinak by se nástroj při nástupu protočil
  const pres = abs(E.y) > PI / 2;
  set(P, AR + 3, pres ? PI - E.x : E.x, pres ? E.y - PI * Math.sign(E.y) : E.y, pres ? E.z - PI * Math.sign(E.z || 1) : E.z, 1);
}
/** Obě ruce na dlouhé násadě. */
function obema(P: Pose, x: number, y: number, z: number, p: number, yw: number, r: number, lok = 0.7, lokL = 0.6) {
  pest(P, x, y, z, p, yw, r, lok);
  P[LG] = 1;
  P[AL + 7] = lokL;
}
/** Sklon násady, při kterém její konec (d od pěsti) leží ve výšce h, když je pěst ve výšce y. */
const kZemi = (y: number, d: number, h = 0.03) => PI - Math.acos(clamp((y - h) / d, -1, 1));
/** Přešel cyklus přes místo, kde to křuplo? Podle toho hra pustí zvuk. */
function rana(c: Ctx, u: number, kde: number) {
  if (u >= kde && (c.mu ?? 1) < kde) c.rany = (c.rany || 0) + 1;
  c.mu = u;
}
/** Průběh jednoho cyklu: čas 0 až 1 a hodnoty v uzlech. */
const faze = (t: number, T: number, c: Ctx, tuhle = 1.7) => {
  const x = (t + c.sd * tuhle) / T;
  return x - floor(x);
};
const uzly =
  (u: number, T: number[]) =>
  (...v: number[]) =>
    kf(
      u,
      T.map((x, i) => [x, v[i]])
    );
/** Nohy a pánev vsedě, stejně vysoko jako `sit`. */
function vsede(P: Pose, t: number, c: Ctx) {
  stand(P);
  P[HY] = -0.405;
  P[HZ] = -0.02;
  P[HP] = -0.06;
  P[SP] = 0.08;
  P[CP] = 0.06 + 0.012 * sin(t * 1.5 + c.sd);
  set(P, LR, 0.13, ANY, 0.42, 0, 0.2, 0.25);
  set(P, LL, 0.13, ANY, 0.4, 0, 0.2, 0.25);
}
/** Kde je střed klik proti jezdci, jak jsou dlouhé a kam jsou zrovna natočené. Otáčí jimi výhled z jízdy. */
export const SLAPE = { f: 0, x: 0.115, y: -0.24, z: 0.09, R: 0.17 };
const RUCE = { dlo: 'dlo', ty: true } as const;

// ───────────────────────── nástroje na dlouhé násadě (+Y k zemi)
const LOPATA: Nastroj = {
  cls: RUCE.dlo,
  ty: true,
  tip: [0, 1.2, 0],
  lg: [0, 0.36, 0],
  b: g => {
    nasada(g, -0.14, 0.95, 0.017, '#a98a5c');
    // překližkový list s plechovou hranou, boky ohnuté nahoru
    g.part(LATKY.WD, 0, g => {
      g.at(0, 0.88, 0.004, g => g.box(0.4, 0.38, 0.013, '#93784e'));
      for (const s of [-1, 1]) g.at(s * 0.2, 0.9, -0.022, g => g.box(0.012, 0.35, 0.062, '#7a6340'));
    });
    g.part(
      LATKY.ME,
      0,
      g => g.at(0, 1.235, 0.002, g => g.box(0.41, 0.045, 0.018, '#aeb4b6')).at(0, 0.86, -0.006, g => g.box(0.09, 0.1, 0.026, '#8b9092')),
      0.7
    );
  }
};
const KOSTE: Nastroj = {
  cls: RUCE.dlo,
  ty: true,
  tip: [0, 1.3, 0],
  lg: [0, 0.38, 0],
  b: g => {
    nasada(g, -0.16, 1.0, 0.016, '#b0946a');
    // březové proutí svázané drátem, konce rozcuchané
    g.part(LATKY.WD, 0, g => {
      g.at(0, 0.9, 0, g => g.cyl(0.052, 0.03, 0.2, '#6b4b32', { seg: 7, ao: 0.1 }));
      for (let i = 0; i < 18; i++) {
        const a = i * 2.4,
          r = 0.03 + 0.1 * ((i * 0.37) % 1);
        g.tube(
          [
            [cos(a) * 0.026, 0.98, sin(a) * 0.022],
            [cos(a) * r * 0.7, 1.2, sin(a) * r * 0.42],
            [cos(a) * r * 1.35, 1.38 + 0.09 * ((i * 0.61) % 1), sin(a) * r * 0.7]
          ],
          0.0075,
          i % 3 ? '#74523a' : '#5a3f2c',
          { seg: 3 }
        );
      }
    });
    g.part(
      LATKY.ME,
      0,
      g =>
        g
          .at(0, 0.99, 0, g => g.cyl(0.055, 0.053, 0.014, '#7d8386', { seg: 7 }))
          .at(0, 1.05, 0, g => g.cyl(0.062, 0.058, 0.014, '#7d8386', { seg: 7 })),
      0.6
    );
  }
};
const TOPOR: Nastroj = {
  cls: RUCE.dlo,
  ty: true,
  tip: [0, 0.4, 0.1],
  lg: [0, -0.21, 0],
  b: g => {
    nasada(g, -0.36, 0.42, 0.0185, '#b58f5b', 0.02);
    g.part(
      LATKY.ME,
      0,
      g => {
        g.at(0, 0.32, -0.006, g => g.box(0.05, 0.096, 0.075, '#6f7678', { bottom: true }));
        const A: [number, number, number][] = [
          [0.02, 0.325, 0.03],
          [0.02, 0.41, 0.03],
          [0.003, 0.445, 0.165],
          [0.003, 0.295, 0.165]
        ];
        const B = A.map(([x, y, z]) => [-x, y, z] as [number, number, number]);
        g.quad(A[0], A[3], A[2], A[1], '#8f979a').quad(B[0], B[1], B[2], B[3], '#8f979a');
        g.quad(A[1], A[2], B[2], B[1], '#7c8487').quad(A[0], B[0], B[3], A[3], '#5e6567').quad(A[3], B[3], B[2], A[2], '#dfe5e6');
      },
      0.8
    );
  }
};
const KLEPAC: Nastroj = {
  cls: 'mel',
  tip: [0, 0.55, 0],
  b: g => {
    nasada(g, -0.1, 0.34, 0.012, '#b98f52');
    // proutěný klepáč: tři oka
    g.part(LATKY.WD, 0, g => {
      for (const [x, y, r] of [
        [0, 0.47, 0.075],
        [-0.07, 0.4, 0.058],
        [0.07, 0.4, 0.058]
      ])
        g.tube(
          Array.from({ length: 10 }, (_, i) => [x + cos((i / 9) * 2 * PI) * r, y + sin((i / 9) * 2 * PI) * r, 0] as [number, number, number]),
          0.0095,
          '#c39a5c',
          { seg: 4 }
        );
    });
  }
};
/** Nástroj, který si činnost bere do pravé pěsti místo věci postavy. */
export const nastrojK = (a: Anim): Nastroj | null =>
  a === 'hazi' ? LOPATA : a === 'mete' ? KOSTE : a === 'seka' ? TOPOR : a === 'klepe' ? KLEPAC : null;

// ───────────────────────── tvary věcí
type G = SB;
const kov = (g: G, f: (g: SB) => void, k = 0.6) => g.part(LATKY.ME, 0, f, k);
const drevo = (g: G, f: (g: SB) => void) => g.part(LATKY.WD, 0, f);
const latka = (g: G, f: (g: SB) => void, m = LATKY.WO) => g.part(m, 0, f);
const VEDRA = ['#7f8a8e', '#3f6a78', '#a8b0ae', '#8a4a32'];
/** Vědro pod bodem závěsu: ucho v počátku, dno o půl metru níž. */
function vedro(g: G, c: string, voda = true, dy = 0, dx = 0) {
  kov(
    g,
    g => {
      g.at(dx, dy - 0.52, 0, g => {
        g.cyl(0.148, 0.102, 0.29, c, { seg: 10, ao: 0.25 });
        g.at(0, 0.272, 0, g => g.cyl(0.158, 0.156, 0.02, dark(c, 1.35), { seg: 10 }));
        g.at(0, 0.291, 0, g => g.cyl(0.134, 0.134, 0.004, voda ? '#22323c' : '#1c1a18', { seg: 10 }));
      });
      g.tube(
        [
          [dx - 0.15, dy - 0.235, 0],
          [dx - 0.115, dy - 0.075, 0],
          [dx, dy - 0.012, 0],
          [dx + 0.115, dy - 0.075, 0],
          [dx + 0.15, dy - 0.235, 0]
        ],
        0.008,
        '#5f666a',
        { seg: 4 }
      );
    },
    0.7
  );
}
const poleno = (g: GB, x: number, y: number, z: number, r: number, l: number, c: string) =>
  g
    .push()
    .t(x, y, z)
    .rz(PI / 2)
    .at(0, -l / 2, 0, g =>
      g
        .cyl(r, r, l, c, { seg: 7, ao: 0 })
        .at(0, l, 0, g => g.cyl(r * 0.96, r * 0.96, 0.004, '#cfae7c', { seg: 7 }))
        .at(0, -0.004, 0, g => g.cyl(r * 0.96, r * 0.96, 0.004, '#cfae7c', { seg: 7 }))
    )
    .pop();
/** Na čem se sedí: špalek, bedna, obrácené vědro. Sedák 45 cm nad zemí. */
const POD: Record<string, (g: G) => void> = {
  spalek: g =>
    drevo(g, g => g.cyl(0.185, 0.21, 0.43, '#5e4938', { seg: 9, ao: 0.3 }).at(0, 0.43, 0, g => g.cyl(0.176, 0.182, 0.012, '#c2a374', { seg: 9 }))),
  bedna: g =>
    drevo(g, g => {
      g.at(0, 0.02, 0, g => g.box(0.44, 0.4, 0.34, '#3f3226', { ao: 0.3 }));
      for (const y of [0.03, 0.16, 0.29])
        for (const s of [-1, 1])
          g.at(0, y, s * 0.172, g => g.box(0.46, 0.1, 0.016, '#a5865a')).at(s * 0.224, y, 0, g => g.box(0.016, 0.1, 0.35, '#98794f'));
      for (const z of [-0.12, 0, 0.12]) g.at(0, 0.42, z, g => g.box(0.47, 0.018, 0.1, '#ab8c60'));
    }),
  vedro: g =>
    kov(
      g,
      g => g.cyl(0.115, 0.165, 0.42, '#7d888c', { seg: 11, ao: 0.3 }).at(0, 0.42, 0, g => g.cyl(0.11, 0.115, 0.014, '#99a4a8', { seg: 11 })),
      0.6
    )
};
/** Čím je naložené, ať dvoje saně nevypadají stejně. */
const NAKLADY = 4;
function sane(g: G, v: number) {
  kov(g, g => {
    for (const s of [-1, 1])
      g.tube(
        [
          [s * 0.17, 0.26, 0.5],
          [s * 0.17, 0.1, 0.47],
          [s * 0.17, 0.015, 0.36],
          [s * 0.17, 0.012, -0.42]
        ],
        0.012,
        '#6d777c',
        { seg: 4 }
      );
  });
  drevo(g, g => {
    for (const x of [-0.12, -0.04, 0.04, 0.12]) g.at(x, 0.2, 0, g => g.box(0.062, 0.018, 0.84, x > 0 ? '#a4502f' : '#b4893f'));
    for (const z of [-0.3, 0, 0.3]) for (const s of [-1, 1]) g.at(s * 0.17, 0.02, z, g => g.box(0.02, 0.19, 0.03, '#6d777c'));
  });
  if (v === 0) latka(g, g => g.push().t(0, 0.38, -0.05).s(1, 0.72, 1.5).sph(0.24, '#8d7d5c', { seg: 9 }).pop(), LATKY.PL);
  else if (v === 1)
    drevo(g, g => {
      for (let i = 0; i < 9; i++)
        poleno(g, 0, 0.27 + 0.085 * floor(i / 4), -0.28 + 0.16 * (i % 4) + 0.07 * floor(i / 4), 0.045, 0.42, i % 2 ? '#5d4635' : '#6e543e');
    });
  else if (v === 2)
    kov(g, g => {
      for (const z of [-0.2, 0.14])
        g.at(0, 0.22, z, g =>
          g
            .cyl(0.115, 0.13, 0.33, '#8f9a9d', { seg: 10, ao: 0.2 })
            .at(0, 0.33, 0, g =>
              g.cyl(0.07, 0.11, 0.07, '#a3adb0', { seg: 10 }).at(0, 0.07, 0, g => g.cyl(0.075, 0.075, 0.03, '#7d888c', { seg: 10 }))
            )
        );
    });
  else
    latka(
      g,
      g => {
        g.at(0, 0.22, -0.06, g => g.box(0.38, 0.27, 0.5, '#6d5236')).at(0, 0.49, -0.06, g => g.box(0.3, 0.13, 0.36, '#4d6473'));
        g.at(0, 0.215, 0.09, g => g.box(0.392, 0.285, 0.03, '#2f2620')).at(0, 0.215, -0.2, g => g.box(0.392, 0.285, 0.03, '#2f2620'));
      },
      LATKY.LE
    );
}
function kocarek(g: G, v: number) {
  const c = ['#3f5f74', '#7a3b36', '#5d6b45'][v % 3];
  latka(
    g,
    g => {
      g.push().t(0, 0.6, 0).s(1, 0.8, 1.55).sph(0.24, c, { seg: 10 }).pop();
      g.push().t(0, 0.72, -0.16).s(1, 1, 0.95).sph(0.235, dark(c, 0.8), { seg: 10 }).pop();
      g.push().t(0, 0.73, 0.12).s(1, 0.32, 1.1).sph(0.19, '#b9ae97', { seg: 9 }).pop();
    },
    LATKY.PL
  );
  kov(
    g,
    g => {
      for (const s of [-1, 1]) {
        for (const z of [-0.26, 0.26])
          g.push()
            .t(s * 0.21, 0.13, z)
            .rz(PI / 2)
            .at(0, -0.012, 0, g =>
              g.cyl(0.13, 0.13, 0.024, '#22252a', { seg: 11 }).at(0, -0.003, 0, g => g.cyl(0.085, 0.085, 0.03, '#98a2a6', { seg: 9 }))
            )
            .pop();
        g.tube(
          [
            [s * 0.21, 0.13, -0.26],
            [s * 0.2, 0.36, 0],
            [s * 0.21, 0.13, 0.26]
          ],
          0.011,
          '#aab2b5',
          { seg: 4 }
        );
        g.tube(
          [
            [s * 0.2, 0.42, -0.2],
            [s * 0.2, 0.8, -0.44],
            [s * 0.19, 1.0, -0.56]
          ],
          0.011,
          '#aab2b5',
          { seg: 4 }
        );
      }
      g.tube(
        [
          [-0.19, 1.0, -0.56],
          [0.19, 1.0, -0.56]
        ],
        0.015,
        '#2a2c30',
        { seg: 5 }
      );
    },
    0.9
  );
}
/** Co kdo nese. `s` = semínko postavy, `ruce` = kde to drží, `vleze` = zůstává stát na zemi i při práci. */
export const NESE: Record<Nese, (s: number) => Rek[]> = {
  vedra: s => {
    const c = VEDRA[s % 4],
      b = (g: G) => vedro(g, c);
    return [
      { k: 'vedro' + (s % 4), kam: 'prava', b, visi: true, stin: true },
      { k: 'vedro' + (s % 4), kam: 'leva', b, visi: true, stin: true }
    ];
  },
  koromyslo: s => [
    {
      k: 'koromyslo' + (s % 4),
      kam: 'hrud',
      stin: true,
      b: g => {
        g.rope(
          (v, o) => {
            const x = (v - 0.5) * 1.5;
            o.set(x, 1.535 - 0.24 * x * x, -0.075);
          },
          () => [0.018, 0.026],
          (v, p, o) => o.set(0, 1, 0),
          { nu: 6, nv: 10, m: LATKY.WD, w: 0, c: tone('#9a7848', 0.2, 14) }
        );
        kov(g, g => {
          for (const q of [-1, 1])
            g.tube(
              [
                [q * 0.73, 1.405, -0.075],
                [q * 0.73, 1.2, -0.075]
              ],
              0.006,
              '#5f666a',
              { seg: 3 }
            );
        });
        for (const q of [-1, 1]) vedro(g, VEDRA[s % 4], true, 1.21, q * 0.73);
      },
      p: [0, 0, 0]
    }
  ],
  taska: s => [
    {
      k: 'taska' + (s % 3),
      kam: s % 2 ? 'prava' : 'leva',
      visi: true,
      stin: true,
      b: g => {
        const V = [
          ['#b98a4e', '#a56b34', '#c9b48a'],
          ['#8fa05a', '#b3a24e', '#a04a34'],
          ['#d8d3c4', '#7f98a8', '#b98a4e']
        ][s % 3];
        latka(
          g,
          g => {
            g.push().t(-0.04, -0.38, 0.02).s(1, 1, 1.25).sph(0.085, V[0], { seg: 7 }).pop();
            g.push().t(0.05, -0.36, -0.05).sph(0.075, V[1], { seg: 7 }).pop();
            g.push().t(0.02, -0.29, 0.05).sph(0.06, V[2], { seg: 7 }).pop();
          },
          LATKY.PL
        );
        g.part(LATKY.GL, 0, g =>
          g.at(-0.035, -0.42, -0.06, g =>
            g.cyl(0.032, 0.034, 0.17, '#4d6b4a', { seg: 7 }).at(0, 0.17, 0, g => g.cyl(0.012, 0.03, 0.07, '#4d6b4a', { seg: 7 }))
          )
        );
        latka(g, g => {
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * 2 * PI + 0.2,
              x = cos(a),
              z = sin(a);
            g.tube(
              [
                [0, -0.01, 0],
                [x * 0.05, -0.15, z * 0.06],
                [x * 0.125, -0.32, z * 0.145],
                [x * 0.075, -0.46, z * 0.085]
              ],
              0.0055,
              '#c9bfa6',
              { seg: 3 }
            );
          }
        });
      }
    }
  ],
  kufr: s => [
    {
      k: 'kufr' + (s % 3),
      kam: 'prava',
      visi: true,
      stin: true,
      b: g => {
        const c = ['#6a4a30', '#4c3a2c', '#7a5a3c'][s % 3];
        latka(
          g,
          g => {
            g.at(0, -0.44, 0, g => g.box(0.17, 0.36, 0.54, c, { ao: 0.2, bottom: true }));
            for (const z of [-0.16, 0.16]) g.at(0, -0.445, z, g => g.box(0.182, 0.37, 0.034, '#2d221b'));
            g.tube(
              [
                [0, -0.08, -0.07],
                [0, -0.012, -0.045],
                [0, -0.012, 0.045],
                [0, -0.08, 0.07]
              ],
              0.012,
              '#2d221b',
              { seg: 5 }
            );
          },
          LATKY.LE
        );
        kov(
          g,
          g => {
            for (const z of [-1, 1])
              for (const y of [-0.44, -0.12]) for (const x of [-1, 1]) g.at(x * 0.075, y, z * 0.255, g => g.box(0.034, 0.045, 0.04, '#a9a48c'));
          },
          0.7
        );
      }
    }
  ],
  drevo: s => [
    {
      k: 'narucdreva' + (s % 2),
      kam: 'hrud',
      stin: true,
      b: g =>
        drevo(g, g => {
          for (const [x, y, z, l] of [
            [0, 1.1, 0.26, 0.56],
            [0.02, 1.1, 0.35, 0.5],
            [-0.03, 1.17, 0.22, 0.52],
            [0.03, 1.185, 0.31, 0.58],
            [-0.01, 1.17, 0.4, 0.46],
            [0.02, 1.26, 0.27, 0.5],
            [-0.03, 1.26, 0.36, 0.54]
          ])
            poleno(g, x, y, z, 0.045, l, s % 2 ? ['#d4cdbd', '#c8c0ae'][floor(z * 100) % 2] : ['#5d4635', '#6e543e'][floor(z * 100) % 2]);
        })
    }
  ],
  bedna: s => [
    {
      k: 'nesebednu' + (s % 3),
      kam: 'hrud',
      stin: true,
      b: g => {
        drevo(g, g => {
          g.at(0, 0.98, 0.37, g => g.box(0.42, 0.25, 0.3, '#4a3b2c', { ao: 0.15, bottom: true }));
          for (const y of [0.985, 1.075, 1.165])
            for (const q of [-1, 1])
              g.at(0, y, 0.37 + q * 0.152, g => g.box(0.44, 0.066, 0.014, '#ab8c60')).at(q * 0.213, y, 0.37, g =>
                g.box(0.014, 0.066, 0.31, '#9c7d52')
              );
        });
        // co z ní kouká
        latka(
          g,
          g => {
            for (let i = 0; i < 6; i++)
              g.push()
                .t(-0.14 + 0.095 * (i % 4), 1.235 + 0.02 * (i % 2), 0.29 + 0.13 * floor(i / 4) + 0.03 * (i % 3))
                .sph(
                  0.055,
                  [
                    ['#a5683a', '#b98a4e'],
                    ['#7e9150', '#94a35c'],
                    ['#c9c2b0', '#8f9aa0']
                  ][s % 3][i % 2],
                  { seg: 6 }
                )
                .pop();
          },
          LATKY.PL
        );
      }
    }
  ],
  pytel: s => [
    {
      k: 'pytel' + (s % 2),
      kam: 'hrud',
      stin: true,
      b: g => {
        const c = ['#9a8660', '#7f7a6a'][s % 2];
        g.surf(
          (u, v, q) => {
            const a = u * 2 * PI,
              p = (v - 0.5) * PI,
              r = Math.pow(max(0, cos(p)), 0.42);
            q.set(-0.2 + cos(a) * 0.15 * r + 0.02 * sin(p * 3), 1.6 + sin(a) * 0.125 * r - 0.1 * sin(p) * sin(p), -0.06 + sin(p) * 0.36);
          },
          // vytištěný pruh kolem pytle
          { nu: 12, nv: 12, m: LATKY.PL, w: 0, c: tone(c, 0.16, 13, (_, u, v) => (abs(v - 0.71) < 0.05 ? 0.52 : 1)) }
        );
        // zavázaný je vzadu; vpředu by uzel vypadal jako rypák
        latka(
          g,
          g =>
            g
              .push()
              .t(-0.2, 1.505, -0.435)
              .rx(-PI / 2 - 0.4)
              .cyl(0.055, 0.03, 0.07, dark(c, 0.8), { seg: 7 })
              .pop(),
          LATKY.PL
        );
      }
    }
  ],
  kanystr: s => [
    {
      k: 'kanystr' + (s % 2),
      kam: 'prava',
      visi: true,
      stin: true,
      b: g => {
        const c = ['#5c6647', '#7a3e2c'][s % 2];
        kov(
          g,
          g => {
            g.at(0, -0.47, 0, g => g.box(0.14, 0.38, 0.33, c, { ao: 0.2, bottom: true }));
            for (const q of [-1, 1])
              for (const a of [0.86, -0.86])
                g.push()
                  .t(q * 0.072, -0.28, 0)
                  .rx(a)
                  .at(0, -0.19, 0, g => g.box(0.012, 0.38, 0.03, dark(c, 1.25)))
                  .pop();
            for (const x of [-0.045, 0, 0.045])
              g.tube(
                [
                  [x, -0.09, -0.08],
                  [x, -0.012, -0.06],
                  [x, -0.012, 0.06],
                  [x, -0.09, 0.08]
                ],
                0.009,
                dark(c, 0.8),
                { seg: 4 }
              );
            g.at(0, -0.1, 0.12, g => g.cyl(0.028, 0.03, 0.05, dark(c, 0.7), { seg: 7 }));
          },
          0.6
        );
      }
    }
  ],
  hul: s => [
    {
      k: 'hul',
      kam: 'prava',
      visi: true,
      stin: true,
      b: g =>
        drevo(g, g => {
          g.tube(
            [
              [0, -1, 0],
              [0.004, -0.5, 0.006],
              [0, -0.03, 0],
              [0, 0.012, 0.012],
              [0, 0.02, 0.05],
              [0, -0.012, 0.09]
            ],
            0.0135,
            '#5a3f2a',
            { seg: 5 }
          );
        }),
      // konec hole je vždycky na zemi
      hyb: m => {
        m.getWorldPosition(vt);
        m.scale.y = clamp(vt.y - (m.userData.y0 ?? 0), 0.5, 1.2);
      }
    }
  ],
  sane: s => [
    { k: 'sane' + (s % NAKLADY), kam: 'zem', b: g => sane(g, s % NAKLADY), p: [0, 0, -1.3], stin: true },
    {
      k: 'provaz',
      kam: 'zem',
      b: g =>
        latka(
          g,
          g =>
            g
              .tube(
                [
                  [-0.25, 0.86, -0.21],
                  [-0.14, 0.42, -0.52],
                  [0, 0.25, -0.8]
                ],
                0.009,
                '#b7a37c',
                { seg: 4 }
              )
              .tube(
                [
                  [-0.17, 0.25, -0.8],
                  [0, 0.25, -0.78],
                  [0.17, 0.25, -0.8]
                ],
                0.009,
                '#b7a37c',
                { seg: 4 }
              ),
          LATKY.PL
        )
    }
  ],
  kocarek: s => [{ k: 'kocar' + (s % 3), kam: 'zem', b: g => kocarek(g, s % 3), p: [0, 0, 0.98], stin: true }],
  miminko: s => [
    {
      k: 'miminko' + (s % 3),
      kam: 'hrud',
      stin: true,
      b: g => {
        const c = ['#b8b0a0', '#8a5a52', '#6f8794'][s % 3];
        g.surf(
          (u, v, q) => {
            const a = u * 2 * PI,
              p = (v - 0.5) * PI,
              r = Math.pow(max(0, cos(p)), 0.6),
              l = sin(p);
            q.set(0.02 + l * 0.25, 1.215 + l * 0.08 + cos(a) * (0.1 + 0.02 * l) * r, 0.265 + sin(a) * (0.1 + 0.015 * l) * r);
          },
          { nu: 10, nv: 8, m: LATKY.QU, w: 0, c: tone(c, 0.16, 10) }
        );
        g.part(LATKY.PL, 0, g => g.push().t(0.2, 1.325, 0.34).sph(0.056, '#c79f82', { seg: 7 }).pop());
      }
    }
  ],
  tranzistor: s => [
    {
      k: 'tranzistor' + (s % 2),
      kam: s % 2 ? 'leva' : 'prava',
      visi: true,
      stin: true,
      b: g => {
        latka(
          g,
          g => {
            g.at(0, -0.26, 0, g => g.box(0.08, 0.18, 0.28, s % 2 ? '#3a3f42' : '#7c3f2c', { bottom: true }));
            g.tube(
              [
                [0, -0.08, -0.11],
                [0, -0.01, -0.09],
                [0, -0.01, 0.09],
                [0, -0.08, 0.11]
              ],
              0.01,
              '#22201e',
              { seg: 4 }
            );
          },
          LATKY.LE
        );
        kov(
          g,
          g => {
            for (const q of [-1, 1]) g.at(q * 0.041, -0.24, 0.05, g => g.box(0.004, 0.12, 0.14, '#b4b0a0'));
            g.tube(
              [
                [0, -0.08, -0.13],
                [0, 0.3, -0.24]
              ],
              0.005,
              '#d5dadb',
              { seg: 3 }
            );
          },
          0.9
        );
        // jantarová stupnice
        g.part(LATKY.PL, 0, g => {
          for (const q of [-1, 1]) g.at(q * 0.042, -0.15, -0.07, g => g.box(0.006, 0.035, 0.09, '#ffae48', { e: 2.6 }));
        });
      }
    }
  ],
  lucerna: () => [
    {
      k: 'lucerna',
      kam: 'leva',
      visi: true,
      b: g => {
        kov(
          g,
          g => {
            g.at(0, -0.4, 0, g => g.cyl(0.07, 0.085, 0.07, '#5c4a34', { seg: 8, bottom: true })).at(0, -0.17, 0, g =>
              g.cyl(0.03, 0.062, 0.05, '#5c4a34', { seg: 8 })
            );
            for (const q of [-1, 1])
              g.tube(
                [
                  [q * 0.075, -0.34, 0],
                  [q * 0.082, -0.24, 0],
                  [q * 0.05, -0.13, 0],
                  [0, -0.012, 0]
                ],
                0.006,
                '#4a3c2c',
                { seg: 4 }
              );
          },
          0.5
        );
        g.part(LATKY.PL, 0, g => g.at(0, -0.33, 0, g => g.cyl(0.04, 0.052, 0.155, '#ffb45a', { seg: 8, e: 4.2 })));
      }
    }
  ],
  lopata: () => [{ k: 'tool|lopata', kam: 'hrud', b: LOPATA.b, p: [-0.21, 1.3, 0.27], r: [-0.98, 0.1, 0], stin: true }]
};
/** Co zůstane u člověka i při práci nebo vsedě: stojí to vedle něj na zemi. */
const NAZEMI: Nese[] = ['kocarek', 'sane'];
/** Při čem se dá nést. */
const CHODI: Anim[] = ['idle', 'walk', 'run', 'talk', 'mava'];
export const neseTed = (a: Anim, n: Nese | undefined): boolean =>
  !!n && (CHODI.includes(a) || (NAZEMI.includes(n) && a !== 'die' && a !== 'spi' && a !== 'hazi'));

// ───────────────────────── hudební nástroje: struny koukají k +X, krk k −Y (stejně jako kytara v actors2.ts)
function trup(g: SB, W: [number, number][], th: number, l: string, k: string, z: string, krk: number, otvor: number, struny = 2) {
  const y1 = W.at(-1)![0],
    P: [number, number][] = [...W, ...[...W].reverse().map(w => [w[0], -w[1]] as [number, number])];
  g.part(LATKY.WD, 0, g => deska(g, P, th, l, { kraj: k, bok: dark(k, 0.62), zad: dark(k, 0.7), r: 0.86 }), 0.5);
  g.part(LATKY.PL, 0, g => {
    const x = th / 2 + 0.002;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI,
        b = ((i + 1) / 8) * 2 * PI;
      g.tri([x, otvor, 0], [x, otvor + cos(a) * 0.028, sin(a) * 0.028], [x, otvor + cos(b) * 0.028, sin(b) * 0.028], '#1a120d', { j: 0 });
    }
    g.at(x + 0.002, y1 - 0.07, 0, g => g.box(0.01, 0.016, 0.07, '#2b1b12'));
    for (let i = 0; i < struny; i++) {
      const q = (i - (struny - 1) / 2) * 0.016;
      g.quad(
        [x + 0.006, krk, q - 0.002],
        [x + 0.006, y1 - 0.06, q - 0.002],
        [x + 0.006, y1 - 0.06, q + 0.002],
        [x + 0.006, krk, q + 0.002],
        '#e8dfc6',
        { j: 0 }
      );
    }
  });
  g.rope(
    (v, o) => o.set(th / 2 - 0.012, lerp(krk, W[0][0] + 0.05, v), 0),
    () => [0.013, 0.02],
    (v, p, o) => o.set(1, 0, 0),
    { nu: 6, nv: 3, m: LATKY.WD, w: 0, c: () => lin('#4a3020') }
  );
  g.part(LATKY.WD, 0, g => g.at(th / 2 - 0.02, krk - 0.12, 0, g => g.box(0.022, 0.13, 0.07, z)));
}
const STRUNNE: Record<string, (g: SB) => void> = {
  balalajka: g =>
    trup(
      g,
      [
        [0.3, 0.03],
        [0.36, 0.06],
        [0.7, 0.215],
        [0.735, 0.2]
      ],
      0.085,
      '#cf9a55',
      '#9a5a2c',
      '#5a3420',
      -0.2,
      0.5,
      3
    ),
  dombra: g =>
    trup(
      g,
      [
        [0.3, 0.02],
        [0.38, 0.05],
        [0.48, 0.105],
        [0.58, 0.125],
        [0.67, 0.1],
        [0.71, 0.05]
      ],
      0.09,
      '#c58d4e',
      '#7a4524',
      '#3f2618',
      -0.32,
      0.52,
      2
    )
};
/** Harmonika: pravá skříň drží u těla, měch se natahuje a levá skříň jede s levou rukou. */
const MECH = 0.24;
const HARMONIKA: Rek[] = [
  {
    k: 'harm|prava',
    kam: 'hrud',
    stin: true,
    b: g => {
      g.part(
        LATKY.PL,
        0,
        g => {
          g.at(-0.155, 1.03, 0.275, g => g.box(0.12, 0.33, 0.18, '#8c2a22', { bottom: true }));
          for (const y of [1.035, 1.345]) g.at(-0.155, y, 0.275, g => g.box(0.126, 0.012, 0.186, '#d9b36a'));
          // klávesy a knoflíky na vnější straně
          for (let i = 0; i < 9; i++) g.at(-0.222, 1.06 + i * 0.03, 0.31, g => g.box(0.018, 0.022, 0.07, i % 3 === 1 ? '#22201e' : '#e6e0d0'));
        },
        0.5
      );
      kov(g, g => g.at(-0.155, 1.1, 0.368, g => g.box(0.085, 0.19, 0.006, '#c9b27a')), 0.9);
      g.part(LATKY.LE, 0, g => {
        for (const s of [-1, 1])
          g.tube(
            [
              [-0.12 + 0.13 * (s + 1), 1.34, 0.2],
              [-0.13 + 0.14 * (s + 1), 1.46, 0.06],
              [-0.13 + 0.13 * (s + 1), 1.44, -0.08]
            ],
            0.014,
            '#3a2a20',
            { seg: 4 }
          );
      });
    }
  },
  {
    k: 'harm|mech',
    kam: 'hrud',
    p: [-0.095, 1.045, 0.275],
    b: g =>
      g.part(LATKY.PL, 0, g => {
        // deset záhybů na délku MECH; natahuje se měřítkem
        for (let i = 0; i < 10; i++) {
          const w = MECH / 10;
          g.at((i + 0.5) * w, 0.006, 0, g => g.box(w * 0.62, 0.288, 0.156, i % 2 ? '#241c1c' : '#5c1f1c', { bottom: true }));
          g.at((i + 0.5) * w, 0, 0, g => g.box(w * 0.2, 0.3, 0.17, '#c9a45e', { bottom: true }));
        }
      }),
    hyb: (m, t, c) => (m.scale.x = (c.mech ?? 0.2) / MECH)
  },
  {
    k: 'harm|leva',
    kam: 'hrud',
    p: [-0.095, 1.03, 0.275],
    stin: true,
    b: g => {
      g.part(
        LATKY.PL,
        0,
        g => {
          g.at(0.05, 0, 0, g => g.box(0.1, 0.33, 0.18, '#8c2a22', { bottom: true }));
          for (const y of [0.005, 0.315]) g.at(0.05, y, 0, g => g.box(0.106, 0.012, 0.186, '#d9b36a'));
          for (let i = 0; i < 12; i++) g.at(0.104, 0.07 + 0.05 * (i % 4), -0.04 + 0.04 * floor(i / 4), g => g.box(0.012, 0.016, 0.016, '#e6e0d0'));
        },
        0.5
      );
    },
    hyb: (m, t, c) => {
      m.position.x = -0.095 + (c.mech ?? 0.2);
    }
  }
];
/** Nástroj opřený o pravé stehno, krkem doleva nahoru a strunami ven. */
const naKline = (k: string, b: (g: SB) => void): Rek => ({
  k: 'hudba|' + k,
  kam: 'hrud',
  b,
  stin: true,
  p: [0.36, 1.235, 0.225],
  // osa krku −Y míří doleva nahoru, struny +X dopředu
  r: [1.92, -PI / 2, 0]
});
const BUBEN: Rek[] = [
  {
    k: 'hudba|buben',
    kam: 'hrud',
    p: [0.17, 1.24, 0.42],
    r: [PI / 2 - 0.25, 0.5, 0],
    stin: true,
    b: g => {
      drevo(g, g => g.at(0, -0.04, 0, g => g.cyl(0.235, 0.235, 0.08, '#6a4a30', { seg: 16, bottom: true })));
      g.part(LATKY.LE, 0, g => {
        for (const y of [0.041, -0.045]) g.at(0, y, 0, g => g.cyl(0.226, 0.226, 0.004, '#cdb48a', { seg: 16, bottom: true }));
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * 2 * PI;
          g.push()
            .t(cos(a) * 0.17, 0.046, sin(a) * 0.17)
            .ry(-a)
            .box(0.05, 0.003, 0.016, '#8a3a26')
            .pop();
        }
        g.at(0, 0.046, 0, g => g.cyl(0.05, 0.05, 0.003, '#8a3a26', { seg: 10 }));
      });
      g.part(LATKY.FU, 0, g => {
        for (let i = 0; i < 5; i++)
          g.push()
            .t(cos(2.2 + i * 0.4) * 0.24, 0, sin(2.2 + i * 0.4) * 0.24)
            .sph(0.03, '#8d7a60', { seg: 5 })
            .pop();
      });
    }
  },
  {
    k: 'hudba|palicka',
    kam: 'prava',
    stin: true,
    b: g =>
      drevo(g, g =>
        g
          .push()
          .rx(PI / 2)
          .at(0, -0.06, 0, g => g.cyl(0.011, 0.012, 0.28, '#8a6238', { seg: 5 }).at(0, 0.28, 0, g => g.sph(0.036, '#a8916a', { seg: 7 })))
          .pop()
      )
  }
];
/** Paličky k bicí soupravě: v každé ruce jedna. */
const PALICKY: Rek[] = (['prava', 'leva'] as const).map(kam => ({
  k: 'hudba|bici' + kam,
  kam,
  b: (g: SB) =>
    drevo(g, g =>
      g
        .push()
        .rx(PI / 2)
        .at(0, -0.07, 0, g => g.cyl(0.007, 0.009, 0.36, '#c9a06a', { seg: 5 }).at(0, 0.36, 0, g => g.sph(0.013, '#c9a06a', { seg: 5 })))
        .pop()
    )
}));
/** Violoncello mezi koleny a smyčec v pravé ruce. */
const CELLO: Rek[] = [
  {
    k: 'hudba|cello',
    kam: 'zem',
    stin: true,
    p: [0.02, 0, 0.42],
    r: [-0.34, 0, 0.1],
    b: g =>
      drevo(g, g => {
        for (const [y, w, h] of [
          [0.12, 0.42, 0.3],
          [0.4, 0.3, 0.16],
          [0.52, 0.36, 0.24]
        ])
          g.at(0, y, 0, g =>
            g
              .push()
              .s(1, 1, 0.42)
              .cyl(w / 2, (w / 2) * 0.94, h, '#7d3f20', { seg: 12, bottom: true })
              .pop()
          );
        g.at(0, 0.34, 0.098, g => g.box(0.05, 0.62, 0.02, '#1d1613'));
        g.at(0, 0.74, 0.03, g => g.box(0.045, 0.52, 0.04, '#1d1613'));
        g.at(0, 1.24, 0.015, g => g.box(0.05, 0.16, 0.06, '#8a4a28'));
        g.at(0, 0.24, 0.1, g => g.box(0.09, 0.05, 0.02, '#c9b48a'));
        g.at(0, 0, 0, g => g.cyl(0.008, 0.008, 0.13, '#8a8f92', { seg: 5 }));
      })
  },
  {
    k: 'hudba|smycec',
    kam: 'prava',
    b: g =>
      drevo(g, g => g.at(0.28, 0, 0.02, g => g.box(0.7, 0.012, 0.012, '#6a4020')).at(0.28, -0.022, 0.02, g => g.box(0.62, 0.004, 0.008, '#e8e0cc')))
  }
];
const NOVINY: Rek = {
  k: 'noviny',
  kam: 'hrud',
  b: g =>
    g.part(LATKY.PL, 0, g => {
      // dvě půlky listu s řádky textu, který se z téhle dálky nedá přečíst
      for (const s of [-1, 1]) {
        const q = (x: number, y: number, d = 0): [number, number, number] => [s * x, 1.12 + y * 0.96, 0.39 - x * 0.24 + y * 0.12 + d];
        const list = (a: number, b: number, y0: number, y1: number, c: string, d: number) => {
          const A = q(a, y0, d),
            B = q(b, y0, d),
            C = q(b, y1, d),
            D = q(a, y1, d);
          s > 0 !== d < 0 ? g.quad(A, B, C, D, c, { j: 0.02 }) : g.quad(D, C, B, A, c, { j: 0.02 });
        };
        list(0, 0.27, 0, 0.38, '#cbc4b2', 0.0015);
        list(0, 0.27, 0, 0.38, '#bdb6a4', -0.0015);
        list(0.02, 0.25, 0.32, 0.352, '#2e2c2a', 0.004);
        list(0.02, 0.12, 0.17, 0.29, '#6d6a62', 0.004);
        for (let i = 0; i < 6; i++) list(i < 3 ? 0.14 : 0.02, 0.25, 0.27 - i * 0.042, 0.284 - i * 0.042, '#8b877c', 0.004);
        for (let i = 0; i < 7; i++) list(0.02, 0.25, 0.3 - i * 0.042, 0.314 - i * 0.042, '#8b877c', -0.004);
      }
    })
};
const JIDLO: Rek[] = [
  {
    k: 'esus',
    kam: 'leva',
    visi: true,
    p: [0, 0, 0],
    b: g => {
      kov(g, g => g.at(-0.03, -0.02, 0.05, g => g.cyl(0.075, 0.062, 0.075, '#8f999b', { seg: 10, bottom: true })), 0.7);
      g.part(LATKY.PL, 0, g => g.at(-0.03, 0.056, 0.05, g => g.cyl(0.064, 0.064, 0.003, '#8a5a2e', { seg: 10 })));
    }
  },
  {
    k: 'lzice',
    kam: 'prava',
    b: g =>
      kov(
        g,
        g =>
          g
            .push()
            .t(0, 0, 0.06)
            .s(0.75, 0.35, 1.2)
            .sph(0.026, '#c9cfd0', { seg: 6 })
            .pop()
            .at(0, -0.003, -0.02, g => g.box(0.008, 0.006, 0.11, '#c9cfd0')),
        0.9
      )
  }
];
/** Polena na špalku: dokud neudeří sekera, drží u sebe, pak se rozpadnou na strany. */
const puleni = (s: number): Rek => ({
  k: 'pulka' + s,
  kam: 'zem',
  stin: true,
  p: [0, 0.43, 0.74],
  b: g =>
    drevo(g, g => {
      const N = 5,
        R = 0.085,
        H = 0.3;
      for (let i = 0; i < N; i++) {
        const a = -PI / 2 + (i / N) * PI,
          b = -PI / 2 + ((i + 1) / N) * PI,
          p = (a: number, y: number): [number, number, number] => [s * cos(a) * R, y, sin(a) * R],
          c = i % 2 ? '#66503c' : '#5a4634';
        if (s > 0) g.quad(p(b, 0), p(a, 0), p(a, H), p(b, H), c).tri([0, H, 0], p(b, H), p(a, H), '#d4b482');
        else g.quad(p(a, 0), p(b, 0), p(b, H), p(a, H), c).tri([0, H, 0], p(a, H), p(b, H), '#d4b482');
      }
      const f: [number, number, number][] = [
        [0, 0, -R],
        [0, 0, R],
        [0, H, R],
        [0, H, -R]
      ];
      s > 0 ? g.quad(f[0], f[1], f[2], f[3], '#d9ba88') : g.quad(f[3], f[2], f[1], f[0], '#d9ba88');
    }),
  hyb: (m, t, c) => {
    const u = faze(t, SEKA, c),
      k = clamp((u - 0.52) / 0.12),
      p = k * k * (3 - 2 * k),
      ven = clamp((u - 0.86) / 0.06);
    m.position.set(s * 0.36 * p, 0.43 * (1 - p) + 0.09 * p + 0.14 * sin(p * PI), 0.74 + 0.04 * s * p);
    m.rotation.set(0, 0.5 * p, -s * 1.5 * p);
    m.scale.setScalar(u > 0.93 ? 1 : 1 - ven);
  }
});
const SEKA = 2.7,
  HAZI = 2.7,
  KOULE = 3.7,
  SKOK = 0.6;
/** Hrouda sněhu: leží na lopatě, a když lopata trhne, letí obloukem na hromadu. */
const HROUDA: Rek = {
  k: 'hrouda',
  kam: 'zem',
  b: g =>
    g.part(LATKY.PL, 0, g => {
      for (const [x, y, z, r] of [
        [0, 0, 0, 0.1],
        [0.1, -0.01, 0.05, 0.075],
        [-0.09, 0, -0.04, 0.08],
        [0.03, 0.03, 0.1, 0.07],
        [-0.04, 0.02, -0.11, 0.06]
      ])
        g.push().t(x, y, z).s(1, 0.7, 1).sph(r, '#d3dbe2', { seg: 6 }).pop();
    }),
  hyb: (m, t, c) => {
    const u = faze(t, HAZI, c),
      k = clamp((u - 0.5) / 0.2);
    m.visible = u > 0.2 && u < 0.7;
    // na lopatě sleduje list, který počítá póza
    const L = c.list || [0, 0, 1];
    if (u < 0.5) m.position.set(L[0], L[1] + 0.05, L[2]);
    else m.position.set(lerp(0.42, 1.75, k), 0.62 + 1.5 * k - 2.05 * k * k, lerp(0.95, 0.55, k));
    m.scale.setScalar(u < 0.3 ? clamp((u - 0.18) / 0.1) : 1 + 0.35 * k);
  }
};
const KOULEHOD: Rek = {
  k: 'koule',
  kam: 'zem',
  b: g => g.part(LATKY.PL, 0, g => g.sph(0.062, '#dfe6ec', { seg: 7 })),
  hyb: (m, t, c) => {
    const u = faze(t, KOULE, c),
      k = (u - 0.55) / 0.2,
      L = c.list || [0, 1, 0.3];
    m.visible = u > 0.14 && k < 1;
    if (!m.visible) return void m.position.set(0, 1, 0.3);
    if (k < 0) m.position.set(L[0], L[1], L[2] + 0.05);
    else m.position.set(-0.12 + 0.1 * k, 1.62 + 1.5 * k - 3.1 * k * k, 0.45 + 7.5 * k);
  }
};
const SVIHADLO: Rek = {
  k: 'svihadlo',
  kam: 'zem',
  p: [0, 0.98, 0.1],
  b: g => {
    g.part(LATKY.PL, 0, g =>
      g.tube(
        Array.from({ length: 13 }, (_, i) => {
          const a = (i / 12) * PI;
          return [-0.4 * cos(a) * (1 + 0.25 * sin(a)), -1.1 * Math.pow(sin(a), 0.8), 0] as [number, number, number];
        }),
        0.015,
        '#c9b48a',
        { seg: 4 }
      )
    );
  },
  hyb: (m, t, c) => (m.rotation.x = -(faze(t, SKOK, c, 0.4) - 0.42) * 2 * PI)
};
const HADR: Rek = {
  k: 'hadr',
  kam: 'prava',
  b: g =>
    g.part(LATKY.PL, 0, g =>
      g
        .push()
        .t(0, 0, 0.03)
        .rx(0.3)
        .s(1, 0.42, 1.2)
        .sph(0.075, '#b8b09a', { seg: 7 })
        .pop()
        .at(0.03, -0.1, 0.03, g => g.box(0.09, 0.11, 0.012, '#a89f88'), 0.2)
    )
};
const KBELIK: Rek = { k: 'kbelik', kam: 'zem', p: [-0.52, 0.52, 0.2], stin: true, b: g => vedro(g, '#8f999b') };
const PRADLO: Rek = {
  k: 'pradlo',
  kam: 'hrud',
  b: g => {
    for (const flip of [false, true])
      g.surf(
        (u, v, q) => {
          const x = (u - 0.5) * 0.52;
          q.set(x, 1.735 - v * 0.62, 0.35 + 0.02 * sin(u * 9 + v * 3) - 0.03 * v);
        },
        { nu: 8, nv: 5, m: LATKY.PL, w: 0, c: tone('#c9c6ba', 0.1, 8), flip }
      );
  }
};
const KOS: Rek = {
  k: 'kos',
  kam: 'zem',
  p: [-0.5, 0, 0.25],
  stin: true,
  b: g => {
    drevo(g, g => g.cyl(0.22, 0.17, 0.26, '#8d6b3f', { seg: 10, ao: 0.3 }));
    latka(
      g,
      g => {
        g.push().t(-0.05, 0.27, 0.02).s(1.2, 0.5, 1).sph(0.13, '#c9c6ba', { seg: 8 }).pop();
        g.push().t(0.08, 0.27, -0.04).s(1, 0.5, 1).sph(0.1, '#7f96a3', { seg: 8 }).pop();
      },
      LATKY.PL
    );
  }
};
const SPALEK: Rek = {
  k: 'spalek',
  kam: 'zem',
  p: [0, 0, 0.74],
  stin: true,
  b: g => {
    POD.spalek(g);
    drevo(g, g => {
      for (const [x, z, a] of [
        [0.42, 0.1, 0.5],
        [0.5, -0.12, 1.2],
        [-0.46, 0.06, 2.1],
        [-0.4, -0.2, 0.2],
        [0.34, -0.28, 2.6]
      ])
        g.push()
          .t(x, 0.045, z)
          .ry(a)
          .at(0, 0, 0, g => poleno(g, 0, 0, 0, 0.05, 0.3, '#8d6f4c'))
          .pop();
    });
  }
};
const SEDI: Anim[] = ['hraje', 'cte', 'ji', 'uohne'];
/** Je to činnost vsedě? */
export const sedne = (a?: Anim) => !!a && SEDI.includes(a);
/** Jaké věci k činnosti a k tomu, co postava nese, patří. */
export function rekvizityK(a: Anim, l: Required<Look>): Rek[] {
  const R: Rek[] = [];
  if (l.nese && neseTed(a, l.nese)) R.push(...NESE[l.nese](l.seed));
  if (l.pod && (a === 'sit' || SEDI.includes(a)) && !(a === 'hraje' && l.hudba === 'buben'))
    R.push({ k: 'pod|' + l.pod, kam: 'zem', b: POD[l.pod], p: [0, 0, -0.03], stin: true });
  if (a === 'hazi') R.push(HROUDA);
  else if (a === 'seka') R.push(SPALEK, puleni(1), puleni(-1));
  else if (a === 'myje') R.push(HADR, KBELIK);
  else if (a === 'vesi') R.push(PRADLO, KOS);
  else if (a === 'cte') R.push(NOVINY);
  else if (a === 'ji') R.push(...JIDLO);
  else if (a === 'kouluje') R.push(KOULEHOD);
  else if (a === 'skace') R.push(SVIHADLO);
  else if (a === 'hraje') {
    const h = l.hudba || 'harmonika';
    if (h === 'harmonika') R.push(...HARMONIKA);
    else if (h === 'buben') R.push(...BUBEN);
    else if (h === 'bici') R.push(...PALICKY);
    else if (h === 'cello') R.push(...CELLO);
    else if (h === 'klavir') return R;
    else R.push(naKline(h, h === 'kytara' ? TOOL.kytara.b : STRUNNE[h]));
  }
  return R;
}
/** Při kterých činnostech se vlastní věc z ruky schová. */
export const schova = (a: Anim) => a in KONANI && a !== 'mava' && a !== 'tanci';

// ───────────────────────── pózy
export const KONANI: Record<Cinnost, (P: Pose, t: number, k: number, c: Ctx) => void> = {
  hazi(P, t, k, c) {
    stand(P);
    const u = faze(t, HAZI, c),
      q = uzly(u, [0, 0.22, 0.4, 0.55, 0.7, 1]);
    rana(c, u, 0.12);
    P[HP] = 0.12;
    P[SP] = q(0.24, 0.34, 0.24, 0.1, 0.08, 0.24);
    P[CP] = q(0.24, 0.32, 0.2, 0.08, 0.08, 0.24);
    P[HW] = q(-0.12, -0.1, 0.0, 0.42, 0.4, -0.12);
    P[CW] = q(-0.08, -0.05, 0.05, 0.5, 0.42, -0.08);
    P[HY] = q(-0.07, -0.12, -0.08, -0.03, -0.03, -0.07);
    P[HZ] = q(-0.02, 0.08, 0.0, 0.0, 0.0, -0.02);
    P[NP] = q(0.42, 0.42, 0.3, 0.12, 0.16, 0.42);
    P[NW] = q(0.1, 0.08, 0.2, 0.5, 0.4, 0.1);
    P[NS] = 0.75;
    set(P, LR, 0.12, ANY, -0.17, 0.12, 0.35, 0.2);
    set(P, LL, 0.13, ANY, 0.24, 0, 0.1, 0.16);
    hrudnik(P);
    const x = q(-0.18, -0.16, -0.16, -0.12, -0.14, -0.18),
      y = q(1.05, 0.95, 0.96, 1.06, 1.06, 1.05),
      z = q(0.1, 0.25, 0.12, 0.1, 0.08, 0.1),
      h = q(0.04, 0.03, 0.42, 0.86, 0.7, 0.04),
      p = kZemi(y, 1.24, h),
      yw = q(0.12, 0.1, 0.35, 1.3, 1.2, 0.12);
    obema(P, x, y, z, p, yw, q(0, 0, 0, -0.95, -0.8, 0), 0.8, 0.45);
    // kde je list lopaty, tam leží hrouda
    c.list = [x + sin(yw) * sin(p) * 1.05, y + cos(p) * 1.05, z + cos(yw) * sin(p) * 1.05];
  },
  mete(P, t, k, c) {
    stand(P);
    const u = faze(t, 1.55, c),
      s = sin(u * 2 * PI),
      krok = sin(t * 0.7 + c.sd);
    rana(c, u, 0.5);
    P[HP] = 0.05;
    P[SP] = 0.12;
    P[CP] = 0.12;
    P[HW] = -0.12 + 0.1 * s;
    P[CW] = 0.2 * s;
    P[HX] = 0.02 * krok;
    P[HY] = -0.03;
    P[NP] = 0.34;
    P[NW] = 0.18 * s + 0.1 * krok;
    P[NS] = 0.7;
    set(P, LR, 0.12, ANY, -0.1, 0.05, 0.3, 0.2);
    set(P, LL, 0.12, ANY, 0.14, 0, 0.1, 0.16);
    hrudnik(P);
    const y = 1.16;
    obema(P, -0.13 + 0.05 * s, y, 0.2, kZemi(y, 1.4, 0.03 + 0.05 * max(0, -cos(u * 2 * PI))), 0.12 + 0.5 * s, 0, 0.75, 0.5);
  },
  seka(P, t, k, c) {
    stand(P);
    const u = faze(t, SEKA, c),
      q = uzly(u, [0, 0.3, 0.42, 0.52, 0.64, 1]);
    rana(c, u, 0.52);
    P[HP] = q(0.08, 0, -0.02, 0.18, 0.18, 0.08);
    P[SP] = q(0.12, -0.1, -0.12, 0.26, 0.24, 0.12);
    P[CP] = q(0.12, -0.12, -0.14, 0.24, 0.22, 0.12);
    P[HY] = q(-0.04, -0.012, -0.01, -0.12, -0.12, -0.04);
    P[HZ] = q(0, -0.03, -0.03, 0.03, 0.02, 0);
    P[NP] = q(0.32, 0.12, 0.1, 0.3, 0.34, 0.32);
    P[NS] = 0.8;
    set(P, LR, 0.19, ANY, -0.04, 0, 0.3, 0.2);
    set(P, LL, 0.19, ANY, 0.05, 0, 0.3, 0.2);
    hrudnik(P);
    obema(
      P,
      q(-0.06, -0.09, -0.09, -0.03, -0.03, -0.06),
      q(0.95, 1.66, 1.72, 0.86, 0.85, 0.95),
      q(0.36, 0.04, -0.03, 0.47, 0.46, 0.36),
      q(1.95, -0.7, -1.0, 1.75, 1.78, 1.95),
      0,
      0,
      0.75,
      0.75
    );
  },
  myje(P, t, k, c) {
    stand(P);
    const u = faze(t, 9, c),
      dolu = ss(0.76, 0.84, u) * ss(0.99, 0.92, u),
      w = t * 4.2,
      kde = sin(t * 0.6 + c.sd);
    P[SP] = 0.03 + 0.42 * dolu;
    P[CP] = 0.02 + 0.34 * dolu;
    P[HP] = 0.12 * dolu;
    P[HW] = -0.25 * dolu;
    P[HY] = -0.012 - 0.14 * dolu;
    P[HX] = 0.02 * kde;
    P[NP] = -0.1 + 0.55 * dolu;
    P[NW] = -0.1 - 0.25 * dolu + 0.12 * kde;
    P[NS] = 0.7;
    hrudnik(P);
    const x = lerp(-0.1 + 0.14 * kde + 0.13 * cos(w), -0.5, dolu),
      y = lerp(1.56 + 0.13 * sin(w) + 0.12 * sin(t * 0.37 + c.sd), 0.56 + 0.05 * sin(w * 2), dolu),
      z = lerp(0.43, 0.24, dolu);
    ruka(P, AR, x, y, z, 0.85);
    set(P, AR + 3, -1.1 * (1 - dolu), 0, 0, 0.7);
    ruka(P, AL, 0.3, 1.02, 0.1, 1.2);
  },
  klepe(P, t, k, c) {
    stand(P);
    const T = 1.05,
      x = (t + c.sd) / T,
      n = floor(x),
      u = x - n,
      pauza = ((n % 8) + 8) % 8 > 5,
      q0 = uzly(u, [0, 0.4, 0.52, 0.66, 1]),
      q = (...v: number[]) => (pauza ? v[0] : q0(...v));
    if (!pauza) rana(c, u, 0.52);
    P[SP] = q(0.05, -0.04, 0.12, 0.1, 0.05);
    P[CP] = 0.05;
    P[HW] = q(-0.15, -0.3, 0.1, 0.12, -0.15);
    P[CW] = q(-0.12, -0.5, 0.35, 0.38, -0.12);
    P[HY] = -0.03;
    P[NP] = 0.08 - (pauza ? 0.12 : 0);
    P[NS] = 0.85;
    set(P, LR, 0.13, ANY, -0.13, 0, 0.45, 0.2);
    set(P, LL, 0.12, ANY, 0.16, 0, 0.1, 0.12);
    hrudnik(P);
    pest(
      P,
      q(-0.36, -0.5, -0.08, -0.02, -0.36),
      q(1.15, 1.6, 1.42, 1.3, 1.15),
      q(0.3, -0.05, 0.46, 0.44, 0.3),
      q(0.6, -0.7, 1.25, 1.5, 0.6),
      q(-0.2, -0.5, 0.2, 0.35, -0.2),
      0,
      1
    );
    ruka(P, AL, 0.3, 1.0, pauza ? 0.05 : 0.2, 1.1);
  },
  vesi(P, t, k, c) {
    stand(P);
    const w = t * 1.1 + c.sd,
      r = 0.02 * sin(t * 5) * ss(0.2, 0.6, sin(w));
    P[SP] = -0.02;
    P[CP] = -0.04;
    P[NP] = -0.2;
    P[NW] = 0.3 * sin(w * 0.7);
    P[HX] = 0.03 * sin(w);
    P[HRo] = 0.03 * sin(w);
    P[NS] = 0.7;
    hrudnik(P);
    ruka(P, AR, -0.24, 1.74 + r, 0.33, 0.9);
    ruka(P, AL, 0.24, 1.74 - r, 0.33, 0.9);
  },
  pumpuje(P, t, k, c) {
    stand(P);
    const s = sin(t * 3.3 + c.sd);
    rana(c, faze(t, (2 * PI) / 3.3, c, 0), 0.5);
    P[HP] = 0.08;
    P[SP] = 0.14 - 0.08 * s;
    P[CP] = 0.12 - 0.07 * s;
    P[HY] = -0.05 + 0.03 * s;
    P[NP] = 0.12;
    P[NS] = 0.8;
    set(P, LR, 0.13, ANY, -0.14, 0, 0.4, 0.2);
    set(P, LL, 0.13, ANY, 0.16, 0, 0.1, 0.16);
    hrudnik(P);
    ruka(P, AR, -0.05, 1.02 + 0.2 * s, 0.45, 0.6);
    ruka(P, AL, 0.06, 1.05 + 0.2 * s, 0.5, 0.6);
  },
  hraje(P, t, k, c) {
    const h = c.l.hudba || 'harmonika';
    if (h === 'buben') return buben(P, t, c);
    vsede(P, t, c);
    const b = t * (h === 'harmonika' ? 4.6 : 5.4) + c.sd,
      takt = max(0, sin(b));
    // do taktu klepe špičkou a kývá se
    P[LR + 1] = ANY;
    P[LR + 3] = -0.22 * takt;
    P[HRo] = 0.02 * sin(b / 2);
    P[SR] = 0.05 * sin(b / 2);
    P[NR] = 0.07 * sin(b / 2 + 0.6);
    P[NP] = 0.14 + 0.05 * sin(b) - 0.18 * ss(0.62, 0.75, n3(t * 0.14, c.sd * 3, 5));
    P[NW] = 0.3 * n1(t * 0.18, c.sd);
    P[NS] = 0.6;
    if (h === 'harmonika') {
      const m = 0.2 + 0.105 * sin(b / 4) + 0.012 * sin(b);
      c.mech = m;
      P[CW] = 0.08 * sin(b / 4);
      set(P, AR, 0.075, -0.24 + 0.012 * sin(b * 2), 0.265, 0.2, 0.9, -1.3, 0.8, 0.8);
      set(P, AL, -0.19 - 0.095 + m + 0.105, -0.235, 0.265, 0.1, 0.9, 1.3, 0.8, 0.75);
    } else if (h === 'bici') {
      // pravá jede po činelu, levá přidává na virbl
      const p = Math.pow(max(0, sin(b * 2)), 3),
        l = Math.pow(max(0, sin(b + 1.4)), 4);
      P[CP] += 0.06;
      P[CW] = 0.05 * sin(b / 2);
      P[LL + 3] = -0.2 * max(0, cos(b));
      hrudnik(P);
      ruka(P, AR, -0.24, 0.92 - 0.1 * p, 0.36, 0.6);
      ruka(P, AL, 0.14, 0.84 - 0.09 * l, 0.36, 0.6);
    } else if (h === 'cello') {
      const tah = sin(b * 0.42);
      P[CW] = 0.05 * tah;
      P[NW] = 0.16 + 0.1 * n1(t * 0.3, c.sd);
      set(P, LR, 0.2, ANY, 0.4, 0, 0.3, 0.25);
      set(P, LL, 0.2, ANY, 0.4, 0, 0.3, 0.25);
      hrudnik(P);
      // levá drží krk a chvěje se, pravá táhne smyčcem sem a tam
      ruka(P, AL, 0.07, 1.06 + 0.06 * n1(t * 0.7, c.sd + 5) + 0.004 * sin(t * 34), 0.24, 0.6);
      ruka(P, AR, -0.24 - 0.13 * tah, 0.62, 0.36 - 0.05 * tah, 0.6);
    } else if (h === 'klavir') {
      hrudnik(P);
      for (const [a, s] of [
        [AR, -1],
        [AL, 1]
      ])
        ruka(P, a, s * (0.16 + 0.08 * sin(b * 0.35 + s)), 0.79 + 0.025 * max(0, sin(b * 2 + s * 1.1)), 0.42, 0.5);
      P[CP] += 0.05 * sin(b * 0.5);
    } else {
      const posun = 0.06 * n1(t * 0.9, c.sd + 3),
        us = sin(b * 2) * (0.6 + 0.4 * sin(b / 2));
      P[NW] += 0.18;
      P[CW] = 0.06;
      // pravá brnká nad otvorem, levá jezdí po krku
      set(P, AR, -0.09, -0.245 + 0.045 * us, 0.315, 0.3, 0.9, -0.4, 0.8, 0.95);
      set(P, AL, 0.19 + posun, -0.165 + posun * 0.36, 0.215, 0.2, -0.5, 0.9, 0.7, 0.5);
    }
  },
  cte(P, t, k, c) {
    vsede(P, t, c);
    const u = faze(t, 11, c),
      list = ss(0.9, 0.94, u) * ss(1, 0.96, u);
    P[NP] = 0.24 + 0.04 * sin(t * 0.9);
    P[NW] = 0.16 * sin(t * 0.55 + c.sd) - 0.12;
    P[NS] = 0.3;
    set(P, AR, 0.02 - 0.1 * list, -0.22 + 0.03 * list, 0.31, 0, 0, 0, 0, 0.7);
    set(P, AL, 0.02, -0.22, 0.31, 0, 0, 0, 0, 0.7);
  },
  ji(P, t, k, c) {
    vsede(P, t, c);
    const u = faze(t, 3.4, c),
      q = uzly(u, [0, 0.16, 0.42, 0.56, 0.82, 1]);
    P[SP] = 0.14;
    P[CP] = 0.14 + q(0, 0.04, -0.02, -0.02, 0, 0);
    P[NP] = q(0.3, 0.32, 0.1, 0.08, 0.2, 0.3) + 0.03 * sin(t * 7) * ss(0.56, 0.6, u);
    P[NW] = 0.3 * n1(t * 0.15, c.sd) * ss(0.5, 0.7, u);
    P[NS] = 0.55;
    set(P, AL, -0.13, -0.25, 0.27, 0, 0.2, 0, 0.5, 0.7);
    set(
      P,
      AR,
      q(-0.13, -0.15, -0.16, -0.16, -0.12, -0.13),
      q(-0.19, -0.22, 0.09, 0.09, -0.12, -0.19),
      q(0.28, 0.29, 0.185, 0.185, 0.26, 0.28),
      q(0.5, 0.7, -0.1, -0.1, 0.3, 0.5),
      0.6,
      0,
      1,
      0.8
    );
  },
  uohne(P, t, k, c) {
    vsede(P, t, c);
    const mne = ss(0.6, 0.7, n3(t * 0.17, c.sd * 3, 1)),
      r = 0.028 * sin(t * 14) * mne,
      b = sin(t * 1.6 + c.sd);
    P[SP] = 0.2;
    P[CP] = 0.18 + 0.012 * b;
    P[NP] = 0.02 + 0.08 * n1(t * 0.25, c.sd);
    P[NW] = 0.55 * n1(t * 0.2, c.sd + 1);
    P[NS] = 0.7;
    const x = lerp(-0.04, -0.14, mne),
      z = lerp(0.42, 0.3, mne);
    set(P, AR, x, -0.2 + 0.01 * b, z + r, 0.25, 0.25, -1.35, 0.85, 0.5);
    set(P, AL, x, -0.2 - 0.01 * b, z - r, 0.25, 0.25, 1.35, 0.85, 0.5);
  },
  mava(P, t, k, c) {
    HUMAN.idle(P, t, k, c);
    const s = sin(t * 7.5);
    P[NP] = -0.06;
    P[NW] *= 0.2;
    P[SR] = 0.05;
    hrudnik(P);
    ruka(P, AR, -0.42 + 0.1 * s, 1.8 - 0.02 * s, 0.13, 0.9);
  },
  leze(P, t, k, c) {
    stand(P);
    const b = t * 5.2 + c.sd,
      s = sin(b);
    P[HP] = 0.12;
    P[HX] = 0.035 * s;
    P[HY] = 0.02 * abs(cos(b));
    P[HRo] = 0.06 * s;
    P[SR] = -0.06 * s;
    P[CP] = 0.05;
    P[NP] = -0.32;
    for (const [l, q] of [
      [LR, 1],
      [LL, -1]
    ]) {
      const v = 0.5 + 0.5 * s * q;
      P[l] = 0.12;
      P[l + 1] = ANY + 0.06 + 0.36 * v;
      P[l + 2] = 0.2 + 0.06 * v;
      P[l + 3] = -0.12;
    }
    hrudnik(P);
    ruka(P, AR, -0.15, 1.36 + 0.3 * (0.5 - 0.5 * s), 0.36, 0.5);
    ruka(P, AL, 0.15, 1.36 + 0.3 * (0.5 + 0.5 * s), 0.36, 0.5);
  },
  slape(P, t, k, c) {
    stand(P);
    // pánev na sedle, předklon k řídítkům; kořen je tam, kde u `sit`
    P[HY] = -0.4;
    P[HZ] = -0.05;
    P[HP] = 0.2;
    P[SP] = 0.1;
    P[CP] = 0.1 + 0.01 * sin(t * 2 + c.sd);
    P[NP] = -0.26;
    P[HRo] = 0.035 * sin(SLAPE.f);
    for (const [l, q] of [
      [LR, 1],
      [LL, -1]
    ]) {
      // pravá noha je na klice, která je proti levé o půl otáčky; špička míří trochu dolů, když noha tlačí
      const a = SLAPE.f + (q > 0 ? 0 : PI),
        z = SLAPE.z + cos(a) * SLAPE.R,
        y = SLAPE.y + sin(a) * SLAPE.R;
      P[l] = SLAPE.x;
      P[l + 1] = y + ANY + 0.015;
      P[l + 2] = z - 0.1;
      P[l + 3] = 0.16 - 0.14 * sin(a);
      P[l + 4] = 0;
    }
    hrudnik(P);
    ruka(P, AR, -0.26, 0.5, 0.33, 0.55);
    ruka(P, AL, 0.26, 0.5, 0.33, 0.55);
    void k;
  },
  tanci(P, t, k, c) {
    stand(P);
    const b = t * 4.6 + c.sd * 0.1,
      s = sin(b),
      co = cos(b),
      n = floor((t + c.sd) / 5) % 3,
      z = 0.6 + 0.4 * sin(t * 0.7 + c.sd);
    P[HY] = -0.05 + 0.035 * abs(s);
    P[HX] = 0.045 * s;
    P[HW] = 0.32 * sin(b / 2);
    P[HRo] = 0.06 * s;
    P[SR] = -0.09 * s;
    P[CW] = -0.24 * sin(b / 2);
    P[NR] = 0.08 * s;
    P[NP] = -0.02;
    P[NS] = 0.6;
    for (const [l, q] of [
      [LR, 1],
      [LL, -1]
    ]) {
      const v = max(0, s * q);
      P[l] = 0.13;
      P[l + 1] = ANY + 0.1 * v;
      P[l + 2] = 0.05 + 0.1 * v * z;
      P[l + 3] = -0.2 * v;
      P[l + 5] = 0.4;
    }
    if (n === 0) {
      set(P, AR, 0.06, -0.36, 0.05, 0, 0, 0, 0, 1.4);
      set(P, AL, 0.06, -0.36, 0.05, 0, 0, 0, 0, 1.4);
    } else if (n === 1) {
      set(P, AR, 0.24, 0.16 + 0.05 * s, 0.12, 0, 0, 0, 0, 0.9);
      set(P, AL, 0.24, 0.16 - 0.05 * s, 0.12, 0, 0, 0, 0, 0.9);
    } else {
      // tleská
      const d = 0.05 + 0.09 * abs(co);
      set(P, AR, d - 0.19, -0.08, 0.34, 0, 0, -1.4, 0.7, 0.8);
      set(P, AL, d - 0.19, -0.08, 0.34, 0, 0, 1.4, 0.7, 0.8);
    }
  },
  kouluje(P, t, k, c) {
    stand(P);
    const u = faze(t, KOULE, c),
      q = uzly(u, [0, 0.12, 0.26, 0.4, 0.49, 0.56, 0.7, 1]);
    P[HY] = q(-0.02, -0.4, -0.03, -0.02, -0.03, -0.06, -0.02, -0.02);
    P[HZ] = q(0, -0.08, 0, 0, -0.04, 0.08, 0.02, 0);
    P[HP] = q(0.02, 0.25, 0.04, 0.03, 0, 0.12, 0.04, 0.02);
    P[SP] = q(0.03, 0.36, 0.08, 0.05, -0.1, 0.24, 0.05, 0.03);
    P[CP] = q(0.03, 0.26, 0.1, 0.06, -0.1, 0.18, 0.04, 0.03);
    P[HW] = q(0, 0, 0, -0.1, -0.45, 0.15, 0.05, 0);
    P[CW] = q(0, 0, 0, -0.1, -0.5, 0.4, 0.1, 0);
    P[NP] = q(0.05, 0.4, 0.3, 0.05, -0.04, 0.02, -0.06, 0.05);
    P[NS] = 0.8;
    set(
      P,
      LR,
      0.12,
      ANY + q(0, 0.02, 0, 0, 0, 0.05, 0, 0),
      q(-0.02, -0.18, -0.02, -0.1, -0.2, -0.24, -0.06, -0.02),
      q(0, 0.5, 0, 0, 0.1, 0.6, 0, 0),
      0.25,
      0.2
    );
    set(P, LL, 0.12, ANY, q(0.03, 0.12, 0.03, 0.12, 0.24, 0.26, 0.08, 0.03), 0, 0.12, 0.16);
    // radost: poskočí
    const j = max(0, sin(((u - 0.72) / 0.2) * 3 * PI)) * (u > 0.72 && u < 0.92 ? 1 : 0);
    P[RY] = 0.07 * j;
    hrudnik(P);
    const m = ss(0.2, 0.26, u) * ss(0.42, 0.38, u) * 0.03 * sin(t * 16),
      x = q(-0.24, -0.06, -0.05, -0.05, -0.42, -0.06, -0.2, -0.24),
      y = q(0.98, 0.24, 1.18, 1.2, 1.66, 1.5, 1.35, 0.98) + 0.3 * j,
      z = q(0.1, 0.4, 0.33, 0.33, -0.2, 0.5, 0.25, 0.1) + m;
    ruka(P, AR, x, y, z, 0.8);
    ruka(
      P,
      AL,
      q(0.24, 0.08, 0.05, 0.05, 0.2, 0.26, 0.24, 0.24),
      q(0.98, 0.24, 1.18, 1.2, 1.45, 1.05, 1.2, 0.98) + 0.3 * j,
      q(0.1, 0.4, 0.33, 0.33, 0.42, 0.1, 0.15, 0.1) - m,
      0.8
    );
    c.list = [x, y - 0.05, z + 0.06];
  },
  skace(P, t, k, c) {
    stand(P);
    const u = faze(t, SKOK, c, 0.4),
      v = clamp((u - 0.14) / 0.56),
      h = sin(v * PI),
      p = u < 0.14 || u > 0.7 ? 1 : 0,
      a = u * 2 * PI;
    P[RY] = 0.14 * h;
    P[HY] = -0.035 - 0.05 * p * (1 - h);
    P[SP] = 0.05;
    P[NP] = 0.04;
    for (const l of [LR, LL]) set(P, l, 0.07, ANY, 0.01, 0.55 * h, 0.12, 0.14);
    hrudnik(P);
    ruka(P, AR, -0.41, 0.98 + 0.03 * sin(a), 0.11 + 0.03 * cos(a), 0.3);
    ruka(P, AL, 0.41, 0.98 + 0.03 * sin(a), 0.11 + 0.03 * cos(a), 0.3);
  }
};
/** Šamanský buben: levá ho drží před sebou, pravá do něj bije paličkou a celé tělo jde do rytmu. */
function buben(P: Pose, t: number, c: Ctx) {
  stand(P);
  const b = t * 3.4 + c.sd,
    r = Math.pow(max(0, sin(b)), 3),
    s = sin(b / 2);
  P[HY] = -0.05 - 0.02 * cos(b);
  P[HX] = 0.03 * s;
  P[HRo] = 0.04 * s;
  P[SP] = 0.07 + 0.05 * r;
  P[CP] = 0.08 + 0.05 * r;
  P[CW] = 0.12 * s;
  P[NP] = 0.12 - 0.2 * ss(0.5, 0.7, n3(t * 0.2, c.sd, 2));
  P[NR] = 0.08 * s;
  P[NS] = 0.5;
  P[LR + 1] = ANY + 0.04 * max(0, s);
  P[LL + 1] = ANY + 0.04 * max(0, -s);
  set(P, AL, 0.02, -0.17, 0.33, 0.2, 0, 1.2, 0.8, 0.6);
  set(P, AR, lerp(0.06, -0.12, r), lerp(-0.02, -0.12, r), lerp(0.3, 0.42, r), lerp(-0.9, 0.2, r), 0.6, 0, 1, 0.9);
}

// ───────────────────────── nesení a věk se přidávají k chůzi, stání a řeči
/** Ruce drží to, co člověk nese. Volá se po póze. */
export function drziNese(P: Pose, t: number, c: Ctx, a: Anim) {
  const n = c.l.nese!,
    jde = a === 'walk' || a === 'run',
    kr = jde ? cos(c.ph * 2 * PI) : 0,
    kl = jde ? 0.35 : 1;
  P[LG] = 0;
  const dolu = (i: number, x = 0.1, z = 0.02) => set(P, i, x, -0.52, z + (i === AR ? -1 : 1) * 0.03 * kr, 0, 0, 0, 0, 0.3);
  switch (n) {
    case 'vedra':
      dolu(AR, 0.12);
      dolu(AL, 0.12);
      P[CW] *= 0.4;
      P[SP] += 0.06;
      break;
    case 'koromyslo':
      set(P, AR, 0.16, 0.055, 0.08, 0, 0, 0, 0, 1);
      set(P, AL, 0.16, 0.055, 0.08, 0, 0, 0, 0, 1);
      P[CW] *= 0.25;
      P[SR] *= 0.4;
      P[NP] += 0.05;
      break;
    case 'taska':
    case 'tranzistor':
      dolu(c.l.seed % 2 === (n === 'taska' ? 1 : 0) ? AR : AL, 0.09);
      break;
    case 'lucerna':
      set(P, AL, 0.1, -0.26 + 0.012 * kr, 0.27, 0, 0, 0, 0, 0.5);
      break;
    case 'kufr':
    case 'kanystr':
      dolu(AR, 0.11);
      P[SR] += 0.09;
      P[CR] += 0.05;
      P[NR] -= 0.08;
      if (!jde) set(P, AL, 0.1, -0.46, 0.06, 0, 0, 0, 0, 0.5);
      break;
    case 'drevo':
    case 'miminko':
      set(P, AR, -0.07, -0.315, 0.3, 0, 0, 0, 0, 0.8);
      set(P, AL, -0.03, n === 'miminko' ? -0.2 : -0.315, n === 'miminko' ? 0.27 : 0.32, 0, 0, 0, 0, 0.8);
      P[SP] -= n === 'drevo' ? 0.08 : 0.02;
      P[CW] *= 0.3;
      if (n === 'miminko') {
        P[NP] += 0.16 * kl;
        P[NW] += 0.2 * kl;
        P[HRo] += jde ? 0 : 0.04 * sin(t * 1.4);
      }
      break;
    case 'bedna':
      set(P, AR, 0.02, -0.33, 0.35, 0, 0, 0, 0, 0.6);
      set(P, AL, 0.02, -0.33, 0.35, 0, 0, 0, 0, 0.6);
      P[SP] -= 0.08;
      P[CW] *= 0.2;
      break;
    case 'pytel':
      set(P, AR, 0.02, 0.17, 0.23, 0, 0, 0, 0, 0.9);
      P[SP] += 0.1;
      P[SR] += 0.07;
      P[NR] += 0.12;
      P[NW] += 0.12;
      P[CW] *= 0.3;
      if (!jde) set(P, AL, 0.05, -0.36, 0.05, 0, 0, 0, 0, 1.3);
      break;
    case 'lopata':
      set(P, AR, 0.02, -0.12, 0.25, 0, 0, 0, 0, 0.6);
      break;
    case 'hul':
      set(P, AR, 0.13, -0.42 + 0.02 * abs(kr), 0.2 - 0.1 * kr, 0, 0, 0, 0, 0.7);
      break;
    case 'sane':
      set(P, AR, 0.065, -0.45, -0.21, 0, 0, 0, 0, 0.6);
      P[SP] += jde ? 0.12 : 0.02;
      P[CW] *= 0.4;
      break;
    case 'kocarek':
      hrudnik(P);
      ruka(P, AR, -0.15, 0.98, 0.42, 0.5);
      ruka(P, AL, 0.15, 0.98, 0.42, 0.5);
      P[CW] *= 0.3;
      P[NP] += 0.12 * kl;
  }
}
/** Starý člověk chodí shrbený a dívá se zpod čela, dítě se nepředklání nikdy. */
export function vekPozy(P: Pose, c: Ctx, a: Anim) {
  if (c.l.vek !== 'stary' || !(CHODI.includes(a) || a === 'kouri' || a === 'hreje')) return;
  P[HP] += 0.05;
  P[SP] += 0.17;
  P[CP] += 0.17;
  P[HY] -= 0.03;
  P[HZ] -= 0.02;
  P[NP] -= 0.06;
  for (const l of [LR, LL]) P[l + 5] += 0.12;
}
/** O kolik je hlava větší proti tělu. */
export const hlavaVeku = (l: Look) => (l.vek === 'dite' ? 1.3 : 1);
