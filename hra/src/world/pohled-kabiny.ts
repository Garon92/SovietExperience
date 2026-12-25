// Co má hráč cestou kolem sebe: okno vagonu se stolkem, kabina auta, řídítka. Počátek je u oka nebo ve středu skla, jede se ve směru +X.
import * as THREE from 'three';
import { GB } from '../render/geo';
import { kus, mraz, kapky, TAU, V3, zareTex } from './pohled-ramy';

/** Obdélník s oblými rohy. */
const oblo = (s: THREE.Shape | THREE.Path, w: number, h: number, r: number) => {
  const x = w / 2,
    y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y - r);
  s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, y);
  s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + r);
  s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
};
/** Díl vagonu: jede s hráčem, špína na něm drží. */
const dil = (g: GB, o: Parameters<typeof kus>[1] = {}) => kus(g, { ...o, pevne: true });
const deska = (w: number, h: number, r: number, W: number, H: number, R: number, d: number, o: [number, number] = [0, 0]) => {
  const s = new THREE.Shape();
  oblo(s, W, H, R);
  const p = new THREE.Path();
  oblo(p, w, h, r);
  s.holes.push(p);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 });
  g.translate(o[0], o[1], 0);
  return g;
};
export interface Kabina {
  g: THREE.Group;
  /** kde visí světlo (v souřadnicích kabiny) */ lampa: V3;
  /** t čas, klep = náraz na spoj kolejnice 0–1, svit = jak silně svítí lampa, venku = kolik světla jde zvenku */ tik(
    t: number,
    klep: number,
    svit: number,
    venku: number
  ): void;
}
/** Okno osobního vagonu: lakované dřevo, záclonky na šňůrce, stolek a čaj v držáku. Střed skla v počátku, ven +Z. */
export function oknoVagonu(o: { mrzne: boolean; prsi: boolean; seed: number }): Kabina {
  const G = new THREE.Group(),
    g = new GB(o.seed),
    DREVO = '#6e5238',
    KOV = '#8d8a80';
  // stěna: nahoře umakart, dole obložení
  g.geom(deska(1.5, 0.9, 0.09, 5, 3.4, 0.01, 0.05).translate(0, 0, -0.05), '#7d7762', { j: 0.02, ao: 0 });
  g.at(0, -1.7, -0.075, g => {
    for (let i = -9; i <= 9; i++) g.at(i * 0.26, 0, 0, g => g.box(0.252, 1.12, 0.03, DREVO, { j: 0.07, ao: 0 }));
    g.at(0, 1.12, -0.005, g => g.box(5, 0.035, 0.05, '#52391f', { ao: 0 }));
  });
  // rám okna
  g.geom(deska(1.42, 0.82, 0.075, 1.58, 0.98, 0.12, 0.05).translate(0, 0, -0.085), KOV, { j: 0.02, ao: 0 });
  g.geom(deska(1.39, 0.79, 0.07, 1.44, 0.84, 0.08, 0.07).translate(0, 0, -0.06), '#23231f', { j: 0, ao: 0 });
  // větrací křídlo: příčka v horní čtvrtině a páčka
  g.at(0, 0.255, -0.04, g => g.box(1.4, 0.022, 0.05, KOV, { j: 0.02, ao: 0 }));
  g.at(0.02, 0.235, -0.075, g => g.box(0.022, 0.05, 0.02, '#b0aa98', { ao: 0 }));
  for (const x of [-0.75, 0.75])
    for (const y of [-0.45, 0.45]) g.at(x, y, -0.088, g => g.rx(-Math.PI / 2).cyl(0.007, 0.007, 0.004, '#5c594f', { seg: 6 }));
  // šňůrka na záclonky a háček
  g.tube(
    [
      [-0.98, 0.56, -0.13],
      [0, 0.545, -0.13],
      [0.98, 0.56, -0.13]
    ],
    0.005,
    '#a39c88',
    { seg: 4 }
  );
  for (const x of [-0.98, 0.98]) g.at(x, 0.56, -0.1, g => g.sph(0.014, '#a08a52', { seg: 6 }));
  G.add(dil(g, { grunge: 0.25 }));
  // záclonky: nařasené, dole s vyšívaným pruhem
  const zav = [-1, 1].map(s => {
    const z = new GB(3 + s),
      N = 22,
      M = 8,
      B = (u: number, v: number): V3 => [
        s * (0.94 - u * (0.3 - 0.07 * Math.sin(v * 3.1))),
        0.55 - v * 1.08,
        -0.13 + Math.sin(u * 27 + v * 1.2) * 0.018 * (0.5 + v * 0.7)
      ];
    for (let j = 0; j < M; j++)
      for (let i = 0; i < N; i++) {
        const P = (a: number, b: number) => B((i + a) / N, (j + b) / M),
          c = j === 6 ? '#8c4a3a' : '#b9b29d',
          Q: [V3, V3, V3, V3] = s > 0 ? [P(0, 1), P(1, 1), P(1, 0), P(0, 0)] : [P(1, 1), P(0, 1), P(0, 0), P(1, 0)];
        z.quad(...Q, c, { j: 0.03 });
      }
    const m = dil(z, { grunge: 0.1 });
    G.add(m);
    return m;
  });
  // stolek
  const s = new GB(5),
    TY = -0.445;
  s.at(0, TY, -0.33, g => {
    g.box(0.74, 0.024, 0.56, '#8b6f4c', { j: 0.02, top: '#a68a62', ao: 0 });
    g.at(0, -0.006, -0.28, g => g.box(0.75, 0.034, 0.012, KOV, { ao: 0 }));
    for (const x of [-0.372, 0.372]) g.at(x, -0.006, 0, g => g.box(0.012, 0.034, 0.56, KOV, { ao: 0 }));
  });
  // chleba na novinách, vajíčko, jízdenka
  s.at(
    -0.17,
    TY + 0.024,
    -0.24,
    g => {
      g.box(0.26, 0.002, 0.2, '#b5ae98', { ao: 0 });
      for (let i = 0; i < 7; i++) g.at(-0.05, 0.002, -0.08 + i * 0.025, g => g.box(0.12, 0.0006, 0.007, '#6f6a5c', { ao: 0 }));
      // půl bochníku a ukrojený krajíc
      g.at(
        0.03,
        0.002,
        0.01,
        g => {
          for (let i = 0; i < 7; i++) {
            const a = (i / 6) * Math.PI;
            g.at(0, 0.004 + Math.sin(a) * 0.026, Math.cos(a) * 0.026, g =>
              g.rx(-a + Math.PI / 2).box(0.1, 0.018, 0.03, '#7a4d2a', { j: 0.08, ao: 0 })
            );
          }
          g.at(0.051, 0.002, 0, g => g.box(0.002, 0.04, 0.06, '#c9a877', { ao: 0, j: 0.03 }));
          g.at(0.085, 0, 0.01, g => g.rz(-1.25).box(0.045, 0.012, 0.062, '#c4a06e', { ao: 0, j: 0.04 }));
        },
        2.5
      );
      g.at(-0.065, 0.002, 0.035, g => g.s(1, 0.8, 0.8).sph(0.024, '#d8c4a4', { seg: 10 }));
    },
    0.25
  );
  s.at(0.05, TY + 0.0245, -0.52, g => g.box(0.058, 0.002, 0.031, '#9a7b4c', { ao: 0 }), -0.4);
  G.add(dil(s, { grunge: 0.2 }));
  // sklenice čaje v kovovém držáku; při nárazu na spoj se zachvěje
  const c = new GB(6);
  c.lathe(
    [
      [0.031, 0],
      [0.037, 0.004],
      [0.034, 0.012],
      [0.036, 0.02],
      [0.0365, 0.062],
      [0.038, 0.066],
      [0.035, 0.066],
      [0.034, 0.012]
    ],
    '#a39a80',
    { seg: 20, j: 0.06 },
    false
  );
  for (let i = 0; i < 10; i++)
    c.at(Math.cos((i / 10) * TAU) * 0.0366, 0.04, Math.sin((i / 10) * TAU) * 0.0366, g => g.sph(0.006, '#5e5644', { seg: 5 }));
  c.tube(
    [
      [0.037, 0.058, 0],
      [0.062, 0.057, 0],
      [0.066, 0.036, 0],
      [0.054, 0.016, 0],
      [0.037, 0.014, 0]
    ],
    0.0036,
    '#a39a80',
    { seg: 6 }
  );
  c.at(0, 0.014, 0, g => g.cyl(0.0325, 0.0325, 0.078, '#8a3a10', { seg: 18, ao: 0, e: 0.1 }));
  c.lathe(
    [
      [0.0335, 0.066],
      [0.0345, 0.118],
      [0.0335, 0.118]
    ],
    '#8fa0a6',
    { seg: 18, j: 0 },
    false
  );
  c.tube(
    [
      [0.012, 0.03, 0.01],
      [0.03, 0.12, 0.018],
      [0.042, 0.165, 0.022]
    ],
    0.0026,
    '#b8b2a0',
    { seg: 5 }
  );
  const caj = dil(c, { grunge: 0.1 });
  caj.position.set(0.21, TY + 0.024, -0.2);
  G.add(caj);
  const dym = [0, 1, 2].map(() => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zareTex(), color: 0xc9d4de, transparent: true, depthWrite: false, opacity: 0 }));
    s.renderOrder = 62;
    G.add(s);
    return s;
  });
  // sklo: námraza nebo kapky a odlesk lampy
  const mM = new THREE.MeshBasicMaterial({
      map: o.prsi ? kapky(o.seed) : o.mrzne ? mraz(o.seed) : null,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    sklo = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.82), mM);
  sklo.position.z = 0.012;
  sklo.rotation.y = Math.PI;
  sklo.renderOrder = 60;
  sklo.visible = o.mrzne || o.prsi;
  const odlesk = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: zareTex(), color: 0xffa85a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })
  );
  odlesk.position.set(-0.42, 0.24, 0.05);
  odlesk.scale.setScalar(0.3);
  odlesk.renderOrder = 61;
  G.add(sklo, odlesk);
  return {
    g: G,
    lampa: [0.5, 0.95, -0.75],
    tik(t, klep, svit, venku) {
      const kyv = Math.sin(t * 1.7) * 0.5 + Math.sin(t * 2.9 + 1) * 0.3;
      zav.forEach((z, i) => {
        z.rotation.z = kyv * 0.012 + klep * 0.006 * (i ? 1 : -1);
        z.position.z = -0.004 * klep;
      });
      caj.position.y = TY + 0.024 + klep * 0.0012;
      caj.rotation.set(klep * 0.012 * Math.sin(t * 70), 0, klep * 0.012 * Math.cos(t * 63));
      dym.forEach((s, i) => {
        const f = (((t * 0.32 + i / 3) % 1) + 1) % 1;
        s.position.set(0.21 + Math.sin(t * 0.9 + i * 2 + f * 3) * 0.014, TY + 0.15 + f * 0.17, -0.2);
        s.scale.set(0.05 + f * 0.11, 0.1 + f * 0.16, 1);
        s.material.opacity = 0.05 * Math.sin(f * Math.PI) * (0.25 + 0.75 * Math.max(svit, venku));
      });
      mM.color.setScalar(0.045 + 0.05 * svit + 0.5 * venku);
      mM.opacity = 0.85;
      odlesk.material.opacity = 0.09 * svit;
    }
  };
}
