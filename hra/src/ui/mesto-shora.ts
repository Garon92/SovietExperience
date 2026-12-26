// Město naživo shora: pod mapou se místo kresby ukáže skutečné město, jak zrovna vypadá: svítící okna, sníh i kouř. Kamera jde za plánem.
import * as THREE from 'three';
import type { Hra } from '../game/base';
import { S, clamp } from '../core/state';
import { WU } from '../render/materials';
import type { Mood } from '../render/engine';
import { jeviste, nocVenku } from '../world/jeviste';
import { naladaVenku } from '../game/nebe';

/** Kolik z výšky a z hloubky země je v pohledu hry vidět; stejná čísla potřebuje plán, aby značky seděly na domech. */
export const SKLON = 0.92 / Math.hypot(1, 1, 0.92),
  VYSKA = Math.SQRT2 * Math.sqrt(1 - SKLON * SKLON);
export interface Shora {
  konec(): void;
}
/** @param kam střed záběru na zemi a kolik bodů obrazovky má jeden metr */
export function shora(G: Hra, kam: () => { x: number; z: number; ppm: number }): Shora {
  const e = G.e,
    V = G.view,
    C = G.city,
    n: Mood = { ...naladaVenku() },
    svet = jeviste(G as any, { s: [9999, 9999], nalada: n, tik: () => ({ p: [0, 0, 0], l: [0, 0, 1] }) } as any),
    // co hráč zná, je vidět celé, ne jen kousek kolem něj; zbytek zůstává ve tmě
    M = new Uint8Array(V.mask.length),
    tex = new THREE.DataTexture(M, C.lvl.w, C.lvl.h),
    info = WU.uMaskInfo.value.clone(),
    puv = { ppm: e.ppm, goal: e.goal.clone() };
  for (let i = 0; i < M.length; i += 4) {
    M[i] = M[i + 1] = V.mask[i + 1] > 70 ? 255 : V.mask[i + 1];
    M[i + 2] = V.mask[i + 2];
    M[i + 3] = 255;
  }
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  const nalad = () => {
    const v = naladaVenku(),
      tm = nocVenku();
    // z výšky je i v noci poznat, kde co stojí: měsíc svítí víc a mlha neleží přes celé město
    Object.assign(n, v, {
      hemI: Math.max(v.hemI * (1 + 0.75 * tm), 2.5),
      sunI: v.sunI * (1 + 0.6 * tm),
      expo: v.expo * (1 + 0.42 * tm),
      hazeA: Math.min(0.22, v.hazeA),
      fog: 0,
      vol: 0,
      vig: 0.3,
      snow: v.snow * 0.55
    });
  };
  nalad();
  svet.prehod();
  let bezi = true,
    k = 0;
  const reziser = (dt: number) => {
    svet.drz();
    WU.uMask.value = tex;
    WU.uMaskInfo.value.copy(info);
    if ((k -= dt) <= 0) {
      k = 1;
      nalad();
      e.nalada(n);
    }
    const q = kam();
    e.goal.set(q.x, 0, q.z);
    e.target.copy(e.goal);
    e.ppm = e.ppmGoal = clamp(q.ppm, 0.6, 60);
    WU.uDalka.value = clamp((26 - e.ppm) / 14, 0, 1);
  };
  e.reziser = reziser;
  void S;
  return {
    konec() {
      if (!bezi) return;
      bezi = false;
      if (e.reziser === reziser) e.reziser = null;
      svet.vrat();
      WU.uDalka.value = 0;
      // návrat z mapy je střih, ne nájezd kamery
      e.ppm = puv.ppm;
      e.goal.copy(puv.goal);
      e.target.copy(puv.goal);
      tex.dispose();
    }
  };
}
