// Zastávka třináctky se stěhuje, otáčí a rozebírá. Kam ukazují ostatní zastávky, tam musí příští autobus opravdu přijet, a z přesunu nesmí
// být jízda navíc. Zastávka zády k silnici se otočí na místě, stavět novou netřeba.
import * as THREE from 'three';
import { S, add, mk } from '../../src/core/state';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { cenaU } from '../../src/data/ulice';
import { Game } from '../../src/game/game';
import { LIDI_LINKY, cenaLinky, kdeStavi, obnovLinku, procNejede, stavBusu, staviTu, tikLinka, uZastavky } from '../../src/game/linka';
import * as U from '../../src/game/mojeulice';
import { SPD } from '../../src/game/units';
import { jeZastavka, mrizka, predZast, trasaU } from '../../src/world/linka';
import type { Prop } from '../../src/world/estate';
import { konec, nova, over } from './svet';

const K = 'mozaika_zast' as const;
type M3 = [number, number, number];
/** Kde u silnice poblíž domu by zastávka stát mohla. */
function* mista(G: any): Generator<M3> {
  const E = G.city,
    [X, Z] = U.dvereU(G.c, E)!,
    M = mrizka(E);
  for (let d = 2; d <= 45; d++)
    for (let i = -d; i <= d; i++)
      for (const j of [-d, d])
        for (const [a, b] of [
          [i, j],
          [j, i]
        ])
          // prettier-ignore
          for (let r = 0; r < 4; r++) {
            const ry = [0, Math.PI / 2, Math.PI, -Math.PI / 2][r],
              x = X + a + (r % 2 ? 0 : 0.5),
              z = Z + b + (r % 2 ? 0.5 : 0),
              [nx, nz] = predZast({ ry });
            if (!E.lvl.in(Math.floor(x), Math.floor(z)) || M.silnice[E.lvl.i(Math.floor(x), Math.floor(z))]) continue;
            if (![3, 4, 5, 6].some(k => M.silnice[E.lvl.i(Math.floor(x) + nx * k, Math.floor(z) + nz * k)])) continue;
            if (U.smiU(G, K, x, z, ry)) continue;
            const T = trasaU(E, { x, z, ry }, M);
            if (T && !T.pr.length) yield [x, z, ry];
          }
}
/** Nechá autobus dojet až do daného stavu; vrátí, za jak dlouho, nebo −1. */
function jed(G: any, st: string, max = 160): number {
  SPD.sim = false as any;
  let i = 0;
  for (; i < max * 20; i++) {
    tikLinka(G, 0.05);
    if (i > 24 && stavBusu()?.st === st) break;
  }
  SPD.sim = true as any;
  return i < max * 20 ? i / 20 : -1;
}
const u = (T: { x: number; z: number } | [number, number] | null, [x, z]: M3) => {
  const q = Array.isArray(T) ? T : T && [T.x, T.z];
  return !!q && Math.hypot(q[0] - x, q[1] - z) < 0.6;
};
let stehovani = 0,
  otoceni = 0,
  zaJizdy = 0,
  rozebrano = 0;
for (const seed of [11, 4, 4242])
  for (const { start } of KRAJE_SVAZU) {
    if (stehovani >= 7) break;
    const { G } = nova(start, seed) as any,
      E = G.city,
      kdo = `${start}/${seed}`;
    Object.assign(G, {
      c: G.c,
      lvl: E.lvl,
      view: { rechunk() {}, root: new THREE.Group(), reveal() {} },
      night: () => 0.8,
      outLamps() {},
      solids() {},
      zadrz: () => () => {},
      mode: 'volno',
      dropProp: Game.prototype.dropProp,
      bezDvora: (f: () => void) => f(),
      npc: (o: any, p: any) => ({ id: o.id, x: p[0], z: p[1], path: [], goto() {}, dispose() {} })
    });
    G.e.kuzely = [];
    G.ui.cur = 'x';
    G.c.lidi = LIDI_LINKY;
    const doma = U.dvereU(G.c, E);
    if (!doma) continue;
    Object.assign(G.me, { x: doma[0], z: doma[1], px: doma[0], pz: doma[1] });
    const V: M3[] = [];
    for (const q of mista(G)) {
      if (V.every(v => Math.hypot(v[0] - q[0], v[1] - q[1]) > 20)) V.push(q);
      if (V.length > 1) break;
    }
    if (V.length < 2) continue;
    S.t = 17 * 1440 + 600;
    const postavZ = ([x, z, ry]: M3): Prop => {
      for (const [i, n] of cenaU(K)) add(S.store, mk(i, n));
      U.polozU(G, { k: K as any, seed: 5, novy: true }, x, z, ry, 1);
      return E.props[E.props.length - 1];
    };
    // zády k silnici: autobus by se sem nedostal, otočení na místě to spraví
    const [A, B] = V,
      zady: M3 = [A[0], A[1], Math.atan2(Math.sin(A[2] + Math.PI), Math.cos(A[2] + Math.PI))];
    let p: Prop;
    if (!U.smiU(G, K as any, ...zady) && !trasaU(E, { x: zady[0], z: zady[1], ry: zady[2] })) {
      p = postavZ(zady);
      const r = U.kSilnici(G, p);
      over(r !== undefined && Math.cos(r - A[2]) > 0.99, `${kdo}: zastávka zády k silnici se neotočí (${r})`);
      const n0 = S.store.reduce((a, s) => a + s.n, 0),
        ul = G.c.ulice.length,
        i = U.otocKSilnici(G, p);
      over(i >= 0 && !!trasaU(E, E.props[i]), `${kdo}: po otočení sem autobus pořád netrefí`);
      over(G.c.ulice.length === ul && S.store.reduce((a, s) => a + s.n, 0) === n0 && !G.c.vruceU, `${kdo}: otočení něco stálo`);
      p = E.props[i];
      otoceni++;
    } else p = postavZ(A);
    over(U.kSilnici(G, { ...p, k: 'lavicka' } as any) === undefined || jeZastavka(p), 'otáčí se jen zastávka');
    for (const [i, n] of cenaLinky(E)) add(S.store, mk(i, n));
    if (!obnovLinku(G, p)) {
      over(false, `${kdo}: linka se neobnoví`);
      continue;
    }
    over(jed(G, 'stoji') > 0 && u(kdeStavi(G), A), `${kdo}: první jízda nepřijela`);
    // přestěhuje se ve chvíli, kdy autobus ještě stojí u staré: dojede, a příště už staví jinde
    const behem = stehovani % 2 === 0;
    if (!behem) jed(G, 'nic');
    U.polozU(G, U.zvedniU(G, p)!, ...B);
    const q = E.props[E.props.length - 1] as Prop;
    over(stavBusu()!.st === (behem ? 'stoji' : 'nic'), `${kdo}: přesun hnul s autobusem`);
    over(u(kdeStavi(G), B) && staviTu(G.c, q), `${kdo}: po přesunu ukazuje na ${kdeStavi(G)}, zastávka je na ${B}`);
    over(u({ x: G.c.linka.z[0], z: G.c.linka.z[1] }, B), `${kdo}: linka si pamatuje staré místo`);
    if (behem) {
      zaJizdy++;
      over(u(stavBusu()!.T!.z.slice(0, 2) as [number, number], A), `${kdo}: vůz, který ještě stojí u staré zastávky, přišel o svoji trasu`);
      over(jed(G, 'nic') > 0, `${kdo}: rozjetý vůz neodjel`);
    }
    over(jed(G, 'jede', 30) < 0, `${kdo}: z přesunu je jízda navíc`);
    over(u(kdeStavi(G), B) && !procNejede(G), `${kdo}: po odjezdu ukazuje ${kdeStavi(G)}: ${procNejede(G)}`);
    S.t = 17 * 1440 + 18 * 60;
    over(jed(G, 'stoji') > 0, `${kdo}: večerní autobus nepřijel`);
    const d = uZastavky(G);
    over(
      d && Math.hypot(d[0] - B[0], d[2] - B[1]) < 12,
      `${kdo}: autobus stojí ${d && Math.hypot(d[0] - B[0], d[2] - B[1]).toFixed(0)} m od nové zastávky`
    );
    over(jed(G, 'nic') > 0, `${kdo}: večerní neodjel`);
    stehovani++;
    // rozebraná zastávka: ukazuje na jinou, která stojí, nebo přizná, že se nejede
    U.rozeberU(G, U.zvedniU(G, q)!);
    const k = kdeStavi(G);
    over(
      k ? E.props.some((z: Prop) => jeZastavka(z) && u(z, [k[0], k[1], 0])) : !!procNejede(G),
      `${kdo}: po rozebrání ukazuje na prázdné místo ${k}`
    );
    rozebrano++;
  }
over(stehovani > 4 && otoceni > 2 && zaJizdy > 1 && rozebrano > 4, `málo případů: ${[stehovani, otoceni, zaJizdy, rozebrano]}`);
konec();
