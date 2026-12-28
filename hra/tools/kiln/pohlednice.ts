// Zkušební stránka pohlednic: window.par(id, semínko) vyfotí dvojici „tehdy“ a „teď“ stejným kódem, jaký běží ve hře,
// v náhodně postaveném světě. Náhled všech dělá tools/kiln/pohlednice.mjs; do hry se odtud nic nepeče.
import { Engine, MOODS } from '../../src/render/engine';
import { makeMesto } from '../../src/world/mesto2';
import { CityView } from '../../src/world/cityview';
import { casti, domuCasti, povahaCasti } from '../../src/data/mista';
import { POHLED, POHLEDY, pohMesto } from '../../src/data/pohlednice';
import { fotoTed, fotoTehdy } from '../../src/world/pohlednice';
import { dominanty, zaber } from '../../src/world/pohmista';
import { hash } from '../../src/core/rng';
import type { Estate } from '../../src/world/estate';
const e = new Engine(document.getElementById('app')!);
const mesto = (id: string, sem: number, obd: 0 | 1 | 2 | 3, ruin: number): Estate => {
  const p = POHLED[id],
    M = pohMesto(p);
  const E = makeMesto((hash(p.m + sem) % 1e6) + 11, {
    kraj: M.kraj,
    vel: 2,
    n: domuCasti(p.m),
    cast: Math.max(0, casti(M.id).indexOf(p.m)),
    povaha: povahaCasti(p.m),
    jm: (M as { ru?: string }).ru?.toUpperCase(),
    obd,
    tags: M.tags,
    ruin
  });
  dominanty(E, p.m, false, obd === 2 ? undefined : () => mesto(id, sem, 2, ruin));
  return E;
};
Object.assign(window, {
  e,
  VSE: POHLEDY.map(p => p.id),
  /** Vrátí [tehdy, teď, zpráva]; teď = zima, ruiny a tma, nebo den. */
  async par(id: string, sem = 1, nal: 'den' | 'soumrak' | 'noc' = 'soumrak', W = 420, H = 280) {
    const p = POHLED[id],
      E = mesto(id, sem, 0, 0.5),
      Z = zaber(E, p);
    if (!Z) return ['', '', 'nic'];
    const t0 = performance.now(),
      a = (await fotoTehdy(e, mesto(id, sem, 2, 0.5), Z, p, W, H)).toDataURL('image/webp', 0.9),
      t1 = performance.now(),
      c = new CityView(e, E);
    c.revealAll();
    e.lamps = E.lamps;
    e.setMood(MOODS[nal], 0.01);
    e.frame(0.02);
    e.frame(0.02);
    const b = fotoTed(e, Z, W, H).toDataURL('image/webp', 0.9);
    c.dispose();
    e.lamps = [];
    return [a, b, `${Math.round(t1 - t0)} ms, kryto ${Math.round(Z.kryto * 100)} %`];
  }
});
