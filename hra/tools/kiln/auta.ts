// Pec na obrázky vozidel do garáže. Spouští ji tools/kiln/auta.mjs (řízený Chrome); stránka sama jen vystaví window.K.
// Bere hotové herní modely z src/world/auta3d.ts, rozdělí je podle látky (lak, sklo, kov, guma, dřevo, plachta, světla)
// a vypálí je stejnou pecí jako předměty. Dlaždice 320×200 je střední výřez čtverce 320×320.
import * as THREE from 'three';
import { Kiln, type View } from './items/pt';
import { M, type Mt } from './items/mat';
import { GB } from '../../src/render/geo';
import { hash, rng } from '../../src/core/rng';
import { AUTA } from '../../src/data/auta';
import { AUTA3D, type AutoOpt } from '../../src/world/auta3d';

const W = 320,
  H = 200,
  /** největší rozměr vozidla v dlaždici */ SIR = 304,
  VYS = 182,
  SEED = 3;
/** Odkud se na vozidlo dívat: az = natočení (víc = víc zepředu), el = výška pohledu; „id vrak“ = jiný pohled na vrak. */
const POHLED: Record<string, View> = {
  kolo: { az: 27, el: 12 },
  'kolo vrak': { az: 14, el: 40 },
  sane: { az: 36, el: 21 },
  ural: { az: 36, el: 19 },
  ziguli: { az: 36, el: 18 },
  uaz: { az: 36, el: 16 },
  zil: { az: 36, el: 17 },
  kamaz: { az: 37, el: 18 },
  drezina: { az: 38, el: 20 },
  motorova: { az: 38, el: 18 },
  parni: { az: 44, el: 20 },
  vlak: { az: 44, el: 20 },
  obrneny: { az: 45, el: 20 },
  lod: { az: 35, el: 18 },
  an2: { az: 41, el: 21 }
};
const LATKY: Record<string, Mt> = {
  lak: {
    r: 0.5,
    coat: 0.3,
    coatR: 0.26,
    va: 0.32,
    w: 0.3,
    wc: '#8d8a82',
    wr: 0.45,
    wm: 0.6,
    d: 0.45,
    ru: 0.08,
    sc: 0.3,
    b: 1,
    bs: 9,
    ba: 0.1,
    b2: 1,
    bs2: 70,
    ba2: 0.05
  },
  lesk: { r: 0.36, coat: 0.5, coatR: 0.16, va: 0.3, d: 0.4, b: 1, bs: 9, ba: 0.08 },
  sklo: { r: 0.08, coat: 1, coatR: 0.05, va: 0.12, d: 0.2 },
  kov: { r: 0.4, m: 0.75, va: 0.3, d: 0.45, sc: 0.3, b: 1, bs: 30, ba: 0.06 },
  guma: { r: 0.7, va: 0.3, d: 0.5, b: 1, bs: 60, ba: 0.08 },
  drevo: { r: 0.7, va: 0.4, d: 0.5, b: 4, bs: 26, ba: 0.16, sc: 0.2 },
  plachta: { r: 0.95, va: 0.4, d: 0.5, b: 3, bs: 70, ba: 0.25, sh: 0.1, shc: '#c9c2a4' }
};
/** Látka podle „emi“ vrcholu: světlo, sklo, kov a nepatrné značky gumy, dřeva a plachty (viz začátek auta3d.ts). */
const latka = (e: number) =>
  e > 0
    ? 'svit' + Math.round(e * 20)
    : e <= -0.6
      ? 'sklo'
      : e <= -0.15
        ? 'kov'
        : e <= -0.03
          ? 'lesk'
          : e < -0.005
            ? 'plachta'
            : e < -0.003
              ? 'drevo'
              : e < -0.001
                ? 'guma'
                : 'lak';

function model(k: string, o: AutoOpt) {
  const g = new GB(1),
    id = (SEED ^ hash(k)) >>> 0;
  g.r = rng(id);
  AUTA3D[k](g, rng(id + 1), o);
  const koule = new Map<string, { p: number[]; n: number[]; c: number[]; e: number }>(),
    svetla: { p: THREE.Vector3; n: THREE.Vector3; a: number }[] = [];
  for (let i = 0; i < g.emi.length; i += 3) {
    const e = g.emi[i],
      l = latka(e);
    let q = koule.get(l);
    if (!q) koule.set(l, (q = { p: [], n: [], c: [], e }));
    for (let j = i * 3; j < i * 3 + 9; j++) {
      q.p.push(g.pos[j]);
      q.n.push(g.nor[j]);
    }
    for (let v = i; v < i + 3; v++) {
      const [R, G, B] = [g.col[v * 3], g.col[v * 3 + 1], g.col[v * 3 + 2]],
        s = 0.2126 * R + 0.7152 * G + 0.0722 * B,
        z = e > 0 ? 1 : 1.28;
      // herní barvy jsou lineární a tlumené (hra je ještě sytí), pec čeká skoro sRGB
      for (const w of [R, G, B]) q.c.push(Math.max(0, Math.min(1, (s + (w - s) * 1.12) * z)) ** (1 / 2.2));
    }
    if (e >= 4.2) {
      // jen reflektory a lucerna svítí takhle silně (okna a koncovky ne): střed, směr a velikost kvůli záři
      const [a, b, c] = [0, 3, 6].map(d => new THREE.Vector3(g.pos[i * 3 + d], g.pos[i * 3 + d + 1], g.pos[i * 3 + d + 2])),
        m = a.clone().add(b).add(c).divideScalar(3),
        n = b.clone().sub(a).cross(c.clone().sub(a)),
        pl = n.length() / 2,
        s = svetla.find(s => s.p.distanceTo(m) < 0.3);
      if (s) (s.p.lerp(m, pl / (s.a + pl)), (s.a += pl));
      else svetla.push({ p: m, n: n.normalize(), a: pl });
    }
  }
  const root = new THREE.Group();
  for (const [l, q] of koule) {
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3));
    b.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3));
    b.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3));
    const m: Mt = l.startsWith('svit') ? { c: '#201812', e: '#ffffff', ei: q.e * 2.2, r: 0.6, va: 0, d: 0 } : { ...LATKY[l], c: '#ffffff' };
    root.add(new THREE.Mesh(b, M(m)));
  }
  return { root, tris: g.tris, svetla };
}

/** Promítání stejné jako v peci (items/pt.ts): vrátí bod na čtverci v násobcích ohniska a obrys modelu. */
function promitani(root: THREE.Group, v: View) {
  const D = Math.PI / 180,
    bb = new THREE.Box3().setFromObject(root),
    d = bb.getSize(new THREE.Vector3()),
    k = 2 / Math.max(d.x, d.y, d.z),
    n = (p: THREE.Vector3) => new THREE.Vector3((p.x - (bb.min.x + bb.max.x) / 2) * k, (p.y - bb.min.y) * k, (p.z - (bb.min.z + bb.max.z) / 2) * k),
    ce = new THREE.Vector3(0, (d.y * k) / 2, 0),
    az = (v.az ?? 28) * D,
    el = (v.el ?? 26) * D,
    smer = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)),
    cam = new THREE.PerspectiveCamera();
  cam.position
    .copy(smer)
    .multiplyScalar(1.55 / Math.tan(((v.fov ?? 17) * D) / 2))
    .add(ce);
  cam.lookAt(ce);
  cam.updateMatrixWorld(true);
  const inv = cam.matrixWorld.clone().invert(),
    bod = (p: THREE.Vector3): [number, number] => {
      const q = n(p).applyMatrix4(inv);
      return [q.x / -q.z, q.y / -q.z];
    };
  let [x0, x1, y0, y1] = [1e9, -1e9, 1e9, -1e9];
  const p = new THREE.Vector3();
  root.traverse(m => {
    const a = (m as THREE.Mesh).geometry?.attributes.position;
    if (a)
      for (let i = 0; i < a.count; i++) {
        const [x, y] = bod(p.fromBufferAttribute(a as THREE.BufferAttribute, i));
        ((x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y)));
      }
  });
  return { bod, smer, k, x0, x1, y0, y1 };
}

/**
 * Uklidí průhlednost: zrno ve stínu na zemi rozostří, nejslabší závoj zahodí, u okraje dlaždice stín
 * plynule zmizí a krytí se zaokrouhlí na pár desítek stupňů. Oko to nepozná, ale soubor je o třetinu menší.
 */
function stin(d: ImageData) {
  const { width: w, height: h, data: D } = d,
    je = new Uint8Array(w * h);
  let A = new Float32Array(w * h);
  // čistý stín má z pece přesně tuhle barvu; tmavé dráty a tyčky se jí jen podobají
  for (let i = 0; i < w * h; i++) {
    const a = (A[i] = D[i * 4 + 3]);
    je[i] = a < 8 || (Math.abs(D[i * 4] - 14) < 2 && Math.abs(D[i * 4 + 1] - 10) < 2 && Math.abs(D[i * 4 + 2] - 7) < 2) ? 1 : 0;
  }
  // zmenšování obrázku u ostrých hran stín trochu podstřelí a zabarví: tmavý bod, který nekryje víc než stín kolem, je taky stín (drát kryje víc)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (je[i] || D[i * 4] > 34 || D[i * 4 + 1] > 30 || D[i * 4 + 2] > 28) continue;
      let m = -1;
      for (let b = Math.max(0, y - 2); b <= Math.min(h - 1, y + 2); b++)
        for (let a = Math.max(0, x - 2); a <= Math.min(w - 1, x + 2); a++) if (je[b * w + a] === 1) m = Math.max(m, A[b * w + a]);
      if (A[i] <= m + 3) je[i] = 2;
    }
  const R = 3;
  for (let k = 0; k < 4; k++) {
    const B = Float32Array.from(A);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!je[i]) continue;
        let s = 0,
          n = 0;
        for (let b = Math.max(0, y - R); b <= Math.min(h - 1, y + R); b++)
          for (let a = Math.max(0, x - R); a <= Math.min(w - 1, x + R); a++) {
            const j = b * w + a;
            if (!je[j]) continue;
            const r = A[j] - A[i],
              q = Math.exp((-r * r) / 6000 - ((a - x) ** 2 + (b - y) ** 2) / 7);
            s += A[j] * q;
            n += q;
          }
        B[i] = s / n;
      }
    A = B;
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (je[i]) {
        const e = Math.min(1, Math.min(x, w - 1 - x, y, h - 1 - y) / 26),
          a = ((1.12 * A[i] * A[i]) / (A[i] + 28)) * e * e * (3 - 2 * e);
        // čistá černá: plátno barvu u slabého krytí zaokrouhluje, jiný odstín by zrnil
        D[i * 4] = D[i * 4 + 1] = D[i * 4 + 2] = 0;
        D[i * 4 + 3] = Math.round(a / 5) * 5;
      } else {
        // slabé krytí jemněji, ať se tenké dráty nerozpadnou na čárky
        const k = A[i] < 90 ? 6 : 15;
        D[i * 4 + 3] = Math.min(255, Math.round(A[i] / k) * k);
      }
    }
}

let kiln: Kiln;
/** Vypálí jedno vozidlo a uloží dlaždici: vrak = dolní řada atlasu. */
async function fire(k: string, vrak: boolean, o: { spp?: number; big?: boolean; view?: View } = {}) {
  kiln ??= new Kiln(W, 4);
  const m = model(k, vrak ? { on: false, st: 12, nak: 0, up: [], vrak: true } : { on: true, st: 90, nak: 0.6, up: [] }),
    v: View = { ...((vrak && POHLED[k + ' vrak']) || POHLED[k]), dx: 0, dy: 0, ...o.view },
    P = promitani(m.root, v),
    sir = P.x1 - P.x0,
    vys = P.y1 - P.y0,
    max = Math.max(sir, vys);
  v.fill = Math.min((SIR / W) * (max / sir), (VYS / W) * (max / vys));
  const r = kiln.render(m.root, v, o.spp ?? 24, o.big),
    c = document.createElement('canvas'),
    x = c.getContext('2d', { willReadFrequently: true })!,
    pul = max / 2 / v.fill,
    Y0 = (W - H) / 2;
  c.width = W;
  c.height = H;
  const d = new ImageData(r.cell.data.slice(Y0 * W * 4, (Y0 + H) * W * 4), W, H);
  stin(d);
  x.putImageData(d, 0, 0);
  // záře rozsvícených reflektorů: měkké teplé kolo přes hranu vozidla
  if (!vrak)
    for (const s of m.svetla) {
      const ven = s.n.dot(P.smer);
      if (ven < 0.05) continue;
      const [a, b] = P.bod(s.p),
        X = ((a - (P.x0 + P.x1) / 2) / pul / 2 + 0.5) * W,
        Y = (0.5 - (b - (P.y0 + P.y1) / 2) / pul / 2) * W - Y0,
        R = Math.max(9, Math.min(26, (Math.sqrt(s.a) * P.k * W * 1.9) / pul / 24 + 9)) * (0.75 + 0.5 * ven),
        g = x.createRadialGradient(X, Y, 0, X, Y, R);
      for (const [t, al] of [
        [0, 0.85],
        [0.16, 0.55],
        [0.4, 0.2],
        [0.7, 0.06],
        [1, 0]
      ])
        g.addColorStop(t, `rgba(255,${Math.round(236 - 40 * t)},${Math.round(190 - 90 * t)},${al})`);
      x.fillStyle = g;
      x.fillRect(X - R, Y - R, 2 * R, 2 * R);
    }
  // posledních 8 bodů u okraje dlaždice: záře se nesmí uříznout
  const o8 = x.getImageData(0, 0, W, H);
  for (let y = 0; y < H; y++)
    for (let i = 0; i < W; i++) {
      const e = Math.min(i, W - 1 - i, y, H - 1 - y) / 8;
      if (e < 1) o8.data[(y * W + i) * 4 + 3] *= e * e * (3 - 2 * e);
    }
  x.putImageData(o8, 0, 0);
  const ulozit = (p: string, q: HTMLCanvasElement) =>
    new Promise<Response>(ok => q.toBlob(b => ok(fetch('/save?path=' + p, { method: 'POST', body: b! })), 'image/png'));
  await ulozit(`.tmp/auta3d/dlazdice/${k}${vrak ? '_vrak' : ''}.png`, c);
  if (r.big) {
    const q = document.createElement('canvas');
    q.width = r.big.width;
    q.height = r.big.height;
    q.getContext('2d')!.putImageData(r.big, 0, 0);
    await ulozit(`.tmp/auta3d/dlazdice/${k}${vrak ? '_vrak' : ''}_velka.png`, q);
  }
  return `${k}${vrak ? ' vrak' : ''}: ${m.tris} trojúhelníků, ${Math.round((sir / max) * v.fill * W)} × ${Math.round((vys / max) * v.fill * W)} px, světlo ${r.ms[1]} ms, malba ${r.ms[2]} ms`;
}
(window as any).K = { fire, ids: AUTA.map(a => a.id).filter(k => AUTA3D[k]) };
