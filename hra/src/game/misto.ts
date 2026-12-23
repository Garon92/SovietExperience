// Místa ve městě, kam se dá poslat jedním klikem z mapy: tržiště, auta, nádraží, nádrž…
import type { Hra } from './base';
import { S, cityS } from '../core/state';
import type { P2 } from '../world/level';
import { autaTu } from './obchod';
export interface Misto {
  id: string;
  cs: string;
  ic: string;
  p: P2;
  t: string;
}
export function mista(G: Hra): Misto[] {
  const o: Misto[] = [],
    C = G.city,
    t = C.spots.find(s => s.t === 'trh');
  if (t) o.push({ id: 'trh', cs: 'Tržiště', ic: 'scales', p: [t.x, t.z], t: 'Zboží, zakázky a peníze.' });
  const a = C.spots.find(s => s.t === 'auta') || C.spots.find(s => s.t === 'garaze');
  if (a)
    o.push({ id: 'auta', cs: 'Autoplac', ic: 'truck', p: [a.x, a.z], t: autaTu().length ? 'Stojí tu tvoje auta.' : 'Auta na prodej a na cestu.' });
  for (const s of C.spots)
    if ((s as any).cs) o.push({ id: s.t, cs: (s as any).cs, ic: (s as any).ic || 'eye', p: [s.x, s.z], t: (s as any).tx || '' });
  return o;
}
/** Dojde na místo a otevře, co tam je. */
export function dojdi(G: Hra, id: string) {
  const m = mista(G).find(x => x.id === id);
  if (!m) return;
  const jdi = () =>
    G.act(
      [
        [m.p[0], m.p[1]],
        [m.p[0] + 1, m.p[1]],
        [m.p[0], m.p[1] + 1],
        [m.p[0] - 1, m.p[1]],
        [m.p[0], m.p[1] - 1]
      ],
      true,
      () => otevri(G, id),
      true
    );
  if (!G.floor) return jdi();
  const F = G.floor;
  if (G.units.some(u => u.side === 'zly' && u.vis && u.st !== 'mrtvy')) return G.ui.toast('Teď ne', 'threat', -1);
  if (!(F.b.id === cityS().base.b && F.sec === cityS().base.sec) && F.f !== 0) return G.ui.toast('Nejdřív vyjdi ven', 'exit', -1);
  G.exit();
  const t0 = performance.now(),
    t = setInterval(() => {
      if (performance.now() - t0 > 5000) return clearInterval(t);
      if (G.floor || G.lock) return;
      clearInterval(t);
      setTimeout(jdi, 260);
    }, 60);
}
export function otevri(G: Hra, id: string) {
  if (G.mode !== 'volno') return;
  if (id === 'trh') G.ui.trh();
  else if (id === 'auta') G.ui.auta();
  else if (id === 'rampa') G.ui.rampa();
  else if (id.startsWith('trafo')) G.ui.trafo(+id.slice(5));
}
void S;
