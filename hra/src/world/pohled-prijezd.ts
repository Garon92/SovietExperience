// První pohled na nové město: ze tmy nad střechami se kamera snese až k očím a udělá pár kroků.
import type { Game } from '../game/game';
import { temp } from '../core/state';
import { audio } from '../audio/audio';
import { nocVenku } from './jeviste';
import { dohledej, naladaOci } from './pohled-ven';
import type { VolbyPohledu, Zaber } from './oci';
import { hladce, hladceji, hlava, li, V3 } from './pohled-ramy';
import { SEZ } from './sezona';

/** Kouká se stejným směrem jako shora: domy mají jen ty stěny, které hra ukazuje. */
const SMER = (5 * Math.PI) / 4,
  VEJIR = [-0.6, -0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45, 0.6],
  OCI = 1.72,
  KROKU = 3.6;
/** Místo poblízk hráče, odkud je vidět mezi domy: uprostřed volno, po stranách něco stojí. */
function kde(G: Game): { x: number; z: number; a: number } | null {
  const L = G.city.lvl;
  let nej: { x: number; z: number; a: number } | null = null,
    nejS = 0;
  for (let dx = -16; dx <= 16; dx += 2)
    for (let dz = -16; dz <= 16; dz += 2) {
      const x = Math.floor(G.me.px + dx) + 0.5,
        z = Math.floor(G.me.pz + dz) + 0.5;
      if (!L.in(x | 0, z | 0) || !L.free(x | 0, z | 0)) continue;
      for (const da of [-0.12, 0, 0.12]) {
        const a = SMER + da,
          cesta = [1, 2, 3, 4, 5, 6].every(d => L.free(Math.floor(x + Math.sin(a) * d), Math.floor(z + Math.cos(a) * d)));
        if (!cesta) continue;
        const U = VEJIR.map(q => dohledej(G, x, z, OCI, a + q, -1, 72)),
          domy = U.filter(d => d >= 9 && d < 58).length;
        if (domy < 4 || Math.min(...U) < 3.5 || Math.min(...U.slice(2, 7)) < 9) continue;
        const s = domy + Math.min(U[4], 60) / 16 - Math.hypot(dx, dz) * 0.06;
        if (s > nejS) ((nejS = s), (nej = { x, z, a }));
      }
    }
  return nej;
}
export function mesto(G: Game, _o: VolbyPohledu): Zaber | null {
  if (G.floor) return null;
  const v = kde(G);
  if (!v) return null;
  const e = G.e,
    sx = Math.sin(v.a),
    sz = Math.cos(v.a),
    noc = nocVenku(),
    n = naladaOci({ hazeA: 0.95, vig: 0.58 }),
    /** odkud kamera padá a za jak dlouho je dole */ VYS = 44,
    DOLU = 3.5;
  n.fog = Math.min(n.fog, 0.04);
  let krok = -1;
  return {
    s: [7.2, 5.6],
    nalada: n,
    pred: 17,
    kus: 62,
    kraj: [1.2, 0.5],
    tik(t) {
      const s = hladceji(0, DOLU, t),
        h = hlava(t, s),
        // napřed celé město, pak ulice; posledních pár metrů už se jde
        jde = Math.max(0, t - DOLU + 0.5),
        d = Math.min(KROKU, jde * 1.05),
        f = Math.floor(jde * 1.8),
        zhoup = jde > 0 && d < KROKU ? Math.abs(Math.sin(jde * 1.8 * Math.PI)) * 0.04 : 0,
        y = li(VYS, OCI, s) + zhoup + h.y,
        sklon = li(-0.62, 0.05, hladceji(0.3, 1, t / DOLU)),
        // z výšky je kamera kousek pozadu, aby ulice dole byla uprostřed
        zpet = li(VYS * 0.55, 0, s),
        p: V3 = [v.x + sx * (d - zpet) + h.x, y, v.z + sz * (d - zpet)],
        l: V3 = [p[0] + sx * 20, y + Math.tan(sklon) * 20 + h.ly * 0.5, p[2] + sz * 20 + h.lx * 0.5];
      if (jde > 0 && d < KROKU && f !== krok) {
        krok = f;
        audio.sfx(SEZ.snih > 0.3 && temp() < 2 ? 'step_snow' : 'step_floor', { vol: 0.4, rate: 0.92 + (f % 2) * 0.08 });
      }
      const sv = noc * hladce(DOLU - 0.9, DOLU, t);
      e.kuzely =
        sv > 0.02
          ? [
              {
                p: [p[0] - sz * 0.28, y - 0.42, p[2] + sx * 0.28],
                l: [p[0] + sx * 15 + Math.sin(t * 0.8) * 0.7, 0.3, p[2] + sz * 15 + Math.sin(t * 0.8) * 0.7],
                barva: 0xffe4b8,
                int: 24 * sv,
                uhel: 0.42,
                dal: 34,
                mlha: 0.26 * sv
              }
            ]
          : [];
      const vys = 1 - s;
      return {
        p,
        l,
        f: li(46, 54, s),
        roll: h.roll,
        near: 0.2,
        far: 620,
        opar: li(16, 60, vys),
        dal: li(95, 210, vys),
        vlocky: li(1.5, 1, vys),
        box: 34
      };
    }
  };
}
