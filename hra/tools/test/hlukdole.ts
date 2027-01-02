// POZOR, PROZRAZUJE: podzemí. Kdo slyší čerpadlo, startér nebo vodu, ten za nimi opravdu vyrazí, pokud tam vede cesta.
import { S } from '../../src/core/state';
import { DRUHY_P, mestaP } from '../../src/data/podzemi';
import { FOES } from '../../src/data/rules';
import { postav } from '../../src/game/svet';
import { Yard } from '../../src/game/yard';
import { Floor } from '../../src/world/interior';
import { fk } from '../../src/game/klice';
import * as P from '../../src/game/podzemi';
import { konec, nova, over, presun } from './svet';
type Pole = [number, number];
let slyselo = 0,
  slo = 0,
  nemohlo = 0,
  zavreno = 0,
  ticho = 0;
for (const m of mestaP()) {
  const { G } = nova('tula', 4242) as any;
  if (m !== 'tula') {
    G.load = () => ((G.c = S.cities[S.city]), (G.city = postav(G.c)), (G.yard = new Yard(G.c, G.city)));
    presun(G, m);
  }
  const pz = G.c.pz,
    b = G.city.blds[pz.b],
    F = (G.floor = new Floor(b, pz.sec, -2, G.c.seed, { kraj: G.c.kraj, ...G.svetlaPatra(b.id, pz.sec, -2) })),
    L = (G.lvl = F.lvl);
  G.vis = new Uint8Array(L.w * L.h);
  G.visRooms = new Set();
  G.occu = (x: number, z: number) => (G.me.x === x && G.me.z === z) || G.units.some((u: any) => u.x === x && u.z === z);
  G.house = () => ({ known: true, klid: 65 });
  G.foe = (id: keyof typeof FOES, uid: string, p: Pole, A: any[], _y: number, st: string) => {
    const u = {
      uid,
      foe: FOES[id],
      st,
      x: p[0],
      z: p[1],
      side: 'zly',
      a: { look: FOES[id].look[0] },
      path: [] as Pole[],
      t: 0,
      slys: 0,
      dist: () => 50,
      goto(c: Pole[]) {
        this.path = c;
      }
    };
    A.push(u);
    return u;
  };
  G.ui.busy = async () => true;
  P.obsadPodz(G, F, fk(b.id, pz.sec, -2, 1));
  P.vstupPodz(G, F);
  const slepi = G.units.filter((u: any) => u.foe?.slepy && u.side === 'zly'),
    voda = F.rooms.find(q => (q.type as string) === 'p_voda'),
    obch = P.obchvaty(F)[0];
  for (const k of [obch, 'stroj', 'klika', 'cerp'].filter(Boolean)) {
    const q = P.dole()! as any,
      tady = k === 'klika' ? 'stroj' : k,
      u0 = P.mistoU(F, tady);
    if (!u0) continue;
    q.cerpa = q.hluk = 0;
    q.obch = undefined;
    delete pz.vo;
    delete pz.sv;
    Object.assign(G.me, { x: u0[0], z: u0[1], px: u0[0] + 0.5, pz: u0[1] + 0.5 });
    for (const u of slepi) Object.assign(u, { path: [], lure: undefined, slys: 0, t: 0, honi: 0, st: 'klid' });
    const B = F.body![tady],
      v = k === obch && DRUHY_P[q.d as keyof typeof DRUHY_P].obch?.hluk === 'voda' && voda,
      zdroj: Pole = v ? [(voda!.x0 + voda!.x1) / 2, (voda!.z0 + voda!.z1) / 2] : [B[0], B[1]];
    if (k === 'stroj') await P.nahod(G, false);
    else if (k === 'klika') await P.nahod(G, true);
    else if (k === 'cerp') {
      pz.sv = 1;
      P.cerpej(G);
      P.tikPodz(G, 0.1);
    } else {
      await P.obejdi(G, k!);
      P.tikPodz(G, 0.1);
    }
    for (const u of slepi) {
      if (!(u.slys > 0)) {
        ticho++;
        over(!u.path.length, `${m} ${k}: nic neslyší, a jde`);
        continue;
      }
      over(k !== 'klika', `${m}: klikou se točí potichu`);
      slyselo++;
      // kam by se odsud dalo dojít
      const D = L.dosah(u.x, u.z, true);
      let jde = false;
      const [X, Z] = zdroj.map(Math.floor);
      for (let a = -7; a <= 7; a++)
        for (let c = -7; c <= 7; c++) jde ||= L.in(X + a, Z + c) && !!D[L.i(X + a, Z + c)] && !G.occu(X + a, Z + c) && L.free(X + a, Z + c);
      const kon = u.path.at(-1);
      if (!kon) {
        nemohlo++;
        if (!jde) zavreno++;
        // stát může jen ten, kdo tam dojít opravdu nemůže (cestu mu může zavřít i někdo, kdo stojí v chodbě)
        over(!jde || !L.path([u.x, u.z], [X, Z], { near: true, shut: true, busy: G.occu }), `${m} ${k}: slyší, cestu má, a stojí`);
        continue;
      }
      slo++;
      over(
        u.path.every((p: Pole) => p.every(Number.isInteger) && L.free(...p)),
        `${m} ${k}: jde mimo políčka`
      );
      over(Math.hypot(kon[0] - zdroj[0], kon[1] - zdroj[1]) < 17, `${m} ${k}: jde jinam, než kde to hučí`);
      // další bouchnutí ho uprostřed cesty neotočí
      const cil = kon.join();
      P.hluk(G, ...zdroj);
      over(u.path.at(-1)?.join() === cil, `${m} ${k}: při každém úderu mění směr`);
      u.path = [];
    }
  }
}
console.log(`slyšelo ${slyselo}, šlo ${slo}, nemělo kudy ${nemohlo} (z toho ${zavreno} odříznutých), neslyšelo ${ticho}`);
over(slo > slyselo * 0.6, `za hlukem vyrazí jen ${slo} z ${slyselo}`);
over(ticho > 10, 'klikou a dírou v potrubí se nic neutají');
konec();
