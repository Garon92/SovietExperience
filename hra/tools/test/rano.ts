// Kdo čeká na schodech, tomu běží čas stejně jako tomu, kdo odejde a vrátí se: hosté přijdou a odejdou, na noc se zamkne, ráno
// odemkne a přes noc se byt zařídí. Před očima se ale nikdo neobjeví ani nezmizí a nikdo hráče nezamkne uvnitř.
import { S, dayN, mk } from '../../src/core/state';
import { MISTA, KAM_ROSTE, type DruhMista } from '../../src/data/vzpominky';
import { Game } from '../../src/game/game';
import { Hra } from '../../src/game/base';
import { pockej } from '../../src/game/pockej';
import { moznosti } from '../../src/game/rozhovor';
import { adresatN } from '../../src/game/adresa';
import { zapisDobro } from '../../src/game/oziveni';
import * as V from '../../src/game/vzpominky';
import { Floor } from '../../src/world/interior';
import { konec, nova, over } from './svet';

const VSE = Object.keys(MISTA) as DruhMista[],
  KDE: [string, number][] = [
    ['omsk', 13],
    ['vorkuta', 171995],
    ['taskent', 15],
    ['tallinn', 14],
    ['saratov', 123457]
  ],
  DEN = 1440 * 20;
let prislo = 0,
  odeslo = 0,
  zamklo = 0,
  odemklo = 0,
  zarizeno = 0,
  videl = 0;
for (const [i, m] of VSE.entries())
  for (const v of [0, 1] as const) {
    const [id, seed] = KDE[(i + v) % KDE.length],
      { G } = nova(id, seed + i) as any,
      c = G.c,
      kdo = `${m}/${v} ${id}`;
    for (const x of ['svetloBytu', 'occ', 'house']) G[x] = (Game.prototype as any)[x] || (Hra.prototype as any)[x];
    G.cekaji = () => false;
    S.t = DEN + 12 * 60;
    zapisDobro(G, {
      id: 'j',
      k: 'sezen',
      i: Object.keys(KAM_ROSTE).find(x => KAM_ROSTE[x][0] === m),
      n: 3,
      h: 3,
      r: [],
      on: true,
      od: 'Věra Morozova'
    } as any);
    const k = (c.dobro || []).at(-1)?.[0] as string,
      z = c.vzp?.[k] as V.Vzp;
    if (!z) {
      over(false, `${kdo}: byt se nenašel`);
      continue;
    }
    const [b, s, f, n] = k.split('/').map(Number),
      postav = () =>
        new Floor(G.city.blds[b], s, f, c.seed, {
          kraj: c.kraj,
          svetlo: (q: number) => G.svetloBytu(b, s, f, q),
          misto: (q: number) => V.mistoV(c, [b, s, f, q].join('/'))
        } as any),
      dvere = (F: any) => F.lvl.doors.find((d: any) => d.kind === 'byt' && d.flat === n),
      hosti = () =>
        G.units
          .filter((u: any) => u.npc.id.startsWith(`mh:${k}:`))
          .map((u: any) => u.npc.id)
          .sort()
          .join();
    Object.assign(G, {
      units: [],
      druzi: [],
      visRooms: new Set(),
      me: { x: -99, z: -99 },
      npc(q: any, p: any, L: any[]) {
        const u: any = {
          id: q.id,
          npc: q,
          x: p[0],
          z: p[1],
          side: 'npc',
          st: 'klid',
          path: [],
          dispose() {},
          at: (x: number, z: number) => Object.assign(u, { x, z })
        };
        L.push(u);
        return u;
      },
      rebuild() {
        const F = G.floor;
        G.floor = postav();
        V.prenesNoc(F, G.floor);
        F.dispose();
      },
      /** přijde na patro odjinud */ vejdi() {
        G.units = [];
        G.floor = postav();
        V.zamkniNaNoc(c, G.floor);
        V.posadHosty(G, G.floor, k, { pick: (L: any[]) => L[0] } as any);
      }
    });
    /** co by viděl ten, kdo právě přišel */
    const znovu = () => {
      const X = [G.floor, G.units];
      G.vejdi();
      const d = dvere(G.floor),
        o = [hosti(), d.lock, d.open, G.floor.flat(n).misto].join('|');
      G.floor.dispose();
      [G.floor, G.units] = X;
      return o;
    };
    const ted = () => {
      const d = dvere(G.floor);
      return [hosti(), d.lock, d.open, G.floor.flat(n).misto].join('|');
    };
    // ——— první noc: hráč rozhodl dnes, zítra má byt stát ———
    S.t = DEN + 23 * 60 + 30;
    Object.assign(z, { m, f: 2, t: dayN() });
    delete z.v;
    G.vejdi();
    over(!G.floor.flat(n).misto, `${kdo}: byt je zařízený ještě týž den`);
    V.srovnejMista(G);
    const skrin = G.floor.lvl.boxes.find((q: any) => q.room != null && G.floor.rooms[q.room].flat === n);
    if (skrin) ((c.boxes[skrin.id] = [mk('obvaz', 7)]), (c.odl = [skrin.id]));
    const bydli = { npc: adresatN(G, k)!, side: 'npc', st: 'klid', path: [], a: { look: { kind: 'clovek' } } } as any,
      pole = G.floor.rooms.filter((R: any) => R.flat === n && R.type !== 'koupelna').flatMap((R: any) => R.cells);
    bydli.at = (x: number, y: number) => Object.assign(bydli, { x, z: y });
    // kde stál ten, kdo tu bydlí, tam může ráno být lavice: zkusí se každé volné místo
    const volna = pole.filter((p: any) => G.floor.lvl.free(...p));
    bydli.at(...(volna[(i * 7 + v * 3) % volna.length] as [number, number]));
    G.units.push(bydli);
    // hráč na byt kouká a čas plyne po vteřinách: nic se před ním nepřestaví a služba se nenabízí
    G.visRooms = new Set(G.floor.rooms.filter((R: any) => R.flat === n).map((R: any) => R.id));
    G.me = { x: volna[0][0], z: volna[0][1] };
    for (let q = 0; q < 20; q++) ((S.t += 3), V.srovnejMista(G));
    over(V.otevreno(z) && !G.floor.flat(n).misto, `${kdo}: byt se přestavěl hráči před očima`);
    over(!moznosti(G, bydli).some(q => q.id === 'mistoL'), `${kdo}: zve hráče k něčemu, co tu ještě nestojí`);
    videl++;
    // a teď hodinu počká
    S.t += 60;
    V.srovnejMista(G);
    over(G.floor.flat(n).misto === m, `${kdo}: po hodině čekání byt zařízený není`);
    over(G.floor.lvl.free(bydli.x, bydli.z), `${kdo}: kdo tu bydlí, stojí v nábytku`);
    over(
      moznosti(G, bydli).some(q => q.id === 'mistoL'),
      `${kdo}: byt stojí, a nic se v něm nedá dělat`
    );
    over(
      !skrin || Object.values(c.boxes as Record<string, any[]>).some(L => L.some(x => x.i === 'obvaz' && x.n === 7)),
      `${kdo}: věci ze skříně zmizely`
    );
    zarizeno++;
    // ——— tři dny po hodině na schodech: totéž, co by viděl ten, kdo odešel a vrátil se ———
    Object.assign(z, { f: 3, v, t: 3 });
    G.visRooms = new Set();
    G.me = { x: -99, z: -99 };
    S.t = DEN + 2 * 1440 + 30;
    G.vejdi();
    V.srovnejMista(G);
    const lock0 = dvere(postav()).lock;
    let pred = hosti(),
      zam = V.zamcenoNaNoc(c, k);
    for (let h = 0; h < 72; h++) {
      S.t += 60;
      V.srovnejMista(G);
      const d = dvere(G.floor),
        o = znovu();
      over(ted().split('|')[0] === o.split('|')[0], `${kdo} ${(S.t / 60) % 24} h: na schodech ${ted()}, po návratu ${o}`);
      over(d.lock === +o.split('|')[1], `${kdo} ${(S.t / 60) % 24} h: zámek ${d.lock}, po návratu ${o}`);
      over(new Set(G.units.map((u: any) => u.npc.id)).size === G.units.length, `${kdo}: někdo je tu dvakrát`);
      for (const u of G.units) over(G.floor.lvl.free(u.x, u.z), `${kdo}: host stojí v nábytku`);
      if (hosti() && !pred) prislo++;
      if (!hosti() && pred) odeslo++;
      if (V.zamcenoNaNoc(c, k) !== zam) (zam = !zam) ? zamklo++ : odemklo++;
      if (!zam) over(d.lock === lock0, `${kdo}: ráno zámek ${d.lock}, má být ${lock0}`);
      pred = hosti();
    }
    // ——— před očima: kdo se dívá, před tím nikdo nezmizí a nikdo se neobjeví; s kým mluví, ten neodejde ani po hodinách ———
    const [od, po] = MISTA[m].dal.o[v].h || MISTA[m].h;
    for (const [cas, maji] of [
      [Math.min(po, 24) * 60 - 4, true],
      [od * 60 - 4, false]
    ] as const) {
      S.t = DEN + 9 * 1440 + cas;
      G.visRooms = new Set();
      G.me = { x: -99, z: -99 };
      G.vejdi();
      V.srovnejMista(G);
      if (!!hosti() !== maji) continue;
      const bylo = hosti(),
        F = G.floor;
      G.visRooms = new Set(F.rooms.filter((R: any) => R.flat === n).map((R: any) => R.id));
      const uvn = F.rooms.find((R: any) => R.flat === n).cells.find((p: any) => F.lvl.free(...p));
      G.me = { x: uvn[0], z: uvn[1] };
      for (let q = 0; q < 6; q++) {
        S.t += 2;
        V.srovnejMista(G);
        over(hosti() === bylo, `${kdo}: před očima se změnilo ${bylo} na ${hosti()}`);
        over(dvere(G.floor).nz == null || !maji, `${kdo}: zamklo se, když je hráč uvnitř`);
      }
      const posl = G.units.find((u: any) => u.npc.id.startsWith('mh:'));
      if (posl && maji) {
        pockej(posl);
        S.t += 30;
        V.srovnejMista(G);
        over(G.units.includes(posl), `${kdo}: odešel uprostřed rozhovoru`);
        over(dvere(G.floor).nz == null, `${kdo}: po půl hodině ho uvnitř zamkli`);
        pockej({ path: [] } as any);
      }
      // podívá se jinam
      G.visRooms = new Set();
      G.me = { x: -99, z: -99 };
      S.t += 1;
      V.srovnejMista(G);
      over(hosti() === znovu().split('|')[0], `${kdo}: když se hráč odvrátil, nic se nesrovnalo`);
      videl++;
    }
    G.floor.dispose();
  }
over(
  zarizeno === 14 && prislo > 20 && odeslo > 20 && zamklo > 2 && odemklo > 2 && videl > 30,
  `málo případů: ${[zarizeno, prislo, odeslo, zamklo, odemklo, videl]}`
);
console.log([zarizeno, prislo, odeslo, zamklo, odemklo, videl].join());
konec();
