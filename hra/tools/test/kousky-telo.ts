// Hráč, kterému čas plyne doopravdy, pro zkoušky spánku a čekání.
import { S, add, maxHp, mk } from '../../src/core/state';
import { Game } from '../../src/game/game';
import { dejUc } from '../../src/game/ucinky';

const bez = () => {};
/** Hráč, kterému čas plyne doopravdy: tělo, kamna i účinky, jen dvůr a obraz stojí. */
export const teloZ =
  (nova: (kde: string, seed: number) => any) =>
  (o: any = {}) => {
    const q = nova(o.kde || 'vorkuta', 171995),
      { G } = q,
      P: any = Game.prototype;
    for (const k of [
      'pass',
      'passPo',
      'useky',
      'odhad',
      'chybiMi',
      'krokCekani',
      'pockej',
      'pockejPo',
      'tok',
      'warmFlow',
      'telo',
      'ozareni',
      'maska',
      'poSmrti',
      'hurt',
      'night',
      'warn',
      'spi',
      'rad'
    ])
      if (P[k]) Object.defineProperty(G, k, { value: P[k], writable: true, configurable: true });
    let smrti = 0;
    Object.assign(G, {
      ...{ radT: 1, low: new Set(['warm', 'water', 'food', 'nrg']), yard: null, isHome: () => !!o.doma, fireNear: () => false },
      ...{ rad: () => o.zar || 0, newDay: bez, ranoTed: bez, die: () => (smrti++, (G.mode = 'konec')), flowing: false },
      floor: o.doma ? { b: { id: G.c.base.b }, sec: G.c.base.sec, f: G.c.base.floor, lvl: { id: 'x' }, rooms: [], map: [] } : null,
      house: () => ({ klid: 90 })
    });
    S.t = 1440 * 29 + (o.h ?? 8) * 60;
    if (o.kamna) G.c.stations.kamna = o.kamna;
    Object.assign(S, { food: 80, water: 80, warm: 40, nrg: 60, rad: 0, hp: maxHp() }, o.S || {});
    for (const [i, n] of o.zas || []) add(S.store, mk(i, n));
    for (const [u, m] of o.uc || []) dejUc(u, m);
    if (o.S?.hp == null) S.hp = maxHp();
    return { ...q, smrti: () => smrti };
  };
