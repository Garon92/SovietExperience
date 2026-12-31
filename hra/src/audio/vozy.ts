// Čím je co slyšet, když se rozjede a zastaví. Motor má jen to, co motor opravdu má: sáně táhnou psi a sobi, na kole běží řetěz.
import { AUT } from '../data/auta';
import { audio, type Sfx } from './audio';

/** [zvuk, hlasitost, rychlost, za kolik ms] */
export type Hraj = [Sfx, number, number?, number?][];
interface VuzZvuk {
  jed: Hraj;
  stuj: Hraj;
}
/** Co jede bez motoru. */
export const BEZ_MOTORU: Record<string, VuzZvuk> = {
  sane: {
    jed: [
      ['bark', 0.7],
      ['bark', 0.5, 1.12, 260],
      ['bark', 0.4, 0.9, 540],
      ['skluz', 0.8, 1, 420]
    ],
    stuj: [
      ['dobrzdi', 0.7],
      ['psi_ticho', 0.35, 1, 700]
    ]
  },
  sobi: {
    jed: [
      ['postroj', 0.8],
      ['skluz', 0.6, 0.92, 380]
    ],
    stuj: [
      ['dobrzdi', 0.6, 0.92],
      ['postroj', 0.35, 0.95, 350]
    ]
  },
  kolo: { jed: [['retez', 0.8]], stuj: [['spalky', 0.7]] },
  drezina: {
    jed: [
      ['drezina', 0.8],
      ['drezina', 0.75, 1.06, 620],
      ['drezina', 0.7, 1.12, 1160]
    ],
    stuj: [
      ['drezina', 0.5, 0.86],
      ['clank', 0.35, 0.8, 420]
    ]
  }
};
/** Pěšky: pár kroků a pak ticho. `snih` = co je pod nohama. */
const pesky = (snih: boolean): VuzZvuk => {
  const k: Sfx = snih ? 'step_snow' : 'step_floor';
  return {
    jed: [
      [k, 0.6],
      [k, 0.55, 1.05, 420],
      [k, 0.5, 0.97, 840]
    ],
    stuj: [
      [k, 0.45],
      [k, 0.3, 0.92, 380]
    ]
  };
};
const KUDY: Record<string, VuzZvuk> = {
  silnice: { jed: [['motor', 0.7]], stuj: [['pneu', 0.5]] },
  koleje: { jed: [['vlak', 0.7]], stuj: [['brzdy', 0.35]] },
  vzduch: { jed: [['vrtule', 0.7]], stuj: [['vrtule', 0.35, 0.8]] },
  voda: { jed: [['lod', 0.7]], stuj: [['horn', 0.3]] }
};
export const maMotor = (t?: string) => !!t && !BEZ_MOTORU[t];
export const zvukVozu = (t: string | undefined, snih = true): VuzZvuk => (!t ? pesky(snih) : BEZ_MOTORU[t] || KUDY[AUT[t].kudy]);
/** `k` = o kolik je to celé tišší. */
export function hrajVuz(co: keyof VuzZvuk, t: string | undefined, snih = true, k = 1) {
  for (const [z, vol, rate, za] of zvukVozu(t, snih)[co]) {
    const f = () => audio.sfx(z, { vol: vol * k, ...(rate && { rate }) });
    if (za) setTimeout(f, za);
    else f();
  }
}
