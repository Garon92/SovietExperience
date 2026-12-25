// Počasí musí sedět s teploměrem: v mrazu neprší, v teple nesněží, teplota nikde neskočí.   node tools/test/spust.mjs pocasi
import { KRAJE } from '../../src/data/kraje';
import { boureDne, cityS, obdobi, pocasi, S, setS, SNEZI, storm, temp, teplota } from '../../src/core/state';
const chyby: string[] = [],
  chyba = (s: string) => chyby.push(s),
  KROK = 10,
  DNI = 57;
for (const K of KRAJE) {
  const dny = { dest: new Set<number>(), snih: new Set<number>(), mlha: new Set<number>(), prach: new Set<number>(), vanice: new Set<number>() },
    T = [0, 1, 2, 3].map(() => [99, -99]);
  for (const seed of [77, 4242, 90210]) {
    setS({ cities: { a: { kraj: K.id, seed, name: K.id } }, city: 'a', seed, t: 0, zna: [], stats: {} } as any);
    let min = teplota(0);
    for (let t = 0; t < DNI * 1440; t += KROK) {
      S.t = t;
      const p = pocasi(),
        x = teplota(),
        b = storm(),
        kde = `${K.id} ${seed} den ${Math.floor(t / 1440) + 1} ${Math.floor((t % 1440) / 60)} h`,
        den = Math.floor(t / 1440) + seed * 1000;
      if (Math.abs(x - min) > 0.9) chyba(`${kde}: teplota skočila o ${(x - min).toFixed(1)}`);
      min = x;
      const o = T[obdobi()];
      o[0] = Math.min(o[0], temp());
      o[1] = Math.max(o[1], temp());
      if (p.druh === 'dest' && temp() < 0) chyba(`${kde}: prší při ${temp()}°`);
      if (p.druh === 'snih' && temp() > 1) chyba(`${kde}: sněží při ${temp()}°`);
      if (p.druh === 'mlha' && temp() > 18) chyba(`${kde}: mlha při ${temp()}°`);
      if (p.druh === 'mlha' && p.sila > 0.1 && temp() > -30 && t % 1440 > 16.5 * 60) chyba(`${kde}: mlha k večeru`);
      if (b > 0.5 && temp() > 0) chyba(`${kde}: vánice při ${temp()}°`);
      if (p.druh === 'snih' && !b && p.sila > SNEZI) chyba(`${kde}: sněžení silné jako vánice`);
      if (p.sila > 0.25 && p.druh) dny[b ? 'vanice' : p.druh].add(den);
    }
    for (let d = 1; d <= DNI; d++) if (boureDne(d) >= 0 && d < 2) chyba(`${K.id}: vánice hned první den`);
  }
  if (!cityS()) chyba('chybí město');
  const n = (k: keyof typeof dny) => ((dny[k].size / (3 * DNI)) * 28).toFixed(1);
  console.log(
    `${K.id.padEnd(8)} dní v roce: déšť ${n('dest')}, sníh ${n('snih')}, vánice ${n('vanice')}, mlha ${n('mlha')}, prach ${n('prach')}   ` +
      T.map((o, i) => ['zima', 'jaro', 'léto', 'podzim'][i] + ` ${o[0]} až ${o[1]}°`).join(', ')
  );
}
console.log(chyby.length ? `CHYB ${chyby.length}\n${chyby.slice(0, 12).join('\n')}` : 'OK');
if (chyby.length) process.exit(1);
