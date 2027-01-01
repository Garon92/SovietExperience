// Vlastní tělo z očí: ruce s tím, co v nich hráč drží, tělo pod bradou a stín na zemi.
import * as THREE from 'three';
import { drzeni, makeActor, type Actor } from './actors';

/** Kosti ze stavby postavy: 3 hlava, 4–6 pravá ruka, 7–9 levá. */
const HLAVA = 3,
  RUCE = [4, 5, 6, 7, 8, 9];
/** Ruce se kreslí zmenšené těsně před okem: vypadají stejně a neprojdou zdí, u které hráč stojí. */
const ZMENSENI = 0.36;
/** Vrhá stín, ale vidět není. */
const JEN_STIN = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
/** O kolik jsou ruce výš a dál od očí než u postavy, která míří: dole je lišta a zbraň musí být vidět. */
const VYS = 0.13,
  PRED = 0.02;
/** Obraz na výšku je úzký: věci jdou dál od očí, a které se drží stranou, ty i blíž ke středu, aby z nich nezbyl jen proužek u kraje. */
const NA_VYSKU: Record<string, [kStredu: number, odOci: number]> = {};
for (const [L, d, o] of [
  ['sekera pacidlo hasak lopatka obusek', 0.16, 0.35],
  // u pušek by z větší dálky byly vidět konce rukávů
  ['brokovnice puska samopal sks svd', 0.19, 0],
  ['ppsh rpk', 0.14, 0],
  ['nuz obrez', 0.1, 0.05],
  ['kuse', 0.07, 0.1],
  ['savle', 0, 0.35],
  ['kladivo kosa hokejka krumpac kytara', 0.1, 0.32]
] as [string, number, number][])
  for (const k of L.split(' ')) NA_VYSKU[k] = [d, o];
const NIZKE = new Set<string>(['baterka', 'obrez', 'nuz', 'molotov']);
const odriznute = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry>>();
/** Jen ta část postavy, kterou nese některá z kostí. Body sdílí s celou postavou. */
function cast(g: THREE.BufferGeometry, jm: string, ber: (kost: number, x: number, y: number) => boolean): THREE.BufferGeometry {
  let m = odriznute.get(g);
  if (!m) odriznute.set(g, (m = new Map()));
  const bylo = m.get(jm);
  if (bylo) return bylo;
  const I = g.getAttribute('skinIndex'),
    W = g.getAttribute('skinWeight'),
    P = g.getAttribute('position'),
    n = I.count,
    ano = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let k = 0,
      v = -1;
    for (let j = 0; j < 4; j++) {
      const q = W.getComponent(i, j);
      if (q > v) ((v = q), (k = I.getComponent(i, j)));
    }
    ano[i] = ber(k, P.getX(i), P.getY(i)) ? 1 : 0;
  }
  const ix = g.index,
    c = ix ? ix.count : n,
    o: number[] = [];
  for (let i = 0; i + 2 < c; i += 3) {
    const t = [i, i + 1, i + 2].map(j => (ix ? ix.getX(j) : j));
    if (t.every(j => ano[j])) o.push(...t);
  }
  const q = new THREE.BufferGeometry();
  for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
  q.setIndex(o);
  q.boundingSphere = g.boundingSphere;
  q.boundingBox = g.boundingBox;
  m.set(jm, q);
  return q;
}
const hlavni = (a: Actor) => {
  let m: THREE.SkinnedMesh | null = null;
  a.root.traverse(o => void (!m && (o as THREE.SkinnedMesh).isSkinnedMesh && o.castShadow && (m = o as THREE.SkinnedMesh)));
  return m as THREE.SkinnedMesh | null;
};
/** kam se ruce dívají pro stín: vlastní hlava a záda by je jinak zastínily pořád */ const posun = { value: new THREE.Vector3() };
const Y180 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI),
  v = new THREE.Vector3(),
  q = new THREE.Quaternion();
/** z jaké celé postavy je který kus */ const celaZ = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
let R: Actor | null = null,
  maso: THREE.SkinnedMesh | null = null,
  vzhled = '',
  kdy = 0,
  telo: THREE.SkinnedMesh | null = null,
  /** 0 = ruce dole, 1 = zvednuté */ zdvih = 0,
  kyv = 0;
function oblec(me: Actor) {
  const k = JSON.stringify(me.look);
  if (k === vzhled) return;
  vzhled = k;
  // co visí na těle, kreslí postava pod očima
  const look = { ...me.look, zal: undefined, lampa: undefined, pack: undefined, nese: undefined };
  if (!R) {
    R = makeActor(look, { detail: 2 });
    R.root.name = 'ruce';
    maso = hlavni(R);
  } else R.setLook(look);
  if (me.look.hand) R.play('aim');
  const m = maso!;
  // od ramene kus dál: rukáv u krku by se před okem rozevřel jako křídlo
  const L = drzeni(me.look.hand ?? null) === 'jedna' ? RUCE.slice(0, 3) : RUCE;
  // vybírá se vždycky z celé postavy: z ruky, která zbyla po sekeře, by se ta druhá pro pušku už nevrátila
  const G = celaZ.get(m.geometry) || m.geometry;
  m.geometry = cast(G, 'ruce' + L.length, (b, x, y) => L.includes(b) && Math.hypot(Math.abs(x) - 0.19, y - 1.405) > 0.17);
  celaZ.set(m.geometry, G);
  const grip = R.hand.parent;
  R.root.traverse(o => {
    const x = o as THREE.Mesh;
    if (!x.isMesh) return;
    x.castShadow = false;
    x.frustumCulled = false;
    if (x !== m && x.parent !== grip) return void (x.visible = false);
    const mat = x.material as THREE.Material & { ruce?: boolean };
    if (mat.ruce) return;
    mat.ruce = true;
    const puv = mat.onBeforeCompile,
      klic = 'ruce|' + mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => klic;
    mat.onBeforeCompile = (sh, r) => {
      puv.call(mat, sh, r);
      sh.uniforms.uPosun = posun;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uPosun;')
        .replace(
          '#include <shadowmap_vertex>',
          '{ vec4 wPuv=worldPosition; worldPosition.xyz+=uPosun;\n#include <shadowmap_vertex>\n worldPosition=wPuv; }'
        );
    };
  });
}
/** Postava pod očima: stín vrhá celá, vidět je jen tělo bez hlavy a rukou. */
function podOcima(me: Actor) {
  const m = hlavni(me)!;
  if (!telo || telo.parent !== m.parent) {
    telo?.removeFromParent();
    telo = new THREE.SkinnedMesh(m.geometry, m.userData.latka || m.material);
    telo.name = 'telo';
    telo.receiveShadow = true;
    telo.castShadow = false;
    telo.frustumCulled = false;
    m.parent!.add(telo);
    telo.bind(m.skeleton, new THREE.Matrix4());
  }
  telo.geometry = cast(m.geometry, 'telo', b => b !== HLAVA && !RUCE.includes(b));
  telo.visible = true;
  me.root.traverse(o => {
    const x = o as THREE.Mesh;
    if (!x.isMesh || x === telo) return;
    if (!x.castShadow) {
      // linka a obrys kolem postavy jsou pro pohled shora
      if (x.visible) ((x.userData.zhas = true), (x.visible = false));
      return;
    }
    if (x.material !== JEN_STIN) ((x.userData.latka = x.material), (x.material = JEN_STIN));
  });
}
export interface Pohyb {
  /** scéna a kamera pohledu z očí */ scena: THREE.Scene;
  kamera: THREE.PerspectiveCamera;
  yaw: number;
  /** fáze kroku a jak moc se houpe */ krok: number;
  sila: number;
  beh: boolean;
}
/** Každý snímek z očí. */
export function tikRuce(me: Actor, p: Pohyb, dt: number) {
  podOcima(me);
  // tělo je kousek za očima, jinak by se hráč díval do vlastního límce
  me.root.position.x -= Math.sin(p.yaw) * 0.16;
  me.root.position.z -= Math.cos(p.yaw) * 0.16;
  me.root.rotation.y = p.yaw;
  if ((kdy -= dt) <= 0) ((kdy = 0.2), oblec(me));
  if (!R) return;
  const ma = !!drzeni(me.look.hand ?? null);
  zdvih += ((ma ? (p.beh && p.sila > 0.5 ? 0.45 : 1) : 0) - zdvih) * (1 - Math.exp(-dt * 7));
  R.root.visible = zdvih > 0.03;
  if (!R.root.visible) return;
  if (R.root.parent !== p.scena) p.scena.add(R.root);
  R.update(dt);
  kyv += (p.sila - kyv) * (1 - Math.exp(-dt * 8));
  const c = p.kamera,
    s = ZMENSENI,
    f = R.look.tall || 1;
  q.copy(c.quaternion).multiply(Y180);
  R.root.quaternion.copy(q);
  R.root.scale.setScalar(s);
  // střelná zbraň je tam, kde ji postava má, když míří. Ostatní drží stranou: ruka se dá dopředu doprava, ať je vidět
  if (drzeni(R.look.hand ?? null) === 'strelna') v.set(0, VYS - 1.6 * f, PRED);
  else {
    R.root.updateWorldMatrix(true, true);
    R.root.worldToLocal(R.hand.parent!.getWorldPosition(v));
    // krátká věc by se dole schovala za lištu
    v.set(-0.25 - v.x, (NIZKE.has(R.look.hand!) ? -0.25 : -0.33) - v.y, 0.56 - v.z);
  }
  // při chůzi se ruce kývou a v běhu jdou níž
  v.x += Math.sin(p.krok) * 0.012 * kyv;
  const uzky = Math.min(1, Math.max(0, (1 - c.aspect) / 0.5));
  const [kStredu, odOci] = NA_VYSKU[R.look.hand!] || [0, 0];
  v.x += uzky * kStredu;
  v.z += uzky * odOci;
  v.y -= (1 - zdvih) * 0.55 + Math.abs(Math.cos(p.krok)) * 0.016 * kyv;
  v.multiplyScalar(s).applyQuaternion(q);
  R.root.position.copy(c.position).add(v);
  posun.value.set(Math.sin(p.yaw) * 0.8, 0, Math.cos(p.yaw) * 0.8);
}
/** Zpátky nahoru: postava je zase celá. */
export function pryc(me?: Actor) {
  R?.root.removeFromParent();
  zdvih = 0;
  if (telo) telo.visible = false;
  me?.root.traverse(o => {
    const x = o as THREE.Mesh;
    if (x.userData.zhas) ((x.visible = true), (x.userData.zhas = false));
    if (x.userData.latka) ((x.material = x.userData.latka), delete x.userData.latka);
  });
}
