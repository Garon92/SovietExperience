// Okno je okno ze všech stran: nic se na sklo nepověsí, květina ho nezazdí a než ho hráč zakryje skříní, hra to řekne.
import { Floor } from '../../src/world/interior';
import { PROPS } from '../../src/world/props';
import { NASTENNE } from '../../src/world/najemnici';
import { E_WIN } from '../../src/world/level';
import { postavOci } from '../../src/world/stropy';
import { konec, nova, over } from './svet';

const STRANY = [0, Math.PI / 2, Math.PI, -Math.PI / 2],
  VISI = ['mapa_svaz', 'kober_zed', 'hodiny_zed', 'fotky'].filter(k => NASTENNE.has(k) && (PROPS as any)[k]),
  VYSOKE = ['skrin', 'knihovna', 'lednice'],
  TENKE = ['kvetina', 'lampa'];
let skel = 0,
  zdi = 0,
  vpredu = 0,
  postaveno = 0;
over(VISI.length > 2, 'není co věšet');
for (const m of ['leningrad', 'vorkuta', 'samarkand', 'simferopol']) {
  const { G } = nova(m, 777) as any;
  let bytu = 0;
  for (const b of G.city.blds.filter((b: any) => !b.name && b.tpl?.length && b.floors > 2).slice(0, 7)) {
    const o = { kraj: G.c.kraj },
      A = new Floor(b, 0, 1, G.c.seed, o as any) as any;
    for (const f of A.byty ? A.flats.slice(0, 2) : []) {
      const postav = (P: any[]) => new Floor(b, 0, 1, G.c.seed, { ...o, own: new Set([f.n]), fixed: { [f.n]: P } } as any) as any,
        F = postav([]),
        L = F.lvl,
        okna: [number, number, 'S' | 'E'][] = [];
      F.oknaVpredu((x: number, z: number, s: 'S' | 'E') => F.room(x, z)?.flat === f.n && okna.push([x, z, s]));
      bytu++;
      // 1. na sklo nic, na plnou zeď ano
      for (const R of F.rooms.filter((r: any) => r.flat === f.n))
        for (const [x, z] of R.cells)
          for (const ry of STRANY) {
            const [dx, dz] = [Math.round(-Math.sin(ry)), Math.round(-Math.cos(ry))],
              sklo = L.edge(x, z, dx, dz) === E_WIN || okna.some(q => q[0] === x && q[1] === z && (q[2] === 'S' ? dz === 1 : dx === 1));
            over(F.okno(x, z, dx, dz) === sklo, `${m} ${b.id}/${f.n} ${x},${z}: okno ${F.okno(x, z, dx, dz)}, mělo být ${sklo}`);
            for (const k of VISI) {
              const d = (PROPS as any)[k],
                sw = Math.abs(dx) === 1,
                [w, h] = sw ? [d.d, d.w] : [d.w, d.d];
              let naSkle = false;
              for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) naSkle ||= L.in(x + i, z + j) && F.okno(x + i, z + j, dx, dz);
              const ne = F.smi(k, x, z, ry);
              if (naSkle) (skel++, over(ne, `${m} ${b.id}/${f.n}: ${k} visí přes sklo na ${x},${z}`));
              else if (!ne) zdi++;
            }
          }
      // 2. z očí zůstane oknem, ať před ním stojí cokoliv vlastního
      for (const [x, z, s] of okna.slice(0, 2))
        for (const k of [...TENKE, ...VYSOKE]) {
          const d = (PROPS as any)[k];
          if (d.w > 1 || d.d > 1 ? !L.in(x + 1, z) : false) continue;
          const P = postav([{ k, x: x + d.w / 2, z: z + d.d / 2, ry: Math.PI, seed: 1, room: F.room(x, z).id }]);
          if (!P.lvl.solid[P.lvl.i(x, z)]) continue;
          postaveno++;
          postavOci(P.proOci());
          const klic = [x, z, s].join();
          over(P.vpredu.has(klic), `${m} ${b.id}/${f.n}: ${k} zazdila okno ${klic}`);
          over(P.zastavene.has(klic) === VYSOKE.includes(k), `${m} ${b.id}/${f.n}: ${k} a závěs u okna ${klic}`);
          over(F.predOknem(k, x, z, 1, 1) === VYSOKE.includes(k), `${k}: upozornění na zakryté okno`);
          vpredu++;
        }
    }
  }
  over(bytu > 3, `${m}: prošlo jen ${bytu} bytů`);
}
over(skel > 200 && zdi > 200, `skel ${skel}, zdí ${zdi}`);
over(vpredu > 30, `postaveno před okno jen ${postaveno}`);
konec();
