// Hráčův vlak zevnitř jako místo: jedna dlouhá chodba z vagonů. Co je venku za okny, kreslí jizda-vlaku.ts.
import { Stavitel } from './stavitel';
import type { Estate } from './estate';
import { zeme } from './stavebnice';
import { MUSTEK, VAG_D, VAG_L, vlakTed } from '../data/vagony';
/** Kde vlak v téhle prázdné krajině stojí. */
export const VLAK_X = 8,
  VLAK_Z = 10;
/** Kolik metrů měří vagony i s můstky. */
export const delkaVlaku = (n: number) => MUSTEK + n * (VAG_L + MUSTEK) - MUSTEK;
export function postavVlak(seed: number, kraj: string, obd: number, vag: string[], up: string[] = []): Estate {
  vlakTed.vag = vag;
  vlakTed.up = up;
  const m = new Stavitel(seed, delkaVlaku(vag.length) + VLAK_X * 2, VLAK_Z + VAG_D + 10, zeme(kraj, obd), kraj, 0, 1);
  m.dum('souprava', VLAK_X, VLAK_Z, 0, { p: 1, ruin: 0, tesne: true });
  const E = m.E;
  E.start = [VLAK_X, VLAK_Z + VAG_D + 1];
  E.obd = obd;
  E.typ = 'souprava';
  E.vlastni = true;
  E.home = { b: 0, sec: 0, floor: 0, flat: 1 };
  return E;
}
