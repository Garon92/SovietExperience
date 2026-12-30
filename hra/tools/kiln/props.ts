// Zkušební stránka předmětů: mřížka věcí na tmavé zemi z herní kamery (izometrie, teplé světlo zleva shora, stíny, sníh).
//   props.html?set=ulice|nabytek|vse   nebo ?k=zigulik,vrak   · px = pixelů na metr (34 = herní vzdálenost), jinak se věc vejde do políčka
//   show({k:[…],cols,cw,ch,px,seed,ry,on,broken,snow,seeds:n}) překreslí mřížku · scene({…}) postaví věci na jednu plochu
//   real([…],{mood:'den|usvit|soumrak|noc|dum',px,cx,cz,inside,walls}) = totéž v herním enginu (záře, malovaný obraz)
import * as THREE from 'three';
import { GB } from '../../src/render/geo';
import { wmat, WU } from '../../src/render/materials';
import { PROPS, addProp, LIGHTS, PropKind } from '../../src/world/props';
import { Engine, MOODS } from '../../src/render/engine';
const ALL = Object.keys(PROPS) as PropKind[],
  CUT = ALL.indexOf('zigulik'),
  SETS: Record<string, PropKind[]> = { nabytek: ALL.slice(0, CUT), ulice: ALL.slice(CUT), vse: ALL };
const Q = new URLSearchParams(location.search),
  box = document.getElementById('p')!;
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFShadowMap;
R.setPixelRatio(devicePixelRatio);
box.append(R.domElement);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400),
  DIR = new THREE.Vector3(1, 1, 1).normalize();
type O = {
  k?: PropKind[];
  cols?: number;
  cw?: number;
  ch?: number;
  px?: number;
  seed?: number;
  seeds?: number;
  ry?: number;
  on?: boolean;
  broken?: boolean;
  /** sklizená úroda */ skl?: boolean;
  /** stupeň vybavení domova; pole = jeden na každé políčko */ st?: number[];
  snow?: number;
  night?: number;
  lab?: boolean;
  inside?: boolean;
  zoom?: number;
  dy?: number;
};
const outs = wmat({ snow: 1 }),
  ins = wmat({ snow: 0 });
let CV: HTMLCanvasElement = R.domElement;
const sun = new THREE.DirectionalLight(0xffd9ae, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.02;
const sky = new THREE.HemisphereLight(0x8fa6b8, 0x3a3128, 1.25);
/** Projekce rohů obálky do roviny obrazovky. */
function frame(b: THREE.Box3) {
  cam.position.copy(DIR).multiplyScalar(120);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  const m = cam.matrixWorldInverse,
    v = new THREE.Vector3(),
    r = new THREE.Box2(new THREE.Vector2(1e9, 1e9), new THREE.Vector2(-1e9, -1e9));
  for (let i = 0; i < 8; i++) {
    v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m);
    r.expandByPoint(new THREE.Vector2(v.x, v.y));
  }
  return r;
}
function light(s: THREE.Scene, r: number, c: THREE.Vector3, night = 0) {
  sun.position.set(-14, 20, 8).multiplyScalar(2).add(c);
  sun.target.position.copy(c);
  sun.intensity = 3 * (1 - night);
  sky.intensity = 1.25 * (1 - night * 0.72);
  const q = sun.shadow.camera;
  q.left = q.bottom = -r;
  q.right = q.top = r;
  q.near = 1;
  q.far = 140;
  q.updateProjectionMatrix();
  s.add(sun, sun.target, sky);
}
function make(k: PropKind, seed: number, o: O, i = 0) {
  const g = new GB(seed);
  const t0 = performance.now();
  addProp(g, k, seed, { on: o.on, broken: o.broken, st: o.st?.[i % o.st.length], skl: o.skl });
  const ms = performance.now() - t0;
  const geo = g.build();
  return { geo, tris: g.tris, ms };
}
const inside = (k: PropKind) => SETS.nabytek.includes(k);
function show(o: O = {}) {
  const kinds = o.k ?? SETS[Q.get('set') || 'ulice'],
    n = o.st?.length ?? o.seeds ?? 1,
    list = kinds.flatMap(k => Array.from({ length: n }, (_, i) => [k, (o.seed ?? 1) + i] as const)),
    cw = o.cw ?? 300,
    ch = o.ch ?? 250,
    cols = o.cols ?? Math.floor(innerWidth / cw),
    rows = Math.ceil(list.length / cols);
  CV = R.domElement;
  R.setSize(cols * cw, rows * ch);
  R.setScissorTest(true);
  R.setClearColor(0x101316);
  box.querySelectorAll('span').forEach(e => e.remove());
  WU.uSnow.value = o.snow ?? 0.4;
  const info: Record<string, any> = {};
  list.forEach(([k, seed], i) => {
    const P = PROPS[k],
      { geo, tris, ms } = make(k, o.st ? (o.seed ?? 1) : seed, o, i),
      m = new THREE.Mesh(geo, inside(k) ? ins : outs),
      s = new THREE.Scene();
    m.castShadow = m.receiveShadow = true;
    m.rotation.y = o.ry ?? 0;
    s.add(m);
    geo.computeBoundingBox();
    const G = new GB(5),
      M = Math.max(P.w, P.d) + 5;
    G.t(0, -0.1, 0).box(M, 0.1, M, inside(k) ? '#4a3a2c' : '#47433a', { j: 0 });
    const gr = new THREE.Mesh(G.build(), inside(k) ? ins : outs);
    gr.receiveShadow = true;
    s.add(gr);
    if (o.inside && inside(k)) {
      const w = new GB(4);
      w.at(0, 0, -P.d / 2 - 0.1, w => w.box(P.w + 3, 2.6, 0.2, '#8a8468', { j: 0 }));
      const wm = new THREE.Mesh(w.build(), ins);
      wm.receiveShadow = true;
      const piv = new THREE.Group();
      piv.rotation.y = o.ry ?? 0;
      piv.add(wm);
      s.add(piv);
    }
    const L = LIGHTS[k];
    if (L && (o.on || !['lampa_ulice', 'televize', 'lampa'].includes(k))) {
      const p = new THREE.PointLight(L.color, L.int, L.dist, 2);
      p.position.set(0, L.y, L.z ?? 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), o.ry ?? 0);
      s.add(p);
    }
    const bb = geo.boundingBox!.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(o.ry ?? 0)),
      fr = frame(bb),
      c = fr.getCenter(new THREE.Vector2()),
      z = fr.getSize(new THREE.Vector2()),
      px = (o.px ?? Math.min(cw / (z.x + 0.4), ch / (z.y + 0.4))) * (o.zoom ?? 1);
    cam.left = c.x - cw / 2 / px;
    cam.right = c.x + cw / 2 / px;
    cam.top = c.y + ch / 2 / px + (o.dy ?? 0);
    cam.bottom = c.y - ch / 2 / px + (o.dy ?? 0);
    cam.updateProjectionMatrix();
    light(s, bb.getSize(new THREE.Vector3()).length() * 0.62 + 0.5, bb.getCenter(new THREE.Vector3()), o.night);
    const x = (i % cols) * cw,
      y = Math.floor(i / cols) * ch;
    R.setViewport(x, rows * ch - y - ch, cw, ch);
    R.setScissor(x, rows * ch - y - ch, cw, ch);
    R.render(s, cam);
    if (o.lab !== false) {
      const e = document.createElement('span');
      e.style.left = x + 5 + 'px';
      e.style.top = y + 4 + 'px';
      e.textContent = `${k} ${seed} · ${tris}`;
      box.append(e);
    }
    const S = geo.boundingBox!,
      r2 = (v: number) => +v.toFixed(2);
    info[k + (n > 1 ? ':' + seed : '')] = {
      tris,
      ms: +ms.toFixed(1),
      x: [r2(S.min.x), r2(S.max.x)],
      y: [r2(S.min.y), r2(S.max.y)],
      z: [r2(S.min.z), r2(S.max.z)]
    };
    geo.dispose();
    G;
    gr.geometry.dispose();
  });
  R.setScissorTest(false);
  (window as any).info = info;
  return info;
}
/** Dvorek nebo pokoj na jedné ploše: [druh, x, z, otočení po 90°, seed, {on,broken}] */
type It = [PropKind, number, number, number?, number?, { on?: boolean; broken?: boolean }?];
function scene(
  items: It[],
  o: O & { w?: number; h?: number; size?: number; cx?: number; cz?: number; floor?: string; walls?: [number, number, number, number][] } = {}
) {
  const w = o.w ?? 1400,
    h = o.h ?? 800,
    px = o.px ?? 34,
    S = o.size ?? 40;
  CV = R.domElement;
  R.setSize(w, h);
  R.setScissorTest(false);
  R.setViewport(0, 0, w, h);
  R.setClearColor(0x07090b);
  box.querySelectorAll('span').forEach(e => e.remove());
  WU.uSnow.value = o.snow ?? 0.4;
  const s = new THREE.Scene(),
    G = new GB(7),
    F = new GB(3);
  let t = 0;
  const mat = o.inside ? ins : outs;
  F.t(0, -0.1, 0).box(S, 0.1, S, o.floor ?? '#47433a', { j: 0 });
  if (o.walls) for (const [x, z, a, b] of o.walls) F.at(x, 0.1, z, F => F.box(a, 2.6, b, '#8a8468', { j: 0 }));
  for (const [k, x, z, r = 0, seed = 1, q = {}] of items) {
    G.push()
      .t(x, 0, z)
      .ry((r * Math.PI) / 2);
    addProp(G, k, seed, q);
    G.pop();
    const L = LIGHTS[k];
    if (L && (q.on || !['lampa_ulice', 'televize', 'lampa'].includes(k))) {
      const p = new THREE.PointLight(L.color, L.int, L.dist, 2);
      p.position
        .set(0, L.y, L.z ?? 0)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), (r * Math.PI) / 2)
        .add(new THREE.Vector3(x, 0, z));
      s.add(p);
    }
  }
  t = G.tris;
  const m = new THREE.Mesh(G.build(), mat),
    f = new THREE.Mesh(F.build(), mat);
  m.castShadow = m.receiveShadow = f.receiveShadow = true;
  s.add(m, f);
  const c = new THREE.Vector3(o.cx ?? 0, 0, o.cz ?? 0);
  light(s, S * 0.55, c, o.night);
  cam.position.copy(DIR).multiplyScalar(120).add(c);
  cam.lookAt(c);
  cam.left = -w / 2 / px;
  cam.right = w / 2 / px;
  cam.top = h / 2 / px + (o.dy ?? 0);
  cam.bottom = -h / 2 / px + (o.dy ?? 0);
  cam.updateProjectionMatrix();
  R.render(s, cam);
  return t;
}
/** Táž scéna v herním enginu: skutečné světlo, záře i malovaný obraz. */
let eng: Engine | null = null;
const root = new THREE.Group();
async function real(
  items: It[],
  o: O & { mood?: string; size?: number; cx?: number; cz?: number; floor?: string; walls?: [number, number, number, number][] } = {}
) {
  if (!eng) {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:#000;z-index:2';
    document.body.append(d);
    eng = new Engine(d);
    eng.scene.add(root);
  }
  root.clear();
  box.querySelectorAll('span').forEach(e => e.remove());
  const S = o.size ?? 60,
    G = new GB(7),
    F = new GB(3),
    mat = o.inside ? ins : outs,
    U = new THREE.Vector3(0, 1, 0);
  eng.lamps = [];
  F.t(0, -0.1, 0).box(S, 0.1, S, o.floor ?? '#5a5448', { j: 0 });
  if (o.walls) for (const [x, z, a, b] of o.walls) F.at(x, 0.1, z, F => F.box(a, 2.6, b, '#8a8468', { j: 0 }));
  for (const [k, x, z, r = 0, seed = 1, q = {}] of items) {
    G.push()
      .t(x, 0, z)
      .ry((r * Math.PI) / 2);
    addProp(G, k, seed, q);
    G.pop();
    const L = LIGHTS[k];
    if (L && (q.on || !['lampa_ulice', 'televize', 'lampa'].includes(k))) {
      const p = new THREE.Vector3(0, L.y, L.z ?? 0).applyAxisAngle(U, (r * Math.PI) / 2);
      eng.lamps.push({ x: x + p.x, y: p.y, z: z + p.z, color: L.color, int: L.int, dist: L.dist });
    }
  }
  const m = new THREE.Mesh(G.build(), mat),
    f = new THREE.Mesh(F.build(), mat);
  m.castShadow = m.receiveShadow = f.receiveShadow = true;
  root.add(m, f);
  eng.setMood(MOODS[o.mood ?? 'soumrak'], 0.01);
  eng.snap(o.cx ?? 0, 0, o.cz ?? 0);
  eng.ppm = eng.ppmGoal = o.px ?? 34;
  for (let i = 0; i < 5; i++) {
    eng.frame(0.05);
    await new Promise(r => requestAnimationFrame(r));
  }
  eng.frame(0.02);
  CV = document.createElement('canvas');
  CV.width = eng.r.domElement.width;
  CV.height = eng.r.domElement.height;
  CV.getContext('2d')!.drawImage(eng.r.domElement, 0, 0);
  return G.tris;
}
/** Uloží, co je na plátně (i s popisky), přes /save. */
async function snap(path: string, k = 1) {
  const s = CV,
    c = document.createElement('canvas');
  c.width = s.width * k;
  c.height = s.height * k;
  const x = c.getContext('2d')!;
  x.imageSmoothingQuality = 'high';
  x.drawImage(s, 0, 0, c.width, c.height);
  x.font = '11px Arial';
  x.fillStyle = '#d8d0ba';
  const q = devicePixelRatio * k;
  box.querySelectorAll('span').forEach(e => x.fillText(e.textContent!, parseFloat(e.style.left) * q, parseFloat(e.style.top) * q + 10));
  const b = await new Promise<Blob>(r => c.toBlob(b => r(b!), 'image/jpeg', 0.9));
  return (await fetch('/save?path=' + path, { method: 'POST', body: b })).text();
}
Object.assign(window as any, { show, scene, real, snap, PROPS, SETS, LIGHTS });
show({
  k: Q.get('k')?.split(',') as PropKind[],
  seed: +(Q.get('seed') || 1),
  px: +(Q.get('px') || 0) || undefined,
  on: Q.has('on'),
  broken: Q.has('broken'),
  ry: (+(Q.get('ry') || 0) * Math.PI) / 2
});
