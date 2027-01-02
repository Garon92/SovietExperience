// POZOR, PROZRAZUJE: co parťák slíbil a co hráč slíbil jemu, to platí až do konce cesty.
// Cesta k poklopu se počítá, až když tam oba dojdou. Dítě čeká pořád na stejném místě. Koho má hráč odvézt, toho nikdo nepošle jinam.
import { S, mk } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { moznostiDruh, odpovezDruh, vedeKudy } from '../../src/game/druh';
import { Game } from '../../src/game/game';
import { kamDomu, novyClovek, tajnaCesta } from '../../src/game/lide';
import { ucin } from '../../src/game/rezie';
import { postav } from '../../src/game/svet';
import * as T from '../../src/game/tma';
import * as U from '../../src/game/ukoly';
import { Yard } from '../../src/game/yard';
import { auto, bez, konec, nova, osoba, over, presun } from './svet';
const lidi = (G: any, taj: string) => {
    let cl: any;
    for (let i = 1; i < 20000 && !cl; i++) {
      const n = novyClovek(S.city + '/test' + i, rng(i), G.c.kraj);
      if (n.taj === taj && !n.prani && n.vek >= 24 && n.vek < 56) cl = n;
    }
    cl.tajz = 1;
    cl.vz = 40;
    const q = G.novyCrew(cl);
    q.ver = 70;
    S.parta = [q];
    return { cl, q };
  },
  volba = (G: any, q: any, v: string) => moznostiDruh(G, q).find(m => m.id === 'taj:' + v),
  nacti = (G: any) => (G.load = () => ((G.c = S.cities[S.city]), (G.city = postav(G.c)), (G.yard = new Yard(G.c, G.city))));
let cest = 0;
for (const { start: m } of KRAJE_SVAZU) {
  // ——— společná cesta k poklopu ———
  for (const jak of ['dojdou', 'zastaví', 'odešel', 'otevřel si ho sám']) {
    const { G } = nova(m, 4242) as any;
    if (tajnaCesta() < 0) continue;
    cest++;
    const { cl, q } = lidi(G, 'pruchod'),
      at = ([x, z]: number[]) => Object.assign(G.me, { x, z, px: x + 0.5, pz: z + 0.5 });
    G.act = Game.prototype.act;
    G.lvl = G.city.lvl;
    G.mark = { material: {}, position: { set: bez } };
    G.me.goto = (p: any) => (G.me.path = p);
    at(G.city.start);
    const o = volba(G, q, 'vede'),
      bylo = G.c.pz.o.length;
    over(!!o && !o.off, `${m}: k poklopu nevede`);
    odpovezDruh(G, q, o!.id);
    vedeKudy(G, q);
    over(G.c.pz.o.length === bylo && !!cl.taj && q.ver === 70, `${m}: poklop je otevřený dřív, než tam došli`);
    over(G.me.path.length > 0 && !!G.goalAct, `${m}: nikam se nejde`);
    const dojit = () => {
      at(G.me.path.at(-1));
      G.me.path = [];
      const a = G.goalAct;
      G.goalAct = null;
      a();
    };
    if (jak === 'zastaví') {
      G.walk(G.me.x, G.me.z);
      over(!!volba(G, q, 'vede') && !volba(G, q, 'vede')!.off && G.c.pz.o.length === bylo, `${m}: po zastavení už to nenabídne`);
      // napodruhé to dopadne
      vedeKudy(G, q);
      dojit();
    } else if (jak === 'odešel') S.parta = [];
    else if (jak === 'otevřel si ho sám') G.c.pz.o = G.c.pz.p.map((_: any, i: number) => i);
    if (jak === 'zastaví') {
      // hotovo výš
    } else dojit();
    if (jak === 'dojdou' || jak === 'zastaví')
      over(
        !cl.taj && q.ver > 70 && G.c.pz.o.length === bylo + 1 && cl.pam.some((x: any) => String(x).includes('vedl')),
        `${m} ${jak}: cesta se nepočítá (${q.ver}, ${cl.taj}, ${G.c.pz.o.length})`
      );
    else over(q.ver === 70 && !!cl.taj, `${m} ${jak}: odměna bez společné cesty`);
  }
  // ——— dítě čeká tam, kde to řekl poprvé ———
  {
    const { G } = nova(m, 4242) as any;
    nacti(G);
    const { cl, q } = lidi(G, 'rodina'),
      kam = kamDomu(cl);
    over(!!volba(G, q, 'slibit')?.pod?.includes('km odsud'), `${m}: neřekne, jak je to daleko`);
    for (const jinde of [S.city, kam]) {
      presun(G, jinde);
      over(kamDomu(cl) === kam, `${m}: rodina se odstěhovala do ${kamDomu(cl)}`);
    }
    const o = volba(G, q, 'slibit')!;
    over(!o.pod!.includes('0 km'), `${m}: v cíli píše „${o.pod}“`);
    odpovezDruh(G, q, o.id);
    over(!!S.ukoly!.find(u => u.kdo === q.id)?.hot, `${m}: na místě se slib nesplní`);
  }
  // ——— hlídku na pomoc jinam nesloží ten, kdo čeká na odvoz ———
  for (const n of [2, 3]) {
    const { G } = nova(m, 4242) as any;
    S.t = 17 * 1440 + 720;
    const c = G.c,
      L = T.sousedni(m).filter(x => x !== 'moskva');
    c.crew = [3, 2, 1].slice(0, n).map(i => osoba(G, i, { job: 'hlida', dov: { str: 20 * i }, ver: 60, rysy: [], lvl: 4 }));
    S.store = [mk('tusonka', 250)];
    S.dif = 1;
    S.svit = { [L[0]]: 1 };
    const k = T.okraj(L[0]);
    S.tma = { m: {}, od: 0, st: {}, la: {}, hr: { m: L[0], k, n: Math.floor(S.t / 1440) + 2 } } as any;
    let prezul = 0;
    G.oblecParty = () => prezul++;
    const q = c.crew[0],
      cl = S.lide[q.id],
      hlidka = () => T.varovani(G)!.s.o.find((o: any) => o.cs === 'Poslat dva svoje hlídače') as any;
    over(n < 2 || !!hlidka()?.co.includes(q.name.split(' ')[0]), `${m}: nepíše, kdo půjde`);
    cl.prani = 'domu';
    cl.pn = L[1] || L[0];
    U.slib(G, cl);
    const v = hlidka();
    over(!!v === n > 2, `${m}, ${n} hlídači: nabídka hlídky ${v ? 'je' : 'není'}`);
    if (!v) continue;
    over(!v.co.includes(q.name.split(' ')[0]), `${m}: na hlídku jde ten, kdo čeká na odvoz`);
    ucin(G, v.ok, {}, 'mesto');
    over(q.vyp === undefined && c.crew.filter((x: any) => x.vyp === 'hlidka').length === n - 1, `${m}: odešli jiní, než měli`);
    over(prezul === 1, `${m}: dvůr se po jejich odchodu nesrovnal`);
    over(U.svezou(cl.pn!, auto('uaz', 'a', m), m).jede.includes(q.id), `${m}: slíbený pasažér nenastoupí`);
  }
}
over(cest >= 24, `poklop se zkoušel jen ${cest}×`);
konec();
