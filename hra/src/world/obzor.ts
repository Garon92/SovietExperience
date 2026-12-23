// Okolí města druhé generace: voda a led, koleje, mosty a obzor podle kraje (tajga, step, hory, duny, předměstí).
import * as THREE from 'three';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { rng, Rng, clamp } from '../core/rng';
import type { Estate } from './estate';
import { STAV, Obzor } from './stavebnice';
import { SEZ } from './sezona';
import { BREH } from './breh';
const PI = Math.PI,
  UP = new THREE.Vector3(0, 1, 0);
/** Vodní plochy i s pokračováním za hranu mapy. */
export function vodniPlochy(s: Estate): [number, number, number, number][] {
  return (s.voda || []).map(([a, b, c, d]) => [a <= 0 ? -95 : a, b <= 0 ? -95 : b, c >= s.w ? s.w + 95 : c, d >= s.h ? s.h + 95 : d]);
}
export const SUM = `float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+1.),f.x),f.y); }`;
const holy = (g: THREE.BufferGeometry) => {
  const n = g.attributes.position.count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  g.setAttribute('emi', new THREE.BufferAttribute(new Float32Array(n), 1));
  return g;
};
/** Otevřená voda: níž než břeh, vlní se a odráží oblohu; v mrazu na ní plavou kry. */
function voda(s: Estate, V: [number, number, number, number][]) {
  const G = new THREE.Group(),
    kry = clamp(SEZ.snih, 0, 1),
    m = wmat({
      mask: true,
      grunge: 0.15,
      key: 'voda' + V.length,
      uni: {
        uV: { value: V.map(v => new THREE.Vector4(...v)) },
        uKry: { value: kry },
        cV: {
          value: new THREE.Color(
            s.kraj === 'asie' || s.kraj === 'kazach' ? '#3d5a4c' : s.kraj === 'jih' || s.kraj === 'kavkaz' ? '#1d4a56' : '#1c3340'
          )
        }
      },
      decl: `uniform vec4 uV[${V.length}]; uniform float uKry; uniform vec3 cV; ${SUM}`,
      pre: `vec2 W=vWp.xz; ${BREH(V.length)} float T=uTime;
      float w1=vn(W*.55+vec2(T*.32,T*.11)),w2=vn(W*1.7+vec2(-T*.45,T*.3)),w3=vn(W*vec2(.12,.3)+vec2(T*.05,0.));
      vec3 q=cV*(.55+.5*w3+.35*w1*w2); q=mix(q,cV*2.1+vec3(.03,.05,.05),smoothstep(.62,.95,w1*.55+w2*.45)*.55);
      float pena=smoothstep(-1.5,-.15,vD+sin(T*.7+W.x*.35+W.y*.2)*.28)*(.55+.45*w2); q=mix(q,vec3(.62,.70,.72),pena*.62);
      float kr=smoothstep(.60,.64,vn(W*.42+vec2(T*.012,T*.006)))*step(.02,uKry)*smoothstep(1.05-uKry*.9,1.,vn(W*.07+5.)+.35); q=mix(q,vec3(.60,.67,.72)*(.85+.3*w2),kr);
      gVo=1.; gGl=(1.-pena*.8)*(1.-kr)*.95; gH+=(w1*.16+w2*.09)*(1.-kr)+kr*.12; diffuseColor.rgb=q;`
    });
  for (const [a, b, c, d] of V) {
    const o = new THREE.Mesh(holy(new THREE.PlaneGeometry(c - a + 5, d - b + 5).rotateX(-PI / 2).translate((a + c) / 2, -0.62, (b + d) / 2)), m);
    o.receiveShadow = true;
    G.add(o);
  }
  return G;
}
/** Koleje na pražcích. */
function koleje(s: Estate, g: GB) {
  for (const [x0, z0, x1, z1] of s.koleje || []) {
    const sv = Math.abs(x1 - x0) < 1,
      a = sv ? z0 : x0,
      b = sv ? z1 : x1,
      A = a <= 0 ? a - 60 : a,
      B = b >= (sv ? s.h : s.w) ? b + 60 : b,
      r = rng((x0 * 31 + z0 * 7) | 0);
    for (let t = A + 0.4; t < B; t += 0.72) {
      if (r.ch(0.03)) continue;
      const w = 2.3 + r.f(-0.12, 0.12),
        c = r.pick(['#4a3a2a', '#54432f', '#3e3126']);
      if (sv) g.at(x0 + r.f(-0.05, 0.05), 0, t, g => g.box(w, 0.13, 0.26, c, { j: 0.2 }), r.f(-0.03, 0.03));
      else g.at(t, 0, z0 + r.f(-0.05, 0.05), g => g.box(0.26, 0.13, w, c, { j: 0.2 }), r.f(-0.03, 0.03));
    }
    const L = B - A,
      m = (A + B) / 2;
    for (const o of [-0.76, 0.76]) {
      if (sv) {
        g.at(x0 + o, 0.12, m, g => g.box(0.15, 0.05, L, '#4d3a30', { e: -0.2 }));
        g.at(x0 + o, 0.16, m, g => g.box(0.075, 0.12, L, '#8d8a86', { e: -0.55 }));
      } else {
        g.at(m, 0.12, z0 + o, g => g.box(L, 0.05, 0.15, '#4d3a30', { e: -0.2 }));
        g.at(m, 0.16, z0 + o, g => g.box(L, 0.12, 0.075, '#8d8a86', { e: -0.55 }));
      }
    }
    // zarážka, kde kolej končí uvnitř mapy
    for (const [t, on] of [
      [A, a > 0],
      [B, b < (sv ? s.h : s.w)]
    ] as [number, boolean][])
      if (on) {
        const X = sv ? x0 : t,
          Z = sv ? t : z0;
        g.at(X, 0, Z, g => (sv ? g.box(2.4, 0.9, 0.35, '#8a3a2a', { j: 0.1 }) : g.box(0.35, 0.9, 2.4, '#8a3a2a', { j: 0.1 })));
      }
  }
}
/** Zábradlí a pilíře tam, kde silnice jde přes řeku, a kamenné nábřeží u moře. */
function mosty(s: Estate, g: GB) {
  const V = s.voda || [];
  for (const a of V)
    for (const b of V) {
      const d = b[0] - a[2];
      if (a === b || d < 3 || d > 12 || Math.abs(a[1] - b[1]) > 1) continue;
      const z0 = a[1] - 1.5,
        z1 = a[3] + 1.5,
        L = z1 - z0,
        n = Math.max(3, Math.round(L / 2.4));
      for (const x of [a[2] + 0.25, b[0] - 0.25]) {
        g.at(x, -0.7, (z0 + z1) / 2, g => g.box(0.5, 0.95, L, '#8b867a', { j: 0.08 }));
        g.at(x, 0.95, (z0 + z1) / 2, g => g.box(0.24, 0.12, L, '#6f6a60', { j: 0.08 }));
        for (let i = 0; i <= n; i++)
          g.at(x, 0.2, z0 + (L * i) / n, g => {
            const kraj = i === 0 || i === n;
            g.box(kraj ? 0.62 : 0.2, kraj ? 1.5 : 0.8, kraj ? 0.62 : 0.2, kraj ? '#9a9486' : '#7c766a', { j: 0.1 });
            if (kraj) g.at(0, 1.5, 0, g => g.sph(0.3, '#a59f90', { seg: 8 }));
          });
        for (let i = 0; i < n; i++)
          g.at(x, 0.25, z0 + (L * (i + 0.5)) / n, g => {
            g.box(0.06, 0.7, L / n - 0.3, '#3a4046', { e: -0.2 });
          });
      }
    }
  for (const [a, b, c] of V)
    for (const q of s.ctvrti || [])
      if (q.id === 'pristav' && b > q.z1 - 2 && b < q.z1 + 5) {
        const x0 = Math.max(a, q.x0 - 3),
          x1 = Math.min(c, q.x1 + 3);
        for (let x = x0; x < x1; x += 4) {
          g.at(x + 2, -0.7, b - 0.2, g => g.box(3.94, 0.98, 1.5, '#7f7a70', { j: 0.14 }));
          if (Math.round((x - x0) / 4) % 2 === 0)
            g.at(x + 2, 0.26, b - 0.1, g => {
              g.cyl(0.16, 0.2, 0.5, '#2b2f33', { seg: 8, e: -0.3 });
              g.at(0, 0.48, 0, g => g.cyl(0.27, 0.22, 0.12, '#2b2f33', { seg: 8, e: -0.3 }));
            });
        }
      }
}
// ——— předlohy pro stovky kopií ———
type Druh = (g: GB, r: Rng) => void;
const listy = (g: GB, r: Rng, n: number, y0: number, y1: number, R: number, bar = SEZ.barvy) => {
  for (let i = 0; i < n; i++) {
    const t = i / n,
      a = i * 2.4 + r.f(0, 1);
    g.at(Math.cos(a) * R * 0.55, y0 + (y1 - y0) * t, Math.sin(a) * R * 0.55, g =>
      g.sph(R * r.f(0.55, 0.85) * (1.1 - t * 0.5), bar[i % bar.length], { seg: 6, j: 0.2 })
    );
  }
};
const vetve = (g: GB, r: Rng, n: number, y0: number, y1: number, R: number, c: string) => {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r.f(-0.4, 0.4),
      t = i / n,
      y = y0 + (y1 - y0) * t,
      l = R * (1.1 - t * 0.6);
    g.tube(
      [
        [0, y, 0],
        [Math.cos(a) * l * 0.5, y + l * 0.45, Math.sin(a) * l * 0.5],
        [Math.cos(a) * l, y + l * 0.75, Math.sin(a) * l]
      ],
      0.045,
      c,
      { seg: 3 }
    );
  }
};
const DRUHY: Record<string, Druh> = {
  smrk(g, r) {
    g.cyl(0.09, 0.17, 1.6, '#3a2c20', { seg: 5 });
    for (let i = 0; i < 6; i++)
      g.at(
        0,
        1 + i * 1.25,
        0,
        g =>
          g.lathe(
            [
              [1.75 - i * 0.27, 0],
              [0.12, 2]
            ],
            i % 2 ? '#27332a' : '#2c3a2e',
            { seg: 7, j: 0.14, ao: 0.5 },
            false
          ),
        i * 1.3 + r()
      );
  },
  smrcek(g, r) {
    g.cyl(0.05, 0.09, 0.7, '#3a2c20', { seg: 4 });
    for (let i = 0; i < 4; i++)
      g.at(
        r.f(-0.05, 0.05),
        0.4 + i * 0.72,
        0,
        g =>
          g.lathe(
            [
              [0.78 - i * 0.17, 0],
              [0.07, 1.15]
            ],
            i % 2 ? '#34402f' : '#2e3a2c',
            { seg: 6, j: 0.18, ao: 0.5 },
            false
          ),
        i
      );
  },
  briza(g, r) {
    g.cyl(0.05, 0.12, 6.4, '#d8d3c6', { seg: 5, j: 0.25 });
    for (let i = 0; i < 5; i++) g.at(0, 0.6 + i * 1.1, 0, g => g.cyl(0.115 - i * 0.012, 0.12 - i * 0.012, 0.12, '#2b2622', { seg: 5 }), i);
    if (SEZ.list > 0.08) listy(g, r, 6, 3.2, 7, 1.35 * (0.6 + 0.4 * SEZ.list));
    else vetve(g, r, 9, 2.6, 6, 1.5, '#5a4438');
  },
  borovice(g, r) {
    g.cyl(0.11, 0.19, 7.4, '#7a4e30', { seg: 6, j: 0.2 });
    for (let i = 0; i < 5; i++) {
      const a = i * 1.7;
      g.at(Math.cos(a) * 0.85, 6.4 + i * 0.5, Math.sin(a) * 0.85, g => {
        g.s(1, 0.52, 1);
        g.sph(1.3 - i * 0.12, i % 2 ? '#2f3f2c' : '#364834', { seg: 7, j: 0.16 });
      });
    }
    void r;
  },
  topol(g, r) {
    g.cyl(0.08, 0.2, 9, '#6d6352', { seg: 5, j: 0.2 });
    if (SEZ.list > 0.08)
      for (let i = 0; i < 6; i++)
        g.at(0, 2.6 + i * 1.35, 0, g => (g.s(0.62, 1.15, 0.62), g.sph(1.35 - i * 0.14, SEZ.barvy[i % SEZ.barvy.length], { seg: 7, j: 0.2 })), i);
    else vetve(g, r, 14, 1.6, 8, 1.1, '#5f5342');
  },
  cypris(g) {
    g.cyl(0.08, 0.13, 0.8, '#4a3826', { seg: 5 });
    g.at(0, 0.5, 0, g =>
      g.lathe(
        [
          [0.3, 0],
          [0.82, 1.3],
          [0.7, 3.4],
          [0.35, 5.6],
          [0.04, 7]
        ],
        '#2b3a28',
        { seg: 7, j: 0.2, ao: 0.4 },
        false
      )
    );
  },
  saxaul(g, r) {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + r.f(-0.2, 0.2);
      g.tube(
        [
          [0, 0, 0],
          [Math.cos(a) * 0.5, 0.5, Math.sin(a) * 0.5],
          [Math.cos(a + 0.5) * 1.1, 1.3 + r.f(0, 0.5), Math.sin(a + 0.5) * 1.1]
        ],
        0.07,
        '#7c6b52',
        { seg: 4 }
      );
      if (SEZ.list > 0.1) g.at(Math.cos(a + 0.5) * 1.05, 1.35, Math.sin(a + 0.5) * 1.05, g => g.sph(0.42, '#7f8256', { seg: 5, j: 0.2 }));
    }
  },
  trava(g, r) {
    const c = SEZ.obd === 2 ? ['#8f9150', '#7d8647'] : SEZ.obd === 1 ? ['#7f9048', '#8c9a50'] : ['#a08a58', '#8d784c'];
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + r.f(0, 0.5),
        h = r.f(0.4, 0.95),
        x = Math.cos(a),
        z = Math.sin(a);
      g.tri([x * 0.1 - z * 0.07, 0, z * 0.1 + x * 0.07], [x * 0.1 + z * 0.07, 0, z * 0.1 - x * 0.07], [x * 0.42, h, z * 0.42], c[i % 2]);
    }
  },
  rakosi(g, r) {
    for (let i = 0; i < 9; i++) {
      const x = r.f(-0.5, 0.5),
        z = r.f(-0.5, 0.5),
        h = r.f(1.1, 1.9);
      g.at(x, 0, z, g => {
        g.rz(r.f(-0.12, 0.12));
        g.cyl(0.012, 0.022, h, '#9b8a58', { seg: 3 });
        g.at(0, h - 0.1, 0, g => g.cyl(0.05, 0.05, 0.28, '#5a3f28', { seg: 4 }));
      });
    }
  },
  kamen(g, r) {
    g.s(1.25, 0.72, 1);
    g.at(0, 0.45, 0, g => g.sph(0.85, '#77726a', { seg: 6, j: 0.35 }));
    g.at(0.7, 0.25, 0.5, g => g.sph(0.45, '#6a655c', { seg: 5, j: 0.35 }));
    void r;
  },
  pahyl(g, r) {
    g.rz(r.f(-0.06, 0.06));
    g.cyl(0.05, 0.14, 4.6, '#6b6459', { seg: 5, j: 0.25 });
    vetve(g, r, 5, 1.8, 4, 0.8, '#5f584d');
  },
  balik(g) {
    g.at(0, 0.75, 0, g => {
      g.rx(PI / 2);
      g.t(0, -0.7, 0);
      g.cyl(0.75, 0.75, 1.4, '#b39a5c', { seg: 12, j: 0.2 });
    });
  }
};
/** Kopce a duny za hranou mapy. */
function teren(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  vys: (x: number, z: number) => number,
  barva: (x: number, y: number, z: number, sklon: number) => THREE.Color,
  krok = 3
) {
  const nx = Math.ceil((x1 - x0) / krok),
    nz = Math.ceil((z1 - z0) / krok),
    P: number[] = [],
    C: number[] = [],
    I: number[] = [],
    H = (i: number, j: number) => vys(x0 + ((x1 - x0) * i) / nx, z0 + ((z1 - z0) * j) / nz);
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx,
        z = z0 + ((z1 - z0) * j) / nz,
        y = H(i, j),
        s = Math.hypot(H(i + 1, j) - H(i - 1, j), H(i, j + 1) - H(i, j - 1)) / (2 * krok),
        c = barva(x, y, z, s);
      P.push(x, y, z);
      C.push(c.r, c.g, c.b);
    }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
    }
  let g: THREE.BufferGeometry = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g = g.toNonIndexed();
  g.computeVertexNormals();
  g.setAttribute('emi', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
  return g;
}
/** Vyhlazený šum pro kopce (0 až 1). */
function sum2(seed: number) {
  const h = (x: number, z: number) => {
      let n = (x * 374761393 + z * 668265263 + seed * 1274126177) | 0;
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    },
    f = (x: number, z: number) => {
      const i = Math.floor(x),
        j = Math.floor(z),
        a = x - i,
        b = z - j,
        s = a * a * (3 - 2 * a),
        t = b * b * (3 - 2 * b);
      return (h(i, j) * (1 - s) + h(i + 1, j) * s) * (1 - t) + (h(i, j + 1) * (1 - s) + h(i + 1, j + 1) * s) * t;
    };
  return (x: number, z: number) => f(x, z) * 0.55 + f(x * 2.1 + 9, z * 2.1) * 0.28 + f(x * 4.3, z * 4.3 + 5) * 0.17;
}
/** Paneláky za hranou velkoměsta: jen obrys a pár světel. */
function predmesti(s: Estate, r: Rng) {
  const g = new GB(s.seed ^ 77),
    mimo = (x: number, z: number) => !cesta(s, x, z, 6),
    dum = (x: number, z: number, w: number, h: number, d: number) => {
      const c = r.pick(['#6e695f', '#757064', '#625f5a', '#7a7060']);
      g.at(x, 0, z, g => {
        g.box(w, h, d, c, { j: 0.05 });
        const nx = Math.floor(w / 2.6),
          ny = Math.floor(h / 2.8),
          nd = Math.floor(d / 2.6);
        for (let j = 0; j < ny; j++) {
          for (let i = 0; i < nx; i++) {
            const l = r.ch(0.045),
              X = -w / 2 + (i + 0.5) * (w / nx),
              Y = j * 2.8 + 0.9;
            g.quad(
              [X - 0.55, Y, d / 2 + 0.03],
              [X + 0.55, Y, d / 2 + 0.03],
              [X + 0.55, Y + 1.25, d / 2 + 0.03],
              [X - 0.55, Y + 1.25, d / 2 + 0.03],
              l ? '#ffc070' : '#15181b',
              { e: l ? 0.8 : -0.35 }
            );
          }
          for (let i = 0; i < nd; i++) {
            const Z = d / 2 - (i + 0.5) * (d / nd),
              Y = j * 2.8 + 0.9;
            g.quad(
              [w / 2 + 0.03, Y, Z + 0.5],
              [w / 2 + 0.03, Y, Z - 0.5],
              [w / 2 + 0.03, Y + 1.25, Z - 0.5],
              [w / 2 + 0.03, Y + 1.25, Z + 0.5],
              '#15181b',
              { e: -0.35 }
            );
          }
        }
        g.at(r.f(-w / 3, w / 3), h, 0, g => g.box(3, 2, 3, c, { j: 0.05 }));
      });
    };
  for (let x = -40; x < s.w + 30;) {
    const w = r.pick([16, 32, 48, 20]),
      h = w === 20 ? r.int(12, 16) * 2.8 : r.pick([5, 9, 9]) * 2.8,
      z = -14 - r.f(0, 10) - (r.ch(0.4) ? 24 : 0);
    if (mimo(x + w / 2, -1) && mimo(x, -1) && mimo(x + w, -1)) dum(x + w / 2, z, w, h, 12);
    x += w + r.f(8, 20);
  }
  for (let z = -6; z < s.h + 20;) {
    const d = r.pick([16, 32, 32]),
      h = r.pick([5, 9, 9, 14]) * 2.8;
    if (mimo(-1, z + d / 2) && mimo(-1, z) && mimo(-1, z + d)) dum(-15 - r.f(0, 9), z + d / 2, 12, h, d);
    z += d + r.f(8, 18);
  }
  const m = new THREE.Mesh(g.build(), wmat({ snow: SEZ.snih * 0.95, mask: false }));
  m.castShadow = m.receiveShadow = true;
  return m;
}
/** Vede tudy za hranu silnice, kolej nebo voda? */
function cesta(s: Estate, x: number, z: number, o = 2.5) {
  const X = clamp(x, 0, s.w),
    Z = clamp(z, 0, s.h),
    v = (q: number[], e: number) => X > q[0] - e && X < q[2] + e && Z > q[1] - e && Z < q[3] + e;
  return (
    s.roads.some(q => v(q, o)) ||
    (s.koleje || []).some(q => v([Math.min(q[0], q[2]) - 1.5, Math.min(q[1], q[3]) - 1.5, Math.max(q[0], q[2]) + 1.5, Math.max(q[1], q[3]) + 1.5], o))
  );
}
const mokro = (V: [number, number, number, number][], x: number, z: number, o = 2) =>
  V.some(v => x > v[0] - o && x < v[2] + o && z > v[1] - o && z < v[3] + o);
/** Celé okolí mapy. */
export function obzor(s: Estate): THREE.Group {
  const G = new THREE.Group(),
    K = STAV[s.kraj!] || STAV.stred,
    r = rng(s.seed ^ 0x0b20),
    V = vodniPlochy(s),
    O: Obzor[] =
      s.kraj === 'stred' && s.vel! < 2
        ? ['brizy', 'les']
        : (s.vel ?? 2) > 2 && K.obzor[0] !== 'hory' && r.ch(0.55)
          ? ['mesto', K.obzor[1] ?? K.obzor[0]]
          : K.obzor,
    n = sum2(s.seed),
    lin = (c: string) => new THREE.Color(c);
  const gb = new GB(s.seed);
  koleje(s, gb);
  mosty(s, gb);
  if (gb.build) {
    const g = gb.build();
    if (g.attributes.position?.count) {
      const m = new THREE.Mesh(g, wmat({ snow: SEZ.snih * 0.7, mask: true, double: true }));
      m.castShadow = m.receiveShadow = true;
      G.add(m);
    }
  }
  if (V.length && !s.led) G.add(voda(s, V));
  // les, tráva a kameny jako kopie jedné předlohy
  const sada = (
    d: string,
    kolik: number,
    o: { od?: number; do?: number; kde?: 'SZ' | 'JV'; m?: [number, number]; y?: (x: number, z: number) => number; hust?: number } = {}
  ) => {
    const g = new GB(17);
    DRUHY[d](g, rng(hashS(d)));
    const od = o.od ?? 1.5,
      dd = o.do ?? 44,
      im = new THREE.InstancedMesh(g.build(), wmat({ snow: SEZ.snih * 0.75, mask: false, double: true }), kolik),
      M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      p = new THREE.Vector3(),
      q = new THREE.Vector3();
    let k = 0;
    for (let t = 0; t < kolik * 14 && k < kolik; t++) {
      const x = r.f(-dd, s.w + dd),
        z = r.f(-dd, s.h + dd),
        v = Math.max(-x, x - s.w, -z, z - s.h);
      if (v < od || r.ch(v / (dd * 1.7))) continue;
      if (o.kde === 'SZ' && !(x < 0 || z < 0)) continue;
      if (o.kde === 'JV' && (x < 0 || z < 0)) continue;
      if (cesta(s, x, z) || mokro(V, x, z)) continue;
      if (o.hust && n(x * 0.06, z * 0.06) < o.hust) continue;
      Q.setFromAxisAngle(UP, r.f(0, 6));
      const c = r.f(...(o.m ?? ([0.75, 1.45] as [number, number])));
      im.setMatrixAt(k++, M.compose(p.set(x, o.y ? o.y(x, z) - 0.1 : 0, z), Q, q.set(c, c * r.f(0.85, 1.25), c)));
    }
    im.count = k;
    im.castShadow = im.receiveShadow = true;
    im.computeBoundingSphere();
    G.add(im);
  };
  const kopce = (
    vys: (x: number, z: number, v: number) => number,
    bar: (x: number, y: number, z: number, s: number) => THREE.Color,
    o: { sz?: boolean; snih?: number; krok?: number } = {}
  ) => {
    // u silnic se kopec zařízne, ať je kudy odjet
    const Y = (x: number, z: number) => {
        const v = Math.max(-x, x - s.w, -z, z - s.h),
          X = clamp(x, 0, s.w),
          Z = clamp(z, 0, s.h);
        let e = 1;
        for (const q of [
          ...s.roads,
          ...(s.koleje || []).map(
            q => [Math.min(q[0], q[2]), Math.min(q[1], q[3]), Math.max(q[0], q[2]), Math.max(q[1], q[3])] as [number, number, number, number]
          ),
          ...(s.voda || [])
        ]) {
          const dx = Math.max(q[0] - X, 0, X - q[2]),
            dz = Math.max(q[1] - Z, 0, Z - q[3]);
          e = Math.min(e, clamp((Math.hypot(dx, dz) - 3) / 14, 0, 1));
        }
        return v <= 0 ? -0.4 : vys(x, z, v) * e * e * (3 - 2 * e) - 0.12;
      },
      mat = wmat({ snow: (o.snih ?? 1) * SEZ.snih, mask: false, grunge: 1 }),
      p = 78,
      pas: [number, number, number, number][] = o.sz
        ? [
            [-p, -p, s.w + p, -1],
            [-p, -1, -1, s.h + p]
          ]
        : [
            [-p, -p, s.w + p, -1],
            [-p, -1, -1, s.h + p],
            [s.w + 1, -1, s.w + p, s.h + p],
            [-1, s.h + 1, s.w + 1, s.h + p]
          ];
    for (const [a, b, c, d] of pas) {
      const m = new THREE.Mesh(teren(a, b, c, d, Y, bar, o.krok ?? 3), mat);
      m.castShadow = m.receiveShadow = true;
      G.add(m);
    }
    return Y;
  };
  const zem = [lin(K.zem[0]), lin(K.zem[1]), lin(K.zem[2]), lin(K.zem[3])],
    trava = (t: number) =>
      zem[0]
        .clone()
        .lerp(zem[3], SEZ.obd === 2 ? 0.8 : SEZ.obd === 1 ? 0.45 : 0)
        .lerp(zem[1], t);
  const udelej: Record<Obzor, (hl: boolean) => void> = {
    tajga(hl) {
      sada('smrk', hl ? 560 : 260);
      sada('pahyl', 40, { do: 30 });
      sada('briza', hl ? 60 : 30);
    },
    brizy(hl) {
      sada('briza', hl ? 420 : 200);
      sada('smrk', 60, { od: 8 });
      sada('trava', 260, { do: 26 });
    },
    les(hl) {
      sada('borovice', hl ? 330 : 150);
      sada('briza', 110);
      sada('smrk', 90, { od: 6 });
    },
    step(hl) {
      const Y = kopce(
        (x, z, v) => n(x * 0.02, z * 0.02) * 4.4 * clamp(v / 26, 0, 1),
        (x, y, z) => trava(n(x * 0.12, z * 0.12) * 0.9),
        { snih: 0.9, krok: 4 }
      );
      sada('trava', hl ? 950 : 500, { y: Y, m: [0.8, 1.9], do: 40 });
      sada('kamen', 26, { y: Y, m: [0.5, 1.3] });
      if (s.kraj !== 'kazach') sada('topol', 50, { y: Y, od: 6, hust: 0.52 });
    },
    pole() {
      const pruh = lin('#8a7440'),
        orba = lin('#3a2d20');
      kopce(
        (x, z, v) => n(x * 0.015, z * 0.015) * 1.6 * clamp(v / 22, 0, 1),
        (x, _y, z) => {
          const k = Math.floor(x / 34) + Math.floor(z / 26);
          const p = (Math.sin((k % 2 ? x : z) * 2.1) + 1) / 2;
          return (k % 3 === 0 ? orba.clone().lerp(zem[2], p) : k % 3 === 1 ? pruh.clone().lerp(zem[1], p) : trava(p * 0.7)).multiplyScalar(
            0.92 + 0.16 * n(x * 0.3, z * 0.3)
          );
        },
        { snih: 0.85, krok: 2.4 }
      );
      sada('balik', 34, { od: 7 });
      sada('topol', 90, { od: 3, do: 34, hust: 0.5 });
      sada('trava', 300, { do: 24 });
    },
    poust(hl) {
      const a = lin('#a98a58'),
        b = lin('#c8aa74'),
        Y = kopce(
          (x, z, v) => {
            const q = n(x * 0.018 + 3, z * 0.03),
              w = Math.abs(Math.sin(x * 0.055 + z * 0.09 + q * 5));
            return (Math.pow(1 - w, 1.6) * 3.6 + q * 3) * clamp((v - 1) / 20, 0, 1) * (x > s.w || z > s.h ? 0.45 : 1);
          },
          (x, y, z, sk) =>
            a
              .clone()
              .lerp(b, clamp(y / 5 + 0.3 - sk * 0.5, 0, 1))
              .multiplyScalar(0.92 + 0.14 * n(x * 0.4, z * 0.4)),
          { snih: 0.5, krok: 2.6 }
        );
      sada('saxaul', hl ? 110 : 60, { y: Y });
      sada('trava', 160, { y: Y, do: 24 });
      sada('kamen', 30, { y: Y, m: [0.4, 1.1] });
    },
    hory(hl) {
      const sk = lin(s.kraj === 'kavkaz' ? '#776a5c' : s.kraj === 'asie' ? '#94806a' : '#66645f'),
        sk2 = lin(s.kraj === 'kavkaz' ? '#58483c' : '#4a4845'),
        Y = kopce(
          (x, z, v) => {
            const q = n(x * 0.022, z * 0.022),
              h = Math.pow(1 - Math.abs(n(x * 0.03 + 7, z * 0.03) * 2 - 1), 1.7);
            return clamp((v - 3) / 46, 0, 1.25) ** 1.25 * (hl ? 46 : 26) * (0.35 + 0.75 * h) + q * 2.4 * clamp(v / 12, 0, 1);
          },
          (x, y, z, s2) => {
            const t = clamp((s2 - 0.45) * 1.8, 0, 1);
            return trava(n(x * 0.1, z * 0.1)).lerp(sk.clone().lerp(sk2, n(x * 0.25, y * 0.4)), Math.max(t, clamp((y - 16) / 12, 0, 1)));
          },
          { sz: true, snih: 1 }
        );
      const st = s.kraj === 'kavkaz' ? 'cypris' : s.kraj === 'asie' ? 'saxaul' : 'smrk';
      sada(st, 240, { y: (x, z) => (x < 0 || z < 0 ? Y(x, z) : 0), do: 36, hust: 0.42 });
      sada('kamen', 70, { y: (x, z) => (x < 0 || z < 0 ? Y(x, z) : 0), m: [0.6, 2.1], do: 40 });
      sada('trava', 220, { kde: 'JV', do: 26 });
    },
    tundra(hl) {
      const Y = kopce(
        (x, z, v) => (n(x * 0.03, z * 0.03) * 3 + n(x * 0.11, z * 0.11) * 0.9) * clamp(v / 16, 0, 1),
        (x, _y, z) => trava(n(x * 0.16, z * 0.16)),
        { snih: 1, krok: 3 }
      );
      sada('smrcek', hl ? 170 : 90, { y: Y, m: [0.6, 1.3], hust: 0.45 });
      sada('kamen', 80, { y: Y, m: [0.4, 1.5] });
      sada('trava', 320, { y: Y, do: 30 });
    },
    bazina(hl) {
      sada('pahyl', hl ? 150 : 70, { hust: 0.4 });
      sada('rakosi', 260, { do: 34, m: [0.8, 1.4] });
      sada('trava', 420, { do: 34 });
      sada('smrcek', 130, { od: 5 });
      // tůně: černé, v mrazu zamrzlé
      const g = new GB(s.seed ^ 3);
      for (let i = 0; i < 34; i++) {
        const x = r.f(-40, s.w + 40),
          z = r.f(-40, s.h + 40),
          v = Math.max(-x, x - s.w, -z, z - s.h);
        if (v < 4 || cesta(s, x, z, 6)) continue;
        g.at(
          x,
          0.03,
          z,
          g => {
            g.s(1, 1, r.f(0.5, 0.9));
            g.cyl(r.f(2, 5), r.f(2, 5), 0.02, SEZ.led ? '#7f97a5' : '#14201f', { seg: 14, e: -0.85 });
          },
          r.f(0, 3)
        );
      }
      const m = new THREE.Mesh(g.build(), wmat({ snow: SEZ.snih * 0.35, mask: false, grunge: 0.3 }));
      m.receiveShadow = true;
      G.add(m);
    },
    mesto() {
      G.add(predmesti(s, r));
      sada(SEZ.obd === 0 || s.kraj === 'sever' ? 'smrk' : 'briza', 90, { kde: 'JV' });
      sada('topol', 60, { do: 30 });
      sada('trava', 200, { do: 24 });
    }
  };
  udelej[O[0]](true);
  if (O[1] && O[1] !== O[0] && !(O[0] === 'step' && O[1] === 'pole') && !(O[0] === 'pole' && O[1] === 'step')) {
    // druhý obzor jen porostem, aby se kopce nepotkaly
    const t = O[1];
    if (t === 'hory' && O[0] !== 'poust') sada('kamen', 40, { m: [0.6, 1.8] });
    else if (t === 'tajga') sada('smrk', 200, { od: 8 });
    else if (t === 'les') sada('borovice', 120, { od: 4 });
    else if (t === 'bazina') sada('rakosi', 120, { do: 26 });
  }
  return G;
}
const hashS = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) >>> 0;
