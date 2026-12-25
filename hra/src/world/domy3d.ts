// Která skořápka patří ke kterému domu. Domy bez kraje (první generace) staví pořád panelak.ts.
import { Bld, buildShell, Skorapka } from './panelak';
import { BYDLENI } from './domy-bydleni';
import { VEREJNE } from './domy-verejne';
import { skorapkaVeze } from './moskva-vez';
export function skorapka(b: Bld, cold = false): Skorapka {
  if (b.vez != null) return skorapkaVeze(b);
  // dům v rukou hráče: čím je na tom líp, tím míň je na něm znát válka; u bytového domu musí být spravené všechny vchody
  const k = b.stav?.k ?? [0],
    f = b.styl ? BYDLENI[b.kind] : undefined,
    v = b.styl ? VEREJNE[b.kind] : undefined,
    K = f ? Math.min(...k) : Math.max(...k),
    B = K ? { ...b, ruin: b.ruin * [1, 0.8, 0.3, 0.1, 0][K] } : b;
  return (f ?? v ?? buildShell)(B, cold);
}
