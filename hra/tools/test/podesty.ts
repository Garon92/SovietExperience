// Schodiště: obě ramena vedou na jednu podestu, sousední patra na sebe navazují a nikam nevede rameno, které nemá kam.
import { Floor } from '../../src/world/interior';
import { ramena } from '../../src/world/podesta';
import { CITIES } from '../../src/data/cities';
import { hloubkaV } from '../../src/world/domy';
import { over, konec, nova } from './svet';

const [cast, casti] = (process.env.CAST || '1/1').split('/').map(Number);
// města po celé mapě a k nim pár, kde má dům pobořený vchod
const M = [
  ...new Set([...CITIES.filter((_, i) => i % 24 === 5).map(c => c.id), 'vorkuta', 'kalinin', 'jakutsk', 'novosibirsk', 'izevsk', 'apatity', 'moskva'])
].filter((_, i) => i % casti === cast - 1);
const KC: Record<string, number> = {};
let pater = 0,
  dvojic = 0,
  zbytku = 0;
// ramena samotná: stupeň je schod, ne zeď ani rampa
for (const len of [2, 3])
  for (const f of [-2, -1, 0, 1, 4]) {
    const r = ramena(f, len);
    for (const [n, d, h] of [
      [r.nA, r.dA, r.P],
      [r.nB, r.dB, r.H - r.P]
    ]) {
      const s = h / n,
        t = d / (n - 1);
      over(s > 0.14 && s < 0.2, `rameno ${f}/${len}: stupeň vysoký ${s.toFixed(3)}`);
      over(t > 0.17 && t < 0.31, `rameno ${f}/${len}: stupeň hluboký ${t.toFixed(3)}`);
      over(d <= len - 0.5, `rameno ${f}/${len}: na podestu nezbylo místo`);
    }
    if (len === 3 && f === 0) over(r.P - 0.14 > 2.05, 'vchod: pod podestou se neprojde');
  }
for (const id of M) {
  const { G } = nova(id, 777) as any;
  // vchod, ze kterého zbylo jen přízemí, na mapě být nemusí: jeden si zboříme
  const cely = G.city.blds.find((b: any) => b.kind === 'p9' && !b.top && b.tpl.length > 1);
  if (cely) cely.top = cely.tpl.map((_: unknown, s: number) => (s ? cely.floors : 1));
  for (const b of G.city.blds)
    for (let s = 0; s < b.tpl.length; s++) {
      if (b.vez != null || b.kind === 'metro' || b.stanic != null) continue;
      const top = b.top?.[s] ?? b.floors,
        k = [b.kind, b.floors, b.dir, top < b.floors, s].join();
      if ((KC[k] = (KC[k] || 0) + 1) > 2) continue;
      const dno = Math.min(2, hloubkaV(b, s));
      let pred: any;
      for (const f of [...new Set([-dno, -1, 0, 1, 2, top - 2, top - 1])].filter(f => f >= -dno && f < top).sort((x, y) => x - y)) {
        const F = new Floor(b, s, f, G.c.seed, { gone: {}, kraj: G.c.kraj, vytah: top > 4 ? true : undefined } as any) as any,
          L = F.lvl,
          jm = `${id} ${b.kind} ${b.id}/${s}/${f}`,
          P = F.podesta,
          R = F.rooms.find((q: any) => q.type === 'schody');
        pater++;
        if (!R || f < -1) continue;
        over(!F.up || f < top - 1, `${jm}: schody nahoru z posledního patra`);
        if (f >= 0 && f < top - 1 && !P) over(!F.up || R.x1 - R.x0 < 3 || R.z1 - R.z0 < 4, `${jm}: schody bez podesty`);
        if (!P) {
          pred = undefined;
          continue;
        }
        if (top < b.floors && f === top - 1) {
          zbytku++;
          over(P.zbytek, `${jm}: po utrženém rameni nezbylo nic`);
        }
        const klic = (q: number[]) => q.join(),
          T = new Set([...(F.up?.tiles ?? []), ...(F.down?.tiles ?? []), ...P.dira, ...P.plno].map(klic));
        for (const p of Object.values(F.puts) as any[]) {
          if (p.room !== R.id && F.room(Math.floor(p.x), Math.floor(p.z)) !== R) continue;
          over(!T.has(klic([Math.floor(p.x), Math.floor(p.z)])), `${jm}: ${p.k} stojí na schodech nebo nad dírou`);
        }
        // kdo stojí na podlaze, dojde k oběma ramenům, ke dveřím i ven
        const V = R.cells.filter((q: any) => L.free(...q)),
          od = F.up?.at || F.down?.at,
          vid = new Set<string>();
        over(!!od && L.free(...od), `${jm}: u schodů není kde stát`);
        const fr = od ? [od] : [];
        if (od) vid.add(klic(od));
        while (fr.length) {
          const [x, z] = fr.pop()!;
          for (const [dx, dz] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ]) {
            const q = [x + dx, z + dz];
            if (vid.has(klic(q)) || F.room(...(q as [number, number])) !== R || !L.free(...(q as [number, number]))) continue;
            vid.add(klic(q));
            fr.push(q as [number, number]);
          }
        }
        const cile: [string, number[]][] = [
          ...(F.down ? [['dolů', F.down.at] as [string, number[]]] : []),
          ...(F.exit || []).filter((q: any) => F.room(...q) === R).map((q: any) => ['ven', q] as [string, number[]]),
          ...L.doors.flatMap((d: any) =>
            [[d.x, d.z], d.side === 'N' ? [d.x, d.z - 1] : [d.x - 1, d.z]]
              .filter(q => F.room(...(q as [number, number])) === R)
              .map(q => ['dveře', q] as [string, number[]])
          )
        ];
        for (const [co, q] of cile) over(vid.has(klic(q)), `${jm}: od schodů se nedojde (${co} ${q})`);
        over(
          V.every((q: any) => vid.has(klic(q))),
          `${jm}: kus chodby je odříznutý`
        );
        // sousední patra: stejné místo a stejná výška podesty
        // podzemí vlastních budov má svůj půdorys, na přízemí navazuje jen sklep pod vchodem
        if (pred && pred.F.f === f - 1 && F.down && (f > 0 || klic(pred.P.na(0, 0)) === klic(P.na(0, 0)))) {
          dvojic++;
          const A = pred.P;
          over(klic(A.na(0, 0)) === klic(P.na(0, 0)) && A.len === P.len && A.w === P.w, `${jm}: schodiště je jinde než o patro níž`);
          over(!!A.up && !!P.dn && Math.abs(A.up.P - P.dn.P) < 1e-9, `${jm}: ramena nevedou na stejnou podestu`);
          if (f > 0 && A.up && P.dn)
            over(Math.abs(pred.F.y + A.up.P - (F.y - (P.dn.H - P.dn.P))) < 0.011, `${jm}: podesta je shora jinde než zespodu`);
        }
        pred = { F, P };
      }
    }
}
over(casti > 1 || zbytku > 2, `pobořených vchodů jen ${zbytku}`);
console.log(`pater ${pater}, dvojic ${dvojic}, utržených ramen ${zbytku}`);
konec();
