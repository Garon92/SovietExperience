// POZOR, PROZRAZUJE: co je vidět z vrcholu vysílače.
// Pohled z věže na celou zemi: tma až k obzoru a v ní města, kterým hráč vrátil světlo. Každé je tam, kde na mapě opravdu leží.
import * as THREE from 'three';
import type { Game } from '../game/game';
import type { Lamp } from '../render/engine';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { S, pocasi, sviti } from '../core/state';
import { clamp, hash, rng } from '../core/rng';
import { audio } from '../audio/audio';
import { CITIES, MESTO } from '../data/cities';
import { opraveno } from '../game/doprava';
import { nos } from './dominanty';
import { sum2 } from './obzor';
import { SEZ } from './sezona';
import { STAV } from './stavebnice';
import type { VolbyPohledu, Zaber } from './oci';
import { naladaOci } from './pohled-ven';
import { hladce, hladceji, hlava, kus, TAU, V3, zareTex } from './pohled-ramy';

const VYS = 96;
/** Kilometry na mapě → metry na jevišti: blízká města pod námi, daleká až u obzoru. */
const daleko = (km: number) => 560 + 4300 * (1 - Math.exp(-km / 1100));
/** Body, které se postupně rozsvěcejí: [x, y, z, velikost, kdy (0–1), barva]. */
interface Bod {
  p: V3;
  r: number;
  kdy: number;
  c: THREE.Color;
}
function body(L: Bod[], mekke: boolean): THREE.Points {
  const g = new THREE.BufferGeometry(),
    P = new Float32Array(L.length * 3),
    A = new Float32Array(L.length * 3),
    C = new Float32Array(L.length * 3);
  L.forEach((q, i) => {
    P.set(q.p, i * 3);
    A.set([q.r, q.kdy, (i * 0.618) % 1], i * 3);
    C.set([q.c.r, q.c.g, q.c.b], i * 3);
  });
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('a', new THREE.BufferAttribute(A, 3));
  g.setAttribute('c', new THREE.BufferAttribute(C, 3));
  const m = new THREE.ShaderMaterial({
    uniforms: { uP: { value: 0 }, uT: { value: 0 }, uH: { value: 900 }, t: { value: zareTex() } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 a; attribute vec3 c; uniform float uP,uT,uH; varying vec3 vC;
      void main(){ vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q;
        float o=smoothstep(a.y,a.y+.012,uP), blik=1.+1.8*o*exp(-max(0.,uP-a.y)*34.), chve=1.+.13*sin(uT*(2.+a.z*3.)+a.z*40.);
        vC=c*o*blik*chve;
        gl_PointSize=${mekke ? 'clamp(a.x*uH/max(1.,-q.z),2.,420.)' : 'clamp(a.x*uH/max(1.,-q.z),1.7,7.)*(uH/900.)'}*mix(.6,1.,o); if(o<.001) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `uniform sampler2D t; varying vec3 vC; void main(){ vec2 d=gl_PointCoord-.5; float r=length(d)*2.;
      float k=${mekke ? 'texture2D(t,gl_PointCoord).a' : '1.-smoothstep(.25,1.,r)'}; gl_FragColor=vec4(vC*k,1.); }`
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  p.renderOrder = 5;
  return p;
}

export function vez(G: Game, o: VolbyPohledu): Zaber | null {
  const tady = MESTO[S.city];
  if (!tady) return null;
  const e = G.e,
    J = new THREE.Group(),
    seed = hash('vez' + S.city) >>> 0,
    r = rng(seed),
    n = sum2(seed),
    K = STAV[tady.kraj] || STAV.stred,
    cos = Math.cos((tady.lat * Math.PI) / 180),
    // ——— města: směr a vzdálenost podle mapy, sever je −Z ———
    M = CITIES.filter(c => c.id !== tady.id)
      .map(c => {
        let dl = c.lon - tady.lon;
        if (dl > 180) dl -= 360;
        if (dl < -180) dl += 360;
        const dx = dl * cos * 111,
          dz = -(c.lat - tady.lat) * 111,
          km = Math.hypot(dx, dz) || 1,
          R = daleko(km);
        return { c, km, x: (dx / km) * R, z: (dz / km) * R, R, sv: sviti(c.id) };
      })
      .sort((a, b) => a.km - b.km),
    SV = M.filter(q => q.sv);
  // kam se dívat: tam, kde svítí nejvíc měst
  let sx = 0,
    sz = 0;
  for (const q of SV) {
    const v = (3 + Math.sqrt(q.c.n)) / (400 + q.R);
    sx += (q.x / q.R) * v;
    sz += (q.z / q.R) * v;
  }
  const smer = o.ry ?? (SV.length ? Math.atan2(sx, sz) : 2.6),
    OTOC = 0.62;
  // ——— země ———
  const les = (x: number, z: number) => n(x * 0.0021 + 3, z * 0.0021) * 0.72 + n(x * 0.011, z * 0.011) * 0.28,
    reka = (x: number, z: number) => Math.abs(n(x * 0.00062 + 11, z * 0.00062 + 4) - 0.5),
    hory = K.obzor[0] === 'hory',
    Y = (x: number, z: number) => {
      const d = Math.hypot(x, z);
      return (
        (n(x * 0.0016, z * 0.0016) - 0.5) * 60 * hladce(260, 1500, d) +
        (hory ? Math.pow(n(x * 0.0011 + 5, z * 0.0011), 2) * 420 * hladce(1600, 3600, d) : 0) -
        hladce(0.03, 0.006, reka(x, z)) * 7
      );
    },
    RAD = [
      0, 24, 50, 80, 112, 150, 195, 245, 300, 365, 440, 525, 620, 730, 860, 1010, 1190, 1400, 1650, 1940, 2280, 2680, 3150, 3700, 4350, 5100, 6200
    ],
    N = [72, 110, 150][e.q] ?? 110,
    pos: number[] = [],
    bar: number[] = [],
    emi: number[] = [],
    ix: number[] = [],
    snih = SEZ.snih,
    cS = new THREE.Color(K.zem[0]).lerp(new THREE.Color('#8795a6'), 0.2 + 0.7 * snih),
    cL = new THREE.Color('#1d2a26').lerp(new THREE.Color(K.zem[1]), hory || ['step', 'poust'].includes(K.obzor[0]) ? 0.6 : 0.12),
    cR = new THREE.Color('#41566a'),
    c = new THREE.Color();
  RAD.forEach((R, i) => {
    for (let j = 0; j < N; j++) {
      const a = (j / N) * TAU,
        x = Math.sin(a) * R,
        z = Math.cos(a) * R,
        l = hladce(0.5, 0.62, les(x, z)) * hladce(150, 420, R);
      pos.push(x, Y(x, z), z);
      c.copy(cS)
        .multiplyScalar(0.82 + 0.3 * n(x * 0.02, z * 0.02))
        .lerp(cL, l * 0.9)
        .lerp(cR, hladce(0.016, 0.008, reka(x, z)) * hladce(200, 500, R));
      bar.push(c.r, c.g, c.b);
      emi.push(0);
      if (i && i < RAD.length) {
        const p = (i - 1) * N + j,
          q = (i - 1) * N + ((j + 1) % N),
          s = i * N + j,
          t = i * N + ((j + 1) % N);
        ix.push(p, s, t, p, t, q);
      }
    }
  });
  const zg = new THREE.BufferGeometry();
  zg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  zg.setAttribute('color', new THREE.Float32BufferAttribute(bar, 3));
  zg.setAttribute('emi', new THREE.Float32BufferAttribute(emi, 1));
  zg.setIndex(ix);
  zg.computeVertexNormals();
  const zem = new THREE.Mesh(zg, wmat({ snow: snih * 0.25, mask: false, grunge: 0.2, double: true }));
  zem.frustumCulled = false;
  zem.receiveShadow = false;
  J.add(zem);
  /** Výška země tak, jak se opravdu kreslí: mezi kruhy je rovná, a světla by se do ní jinak zabořila. */
  const YM = (x: number, z: number) => {
    const R = Math.min(Math.hypot(x, z), RAD[RAD.length - 1] - 1),
      a = ((((Math.atan2(x, z) / TAU) % 1) + 1) % 1) * N,
      j = Math.floor(a),
      u = a - j;
    let i = 0;
    while (RAD[i + 1] < R) i++;
    const v = (R - RAD[i]) / (RAD[i + 1] - RAD[i]),
      H = (q: number, w: number) => pos[(q * N + (w % N)) * 3 + 1];
    return (H(i, j) * (1 - u) + H(i, j + 1) * u) * (1 - v) + (H(i + 1, j) * (1 - u) + H(i + 1, j + 1) * u) * v;
  };
  // ——— les: kužely v hájích, dál už jen tmavá země ———
  {
    const k = new GB(3);
    if (['step', 'poust', 'tundra'].includes(K.obzor[0])) k.at(0, 0, 0, g => g.sph(1.6, '#3c4238', { seg: 5, j: 0.2 }));
    else
      for (let i = 0; i < 3; i++)
        k.at(0, 0.8 + i * 2.1, 0, g => g.cyl(0.05, 2.0 - i * 0.55, 3.2, ['#22312c', '#27382f', '#2c3f35'][i], { seg: 6, j: 0.1 }));
    const L: THREE.Matrix4[] = [],
      p = new THREE.Vector3(),
      q = new THREE.Quaternion(),
      s = new THREE.Vector3(),
      chce = [700, 2200, 4200][e.q] ?? 2200,
      // kolem věže stojí město, les začíná až za ním
      kraj = Math.max(G.city.w, G.city.h) * 0.62;
    for (let t = 0; t < chce * 7 && L.length < chce; t++) {
      const a = r() * TAU,
        R = kraj + 1500 * r() ** 1.25,
        x = Math.sin(a) * R,
        z = Math.cos(a) * R;
      if (les(x, z) < 0.53 + r.f(-0.05, 0.05) || reka(x, z) < 0.02) continue;
      const m = r.f(0.8, 1.7);
      L.push(new THREE.Matrix4().compose(p.set(x, YM(x, z) - 0.3, z), q, s.set(m, m * r.f(0.9, 1.4), m)));
    }
    const im = new THREE.InstancedMesh(k.build(), wmat({ snow: snih * 0.8, mask: false, grunge: 0.2 }), L.length);
    L.forEach((m, i) => im.setMatrixAt(i, m));
    im.frustumCulled = false;
    J.add(im);
  }
  const jantar = (t: number) => new THREE.Color(1, 0.5 + t * 0.16, 0.16 + t * 0.2),
    male: Bod[] = [],
    velke: Bod[] = [];
  // ——— město pod věží: jeho skutečné domy, shora jen střechy a okna ———
  {
    const me = G.me!,
      X0 = o.x ?? me.x,
      Z0 = o.z ?? me.z,
      doma = sviti(tady.id),
      g = new GB(seed & 511);
    for (const b of G.city.blds) {
      const w = b.dir ? b.D : b.L,
        h = b.dir ? b.L : b.D,
        x = b.x + w / 2 - X0,
        z = b.z + h / 2 - Z0,
        v = b.floors * 2.8 + 1;
      // na domě, na kterém věž stojí, nic nečouhá
      if (Math.abs(x) < w / 2 + 4 && Math.abs(z) < h / 2 + 4) continue;
      g.at(x, 0, z, g => g.box(w, v, h, '#4b4a48', { j: 0.1, top: '#7d8894' }));
      const kolik = Math.round((w + h) * b.floors * (doma ? 0.075 : 0.012));
      for (let i = 0; i < kolik; i++) {
        const s = r.int(0, 3),
          u = r.f(-0.46, 0.46),
          y = 1.6 + r.int(0, Math.max(0, b.floors - 1)) * 2.8,
          px = x + (s < 2 ? u * w : s === 2 ? -w / 2 - 0.3 : w / 2 + 0.3),
          pz = z + (s < 2 ? (s ? h / 2 + 0.3 : -h / 2 - 0.3) : u * h);
        male.push({ p: [px, y, pz], r: 0.9, kdy: -1, c: jantar(r()).multiplyScalar(1.7) });
      }
    }
    if (doma)
      for (const l of G.city.lamps.slice(0, 90)) {
        const p: V3 = [l.x - X0, 4.5, l.z - Z0];
        male.push({ p, r: 1.3, kdy: -1, c: jantar(0.6).multiplyScalar(2.6) });
        velke.push({ p: [p[0], 1.5, p[2]], r: 17, kdy: -1, c: jantar(0.2).multiplyScalar(0.2) });
      }
    J.add(kus(g, { snih: snih * 0.95 }));
  }
  // ——— ostatní města: jedno po druhém od nejbližšího ———
  SV.forEach((q, i) => {
    const kdy = 0.14 + 0.58 * (SV.length > 1 ? (i / (SV.length - 1)) ** 0.8 : 0.3),
      k = Math.round(clamp(9 + q.c.n * 0.9, 10, 54)),
      R = (10 + 6 * Math.sqrt(q.c.n)) * (0.6 + q.R / 1500),
      y = YM(q.x, q.z) + q.R * 0.004;
    for (let j = 0; j < k; j++) {
      const a = r() * TAU,
        d = Math.sqrt(r()) * R;
      male.push({
        p: [q.x + Math.cos(a) * d, Math.max(y, YM(q.x + Math.cos(a) * d, q.z + Math.sin(a) * d) + q.R * 0.003) + r.f(2, 9), q.z + Math.sin(a) * d],
        r: 2.4 + q.R / 560,
        kdy: kdy + r() * 0.02,
        c: jantar(r()).multiplyScalar(r.f(1.6, 3.4) * (1 + q.R / 4200))
      });
    }
    velke.push({ p: [q.x, y + R * 0.18, q.z], r: R * 2.5, kdy, c: jantar(0.1).multiplyScalar(0.2 + q.R / 26000) });
  });
  const bM = body(male, false),
    bV = body(velke, true);
  J.add(bV, bM);
  // vlak mezi dvěma rozsvícenými městy: řádka okének, která se sune tmou
  const spoje = SV.slice(0, 40).flatMap((a, i) => SV.slice(i + 1, 40).filter(b => opraveno(a.c.id, b.c.id)).map(b => [a, b] as const)), // prettier-ignore
    vl = spoje.length
      ? body(
          Array.from({ length: 7 }, (_, i) => ({ p: [i, 0, 0] as V3, r: i ? 3.4 : 5, kdy: -1, c: jantar(i ? 0.3 : 1).multiplyScalar(i ? 0.8 : 2) })),
          false
        )
      : null;
  if (vl) J.add(vl);
  // ——— plošina: zábradlí dokola, červené světlo a námraza ———
  const g = new GB(9),
    R = 1.55,
    HR: V3 = [0, VYS - 1.62, 0],
    ZEL = '#6b3a30',
    BIL = '#8f8d86',
    U = 10,
    roh = (i: number, y: number, rr = R): V3 => [Math.sin(((i + 0.5) / U) * TAU) * rr, HR[1] + y, Math.cos(((i + 0.5) / U) * TAU) * rr];
  for (let i = 0; i < U; i++) {
    nos(g, roh(i, 0), roh(i, 1.14), 0.05, 0.05, i % 2 ? ZEL : BIL);
    for (const [y, t] of [[1.12, 0.06], [0.62, 0.035], [0.14, 0.035]]) nos(g, roh(i, y), roh(i + 1, y), t, t, i % 2 ? ZEL : BIL, { cap: false }); // prettier-ignore
    // rampouchy pod madlem
    if (snih > 0.3)
      for (let k = 0; k < 4; k++) {
        const u = (k + 0.3 + r() * 0.5) / 4,
          A = roh(i, 1.08),
          B = roh(i + 1, 1.08);
        g.at(A[0] + (B[0] - A[0]) * u, A[1] - 0.02, A[2] + (B[2] - A[2]) * u, g => {
          g.push().rx(Math.PI);
          g.cyl(0.002, 0.012, r.f(0.05, 0.19), '#a9c2d8', { seg: 5, e: -0.7, ao: 0 });
          g.pop();
        });
      }
  }
  g.at(0, HR[1] - 0.06, 0, g => g.cyl(R + 0.1, R + 0.1, 0.06, '#4a4640', { seg: U }));
  // stožár za zády pokračuje nahoru, z něj jdou táhla
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4,
      zp = smer + Math.PI;
    nos(g, [Math.sin(zp) * 1.1 + Math.sin(a) * 0.4, HR[1], Math.cos(zp) * 1.1 + Math.cos(a) * 0.4], [Math.sin(zp) * 1.1 + Math.sin(a) * 0.24, HR[1] + 9, Math.cos(zp) * 1.1 + Math.cos(a) * 0.24], 0.07, 0.07, ZEL); // prettier-ignore
  }
  for (const s of [-1, 1]) {
    const a = smer + s * 0.5;
    nos(g, [Math.sin(a) * 1.9, HR[1] - 0.6, Math.cos(a) * 1.9], [Math.sin(a) * 60, HR[1] - 92, Math.cos(a) * 60], 0.045, 0.045, '#3b3c3e', {
      cap: false
    });
  }
  // palčáky na madle
  for (const s of [-1, 1]) {
    const a = smer + s * 0.2;
    g.at(Math.sin(a) * (R - 0.05), HR[1] + 1.18, Math.cos(a) * (R - 0.05), g => g.s(1.2, 0.8, 1.2).sph(0.05, '#5b4a38', { seg: 9, j: 0.06 }));
    g.tube(
      [
        [Math.sin(a) * (R - 0.08), HR[1] + 1.19, Math.cos(a) * (R - 0.08)],
        [Math.sin(a) * (R - 0.3), HR[1] + 1.23, Math.cos(a) * (R - 0.3)],
        [Math.sin(a + s * 0.25) * (R - 0.75), HR[1] + 1.3, Math.cos(a + s * 0.25) * (R - 0.75)]
      ],
      0.055,
      '#4a4636',
      { seg: 8, j: 0.05 }
    );
  }
  J.add(kus(g, { snih: snih * 0.7, grunge: 0.6 }));
  // paprsek majáku: dlouhý kužel světla, který obchází krajinu
  const DL = 1700,
    pg = new THREE.CylinderGeometry(46, 0.5, DL, 40, 1, true).translate(0, DL / 2, 0).rotateX(Math.PI / 2),
    pm = new THREE.ShaderMaterial({
      uniforms: { uK: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec3 vN,vP; varying float vZ; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vP=q.xyz; vZ=position.z/${DL}.; gl_Position=projectionMatrix*q; }`,
      fragmentShader: `uniform float uK; varying vec3 vN,vP; varying float vZ; void main(){ float a=abs(dot(normalize(vN),normalize(vP))); gl_FragColor=vec4(vec3(1.,.72,.42)*pow(a,2.2)*pow(max(0.,1.-vZ),1.8)*smoothstep(0.,.012,vZ)*uK,1.); }`
    }),
    paprsek = new THREE.Mesh(pg, pm);
  paprsek.position.set(0, VYS + 7, 0);
  paprsek.rotation.order = 'YXZ';
  paprsek.frustumCulled = false;
  J.add(paprsek);
  const cerv: Lamp = { x: 0, y: VYS + 2.6, z: 0, color: 0xff3a1c, int: 0, dist: 7, prio: 200, quiet: true },
    m = naladaOci({ hazeA: 0.95, fog: 0, vol: 0.35, vig: 0.7 }, 1, 1);
  // v téhle výšce jsou vločky jen kolem hlavy, dál by zakryly kraj
  m.snow *= 0.28;
  m.expo = 1.75;
  m.sunI = 0.62;
  m.hemI = 0.42;
  const cvak = SV.slice(0, 9).map((_, i) => 0.14 + 0.58 * (SV.length > 1 ? (i / (SV.length - 1)) ** 0.8 : 0.3));
  let zni = -1;
  return {
    s: [11, 7.6],
    jeviste: J,
    nalada: m,
    lampy: [cerv],
    pred: 1.5,
    kus: 12,
    dolu: 1,
    kraj: [1.6, 1.3],
    tik(t, p) {
      const h = hlava(t, 0.8);
      if (zni < 0) {
        zni = 0;
        audio.sfx('wind', { vol: 0.6 });
      }
      while (zni < cvak.length && p > cvak[zni]) {
        audio.sfx('light_on', { vol: 0.22 - zni * 0.015, rate: 0.7 + zni * 0.06 });
        zni++;
      }
      for (const b of [bM, bV, ...(vl ? [vl] : [])]) {
        const u = (b.material as THREE.ShaderMaterial).uniforms;
        u.uP.value = p;
        u.uT.value = t;
        u.uH.value = (e.h * e.dpr) / (2 * Math.tan((52 * Math.PI) / 360));
      }
      if (vl) {
        const [a, b] = spoje[seed % spoje.length],
          A = vl.geometry.attributes.position as THREE.BufferAttribute,
          L = Math.hypot(b.x - a.x, b.z - a.z);
        for (let i = 0; i < 7; i++) {
          const u = clamp(0.32 + (t * 26 - i * (9 + L * 0.004)) / L, 0, 1),
            x = a.x + (b.x - a.x) * u,
            z = a.z + (b.z - a.z) * u;
          A.setXYZ(i, x, YM(x, z) + 6 + Math.hypot(x, z) * 0.004, z);
        }
        A.needsUpdate = true;
      }
      // světlo na špici tepe a maják nad hlavou obchází krajinu
      const tep = 0.5 + 0.5 * Math.sin(t * 2.6),
        aM = smer - 1.5 + t * 0.55,
        // když paprsek míjí oči, na okamžik oslní
        k = Math.max(0, Math.cos(aM - smer));
      paprsek.rotation.set(0.075, aM, 0);
      pm.uniforms.uK.value = 0.16 + 0.1 * k;
      cerv.int = 1.2 + 5 * tep ** 3;
      cerv.x = Math.sin(smer) * 0.5;
      cerv.z = Math.cos(smer) * 0.5;
      const a = smer - OTOC + 2 * OTOC * hladceji(0.06, 0.95, p) + h.lx * 0.03,
        // nejdřív dolů na vlastní město, pak nahoru k obzoru
        dolu = 0.66 * (1 - hladceji(0.03, 0.32, p)) + 0.055,
        // nejdřív se nakloní přes zábradlí
        nakl = 1.2 * (1 - hladceji(0.08, 0.36, p)) - 0.25,
        oko: V3 = [h.x * 0.6 + Math.sin(a) * nakl, VYS + h.y, h.x * 0.4 + Math.cos(a) * nakl];
      return {
        p: oko,
        l: [oko[0] + Math.sin(a) * 10, oko[1] - dolu * 10 + h.ly * 0.5, oko[2] + Math.cos(a) * 10],
        f: 52,
        roll: h.roll,
        near: 0.2,
        far: 7000,
        opar: 900,
        dal: 6200,
        vlocky: 0.8,
        box: 30,
        hvezdy: 1 - Math.min(1, pocasi().sila * (pocasi().druh ? 0.9 : 0)),
        den: 0,
        svit: [Math.sin(smer + 0.5) * 0.9, 0.42, Math.cos(smer + 0.5) * 0.9]
      };
    }
  };
}
