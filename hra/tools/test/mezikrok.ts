// Jeden krok navíc uprostřed: co se rozdělalo, dopadne správně, i když mezitím někdo odejde, uteče den, změní se cena nebo hru převezme jiný.
import { nova, nacti, over, konec, bez, osoba, auto, text, posun } from './svet';
import { Game } from '../../src/game/game';
import { Dvur } from '../../src/game/dvur';
import { Yard } from '../../src/game/yard';
import { Floor } from '../../src/world/interior';
import { postav } from '../../src/game/svet';
import { VLAK_X } from '../../src/world/souprava';
import { zacatek } from '../../src/data/vagony';
import * as V from '../../src/game/souprava';
import * as P from '../../src/game/pristav';
import * as M from '../../src/game/moc';
import { darPodz } from '../../src/game/podzemi';
import { davek, dohotov, hotovoD, pridejDavky, stupenN, zacni } from '../../src/game/vyzkum';
import { UZEL } from '../../src/data/vyroba';
import { SCENY } from '../../src/data/vztahy';
import { pripravSvatbu, slavnost } from '../../src/game/svatba';
import { pustScenu, vyberScenu, vztah } from '../../src/game/vztahy';
import { smi, ucin, zaplat } from '../../src/game/rezie';
import { zdravy } from '../../src/game/parta';
import { dal } from '../../src/game/porazka';
import { predej } from '../../src/game/stafeta';
import { otazky } from '../../src/game/moskva';
import { SPD } from '../../src/game/units';
import { POV } from '../../src/data/postava';
import { S, add, dayN, dnes, kusy, mk, mojePadlych, pouzij, stat, ucin as maUcinek, um } from '../../src/core/state';

const kolik = (L: any[], i: string) => L.filter(s => s.i === i).reduce((a, s) => a + s.n, 0);

// ——— odpojené vagony: co v nich leželo, sejde se na jednom místě a nic se nepřepíše ———
for (const vstoupit of [false, true])
  for (const veci of [
    ['past', 'mina'],
    ['hrebiky', 'hrebiky'],
    ['past', 'past', 'mina']
  ]) {
    const { G } = nova('vorkuta', 61),
      a: any = auto('parni', 'a', 'vorkuta', { vag: ['sluzba', 'spaci'] });
    S.auta = [a];
    S.vlak = { a: 'a' } as any;
    V.vlakU(a, 'vorkuta');
    const c = (G.c = a.ves);
    Object.defineProperty(G, 'bags', { value: (Game.prototype as any).bags, configurable: true });
    Object.defineProperty(G, 'lvl', { get: () => G.floor.lvl, configurable: true });
    const dovnitr = () => {
      const E = (G.city = postav(c));
      G.floor = new Floor(E.blds[0], 0, 0, c.seed, { own: new Set([1]), fixed: { 1: c.puts[V.BYT_V] }, kraj: c.kraj } as any);
      G.bags(false);
    };
    dovnitr();
    veci.forEach((i, k) => {
      if (k) V.pripoj(a, 'spaci');
      if (k) dovnitr();
      const [x, z] = G.floor.rooms
          .filter((r: any) => r.flat === 1)
          .flatMap((r: any) => r.cells)
          .find((p: any) => p[0] >= VLAK_X + zacatek(1) && G.lvl.free(p[0], p[1])),
        id = G.floor.lvl.id;
      c.boxes[['pytel', id, x + ',' + z, 'Tvoje věci', 1].join('|')] = [kusy(i, 2)];
      V.odpoj(a, 1);
      if (vstoupit) dovnitr();
    });
    dovnitr();
    const L = [...Object.values(c.boxes).flat(), ...(a.nak || [])] as any[];
    for (const i of new Set(veci))
      over(kolik(L, i) === 2 * veci.filter(v => v === i).length, `${veci}, vstup ${vstoupit}: ${i} zbylo ${kolik(L, i)}, ${text(c.boxes)}`);
  }

// ——— výzkum, který zlevnil pod hotové dávky, je hotový hned, ne až po dalším kroku ———
/** Vědci těsně pod přízní, výzkum rozdělaný tak, že ho sleva dokončí. */
function vyzkum(ma: number) {
  const q = nova('vorkuta', 61);
  S.vyz = [...new Set([...(S.vyz || []), ...UZEL.n_tempo.po])];
  Object.assign(S, { vyzF: [], vyzP: {}, vyzN: {}, lvl: 25 });
  delete S.vyzT;
  S.pov['f:vedci'] = 5;
  S.a.roz = 6;
  zacni('n_tempo');
  pridejDavky(ma);
  return q;
}
for (const mezi of ['nic', 'dalsi', 'nacist', 'odlozeny']) {
  const { G } = vyzkum(90),
    pred = [davek(UZEL.n_tempo), stupenN('n_tempo')];
  over(pred[0] > 90 && !pred[1], `výzkum začal na ${pred}`);
  if (mezi === 'odlozeny') {
    // hráč rozdělaný výzkum odložil a zkoumá něco jiného: karta stejně nesmí hlásit víc dávek, než kolik je potřeba
    const jiny = Object.values(UZEL).find(u => u.id !== 'n_tempo' && !u.nek && !S.vyz.includes(u.id) && u.po.every((x: string) => S.vyz.includes(x)));
    if (jiny) S.vyzT = jiny.id;
  }
  M.frakce(G, 'vedci', 12);
  if (mezi === 'dalsi') M.frakce(G, 'verici', 12);
  if (mezi === 'nacist') nacti();
  dohotov();
  over(stupenN('n_tempo') === 1, `${mezi}: sleva výzkum nedokončila, ${hotovoD(UZEL.n_tempo)} z ${davek(UZEL.n_tempo)}`);
  over(hotovoD(UZEL.n_tempo) < davek(UZEL.n_tempo), `${mezi}: karta hlásí ${hotovoD(UZEL.n_tempo)} z ${davek(UZEL.n_tempo)}`);
}
{
  const { G } = vyzkum(20);
  M.frakce(G, 'vedci', 12);
  over(!stupenN('n_tempo') && hotovoD(UZEL.n_tempo) === 20, 'sleva dokončila výzkum, který hotový není');
}

// ——— městský kryt platí na smečku stejně, ať u toho hráč je, nebo ne ———
for (const chran of [false, true]) {
  const { G } = nova('tula', 61);
  over(!!G.c.pz, 'Tula nemá podzemí');
  if (chran) G.c.pz.x = 1;
  else delete G.c.pz.x;
  over(darPodz('kryt') === chran, 'kryt neplatí, jak má');
  G.units = [];
  const m: any = { k: 'sklad', id: 9230, x: 5, z: 5, hp: 120, o: 0, r: 0 },
    u: any = { a: { look: { kind: 'vlk' } }, foe: { id: 'vlk' }, raid: { bad: 0 }, px: 4, pz: 4, path: [], st: '', vis: false, play: bez };
  u.anim = async () => {};
  G.yard.mid = () => [5, 5];
  S.store = [kusy('chleb', 40)];
  (Dvur.prototype as any).smash.call(G, u, m, { f: 'jidlo', stolen: new Map() });
  over(kolik(S.store, 'chleb') === (chran ? 37 : 35), `kryt ${chran}: zbylo ${kolik(S.store, 'chleb')} chlebů`);
}

// ——— po nezdařeném útěku je zlomenina jen tomu, kdo se před ní nechrání, a hra ji přizná ———
for (const hoji of [false, true])
  for (let seed = 1; seed < 60; seed++) {
    const { G } = nova('vorkuta', 61);
    Object.assign(S, { uc: [], umi: hoji ? ['lecHoji'] : [], hp: 0 });
    over(um('lecHoji') === hoji, 'schopnost neplatí');
    G.povest = bez;
    const t = S.t,
      z = dal(G, { id: 'zajeti', cs: '', t: '', ic: '', L: [], o: [{ id: 'utek', p: 40 }] } as any, 'utek'),
      chytli = S.t - t >= 1440;
    over(!!maUcinek('zlom') === (chytli && !hoji), `útěk ${seed}, bez jizev ${hoji}, chytili ${chytli}: zlomenina ${!!maUcinek('zlom')}`);
    over(/zlomenina/.test(z) === (chytli && !hoji), `útěk ${seed}: hláška „${z}“`);
  }

// ——— mezi dvěma lidmi: kdo mezitím odešel, tomu se nic nepřipíše ———
/** Dvojice doma, která k sobě patří. */
function dvojice(t: string, v: number, den = 30, hod = 14) {
  const q = nova('vorkuta', 61);
  S.t = (den - 1) * 1440 + hod * 60;
  Object.assign(S, { lide: {}, vzt: {}, vztB: {}, store: [kusy('tusonka', 14), kusy('soucastky', 6)], stats: {} });
  const a = osoba(q.G, 1, { name: 'Ivan', f: false, vek: 28 }),
    b = osoba(q.G, 2, { name: 'Anna', f: true, vek: 28 });
  q.G.c.crew = [a, b];
  Object.assign(vztah(a, b), { v, ...(t ? { t } : {}) });
  q.G.isHome = () => true;
  return { ...q, a, b };
}
/** Hráč si vybere: zaplatí, uběhne čas a stane se, co se stát má. */
function zvol(G: any, s: any, a: any, b: any, i: number) {
  let v: any;
  G.spust = (x: any) => (v = x);
  pustScenu(G, { s, a, b });
  const o = v.s.o[i];
  over(smi(o, G, 'parta').ok, `${s.id}: volba ${i} nejde`);
  zaplat(o, 'parta', G, v.k);
  return ucin(G, o.ok, v.k, 'parta');
}
for (const s of SCENY)
  s.o.forEach((o, i) => {
    for (const f of [o.ok, o.no].filter(Boolean) as any[]) {
      if (!f.h) continue;
      for (const kdo of ['nikdo', 'prvni', 'druhy', 'oba']) {
        const { G, a, b } = dvojice(s.stav[0] === 'par' ? 'par' : s.stav[0] === 'manzele' ? 'man' : '', s.od ?? 30),
          ven = kdo === 'prvni' ? [a] : kdo === 'druhy' ? [b] : kdo === 'oba' ? [a, b] : [],
          pred = text(vztah(a, b)),
          mel = text([S.store, S.inv]);
        for (const [k, n] of o.da || []) add(S.store, mk(k, n));
        const mel2 = text(S.store.map(x => [x.i, x.n]).sort());
        // čas volby uteče světu: a v něm se dvojice může rozejít každý po svém
        G.smenaUlice = () => (G.c.crew = G.c.crew.filter((q: any) => !ven.includes(q)));
        let v: any;
        G.spust = (x: any) => (v = x);
        pustScenu(G, { s, a, b });
        zaplat(v.s.o[i], 'parta', G, v.k);
        const r = ucin(G, f === o.no ? v.s.o[i].no : v.s.o[i].ok, v.k, 'parta'),
          kde = `${s.id}/${i}, odešel ${kdo}`;
        if (!ven.length) {
          if (f.svatba) over(vztah(a, b).sv === dayN() + f.svatba, kde + ': svatba se nedomluvila');
          continue;
        }
        over(text(vztah(a, b)) === pred, `${kde}: vztah ${pred} → ${text(vztah(a, b))}`);
        over(
          r.pozn.some((t: string) => /mezitím/.test(t)),
          `${kde}: hra neřekla, že tu není, ${text(r.pozn)}`
        );
        over(!G.c.crew.some((q: any) => ven.includes(q)), kde + ': vrátil se');
        over(
          !r.pozn.some((t: string) => /[+−]\d/.test(t) && ven.some((q: any) => t.includes(q.name))),
          `${kde}: něco přibylo tomu, kdo tu není, ${text(r.pozn)}`
        );
        if (f.svatba) {
          over(r.f.t !== f.t, kde + ': okno mluví, jako by prsten dostal');
          over(text(S.store.map(x => [x.i, x.n]).sort()) === mel2, `${kde}: materiál ${mel2} → ${text(S.store)}, předtím ${mel}`);
          nacti();
          over(!vyberScenu(G, 'svatba'), kde + ': svatba se přesto chystá');
        }
      }
    }
  });

// ——— a totéž u každé jiné příhody s parťákem ———
for (const f of [{ ver: 5, dovp: 3 }, { zran: 2 }, { odejde: 1 }] as any[])
  for (const zmizi of [false, true]) {
    const { G, a, b } = dvojice('', 30);
    S.parta = [a];
    G.c.crew = [b];
    a.ver = 50;
    G.pustDruha = bez;
    G.smenaUlice = () => zmizi && (S.parta = []);
    const pred = text([a.ver, a.dov, a.zran]),
      r = ucin(G, { t: '', h: 1, ...f }, { q: a }, 'parta'),
      kde = `${Object.keys(f)}, zmizel ${zmizi}`;
    over(r.pozn.filter((t: string) => /Ivan mezitím odešel/.test(t)).length === +zmizi, `${kde}: ${text(r.pozn)}`);
    if (zmizi) over(text([a.ver, a.dov, a.zran]) === pred && !G.c.crew.includes(a), `${kde}: přesto se mu něco stalo`);
    else over(text([a.ver, a.dov, a.zran]) !== pred || !S.parta.includes(a), `${kde}: nestalo se nic`);
  }

// ——— kdo z rvačky vyšel nejhůř, jde si lehnout jako po každém jiném zranění ———
for (const s of SCENY)
  s.o.forEach((o, i) => {
    for (const f of [o.ok, o.no].filter(Boolean) as any[]) {
      if (!f.lezi) continue;
      for (const kde of ['doma', 'parta']) {
        const { G, a, b } = dvojice('', -67);
        if (kde === 'parta') ((S.parta = [a, b]), (G.c.crew = []));
        let v: any;
        G.spust = (x: any) => (v = x);
        pustScenu(G, { s, a, b });
        const r = ucin(G, f === o.no ? v.s.o[i].no : v.s.o[i].ok, v.k, kde as any),
          kdo = f.lezi[0] === 1 ? a : b,
          jmeno = `${s.id}/${i} ${kde}`;
        over(!zdravy(kdo) && kdo.zran! >= S.t + f.lezi[1] * 60, `${jmeno}: neleží`);
        over(!S.parta.includes(kdo) && G.c.crew.filter((q: any) => q === kdo).length === 1, `${jmeno}: zraněný zůstal v partě`);
        over(
          r.pozn.some((t: string) => t.includes(kdo.name) && /leží/.test(t)),
          `${jmeno}: hra neřekla, kdo leží, ${text(r.pozn)}`
        );
        // nic z toho nezkrátí ležení, které už měl
        if (kde === 'parta') {
          const dele = (kdo.zran = S.t + 9000);
          ucin(G, f === o.no ? v.s.o[i].no : v.s.o[i].ok, v.k, 'parta');
          over(kdo.zran === dele, `${jmeno}: rvačka zkrátila zranění`);
        }
      }
    }
  });

// ——— radost z narození mají ti, kdo u toho jsou ———
{
  const { G, a, b } = dvojice('man', 95),
    doma = osoba(G, 4),
    zajaty = osoba(G, 5, { vyp: 'pan' }),
    ridic = osoba(G, 6, { vyp: 'trasa' }),
    sebou = osoba(G, 7);
  G.c.crew.push(doma, zajaty, ridic);
  S.parta = [sebou];
  for (const q of [doma, zajaty, ridic, sebou]) q.mood = 0;
  const s = SCENY.find(s => s.kdy === 'dite')!,
    i = s.o.findIndex(o => (o.ok as any).nal > 0);
  over(i >= 0, 'narození nikoho netěší');
  zvol(G, s, a, b, i);
  over(doma.mood > 0 && sebou.mood > 0, `doma ${doma.mood}, s hráčem ${sebou.mood}`);
  over(zajaty.mood === 0 && ridic.mood === 0, `zajatý ${zajaty.mood}, řidič ${ridic.mood}`);
}

// ——— svatba: kdo se večera nedožil, tomu se nedotančí ———
for (const sim of [true, false])
  for (const padne of [false, true]) {
    const { G, a, b } = dvojice('par', 92);
    pripravSvatbu(G);
    const casy: number[] = [];
    G.poSmrti = () => S.hp <= 0;
    G.pass = (m: number) => {
      casy.push(m);
      S.t += m;
      if (padne) S.hp = 0;
    };
    G.music = G.dim = async () => {};
    if (!sim && !padne) continue;
    SPD.sim = sim;
    try {
      await slavnost(G, a, b);
    } finally {
      SPD.sim = false;
    }
    over(casy.length === (padne ? 1 : 2), `svatba, padl ${padne}, rychle ${sim}: čas běžel ${casy}`);
    over(!S.slavi, `svatba, padl ${padne}, rychle ${sim}: večer pokračuje dál`);
  }

// ——— pod chalupou nezůstane potrubí ani pás ———
for (const co of ['potrubi', 'pas']) {
  const { G } = nova('vorkuta', 61),
    d = P.STAVENI[0],
    Y: Yard = G.yard;
  S.store = d.cena.map(([i, n]: any) => kusy(i, n + 40));
  let polozeno = 0;
  for (const q of P.pozemky(G, d)) {
    for (let x = q.x; x < q.x + q.w; x++)
      for (let z = q.z; z < q.z + q.h; z++)
        if (!polozeno && !Y.why(co as any, x, z)) polozeno += +(co === 'pas' ? (Y.lay(x, z, 3), true) : !!Y.trubka(x, z)) && 1000 * z + x;
    if (polozeno) break;
  }
  if (!polozeno) continue;
  const px = polozeno % 1000,
    pz = Math.floor(polozeno / 1000);
  over(
    P.pozemky(G, d, 200).every((q: any) => !(px >= q.x && px < q.x + q.w && pz >= q.z && pz < q.z + q.h)),
    `${co} na ${px},${pz}: chalupa se nabízí přes něj`
  );
}

// ——— štafeta: skutky jsou člověka, co se dnes vyčerpalo doma, zůstává vyčerpané ———
const pas = (cls = 'doktorka'): any => ({
  ...{ cls: POV[cls as 'hornik'] ? cls : 'hornik', name: 'Nástupce', zena: true, rod: 'sever', str: [], tvrdy: true },
  tvar: { vlasy: 'dlouhe', cepice: 'usanka', odev: 'vatnik' },
  a: { ...POV.hornik.a }
});
for (const zabito of [0, 37]) {
  nova('vorkuta', 61);
  S.t = 1440 * 59 + 720;
  Object.assign(S, { stats: { zabito }, dnes: {} });
  for (const k of ['sirena', 'hudbadoma', 'hudba3/0', 'stanice:sever', 'koupel', 'pil', 'kouzlo', 'vydrz', 'holeni']) pouzij(k);
  over(mojePadlych() === zabito, `první člověk má ${mojePadlych()}`);
  predej(pas(), S);
  nacti();
  over(mojePadlych() === 0, `nástupce má na svědomí ${mojePadlych()}`);
  over(!otazky().some(q => q.t.includes('soupeř')), 'Archivář se ptá na cizí skutky');
  for (const k of ['sirena', 'hudbadoma', 'hudba3/0', 'stanice:sever', 'koupel']) over(dnes(k) === 1, `${k}: po předání znovu`);
  for (const k of ['pil', 'kouzlo', 'vydrz', 'holeni']) over(!dnes(k), `${k}: nástupce platí za cizí`);
  stat('zabito', 9);
  over(mojePadlych() === 9, `po devíti má ${mojePadlych()}`);
  let ptal = false;
  for (let i = 0; i < 40 && !ptal; i++) {
    posun(null);
    const q = otazky().find(q => q.t.includes('soupeř'));
    if (q) ((ptal = true), over(q.o[q.ok] === '9', `Archivář čeká ${q.o[q.ok]}`));
  }
  over(ptal, 'Archivář se na vlastní skutky nezeptal');
  // a ještě jednou: třetí člověk začíná taky s čistým štítem
  predej(pas(), S);
  nacti();
  over(mojePadlych() === 0 && S.stats.zabito === zabito + 9, `třetí má ${mojePadlych()}, svět ${S.stats.zabito}`);
}
konec();
