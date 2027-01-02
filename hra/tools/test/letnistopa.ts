// Stopovat jde i mimo zimu: bez sněhu vede stopu to, co komu cestou vypadlo. Otisky samotné by v létě nikam nedovedly.
import { S } from '../../src/core/state';
import { SLIDY, STINY } from '../../src/data/slidy';
import { R } from '../../src/core/rng';
import { cerstve, konecSl, naSnehu, slida, stin, tikSlidy, zaloz } from '../../src/game/slidy';
import { obrazek } from '../../src/game/otisky';
import { SPD } from '../../src/game/units';
import { konec, nova, over } from './svet';

// zrychlená hra stopy nehlídá: tady je hlídat musí
SPD.sim = false as any;

// ——— data: co jde bez sněhu, to nechává věci na zemi a má aspoň jeden konec, který sníh nepotřebuje
const SNIH = /sn[ěi]h|závěj|[\s„"]led[\s.,u]|mraz|zmrz/i;
for (const q of SLIDY) {
  if (!q.sucho) {
    over(
      q.kon.every(k => !k.snih),
      `${q.id}: zimní stopa nemusí mít konce jen na sněhu`
    );
    continue;
  }
  const K = q.kon.filter(k => !k.snih),
    vse = JSON.stringify([q.cs, q.um, q.cestou, K.map(k => [k.t, k.tj, k.o])], (_, v) => (typeof v === 'function' ? undefined : v));
  over(!!q.drob, `${q.id}: bez sněhu není po čem jít`);
  over(K.length > 0, `${q.id}: bez sněhu nemá konec`);
  over(!SNIH.test(vse), `${q.id}: v létě mluví o sněhu: ${vse.match(SNIH)?.[0]}`);
  over(obrazek(q.krok, q.drob).includes('#a58c68') && !obrazek(q.krok).includes('#a58c68'), `${q.id}: okénko ukazuje prach jen bez sněhu`);
}
// ——— konec stopy je na volném místě dál od domů: co tam nestojí, o tom se nesmí mluvit
const KULISA = /schod|sud[eu]?[mů]?\b|lavi[cč]|keř|plot|strom|altán|vchod|garáž|studn|branou|sloup|za roh/i;
for (const q of SLIDY) for (const k of q.kon) if (!k.k) over(!KULISA.test(k.t), `${q.id}: na konci nic takového nestojí: ${k.t.match(KULISA)?.[0]}`);
for (const q of STINY) over(!/sníh/i.test(q.leto || (/sníh/i.test(q.t) ? q.t : '')), `${q.id}: v létě za hráčem křupe sníh`);
// ——— ve skutečném městě: v zimě i v létě se stopa založí, v létě jen taková, která jde bez sněhu
const videne: Record<string, Set<string>> = { zima: new Set(), leto: new Set(), samarkand: new Set() };
let pokusu = 0;
for (const [kde, id, den] of [
  ['zima', 'irkutsk', 4],
  ['leto', 'irkutsk', 18],
  ['samarkand', 'samarkand', 18]
] as const)
  for (const seed of [4242, 1968, 777]) {
    const { G } = nova(id, seed) as any;
    S.t = den * 1440 + 12 * 60;
    G.view = { trail: { stamp() {} }, root: { add() {} }, rechunk() {} };
    G.lvl = G.city.lvl;
    G.sees = () => true;
    for (let n = 0; n < 40; n++) {
      delete S.sl;
      S.stats.slidy = -99999;
      for (const k of Object.keys(S.stats)) if (k.startsWith('sl_')) delete (S.stats as any)[k];
      pokusu++;
      if (!zaloz(G)) continue;
      const q = slida()!;
      videne[kde].add(q.id);
      over(kde === 'zima' ? naSnehu() && q.sucho !== 'jen' : !naSnehu() && !!q.sucho, `${kde}: ${q.id} sem nepatří`);
      over(kde === 'zima' || !konecSl()!.snih, `${kde}: ${q.id} končí ve sněhu, který tu není`);
      over(!/sníh/.test(cerstve()) || kde === 'zima', 'stáří stopy mluví o sněhu');
      // další kontrola ji nesmaže, dokud trvá stejné období
      S.sl!.jde = 1;
      G.me.px = S.sl!.L[0][0];
      G.me.pz = S.sl!.L[0][1];
      tikSlidy(G, 9);
      over(!!S.sl, `${kde}: ${q.id} hned zmizela`);
    }
  }
console.log(
  Object.entries(videne)
    .map(([k, v]) => `${k}: ${[...v].length}`)
    .join(', '),
  'druhů z',
  pokusu,
  'pokusů'
);
over(videne.leto.size >= 5, 'v létě je málo druhů stop');
over(videne.samarkand.has('bavlna') && !videne.leto.has('bavlna'), 'bavlna je jen ve Střední Asii');
// ——— zimní stopa se v létě rozplyne, letní jen s bavlnou zase na sněhu
{
  const { G } = nova('irkutsk', 4242) as any;
  G.view = { trail: { stamp() {} }, root: { add() {} }, rechunk() {} };
  G.lvl = G.city.lvl;
  G.sees = () => true;
  S.t = 4 * 1440 + 720;
  over(zaloz(G, 'vlci'), 'vlci v zimě');
  S.t = 18 * 1440 + 720;
  S.sl!.do = S.t + 9999;
  tikSlidy(G, 9);
  over(!S.sl, 'otisky bez sněhu nezůstanou');
}
// ——— kdo na hráče opravdu čeká, ten přijde i bez sněhu. Náhodné pronásledování zůstává zimní
{
  let prislo = 0,
    mest = 0;
  for (const id of ['tula', 'irkutsk', 'samarkand', 'tbilisi', 'kyjev'])
    for (const ceka of [true, false]) {
      const { G, zpravy } = nova(id, 4242) as any;
      S.t = 18 * 1440 + 720;
      G.view = { trail: { stamp() {} }, root: { add() {} }, rechunk() {} };
      G.lvl = G.city.lvl;
      G.units = [];
      G.street = [];
      S.stats.slidy = S.t + 99999;
      const [x0, z0] = G.city.start;
      G.me.x = x0;
      G.me.z = z0;
      G.sees = (q: any) => Math.hypot(G.me.x - q.x, G.me.z - q.z) < 12;
      G.koho = () => 'lupic';
      G.foe = (_t: any, uid: string, p: any, L: any[]) => {
        const u = { x: p[0], z: p[1], st: 'klid', id: uid, path: [], dispose() {} };
        L.push(u);
        return u;
      };
      if (ceka) S.uc.push({ id: 'stopa', do: S.t + 1440 } as any);
      // nejdelší rovná cesta odsud
      let L: any[] = [];
      for (const [a, b] of [
        [60, 0],
        [-60, 0],
        [0, 60],
        [0, -60],
        [45, 45],
        [-45, -45]
      ]) {
        const c = G.lvl.path([x0, z0], [x0 + a, z0 + b], { near: true, max: 24000 });
        if (c && c.length > L.length) L = c;
      }
      if (L.length < 45) continue;
      mest++;
      const ch = R.ch;
      R.ch = () => true;
      for (let i = 0; i < L.length * 4 && !stin(); i++) {
        const k = i % (2 * L.length),
          p = L[k >= L.length ? 2 * L.length - 1 - k : k];
        Object.assign(G.me, { x: p[0], z: p[1], px: p[0], pz: p[1] });
        tikSlidy(G, 9);
      }
      R.ch = ch;
      over(!naSnehu(), `${id}: má být bez sněhu`);
      over(!!stin() === ceka, `${id}: ${ceka ? 'sledovaný a nikdo nepřišel' : 'v létě přišel někdo jen tak'}`);
      if (ceka && stin()) {
        prislo++;
        over(!S.uc.some(u => u.id === 'stopa'), `${id}: varování trvá i potom`);
      }
      void zpravy;
      // další město začne bez něj
      G.view = {};
      tikSlidy(G, 9);
    }
  over(mest >= 6 && prislo >= 3, `zkoušeno jen v ${mest} případech, přišlo ${prislo}`);
}
konec();
