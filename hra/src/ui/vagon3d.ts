// Obrázky vlaku do okna: skutečné modely lokomotivy a vagonů z boku, ve stejném měřítku, ať jdou postavit za sebe do soupravy.
import * as THREE from 'three';
import { GB } from '../render/geo';
import { WU } from '../render/materials';
import { hash, rng } from '../core/rng';
import { AUTA3D, DEF_AUTA } from '../world/auta3d';
import { ROZTEC, vuzZvenku } from '../world/vagony3d';

/** Kolik metrů na výšku je v obrázku a kolik bodů má metr. */
export const VYSKA = 6.6;
const BILA = WU.uMask.value;
const PX = 46,
  pamet = new Map<string, string>();
let r: THREE.WebGLRenderer | null = null,
  sc: THREE.Scene,
  cam: THREE.OrthographicCamera,
  uklidT = 0;
function zaloz() {
  r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power', preserveDrawingBuffer: true });
  r.setClearColor(0, 0);
  r.setPixelRatio(1);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.25;
  sc = new THREE.Scene();
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.5, 60);
  const kl = new THREE.DirectionalLight(0xffdcb0, 3.4),
    pr = new THREE.DirectionalLight(0x86b6ea, 2.4),
    sp = new THREE.DirectionalLight(0xff9a5a, 0.7);
  kl.position.set(-5, 8, 9);
  pr.position.set(6, 9, -5);
  sp.position.set(2, -3, 6);
  sc.add(kl, pr, sp, new THREE.HemisphereLight(0x9fb4c4, 0x3b3026, 1.9));
}
/** Vyfotí jeden vůz. `m` je jeho délka i s mezerou, takže se obrázky dají klást těsně za sebe. */
function foto(klic: string, m: number, mat: THREE.Material, postav: (g: GB) => void): string {
  const je = pamet.get(klic);
  if (je) return je;
  try {
    if (!r) zaloz();
    const g = new GB(hash(klic) & 1023);
    g.r = rng(hash(klic) & 1023);
    postav(g);
    const q = new THREE.Mesh(g.build(), mat);
    sc.add(q);
    r!.setSize(Math.round(m * PX), Math.round(VYSKA * PX), false);
    Object.assign(cam, { left: -m / 2, right: m / 2, top: VYSKA / 2, bottom: -VYSKA / 2 });
    cam.position.set(0, VYSKA / 2 - 0.35 + 4.4, 30);
    cam.lookAt(0, VYSKA / 2 - 0.35, 0);
    cam.updateProjectionMatrix();
    // město nesmí obrázek ztmavit tím, co v něm hráč ještě nezná
    const s = [WU.uSnow.value, WU.uWet.value, WU.uMask.value] as const,
      i = WU.uMaskInfo.value.clone(),
      z = WU.uP.value.clone();
    WU.uMask.value = BILA;
    WU.uMaskInfo.value.set(-1e4, -1e4, 1 / 2e4, 1 / 2e4);
    WU.uSnow.value = WU.uWet.value = 0;
    WU.uP.value.set(0, -999, 0);
    r!.render(sc, cam);
    WU.uSnow.value = s[0];
    WU.uWet.value = s[1];
    WU.uMask.value = s[2];
    WU.uMaskInfo.value.copy(i);
    WU.uP.value.copy(z);
    sc.remove(q);
    q.geometry.dispose();
    pamet.set(klic, r!.domElement.toDataURL('image/webp', 0.9));
  } catch (x) {
    console.warn('obrázek vlaku', x);
    pamet.set(klic, '');
  }
  // plátno po chvíli zmizí, obrázky zůstanou
  clearTimeout(uklidT);
  uklidT = window.setTimeout(() => {
    r?.dispose();
    r?.forceContextLoss();
    r = null;
  }, 4000);
  return pamet.get(klic)!;
}
export const fotoVagonu = (id: string, mat: THREE.Material) => foto('v:' + id, ROZTEC, mat, g => vuzZvenku(g, id, 0, { on: true }));
export const delkaLoko = (t: string) => (DEF_AUTA[t]?.w || 10) + 0.8;
export const fotoLoko = (a: { t: string; st: number; up: string[] }, mat: THREE.Material) =>
  foto(`l:${a.t}:${Math.round(a.st / 20)}:${a.up.join()}`, delkaLoko(a.t), mat, g =>
    AUTA3D[a.t](g, g.r, { st: a.st, up: a.up, nak: 0.6, on: true, bezKoleji: true } as any)
  );
