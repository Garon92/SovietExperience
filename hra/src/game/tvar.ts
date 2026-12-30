// Tvář žije: vousy rostou, vlasy šednou. Plnovous hřeje, ale plynovka s ním netěsní.
import type { Hra } from './base';
import type { Podoba } from '../render/portret/slozit';
import { S, dayN, it, volne } from '../core/state';
import { nakladK } from './obchod';
import { dejUc } from './ucinky';
import { vedle } from './veci';
import { odpracuj, stranou } from './prace';
const RUST = ['ne', 'strniste', 'kratke', 'plne', 'dlouhe'] as const,
  DNI = [0, 4, 14, 28, 60],
  stupen = () => {
    const v = S.tvar.vousy || 'ne',
      i = RUST.indexOf(v as any);
    return i < 0 ? 1 : i;
  };
/** Jak postava vypadá teď: podoba z pasu a na ní to, co má opravdu na sobě. */
export function podoba(): Podoba {
  const q = S.eq,
    // věci na hlavu mají na portrétu jiná jména než na postavě
    hl = q.hlava && (({ cepice: 'kulich', brigadyrka: 'kepka' } as any)[it(q.hlava).look!] || it(q.hlava).look),
    te = q.telo && (it(q.telo).look as any),
    ob = q.oblicej && (it(q.oblicej).look as any);
  return {
    ...S.tvar,
    zena: S.zena ? 1 : undefined,
    svetlo: 'foto',
    cepice: hl || (S.tvar.cepice === 'kapuce' && te === S.tvar.odev ? 'kapuce' : 'ne'),
    odev: te || 'svetr',
    ...(ob ? { maska: ob } : {})
  };
}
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
  // roky přidává to, co člověk sám zažil: kdo svět převzal, začíná od svého prvního dne a na barvě vlasů nezáleží
  if (S.stats.stafeta) S.stats.prisel ??= d;
  const tu = d - (S.stats.prisel || 1) + 1,
    sed = tu >= 120 ? 6 : tu >= 50 ? 5 : 0,
    vek = tu >= 120 ? 3 : tu >= 50 ? 2 : 0;
  if (vek > (t.vek ?? 1)) {
    t.vek = vek as 2;
    nova = true;
  }
  if (sed > (t.barva ?? 1)) {
    t.barva = sed as 5;
    nova = true;
    N.push(sed === 6 ? 'Hlava bílá jako tundra' : 'První šediny. Kdo by se divil');
  }
  if (nova) G.fotoZnovu();
}
export const muzeOholit = () => !S.zena && stupen() > 0;
/** Stačí doušek vody a chvilka. */
export function oholit(G: Hra) {
  if (!muzeOholit() || G.poSmrti()) return;
  // jen voda, na kterou se odsud dosáhne: batoh, doma sklad, venku auto u nohou
  const z = stranou([S.inv, ...vedle(G).map(nakladK)], [['voda', 1]]);
  if (!z) return void G.ui.toast(volne(S.store, 'voda') ? 'Voda je doma, u sebe žádnou nemáš' : 'Chce to trochu vody', 'water', -1);
  if (!odpracuj(G, 10, z)) return;
  S.tvar.vousy = 'ne';
  S.stats.holeni = dayN();
  dejUc('vyspany', 120);
  G.fotoZnovu();
  G.ui.toast('Jako znovu narozený', 'knife', 1);
  G.save();
}
