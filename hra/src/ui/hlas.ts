// Hlasy lidí: mumlání beze slov ke každé replice. Vypíná se v nastavení.
import { audio } from '../audio/audio';
import { clamp } from '../core/rng';
import { volby } from './menu';
/** Výška podle člověka, nálada podle vztahu, délka podle textu. */
export function promluv(o: { id: string | number; f?: boolean; vek?: number }, text = '', nalada = 0, vol = 0.5) {
  if (!volby.hlasy || !text || text === '…') return;
  audio.hlas(o.id, { zena: o.f, vek: o.vek, nalada: clamp(nalada, -1, 1), n: clamp(Math.round(text.length / 8), 2, 10), vol });
}
