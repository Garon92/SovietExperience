// Pomůcky společné malým místům a místům za hlasy: příjezdová cesta, porost okolo, obdélníky.
import { stopy } from './dvorky';
import type { Bld } from './panelak';
import type { P2 } from './level';
import type { Stavitel, Ctv } from './stavitel';
import type { KrajStav } from './stavebnice';
export const q = (x0: number, z0: number, x1: number, z1: number): Ctv => ({ x0, z0, x1, z1 });
export const kPrichodu = (m: Stavitel, b: Bld | null, kam: P2) => {
  if (b) m.odDveri(b, kam);
};
/** Cesta podél jižního okraje; po ní se přijede a vlevo pokračuje pryč. */
export function prijezd(m: Stavitel, z: number, o: { hlina?: boolean } = {}) {
  m.silnice(0, z, m.w, z + 6, { hlina: o.hlina, chodnik: false });
  const x = m.w - 12;
  m.E.auto = { x, z: z + 1.6, ry: Math.PI };
  m.zaber(x - 2.5, z + 0.6, x + 2.5, z + 2.6);
  m.E.start = [x - 4, z + 4];
  m.drzi(x - 8, z - 2, m.w, z + 8);
}
/** Co mohlo dojet mimo město: tramvaj ani trolejbus k benzince nedojede. */
export const auta = (K: KrajStav) => K.ulice.filter(k => k !== 'tramvaj' && k !== 'trolejbus');
/** Porost okolo a drobnosti, ať není prázdno. */
export function okolo(m: Stavitel, K: KrajStav, stromu: number, drob = 8, o: Ctv = q(2, 2, m.w - 2, m.h - 10)) {
  if (!m.E.vlastni) stopy(m, o, m.r.int(1, 2));
  m.poli(K.strom, o, stromu, { ry: () => m.r.f(0, 6) });
  m.poli('ker', o, Math.round(stromu * 0.6), { ry: () => m.r.f(0, 6) });
  m.poli(K.drob, o, drob);
}
