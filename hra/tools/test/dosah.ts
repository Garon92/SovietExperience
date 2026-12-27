// Dosah při stavění: co slíbí kresba na zemi, to se po postavení opravdu stane (proud, písně, pole, údržba).
import '../../src/game/mesto';
import { STAVBY, type Stavba } from '../../src/data/vyroba';
import { STROJE, type StrojKind } from '../../src/world/stroje';
import { makeEstate } from '../../src/world/estate';
import { Yard } from '../../src/game/yard';
import { newSave } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { dosahy, dosahStavby } from '../../src/game/dosah';
let zle = 0,
  ok = 0;
const T = (n: string, v: boolean, x: unknown = '') => (v ? ok++ : zle++ < 12 && console.log('CHYBA', n, JSON.stringify(x)));
const E = makeEstate(777, { biome: 'sever', first: true, ruin: 0.29 } as any),
  pas = { name: 'x', cls: 'hornik', zena: false, tvar: {}, rod: 'sever', str: [], a: { sil: 4, mrs: 4, vyd: 4, roz: 4, vyr: 4, ste: 4 } } as any,
  mesto = { id: 'vorkuta', seed: 777, danger: 1, biome: 'sever', kraj: 'zsibir', base: E.home, own: [], houses: {}, doors: {}, boxes: {}, dead: {}, seen: '', stations: {}, puts: {}, crew: [], day: 1, trail: [], tips: [], news: [], raid: 0, met: {} } as any; // prettier-ignore
newSave(pas, 777, 'vorkuta', mesto);
const Y = new Yard(mesto, E),
  R = rng(4242),
  DRUHY: StrojKind[] = ['sloup', 'sloup', 'sloup', 'agregat', 'kotel', 'dilna', 'pec', 'pila', 'pole', 'sklad', 'kulomet', 'opravna', 'rozhlas', 'kombajn'].filter(k => k in STROJE && k in STAVBY) as StrojKind[],
  volno = (k: StrojKind, x: number, z: number) => Y.cells({ k, x, z, r: 0 }).every(([a, b]) => !Y.mach(a, b)),
  vRamu = (L: ReturnType<typeof dosahy>['L']) => L.filter(q => q.t === 1).length; // prettier-ignore
for (let kolo = 0; kolo < 260; kolo++) {
  Y.y.m = [];
  Y.y.b = [];
  Y.index();
  for (let i = 0; i < 22; i++) {
    const k = DRUHY[Math.floor(R() * DRUHY.length)],
      x = 30 + Math.floor(R() * 34),
      z = 30 + Math.floor(R() * 34);
    if (volno(k, x, z)) {
      Y.put(k, x, z, 0);
      Y.index();
    }
  }
  const k = DRUHY[kolo % DRUHY.length],
    x = 38 + Math.floor(R() * 18),
    z = 38 + Math.floor(R() * 18);
  if (!volno(k, x, z)) continue;
  const [w, d] = Y.size(k, 0),
    D = dosahy(Y, k, x + w / 2, z + d / 2),
    kw = STAVBY[k as Stavba]!.kw || 0,
    dratu = D.L.filter(q => q.t === 2).length,
    siti = new Set(Y.y.m.filter(q => q.k === 'sloup' || (STAVBY[q.k as Stavba]!.kw || 0) < 0).map(q => Y.rt.get(q)!.net)).size,
    m = Y.put(k, x, z, 0);
  Y.index();
  const po = Y.rt.get(m)!,
    kruh = D.L.find(q => q.t === 0 && !q.slabe);
  T(k + ': kruh', dosahStavby(k) > 0 ? !!kruh && kruh.a === dosahStavby(k) : !kruh, kruh);
  if (kw > 0) T(k + ': drát = proud', dratu > 0 === po.net >= 0, [dratu, po.net, D.t]);
  if (k === 'sloup') {
    const po2 = new Set(Y.y.m.filter(q => q.k === 'sloup' || (STAVBY[q.k as Stavba]!.kw || 0) < 0).map(q => Y.rt.get(q)!.net)).size;
    T('sloup: spojí sítě', po2 === siti - dratu + 1, [siti, dratu, po2]);
    const moje = Y.wires.filter(q => q[2] === 1 && q[0] === m.id).length;
    T('sloup: stroje', moje <= vRamu(D.L), [moje, vRamu(D.L)]);
  }
  if (k === 'rozhlas')
    T('rozhlas: komu hraje', vRamu(D.L) === Y.y.m.filter(q => STAVBY[q.k as Stavba]!.recs && Y.rt.get(q)!.rb.includes(m)).length, D.t);
  if (k === 'kombajn') T('kombajn: pole', vRamu(D.L) === (po as any).pol.length, D.t);
  T(k + ': lišta', !/undefined|NaN/.test(D.t) && D.L.every(q => [q.x, q.z, q.a, q.b].every(Number.isFinite)), D.t);
}
console.log(`dosah: ${ok} v pořádku, ${zle} chyb`);
if (zle) process.exit(1);
