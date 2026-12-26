// Co je z vlaku vidět a slyšet: krajina za okny, rozjezd a brzdění, kola na spojích.
import * as THREE from 'three';
import type { Game } from './game';
import { S, clamp, obdobi } from '../core/state';
import { audio } from '../audio/audio';
import { hash } from '../core/rng';
import { RYCHLOST, VlakVen } from '../world/jizda-vlaku';
import { AUT } from '../data/auta';
import { vezeCo } from './doprava';
import { jedeVlak, naVlaku, vlakJa } from './souprava';
import { naladaVenku, tma } from './nebe';
import type { Mood } from '../render/engine';

let V: VlakVen | null = null,
  T = 0,
  klap = 0;
export const vlakVen = () => V;
export function zrusObraz() {
  V?.dispose();
  V = null;
}
/** Postaví krajinu kolem vlaku; když už stojí a vlak je pořád stejný, nechá ji být. */
export function postavObraz(G: Game) {
  const a = vlakJa();
  if (!a) return zrusObraz();
  if (V) return;
  V = new VlakVen({
    t: a.t,
    st: a.st,
    up: a.up,
    nak: Math.min(1, vezeCo(a) / (AUT[a.t].bedny || 1)),
    vag: a.vag || [],
    kraj: G.c.kraj || 'stred',
    obd: obdobi(),
    seed: (hash(a.id + S.vlak!.a + (S.vlak!.j?.kam || S.city)) % 99991) + 1,
    q: G.e.q
  });
  if (jedeVlak()) V.v = RYCHLOST;
  else V.nastupiste();
  G.e.scene.add(V.root);
  klap = 0;
}
const nebe = new THREE.Color();
/** Každý snímek: posune krajinu. `chce` = jak rychle má vlak jet (0 až 1). */
export function tikObraz(G: Game, dt: number, chce: number) {
  if (!naVlaku()) {
    if (V) zrusObraz();
    return;
  }
  if (!V) postavObraz(G);
  const v = V!;
  dt = Math.min(dt, 0.1);
  T += dt;
  // u nástupiště zastaví přesně, jinak brzdí a rozjíždí se plynule
  const cil = v.cil != null ? Math.min(chce * RYCHLOST, Math.sqrt(Math.max(0, 2 * 2.6 * (v.cil - v.s))) + 0.05) : chce * RYCHLOST;
  v.v += clamp(cil - v.v, -6 * dt, 2.1 * dt);
  if (v.cil != null && v.cil - v.s < 0.06) v.v = 0;
  const n = naladaVenku();
  nebe.setHex(n.haze).multiplyScalar(1.6);
  v.tik(dt, clamp(tma() * 1.15 - 0.1, 0, 1), G.me.px, T, nebe, n.snow);
  if (!G.e.reziser && !G.e.lamps.includes(v.lampy[0])) G.e.lamps = [...G.e.lamps, ...v.lampy];
  // kola na spojích: čím rychleji, tím častěji
  if (v.v > 0.6 && (klap -= v.v * dt) <= 0) {
    klap = 12.5;
    audio.sfx('koleje', { vol: 0.1 + 0.12 * (v.v / RYCHLOST) });
  }
}
/** Venku je opravdu noc, uvnitř svítí kamna a lampy: tím víc je vlak domov. */
export function naladaVlaku(m: Mood): Mood {
  if (!naVlaku()) return m;
  const n = tma();
  return { ...m, hemI: m.hemI * (1 - n * 0.42), sunI: m.sunI * (1 - n * 0.3), hazeA: Math.min(m.hazeA, 0.4), vig: m.vig * (0.8 + 0.3 * n) };
}
