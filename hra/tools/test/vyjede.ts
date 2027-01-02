// Opravený výtah: kdo se kvůli němu vrátí, bydlí v tom domě, a dokud tam je volný byt, nikde jinde. Když už není, mluví jako ten, kdo se chodí vozit.
// A opravený ještě neznamená jede: bez pojistek nebo proudu se hráč dozví, na co se čeká.
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { S, kusy } from '../../src/core/state';
import { R, hash, rng } from '../../src/core/rng';
import * as V from '../../src/game/vzpominky';
import { vdecni, zapisDobro } from '../../src/game/oziveni';
import { proNavrat } from '../../src/game/obyvatele';
import { adresatN } from '../../src/game/adresa';
import { zapomenLidi } from '../../src/game/people';
import { Game } from '../../src/game/game';
import { Hra } from '../../src/game/base';
import { bytyPatra, maVytah, obytny } from '../../src/world/domy';
import { OCEM } from '../../src/data/vzpominky';
import { udelejVchod } from '../../src/game/umim';
import { bez, konec, nova, over } from './svet';

let oprav = 0,
  jinam = 0,
  plnych = 0;
const C = (process.env.CAST || '1/1').split('/').map(Number);
for (const [m, { start }] of KRAJE_SVAZU.entries()) {
  if (m % C[1] !== C[0] - 1) continue;
  zapomenLidi();
  Object.assign(R, rng(817));
  const { G, zpravy } = nova(start, 4242) as any,
    c = G.c;
  for (const k of ['svetloBytu', 'occ', 'house']) G[k] = (Game.prototype as any)[k] || (Hra.prototype as any)[k];
  G.cekaji = () => false;
  G.ui.busy = async () => true;
  G.tmaVeVchode = bez;
  S.t = 18 * 1440 + 9 * 60;
  const V0 = G.city.blds
    .filter((b: any) => maVytah(b) && obytny(b))
    .flatMap((b: any) => b.tpl.map((_: any, s: number) => [b, s]))
    .filter(([b, s]: any) => (b.top?.[s] ?? b.floors) > 3)
    .slice(0, 6);
  for (const [b, s] of V0) {
    const key = b.id + '/' + s,
      h = G.house(b.id, s),
      kdo = `${start}, dům ${b.no}, vchod ${s + 1}`;
    // dokud je v domě místo, nastěhují se sem; teprve potom jinam
    c.dobro = [];
    c.vzp = {};
    c.adr = {};
    c.dobB = [];
    let uz = 0,
      pryc = false;
    for (let i = 0; i < 9; i++) {
      zapisDobro(G, { id: 'v' + i, k: 'oprav', i: '', key, n: 1, h: 1, r: [], on: true, od: i % 2 ? 'Oleg Sokolov' : 'Věra Morozova' } as any);
      const d = c.dobro.at(-1);
      if (!d || c.dobro.length === uz) break;
      uz = c.dobro.length;
      const tady = d[0].startsWith(key + '/'),
        v = c.vzp[d[0]];
      oprav++;
      if (!tady) {
        // jinam se jde, až když tu opravdu žádný volný byt nezbyl
        const volno = Array.from({ length: b.top?.[s] ?? b.floors }, (_, f) => bytyPatra(b, s, f).map(n => [b.id, s, f, n].join('/')))
          .flat()
          .filter(k => !c.own.includes(k) && !c.dead[k] && !c.doors[k] && !c.dobro.some((q: any) => q[0] === k))
          .filter(k => !proNavrat(G, k) && G.occZaklad(...k.split('/').map(Number)) === 'nic');
        over(pryc || !volno.length, `${kdo}: šel bydlet do ${d[0]}, a tady je volno: ${volno.slice(0, 3)}`);
        pryc = true;
      }
      over(tady || i > 0, `${kdo}: první, kdo se vrátil, bydlí v ${d[0]}`);
      over(!(tady && pryc), `${kdo}: v domě místo bylo, a stejně šel někdo jinam`);
      over(v?.i === (tady ? 'oprav' : 'oprav2') && d[1] === v.i, `${kdo}: ${d[0]} mluví jako ${v?.i}`);
      if (tady) continue;
      jinam++;
      // kdo bydlí jinde, ten výtah doma neslyší a nejezdí jím
      const n = adresatN(G, d[0])!,
        u = { npc: n, x: 1, z: 1, a: { look: {} }, play() {}, klidne() {} } as any;
      V.setkani(G, u);
      over(n.line === V.oKom(OCEM.oprav2.d[0], v, !!n.f), `${kdo}: v jiném domě říká „${n.line}“`);
    }
    if (pryc) plnych++;
    G.street = [];
    vdecni(
      G,
      k => rng(hash(c.seed + k)),
      (q: any) => [q.x, q.z] as any
    );
    // stará věta o babičce z devátého patra nesmí znít v domě o pěti patrech
    for (const u of G.street) over(!/devátého/.test(u.npc?.line || ''), `${kdo}: „${u.npc.line}“`);
    // opravit potmě jde, jen se řekne, na co výtah čeká
    for (const tma of [true, false]) {
      delete h.vytah;
      h.tma = tma ? S.t + 200 : 0;
      S.inv = [kusy('soucastky', 2)] as any;
      c.board = [{ id: 'x', k: 'oprav', key, on: true, h: 0, n: 1, r: [] }] as any;
      zpravy.length = 0;
      const [x, z] = G.city.entries.find((e: any) => e.b === b.id && e.sec === s).out;
      [G.me.x, G.me.z] = [x, z];
      G.floor = { b, sec: s, f: 0 };
      const tece = G.tece(b.id, s);
      await udelejVchod(G, 'vytah');
      G.floor = null;
      over(h.vytah && c.board[0].h === 1, `${kdo}: výtah se neopravil`);
      const jede = !tma && tece,
        t = zpravy.join(' | ');
      over(/Výtah jede/.test(t) === jede, `${kdo}, ${tma ? 'potmě' : tece ? 'proud teče' : 'bez proudu'}: „${t}“`);
      if (!jede) over((tma ? /nahodíš pojistky/ : /půjde proud/).test(t), `${kdo}: neřekne, na co se čeká: „${t}“`);
    }
    delete h.vytah;
    h.tma = 0;
  }
}
over(oprav > 60 / C[1], `vrátilo se jen ${oprav} lidí`);
over(jinam > 0 && plnych > 0, `žádný dům se nezaplnil: ${jinam}`);
konec();
