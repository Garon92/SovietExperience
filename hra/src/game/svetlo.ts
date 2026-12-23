// Rozsvícení města: kamera odletí nahoru, od trafostanice se rozběhne vlna lamp a oken.
import type { Hra } from './base';
import { S } from '../core/state';
import { misto, obecM } from '../data/mista';
import { zhasnute, rozsvitLampu } from '../world/pridane';
import { rozsvit, rozsv, jeHlavni } from './moc';
import { fk } from './game';
import { audio } from '../audio/audio';
import { wait } from './units';
import { DAR } from '../data/moc';
import { KRAJ } from '../data/kraje';
import { MESTO } from '../data/cities';
/** Zapne město, ve kterém hráč stojí. Vrátí, jestli se to povedlo. */
export async function rozsvitScena(G: Hra): Promise<boolean> {
  const id = obecM(S.city);
  if (G.floor || G.mode !== 'volno' || G.lock || !rozsv(G, id).jde) return false;
  const E = G.city,
    me = G.me,
    x0 = me.px,
    z0 = me.pz,
    pred = new Map(G.view.lit);
  G.lock = true;
  G.me.path = [];
  G.ui.close();
  const v = rozsvit(G, id);
  // okna, která přibydou, protože se do města vracejí lidé
  G.lit();
  const po = new Map(G.view.lit);
  G.view.setLit(pred);
  audio.sfx('pojistky');
  G.me.play('search');
  await wait(700);
  audio.sfx('clank');
  G.e.flash = 0.35;
  const dal = Math.min(Math.hypot(E.w, E.h) * 0.36, 62),
    ppm = Math.max(8.5, G.basePpm() * 0.4);
  G.scena = { x: x0 + (E.w / 2 - x0) * 0.35, z: z0 + (E.h / 2 - z0) * 0.35, ppm };
  audio.sfx('horn', { vol: 0.4 });
  await wait(900);
  // vlna: po vrstvách od místa, kde hráč stojí
  const L = zhasnute(E, x0, z0),
    B = E.blds.map(b => ({ b, d: Math.hypot(b.x + (b.dir ? b.D : b.L) / 2 - x0, b.z + (b.dir ? b.L : b.D) / 2 - z0) })).sort((a, b) => a.d - b.d),
    ted = new Map(pred),
    krok = Math.max(7, dal / 11);
  for (let r = krok, i = 0, j = 0, n = 0; (i < L.length || j < B.length) && n < 40; r += krok, n++) {
    const zm = new Set<string>();
    while (i < L.length && Math.hypot(L[i].x - x0, L[i].z - z0) < r) {
      rozsvitLampu(E, L[i]);
      zm.add(Math.floor(L[i].x / 38) + '/' + Math.floor(L[i].z / 38));
      i++;
    }
    for (const k of zm) {
      const [a, b] = k.split('/').map(Number);
      G.view.rechunk({ x: a * 38 + 1, z: b * 38 + 1 });
    }
    let okna = false;
    while (j < B.length && B[j].d < r) {
      const q = B[j++].b;
      for (const [k, c] of po)
        if (k.startsWith(q.id + '/') && !ted.has(k)) {
          ted.set(k, c);
          okna = true;
        }
    }
    if (okna) G.view.setLit(new Map(ted));
    // se světlem ustupuje i mlha
    G.view.reveal(x0, z0, r * 1.7);
    if (zm.size || okna) {
      G.outLamps();
      audio.sfx('light_on', { vol: Math.max(0.12, 0.6 - n * 0.05) });
    }
    await wait(n < 3 ? 210 : 130);
  }
  G.view.setLit(po);
  const m = MESTO[id];
  G.ui.banner(misto(id)!.cs + ' svítí', v.got.join(' · '));
  audio.slavnost('mesto');
  audio.sfx('potlesk', { vol: 0.5 });
  G.me.play('idle');
  await wait(2600);
  G.scena = null;
  G.lock = false;
  G.view.reveal(x0, z0, 60);
  G.packSeen();
  G.look2();
  G.ui.hud();
  if (v.kraj) {
    await wait(900);
    G.ui.banner(KRAJ[v.kraj].cs + ' svítí celý', DAR[v.kraj].cs + ': ' + DAR[v.kraj].t);
    audio.slavnost('kraj');
  } else if (jeHlavni(id)) G.ui.toast(`Hlavní město svítí. ${KRAJ[m.kraj].cs} je na dosah`, 'crown', 2);
  G.save();
  return true;
}
void fk;
