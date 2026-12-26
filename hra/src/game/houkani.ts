// Houkání vlaku: každý stroj má svůj hlas a ostatní lokomotivy v soupravě mu po chvilce odpoví.
import { audio } from '../audio/audio';
import { hlasV, lokV } from '../data/tuning';

/** Jak hluboko který stroj houká. */
const VYSKA: Record<string, number> = { motorova: 1.32, parni: 1, vlak: 0.92, obrneny: 0.84, kolos: 0.72 };
export function zahoukej(a: { t: string; up?: string[] } | null | undefined, vol = 0.6, up = a?.up) {
  const z = hlasV(up),
    { vpredu, vzadu } = lokV(up);
  audio.sfx(z, { vol, rate: VYSKA[a?.t || ''] ?? 1 });
  [...vpredu, ...vzadu]
    .slice(0, 3)
    .forEach((t, i) =>
      setTimeout(() => audio.sfx(z, { vol: vol * (0.55 - i * 0.12), rate: (VYSKA[t] ?? 1) * [0.94, 1.07, 0.88][i], tlum: 0.25 }), 700 + i * 520)
    );
}
