// U čeho se dá venku i v cizím domě ohřát a uvařit: jen u věci, která opravdu hoří.
import { hori } from '../world/hori';
import { PROPS } from '../world/props';
import type { Prop } from '../world/estate';
import type { P2 } from '../world/level';
import type { Hra } from './base';
import { ciziVec, dlazdice } from './venku';
import { naVlaku } from './souprava';

/** Jak daleko od ohně ještě hřeje. */
const DOSAH = 3.4;
/** Ohně, mezi kterými je pár kroků, jsou jedno místo. */
const SPOLU = 5;
type Ohen = Prop & { room?: number };
const krok = (G: Hra, p: { x: number; z: number }) => Math.hypot(p.x - G.me.x - 0.5, p.z - G.me.z - 0.5);
/** Co kolem hoří. Doma a ve vlaku má hráč vlastní kamna, u cizích se bez pozvání nevaří. */
function horiTu(G: Hra): Ohen[] {
  const F = G.floor;
  if (!F) return G.city.props.filter(hori);
  if (naVlaku() || G.isHome()) return [];
  return (F.puts as unknown as Ohen[]).filter(p => hori(p) && !ciziVec(G, p));
}
/** Oheň, u kterého hráč právě stojí. */
export function uOhne(G: Hra): Ohen | undefined {
  const tady = G.floor?.room(G.me.x, G.me.z)?.id;
  let o: Ohen | undefined;
  for (const p of horiTu(G)) if (krok(G, p) < DOSAH && (!G.floor || p.room === tady) && (!o || krok(G, p) < krok(G, o))) o = p;
  return o;
}
export interface MistoOhne {
  /** nejbližší z nich: u něj visí nabídka */ p: Ohen;
  /** kam se dá dojít: k tomu ohni, ke kterému vede cesta */ T: P2[];
  /** jak vysoko je plamen */ h: number;
  d: number;
}
/** Ohně kolem hráče. Skupina sudů vedle sebe je jedno místo, ne pět stejných nápisů. */
export function ohneKolem(G: Hra, r: number): MistoOhne[] {
  const zbyva = horiTu(G).filter(p => krok(G, p) < r && (!G.floor || G.visRooms.has(p.room!))),
    o: MistoOhne[] = [];
  while (zbyva.length) {
    const L = [zbyva.pop()!];
    for (let i = 0; i < L.length; i++)
      for (let j = zbyva.length - 1; j >= 0; j--)
        if (zbyva[j].room === L[i].room && Math.hypot(zbyva[j].x - L[i].x, zbyva[j].z - L[i].z) <= SPOLU) L.push(...zbyva.splice(j, 1));
    L.sort((a, b) => krok(G, a) - krok(G, b));
    o.push({ p: L[0], T: L.flatMap(q => dlazdice(q)), h: PROPS[L[0].k].h, d: krok(G, L[0]) });
  }
  return o.sort((a, b) => a.d - b.d);
}
