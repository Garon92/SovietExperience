// POZOR, PROZRAZUJE: vysílání z vlastního studia. Třicet dní každý večer jedno slovo: nesmí z něj být peníze ani lidé zadarmo, ale musí být znát. node tools/test
import { velikost, zapomen } from '../../src/game/mesto';
import { S, setS, newSave, City, add, mk } from '../../src/core/state';
import { nove } from '../../src/game/cestuj';
import { MESTO } from '../../src/data/cities';
import { KRAJE } from '../../src/data/kraje';
import { VYSTAVISTE } from '../../src/data/moskva';
import { STANICE } from '../../src/data/radio';
import { ZBOZI } from '../../src/data/zbozi';
import * as V from '../../src/game/vysilani';
import * as P from '../../src/game/pani';
import { odolnost } from '../../src/game/tma';
import { cenaKoupe, cenaProdeje } from '../../src/game/obchod';
import { cisla, mocS } from '../../src/game/moc';
import { hl } from '../../src/game/hlasy';
import { denLidi, kolikJmen, mista, slyset } from '../../src/game/obyvatele';
import { novyCrew } from '../../src/game/domov';
import { novyClovek, uloz } from '../../src/game/lide';
import { SPD } from '../../src/game/units';
import { R } from '../../src/core/rng';

SPD.sim = true;
let zle = 0,
  n = 0;
const tvrd = (ok: any, t: string) => {
  n++;
  if (ok) return;
  zle++;
  if (zle < 40) console.log('✗', t);
};
zapomen.nove = (id, seed, danger, m) =>
  ({
    ...{ id, seed, danger, biome: 'tajga', gen: 2, kraj: m.kraj, vel: velikost(m), base: { b: -1, sec: 0, floor: 0, flat: 1 }, own: [] },
    ...{ houses: {}, doors: {}, boxes: {}, dead: {}, seen: '', stations: {}, puts: {}, crew: [], day: 1, trail: [], tips: [], news: [] },
    ...{ raid: 0, met: {}, sklad: [] }
  }) as any;
const G: any = {
  ui: { hud() {}, toast() {}, banner() {}, news() {} },
  spraviSam: () => 0,
  lit() {},
  xp() {},
  save() {},
  isHome: () => false,
  city: { sviti: false, props: [] },
  units: [],
  get c() {
    return S.cities[S.city];
  },
  novyCrew() {
    const k = novyClovek('test/' + Math.floor(R() * 1e9), R, G.c.kraj);
    uloz(k);
    return novyCrew(k);
  }
};
/** Domov, kde je místo pro `byty` × 4 lidi, jídla a uhlí na dva měsíce. */
function svet(m: string, seed: number, byty = 10): City {
  setS({ cities: {}, city: m, seed, zna: [], stats: {}, moc: undefined } as any);
  const p: any = {
      ...{ name: 'Test', cls: 'hornik', zena: false, tvar: {}, rod: MESTO[m].kraj, str: [] },
      a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 }
    },
    c = nove(m);
  c.base = { b: 0, sec: 0, floor: 0, flat: 1 };
  c.own = ['0/0/0/1'];
  c.seed = seed;
  c.houses = { '1/0': { klid: 0, rules: [], left: 0, el: 1, top: 1, byt: byty } as any };
  setS(newSave(p, seed, m, c));
  S.dif = 1;
  S.dom = m;
  S.lvl = 8;
  c.yard = { m: [], b: [], n: 1, wave: 0, made: {} } as any;
  add(S.store, mk('chleb', 900));
  add(S.store, mk('uhli', 900));
  return c;
}
const vysilac = (m: string) => mocS().st.push({ id: 'vysilac', m, hotovo: true } as any);

// ——— kde a kdy se dá mluvit ———
{
  svet('kljuci', 5);
  tvrd(V.odkud() === '', 'mikrofon je i tam, kde žádný nestojí');
  vysilac('kljuci');
  tvrd(V.odkud() === 'doma', 'u vlastního vysílače ve vsi se nedá mluvit');
  S.t = 1440 * 3 + 12 * 60;
  tvrd(V.tedNe('doma') && !V.tedNe('vez'), 've dne se má mluvit jen z věže');
  S.t = 1440 * 3 + 19 * 60;
  tvrd(!V.tedNe('doma'), 'večer se doma nedá mluvit');
  V.vysli(G, 'kdo', 'doma');
  tvrd(V.tedNe('doma') && V.tedNe('vez'), 'za jednu noc jde mluvit dvakrát');
  S.t += 5 * 60;
  tvrd(V.tedNe('doma'), 'po půlnoci jde mluvit znovu');
  S.t = 1440 * 4 + 18.2 * 60;
  tvrd(!V.tedNe('doma'), 'další večer se nedá mluvit');
  S.city = VYSTAVISTE;
  tvrd(V.odkud() === 'vez', 'na výstavišti není věž');
  V.vysli(G, 'tma', 'vez');
  tvrd(S.mos?.byl.ostankino !== undefined, 'první vysílání z věže se nezapsalo');
}
// ——— listy na stole: všude něco říkají a vejdou se ———
let nejT = '',
  nejCo = '';
for (const k of KRAJE.filter(k => k.id !== 'moskva'))
  for (const holy of [true, false]) {
    svet(k.start, 9, holy ? 0 : 10);
    vysilac(k.start);
    S.t = 1440 * 5 + 19 * 60;
    if (!holy) {
      S.pasky = [k.id, 'jih'];
      S.svit = { [k.start]: 1 } as any;
    }
    const L = V.volby('doma');
    tvrd(L.length === 8, `${k.id}: chybí list`);
    tvrd(L.filter(v => !v.ne).length >= (holy ? 2 : 6), `${k.id}: dá se vybrat jen ${L.filter(v => !v.ne).map(v => v.id)}`);
    for (const v of L) {
      const T = [v.cs, v.co, v.ne || '–', ...v.ja].join(' ');
      tvrd(!/undefined|NaN|\bnull\b|  /.test(T), `${k.id}/${v.id}: „${T}“`);
      if (v.ja.join(' ').length > nejT.length) nejT = v.ja.join(' ');
      if ((v.ne || v.co).length > nejCo.length) nejCo = v.ne || v.co;
    }
  }
tvrd(nejT.length <= 90, `řeč je dlouhá ${nejT.length} znaků: ${nejT}`);
tvrd(nejCo.length <= 52, `list má dlouhý řádek ${nejCo.length}: ${nejCo}`);

// ——— třicet dní ———
const DRUHY = ['nic', 'lide', 'ceny', 'hudba', 'tma', 'ruce', 'kdo', 'smir', 'vyzva', 'vse'] as const;
interface Vysl {
  lidi: number;
  strach: number;
  nav: number;
  rub: number;
  jmen: number;
  hlasu: number;
  pov: number;
  rekl: number;
}
function mesic(m: string, seed: number, co: (typeof DRUHY)[number]): Vysl {
  const c = svet(m, seed),
    kraj = c.kraj;
  // bez vysílače, ať je vidět, co udělalo samo slovo: mluví se z věže a domov je daleko
  S.pasky = Object.keys(STANICE);
  S.svit = { [m]: 1 } as any;
  cisla(c).strach = 45;
  const rub = S.rub;
  let nav = 0,
    rekl = 0;
  for (let d = 2; d < 32; d++) {
    // večer
    S.t = d * 1440 + 19 * 60;
    P.denPanu();
    if (co !== 'nic') {
      const L = V.volby('vez', V.pasky()[0]).filter(v => !v.ne && (co === 'vse' || v.id === co)),
        v = co === 'vse' ? L[d % Math.max(1, L.length)] : L[0];
      if (v && !V.tedNe('vez')) {
        const zboziPred = S.store.reduce((a, s) => a + s.n, 0),
          pred = S.rub,
          o = V.vysli(G, v.id, 'vez', v.kz);
        tvrd(S.rub === pred, `${co}: z vysílání jsou rovnou peníze (${S.rub - pred})`);
        rekl++;
        tvrd(o.t && o.od.every(q => q.t && !/undefined|\{/.test(q.t + q.cs + q.kde)), `${co}: odpověď „${JSON.stringify(o.od.map(q => q.t))}“`);
        tvrd(
          o.od.every(q => q.t.length <= 52),
          `${co}: dlouhá odpověď ${o.od.map(q => q.t)}`
        );
        tvrd(S.store.reduce((a, s) => a + s.n, 0) === zboziPred, `${co}: z vysílání spadly věci`);
        tvrd(V.tedNe('vez'), `${co}: dá se mluvit dvakrát za noc`);
      }
    }
    if (P.kdyPrijde(c)) {
      nav++;
      P.konecNoci(c, P.panDomova(c), P.tahNoci(c).t, nav % 2 ? 'otocen' : 'uspel');
    }
    // ráno
    S.t = (d + 1) * 1440 + 6 * 60;
    const N: string[] = [];
    denLidi(G, c, N, () => {}, true);
    const pred = S.rub;
    V.denVysilani(G, N);
    tvrd(S.rub === pred, `${co}: ráno přišly peníze z ničeho`);
    tvrd((c.lidi || 0) <= mista(c), `${co}: ${c.lidi} lidí na ${mista(c)} místech`);
    // strach se vrací k obvyklé výši stejně rychle jako v denMoci
    cisla(c).strach += (44 - cisla(c).strach) * 0.24;
  }
  tvrd(c.crew.length + S.parta.length <= kolikJmen(), `${co}: doma je ${c.crew.length} pomocníků`);
  tvrd(hl().L.length <= V.VYS.hlasu, `${co}: na stupnici je ${hl().L.length} hlasů`);
  return {
    lidi: c.lidi || 0,
    strach: cisla(c).strach,
    nav,
    rub: S.rub - rub,
    jmen: c.crew.length,
    hlasu: hl().L.length,
    pov: Math.max(0, ...Object.entries(S.pov).map(([k, v]) => (k.startsWith('k:') ? v : 0))),
    rekl
  };
}
const START = ['sever', 'stred', 'kazach', 'dalny'].map(k => KRAJE.find(q => q.id === k)!.start),
  seeds = [11, 57, 803],
  T: Record<string, Vysl> = {};
for (const co of DRUHY) {
  const L = START.flatMap(m => seeds.map(s => mesic(m, s, co)));
  T[co] = Object.fromEntries(Object.keys(L[0]).map(k => [k, L.reduce((a, x) => a + (x as any)[k], 0) / L.length])) as any;
}
console.log(
  '30 dní    ' +
    Object.keys(T.nic)
      .map(k => k.padStart(8))
      .join('')
);
for (const [k, x] of Object.entries(T))
  console.log(
    k.padEnd(10) +
      Object.values(x)
        .map(v => (v as number).toFixed(1).padStart(8))
        .join('')
  );
tvrd(T.lide.lidi > T.nic.lidi * 1.2, `pozvánka nic nedělá: ${T.lide.lidi} proti ${T.nic.lidi}`);
tvrd(T.lide.lidi <= 40, 'pozvánka přeplnila domy');
tvrd(T.vse.strach < T.nic.strach && T.hudba.strach < T.nic.strach, 'vysílání lidi neuklidňuje');
tvrd(T.hudba.strach > 8, `hudba strach úplně smaže (${T.hudba.strach})`);
tvrd(T.smir.nav < T.nic.nav && T.smir.nav > T.nic.nav * 0.5, `smír: ${T.smir.nav} návštěv proti ${T.nic.nav}`);
tvrd(T.vyzva.nav > T.nic.nav && T.vyzva.nav < T.nic.nav * 2.2, `výzva: ${T.vyzva.nav} návštěv proti ${T.nic.nav}`);
tvrd(T.hudba.pov < 80, `kazety samy udělají pověst ${T.hudba.pov}`);
tvrd(T.kdo.hlasu > T.nic.hlasu, 'nikdo nový se neozval');
tvrd(T.ruce.jmen >= 2, 'šikovné ruce nepřišly');

// ——— kupci: koupit a doma hned prodat se nevyplatí nikdy ———
{
  let nej = 0;
  for (const m of START) {
    svet(m, 21);
    S.t = 1440 * 6 + 19 * 60;
    const bez = ZBOZI.map(z => cenaProdeje({ i: z.i, n: 5 } as any, 5, m));
    V.vysli(G, 'ceny', 'vez');
    tvrd(V.kupciDoma(m) && !V.kupciDoma('orel'), 'kupci nejsou jen doma');
    ZBOZI.forEach((z, i) => {
      const s = cenaProdeje({ i: z.i, n: 5 } as any, 5, m),
        k = cenaKoupe(z.i, 5, m);
      nej = Math.max(nej, s / bez[i]);
      tvrd(s < k, `${m}: ${z.i} se koupí za ${k.toFixed(0)} a prodá za ${s.toFixed(0)}`);
    });
    S.t += 1440 * 4;
    tvrd(!V.kupciDoma(m), 'kupci nikdy neodjedou');
  }
  tvrd(nej > 1.05 && nej < 1.09, `kupci platí ${nej.toFixed(3)}×`);
}
// ——— varování a pozvánka platí jen svoje dny ———
{
  const c = svet(START[0], 33);
  S.t = 1440 * 6 + 19 * 60;
  S.svit = { [c.id]: 1 } as any;
  const kolik = () => odolnost(c.id, P.panDomova(c)).z.find(x => /varov/.test(x[0]))?.[1] || 0,
    d0 = slyset(c);
  tvrd(!kolik() && d0 < 1e6, 'varování platí, i když nikdo nic neřekl');
  V.vysli(G, 'tma', 'vez');
  const noci = [0, 1, 2, 3].map(i => ((S.t = 1440 * (6 + i) + 22 * 60), !!V.varovano()));
  tvrd(noci.join() === 'true,true,true,false', `varování drží ${noci}`);
  V.vysli(G, 'lide', 'vez');
  tvrd(slyset(c) === Infinity, 'pozvánku je slyšet jen kousek');
  S.t += 1440 * 4;
  tvrd(slyset(c) === d0, 'pozvánka nikdy nekončí');
}
console.log(zle ? `CHYB ${zle} z ${n}` : `✓ vysílání: ${n} kontrol`);
if (zle) process.exit(1);
