// Zkušební arch složených obličejů:  node tools/kiln/ksicht.mjs seznam.json .tmp/ksicht/neco.jpg
// a tváře lidí do hry:               node tools/kiln/lide.mjs
import './portraits';
import { CAST } from './portraits/cast';
import { sloz } from '../../src/render/portret/slozit';
import { tvarLidi, LIDI } from '../../src/render/portret/lide';
import type { Tvar } from '../../src/core/state';
let n = 0;
(window as any).ksicht = {
  LIDI,
  dej: (id: string, o: Tvar) => {
    CAST[id] = sloz(o);
    return ++n;
  },
  clovek: (i: number) => {
    CAST['l' + i] = sloz(tvarLidi(i));
    return 'l' + i;
  }
};
