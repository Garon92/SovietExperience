// Nabídka u každého hořícího ohně: ohřát se a vařit.
import type { Mk, Ui } from './ui';
import { S } from '../core/state';
import { ohneKolem } from '../game/ohen';

export function znackyOhne(ui: Ui, y: number): Mk[] {
  const G = ui.G,
    zima = S.warm < 97,
    o: Mk[] = [];
  for (const { p, T, h, d } of ohneKolem(G as any, G.floor ? 8 : 15)) {
    const k = p.x + ',' + p.z,
      v = y + Math.min(h, 1.7) + 0.7,
      u = (pak: () => unknown) => (r?: boolean) => void G.act(T, true, () => void pak(), r);
    // stejně jako u kamen: komu je zima, ohřeje se, a vařit se tu dá vždycky
    if (zima) o.push({ k: 'sud' + k, p: [p.x, v, p.z], ic: 'fire', c: 'p', l: 'Ohřát se', f: u(() => G.warmUp()) });
    if (!zima || d < 7)
      o.push({ k: 'svar' + k, p: [p.x + 0.4, v - (zima ? 0.5 : 0), p.z - 0.3], ic: 'kotlik', c: '', l: 'Vařit', f: u(() => ui.hrnec()) });
  }
  return o;
}
