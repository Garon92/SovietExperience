// Podzemí je zmenšený obraz města: šachta vede dole tam, kam poklop nahoře, dál je dál, a nikdo tam nepotká příhody z bytů.
import { konec, nova, over } from './svet';
import { DRUHY_P, mestaP, podzemiM } from '../../src/data/podzemi';
import { kamPoklop } from '../../src/game/podzemi';
import { Floor } from '../../src/world/interior';

/** Postaví město a porovná plán chodeb s poklopy na ulici. */
function zmer(id: string, seed: number) {
  const { G } = nova(id, seed),
    pz = G.c.pz;
  if (!pz) return void over(false, id + ': podzemí se nepostavilo');
  const B = G.city.blds[pz.b],
    F = new Floor(B, pz.sec, -2, seed, { biome: 'tundra', danger: 1, pz } as any),
    out = G.city.entries.find(q => q.b === pz.b && q.sec === pz.sec)!.out,
    stred = (R: { x0: number; x1: number; z0: number; z1: number }) => [(R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2],
    s0 = stred(F.rooms.find(q => q.type === 'schody')!),
    L = F.rooms.filter(q => (q.type as string) === 'p_sachta').map(stred),
    E = G.city,
    // příhoda z bytu dole nesmí přijít
    f0 = G.floor;
  G.floor = F;
  over(!G.prihoda('dum', 1) && !G.prihoda('vytah', 1), id + ': dole se nehrají příhody z domu');
  const met = Object.keys(G.c.met).length;
  G.entered([pz.b, pz.sec, -2, 1].join('/'));
  over(Object.keys(G.c.met).filter(k => k.startsWith('ev:')).length <= met, id + ': chodba není byt');
  // popisek žebříku sedí k tomu, co je nahoře nejblíž, a každý poklop má vlastní
  const J = pz.p.map((_: unknown, i: number) => kamPoklop(G, i));
  over(new Set(J).size === 3 && J.every((t: string) => /^U [a-zá-ž]/.test(t)), `${id}: poklopy se jmenují ${J.join(', ')}`);
  J.forEach((t: string, i: number) => {
    const n = /U domu ([^,]+)/.exec(t)?.[1],
      // pěšky, ne vzdušnou čarou: dům za řekou není u poklopu
      K = G.city.lvl.kroky(Math.round(pz.p[i][0]), Math.round(pz.p[i][1]) + 1),
      dal = (q: any) => {
        const n = K[G.city.lvl.i(...(q.out as [number, number]))];
        return n < 0 ? 999 : n;
      },
      cislo = (q: any) => String(G.city.blds[q.b].no),
      jine = J.filter((_: string, k: number) => k !== i).map((x: string) =>
        x.startsWith('U tvého domu') ? String(G.city.blds[G.c.base.b].no) : /U domu ([^,]+)/.exec(x)?.[1]
      ),
      nej = Math.min(...G.city.entries.filter((q: any) => !jine.includes(cislo(q))).map(dal)),
      muj = Math.min(...G.city.entries.filter((q: any) => cislo(q) === n).map(dal));
    // dům v popisku je ten nejbližší, který si nevzal jiný poklop
    if (n) over(muj <= nej, `${id}: ${t} je ${Math.round(muj)} kroků od poklopu ${i}, nejbližší dům ${Math.round(nej)}`);
  });
  G.floor = f0;
  const P = pz.p.filter(Boolean);
  return {
    sachet: L.length,
    poklopu: P.length,
    nejbliz: Math.min(...P.flatMap((a, i) => P.slice(i + 1).map(b => Math.hypot(a[0] - b[0], a[1] - b[1])))),
    S: L.slice(0, P.length).map(([x, z], i) => {
      const d = [x - s0[0], z - s0[1]],
        n = [P[i][0] - out[0], P[i][1] - out[1]],
        r = Math.abs(Math.atan2(d[1], d[0]) - Math.atan2(n[1], n[0])),
        c = [out[0] + d[0] * 4, out[1] + d[1] * 4];
      return {
        i,
        uhel: (Math.min(r, 2 * Math.PI - r) * 180) / Math.PI,
        krat: Math.hypot(n[0], n[1]) / Math.hypot(d[0], d[1]),
        okraj: c[0] < 10 || c[1] < 10 || c[0] > E.w - 10 || c[1] > E.h - 10
      };
    })
  };
}

const M = mestaP(),
  dil = +(process.argv[2] || 0);
let stesnane = 0;
for (const [i, id] of M.entries()) {
  if (dil && i % 2 !== dil - 1) continue;
  const v = zmer(id, 4242 + i);
  if (!v) continue;
  over(v.sachet === 3 && v.poklopu === 3, `${id}: tři šachty a tři poklopy`);
  for (const s of v.S) {
    // za okraj města poklop nemůže: tam zůstane jen směr do správné půlky
    over(s.uhel < (s.okraj ? 95 : 40), `${id}: šachta ${s.i} vede jinam (${Math.round(s.uhel)}°)`);
    if (!s.okraj) over(s.krat > 2 && s.krat < 6.5, `${id}: šachta ${s.i} je ${s.krat.toFixed(1)}× dál než dole`);
  }
  if (v.nejbliz < 6) stesnane++;
  over(v.nejbliz >= 9, `${id}: dva poklopy ${v.nejbliz.toFixed(0)} dlaždic od sebe`);
}
over(stesnane < 3, `${stesnane} měst má poklopy na jedné hromadě`);
for (const d of Object.keys(DRUHY_P) as (keyof typeof DRUHY_P)[])
  over(
    M.some(m => podzemiM(m) === d),
    d + ': je v nějakém městě'
  );
konec();
