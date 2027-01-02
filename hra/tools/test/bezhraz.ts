// Co se ukáže dřív, než hráč něco udělá, sedí s tím, co potom přijde: rádio, výkup, městské rady, zvuky vozů, voda z hor i normy.
import fs from 'node:fs';
import { auto, boj, konec, nova, over, presun } from './svet';
import { S, it, mk } from '../../src/core/state';
import { CITIES, MESTO } from '../../src/data/cities';
import { AUTA } from '../../src/data/auta';
import { ITEMS } from '../../src/data/items';
import { VSECHNY } from '../../src/data/hlasy';
import { MALE } from '../../src/data/hlasy-male';
import { BEZ_MOTORU, maMotor, zvukVozu } from '../../src/audio/vozy';
import { FX } from '../../src/audio/sfx';
import { akciS, zaTah } from '../../src/ui/kit';
import { opravdu, vyplatou } from '../../src/ui/platba';
import { zavazadla, prepniZavazadla } from '../../src/ui/zavazadla';
import { cestyK, zarucQ, NEJVYS_DAR } from '../../src/game/odmeny';
import { ozbrojen } from '../../src/game/uhlasu';
import { doVagonu, veVoze } from '../../src/game/koleje';
import { smena } from '../../src/game/obchod';
import { cile, hlavniZ, rady, sit } from '../../src/game/moc';
import { coDa, PROUD_DOMU, VYNOS } from '../../src/game/vynosy';
import { sviU } from '../../src/game/mojeulice';
import { zatemneno } from '../../src/game/svet';
import { planCesty, zaplatCestu } from '../../src/game/doprava';
import { PRAPOR, prapor, zrychli } from '../../src/game/norma';
import { ULICE } from '../../src/data/ulice';

const ticho = () => {
  const G: any = nova('vorkuta', 777).G;
  return G;
};

// ——— zvuky: sáně, sobi, kolo ani drezína nemají motor a nic z toho nebrzdí jako vlak ———
{
  const STROJNI = ['motor', 'motor_nahoru', 'vlak', 'vrtule', 'lod', 'horn', 'brzdy', 'klakson', 'houkani'];
  for (const a of [...AUTA, { id: undefined, kudy: 'silnice' } as any]) {
    const z = zvukVozu(a.id);
    for (const co of ['jed', 'stuj'] as const) {
      over(z[co].length > 0, `${a.id || 'pěšky'}: ${co} je slyšet`);
      for (const [n, v] of z[co]) {
        over((FX as any)[n], `${a.id || 'pěšky'}: zvuk ${n} existuje`);
        over(v > 0 && v <= 1, `${a.id}: hlasitost ${v}`);
        if (!maMotor(a.id)) over(!STROJNI.includes(n), `${a.id || 'pěšky'} nemá motor, a hraje ${n}`);
        else if (a.kudy !== 'koleje') over(n !== 'brzdy', `${a.id} brzdí jako vlak`);
      }
    }
  }
  over(
    Object.keys(BEZ_MOTORU).every(k => !maMotor(k)) &&
      ['kolo', 'sane', 'sobi', 'drezina'].every(k => k in BEZ_MOTORU) &&
      !maMotor(undefined) &&
      maMotor('zil') &&
      maMotor('parni'),
    'motor má jen to, co ho opravdu má'
  );
  // nikde jinde si vůz nehraje brzdy vlaku sám
  for (const f of ['src/ui/cesta.ts', 'src/world/pohled-jizda.ts', 'src/game/novydomov.ts'])
    over(!/sfx\([^)]*'brzdy'/.test((fs as any).readFileSync(f, 'utf8')), f + ': brzdy vlaku pro kdeco');
}

// ——— rádio: k odměně, která není věc, vede cesta, a „lepší, než máš“ znamená o třídu lepší ———
{
  ticho();
  let zvl = 0;
  for (const w of [...VSECHNY, ...MALE] as any[])
    for (const i of w.vez) {
      if (i[0] !== '@' || w.d === 'past') continue;
      zvl++;
      over(cestyK(w, i).length > 0, `${w.id}: k ${i} nevede žádná cesta`);
    }
  over(zvl > 20, 'některé odměny nejsou věc');
  const s = Object.keys(ITEMS).find(i => ITEMS[i].slot)!,
    v = { ok: { give: s } } as any;
  over(zarucQ(v, s, 0) === 1 && zarucQ(v, s, 2) === 3 && zarucQ(v, s, NEJVYS_DAR) === NEJVYS_DAR, 'dar je o třídu lepší, nejvýš import');
  over(zarucQ({ ok: {} } as any, s, 1) === -1, 'co se nedává jistě, nic nezaručuje');
}
{
  ticho();
  S.eq = {} as any;
  over(!ozbrojen(), 'bez zbraně není hráč ozbrojený');
  S.eq = { hlava: mk('usanka'), nohy: mk('valenky') } as any;
  over(!ozbrojen(), 'ušanka není zbraň');
  S.eq = { zbran: mk('pistole') } as any;
  over(ozbrojen(), 'se zbraní v ruce ano');
}

// ——— světlice: po ráně se přebíjí, a to něco stojí ———
{
  ticho();
  const L = Object.keys(ITEMS).filter(i => ITEMS[i].ammo && ITEMS[i].mag && ITEMS[i].dmg);
  // čím hbitější, tím víc akcí: rozdíl je vidět, až když se do tahu vejde druhá rána
  for (const mrs of [4, 7, 10]) {
    S.a.mrs = mrs;
    for (const i of L) {
      const s = mk(i),
        d = it(s),
        ran = Math.max(1, Math.floor(d.mag! / (d.use || 1))),
        n = zaTah(s),
        A = akciS(s),
        stoji = (k: number) => k * Math.max(1, d.ap || 1) + Math.floor(Math.max(0, k - 1) / ran) * 2;
      over(stoji(n) <= A && stoji(n + 1) > A, `${i}: ${n} ran za tah s ${A} akcemi, stojí ${stoji(n)}`);
    }
  }
  over(L.length > 5, 'střelných zbraní ' + L.length);
}

// ——— přeběhlík: stojí na místě, má svoje zdraví a jde se s hráčem do konce boje ———
{
  const { G, f, postav: p } = boj();
  const a = p('maroder', 6),
    b = p('maroder', 9);
  a.max = a.hp = 20;
  a.a.look = { hand: 'pacidlo' };
  a.head = b.head = [0, 1, 0];
  G.druzi = [];
  f.check = () => {};
  f.odpis = () => {};
  f.prebehne(a);
  over(a.side === 'druh' && a.hp === 20 && a.x === 6 && a.crew && !a.foe, 'přešel na druhou stranu, kde stál');
  over(G.druzi.includes(a) && f.mates.includes(a) && a.docasny && a.prebehlik, 'bojuje s hráčem jen dočasně');
  over(b.side === 'zly' && b.foe, 'ten druhý zůstal, čím byl');
}

// ——— výkup: kde rubly neberou, řekne se to dřív, než se prodá ———
{
  const G = ticho();
  let bez = 0,
    s = 0;
  for (const c of CITIES) {
    S.city = c.id;
    if (smena()) {
      bez++;
      over(/účet/.test(vyplatou()) && vyplatou().includes(c.cs) && /účet/.test(opravdu()), c.id + ': na účet, který platí jen tady');
    } else {
      s++;
      over(/na ruku/.test(vyplatou()) && !/účet/.test(opravdu()), c.id + ': na ruku');
    }
  }
  over(bez > 10 && s > 10, `výměnných měst ${bez}, rublových ${s}`);
  S.city = G.c.id;
}

// ——— zavazadlový vůz: co na jízdence svítí, to pojede ———
{
  ticho();
  S.auta = [auto('kolo', 'k1'), auto('sane', 's1'), auto('zil', 'z1')];
  S.auta[0].nak = [mk('drevo', 12)];
  over(doVagonu().length === 2 && veVoze().length === 2, 'kolo a sáně jedou samy od sebe');
  over(/Pojede/.test(zavazadla()) && /12/.test(zavazadla()), 'na jízdence je vidět, co pojede');
  prepniZavazadla();
  over(veVoze().length === 0 && /Zůstane/.test(zavazadla()), 'po kliknutí zůstanou tady');
  prepniZavazadla();
  over(veVoze().length === 2, 'a druhým klikem zase jedou');
  S.auta = [];
  over(!zavazadla(), 'bez vozíku se nic nenabízí');
}

// ——— městské rady: slíbí přesně tolik, o kolik se cíl pohne ———
{
  let rad = 0,
    kotel = 0,
    rezerva = 0;
  for (const c of CITIES.filter((_, i) => i % 24 === 0)) {
    for (const den of [18, 110, 200, 290]) {
      const G: any = nova(c.id, 4242).G;
      S.t = den * 1440 + 720;
      S.svit = { [c.id]: den };
      const E = G.city;
      G.view = { mask: new Uint8Array(E.lvl.w * E.lvl.h * 4).fill(255) };
      for (const b of E.blds) S.cities[c.id].houses[b.id + '/0'] ??= { known: 1 } as any;
      const pred = cile(c.id);
      for (const q of rady(G, c.id)) {
        rad++;
        over(q.cil[0] === pred[q.co].v, `${c.id}: ${q.t} vychází z toho, co je teď`);
        over(Math.round(q.o) === Math.abs(q.cil[1] - q.cil[0]) && q.cil[1] >= 0 && q.cil[1] <= 100, `${c.id}: ${q.t} slibuje ${q.o}, cíl ${q.cil}`);
        if (q.dum === undefined) continue;
        const druh = E.blds.find((b: any) => b.id === q.dum).kind;
        if (druh === 'kotelna') {
          kotel++;
          if (/rezerva/.test(q.pod)) rezerva++;
          const st = sit(MESTO[c.id].kraj);
          over(st.ma >= st.chce || q.pod.includes(`+${PROUD_DOMU.kotelna} kW`), `${c.id}: kotelna neřekla, že dá i proud`);
        }
        // opravdu ji zabrat a spočítat znovu
        const z = hlavniZ(c.id)!,
          byl = z.druhy;
        z.druhy = [...(byl || []), druh];
        if (q.co !== 'proud') over(cile(c.id)[q.co].v === q.cil[1], `${c.id}: ${druh} dal ${cile(c.id)[q.co].v}, slíbil ${q.cil[1]}`);
        z.druhy = byl;
      }
    }
  }
  over(rad > 200 && kotel > 5, `rad ${rad}, kotelen ${kotel}, z toho rezerv ${rezerva}`);
}

// ——— hotel: osada má něco jiného než domov ———
{
  const G = ticho();
  const doma = S.cities.vorkuta;
  over(coDa('hotel', doma) === VYNOS.hotel!.t, 'doma přivede sousedy');
  presun(G, 'inta');
  over(coDa('hotel', S.cities.inta) !== VYNOS.hotel!.t && /domov/.test(coDa('hotel', S.cities.inta)), 'v osadě řekne, že sousedy ne');
  over(coDa('kotelna', S.cities.inta) === VYNOS.kotelna!.t, 'ostatní budovy dávají všude totéž');
}

// ——— zatemnění: vlastní lampy zhasnou s městem, lucerna svítí dál ———
{
  ticho();
  const c = S.cities.vorkuta;
  c.base = { ...(c.base as any), b: 0, sec: 0 };
  c.houses['0/0'] = { mine: true, el: 1 } as any;
  S.svit = { vorkuta: 1 };
  S.t = 20 * 1440 + 60;
  const L = Object.keys(ULICE).filter(k => ULICE[k].sv);
  over(
    L.every(k => sviU(c, k)),
    'v noci svítí všechno'
  );
  c.vyhl = 'tma';
  over(zatemneno('vorkuta'), 'zatemnění platí');
  for (const k of L) over(sviU(c, k) === (k === 'lucerna'), k + ' při zatemnění');
  over(sviU(c, 'lavicka_ulice'), 'co nesvítí, toho se to netýká');
  delete c.vyhl;
  over(
    L.every(k => sviU(c, k)),
    'po odvolání zase naskočí'
  );
}

// ——— voda z hor platí i na cestě ———
{
  const voda = (dar: boolean) => {
    const G = ticho();
    S.water = 95;
    S.moc.dary = dar ? ['k:asie'] : [];
    const c = planCesty(G, 'inta', null);
    c.den = 0.12;
    zaplatCestu(G, c);
    return 95 - S.water;
  };
  const bez = voda(false),
    s = voda(true);
  over(bez > 5 && Math.abs(s * 2 - bez) < 0.2, `na cestě ubude ${bez.toFixed(1)}, s vodou z hor ${s.toFixed(1)}`);
}

// ——— prapor: hlášení říká, co dvůr opravdu dostane ———
for (let n = 0; n < 9; n++) over(Math.abs(1 + zrychli(n) / 100 - prapor({ yard: { y: { serie: n } } })) < 1e-9, `série ${n}: ${zrychli(n)} %`);
over(zrychli(6) === zrychli(PRAPOR.max) && zrychli(1) === 3, 'od pátého praporu už se nepřidává');
konec();
