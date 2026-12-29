// Dvůr, u kterého hráč není, vlak, který cestou zastaví, a hosté ze zhaslých měst: všechno musí dopadnout stejně, jako kdyby u toho hráč stál.
// Každý případ má i dvojče, na kterém se nic měnit nesmí.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { POV } from '../../src/data/postava';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { ITEMS } from '../../src/data/items';
import { FOES } from '../../src/data/rules';
import { kMestu, semeno } from '../../src/data/mista';
import { R } from '../../src/core/rng';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { Fight } from '../../src/game/combat';
import { Level, E_WALL } from '../../src/world/level';
import * as T from '../../src/game/tovarna';
import * as O from '../../src/game/obchod';
import { MIN_DEN, denDvoru, skladV, tokDne, zapisTok } from '../../src/game/dvory';
import { planCesty, zaCestujici } from '../../src/game/doprava';
import { nocNaCeste, slunce } from '../../src/game/nebe';
import { cestouZ, dojel, pristi, rozjed, zabrzdi } from '../../src/game/jizda-vlaku';
import { klicTrati } from '../../src/game/koleje';
import { vlakU } from '../../src/game/souprava';
import { srovnej as uklid } from '../../src/game/veci';
import { hosteJedou, posily, vratSvetlo, zhasniMesto } from '../../src/game/tma';
import { vloz } from '../../src/game/karty';
import { SPD } from '../../src/game/units';
import { audio } from '../../src/audio/audio';
import { S, setS, newSave, zTextu, mk, kusy, has, add, spend, volne, stejnyKus, svoje, stat, um, type St } from '../../src/core/state';

let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 30 && console.log('CHYBA ' + t))),
  bez = () => {},
  J = JSON.stringify;
audio.sfx = audio.scene = bez as any;
SPD.sim = true;
zapomen.nove = (id: string, seed: number, danger: number, m: any) =>
  Game.fresh(id, seed, danger, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m), cast: +(id.split('#')[1] || 1) - 1 } as any);
function mesto(id: string, seed: number) {
  const c = Game.fresh(id, seed, 1, KRAJ[MESTO[id].kraj].biome, { kraj: MESTO[id].kraj, vel: velikost(MESTO[id]), prvni: true } as any),
    city = postav(c, true);
  c.base = city.home!;
  c.own = [[c.base.b, c.base.sec, c.base.floor, c.base.flat].join('/')];
  c.houses = { [c.base.b + '/' + c.base.sec]: { klid: 90, mine: true } } as any;
  return { c, city };
}
function nova(id = 'vorkuta', seed = 171995) {
  setS(null as any);
  semeno(seed);
  const { c, city } = mesto(id, seed),
    tvar = { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' };
  newSave({ cls: 'hornik', name: 'Z', zena: false, tvar, rod: 'sever', str: [], a: { ...POV.hornik.a } } as any, seed, id, c);
  S.dom = id;
  S.t = 720;
  delete (S as any).uvod;
  Object.assign(S, { inv: [], store: [], eq: {}, parta: [], zamky: [], umi: [], uc: [], vyz: [], rub: 10000, dluhy: [], auta: [] });
  const zpravy: string[] = [],
    G: any = Object.create(Hra.prototype),
    V: any = {
      ...{ c, city, yard: new Yard(c, city), units: [], street: [], druzi: [], vzkazy: [], floor: null, mode: 'volno', lock: false },
      ...{ me: { x: 1, z: 1, path: [], play: bez, head: null }, isHome: () => true, hrozi: () => null, save: bez, fireNear: () => true },
      ...{ yspeed: Game.prototype.yspeed, occZaklad: (Game.prototype as any).occZaklad, night: Game.prototype.night },
      ui: { toast: (t: string) => zpravy.push(t), float: bez, hud: bez, banner: bez, close: bez, news: bez }
    };
  for (const k of ['xp', 'look2', 'dress', 'checkGoals', 'calm', 'rebuild', 'moodNow', 'drop', 'pass']) V[k] = bez;
  for (const k in V) Object.defineProperty(G, k, { value: V[k], writable: true, configurable: true, enumerable: true });
  G.ui.G = G;
  return { G, c, city, zpravy };
}

// ——— 1. zbraň s vyměněným dílem je jen jedna: nepadne na výrobu ani na stůl místo obyčejné ———
for (const i of ['dvojhlaven', 'sekera', 'pistole', 'samopal'].filter(q => ITEMS[q]))
  for (const poradi of [0, 1])
    for (const jina of [false, true]) {
      nova();
      const a: St = mk(i, 1),
        b: St = { ...a, ...(jina && { mt: ['titan'] }) } as any;
      over(stejnyKus(a, b) === !jina, `${i}: ${jina ? 'vyměněný díl se nepozná' : 'dva stejné kusy jsou různé'}`);
      over(!!svoje(b) === jina, `${i}: upravený kus ${svoje(b) ? 'je' : 'není'} chráněný`);
      S.inv = poradi ? [a, b] : [b, a];
      over(volne(S.inv, i) === (jina ? 1 : 2), `${i}: volných ${volne(S.inv, i)}`);
      spend([S.inv], i, 1);
      over(!jina || (S.inv.includes(b) && !S.inv.includes(a)), `${i}: výroba vzala upravený kus`);
      // u stolu leží přesně ten, na který hráč ukázal; výroba jeden z nich spotřebovala, tak zase po jednom
      a.n = b.n = 1;
      for (const moje of [a, b]) {
        S.inv = poradi ? [a, b].map(q => ({ ...q })) : [b, a].map(q => ({ ...q }));
        const z: any = { id: 'vec', moje: { ...moje }, jeho: mk('chleb', 1) },
          p: any = { c: {}, n: { goods: [mk('chleb', 1)], rub: 0, hot: {} } };
        over(vloz(p, z) && J((z.moje as any).mt) === J((moje as any).mt), `${i}: na stole leží jiný kus`);
        over(S.inv.length === 1 && J((S.inv[0] as any).mt) === J((moje === a ? b : (a as any)).mt), `${i}: doma zbyl jiný kus`);
      }
    }

// ——— 2. hosté ze zhaslého města odejdou odtamtud, kde opravdu jsou ———
for (const jede of ['nikdo', 'půlka', 'všichni'])
  for (const stary of [false, true])
    for (const drive of [false, true]) {
      const { c } = nova('saratov', 123457),
        b = (S.cities.penza = mesto('penza', 5).c);
      if (drive) stat('stehovani');
      c.lidi = 10;
      b.lidi = 8;
      zhasniMesto('volgograd', 'povolzi', 3);
      const x = S.tma!.m.volgograd;
      // kolik jich přišlo, záleží na místě doma; tady jich je vždycky šest
      c.lidi = 16;
      x.u = 6;
      x.uk = stary ? undefined : { saratov: 6 };
      const bylo = c.lidi,
        k = jede === 'nikdo' ? 0 : jede === 'půlka' ? 8 : 16;
      hosteJedou('saratov', 'penza', k, bylo);
      c.lidi -= k;
      b.lidi += k;
      S.dom = 'penza';
      stat('stehovani');
      const pred = [c.lidi, b.lidi],
        jdou = stary && drive ? [0, 0] : jede === 'nikdo' ? [5, 0] : jede === 'půlka' ? [3, 2] : [0, 5],
        o = vratSvetlo('volgograd'),
        kdo = `${jede}${stary ? ', starší záznam' : ''}${drive ? ', už se stěhoval' : ''}`;
      over(o === jdou[0] + jdou[1], `hosté, ${kdo}: odešlo ${o}`);
      over(c.lidi === pred[0] - jdou[0] && b.lidi === pred[1] - jdou[1], `hosté, ${kdo}: ${pred} → ${[c.lidi, b.lidi]}`);
      over(o === 0 || c.lidi + b.lidi === 24 - 5, `hosté, ${kdo}: ubyli i domácí`);
    }
{
  // hráč, který se nestěhoval, a záznam ze starší hry
  const { c } = nova('saratov', 123457);
  zhasniMesto('volgograd', 'povolzi', 3);
  c.lidi = 12;
  Object.assign(S.tma!.m.volgograd, { u: 4, uk: undefined });
  over(vratSvetlo('volgograd') === 3 && c.lidi === 9, `hosté bez stěhování: zbylo ${c.lidi}`);
}

// ——— 3. vlak: zastávka po cestě nepřidá kilometry, opotřebení, zkušenost ani náklad, a jízdné platí jako z karty ———
function vlak(st = 100, cas = 600, seed = 171995, plny = false) {
  const q = nova('vorkuta', seed),
    a: any = { id: 'a', t: 'parni', kde: 'vorkuta', st, up: [], nak: [kusy('uhli', 90)], ukaz: 'parnisluzba', vag: ['sluzba'] };
  S.cities.inta = mesto('inta', 182974).c;
  S.auta = [a];
  q.c.lidi = 5;
  S.trate = [klicTrati('vorkuta', 'inta'), klicTrati('inta', 'pecora')];
  Object.assign(S, { t: cas, inv: [kusy('chleb', 6)], vlak: { a: 'a' } });
  vlakU(a, 'vorkuta');
  if (plny) a.nak.push(kusy('srot', O.vejde('sklad', 'srot')));
  return { ...q, a };
}
const odjezd = (G: any, a: any, kam: string) => {
    const r = rozjed(G, planCesty(G, kam, a));
    if (r !== 'ok') throw Error(r);
    return S.vlak!.j!;
  },
  prijezd = (G: any, a: any) => {
    const j = S.vlak!.j!;
    S.t = j.t1;
    dojel(G, a, j);
  },
  mira = (a: any) => [S.vlak!.km, S.stats.km, S.stats.kmAuto, Math.round(a.st * 1000) / 1000, S.dov.riz];
let primo: any[] = [];
for (const kolik of [0, 1, 2, 4])
  for (const nacist of [false, true])
    for (const rozmysli of [false, true]) {
      let { G, a } = vlak();
      for (let k = 0; k <= kolik; k++) {
        odjezd(G, a, 'pecora');
        // rozmyslel si to: zabrzdil a zase pustil brzdu
        if (rozmysli) (zabrzdi(G), zabrzdi(G));
        if (k < kolik) {
          // pokaždé o kus dál
          S.t = S.vlak!.j!.t0 + (S.vlak!.j!.t1 - S.vlak!.j!.t0) * 0.1;
          if (pristi(S.vlak!.j!)) zabrzdi(G);
        }
        if (nacist) S.vlak!.j = JSON.parse(J(S.vlak!.j));
        prijezd(G, a);
        // u zastávky se stojí jen chvíli, na učení je to pořád táž cesta
        if (a.kde === 'pecora') break;
      }
      const m = mira(a),
        kdo = `${kolik} zastávek${nacist ? ', načteno za jízdy' : ''}${rozmysli ? ', brzda sem a tam' : ''}`;
      if (!kolik && !primo.length) primo = m;
      over(a.kde === 'pecora', `vlak, ${kdo}: skončil v ${a.kde}`);
      over(Math.abs(m[0] - primo[0]) <= kolik + 1 && m[0] === m[1] && m[0] === m[2], `vlak, ${kdo}: km ${m.slice(0, 3)} místo ${primo[0]}`);
      over(Math.abs(m[3] - primo[3]) < 0.05, `vlak, ${kdo}: stav ${m[3]} místo ${primo[3]}`);
      // ani víc, ani míň: zastávka nesmí ubrat bod, na kterém čeká nová schopnost
      over(Math.abs(m[4] - primo[4]) <= 0.02, `vlak, ${kdo}: řízení ${m[4]} místo ${primo[4]}`);
    }
{
  // jízda rozjetá ve starší verzi má kilometry připsané od výjezdu
  const { G, a } = vlak();
  odjezd(G, a, 'pecora');
  delete S.vlak!.j!.vc;
  prijezd(G, a);
  over(!S.stats.kmAuto && a.st === 100, `stará jízda: připsalo se podruhé ${S.stats.kmAuto} km`);
}
for (const kdy of [0, 0.05, 0.3, 0.45, 0.7])
  for (const cim of ['srot', 'uhli', 'prkna'])
    for (const brzdi of [true, false]) {
      const { G, a } = vlak(100, 600, 171995, true),
        j = odjezd(G, a, 'pecora');
      S.t = j.t0 + (j.t1 - j.t0) * kdy;
      S.inv.push(kusy(cim, 400));
      const vejde = O.vejde('sklad', cim),
        r = uklid();
      over(r.dal <= vejde, `náklad: uklidilo se ${r.dal} ${cim}, vejde se ${vejde}`);
      if (brzdi && pristi(j)) zabrzdi(G);
      const cil = S.vlak!.j!.kam;
      prijezd(G, a);
      over(O.naplneno(a.nak) <= O.kapacita(a) + 0.01, `náklad, ${cim} v ${kdy}, ${cil}: ${O.naplneno(a.nak).toFixed(1)} z ${O.kapacita(a)}`);
      over(O.nespaleno() === 0, 'náklad: stojící vlak drží místo pro palivo');
    }
for (const seed of [171995, 171996, 171997, 171998])
  for (const brzda of [false, true]) {
    const { G, a } = vlak(100, 600, seed),
      j0 = odjezd(G, a, 'inta'),
      Z = cestouZ(j0).map(q => q.id);
    if (Z.length < 2) continue;
    S.vlak!.j = undefined;
    add(a.nak, kusy('uhli', 90));
    S.zast = { [Z[1]]: 1 } as any;
    odjezd(G, a, Z[0]);
    prijezd(G, a);
    odjezd(G, a, brzda ? 'inta' : Z[1]);
    if (brzda) zabrzdi(G);
    prijezd(G, a);
    if (a.kde !== Z[1]) continue;
    const c = planCesty(G, 'inta', a),
      slib = zaCestujici(c)?.[1] || 0,
      pred = S.rub;
    odjezd(G, a, 'inta');
    prijezd(G, a);
    over(
      S.rub - pred === slib && slib === Math.max(slib, c.cest?.rub || 0),
      `jízdné ${seed}${brzda ? ' po brzdě' : ''}: ${S.rub - pred} místo ${slib}`
    );
  }
// kdo čeká na vagony ve tmě, za světla nepřijde; a když tma je, přijde jen v ní
let prepadu = 0,
  svetla = 0;
for (let k = 0; k < 420; k++) {
  const { G, a } = k % 60 ? { G: G0, a: a0 } : vlak(100, 0);
  var G0: any = G,
    a0: any = a;
  S.vlak!.j = undefined;
  delete a.dal;
  a.kde = 'vorkuta';
  a.st = 100;
  a.nak = S.store = [kusy('uhli', 90)];
  S.t = (4 + (k % 28)) * 1440 + (k % 24) * 60;
  const c = planCesty(G, k % 2 ? 'inta' : 'pecora', a),
    noc = nocNaCeste(c.den);
  over(noc >= 0 || c.neb === 0, `přepadení: celá cesta za světla, a hrozí ${c.neb} %`);
  if (noc < 0) svetla++;
  // ať se na to nečeká sto jízd
  if (c.neb) c.neb = 100;
  if (rozjed(G, c) !== 'ok') continue;
  const j = S.vlak!.j!;
  for (let i = 1; i < j.ud.length; i++) over(j.ud[i][0] >= j.ud[i - 1][0], 'přepadení: události nejdou po sobě');
  for (const [p, co] of j.ud) {
    if (co !== 'prepad') continue;
    prepadu++;
    S.t = j.t0 + (j.t1 - j.t0) * p;
    over(slunce() < -7.5, `přepadení za světla: slunce ${slunce().toFixed(1)}° v ${(S.t % 1440) / 60} h`);
  }
}
over(prepadu > 40 && svetla > 5, `přepadení: vyzkoušelo se jen ${prepadu}, za světla ${svetla}`);

// ——— 4. dvůr bez hráče dělá totéž co s ním ———
const kolik = (i: string) => has(skladV('vorkuta')!, i),
  /** Doma se dvůr zastaví na 120, bez hráče se o šedesát víc ještě srovná ke zdi, než se začne prodávat. */ vesel = (x: number) => Math.min(120, x);
function plocha(Y: Yard, w: number, h: number): [number, number] {
  for (let z = 8; z < Y.E.h - h; z++)
    for (let x = 8; x < Y.E.w - w; x++) {
      let ok = !Y.why('vydej', x, z);
      for (let i = 0; i < w && ok; i++) for (let j = 0; j < h && ok; j++) if (Y.why('pas', x + i, z + j)) ok = false;
      if (ok) return [x, z];
    }
  throw Error('Chybí místo');
}
/** Jeden stroj u skladu; skleník si vodu bere výdejem. */
function linka(k: string, out: string, cidlo?: any, kde: 'stroj' | 'signal' = 'stroj') {
  const q = nova(),
    Y = q.G.yard as Yard;
  S.vyz = ['vrt', 'izolace', 'cidla'];
  const [x, z] = plocha(Y, 11, 7),
    m = Y.put(k as any, x + 4, z + 3, 0)!;
  Y.vyber(
    m,
    Y.recs(m).findIndex(r => r.out === out)
  );
  Y.put('sklad', x + 2, z + 2, 0);
  if (k === 'sklenik') Y.put('vydej', x + 5, z + 2, 0, { f: 'voda' } as any);
  if (cidlo && kde === 'stroj') m.kdy = { p: [{ ...cidlo }] };
  Y.index();
  return { ...q, m };
}
function doma(G: any, dni = 1, denne: () => void = bez) {
  for (let d = 0; d < dni; d++) {
    for (let h = 0; h < 48; h++) {
      S.t += 30;
      (Game.prototype as any).okoliDvora.call(G);
      G.yard.run((MIN_DEN * 60) / 48, G.yspeed());
    }
    denne();
  }
}
function pryc(G: any, dni = 1, denne: () => void = bez) {
  if (S.city === 'vorkuta') {
    zapisTok(G);
    G.c.sklad = S.store;
    S.store = [];
    S.city = 'tula';
    S.cities.tula = { id: 'tula', kraj: 'stred', base: { b: -1 }, own: [], crew: [] } as any;
  }
  for (let d = 0; d < dni; d++) {
    S.t += 1440;
    denDvoru({ c: S.cities.tula, yspeed: G.yspeed } as any, []);
    denne();
  }
}
// hala jede, i když venku nic nestojí
for (const venku of ['', 'plot', 'zbourano'])
  for (const cekani of [false, true]) {
    const v = [doma, pryc].map(den => {
      const { G, c } = nova(),
        Y = G.yard as Yard,
        k = [c.base!.b, c.base!.sec].join('/');
      S.vyz = ['haly', 'slevarna'];
      c.haly = { [k]: { k: 'slevarna', n: 1, rec: 0, p: 0, pa: [T.dalsiPatro(G, k)] } } as any;
      if (venku) {
        const [x, z] = plocha(Y, 11, 7),
          m = Y.put('plot', x, z, 0)!;
        if (venku === 'zbourano') (Y as any).y.m.splice((Y as any).y.m.indexOf(m), 1);
      }
      Y.index();
      S.store = cekani ? [] : [mk('ocel', 60)];
      if (cekani) {
        // ocel přijede až druhý den
        den(G);
        add(skladV('vorkuta')!, mk('ocel', 60));
      }
      den(G);
      return kolik('trubka');
    });
    over(v[0] > 40 && Math.abs(v[0] - v[1]) <= 6, `hala ${venku || 'sama'}${cekani ? ', ocel až potom' : ''}: doma ${v[0]}, pryč ${v[1]}`);
  }
// co se doveze potom, to se zpracuje; co s tím nesouvisí, nic nezmění
for (const kdy of [0, 1, 3])
  for (const veci of [
    ['voda', 60],
    ['cihly', 60]
  ] as [string, number][]) {
    const { G, c } = linka('sklenik', 'brambory');
    if (kdy) pryc(G, kdy);
    else S.t += 1440;
    const klic = c.tokK;
    add(skladV('vorkuta')!, mk(...veci));
    pryc(G, 3);
    const jidlo = kolik('brambory');
    if (veci[0] === 'voda') over(jidlo > 80 && kolik('voda') < 10, `skleník: voda po ${kdy} dnech, brambor ${jidlo}, vody zbylo ${kolik('voda')}`);
    else over(!jidlo && kolik('cihly') === 60 && (!kdy || c.tokK === klic), `skleník: cihly s ním něco udělaly (${jidlo}, ${klic} → ${c.tokK})`);
  }
{
  // po načtení hry se na to nezapomene
  const { G } = linka('sklenik', 'brambory');
  pryc(G, 2);
  const s = zTextu(J(S))!;
  setS(s);
  add(skladV('vorkuta')!, mk('voda', 60));
  pryc({ ...G, c: s.cities.vorkuta, yspeed: G.yspeed }, 3);
  over(kolik('brambory') > 80, `skleník po načtení: brambor ${kolik('brambory')}`);
}
// dávka hnojiva vydrží stejně dlouho jako doma
for (const h of ['', 'ledek', 'sira'])
  for (const ks of h ? [1, 3, 8] : [0])
    for (const dni of [1, 2]) {
      const v = [doma, pryc].map(den => {
        const { G } = linka('sklenik', 'brambory');
        S.store = [mk('voda', 58)];
        if (ks) S.store.push(kusy(h, ks));
        den(G, dni, () => void add(skladV('vorkuta')!, mk('voda', 58)));
        return [vesel(kolik('brambory')), h ? kolik(h) : 0];
      });
      const kdo = `hnojivo ${h || 'žádné'} ${ks}×, ${dni} d`;
      over(Math.abs(v[0][0] - v[1][0]) <= 4 + v[0][0] * 0.04, `${kdo}: úroda doma ${v[0][0]}, pryč ${v[1][0]}`);
      over(Math.abs(v[0][1] - v[1][1]) <= 1, `${kdo}: zbylo doma ${v[0][1]}, pryč ${v[1][1]}`);
    }
// čidla drží totéž, ať se někdo dívá, nebo ne
for (const bere of [0, 6, 40])
  for (const [jm, cidlo] of [
    ['pod 5', { k: 'z', i: 'voda', o: -1, n: 5 }],
    ['pod 20', { k: 'z', i: 'voda', o: -1, n: 20 }],
    ['pod 20 až do 50', { k: 'z', i: 'voda', o: -1, n: 20, m: 50 }],
    ['nad 5', { k: 'z', i: 'voda', o: 1, n: 5 }],
    ['bez čidla', undefined]
  ] as [string, any][])
    for (const zacatek of [0, 12, 70]) {
      const v = [doma, pryc].map(den => {
        const { G } = linka('vrt', 'voda', cidlo),
          L: number[] = [];
        S.store = zacatek ? [mk('voda', zacatek)] : [];
        den(G, 4, () => {
          L.push(vesel(kolik('voda')));
          spend([skladV('vorkuta')!], 'voda', Math.min(bere, kolik('voda')));
        });
        return L;
      });
      over(
        v[0].every((x, i) => Math.abs(x - v[1][i]) <= 3 + (jm === 'bez čidla' ? x * 0.08 : jm.includes('až') ? 6 : 0)),
        `čidlo ${jm}, na začátku ${zacatek}, denně pryč ${bere}: doma ${v[0]}, pryč ${v[1]}`
      );
    }
for (const ne of [undefined, 1])
  for (const den0 of [1, 8, 15]) {
    const v = [doma, pryc].map(den => {
      const { G, c } = linka('vrt', 'voda', { k: 'n', ne });
      S.t = den0 * 1440;
      den(G);
      return [vesel(kolik('voda')), tokDne(c).voda || 0, kolik('voda')];
    });
    over(Math.abs(v[0][0] - v[1][0]) <= 14, `čidlo ${ne ? 've dne' : 'v noci'}, den ${den0}: doma ${v[0][0]}, pryč ${v[1][0]}`);
    over(
      Math.abs(v[1][1] * MIN_DEN - v[1][2]) < 16,
      `čidlo ${ne ? 've dne' : 'v noci'}, den ${den0}: přehled ukáže ${v[1][1] * MIN_DEN}, bylo ${v[1][2]}`
    );
  }
over(Object.keys(tokDne(undefined)).length === 0, 'přehled: neznámé město něco vyrábí');

// ——— 5. hlídka se platí jednou a okno říká totéž co mapa ———
{
  const { G } = nova('saratov', 123457);
  // varování platí, jen dokud město svítí na okraji světla
  (S.svit ||= {}).volgograd = 1;
  S.tma = { m: {}, hr: { m: 'volgograd', n: 19, k: 'povolzi' }, od: 0, st: {}, la: {} } as any;
  const V = () => posily(G) as any[],
    hlidka = () => V().find(q => q.ic === 'eye'),
    necha = () => V().find(q => q.ic === 'end').vp;
  over(hlidka() && necha() !== 'vydrží', 'hlídka: na začátku nejde zaplatit');
  hlidka().ok.fce();
  over(!hlidka() && necha() === 'vydrží', `hlídka: nabízí se podruhé, počkat = ${necha()}`);
  over(
    V().some(q => q.ic === 'bulb'),
    'hlídka: lampy navíc už nejdou poslat'
  );
  S.tma!.hr!.n = 40;
  over(hlidka(), 'hlídka: na další noc už nejde zaplatit');
}

// ——— 6. v boji se neplatí za nic a přes zeď se nebije ———
function boj(cls: string, zed: boolean, kde: [number, number]) {
  const { G, zpravy } = nova();
  S.cls = cls as any;
  S.uvod = false as any;
  const L = new Level('patro', 0, 0, 20, 7);
  G.lvl = L;
  G.floor = { b: { id: 0 }, sec: 0, f: 0 };
  G.mode = 'boj';
  Object.assign(G.me, { x: 2, z: 3, side: 'ja', fx: {}, face: bez, anim: bez });
  G.e = { scene: { add: bez }, shake: 0 };
  const d = FOES.vojak,
    u: any = {
      x: kde[0],
      z: kde[1],
      px: kde[0],
      pz: kde[1],
      side: 'zly',
      mor: 75,
      st: 'zly',
      hp: d.hp,
      max: d.hp,
      fx: {},
      id: 'e',
      foe: d,
      D: 1,
      uhnul: 0,
      ry: 0
    };
  Object.assign(u, { a: { look: d.look[0] }, play: bez, face: bez, dist: (v: any) => Math.max(Math.abs(u.x - v.x), Math.abs(u.z - v.z)) });
  if (zed) for (let z = 0; z < 7; z++) L.setEdge(3, z, 'W', E_WALL);
  const F: any = Object.assign(Object.create(Fight.prototype), {
    ...{ G, tiles: { count: 0 }, ef: { vKouri: () => false }, my: true, ap: 12, mates: [], foes: [u], down: [], round: 2, zuri: new Set() },
    ...{ used: new Set(), calc: bez, busy: false, over: false, radKolo: {}, reach: new Map(), part: 'telo', sipky: 0, cd: 0, blow: bez },
    ...{ blood: bez, done: bez, check: bez, after: bez, occ: (x: number, z: number) => x === u.x && z === u.z }
  });
  G.F = F;
  G.druhSem = (q: any, [x, z]: [number, number]) => ({ x, z, crew: q, st: 'klid', hp: 30, max: 30 });
  return { G, F, u, zpravy };
}
for (const cls of ['hornik', 'kuchar'])
  for (const zed of [false, true])
    for (const kde of (cls === 'hornik'
      ? [[3, 3]]
      : [
          [3, 3],
          [5, 3]
        ]) as [number, number][]) {
      const { F, u } = boj(cls, zed, kde),
        ap = F.ap;
      await F.skill();
      over(
        zed ? u.hp === u.max && F.ap === ap && !F.cd : u.hp < u.max && F.ap < ap,
        `${cls}, ${zed ? 'za zdí' : 'na dohled'}: životů ${u.hp}/${u.max}, akcí ${F.ap}`
      );
    }
for (const [id, um0, cena] of [
  ['kulomet', 'mecKulomet', 1],
  ['signal', 'cheSignal', 2]
] as [string, string, number][])
  for (const mist of [0, 1, 2, 30]) {
    const { G, F } = boj('hornik', false, [3, 3]);
    S.umi = [um0];
    S.inv = [kusy('naboje762', 10)];
    let m = mist;
    const volna = new Set<string>();
    F.occ = (x: number, z: number) => {
      const k = x + '/' + z;
      if (F.mates.some((q: any) => q.x === x && q.z === z)) return true;
      if (volna.has(k)) return false;
      if (m > 0 && G.lvl.in(x, z) && Math.max(Math.abs(x - 2), Math.abs(z - 3)) <= 3) return (m--, volna.add(k), false);
      return true;
    };
    over(um(um0), 'schopnost chybí');
    const ap = F.ap;
    await F.udelej(id);
    over(F.mates.length === Math.min(mist, cena), `${id}, míst ${mist}: přišlo ${F.mates.length}`);
    over(mist > 0 || (F.ap === ap && has(S.inv, 'naboje762') === 10 && !S.dnes[id]), `${id}: zaplatilo se, a nikdo nepřišel`);
  }
for (const cim of ['', 'baterka', 'petrolejka'])
  for (const nabito of [0, 60])
    for (const zasoba of [false, true]) {
      const { F, u } = boj('hornik', false, [3, 3]);
      u.rad = 'zhasni';
      S.torch = false;
      S.light = S.lamp = nabito;
      S.eq = cim ? { svetlo: mk(cim, 1) } : {};
      S.inv = zasoba ? [kusy(cim === 'petrolejka' ? 'kanystr' : 'baterie', 1)] : [];
      const jde = !!cim && (nabito > 0 || zasoba);
      await F.udelej('baterka');
      over(
        S.torch === jde && (!jde || (cim === 'petrolejka' ? S.lamp! : S.light) > 0),
        `světlo v boji, ${cim || 'nic'} ${nabito} %${zasoba ? ' a zásoba' : ''}: svítí ${S.torch}`
      );
      over(S.inv.length === +(zasoba && !(jde && !nabito)), `světlo v boji, ${cim || 'nic'} ${nabito} %: zásoba ubyla jinak`);
      if (!jde) continue;
      await F.udelej('baterka');
      over(!S.torch, 'světlo v boji: nejde zhasnout');
    }

void R;
void kMestu;
console.log(`${n} situací, chyb ${zle}`);
if (zle) process.exit(1);
