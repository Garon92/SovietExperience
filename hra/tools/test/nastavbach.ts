// Na hráčových strojích, pásech a krámu nesmí nic vyrůst: ani auto pod sněhem, ani závěj, ani to, co se ve městě objeví s ročním obdobím.
import { S } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { STROJE } from '../../src/world/stroje';
import { PROPS, propBox } from '../../src/world/props';
import { mistoKramu } from '../../src/game/kram';
import { postav } from '../../src/game/svet';
import { nova, over, konec } from './svet';

const DRUHY = ['sklad', 'pec', 'lis', 'sklenik', 'generator', 'kotel'].filter(k => k in STROJE),
  SEMINKA = [4242, 777, 31, 9001];
let vanic = 0,
  aut = 0,
  strojuV = 0,
  kramu = 0,
  hledani = 0;
for (const m of ['vorkuta', 'jakutsk', 'norilsk', 'saratov', 'murmansk', 'tula'])
  for (const seed of SEMINKA) {
    const { G } = nova(m, seed),
      r = rng(seed + 5),
      Y = G.yard,
      c = G.c,
      kde = `${m}/${seed}`;
    S.t = 8 * 1440 + 720;
    // krám napřed: vybírá si místo sám
    const k = mistoKramu(G, 1);
    // pás rovnou z poloviny dvora a stroje všude, kam se vejdou: na dvoře má být plno
    const P: [number, number][] = [];
    for (let z = 2; z < G.city.h; z += 1) for (let x = 2; x < G.city.w; x += 1) if (Y.inZone(x, z)) P.push([x, z]);
    r.shuf(P);
    const kr = k && propBox({ k: 'kram1', x: k[0], z: k[1], ry: 0 } as any);
    for (const [x, z] of P.slice(0, 2500)) {
      const d = r.pick(DRUHY);
      if (kr && x > kr.x - 6 && x < kr.x + kr.w + 1 && z > kr.z - 6 && z < kr.z + kr.h + 4) continue;
      if (!Y.why(d, x, z, 0)) Y.put(d, x, z, 0);
      else if (!Y.why('sloup', x, z) && !Y.belt(x, z)) Y.lay(x, z, r.int(0, 3));
    }
    Y.index();
    c.yard = Y.y;
    if (k) {
      S.kram = {
        m: c.id,
        p: [k[0], k[1], 0],
        l: 1,
        jm: 'A',
        b: 0,
        Z: [],
        c: {},
        d: {},
        t: S.t,
        pov: 40,
        D: [],
        dn: [0, 0, 0, 0],
        den: 1,
        ch: {},
        pr: {},
        ob: [],
        dl: []
      } as any;
      kramu++;
    }
    strojuV += c.yard!.m.length;
    const zkus = (co: string, vlastni = true) => {
      const E = postav(c),
        D = E.dvur!(),
        bez = E.dvur!(true);
      over(D.size > 20, `${kde}: dvůr má jen ${D.size} políček`);
      if (k) over(D.size > bez.size, `${kde}: krám na dvoře nezabírá nic`);
      for (const p of E.props) {
        if (p.off) continue;
        const q = propBox(p),
          ja = !!(p as any).kram,
          M = ja ? bez : D;
        let na = 0;
        for (let z = Math.floor(q.z); z < q.z + q.h; z++)
          for (let x = Math.floor(q.x); x < q.x + q.w; x++) if (E.lvl.in(x, z) && M.has(E.lvl.i(x, z))) na++;
        // co bylo ve městě odjakživa a dá se přes to přejít, na to hráč stavět smí
        const odjakziva = E.props.indexOf(p) < E.stale! && !(PROPS as any)[p.k].solid;
        over(!na || odjakziva, `${kde}, ${co}: ${p.k} stojí na ${ja ? 'strojích' : 'stavbách'} (${na} políček)`);
        if (p.k === 'zavej_auto') aut++;
      }
      hledani++;
      return E;
    };
    for (const den of [2, 9, 16, 23]) {
      S.t = (den - 1) * 1440 + 720;
      delete S.van;
      delete S.povan;
      zkus(`den ${den}`);
    }
    for (const od of [60, 2000]) {
      S.t = 3 * 1440 + 720;
      S.van = { od: S.t - od, do: S.t + 3000, kr: c.kraj, dal: 1e9, b: [], zac: 1 } as any;
      const E = zkus(`vánice ${od}`);
      over((E.van || 0) % 10 > 0, `${kde}: vánice ve městě není vidět`);
      vanic++;
    }
    delete S.van;
    S.povan = { d: S.t - 600, od: S.t - 4000, kr: c.kraj! };
    zkus('po vánici');
    delete S.povan;
    delete S.kram;
  }
over(DRUHY.length >= 4, `druhů strojů jen ${DRUHY.length}`);
over(aut > 20, `aut pod sněhem bylo jen ${aut}`);
over(strojuV > 300, `strojů stálo jen ${strojuV}`);
over(kramu > 15, `krámů stálo jen ${kramu}`);
console.log(`vánic ${vanic}, aut pod sněhem ${aut}, strojů ${strojuV}, krámů ${kramu}, měst postaveno ${hledani}`);
konec();
