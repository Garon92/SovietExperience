// Co je z vlaku vidět a slyšet: krajina za okny, rozjezd a brzdění, kola na spojích.
import * as THREE from 'three';
import type { Game } from './game';
import { S, clamp, obdobi, sviti } from '../core/state';
import { audio } from '../audio/audio';
import { hash } from '../core/rng';
import { RYCHLOST, VlakVen, type Stanice } from '../world/jizda-vlaku';
import { misto, odVlaku } from '../data/mista';
import { AUT } from '../data/auta';
import { vrakZ, zastM } from '../data/zastavky';
import { opravenaZ } from './zastavky';
import { lokV, rychlU, stupen, upV } from '../data/tuning';
import { MUSTEK, VAG_L } from '../data/vagony';
import { VLAK_X } from '../world/souprava';
import { vezeCo } from './doprava';
import { jedeVlak, naVlaku, vlakJa } from './souprava';
import { odstavene } from './odstavna';
import { naladaVenku, tma } from './nebe';
import type { Mood } from '../render/engine';

let V: VlakVen | null = null,
  T = 0,
  klap = 0;
export const vlakVen = () => V;
/** Jméno a velikost města na cedule a nástupiště; zastávka uprostřed trati má vlastní podobu. */
export function stanice(id: string): Stanice | undefined {
  const m = misto(id) as { ru?: string; lidi?: number } | undefined;
  return m?.ru ? { jm: m.ru.toUpperCase(), lidi: m.lidi || 0, proud: sviti(id), odst: odstavene(id) } : undefined;
}
/** Při pohledu zvenku: jak blízko je kamera ke stroji (0 = u posledního vozu). */
export const kamera = { celo: 1 };
export function zrusObraz() {
  audio.vlak(null);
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
    up: upV(a),
    nak: Math.min(1, vezeCo(a) / (AUT[a.t].bedny || 1)),
    vag: a.vag || [],
    kraj: G.c.kraj || 'stred',
    obd: obdobi(),
    seed: (hash(a.id + S.vlak!.a + (S.vlak!.j?.kam || S.city)) % 99991) + 1,
    q: G.e.q
  });
  if (jedeVlak()) V.v = RYCHLOST * rychlU(a.up);
  else {
    // u zastávky na trati stojí venku ta zastávka, ne cizí nádraží
    const z = zastM(odVlaku(S.city));
    V.nastupiste(0, z?.typ, !!z && opravenaZ(z.id), false, stanice(odVlaku(S.city)), z && vrakZ(z.id));
  }
  G.e.scene.add(V.root);
  klap = 0;
}
/** Přišlo jiné roční období: ve stanici se krajina postaví znovu, za jízdy k němu patří všechno, k čemu vlak teprve dojede. */
export function obdobiObrazu(G: Game) {
  if (!V) return;
  if (jedeVlak()) return V.zmenObdobi(obdobi());
  zrusObraz();
  postavObraz(G);
}
const nebe = new THREE.Color();
/** Na titulu vlak potichu jede dál, nebo stojí ve stanici, podle toho, kde se hra zavřela. */
export function tikTitulu(dt: number) {
  if (!V || !naVlaku()) return;
  T += dt;
  V.v = jedeVlak() ? RYCHLOST * 0.7 : 0;
  nebe.setHex(0x8fa3bd);
  V.tik(dt, 1, 0, T, nebe, 0.4);
}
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
  const R = RYCHLOST * rychlU(vlakJa()?.up),
    cil = v.cil != null ? Math.min(chce * R, Math.sqrt(Math.max(0, 2 * 2.6 * (v.cil - v.s))) + 0.05) : chce * R;
  v.v += clamp(cil - v.v, -6 * dt, 2.1 * dt);
  if (v.cil != null && v.cil - v.s < 0.06) v.v = 0;
  const n = naladaVenku();
  nebe.setHex(n.haze).multiplyScalar(1.6);
  v.tik(dt, clamp(tma() * 1.15 - 0.1, 0, 1), G.me.px, T, nebe, n.snow);
  if (!G.e.reziser && !G.e.lamps.includes(v.lampy[0])) G.e.lamps = [...G.e.lamps, ...v.lampy];
  const a = vlakJa()!,
    odpr = stupen(a.up, 'odpr');
  const vag = a.vag || [],
    { vpredu, vzadu } = lokV(upV(a)),
    up = a.up || [];
  audio.vlak({
    t: a.t,
    v: v.v / RYCHLOST,
    stroj: stupen(up, 'stroj'),
    odpr,
    vpredu,
    vzadu,
    vag,
    kde: Math.floor((G.me.px - VLAK_X) / (VAG_L + MUSTEK)),
    pancir: stupen(up, 'pancir'),
    opan: stupen(up, 'opan'),
    zbrane: Math.max(stupen(up, 'ostr'), stupen(up, 'kulomet')),
    kamna: stupen(up, 'kamna'),
    retezy: up.includes('c:retezy'),
    ojety: clamp((70 - a.st) / 60, 0, 1),
    venku: !!G.e.reziser,
    celo: kamera.celo
  });
  // kola na spojích: čím rychleji, tím častěji
  if (v.v > 0.6 && (klap -= v.v * dt) <= 0) {
    klap = 12.5;
    audio.sfx('koleje', { vol: (0.1 + 0.12 * Math.min(1.2, v.v / RYCHLOST)) * [1, 0.85, 0.62, 0.4][odpr] });
  }
}
/** Venku je opravdu noc, uvnitř svítí kamna a lampy: tím víc je vlak domov. */
export function naladaVlaku(m: Mood): Mood {
  if (!naVlaku()) return m;
  const n = tma();
  return { ...m, hemI: m.hemI * (1 - n * 0.42), sunI: m.sunI * (1 - n * 0.3), hazeA: Math.min(m.hazeA, 0.4), vig: m.vig * (0.8 + 0.3 * n) };
}
