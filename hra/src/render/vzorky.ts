// Vzorky toho, co se ve scéně objeví až za hry: lidé, kouř, jiskry, plameny, stíny od ohně. Do tmy načítání se každý jednou
// nakreslí daleko mimo záběr. Grafická karta si tak všechno připraví předem a hra se nezastaví, když se to ukáže poprvé.
import * as THREE from 'three';
import type { Engine } from './engine';
import { wmat, type WO } from './materials';
import { Castice } from './castice';
import { Kour } from './kour';
import { LOOKS, makeActor } from './actors';

/** Tvar se vším, co materiál světa čte z vrcholů. */
function tvar(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(0.4, 0.4, 0.4).toNonIndexed(),
    n = g.getAttribute('position').count;
  g.deleteAttribute('uv');
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.5), 3));
  g.setAttribute('emi', new THREE.BufferAttribute(new Float32Array(n), 1));
  return g;
}
/** Povrchy, které přibývají za chodu: věci na zemi, nábytek, stroje, domy v řezu. */
const POVRCHY: WO[] = [
  {},
  { snow: 1 },
  { double: true },
  { mask: true, snow: 1 },
  { mask: true, snow: 1, double: true },
  { mask: true, occl: true, snow: 1 },
  { mask: true, occl: true, snow: 1, stav: true, double: true },
  { occl: true, grunge: 0.2 },
  { occl: true, double: true }
];
export function vzorky(e: Engine): THREE.Group {
  const g = new THREE.Group(),
    G = tvar(),
    da = (o: THREE.Object3D) => (g.add(o), o);
  for (const o of POVRCHY) {
    const m = wmat(o);
    da(new THREE.Mesh(G, m));
    // stejný povrch na věcech, kterých je ve scéně víc naráz
    const im = new THREE.InstancedMesh(G, m.side === THREE.DoubleSide ? wmat(o) : m, 1);
    im.setMatrixAt(0, new THREE.Matrix4());
    da(im);
  }
  const ic = new THREE.InstancedMesh(G, wmat({ double: true }), 1);
  ic.setMatrixAt(0, new THREE.Matrix4());
  ic.setColorAt(0, new THREE.Color(1, 1, 1));
  da(ic);
  // lidé: venku je kryje tma neznáma, uvnitř ne
  for (const mask of [true, false]) {
    const a = makeActor(LOOKS.hornik, { mask, detail: 1 });
    a.setLinka(0.01);
    a.setObrys(0xffffff);
    a.update(0.01);
    da(a.root);
    // co má postava v ruce, na hlavě a na zádech, je z téhož materiálu, ale bez kostry
    let mat: THREE.Material | null = null;
    a.root.traverse(o => {
      const m = o as THREE.SkinnedMesh;
      if (m.isSkinnedMesh && (m.material as THREE.MeshLambertMaterial).isMeshLambertMaterial) mat = m.material as THREE.Material;
    });
    const T = G.clone();
    T.setAttribute('am', new THREE.BufferAttribute(new Float32Array(T.getAttribute('position').count * 4), 4));
    if (mat) da(new THREE.Mesh(T, mat));
  }
  // částice si do scény sahají samy
  new Castice(Object.create(e, { scene: { value: g } }) as Engine);
  da(new Kour(e, [{ x: 0, y: 0, z: 0, k: 1, dum: 0, sec: 0, stale: true }]).mesh);
  const T = new THREE.DataTexture(new Uint8Array([255, 255, 255, 0]), 1, 1);
  T.needsUpdate = true;
  for (const blending of [THREE.NormalBlending, THREE.AdditiveBlending] as const) {
    da(new THREE.Sprite(new THREE.SpriteMaterial({ map: T, transparent: true, depthWrite: false, blending })));
    da(new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshBasicMaterial({ map: T, transparent: true, depthWrite: false, blending })));
  }
  g.traverse(o => {
    o.frustumCulled = false;
    o.visible = true;
    const m = o as THREE.Mesh;
    if (!m.isMesh || !(m.material as THREE.Material).isMaterial) return;
    const svet = (m.material as THREE.MeshLambertMaterial).isMeshLambertMaterial;
    m.castShadow = m.receiveShadow = svet;
  });
  return g;
}
