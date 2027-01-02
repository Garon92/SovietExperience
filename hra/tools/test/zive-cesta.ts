// Zkoušky cestování: dosah kolejí ze všech začátků a pohledy z očí všude a za každého počasí.
import { G as G0, spi } from './robot';
import { S, City, St, add, mk, has } from '../../src/core/state';
import { KRAJE } from '../../src/data/kraje';
import { CITIES } from '../../src/data/cities';
import { ITEMS } from '../../src/data/items';
import { STATIONS } from '../../src/data/rules';
import { VYZKUM } from '../../src/data/vyroba';
import { misto, kMestu, okoli } from '../../src/data/mista';
import { nove } from '../../src/game/cestuj';
import { postav, domov, jeOsada } from '../../src/game/svet';
import { Yard } from '../../src/game/yard';
import { sousedi, trate, klicTrati, opraveno, poKolejich, naTrati, useky } from '../../src/game/koleje';
import { objem } from '../../src/game/obchod';
import { kmM } from '../../src/game/doprava';
import { R, rng } from '../../src/core/rng';

const G = G0 as any;
export interface Pomoc {
  ano: (k: string) => void;
  vada: (t: string) => void;
  pozn: (t: string) => void;
  klid: () => Promise<void>;
}
/** Ze všech začátků se jde dostat na trať a po opravené trati všude, kam vede. */
export async function trateZeStartu(P: Pomoc) {
  const M = CITIES.map(c => c.id).filter(naTrati);
  S.trate = [];
  for (const [a, b] of useky()) trate().push(klicTrati(a, b));
  for (const k of KRAJE) {
    const s = kMestu(k.start),
      st = naTrati(s) ? s : M.slice().sort((a, b) => kmM(s, a) - kmM(s, b))[0],
      km = Math.round(kmM(s, st)),
      nejde = M.filter(m => m !== st && !poKolejich(st, m));
    P.ano('začátek a trať');
    if (km > 900) P.vada(`začátek ${s}: nejbližší nádraží je ${km} km daleko`);
    if (nejde.length > M.length * 0.12) P.vada(`začátek ${s}: po opravené trati se nedostane do ${nejde.length} z ${M.length} měst`);
    if (nejde.length) P.pozn(`začátek ${s} (nádraží ${st}, ${km} km): po kolejích nejde ${nejde.slice(0, 6).join(', ')}`);
  }
  for (const m of M) if (!sousedi(m).length) P.vada(`${m}: nádraží bez kolejí`);
  void R;
}
