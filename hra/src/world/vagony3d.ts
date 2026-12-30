// Hráčovy vagony zvenku: zavřené vozy za lokomotivou na odstavné koleji a ve filmu z cesty.
import type { GB } from '../render/geo';
import { hash, rng } from '../core/rng';
import { VAG, VAG_L } from '../data/vagony';
import { stav } from './auta-dily';
import { kresliVuz } from './vozy-pancir';
/** Rozteč vozů za lokomotivou. */
export const ROZTEC = VAG_L + 0.75;
/** Nástupní plošina se schůdky a lampou mezi posledním strojem a prvním vozem. */
export const PLOSINA = 1.7;
/** Zavřený vůz se středem v x, koly na zemi. */
export function vuzZvenku(g: GB, id: string, x: number, o: { on?: boolean; up?: string[]; i?: number } = {}) {
  const v = VAG[id];
  if (!v) return;
  const s = hash(id + '#' + (o.i ?? Math.round(x))) & 1023;
  g.push();
  g.t(x, 0, 0);
  const r0 = g.r,
    r = (g.r = rng(s)),
    // okna podle toho, kde jsou uvnitř: tam se počítá od čela, model má čelo na +X; u dveří se uhnou
    okna = [...new Set(v.okna.map(q => Math.max(-4.15, Math.min(4.15, VAG_L / 2 - q - 0.5))))]
      .sort((a, b) => a - b)
      .filter((q, i, L) => !i || q - L[i - 1] > 0.92);
  kresliVuz(g, r, id, okna, stav(r, { on: !!o.on, st: 62, up: o.up }), { ...o, f: x });
  g.r = r0;
  g.pop();
}
/** Vagony za lokomotivou, která stojí středem v nule a dívá se doprava. Vrátí, kolik metrů za sebou táhne. */
export function soupravaZa(g: GB, delkaLok: number, vag: string[], o: { on?: boolean; up?: string[] } = {}) {
  vag.forEach((id, i) => vuzZvenku(g, id, -delkaLok / 2 - 0.5 - VAG_L / 2 - i * ROZTEC, { ...o, i }));
  return vag.length * ROZTEC;
}
