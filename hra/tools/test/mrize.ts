// Mříže: čelo cely a zbrojnice do chodby je mříž s dveřmi, nikde nestojí u zdi jako nábytek. Je skrz ni vidět a dá se střílet,
// ale neprojde se, nedosáhne přes ni ruka a hráče za ní si soupeř všimne až zblízka. A teplo oblečení má všude stupně.
import { boj, konec, nova, over } from './svet';
import { DOMY, pudorysy } from '../../src/world/domy';
import { Floor } from '../../src/world/interior';
import { E_MRIZ, E_OPEN } from '../../src/world/level';
import { SKRZ_MRIZ, skrzMriz } from '../../src/game/plizeni';
import { hash, rng } from '../../src/core/rng';
import { ITEMS } from '../../src/data/items';
import { S, add, mk } from '../../src/core/state';
import { facts } from '../../src/ui/kit';
import { cisla } from '../../src/ui/vycisli';
import { rozdily } from '../../src/ui/porovnej';
import { FOES, MOD } from '../../src/data/rules';

nova('vorkuta', 5);
const kde: Record<string, number> = {};
for (const kind of ['veznice', 'laborator', 'kasarna', 'urad', 'sklad'] as const)
  for (let s = 0; s < (kind === 'veznice' ? 14 : 8); s++) {
    const d = DOMY[kind],
      r = rng(hash(kind + 'mr' + s)),
      floors = r.int(...d.p),
      pl = pudorysy(kind, r, 1, floors, {}),
      T = pl.patra?.[0] || pl.tpl,
      b = {
        ...{ id: s, kind, x: 0, z: 0, dir: 0, L: T[0].rows[0].length, D: T[0].rows.length, floors },
        ...{ ...pl, secW: 16, seed: r.int(1, 1e9), ruin: 0.4, no: 12, styl: 'sever', y0: 0, name: d.n?.[0] }
      } as any;
    for (let f = -(pl.pod?.length ? 1 : 0); f < T.length; f++) {
      const F = new Floor(b, 0, f, 700 + s, { kraj: 'sever' } as any) as any,
        L = F.lvl,
        od = f > 0 ? F.down?.at || F.up?.at : F.exit?.[1] || F.up?.at,
        jm = `${kind} ${s}/${f}`;
      over(!F.puts.some((p: any) => p.k === 'mriz'), `${jm}: mříž stojí jako nábytek`);
      for (const q of L.doors) F.setDoor(q, false);
      for (const R of F.rooms.filter((q: any) => q.type === 'cela' || q.type === 'zbrojnice')) {
        let celo = 0,
          zdi = 0;
        for (const [x, z] of R.cells)
          for (const [dx, dz] of [
            [0, 1],
            [0, -1],
            [1, 0],
            [-1, 0]
          ]) {
            const Q = L.in(x + dx, z + dz) && F.room(x + dx, z + dz);
            if (!Q || !/^chodba/.test(Q.type)) continue;
            const dv = L.doorAt(x, z, dx, dz);
            if (dv) over(dv.mriz, `${jm}: dveře do ${R.type} nejsou mřížové`);
            else L.edge(x, z, dx, dz) === E_MRIZ ? celo++ : zdi++;
            if (!L.free(x, z) || !L.free(x + dx, z + dz)) continue;
            const a = [x, z] as [number, number],
              c = [x + dx, z + dz] as [number, number];
            over(!L.los(a, c) && L.los(a, c, true) && L.zaMrizi(a, c), `${jm}: skrz mříž se má vidět, ale nesahat`);
            if (!dv) over((L.path(a, c)?.length ?? 99) !== 1, `${jm}: mříží se prošlo`);
            over(skrzMriz({ lvl: L, me: { x, z } }, { x: c[0], z: c[1] }) === SKRZ_MRIZ, `${jm}: za mříží má být hráč hůř vidět`);
          }
        over(!zdi, `${jm}: ${R.type} má do chodby zeď místo mříže`);
        if (celo) kde[R.type] = (kde[R.type] || 0) + 1;
        const volne = R.cells.filter((c: any) => L.free(...c));
        if (od)
          over(
            volne.some((c: any) => L.mine(() => L.path(od, c, { shut: true })) != null),
            `${jm}: do ${R.type} se nedá dojít`
          );
      }
      for (const q of L.doors)
        if (q.mriz) {
          F.setDoor(q, true);
          over(L.edge(q.x, q.z, q.side === 'N' ? 0 : -1, q.side === 'N' ? -1 : 0) === E_OPEN, `${jm}: mřížové dveře se neotevřely`);
        }
      F.dispose();
    }
  }
over(kde.cela > 20, `cely s mříží: ${kde.cela}`);

// boj přes mříž: pistole ano, nůž ne, a z obou stran stejně
for (const [i, skrz] of [
  ['pistole', true],
  ['nuz', false]
] as const) {
  const { f, G, postav } = boj() as any;
  G.lvl.mrize = true;
  for (let z = 0; z < 7; z++) G.lvl.setEdge(3, z, 'W', E_MRIZ);
  const u = postav(Object.keys(FOES)[0], 3);
  S.eq.zbran = Object.assign(mk(i), ITEMS[i].mag ? { a: ITEMS[i].mag } : {});
  if (ITEMS[i].ammo) add(S.inv, mk(ITEMS[i].ammo!, 20));
  const d = f.d();
  over(f.dostane(2, 3, u, d) === skrz, `${i} přes mříž: ${skrz ? 'má' : 'nemá'} zasáhnout`);
}

// teplo oblečení: každé okno ho píše ve stupních
over(MOD.heat[1] === '°', 'bonus k teplu nemá stupně');
const teple = Object.keys(ITEMS).filter(i => ITEMS[i].heat);
over(teple.length > 20, `teplých věcí je ${teple.length}`);
for (const i of teple) {
  const t = facts(mk(i)).find(x => x.startsWith('teplo'));
  over(!!t && /\d°$/.test(t), `${i}: v popisu „${t}"`);
  const c = cisla({}, ITEMS[i]).find(x => x.n === 'teplo')!;
  over(/°$/.test(c.x) && c.u === '°', `${i}: ve srovnání „${c.x}" a změna „${c.u}"`);
}
for (const [a, b] of [
  ['kozich', 'vatnik'],
  ['vatnik', 'kozich']
]) {
  const r = rozdily(mk(a), mk(b)).find(x => x.cs === 'teplo');
  over(!!r && /\d°$/.test(r.o), `${a} proti ${b}: „${r?.o}"`);
}
konec();
