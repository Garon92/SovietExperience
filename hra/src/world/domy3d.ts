// Která skořápka patří ke kterému domu. Domy bez kraje (první generace) staví pořád panelak.ts.
import { Bld, buildShell, Skorapka } from './panelak';
import { BYDLENI } from './domy-bydleni';
import { VEREJNE } from './domy-verejne';
export function skorapka(b: Bld, cold = false): Skorapka {
  const f = b.styl ? (BYDLENI[b.kind] ?? VEREJNE[b.kind]) : undefined;
  return f ? f(b, cold) : buildShell(b, cold);
}
