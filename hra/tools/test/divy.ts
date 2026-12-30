// Malá místa se světlem: postaví se na nich opravdu všechno, co k nim patří? Věc, která se nevejde, tiše zmizí i se svým světlem.
import { over, konec } from './svet';
import { DIVY, MALE } from '../../src/world/divy';
import { PROPS, type PropKind } from '../../src/world/props';
import { rng } from '../../src/core/rng';
for (const [k, D] of Object.entries({ ...DIVY, ...MALE }))
  for (let s = 1; s < 25; s++) {
    const plno = new Map<string, string>();
    D.f(
      (q, x, z, ry = 0) => {
        // skutečný dům: šest na šest a před dveřmi tři dlaždice volno
        const d = q === '#jurta' ? { w: 6, d: 9, solid: true } : PROPS[q as PropKind];
        if (q === '#jurta') z += 1.5;
        else if (q[0] === '#') return;
        over(!!d, `${k}: věc ${q} neexistuje`);
        if (!d) return;
        const sw = Math.abs(Math.round(Math.sin(ry))) === 1,
          w = sw ? d.d : d.w,
          h = sw ? d.w : d.d,
          x0 = Math.round(x - w / 2),
          z0 = Math.round(z - h / 2);
        let kdo = '';
        for (let b = z0; b < z0 + h; b++) for (let a = x0; a < x0 + w; a++) kdo ||= plno.get(a + ',' + b) || '';
        over(!kdo, `${k}: ${q} na ${x.toFixed(1)}/${z.toFixed(1)} se nevejde, stojí tam ${kdo}`);
        over(x0 >= -1 && z0 >= -1 && x0 + w <= D.w + 1 && z0 + h <= D.h + 1, `${k}: ${q} přečnívá z místa ${D.w}×${D.h}`);
        if (d.solid && !kdo) for (let b = z0; b < z0 + h; b++) for (let a = x0; a < x0 + w; a++) plno.set(a + ',' + b, q);
      },
      rng(s * 7919)
    );
  }
konec();
