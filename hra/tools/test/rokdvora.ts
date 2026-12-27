// Dvůr bez hráče jede podle stejného ročního období jako s ním: co na místě běží, to běží i na cestách, a co stojí, to stojí.
import { cisloObd } from '../../src/game/obdobi';
import { makeEstate } from '../../src/world/estate';
import { Yard } from '../../src/game/yard';
import { KRAJE } from '../../src/data/kraje';
import { S, newSave, obdobi, temp, has } from '../../src/core/state';
import { sezona } from '../../src/world/sezona';
import { denDvoru, zapisTok, MIN_DEN } from '../../src/game/dvory';
let zle = 0,
  n = 0,
  nej = 0;
const chyba = (t: string) => ++zle < 20 && console.log('CHYBA ' + t);
const a = { sil: 4, mrs: 4, vyd: 4, roz: 4, vyr: 4, ste: 4 },
  E = makeEstate(777, { biome: 'sever', first: true, ruin: 0.29 } as any);
function dvur(id: string, kraj: string, stroje: [string, string][], obd: number) {
  const c: any = { id, kraj, seed: 777, danger: 1, biome: 'sever', base: E.home, own: [], houses: {}, doors: {}, boxes: {}, dead: {}, seen: '' };
  Object.assign(c, { stations: {}, puts: {}, crew: [], day: 1, trail: [], tips: [], news: [], raid: 0, met: {} });
  newSave({ name: 'Z', cls: 'hornik', zena: false, tvar: {}, rod: 'sever', str: [], a } as any, 777, id, c);
  S.vyz = ['pole', 'vrt', 'sklenik'];
  S.t = (7 * obd + 6) * 1440 + 720;
  const Y = new Yard(c, E);
  stroje.forEach(([k, out], i) => {
    const [x, z] = [
        [34, 27],
        [34, 34]
      ][i],
      m = Y.put(k as any, x, z, 0),
      r = Y.recs(m).findIndex(r => r.out === out);
    if (r < 0) throw Error(`${k} neumí ${out}`);
    Y.vyber(m, r);
    Y.put('sklad', x - 2, z - 1, 0);
    const vstup = Y.rec(m)!.in[0]?.[0];
    if (vstup) {
      Y.put('vydej', x + 1, z - 1, 0, { f: vstup } as any);
      if (!has(S.store, vstup)) S.store.push({ i: vstup, n: 160 });
    }
  });
  Y.index();
  return { c, Y };
}
const pocasi = (Y: Yard) => {
  const o = obdobi(),
    s = sezona(Y.c.kraj!, o);
  Y.env = { vitr: 0, T: temp(), led: !!s.led, snih: s.snih > 0.04, obd: o, spi: !s.rost };
};
const TYPY: [string, string][][] = [[['pole', 'brambory']], [['sklenik', 'repa']], [['vrt', 'voda']], [['tavic', 'voda']]];
for (const { id: kraj, start: id } of KRAJE)
  for (const T of TYPY)
    for (let o = 0; o < 4; o++) {
      const [typ, out] = T[0];
      let D: ReturnType<typeof dvur>;
      D = dvur(id, kraj, T, o);
      const { c, Y } = D;
      pocasi(Y);
      Y.run(120);
      const pred = has(S.store, out);
      zapisTok({ c, city: E, yard: Y } as any);
      const sklad = structuredClone(S.store);
      S.t += 1440;
      const cil = cisloObd();
      const t0 = performance.now();
      denDvoru({ c, city: E, yard: Y } as any, [], true);
      nej = Math.max(nej, performance.now() - t0);
      const pryc = has(S.store, out) - pred;
      if (c.tok && c.tokK?.split('|')[0] !== String(cil)) chyba(`${id} ${typ}: nepřeměřeno`);
      S.store = sklad;
      pocasi(Y);
      Y.run(60 * MIN_DEN);
      const doma = has(S.store, out) - pred;
      n++;
      if (pryc > 0 !== doma > 0) chyba(`${id} ${typ}, období ${o} → ${obdobi()}: na místě ${doma}, na cestách ${pryc}`);
    }
// zamrzlé pole nesmí vzít s sebou skleník: vodu má každý svou a hotové brambory v něm nehrají roli
{
  const { c, Y } = dvur('vorkuta', 'sever', [['pole', 'brambory'], ['sklenik', 'repa']], 2); // prettier-ignore
  pocasi(Y);
  Y.run(120);
  zapisTok({ c, city: E, yard: Y } as any);
  S.store.find(s => s.i === 'voda')!.n = 5000;
  S.t += 1440;
  const [b, r] = [has(S.store, 'brambory'), has(S.store, 'repa')];
  denDvoru({ c, city: E, yard: Y } as any, [], true);
  if (has(S.store, 'brambory') > b) chyba('na podzim ve Vorkutě rostou brambory');
  if (has(S.store, 'repa') <= r) chyba('se zamrzlým polem se zastavil i skleník');
}
// kopie je opravdu kopie: přeměření nesmí nic ubrat ani dokončit
{
  const { c, Y } = dvur('vorkuta', 'sever', [['pole', 'brambory']], 2);
  pocasi(Y);
  Y.run(60);
  zapisTok({ c, city: E, yard: Y } as any);
  const stroje = JSON.stringify(c.yard.m),
    stat = JSON.stringify(S.stats);
  S.t += 1440;
  denDvoru({ c, city: E, yard: Y } as any, [], true);
  if (JSON.stringify(c.yard.m) !== stroje) chyba('přeměření sáhlo na stroje');
  if (JSON.stringify({ ...S.stats, dvoruDni: 0 }) !== JSON.stringify({ ...JSON.parse(stat), dvoruDni: 0 })) chyba('přeměření sáhlo na statistiky');
}
console.log(zle ? `chyb: ${zle}` : `dvůr bez hráče drží období: ${n} přelomů, nejdéle ${nej.toFixed(0)} ms`);
if (zle) process.exitCode = 1;
