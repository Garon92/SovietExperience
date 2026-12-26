// Durak: hra vždycky skončí, žádná karta se neztratí, nikdo nezahraje, co nesmí, a kdo hraje líp, vyhrává častěji.
import { rng } from '../../src/core/rng';
import { bije, kopie, rozdej, rozmysli, smi, vsechnyKarty, zahraj, type Styl } from '../../src/game/durak';

let zle = 0;
const ok = (o: string, b: boolean, t = '') => {
  if (!b) zle = process.exitCode = 1;
  if (!b || t) console.log(b ? '  ok   ' : 'CHYBA  ', o, t);
};
const NOR: Styl = { um: 0.55, odv: 0.5, svin: 0 },
  MIS: Styl = { um: 1, odv: 0.45, svin: 0 },
  ZAC: Styl = { um: 0.1, odv: 0.6, svin: 0 };
let nejvic = 0,
  tahu = 0;
function partie(S: Styl[], seed: number): number {
  const r = rng('durak' + seed),
    d = rozdej(S.length, r);
  let n = 0;
  while (d.konec === undefined) {
    if (++n > 1500) return (ok('partie skončí', false, 'seed ' + seed), -2);
    const L = smi(d),
      t = rozmysli(d, S[d.na], r);
    if (typeof t.co === 'number' && !L.includes(t.co)) return (ok('jen povolené karty', false, 'seed ' + seed), -2);
    if (t.co === 'dost' && !d.st.length) return (ok('nezačne se nicneděláním', false, 'seed ' + seed), -2);
    zahraj(d, t.co);
    if (vsechnyKarty(d) !== 36) return (ok('36 karet', false, 'seed ' + seed), -2);
    if (d.st.some(x => x.o !== undefined && !bije(d, x.o, x.u))) return (ok('přebíjí se podle pravidel', false), -2);
  }
  nejvic = Math.max(nejvic, n);
  tahu += n;
  return d.konec;
}
const soutez = (S: Styl[], n: number, od = 0) => {
  const L = S.map(() => 0);
  let re = 0;
  for (let i = 0; i < n; i++) {
    const k = partie(S, od + i);
    if (k < 0) re++;
    else L[k]++;
  }
  return { L: L.map(x => Math.round((x / n) * 100)), re: Math.round((re / n) * 100) };
};
const t0 = Date.now(),
  A = soutez([NOR, NOR], 600),
  B = soutez([MIS, NOR], 150, 1000),
  C = soutez([MIS, ZAC], 150, 2000),
  D = soutez([NOR, NOR, NOR, NOR], 300, 3000);
ok('stejně dobří', Math.abs(A.L[0] - A.L[1]) < 12, `prohrál ${A.L.join(' : ')} %, nerozhodně ${A.re} %`);
ok('mistr proti běžnému', B.L[0] < B.L[1] - 6, `prohrál ${B.L.join(' : ')} %`);
ok('mistr proti začátečníkovi', C.L[0] < C.L[1] - 14, `prohrál ${C.L.join(' : ')} %`);
ok('ve čtyřech nikdo netrpí místem', Math.max(...D.L) - Math.min(...D.L) < 14, `prohrál ${D.L.join(' : ')} %`);
ok('délka', true, `nejvýš ${nejvic} tahů, průměr ${Math.round(tahu / 1200)}, ${Date.now() - t0} ms`);
const d = rozdej(2, rng('k')),
  q = kopie(d);
zahraj(q, smi(q)[0]);
ok('kopie je opravdu kopie', d.st.length === 0 && d.r[d.na].length === 6);
console.log(zle ? 'Durak má chyby.' : 'Durak v pořádku.');
