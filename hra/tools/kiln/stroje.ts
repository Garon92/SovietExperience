// Zkušební stránka strojů: mřížka z herní kamery. ?k=ustav,turbo&on=1&px=60&cols=4 · k=vozik|trubky|podchod = drobnosti dvora
import * as THREE from 'three';
import { GB } from '../../src/render/geo';
import { wmat } from '../../src/render/materials';
import { STROJE, addStroj, addCast, CASTI, StrojKind } from '../../src/world/stroje';
import { kresliHlavici, kresliTrubku, kresliVozik } from '../../src/world/stroje3';
const Q = new URLSearchParams(location.search),
  K = (Q.get('k') || 'kreslirna,ustav,rozhlas,vozovna,turbo,halda_med,halda_polom,halda_letadla').split(','),
  on = Q.get('on') !== '0',
  px = +(Q.get('px') || 74),
  cols = +(Q.get('cols') || 4),
  R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(devicePixelRatio);
R.setSize(innerWidth, innerHeight);
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping;
document.getElementById('p')!.append(R.domElement);
const sc = new THREE.Scene();
sc.background = new THREE.Color('#1b1f22');
const cam = new THREE.OrthographicCamera(-innerWidth / 2 / px, innerWidth / 2 / px, innerHeight / 2 / px, -innerHeight / 2 / px, 0.1, 400);
cam.position.set(100, 100, 100);
cam.lookAt(0, 0, 0);
cam.updateMatrixWorld();
const sun = new THREE.DirectionalLight(0xffd9ae, on ? 1.3 : 3);
sun.position.set(-14, 30, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.02;
sc.add(sun, new THREE.HemisphereLight(0x8fa6b8, 0x3a3128, on ? 0.8 : 1.4));
const zem = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4a463c', roughness: 1 }));
zem.receiveShadow = true;
sc.add(zem);
const mat = wmat({ snow: +(Q.get('snow') || 0.4), double: true }),
  rows = Math.ceil(K.length / cols),
  // políčko obrazovky → bod na zemi
  naZem = (sx: number, sy: number) => {
    const o = new THREE.Vector3((sx / innerWidth) * 2 - 1, 1 - (sy / innerHeight) * 2, -1).unproject(cam),
      d = new THREE.Vector3(-1, -1, -1).normalize();
    return o.addScaledVector(d, -o.y / d.y);
  };
K.forEach((k, i) => {
  const cw = innerWidth / cols,
    ch = innerHeight / rows,
    sx = ((i % cols) + 0.5) * cw,
    sy = (Math.floor(i / cols) + 0.68) * ch,
    p = naZem(sx, sy),
    g = new GB(3),
    ry = (+(Q.get('ry') || 0) * Math.PI) / 2;
  let cs = k;
  if (k === 'vozik') {
    for (let j = 0; j < 4; j++) g.at((j % 2) * 1.6 - 0.8, 0, Math.floor(j / 2) * 1.6 - 0.8, q => kresliVozik(q), (j * Math.PI) / 2);
  } else if (k === 'trubky') {
    const T: [number, number, number[]][] = [
      [0, 0, [0, 1, 1, 0]],
      [1, 0, [0, 1, 0, 1]],
      [2, 0, [0, 1, 1, 1]],
      [3, 0, [0, 2, 0, 1]],
      [0, 1, [1, 0, 1, 0]],
      [0, 2, [1, 0, 0, 0]],
      [2, 1, [1, 0, 2, 0]]
    ];
    for (const [x, z, r] of T) g.at(x - 1.5, 0, z - 1, q => kresliTrubku(q, r));
  } else if (k === 'podchod') {
    for (let l = 0; l < 3; l++) for (let d = 0; d < 2; d++) g.at(l * 1.6 - 1.6, 0, d * 1.8 - 0.9, q => kresliHlavici(q, l), d ? Math.PI : 0);
  } else {
    const s = k as StrojKind,
      c = CASTI[s];
    cs = STROJE[s].cs;
    g.push().ry(ry);
    addStroj(g, s, +(Q.get('seed') || 5), { on });
    if (c) {
      g.push().t(c.x, c.y, c.z);
      addCast(g, s);
      g.pop();
    }
    g.pop();
  }
  const m = new THREE.Mesh(g.build(), mat);
  m.position.copy(p);
  m.castShadow = m.receiveShadow = true;
  sc.add(m);
  const e = document.createElement('span');
  e.textContent = `${cs} · ${Math.round(g.pos.length / 9)} △`;
  e.style.left = sx - 60 + 'px';
  e.style.top = Math.floor(i / cols) * ch + 6 + 'px';
  document.body.append(e);
});
R.render(sc, cam);
R.render(sc, cam);
(window as any).hotovo = true;
