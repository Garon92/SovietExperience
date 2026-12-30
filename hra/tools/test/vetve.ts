// Dvě cesty k témuž musí dopadnout stejně: prodej po kouskách i najednou, kratší i delší cesta přes půlnoc, hra načtená i nenačtená.
// A kdo se jen podívá, ten nic nezmění.
import { nova, nacti, over, konec, bez, druhe, osoba, auto, text, pocet, umi, boj, presun, kolej, volno, sestava } from './svet';
import { Game } from '../../src/game/game';
import * as O from '../../src/game/obchod';
import * as RD from '../../src/game/radio';
import * as DO from '../../src/game/domovnik';
import * as V from '../../src/game/vynosy';
import * as D from '../../src/game/dilna';
import * as ST from '../../src/game/stret';
import * as P from '../../src/game/pristav';
import { coMam } from '../../src/game/radio';
import { kusyNaObj } from '../../src/game/kram';
import { bydliDoma } from '../../src/game/osudy';
import { zajmi } from '../../src/game/umeni';
import { navezRaketu } from '../../src/game/raketa';
import { denVyprav } from '../../src/game/vyprava';
import { dnyPryc, dozen } from '../../src/game/cestuj';
import { kdeLeky } from '../../src/game/parta';
import { dozrajeDoRana } from '../../src/game/domov';
import { vynosDaru } from '../../src/game/dary';
import { smiOkrast } from '../../src/game/umim';
import { bezVagonu } from '../../src/game/souprava';
import { radaPana } from '../../src/game/moskva';
import { kdeMaji } from '../../src/game/odjinud';
import { VEL } from '../../src/data/hlasy';
import { ZBI } from '../../src/data/zbozi';
import { jdeRust } from '../../src/world/pristavba';
import { MESTO } from '../../src/data/cities';
import { ITEMS } from '../../src/data/items';
import { hodiSe, slozeny, UPR } from '../../src/data/dilna';
import { JM } from '../../src/data/pojmenovane';
import { START } from '../../src/data/raketa';
import { S, add, dayN, kapsa, mk, type St } from '../../src/core/state';
import * as N from '../../src/game/naklad';
import * as TO from '../../src/game/tovarna';
import { palivoNa } from '../../src/game/doprava';
import { denDvoru, zapisTok } from '../../src/game/dvory';
import { stropy, strachM } from '../../src/game/obyvatele';
import { cisla } from '../../src/game/moc';
import { zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { Yard } from '../../src/game/yard';
import { dvere } from '../../src/game/umim';
import { PORUCHY } from '../../src/data/poruchy';
import { AUT } from '../../src/data/auta';

// ——— peníze: deset malých je jako jeden velký ———
{
  const pokuta = (prijmy: number[]) => {
    nova();
    S.rub = 54;
    for (const p of prijmy) kapsa(p);
    S.zak = [{ id: 'z', typ: 'dovoz', i: 'obili', n: 5, kdo: 'Vera', kam: 'saratov', z: 'saratov', cena: 100, pok: 95, do: dayN() - 1 }] as any;
    const N: string[] = [];
    O.denZakazek(N);
    return { rub: S.rub, dluhu: (S.dluhy || []).length, N };
  };
  const a = pokuta([41]),
    b = pokuta(Array(10).fill(4.1));
  over(a.rub === 0 && !a.dluhu, `41 ₽ najednou pokuta sedí: ${text(a)}`);
  over(text(a) === text(b), `10× 4,10 ₽ má dopadnout jako 41 ₽: ${text(b)}`);
  const c = pokuta([]);
  over(c.dluhu === 1 && S.dluhy[0].kolik === 41, `na co nebylo, to je dluh: ${text(S.dluhy)}`);
  over(c.N.some(t => /Pokuta 54 ₽/.test(t)) && c.N.some(t => /Nový dluh.*41 ₽/.test(t)), `zaplacené a dlužné se píše zvlášť: ${text(c.N)}`);
}
// ——— rezerva „nechat si“ platí, ať je lepší kus kdekoliv ———
for (const kam of ['regál', 'batoh']) {
  const { G } = nova();
  for (let i = 0; i < 5; i++) S.store.push({ i: 'vatnik', n: 1, q: 1 } as St);
  G.c.min = { vatnik: 5 };
  S.kram = { Z: [], obj: [] } as any;
  const o = { i: 'vatnik', n: 1 } as any,
    lepsi = { i: 'vatnik', n: 1, q: 3 } as St;
  over(!kusyNaObj(o).length, 'z rezervy se nic nedá');
  (kam === 'regál' ? S.kram!.Z : S.inv).push(lepsi);
  over(text(kusyNaObj(o)) === text([lepsi]), `${kam}: dá se kus nad rezervu, ne ten z rezervy`);
}
// ——— kdo bydlí v jiné čtvrti, nebydlí doma ———
{
  nova('leningrad');
  S.dom = 'leningrad';
  const k = (mesto: string) => bydliDoma({ prist: 1, mesto } as any);
  over(k('leningrad') && k('leningrad~vlak') && !k('leningrad#2'), 'pozvaný bydlí v té čtvrti, kam přišel');
}
// ——— domovník: pohrozit a načíst hru není výhoda ———
{
  const { G } = nova(),
    u: any = { id: 'b0/0/2:sef', foe: ITEMS.x, greet: 0 };
  G.zdravil = Game.prototype.zdravil;
  over(!DO.hrozil(G, u), 'nikdo mu nehrozil');
  G.c.met['hr:' + u.id] = S.t + 1440;
  nacti();
  G.c = S.cities[S.city];
  over(DO.hrozil(G, u), 'po načtení si výhrůžku pamatuje');
  DO.vyrizeno(G);
  over(!DO.hrozil(G, u), 'po rvačce je to vyřízené');
  (G.c.zdrav ||= {})[u.id] = dayN();
  over(G.zdravil(u), 'dnes už se pozdravili');
  S.t += 1440;
  over(!G.zdravil(u), 'druhý den je pozdrav zase první, i když hráč ze schodů neodešel');
  // marná výhrůžka se zapíše hned, ne až začne rvačka
  const { G: H } = nova();
  H.zdravil = Game.prototype.zdravil;
  Object.assign(H, {
    floor: { b: { id: 0 }, sec: 0 },
    house: () => ({ klid: 50 }),
    druzi: [],
    capture: bez,
    act: (_: unknown, __: unknown, f: () => void) => f()
  });
  Object.assign(H.me, { face: bez, play: bez });
  H.ui.float = bez;
  let marne = 0;
  for (let i = 0; i < 40 && !marne; i++) {
    const v: any = { id: 'b0/0/2:sef' + i, foe: ITEMS.x, greet: 0, max: 400, hp: 400, side: 'zly', st: 'klid', face: bez, path: [], head: {} };
    v.foe = { id: 'domovnik', cs: 'Domovník' };
    DO.pohroz(H, v);
    if (!v.angry) continue;
    marne++;
    over(DO.hrozil(H, v), 'marná výhrůžka se zapíše hned');
  }
  over(marne, 'nikdo se nerozzlobil');
}
// ——— co chtějí po rádiu: počítá se jen to, co opravdu pojede a co se smí dát ———
{
  const { G } = nova('vorkuta'),
    chce: [string, number][] = [['obvaz', 8]],
    dar = () => true;
  G.isHome = () => true;
  S.store = [mk('obvaz', 30)];
  S.zamky = ['obvaz'];
  const L = coMam(chce, undefined, dar);
  over(!RD.jdeVzit(L), 'zamčené se na dar nenabízí');
  over(!RD.vezmiSebou(L) && pocet(S.store, 'obvaz') === 30, `zamčené zůstane ve skladu: ${pocet(S.store, 'obvaz')}`);
  S.zamky = [];
  RD.vezmiSebou(coMam(chce, undefined, dar));
  const L2 = coMam(chce, undefined, dar);
  over(L2[0].ma === 8 && !RD.jdeVzit(L2), `odemčené se vezme jednou a dost: ${text(L2)}`);
  // dvě auta: pojede jen jedno
  S.inv = [];
  S.auta = [auto('uaz', 'a', 'vorkuta', { nak: [mk('obvaz', 4)] }), auto('uaz', 'b', 'vorkuta', { nak: [mk('obvaz', 5)] })];
  const L3 = coMam(chce, undefined, dar);
  over(L3[0].ma === 5 && !!L3[0].kde, `co leží ve dvou autech, to se nesčítá: ${text(L3)}`);
}
// ——— ráno, které hráč zmeškal, se počítá podle kalendáře ———
{
  const pryc = (hodin: number) => {
    const { G } = nova('vorkuta');
    druhe('inta');
    S.cities.vorkuta.stations.truhlik = 3;
    S.t = 1440 * 20 + 1400;
    presun(G, 'inta');
    S.t += hodin * 60;
    presun(G, 'vorkuta');
    const N: string[] = [];
    dozen(G);
    return [pocet(S.store, 'brambory'), N.length][0];
  };
  over(pryc(0.5) === 0, `do půlnoci nic nezmeškal: ${pryc(0.5)}`);
  for (const h of [0.9, 2, 23, 24]) over(pryc(h) === 4, `${h} h přes jednu půlnoc = jedno ráno: ${pryc(h)}`);
  over(pryc(25) === 8, `25 h přes dvě půlnoci = dvě rána: ${pryc(25)}`);
}
{
  const { G } = nova('vorkuta');
  umi('cheKoure');
  umi('cheSvetlo');
  S.inv = [];
  const d0 = dayN();
  S.t += 1440 * 3;
  dnyPryc(G, d0);
  over(pocet(S.inv, 'kourovka') === 1 && pocet(S.inv, 'svetlice') === 1, `chemik si míchá i cestou: ${text(S.inv)}`);
}
// ——— zajatci: na sedmého není místo a hra to řekne ———
{
  const { G } = nova();
  const R = Array.from({ length: 7 }, () => zajmi(G.c));
  over(R.slice(0, 6).every(t => !t) && !!R[6] && G.c.zaj!.length === 6, `sedmý zajatec: ${text(R)}`);
}
// kdo se vzdá v cizím městě, ten jde pracovat domů k hráči
{
  const { G, f, postav } = boj();
  druhe('inta');
  G.me.a = { look: { kind: 'clovek' } };
  umi('velZajatci');
  const u = postav('lupic', 5);
  Object.assign(u, { name: 'Zloděj', head: {} });
  S.dom = 'inta';
  S.cities.inta.base = { b: 1, sec: 0, floor: 0, flat: 1 } as any;
  G.c.base = { b: -1, sec: 0, floor: 0, flat: 1 } as any;
  G.pocit = G.rekni = bez;
  try {
    f.yield(u);
  } catch (e) {
    over(false, `vzdal se a spadlo to: ${e}`);
  }
  over(S.cities.inta.zaj?.length === 1 && !G.c.zaj?.length, `zajatec z cizího města: doma ${text(S.cities.inta.zaj)}, tady ${text(G.c.zaj)}`);
}
// ——— dárek, u kterého se neví, co přinese, se dopředu neslibuje ———
{
  nova();
  S.hl = {
    ...S.hl,
    dary: Object.keys(VEL)
      .filter(id => VEL[id].dar[2]?.i?.[0] === 'neco')
      .map(id => ({ id, m: 'saratov' }))
  } as any;
  let jiste = 0,
    vsech = 0;
  for (let d = 1; d < 13; d++) (vynosDaru(() => jiste++, d, true), vynosDaru(() => vsech++, d));
  over(vsech > 3 && !jiste, `překvapení: přijde ${vsech}×, slíbeno ${jiste}×`);
}
// ——— raketa: zkušenost je za dílo, ne za kliknutí ———
{
  const doved = (davka: number) => {
    const { G } = nova();
    G.isHome = () => true;
    S.moc.st = [{ id: 'kosmodrom', m: 'saratov', hotovo: 1 }] as any;
    S.moc.rak = { dano: {}, dru: {} } as any;
    const m0 = S.dov.mec;
    let k = 0;
    for (let i = 0; i < 60 && S.moc.rak; i++) {
      S.store = [];
      for (const [id, n] of START) if ((S.moc.rak.dano[id] || 0) < n) add(S.store, mk(id, Math.min(davka, n - (S.moc.rak.dano[id] || 0))));
      if (!S.store.length) break;
      k += navezRaketu(G);
    }
    return [k, Math.round((S.dov.mec - m0) * 1e6)];
  };
  const a = doved(99),
    b = doved(1);
  over(a[0] === b[0] && a[1] === b[1], `raketa najednou ${text(a)}, po kusech ${text(b)}`);
}
// ——— co se rozdá ráno: předem řečené se rovná tomu, co opravdu přijde ———
{
  const { G } = nova('saratov');
  let klicu = 0;
  for (const b of G.city.blds) {
    const k = b.id + '/0';
    if (!V.VYNOS[b.kind as keyof typeof V.VYNOS] || G.c.houses[k]) continue;
    G.c.houses[k] = { klid: 80, mine: true, druh: b.kind, ...(klicu % 2 ? { lide: 1 } : {}) };
    klicu++;
  }
  over(klicu > 2, `ve městě je co obsadit: ${klicu}`);
  for (let den = 20; den < 32; den++) {
    const prislo: Record<string, number> = {},
      ceka: Record<string, number> = {};
    for (const [i, n] of V.jisteRano(G, G.c, den)) ceka[i] = (ceka[i] || 0) + n;
    V.vynosDomu(G, G.c, (i, n = 1) => (prislo[i] = (prislo[i] || 0) + n), [], den);
    for (const i in ceka) over((prislo[i] || 0) >= ceka[i], `den ${den}: slíbené ${i} ${ceka[i]}, přišlo ${prislo[i] || 0}`);
  }
  // dopředu se počítá i to, co přinese dobytý dům, ale ne to, co ještě nikdo neví
  const sDomy = dozrajeDoRana(G, G.c);
  let zitra = 0;
  for (const [i, n] of V.jisteRano(G, G.c, dayN() + 1)) if (ITEMS[i].food) zitra += n;
  over(!zitra || sDomy > 0, `ráno přinesou domy ${zitra} jídel, předpověď jich zná ${sDomy}`);
  // sám na sobě pozná lázně jen ten, kdo v nich byl
  G.c.houses['0/0'] = { klid: 80, mine: true, druh: 'lazne' } as any;
  G.c.bez = { dni: 0, co: {} } as any;
  for (const k in G.c.houses) if (k !== '0/0') delete G.c.houses[k];
  S.rad = 50;
  V.vynosDomu(G, G.c, bez, [], 25, true);
  over(S.rad === 50, `lázně na dálku neléčí: ${S.rad}`);
  V.vynosDomu(G, G.c, bez, [], 25);
  over(S.rad === 38, `lázně doma léčí: ${S.rad}`);
}
// ——— obchod: známá zakázka platí pro celé město a rada ji zná ———
{
  nova('vorkuta');
  const c2 = druhe('leningrad#2' in MESTO ? 'leningrad#2' : 'leningrad');
  S.cities.leningrad = { ...S.cities[c2.id], id: 'leningrad', zak: [] } as any;
  S.cities['leningrad#2'] = { ...S.cities[c2.id], id: 'leningrad#2' } as any;
  const z = { id: 'q', typ: 'dovoz', i: 'obili', n: 30, kdo: 'Sofie', kam: 'leningrad', z: 'leningrad', cena: 220, pok: 20, do: dayN() + 6 } as any;
  over(!O.samiShani('obili', 'leningrad'), 'bez zakázky se prodává');
  S.cities['leningrad#2'].zak = [z];
  over(O.samiShani('obili', 'leningrad') && O.samiShani('obili', 'leningrad#2'), 'nabídka z jedné čtvrti platí v celém městě');
  const zb = ITEMS.obili.zb!;
  O.svaz();
  O.zapisCeny();
  const cen = S.cenik![Object.keys(S.cenik!)[0]];
  S.cenik!.leningrad = [dayN(), cen[1].slice(0, ZBI[zb]) + '!' + cen[1].slice(ZBI[zb] + 1)] as any;
  S.cities['leningrad#2'].zak = [];
  const bezZ = O.kamS(zb);
  S.zak = [z];
  const sZ = O.kamS(zb);
  over(bezZ?.mesto === 'leningrad' && !bezZ.prodat, `levný nákup se poradí: ${text(bezZ)}`);
  over(!sZ || sZ.mesto !== 'leningrad' || sZ.prodat, `kdo to sám shání, tam se pro to neposílá: ${text(sZ)}`);
}
// ——— svaz: zkušební výpočet na opravdový nesahá ———
{
  nova('vorkuta');
  const s = O.svaz() as any;
  s.otresy = [[1, 2, 3, 4]];
  s.odriznuto = { a: 1 };
  const u = s.uloz();
  u.o[0][3] = 99;
  u.x.b = 1;
  over(s.otresy[0][3] === 4 && !s.odriznuto.b, 'uložený otisk trhu je kopie');
}
// ——— střet: kdo se jen připletl, ten nikoho nenahradí ———
{
  const { G, postav } = boj();
  G.units = [];
  S.stret = { kdo: 'lupic', n: 3, m: S.city, vuz: 1 } as any;
  G.jump = () => [4, 5, 6].forEach(x => postav('lupic', x));
  ST.zacniStret(G);
  const F0 = [...G.units];
  over(G.misto === 'silnice', 'u auta je se za co schovat');
  postav('pes', 9);
  const zive = G.units.filter((u: any) => u !== F0[0]);
  over(zive.length === 3 && ST.zbyvaZe(zive) === 2, `pes nenahradí padlého: ${ST.zbyvaZe(zive)}`);
  ST.ubyloStret(ST.zbyvaZe(zive));
  over(S.stret?.n === 2, `po načtení čekají dva: ${text(S.stret)}`);
  ST.ubyloStret(0);
  over(!S.stret, 'když jsou pryč všichni, kdo čekali, už se nečeká na nikoho');
  ST.konecStretu();
}
// ——— boj: připomínka od někoho se nezahazuje, kdo tu velí, zůstane, a zamčené schody nejsou útěk ———
{
  const { G, f, postav } = boj();
  S.inv = [{ i: 'kazeta', n: 1, u: ['x'] } as any, mk('ocel', 1)];
  over(f.smeti()?.i === 'ocel', `co má svůj příběh, to není smetí: ${text(f.smeti())}`);
  umi('recDost');
  const sef = postav('lupic', 5),
    muz = postav('lupic', 6);
  sef.foe = { ...sef.foe, id: 'pan_0' };
  sef.name = 'Velitel';
  const odesli: any[] = [];
  f.odejde = (u: any) => odesli.push(u);
  f.sanceDost = () => 100;
  over(f.foes.length === 2 && muz.foe.id === 'lupic', 'v sále jsou dva');
  G.floor = null;
  const popis = f.umi().find((q: any) => q.id === 'dost');
  over(/Velitel zůstane/.test(text(popis)), `popis řekne, kdo zůstane: ${text(popis)}`);
}
// ——— dílna: pojmenovaná věc se neupraví zbytečně ani k horšímu ———
{
  const { G } = nova();
  G.isHome = () => true;
  G.count = () => 99;
  G.can = () => true;
  S.plany = Object.keys(UPR).map(id => 'up:' + id);
  let zbytecne = 0,
    uzitecne = 0;
  for (const s of Object.values(JM).map(j => ({ i: j.i, n: 1, jm: j.id }) as St))
    for (const u of hodiSe(ITEMS[s.i])) {
      const t = D.braniUprave(G, { ...s, up: [], q: 4 }, u.id),
        a = slozeny(ITEMS[s.i], { ...s, up: [] }) as any,
        b = slozeny(ITEMS[s.i], { ...s, up: [u.id] }) as any,
        lepsi = Object.keys({ ...a, ...b }).some(
          k => k !== 'val' && k !== 'tich' && text(a[k]) !== text(b[k]) && (k !== 'dmg' || b.dmg[0] + b.dmg[1] > a.dmg[0] + a.dmg[1])
        );
      if (t === 'téhle nic nepřidá') zbytecne++;
      else uzitecne++;
      over(lepsi || t === 'téhle nic nepřidá' || /plán|chybí|\d|vadí|místo/.test(t), `${s.jm} + ${u.id}: nic nedá, a přesto jde: ${t}`);
    }
  over(zbytecne > 0 && uzitecne > zbytecne, `zbytečných ${zbytecne}, užitečných ${uzitecne}`);
}
// ——— vagon: varování před odpojením počítá i s tím, co se z něj vrátí ———
{
  const { a } = kolej('vorkuta', ['sluzba']);
  const b = bezVagonu(a, 0);
  over(a.vag.length === 1 && b.vag!.length === 0 && b.nak !== a.nak, 'zkouší se na kopii');
}
// ——— u karet jde sednout i naslepo ———
{
  nova('moskva');
  S.mos = { ...(S.mos || {}), vez: {}, pani: {} } as any;
  let t = '';
  try {
    t = radaPana(2);
  } catch (e) {
    t = String(e);
  }
  over(t.length > 5, `rada: ${t}`);
}
// ——— kde se to dá koupit, se počítá od města, ve kterém hráč je ———
{
  nova('vorkuta');
  S.dom = 'inta';
  const z = { i: 'obili', id: ITEMS.obili.zb } as any;
  const a = kdeMaji(z, 'vorkuta'),
    b = kdeMaji(z);
  over(text(a) === text(b), `bez určení platí město, kde hráč stojí: ${text(a)} ${text(b)}`);
}
// ——— stavba: hotový dům neuklízí, co k němu hráč dal, a čtvrť se počítá i dřív, než je vidět ———
{
  const { G } = nova();
  const E = G.city;
  let n = 0;
  while (jdeRust(E, n) && n < 9) n++;
  over(n > 0 && n < 9, `na mapu se jich vejde jen pár: ${n}`);
  over(!jdeRust(E, n) && !jdeRust(E, n + 2) && jdeRust(E, n - 1), 'co už stojí, ale vidět není, to se počítá');
  G.c.pristav = [{ k: 'kino', x: 1, z: 1, d: 0, n: 1, p: 1, od: dayN(), do: dayN() + 6, b: 99 }] as any;
  const kino = { id: 'kino', k: 'kino', jeden: 1, cena: [], dni: 6, n: 1, p: 1 } as any;
  over(P.stavetNejde(G, kino) === 'už se staví', `rozestavěné kino nestojí: ${P.stavetNejde(G, kino)}`);
  (G.c.pristav as any)[0].ok = 1;
  over(P.stavetNejde(G, kino) === 'ten už tu máš', 'hotové stojí');
}
// ——— výprava: kdo má náladu pod ochranou, tomu ji neklesne ani nezdařený lov ———
{
  const lov = (chrani: boolean) => {
    const { G } = nova(),
      q = osoba(G, 5, { mood: -0.8, rysy: ['hrdina'], zn: ['hrdina'], vyp: 'v1' });
    G.c.crew = [q];
    G.ui.G = G;
    S.vypravy = [{ id: 'v1', typ: 'lov', kdo: [q.id], od: dayN() - 1, do: dayN(), m: 'saratov' }] as any;
    if (chrani) (S.pov ||= {})['f:verici'] = 100;
    const N: string[] = [];
    denVyprav(G, N);
    return { m: q.mood, N };
  };
  let sObvazem = 0;
  for (let i = 0; i < 60; i++) {
    const { N } = lov(false);
    if (N.some(t => /obvazem/.test(t))) sObvazem++;
  }
  over(!sObvazem, `odvážný se vrátí bez obvazu: ${sObvazem}× s ním`);
  const kles = (ch: boolean) => Array.from({ length: 80 }, () => lov(ch).m).filter(m => m < -0.8).length;
  over(kles(false) > 0, 'nezdařený lov náladu kazí');
  over(!kles(true), 'pod ochranou věřících neklesne ani po lovu');
}
// ——— ošetřit jde i na dvoře, když je sklad na dosah; v boji ne ———
{
  const { G } = nova();
  over(kdeLeky(G).length === 1, 'daleko od domu jen z batohu');
  G.naDvore = () => true;
  over(kdeLeky(G).includes(S.store), 'na dvoře i ze skladu');
  G.mode = 'boj';
  over(!kdeLeky(G).includes(S.store), 'v boji se přes dvůr neběhá');
}
// ——— vlastní lidé na dvoře ———
{
  const { G } = nova();
  umi('ticKapsa');
  const q = osoba(G, 3),
    u: any = { id: q.id, crew: q, npc: { id: q.id, hired: true }, st: 'klid', side: 'npc', dist: () => 1, a: { look: { kind: 'clovek' } } };
  let ok: unknown = 'spadlo';
  try {
    ok = smiOkrast(G, u);
  } catch {
    /* spadlo */
  }
  over(ok === false, `vlastním lidem do kapes nesahá a nespadne to: ${ok}`);
}
/** Vrt, který po pásu nebo trubce plní sklad; `druhy` = na trubce je ještě jeden. */
function sVodou(Y: any, cim: 'pas' | 'trubka', druhy = false): any[] {
  const M = sestava(Y, [['vrt', 0, 0], ['sklad', 4, 0], ...(druhy ? [['sklad', 2, 1] as [string, number, number]] : [])]); // prettier-ignore
  const [w] = Y.size('vrt');
  for (let x = M[0].x + w; x < M[1].x; x++) cim === 'pas' ? Y.lay(x, M[0].z, 1) : Y.trubka(x, M[0].z);
  Y.index();
  return M;
}
// ——— palivo: na kolik to podle nákladu ujede, na tolik to doopravdy vyjede, i s vrakem na laně ———
for (const t of Object.keys(AUT).filter(t => ['kanystr', 'ropa'].includes(AUT[t].pali?.[0] as string) && AUT[t].kudy !== 'koleje'))
  for (const vrak of [false, true])
    for (const kanystru of [2, 4, 9]) {
      nova('vorkuta', 171995);
      const p = AUT[t].pali![0];
      const a = auto(t, 'a1', 'vorkuta', { nak: [{ i: p, n: kanystru } as St] });
      S.t = 1440 * 40 + 720;
      S.auta = [a, auto('ziguli', 'v1', 'vorkuta', { vrak: 1, st: 10, ...(vrak ? { vlek: 'a1' } : {}) })];
      const dojede = N.vydrzi(a, 'pal'),
        chce = (km: number) => palivoNa(a, 'vorkuta', 'inta', km)!.n;
      over(
        chce(dojede * 0.96) <= kanystru && chce(dojede * 1.06) > kanystru,
        `${t}, vrak ${vrak}, ${kanystru}: ukazuje ${dojede} km, stojí ${chce(dojede)}`
      );
      a.nak = [];
      S.store = [{ i: p, n: 400 } as St];
      N.dopln(a, 'pal');
      over(N.vydrzi(a, 'pal') > 499.9 && chce(500) <= pocet(a.nak, p), `${t}, vrak ${vrak}: + 500 km naložilo ${pocet(a.nak, p)}, chce ${chce(500)}`);
    }
// ——— jídlo na cestu: od nejlevnějšího, ať leží kdekoliv ———
for (const kde of ['sklad', 'auto', 'obojí'])
  for (const zamceno of [false, true]) {
    nova('vorkuta', 171995);
    const a = auto('uaz', 'a1'),
      b = auto('ziguli', 'b1');
    S.auta = [a, b];
    const drahe = { i: 'kaviar', n: 12 } as St,
      levne = { i: 'chleb', n: 12 } as St;
    S.store = kde === 'auto' ? [levne] : [drahe];
    b.nak = kde === 'auto' ? [drahe] : [levne];
    if (kde === 'obojí') S.store.push({ i: 'chleb', n: 2 } as St);
    if (zamceno) S.zamky = ['chleb'];
    const n = N.dopln(a, 'jidlo');
    over(n > 0 && pocet(a.nak, zamceno ? 'kaviar' : 'chleb') === n, `jídlo, levné v ${kde}, zamčené ${zamceno}: naložilo ${text(a.nak)}`);
  }
// ——— porucha: odložit jde jednou, nová nezdědí starý termín a zítřek platí i na cestách ———
for (const p of PORUCHY) {
  const { G } = nova(),
    Y = G.yard,
    m = Y.put('katr', ...volno(Y, 'katr')!);
  Object.assign(G, { solids: bez, yv: { spark: bez } });
  m.po = p.id;
  const volby = () => TO.poruchaSit(G, m).o,
    pred = volby().length,
    odklad = p.o.filter(v => v?.z[0] === 'D').length;
  if (odklad) {
    const v = volby()[p.o.filter(Boolean).findIndex(q => q!.z[0] === 'D')];
    v.ok!.fce!();
    over(m.po && m.pd === dayN() + 1, `${p.id}: odloženo na ${m.pd}`);
    over(volby().length === pred - odklad && volby().length > 0, `${p.id}: podruhé se odložit nedá, voleb ${volby().length} z ${pred}`);
  }
  volby()[p.o.filter(v => v && v.z[0] !== 'D').findIndex(v => v!.z[0] === 'H')]?.ok!.fce!();
  over(!m.po && !m.pd, `${p.id}: spravené nemá termín (${m.pd})`);
  m.pd = dayN() + 1;
  const nova1 = TO.porouchej(G);
  over(nova1 === m && !m.pd, `${p.id}: nová porucha zdědila termín ${m.pd}`);
}
for (const kde of ['doma', 'cestou', 'jinde', 'osada'])
  for (const noci of [1, 3])
    for (const pd of [1, 2, 0]) {
      const { G } = nova(),
        d0 = dayN();
      let c = G.c;
      if (kde === 'jinde') S.city = 'inta';
      if (kde === 'jinde') ((G.c = S.cities.inta = { ...druhe('inta') }), (G.yard = null));
      if (kde === 'osada') c = druhe('inta');
      const Y = kde === 'doma' || kde === 'cestou' ? G.yard : new Yard(c, postav(c, true));
      const m = Y.put('katr', ...volno(Y, 'katr')!);
      Object.assign(m, { po: 'lozisko', pd: pd ? d0 + pd : undefined });
      if (kde === 'cestou') ((S.t += 1440 * noci), dnyPryc(G, d0));
      else
        for (let i = 0; i < noci; i++) {
          S.t += 1440;
          if (kde === 'doma') TO.denPoruch(G, []);
          else denDvoru(G, []);
        }
      const ma = kde === 'osada' || (pd > 0 && pd <= noci);
      over(!m.po === ma && (!m.po || !!m.pd === !!pd), `porucha ${kde}, ${noci} nocí, termín za ${pd}: ${text([m.po, m.pd])}`);
    }
// spravený stroj na cestách i vyrábí: tři dny s jednodenní poruchou jsou víc než tři dny s věčnou
{
  const vody = (pd: number, po = true) => {
    const { G } = nova(),
      d0 = dayN(),
      [m, s] = sVodou(G.yard, 'pas');
    // ať se to má kam vejít
    s.pr = { ko: 200 };
    S.store = [];
    if (po) Object.assign(m, { po: 'lozisko', pd: pd ? d0 + pd : undefined });
    G.yard.run(60, 1);
    zapisTok(G);
    S.store = [];
    S.t += 1440 * 3;
    dnyPryc(G, d0);
    return pocet(S.store, 'voda');
  };
  const zdravy = vody(0, false),
    jednou = vody(1),
    vecne = vody(0);
  over(
    zdravy > 0 && !vecne && jednou > zdravy * 0.55 && jednou < zdravy * 0.8,
    `vody za tři dny: zdravý ${zdravy}, do rána ${jednou}, věčně ${vecne}`
  );
}
// ——— sklad, do kterého se nedá dostat, nebere nic: ani z pásu, ani z potrubí ———
for (const cim of ['pas', 'trubka'] as const) {
  const vody = (stav: string, druhy = false) => {
    const { G } = nova(),
      Y = G.yard;
    S.vyz = ['potrubi'];
    S.store = [];
    const [, s] = sVodou(Y, cim, druhy);
    if (stav === 'porucha') s.po = 'medved';
    if (stav === 'rozbitý') s.hp = 0;
    Y.index();
    Y.run(360, 1);
    return pocet(S.store, 'voda');
  };
  over(vody('jede') > 0, `${cim}: dobrý sklad vodu bere`);
  for (const stav of ['porucha', 'rozbitý']) over(!vody(stav), `${cim}, sklad ${stav}: přibylo ${vody(stav)}`);
  if (cim === 'trubka') over(vody('porucha', true) > 0, 'přepad z potrubí si najde druhý sklad, který bere');
}
// ——— město má jedna čísla pro všechny čtvrti ———
for (const cast of ['leningrad', 'leningrad#2']) {
  const { G } = nova('leningrad');
  const c = cast === 'leningrad' ? G.c : (S.cities[cast] = zapomen.nove(cast, 5, 1, MESTO.leningrad) as any);
  G.c = c;
  S.city = cast;
  G.cislo('strach', -10);
  over(cisla(S.cities.leningrad).strach === 35 && cisla(c).strach === 35, `${cast}: strach ${cisla(S.cities.leningrad).strach}/${cisla(c).strach}`);
  G.cislo('lide', 7);
  over(cisla(S.cities.leningrad).lide === 47, `${cast}: lidé ${cisla(S.cities.leningrad).lide}`);
  const bezpeci = (n: number) => ((cisla(S.cities.leningrad).strach = n), stropy(c).find(x => x.k === 'bezpeci')!.n);
  over(bezpeci(20) > bezpeci(90) && strachM(c) === 90, `${cast}: kolik lidí se odváží, záleží na strachu města`);
}
// ——— zazděný byt: silný si vybere, jestli rychle, nebo potichu ———
for (const sil of [9, 10])
  for (const um of ['', 'tezZed'])
    for (const cim of ['', 'krumpac', 'kladivo']) {
      const { G } = nova();
      S.a.sil = sil;
      if (um) S.umi.push(um);
      S.inv = cim ? [mk(cim)] : [];
      G.floor = { b: { id: 0 }, sec: 0 };
      G.crowKind = () => 'noha';
      G.rule = () => false;
      const L = dvere(G, { brick: true } as any),
        q = (id: string) => L.find(v => v.id === id);
      over(!!q('zed') === (sil >= 10 || !!um), `zeď, síla ${sil}, ${um}: prorazit ${!!q('zed')}`);
      over(q('kopat') && !q('kopat')!.no === !!cim, `zeď, síla ${sil}, ${um}, ${cim || 'bez nářadí'}: potichu „${q('kopat')?.no}“`);
    }
konec();
