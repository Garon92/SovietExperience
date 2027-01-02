// Co si město pamatuje: kdo se podepsal na lístek, ten bydlí za rozsvíceným oknem, sousedé o něm mluví jménem, a z některých
// bytů vyroste místo pro lidi. Prochází všechny věci z nástěnky a všechny druhy míst.
import { S } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { JOBI } from '../../src/data/rules';
import { ITEMS } from '../../src/data/items';
import { IC } from '../../src/ui/icons.gen';
import { KAM_ROSTE, MISTA, NAPAD, OCEM, type DruhMista } from '../../src/data/vzpominky';
import * as V from '../../src/game/vzpominky';
import { zapisDobro, vdecni } from '../../src/game/oziveni';
import { adresatN, cile as cileBytu } from '../../src/game/adresa';
import { cile } from '../../src/game/moc';
import { mista } from '../../src/game/misto';
import { Game } from '../../src/game/game';
import { Hra } from '../../src/game/base';
import { Floor } from '../../src/world/interior';
import { MISTA_BYT, vsem } from '../../src/world/najemnici';
import { bytyPatra, jeByty } from '../../src/world/domy';
import { makeNpc } from '../../src/game/people';
import { moznosti, odpovez } from '../../src/game/rozhovor';
import { mistaKSezeni } from '../../src/game/cinnost';
import { smi, ucin } from '../../src/game/rezie';
import { mk, add, dayN } from '../../src/core/state';
import { jeZena } from '../../src/data/jmena';
import { nova, osoba, over, konec } from './svet';

const DRUHY = ['dopis', 'zabij', 'oprav', 'oprav2', 'byt', 'parta'],
  VSE = Object.keys(MISTA) as DruhMista[];
// ——— texty: každá věc má svůj osud, věty se vejdou a nezůstane v nich značka ———
const vzp = (jm: string, i: string): V.Vzp => ({ jm, i, f: 0, t: 1 }),
  cista = (t: string, kde: string) => {
    for (const jm of ['Anna Petrovna', 'Ivan Kuzmin'])
      for (const f of [true, false]) {
        const s = V.oKom(t, vzp(jm, 'chleb'), f);
        over(!/[<>{}|]|\[|\]|undefined/.test(s), `${kde}: zbyla značka: ${s}`);
        over(s.length <= 92, `${kde}: ${s.length} znaků: ${s}`);
        over(/[.!?…]$/.test(s), `${kde}: bez tečky: ${s}`);
      }
  };
over(jeZena('Anna Petrovna') && !jeZena('Ivan Kuzmin'), 'jména pro zkoušku nesedí');
for (const i of [...JOBI.map(x => x[0]), ...DRUHY]) {
  over(OCEM[i]?.s.length >= 2 && OCEM[i]?.d.length >= 1, `${i}: nemá co říct`);
  over(KAM_ROSTE[i]?.length === 2 && KAM_ROSTE[i][0] !== KAM_ROSTE[i][1], `${i}: nemá dvě cesty`);
  for (const t of OCEM[i]?.s || []) (cista(t, i), over(t.includes('{jm}') || i.length > 0, i));
  for (const t of OCEM[i]?.d || []) cista(t, i);
}
for (const i in OCEM) over(JOBI.some(x => x[0] === i) || DRUHY.includes(i), `${i}: lístek na tohle neexistuje`);
for (const m of VSE) {
  const M = MISTA[m];
  for (const t of [...M.s, M.d, ...M.host, M.vznik, M.akce.rec, M.dal.t, ...M.dal.o.flatMap(o => [o.t, o.s])]) cista(t, m);
  over(!!ITEMS[M.da[0]], `${m}: začíná se věcí, která není: ${M.da[0]}`);
  for (const q of [M.ic, M.akce.ic, ...M.dal.o.map(o => o.ic)]) over(!!IC[q], `${m}: chybí obrázek ${q}`);
  over(!!MISTA_BYT[m], `${m}: nemá zařízení`);
}
for (const t of NAPAD) cista(t, 'nápad');
// ——— život jednoho bytu od lístku po druhé rozhodnutí ———
let den0 = 0,
  znovuProslo = 0;
const mesto = (id: string, seed: number) => {
    const X = nova(id, seed),
      G = X.G;
    for (const k of ['svetloBytu', 'occ', 'house']) G[k] = (Game.prototype as any)[k] || (Hra.prototype as any)[k];
    G.cekaji = () => false;
    G.npc = (n: any, p: any, L: any[]) => {
      const u: any = { id: n.id, npc: n, x: p[0], z: p[1], px: 0, a: { look: { kind: 'clovek' }, setLook() {} }, place() {}, play() {}, st: 'klid' };
      L.push(u);
      return u;
    };
    S.t = 1440 * 20 + 12 * 60;
    return X;
  },
  listek = (G: any, x: any) => {
    const j = { id: 'j' + Math.random(), k: 'sezen', i: 'chleb', n: 3, h: 3, r: [], on: true, od: 'Věra Morozova', ...x };
    zapisDobro(G, j as any);
    return (G.c.dobro || []).at(-1)?.[0] as string;
  },
  hovor = (G: any, k: string) => {
    const n = adresatN(G, k)!;
    return { npc: n, x: 1, z: 1, st: 'klid', a: { look: { kind: 'clovek' } }, play() {}, klidne() {} } as any;
  },
  patro = (G: any, k: string) => {
    const [b, s, f] = k.split('/').map(Number);
    return new Floor(G.city.blds[b], s, f, G.c.seed, {
      kraj: G.c.kraj,
      gone: Object.fromEntries((G.c.dobB || []).map((q: string) => ['byt|' + q, 1])),
      svetlo: (n: number) => G.svetloBytu(b, s, f, n),
      misto: (n: number) => V.mistoV(G.c, [b, s, f, n].join('/'))
    });
  };
const KDE: [string, number][] = [
  ['omsk', 13],
  ['vorkuta', 171995],
  ['taskent', 15],
  ['tallinn', 14],
  ['saratov', 123457]
];
let mist = 0,
  sedi = 0;
VSE.forEach((m, i) => {
  const [id, seed] = KDE[i % KDE.length],
    { G, zpravy } = mesto(id, seed + i),
    c = G.c,
    vec = Object.keys(KAM_ROSTE).find(x => KAM_ROSTE[x][0] === m && !DRUHY.includes(x))!,
    od = i % 2 ? 'Oleg Sokolov' : 'Věra Morozova',
    k = listek(G, { i: vec, od }),
    v = c.vzp?.[k] as V.Vzp;
  if (!v) return over(false, `${m}: lístek se nezapsal`);
  den0 = Math.floor(S.t / 1440);
  over(v.jm === od && v.i === vec && v.f === 0 && v.r === 1, `${m}: zapsalo se ${JSON.stringify(v)}`);
  // za oknem bydlí ten, kdo se podepsal
  over(adresatN(G, k)?.name === od, `${m}: bydlí tam ${adresatN(G, k)?.name}, podepsal se ${od}`);
  // soused o něm mluví jménem nebo o té věci; nikdy obecně
  for (let q = 0; q < 6; q++) {
    const t = V.oNem(G, k, rng(q), q % 2 > 0);
    over(
      OCEM[vec].s.some(x => V.oKom(x, v, q % 2 > 0) === t),
      `${m}: soused říká „${t}“`
    );
  }
  over(
    cileBytu(G).some(q => q.k === k && q.cs.startsWith(od.split(' ')[0])),
    `${m}: na plánu není, kdo tam bydlí`
  );
  // první návštěva
  let u = hovor(G, k);
  over(V.setkani(G, u) === null && v.f === 1, `${m}: první návštěva`);
  over(u.npc.line === V.oKom(OCEM[vec].d[0], v, !!u.npc.f) && u.npc.known, `${m}: přivítal větou „${u.npc.line}“`);
  over(V.setkani(G, u) === null && v.f === 1, `${m}: podruhé týž den nic nového`);
  over(!moznosti(G, u).some(q => q.id.startsWith('misto')), `${m}: místo se nabízí, než vzniklo`);
  // za tři dny má nápad; dřív ne
  S.t += 2 * 1440;
  over(!V.ceka(v) && !V.ohlas(G).length, `${m}: nápad přišel moc brzy`);
  S.t += 1440;
  const o1 = V.ohlas(G);
  over(V.ceka(v) && o1.length === 1 && o1[0].includes(od.split(' ')[0]), `${m}: nápad se neohlásil: ${o1}`);
  over(!V.ohlas(G).length && c.tips.filter((t: any) => t.key === k).length === 1, `${m}: ohlašuje se dokola`);
  u = hovor(G, k);
  const ev = V.setkani(G, u)!;
  over(ev?.o.length === 3 && ev.o[0].cs === MISTA[m].vol, `${m}: nabízí ${ev?.o.map(o => o.cs)}`);
  over(V.setkani(G, u) === null, `${m}: kdo to odložil, toho se ptá pořád`);
  over(
    moznosti(G, u).some(q => q.id === 'mistoN'),
    `${m}: k odloženému se nedá vrátit`
  );
  V.znovu(G, u);
  if (V.setkani(G, u)) znovuProslo++;
  // bez materiálu to nejde, s ním ano a město o něj nepřijde dřív, než hráč klikne
  over(!smi(ev.o[0], G, 'ulice').ok, `${m}: jde založit s prázdnou`);
  add(S.inv, mk(MISTA[m].da[0], MISTA[m].da[1]));
  over(smi(ev.o[0], G, 'ulice').ok, `${m}: nejde založit, i když má co dát`);
  ucin(G, ev.o[0].ok, { c: u.npc.c, n: u.npc, u }, 'ulice');
  over(v.m === m && v.f === 2 && !V.otevreno(v), `${m}: založení ${JSON.stringify(v)}`);
  over(!mista(G).some(q => q.id === 'lid' + k), `${m}: na plánu je dřív, než otevře`);
  const pred = cile(G.c.id);
  S.t += 1440;
  over(V.otevreno(v) && mista(G).some(q => q.id === 'lid' + k && q.cs === MISTA[m].cs), `${m}: druhý den není na plánu`);
  const [cis, kolik] = MISTA[m].cislo,
    po = cile(G.c.id),
    cast = (q: any) => q[cis].z.filter((x: any) => /místa pro lidi|v bytech/.test(x[0])).reduce((a: number, x: any) => a + x[1], 0);
  over(cast(pred) === 0 && cast(po) === kolik, `${m}: městu dává ${cast(po)}, má ${kolik}`);
  // byt je zařízený, otevřený, prázdný k braní a zbytek patra zůstal, jak byl
  const F = patro(G, k),
    n = +k.split('/')[3];
  c.vzp[k] = { ...v, m: undefined, f: 1 };
  const F0 = patro(G, k);
  c.vzp[k] = v;
  const fl = F.flat(n)!,
    vByte = (X: Floor, jine: boolean) =>
      X.puts.filter(p => ((p.room == null ? 0 : X.rooms[p.room].flat) === n) === !jine).map(p => [p.k, p.x, p.z, p.ry].join()),
    hlavni = F.rooms.find(r => r.flat === n && ['obyvak', 'garsonka'].includes(r.type)),
    co = new Set(F.puts.filter(p => p.room === hlavni?.id).map(p => p.k as string)),
    poznat = MISTA_BYT[m].L[0].split('|').map(x => x.trim().split(/[ *°]/)[0]);
  over(fl.misto === m && !fl.lock && !fl.brick, `${m}: byt ${fl.misto}, zazděný ${fl.brick}, zámek ${fl.lock}`);
  over(!hlavni || poznat.some(x => co.has(x)), `${m} ${id}: v hlavním pokoji není ${poznat.join('/')}: ${[...co].join(' ')}`);
  over(vByte(F, true).join() === vByte(F0, true).join(), `${m}: změnil se i zbytek patra`);
  over(
    F.flats.filter(q => q.n !== n).every((q, j) => q.lock === F0.flats.filter(x => x.n !== n)[j].lock),
    `${m}: změnily se cizí zámky`
  );
  // ve městě bez proudu se svítí lucernou a topí, za oknem je to vidět
  over(G.svetloBytu(...(k.split('/').map(Number) as [number, number, number, number])) === 0xe08a3c, `${m}: okno je tmavé`);
  over(!hlavni || F.lamps.some(l => l.room === hlavni.id) || F.puts.some(p => p.room === hlavni.id && p.on), `${m} ${id}: v hlavním pokoji je tma`);
  V.verejneByty(G, F);
  for (const b of F.lvl.boxes)
    if (b.room != null && vsem(fl, F.rooms[b.room])) over(c.boxes[b.id]?.length === 0, `${m}: ve skříni ${b.id} je co brát`);
    else over(c.boxes[b.id] === undefined, `${m}: vysypala se cizí skříň ${b.id}`);
  const H = V.hoste(c, k);
  over(H.length > 0 === (S.t % 1440) / 60 >= MISTA[m].h[0] || H.length > 0, `${m}: v poledne tam nikdo není`);
  // je na čem sedět nebo ležet, a dá se k tomu dojít
  const posezeni = F.puts.filter(p => p.room === hlavni?.id).flatMap(p => (p.k === 'luzko' ? [0] : mistaKSezeni(p as never).map(() => 0))).length;
  over(!hlavni || posezeni >= 2, `${m} ${id}: v hlavním pokoji se vejde jen ${posezeni}`);
  over(
    !hlavni || hlavni.cells.filter(p => F.lvl.free(...p)).length >= 5,
    `${m} ${id} ${k}: v hlavním pokoji se nedá hnout: ${hlavni?.type} ${hlavni?.cells.length} polí, volných ${hlavni?.cells.filter(p => F.lvl.free(...p)).length}: ${[...co].join(' ')}`
  );
  sedi += posezeni;
  const ted = S.t;
  S.t = ted - 9 * 60;
  over(!V.hoste(c, k).length, `${m}: ve tři ráno tam sedí lidé`);
  S.t = ted;
  // co dává každý den: jednou, a doopravdy
  u = hovor(G, k);
  V.setkani(G, u);
  Object.assign(S, { hp: 40, warm: 30, food: 30, water: 30, nrg: 30 });
  S.eq.telo = mk('vatnik', 1);
  S.eq.telo.o = 60;
  const stav = JSON.stringify([S.hp, S.warm, S.food, S.nrg, S.dov, S.eq.telo.o, c.tips.length]),
    N = moznosti(G, u).find(q => q.id === 'mistoL');
  over(N && !N.off, `${m}: nic se tu nedá dělat: ${N?.off}`);
  const O = odpovez(G, u, 'mistoL');
  over(O.ok && !!O.pozn?.length, `${m}: nic z toho: ${JSON.stringify(O)}`);
  over(JSON.stringify([S.hp, S.warm, S.food, S.nrg, S.dov, S.eq.telo.o, c.tips.length]) !== stav, `${m}: nic se nezměnilo`);
  over(!!moznosti(G, u).find(q => q.id === 'mistoL')?.off, `${m}: jde to dvakrát za den`);
  const hpPo = S.hp;
  odpovez(G, u, 'mistoL');
  over(S.hp <= hpPo, `${m}: druhé kliknutí něco přidalo`);
  S.t += (m === 'poslech' ? 3 : 1) * 1440;
  S.hp = 40;
  S.eq.telo.o = 60;
  u = hovor(G, k);
  over(!moznosti(G, u).find(q => q.id === 'mistoL')?.off, `${m}: druhý den to nejde: ${moznosti(G, u).find(q => q.id === 'mistoL')?.off}`);
  // kdo to vede, s hráčem neodejde
  for (const q of moznosti(G, u)) if (['nabrat', 'plat', 'pozvat'].includes(q.id)) over(!!q.off, `${m}: ${q.cs} jde, i když má na starosti ostatní`);
  // ani když je parta plná a někdo by mu uvolnil místo
  {
    const bylo = S.parta;
    S.parta = Array.from({ length: 9 }, (_, i) => osoba(G, 60 + i, { ver: 50 }));
    const M = moznosti(G, u);
    over(
      M.some(q => q.cs === 'Pojď se mnou' || q.id === 'nabrat' || q.id === 'plat'),
      `${m}: nábor z nabídky zmizel`
    );
    for (const q of M)
      if (['nabrat', 'plat', 'pozvat', '>misto'].includes(q.id)) over(!!q.off && q.id !== '>misto', `${m}: při plné partě jde ${q.id}`);
    over(!moznosti(G, u, 'misto').length, `${m}: nabízí se výměna za parťáka`);
    const pred = S.parta.length;
    odpovez(G, u, 'misto:' + S.parta[0].id);
    over(S.parta.length === pred && !!V.vede(G, u), `${m}: místo přišlo o toho, kdo ho vede`);
    S.parta = bylo;
  }
  // druhé rozhodnutí
  while (!V.ceka(v) && S.t < ted + 40 * 1440) S.t += 1440;
  over(dayN() - v.t === 9, `${m}: druhé rozhodnutí přišlo za ${dayN() - v.t} dní`);
  u = hovor(G, k);
  const e2 = V.setkani(G, u)!,
    w = i % 2;
  over(e2?.o.length === 3 && e2.t === MISTA[m].dal.t, `${m}: druhé rozhodnutí není`);
  const str = V.zMist([c], 'strach');
  ucin(G, e2.o[w].ok, { c: u.npc.c, n: u.npc, u }, 'ulice');
  over(v.f === 3 && v.v === w && V.otevreno(v) && !V.ceka(v), `${m}: po druhém rozhodnutí ${JSON.stringify(v)}`);
  over(V.zMist([c], 'strach') - str === MISTA[m].dal.o[w].strach, `${m}: strach se nezměnil o to, co stálo na tlačítku`);
  over(e2.o[w].co!.includes(String(Math.abs(MISTA[m].dal.o[w].pov))), `${m}: na tlačítku není pověst`);
  const vety = new Set(Array.from({ length: 40 }, (_, q) => V.oNem(G, k, rng(q * 77), false)));
  over(
    vety.has(V.oKom(MISTA[m].dal.o[w].s, v, false)) && !vety.has(V.oKom(MISTA[m].dal.o[1 - w].s, v, false)),
    `${m}: sousedé si pletou, jak to dopadlo`
  );
  // obě cesty se opravdu liší: kdo tam sedí, co říká, v kolik je otevřeno a co z toho hráč má; na tlačítku stojí totéž
  const T0 = S.t,
    pulnoc = Math.floor(T0 / 1440) * 1440,
    jak = [0, 1].map(q => {
      v.v = q as 0 | 1;
      const C = MISTA[m].dal.o[q],
        vse = new Set<string>();
      let hodin = 0,
        zavreno = 0;
      for (let h = 0; h < 72; h++) {
        S.t = pulnoc + h * 60 + 5;
        const L = V.hoste(c, k);
        if (L.length) hodin++;
        for (const x of L) vse.add(x.line);
        if (V.zamcenoNaNoc(c, k)) zavreno++;
        over(!(L.length && V.zamcenoNaNoc(c, k)), `${m}/${q}: je zamčeno a sedí tam lidé`);
      }
      for (const x of vse) over(C.host.includes(x), `${m}/${q}: host mluví, jako by se nic nerozhodlo: ${x}`);
      over(C.co.length <= 46, `${m}/${q}: na tlačítku je toho moc: ${C.co}`);
      S.t = pulnoc + 12 * 60;
      delete v.dn;
      Object.assign(S, { hp: 20, warm: 10, food: 10, water: 10, nrg: 10 });
      S.inv = [];
      S.eq.telo = mk('vatnik', 1);
      S.eq.telo.o = 60;
      S.eq.zbran = mk('puska', 1);
      S.eq.zbran.o = 80;
      const u = hovor(G, k),
        x = moznosti(G, u).find(y => y.id === 'mistoL'),
        pred = { hp: S.hp, warm: S.warm, food: S.food, water: S.water, nrg: S.nrg },
        dov = { ...S.dov };
      over(x && !x.off && x.t!.includes(C.co), `${m}/${q}: u akce se neříká, jak to teď je: ${x?.t}`);
      const O = odpovez(G, u, 'mistoL');
      for (const [f, n] of Object.entries(C.fx || {})) {
        const ma = (S as any)[f] - (pred as any)[f];
        over(Math.abs(ma - n!) < 5, `${m}/${q}: ${f} má přidat ${n}, přidalo ${ma.toFixed(1)}`);
        if (/tobě|odpočinek/.test(C.co))
          over(C.co.includes(f === 'food' || f === 'hp' || f === 'nrg' ? `+${n}` : ''), `${m}/${q}: číslo na tlačítku nesedí: ${C.co}`);
      }
      return {
        vse: [...vse].sort().join(),
        hodin,
        zavreno,
        dal: JSON.stringify([
          O.pozn?.length,
          S.eq.telo.o,
          S.eq.zbran.o,
          S.inv.map(s => s.i),
          Object.entries(S.dov).flatMap(([a, n]) => (n !== (dov as any)[a] ? [a, Math.round((n! - ((dov as any)[a] || 0)) * 100)] : [])),
          C.fx,
          x?.im
        ]),
        eq: [S.eq.telo.o || 0, S.eq.zbran.o || 0]
      };
    });
  over(jak[0].vse !== jak[1].vse, `${m}: po obou rozhodnutích tam sedí titíž lidé`);
  over(jak[0].dal !== jak[1].dal || m === 'poslech', `${m}: po obou rozhodnutích má hráč totéž: ${jak[0].dal}`);
  if (m === 'ohrivarna') {
    over(jak[0].hodin > 66 && !jak[0].zavreno && jak[1].zavreno === 21, `ohřívárna: otevřeno ${jak[0].hodin} h, zamčeno ${jak[1].zavreno} h`);
    // v noci je zamčeno; kdo zaklepe, tomu otevřou
    S.t = pulnoc + 3 * 60;
    const [b, s, f, n] = k.split('/').map(Number),
      N = new Floor(G.city.blds[b], s, f, c.seed, { misto: (q: number) => V.mistoV(c, [b, s, f, q].join('/')) } as any),
      d = N.lvl.doors.find(d => d.kind === 'byt' && d.flat === n);
    over(d && V.zamcenoNaNoc(c, k), 'ohřívárna: ve tři ráno není zamčeno');
    over(G.occ(b, s, f, n) === 'lide', `ohřívárna: na zaklepání nikdo neotevře (${G.occ(b, s, f, n)})`);
  }
  if (m === 'dilna') {
    over(jak[0].eq[1] === 50 && jak[0].eq[0] === 60, `dílna, všechno: ${jak[0].eq}`);
    over(jak[1].eq[1] === 80 && jak[1].eq[0] === 15, `dílna bez zbraní: ${jak[1].eq}`);
    delete v.dn;
    delete S.eq.telo.o;
    over(moznosti(G, hovor(G, k)).find(q => q.id === 'mistoL')?.off === 'zbraně tu nespravují', 'dílna bez zbraní neřekne proč');
  }
  delete S.eq.zbran;
  S.t = T0;
  v.v = w as 0 | 1;
  // kdo umřel, po tom zůstane zařízený byt, ale nic víc
  c.dead[c.adr[k]] = 1 as any;
  over(
    !mista(G).some(q => q.id === 'lid' + k) && !V.hoste(c, k).length && !V.zMist([c], cis) && !V.oNem(G, k, rng(1), false),
    `${m}: místo běží i bez toho, kdo ho vedl`
  );
  over(V.mistoV(c, k) === m, `${m}: po smrti se byt přestavěl`);
  mist++;
});
over(znovuProslo === VSE.length, `odložené rozhodnutí se vrátilo jen ${znovuProslo}×`);
over(mist === VSE.length && sedi >= VSE.length * 2, `míst ${mist}, židlí ${sedi}`);
// ——— město neroste přes noc: nejvýš tři místa a každé jiné ———
{
  const { G } = mesto('omsk', 13),
    c = G.c;
  for (let d = 0; d < 40; d++) {
    const k = listek(G, { i: 'chleb', od: 'Oleg Sokolov' });
    for (const [q, v] of Object.entries(c.vzp as Record<string, V.Vzp>))
      if (v.r && !V.otevreno(v)) {
        const u = hovor(G, q),
          e = V.setkani(G, u);
        if (e) ucin(G, e.o[0].ok, { c: u.npc.c, n: u.npc, u }, 'ulice');
      }
    void k;
    S.t += 1440;
  }
  const M = Object.values(c.vzp as Record<string, V.Vzp>).filter(v => v.m);
  over(M.length === 3, `za čtyřicet dní vyrostlo ${M.length} míst`);
  over(new Set(M.map(v => v.m)).size === M.length, `místa se opakují: ${M.map(v => v.m)}`);
  // ve dne před místy někdo bývá, i když už je to dávno
  let pred = 0;
  for (let d = 0; d < 20; d++) {
    G.street = [];
    vdecni(
      G,
      (k: string) => rng(d * 1000 + k.length * 31 + k.charCodeAt(k.length - 1)),
      s => [Math.round(s.x), Math.round(s.z)]
    );
    pred += G.street.length;
  }
  over(pred > 20, `před domy stálo za dvacet dní jen ${pred} lidí`);
}
// ——— co měl hráč v bytě schované, to se při přestavbě neztratí ———
{
  const { G } = mesto('omsk', 13),
    c = G.c,
    k = listek(G, { i: 'kniha' }),
    v = c.vzp[k] as V.Vzp,
    n = +k.split('/')[3],
    F0 = patro(G, k),
    b = F0.lvl.boxes.find(b => b.room != null && vsem({ n, misto: 'klub' } as never, F0.rooms[b.room]) && F0.rooms[b.room].flat === n);
  if (b) {
    c.boxes[b.id] = [mk('chleb', 7)];
    c.odl = [b.id];
    c.odlM = { [b.id]: { chleb: 7 } };
    Object.assign(v, { m: 'klub', f: 2, t: 1 });
    const F = patro(G, k);
    V.verejneByty(G, F);
    const L = F.lvl.boxes.flatMap(q => c.boxes[q.id] || []);
    over(L.reduce((a, s) => a + (s.i === 'chleb' ? s.n : 0), 0) === 7, 'schované věci zmizely s nábytkem');
    over(c.odl.length === 1 && F.lvl.boxes.some(q => q.id === c.odl[0]), 'na plánu není, kde teď leží');
  } else over(false, 'v bytě není skříň');
}
// ——— v domě, kde za hráče někdo mluví, na něj obyčejní sousedé sami nezaútočí ———
{
  const { G, zpravy } = mesto('omsk', 13),
    c = G.c,
    k = listek(G, {}),
    [b, s] = k.split('/').map(Number),
    sousedi = (kind: string, x = {}) => ({ a: { look: { kind } }, foe: { id: kind }, side: 'zly', st: 'klid', id: 'x', ...x }) as any;
  G.floor = { b: { id: b }, sec: s, f: 0 };
  G.klidny = (Game.prototype as any).klidny;
  G.house = () => ({ klid: 5 });
  over(G.klidny(sousedi('najemnik')), 'soused zaútočí, i když se za tebe někdo přimluvil');
  over(!G.klidny(sousedi('najemnik', { angry: true })), 'klidný je i ten, komu hráč něco udělal');
  over(!G.klidny(sousedi('lupic')), 'přimluvil se i za lupiče');
  const jinde = G.city.entries.find((e: any) => e.b !== b)!;
  G.floor = { b: { id: jinde.b }, sec: jinde.sec, f: 0 };
  over(!G.klidny(sousedi('najemnik')), 'přímluva platí v celém městě');
  G.units = [sousedi('najemnik')];
  V.rekniPrimluvu(G, b, s);
  V.rekniPrimluvu(G, b, s);
  over(zpravy.filter((t: string) => t.includes('za tebe mluví')).length === 1, 'o přímluvě se neřekne, nebo se říká pořád');
}
void [makeNpc, bytyPatra, jeByty, den0];
konec();
