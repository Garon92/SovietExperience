// Nový domov: nad vchodem chytne žárovka a od téhle chvíle se bydlí tady.
import type { Hra } from './base';
import { S } from '../core/state';
import { misto } from '../data/mista';
import { audio } from '../audio/audio';
import type { P2 } from '../world/level';
import { prijelo, tadyNe, zacniTady } from './stehovani';
import { maDomov } from './svet';

/** Domov je odteď tady. Když tu hráč ještě nemá zabydlený byt, zabydlí napřed ten, ve kterém stojí. */
export async function bydletTady(G: Hra, byt?: number): Promise<boolean> {
  if (G.lock) return false;
  G.ui.close();
  if (G.mode !== 'volno') return false;
  if (byt != null && !maDomov(G.c) && !(await G.settle(byt))) return false;
  if (!zacniTady(G)) return (G.ui.toast(tadyNe(G) || 'Teď to nejde', 'home', -1), false);
  G.prekresli();
  audio.sfx('light_on');
  G.lit();
  const e = !G.floor && G.city.entries.find(e => e.b === G.c.base.b && e.sec === G.c.base.sec);
  if (e) nadDvermi(G, e.out as P2);
  G.ui.banner('Nový domov', misto(S.city)!.cs);
  if (prijelo().vozy.some(v => v.beden != null)) G.ui.toast('Náklad je pořád ve voze. Vylož ho do nového skladu', 'truck');
  G.ui.hud();
  G.music();
  G.checkGoals();
  G.save();
  return true;
}
/** Nad vchodem blikne a chytne žárovka: okna bytu můžou koukat na druhou stranu a světlo má být vidět vždycky. */
function nadDvermi(G: Hra, [x, z]: P2) {
  const l = { x: x + 0.5, y: 2.7, z: z + 0.5, color: 0xffb45c, int: 0, dist: 13, flicker: 0.04 },
    t0 = performance.now(),
    krok = () => {
      const t = (performance.now() - t0) / 1000;
      l.int = t > 0.95 ? 21 : (t > 0.12 && t < 0.22) || (t > 0.45 && t < 0.6) || t > 0.8 ? 15 : 1.5;
      if (t < 1) requestAnimationFrame(krok);
    };
  // mezi lampy města: vydrží, dokud se odsud neodjede
  G.city.lamps.push(l);
  G.outLamps();
  krok();
}
