// Pole a skleník: co se v kraji vypěstuje, kdy pole roste a jestli je všude cesta k cukru. Lišta, zákaz stavby i stroj musí říkat totéž.
import '../../src/game/mesto';
import { STAVBY } from '../../src/data/vyroba';
import { KRAJ } from '../../src/data/kraje';
import { makeEstate } from '../../src/world/estate';
import { Yard, kdyRoste } from '../../src/game/yard';
import { sezona } from '../../src/world/sezona';
import { S, newSave } from '../../src/core/state';
let zle = 0,
  ok = 0;
const T = (n: string, v: boolean, x: unknown = '') => (v ? ok++ : (zle++, console.log('CHYBA', n, JSON.stringify(x))));
const pas = { name: 'x', cls: 'hornik', zena: false, tvar: {}, rod: 'sever', str: [], a: { sil: 4, mrs: 4, vyd: 4, roz: 4, vyr: 4, ste: 4 } } as any;
for (const kraj in KRAJ) {
  const E = makeEstate(777, { biome: 'sever', first: true, ruin: 0.29 } as any),
    mesto = { id: 'x_' + kraj, seed: 777, danger: 1, biome: 'sever', kraj, base: E.home, own: [], houses: {}, doors: {}, boxes: {}, dead: {}, seen: '', stations: {} } as any; // prettier-ignore
  newSave(pas, 777, mesto.id, mesto);
  S.store = [{ i: 'voda', n: 900 }] as any;
  const Y = new Yard(mesto, E),
    L = kdyRoste(kraj);
  // volné místo na dvoře; nic, co by jinak nerostlo, se nesmí dát ani postavit
  let kde: [number, number] | null = null,
    proc = '';
  for (let x = 20; x < 80 && !kde; x++)
    for (let z = 20; z < 80 && !kde; z++) {
      const w = Y.why('pole', x, z, 0);
      if (!w) kde = [x, z];
      else if (w.includes('sníh')) proc = w;
    }
  T(kraj + ': pole jde postavit, jen když někdy roste', L.length ? !!kde : !kde && !!proc, [L, kde, proc]);
  T(
    kraj + ': voda jde brát i bez sněhu',
    STAVBY.vrt!.recs!.some(r => r.out === 'voda' && (!r.kr || r.kr.includes(kraj)))
  );
  T(
    kraj + ': skleník má řepu',
    Y.umim(STAVBY.sklenik!.recs!).some(r => r.out === 'repa')
  );
  if (!kde) continue;
  const m = Y.put('pole', kde[0], kde[1], 0);
  Y.index();
  T(kraj + ': pole něco umí', Y.recs(m).length > 0);
  for (const obd of [0, 1, 2, 3]) {
    const s = sezona(kraj, obd);
    Y.env = { ...Y.env, T: 5, snih: s.snih > 0.04, obd, spi: !s.rost };
    m.in = { voda: 9 };
    m.out = 0;
    for (let i = 0; i < 20; i++) Y.step(0.25);
    const st = Y.rt.get(m)!.st;
    T(`${kraj} ${obd}: stroj a slib se shodnou`, L.includes(obd) ? st !== 'zima' : st === 'zima', [L, st]);
  }
}
console.log(`${ok} v pořádku, ${zle} chyb`);
if (zle) throw new Error('pole');
