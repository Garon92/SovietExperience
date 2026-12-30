// Cestující ve vlastním vlaku: jede jich tolik, kolik zaplatilo, každý má své místo, ulička je průchozí a v cíli zmizí.
// node tools/test/spust.mjs cestujici
import { kolej, konec, over } from './svet';
import { nastup } from '../../src/game/jizda-vlaku';
import { BYT_V, naVlaku } from '../../src/game/souprava';
import { cizi, kdoJede, pasazeri, tikPasazeri, zrusPasazery } from '../../src/game/spolucestujici';
import { LUZKA, SEDADLA } from '../../src/game/cinnost';
import { Floor } from '../../src/world/interior';
import { cestujici } from '../../src/game/zastavky';
import { VAGONY } from '../../src/data/vagony';
import { S } from '../../src/core/state';

const J = { kam: 'inta', t0: 0, t1: 0, ud: [] as any[] };
let mist = 0;
/** Vagony zevnitř i s vybavením. */
const vagony = (G: any) => new Floor(G.city.blds[0], 0, 0, G.c.seed, { own: new Set([1]), fixed: { 1: G.c.puts[BYT_V] }, kraj: G.c.kraj } as any);
for (const vag of [
  ['sluzba', 'spaci'],
  ['sluzba', 'spaci', 'jidelni'],
  ['sluzba', 'kasarna'],
  ['sluzba', 'salonni'],
  ['sluzba', 'spaci', 'kasarna', 'jidelni']
])
  for (const hod of [3, 12])
    for (const parta of [0, 2]) {
      const { G, a } = kolej('vorkuta', vag),
        co = `${vag.join('+')} v ${hod} h, parta ${parta}`;
      S.parta = S.parta.slice(0, parta);
      G.mode = 'volno';
      nastup(G, a);
      over(naVlaku(), `${co}: do vlaku se nedá nastoupit`);
      if (!naVlaku()) continue;
      S.t = 1440 * 9 + hod * 60;
      const F: any = vagony(G);
      G.floor = F;
      G.visRooms = new Set(F.rooms.map((q: any) => q.id));
      const // víc jich hra nepustí: lůžka pro sebe a partu si hráč nechá
        nej = cestujici(vag, 'vorkuta', 'inta', 250, 1 + parta).n;
      for (const n of new Set([Math.min(1, nej), Math.ceil(nej / 2), nej])) {
        if (!n) continue;
        zrusPasazery();
        S.vlak!.j = { ...J, t0: S.t - 60, t1: S.t + 900, cest: [n, 300] } as any;
        over(kdoJede()?.n === n, `${co}: jede ${kdoJede()?.n}, zaplatilo ${n}`);
        const deti = F.root.children.length;
        tikPasazeri(G, 0.05);
        const L = pasazeri();
        mist += L.length;
        over(L.length === n, `${co}: vidět je jich ${L.length} z ${n}`);
        over(new Set(L.map(p => [p.m.x, p.m.z, p.m.patro].join())).size === L.length, `${co}: dva leží na jednom místě`);
        over(
          L.every(p => (p.u.cin === 'spi' ? LUZKA[p.m.k] : (SEDADLA as any)[p.m.k])),
          `${co}: někdo spí na židli nebo sedí na lůžku`
        );
        over(hod !== 3 || vag.includes('salonni') || L.every(p => p.u.cin === 'spi'), `${co}: v noci někdo sedí`);
        over(
          L.every(p => p.u.cin !== 'spi' || p.deka),
          `${co}: někdo spí bez deky`
        );
        over(!G.units.some((u: any) => L.some(p => p.u === u)), `${co}: cestující se počítá mezi postavy, na které se útočí`);
        for (const p of L) over(cizi(p.m, p.m.patro), `${co}: parta by si lehla na obsazené místo`);
        // vlakem se dá projít od začátku do konce
        const od = F.exit?.[0],
          posl = F.rooms
            .filter((q: any) => q.type !== 'p_zem')
            .sort((p: any, q: any) => q.x0 - p.x0)[0]
            .cells.filter((q: any) => F.lvl.free(...q));
        over(od && posl.some((q: any) => F.lvl.path(od, q, { near: true, shut: true, max: 6000 })?.length), `${co}: vlakem se nedá projít`);
        // v cíli vystoupí a nic po nich nezůstane
        delete S.vlak!.j;
        for (let i = 0; i < 9000 && pasazeri().length; i++) tikPasazeri(G, 0.05);
        over(!pasazeri().length, `${co}: ${pasazeri().length} jich v cíli nevystoupilo`);
        over(F.root.children.length === deti, `${co}: ve vagonu po nich zůstalo ${F.root.children.length - deti} věcí`);
      }
    }
// ——— každým vagonem se dá projít, ať stojí ve vlaku kdekoliv ———
for (const v of VAGONY)
  for (const vag of [
    ['sluzba', v.id],
    ['sluzba', v.id, 'spaci'],
    ['sluzba', 'kasarna', v.id, 'cisterna']
  ]) {
    const { G, a } = kolej('vorkuta', vag);
    nastup(G, a);
    const F: any = vagony(G),
      od = F.exit[0];
    for (const R of F.rooms) {
      if (R.type === 'p_zem') continue;
      const volne = R.cells.filter((q: any) => F.lvl.free(...q));
      over(
        volne.length > 1 && volne.some((q: any) => F.lvl.path(od, q, { shut: true, max: 6000 })?.length || (q[0] === od[0] && q[1] === od[1])),
        `${vag.join('+')}: do ${R.type} (${R.x0}) se nedá dojít`
      );
    }
  }
over(mist > 60, `vzorek je malý: ${mist}`);
zrusPasazery();
konec();
