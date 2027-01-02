// Světlo pod lampou je vidět zdálky a kdo jím projde, z toho je stín. Je to jen obraz: kdo koho vidí, se nemění.
import { S } from '../../src/core/state';
import { CLOVEK, jeVidet, koho, kruhy, stinOd, tvarStinu } from '../../src/game/stiny';
import { konec, nova, over } from './svet';

let stinu = 0,
  ulic = 0,
  zdi = 0;
for (const id of ['tula', 'vorkuta', 'jakutsk', 'irkutsk', 'murmansk', 'samarkand'])
  for (const seed of [4242, 1968]) {
    const { G } = nova(id, seed),
      L = G.city.lvl;
    S.t = Math.floor(S.t / 1440) * 1440 + 23 * 60;
    (G as any).lvl = L;
    (G as any).night = () => 1;
    const l = { x: 0, y: 6.7, z: 0, int: 60 };
    // lampa se postaví doprostřed volného místa v ulici
    for (let z = 20, n = 0; z < L.h - 20 && n < 6; z += 7)
      for (let x = 20; x < L.w - 20 && n < 6; x += 7) {
        if (!L.free(x, z)) continue;
        n++;
        ulic++;
        l.x = x + 0.5;
        l.z = z + 0.5;
        (G.city as any).lamps = [l];
        for (const d of [6, 10, 14, 24])
          for (const [a, b] of [
            [1, 0],
            [0, 1],
            [-1, 0],
            [0, -1]
          ]) {
            const mx = x + a * d,
              mz = z + b * d;
            if (!L.in(mx, mz) || !L.free(mx, mz)) continue;
            (G as any).me = { x: mx, z: mz, px: mx + 0.5, pz: mz + 0.5 };
            const pred = JSON.stringify((G as any).vis?.length || 0),
              K = kruhy(G as any);
            over(JSON.stringify((G as any).vis?.length || 0) === pred, 'obraz sahá na to, co hráč vidí');
            for (const i of K.keys()) {
              const X = i % L.w,
                Z = Math.floor(i / L.w);
              if (!L.los([mx, mz], [X, Z])) zdi++;
              if (Math.hypot(X - mx, Z - mz) > 16.01) over(false, `${id}: světlo je vidět z ${Math.hypot(X - mx, Z - mz)} polí`);
            }
            if (d === 24) over(!K.size, `${id}: lampa 24 polí daleko nesvítí`);
            else if (d <= 14 && L.los([mx, mz], [x, z])) over(K.size > 8, `${id}: na lampu ve vzdálenosti ${d} je vidět`);
            for (const [ux, uz] of [
              [x + 2, z],
              [x, z + 3]
            ]) {
              if (!L.in(ux, uz) || !L.free(ux, uz)) continue;
              const s = stinOd(G as any, [l], ux + 0.5, uz + 0.5);
              if (!s) continue;
              stinu++;
              over((ux - x) * s.dx + (uz - z) * s.dz > 0, 'stín míří od lampy');
              // celý stín leží na volné zemi
              for (let k = 0.3; k < s.d; k += 0.3) {
                const i = L.i(Math.floor(ux + 0.5 + s.dx * k), Math.floor(uz + 0.5 + s.dz * k));
                if (L.solid[i] && !L.low[i]) over(k + 0.35 > s.d, `${id}: stín prochází zdí`);
              }
              if (jeVidet(G as any, s, ux + 0.5, uz + 0.5)) over(Math.hypot(ux - mx, uz - mz) < 16 + 7, 'stín je vidět moc zdaleka');
            }
          }
      }
    // ve dne ani pod zhasnutou lampou nic
    (G as any).night = () => 0;
    over(!kruhy(G as any).size, 've dne se kruhy neukazují');
    over(!stinOd(G as any, [{ ...l, int: 1.6 }], l.x + 2, l.z), 'červená výstražná žárovka stín nevrhá');
    over(!stinOd(G as any, [l], l.x + 9, l.z), 'devět polí od lampy už stín není');
  }
over(!zdi, `světlo je vidět přes zeď (${zdi}×)`);
over(stinu > 100 && ulic > 30, `málo případů: ${stinu} stínů v ${ulic} ulicích`);
// zvíře nevrhá stín stojícího člověka: je nízký, krátký a má vlastní obrys
{
  const lvl = { in: () => true, i: () => 0, solid: [0], low: [0] } as any,
    l = { x: 0, y: 6.7, z: 0, int: 60 },
    telo = (kind: string, height: number) => ({ a: { look: { kind }, height } }) as any;
  for (const k of ['clovek', 'najemnik']) over(tvarStinu(telo(k, 1.8)) === CLOVEK, `${k}: má lidský stín`);
  for (const [k, h] of [
    ['krysa', 0.2],
    ['kocka', 0.4],
    ['pes', 0.7],
    ['vlk', 0.85],
    ['medved', 1.14],
    ['jelen', 1.42]
  ] as const) {
    const t = tvarStinu(telo(k, h));
    over(!!t.zvire && t.v < CLOVEK.v, `${k}: stín člověka`);
    for (const d of [1, 2.5, 4, 5.3]) {
      const s = stinOd({ lvl } as any, [l], d, 0, t),
        c = stinOd({ lvl } as any, [l], d, 0);
      over(!!s && !!c, `${k}: ${d} m od lampy bez stínu`);
      if (s && c) over(s.d < c.d * 0.95 && s.d >= 0.5, `${k}: ${d} m od lampy je stín dlouhý ${s.d}, člověka ${c.d}`);
    }
  }
}
const u = (o: object) => ({ vis: false, st: 'klid', side: 'zly', skryt: false, ...o }) as any;
over(koho(0 as any, u({})), 'cizí za dohledem');
for (const o of [{ vis: true }, { st: 'mrtvy' }, { side: 'druh' }, { skryt: true }]) over(!koho(0 as any, u(o)), `bez stínu: ${JSON.stringify(o)}`);
konec();
