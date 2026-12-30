// Obrázky vlaku do okna: skutečné modely lokomotivy a vagonů z boku, ve stejném měřítku, ať jdou postavit za sebe do soupravy.
import * as THREE from 'three';
import { GB } from '../render/geo';
import { WU } from '../render/materials';
import { clamp, hash, rng } from '../core/rng';
import { AUTA3D, DEF_AUTA } from '../world/auta3d';
import { ROZTEC, vuzZvenku } from '../world/vagony3d';
import { celyVlak, delkaNavic, delkaSame, MEZERA, meziVozy, SAMA } from '../world/vlak-celek';
import { kolejnice } from '../world/krajina';
import { bezSnehu } from '../world/vlak-zima';
import { stupen, upV } from '../data/tuning';
import { AUT, poKoleji } from '../data/auta';
import { vezeCo } from '../game/doprava';
import type { Auto } from '../game/obchod';
import { autoIm } from './kit';
import { SEZ } from '../world/sezona';

/** Kolik metrů na výšku je v obrázku a kolik bodů má metr. */
export const VYSKA = 6.6;
const BILA = WU.uMask.value;
/** Kolik bodů má v obrázku metr. */
export const OBR = { px: 40 };
const pamet = new Map<string, string>();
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
const foto = (klic: string, m: number, mat: THREE.Material, postav: (g: GB) => void, posun = 0): string =>
  vyfot(
    klic,
    Math.round(m * OBR.px),
    Math.round(VYSKA * OBR.px),
    mat,
    g => bezSnehu(() => postav(g)),
    () => {
      Object.assign(cam, { left: -m / 2 + posun, right: m / 2 + posun, top: VYSKA / 2, bottom: -VYSKA / 2 });
      cam.position.set(0, VYSKA / 2 - 0.35 + 4.4, 30);
      cam.lookAt(0, VYSKA / 2 - 0.35, 0);
      cam.updateProjectionMatrix();
      return cam;
    }
  );
function vyfot(
  klic: string,
  w: number,
  h: number,
  mat: THREE.Material,
  postav: (g: GB) => void,
  kamera: () => THREE.Camera,
  dalsi?: () => THREE.Object3D
): string {
  if (SEZ.snih > 0.55) klic += ':zima';
  const je = pamet.get(klic);
  if (je) return je;
  // zkoušení barev nadělá obrázků hodně, nejstarší se zahodí
  if (pamet.size > 420) for (const k of [...pamet.keys()].slice(0, 120)) pamet.delete(k);
  try {
    if (!r) zaloz();
    const g = new GB(hash(klic) & 1023);
    g.r = rng(hash(klic) & 1023);
    postav(g);
    const q: THREE.Object3D = new THREE.Group().add(new THREE.Mesh(g.build(), mat));
    if (dalsi) q.add(dalsi());
    sc.add(q);
    r!.setSize(w, h, false);
    const cam = kamera();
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
    q.traverse((x: any) => x.geometry?.dispose());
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
/** `i` = kolikátý v soupravě: vzor na bocích pak jde plynule z vozu na vůz. */
export const fotoVagonu = (id: string, mat: THREE.Material, up: string[] = [], i = 0) => {
  const V = up.filter(u => /^(kamna|odpr|osv|opan|ostr|n[L\d]*:)/.test(u));
  return foto(
    `v:${id}:${V.length ? i + V.join() : ''}`,
    ROZTEC,
    mat,
    g => (g.push().t(i * ROZTEC, 0, 0), vuzZvenku(g, id, -i * ROZTEC, { on: true, up: V, i }), g.pop())
  );
};
/** Kolikrát je ruční drezína na dlaždici větší než ve skutečnosti. */
const MALA = 2.3;
/** Lokomotiva navíc, sama bez pevných vozů. Postrk se dívá na druhou stranu. */
export const fotoStroj = (t: string, st: number, up: string[], mat: THREE.Material, zad = false) => {
  // ruční drezína je proti lokomotivě drobek: na dlaždici by nebyla vidět
  const maly = t === 'drezina' ? MALA : 1,
    [a, b] = maly > 1 ? [-1.6 * maly, 1.6 * maly] : SAMA[t] || [-6, 6],
    m = b - a + MEZERA;
  return foto(
    `s:${t}:${zad ? 1 : 0}:${Math.round(st / 20)}:${up.join()}`,
    m,
    mat,
    g => {
      g.push();
      if (zad) g.ry(Math.PI);
      if (maly > 1) g.s(maly, maly, maly);
      AUTA3D[t](g, g.r, { st, up, nak: 0, on: true, bezKoleji: true, jen: true } as any);
      g.pop();
    },
    ((a + b) / 2) * (zad ? -1 : 1)
  );
};
export const delkaStroje = (t: string) => (t === 'drezina' ? 3.2 * MALA : delkaSame(t)) + MEZERA;
/** Klín a fréza trčí dopředu, obrázek je o ně delší. */
const predek = (t: string, up?: string[]) => [0, 0, 1.6, 2][stupen(up, 'pluh')] * (t === 'motorova' ? 0.6 : 1);
export const delkaLoko = (t: string, up?: string[]) => (DEF_AUTA[t]?.w || 10) + 0.8 + predek(t, up);
export const fotoLoko = (a: { t: string; st: number; up: string[] }, mat: THREE.Material) =>
  foto(
    `l:${a.t}:${Math.round(a.st / 20)}:${plnost(a)}:${a.up.join()}`,
    delkaLoko(a.t, a.up),
    mat,
    g => AUTA3D[a.t](g, g.r, { st: a.st, up: a.up, nak: plnost(a), on: true, bezKoleji: true } as any),
    predek(a.t, a.up) / 2
  );
/** Jak plné je auto na obrázku: prázdné, třetina, dvě třetiny, plné. Stejně ho hráč vidí stát venku. */
const plnost = (a: { t: string }): number => {
  const nak = (a as { nak?: unknown }).nak;
  return Array.isArray(nak) ? Math.ceil(clamp(vezeCo(a as Auto) / (AUT[a.t].bedny || 1), 0, 1) * 3) / 3 : 0;
};
/** Odkud se na vylepšovaný vlak kouká: celý stroj, jen předek, vozy za ním, nebo jedna ozdoba. */
export type Zaber = 'lok' | 'celo' | 'zad' | 'vuz' | 'oz' | 'jeden';
/** Velký obrázek do okna vylepšování: vlak stojí na koleji, zepředu z boku. `px` = šířka a výška v bodech. */
export function fotoVylep(
  a: { t: string; st: number; up: string[]; vag?: string[] },
  mat: THREE.Material,
  zb: Zaber,
  px: [number, number],
  kde = 0
): string {
  const w = DEF_AUTA[a.t].w,
    fx = w / 2,
    maly = a.t === 'motorova',
    m = maly ? 0.55 : 1,
    /** přípřež stojí hned za hlavním strojem: vagony jsou o ni dál */ pr = delkaNavic(a.up)[0],
    V = zb === 'oz' ? [] : (a.vag?.length ? a.vag : zb === 'vuz' ? ['sluzba'] : []).slice(0, 3),
    Z: Record<Zaber, [number[], number[], number]> = {
      lok: [[fx + 8 * m, 7.4 * m + 0.6, 20 * m], [fx - 10.2 * m, 1.75, 0], maly ? 27 : 25],
      celo: [[fx + 11 * m, 4.6 * m + 0.4, 9.4 * m], [fx - 2.6 * m, 1.9 * m + 0.2, 0], 24],
      zad: [[-fx + 8 * m, 7.6 * m + 0.6, 17 * m], [-fx + 6.5 * m, 1.9, 0], 26],
      vuz: [[-fx - pr - 0.5, 6.4, 19], [-fx - pr - 9.5, 1.75, 0], 24],
      jeden: [[7, 5.6, 15.5], [-0.4, 1.9, 0], 25],
      oz: [[fx + 6.5 * m, 3.4 * m + 0.4, 4.4 * m], [fx - 2 * m, a.t === 'motorova' ? 1.34 : 2.1, 0], 17]
    };
  return vyfot(
    `h:${zb}:${kde}:${a.t}:${Math.round(a.st / 20)}:${plnost(a)}:${(zb === 'jeden' ? a.vag || [] : V).join()}:${a.up.join()}:${px.join()}`,
    px[0],
    px[1],
    mat,
    g => {
      const vz = { st: a.st, up: a.up, nak: plnost(a), on: true, bezKoleji: true };
      // jeden vagon zblízka i se sousedy
      if (zb === 'jeden')
        return void a.vag!.forEach(
          (id, i) =>
            Math.abs(i - kde) < 3 &&
            (vuzZvenku(g, id, (kde - i) * ROZTEC, { on: true, up: a.up, i }), i && meziVozy(g, a.vag!, i, (kde - i + 0.5) * ROZTEC, a.up))
        );
      if (poKoleji(a.t)) celyVlak(g, a.t, V, vz);
      else AUTA3D[a.t](g, g.r, vz as any);
    },
    () => {
      // na úzkém displeji se obraz odtáhne, ať se vlak vejde na šířku
      const c = new THREE.PerspectiveCamera(Z[zb][2] * Math.max(1, Math.min(2.2, 2.5 / (px[0] / px[1]))), px[0] / px[1], 0.5, 120);
      c.position.fromArray(Z[zb][0]);
      c.lookAt(new THREE.Vector3().fromArray(Z[zb][1]));
      return c;
    },
    () => kolejnice(-fx - pr - 36, fx + 34, 0)
  );
}

/** Vlak nebo auto odkudkoliv: pro prohlídku modelů zblízka. */
export function fotoOdkud(
  a: { t: string; st: number; up: string[]; vag?: string[] },
  mat: THREE.Material,
  px: [number, number],
  od: number[],
  na: number[],
  uhel = 25
): string {
  return vyfot(
    `odkud:${JSON.stringify([a, px, od, na, uhel])}`,
    px[0],
    px[1],
    mat,
    g => {
      const vz = { st: a.st, up: a.up, nak: plnost(a), on: true, bezKoleji: true };
      if (poKoleji(a.t)) celyVlak(g, a.t, a.vag || [], vz);
      else AUTA3D[a.t](g, g.r, vz as any);
    },
    () => {
      const c = new THREE.PerspectiveCamera(uhel, px[0] / px[1], 0.3, 200);
      c.position.fromArray(od);
      c.lookAt(new THREE.Vector3().fromArray(na));
      return c;
    },
    poKoleji(a.t) ? () => kolejnice(-70, 40, 0) : undefined
  );
}

/** Vlastní auto nebo stroj tak, jak zrovna vypadá: s barvou, jménem a vším, co je na něm přidělané. Na pozadí okna, poměr stran 1,6. */
export function fotoMoje(a: { t: string; st: number; up: string[] }, mat: THREE.Material): string {
  // sobí saně jsou vzadu, vepředu je jen místo na soby: do obrázku patří samy
  const [w, x0] = a.t === 'sobi' ? [3, -1.45] : [DEF_AUTA[a.t].w, 0],
    { h } = DEF_AUTA[a.t],
    kol = poKoleji(a.t),
    d = w * (kol ? 0.74 : 0.7) + 1.9;
  return vyfot(
    `m:${a.t}:${Math.round(a.st / 20)}:${plnost(a)}:${a.up.join()}`,
    640,
    400,
    mat,
    g => AUTA3D[a.t](g, g.r, { st: a.st, up: a.up, nak: plnost(a), on: true, bezKoleji: true } as any),
    () => {
      const c = new THREE.PerspectiveCamera(26, 1.6, 0.5, 160);
      c.position.set(x0 + d * 0.95, d * 0.62 + h * 0.4, d * 1.12);
      c.lookAt(x0 + (kol ? w * 0.05 : w * 0.02), h * 0.4, 0);
      return c;
    },
    kol ? () => kolejnice(-w / 2 - 0.4, w / 2 + 0.4, 0) : undefined
  );
}
/** Obrázek vlastního stroje do okna: takový, jaký je, i s tím, kolik veze a co je na něm přidělané. Loď a letadlo taky. */
export const mojeIm = (a: { t: string; st: number; up: string[]; jm?: string }, mat: THREE.Material): string =>
  AUTA3D[a.t] ? `<img class="aim" style="background:none;object-fit:contain" src="${fotoMoje({ ...a, up: upV(a) }, mat)}" alt="">` : autoIm(a.t);
