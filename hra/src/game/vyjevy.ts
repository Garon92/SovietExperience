// Výjevy v opuštěných budovách: jedna věta, když hráč poprvé vejde do místnosti, kde se něco stalo.
import type { Room } from '../world/interior';
import type { Game } from './game';
import { videlNoviny } from './vydani';
/** Zavolá se po každém kroku uvnitř. Uprostřed boje se nečte, věta počká na klid. */
export function uvidelVyjev(G: Game, r: Room | undefined) {
  const F = G.floor,
    V = F?.vyjev;
  if (!V || r?.id !== V.room || G.mode !== 'volno') return;
  const L = (G.c.vyj ||= []);
  if (L.includes(F!.lvl.id)) return;
  L.push(F!.lvl.id);
  videlNoviny(G, V.v.i, F!.lvl.id);
  G.ui.toast(V.v.t, 'eye', 1);
  G.xp(5);
}
