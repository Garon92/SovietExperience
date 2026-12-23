// Tvář žije: vousy rostou, vlasy šednou. Plnovous hřeje, ale plynovka s ním netěsní.
import type { Hra } from './base';
import { S, dayN, spend } from '../core/state';
import { dejUc } from './ucinky';
const RUST = ['ne', 'strniste', 'kratke', 'plne', 'dlouhe'] as const,
  DNI = [0, 4, 14, 28, 60],
  stupen = () => {
    const v = S.tvar.vousy || 'ne',
      i = RUST.indexOf(v as any);
    return i < 0 ? 1 : i;
  };
export const plnovous = () => !S.zena && stupen() >= 3;
/** Každé ráno: co přibylo od včerejška. */
export function denTvare(G: Hra, N: string[]) {
  const t = S.tvar,
    d = dayN();
  let nova = false;
  if (!S.zena) {
    S.stats.holeni ??= d - DNI[stupen()];
    const k = DNI.filter(x => x <= d - S.stats.holeni).length - 1;
    if (k > stupen()) {
      t.vousy = RUST[k];
      nova = true;
      if (k === 2) N.push('V zrcadle na tebe kouká zarostlý chlap');
      if (k === 3) N.push('Plnovous hřeje, ale plynovka netěsní');
    }
  }
  const sed = d >= 120 ? 6 : d >= 50 ? 5 : 0;
  if (sed > (t.barva ?? 1)) {
    t.barva = sed as 5;
    t.vek = Math.max(t.vek ?? 1, sed === 6 ? 3 : 2) as 2;
    nova = true;
    N.push(sed === 6 ? 'Hlava bílá jako tundra' : 'První šediny. Kdo by se divil');
  }
  if (nova) G.fotoZnovu();
}
export const muzeOholit = () => !S.zena && stupen() > 0;
/** Stačí doušek vody a chvilka. */
export function oholit(G: Hra) {
  if (!muzeOholit()) return;
  if (!spend([S.inv, S.store], 'voda', 1)) return void G.ui.toast('Chce to trochu vody', 'water', -1);
  S.tvar.vousy = 'ne';
  S.stats.holeni = dayN();
  dejUc('vyspany', 120);
  G.pass(10, {});
  G.fotoZnovu();
  G.ui.toast('Jako znovu narozený', 'knife', 1);
  G.save();
}
