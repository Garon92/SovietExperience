// Co se odloží, to musí platit i ve chvíli, kdy na to dojde: dluh, směnka, vagon, dárek i příchozí.
// A co trvá v čase, dopadne po jedné dlouhé cestě stejně jako den po dni. Navíc hrnec: recept vaří to, co je na něm napsané.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import * as THREE from 'three';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { POV } from '../../src/data/postava';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { AUT } from '../../src/data/auta';
import { TAH, TAH_NAVIC, VAGONY } from '../../src/data/vagony';
import { BRECKA, coZToho, doHrnce, JIDLA, JD } from '../../src/data/kuchyne';
import { ITEMS } from '../../src/data/items';
import { POHLEDY } from '../../src/data/pohlednice';
import { semeno } from '../../src/data/mista';
import { R } from '../../src/core/rng';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { doCela, odpoj, odpojLok, presun, pripojLok, volneLok } from '../../src/game/souprava';
import { palivo, vykupAuta } from '../../src/game/doprava';
import { denDluhu, rustDluhu } from '../../src/game/vymahaci';
import { dnyPryc } from '../../src/game/cestuj';
import { dluznik, kdeBydli } from '../../src/game/dluznik';
import { moznosti, odpovez } from '../../src/game/rozhovor';
import { clovekTady, novyDen, ulozRance, zapomenLidi } from '../../src/game/people';
import { denPohlednic } from '../../src/game/pohlednice';
import { prepocti, mista } from '../../src/game/obyvatele';
import { dejUc, prosle, ucTik } from '../../src/game/ucinky';
import { slozky, snezEsus, uvar } from '../../src/game/hrnec';
import { navrhy, posunNavrh, tunSt, upNatru, cenaZmen } from '../../src/ui/tuning';
import { natri } from '../../src/game/tuning';
import { SPD } from '../../src/game/units';
import { audio } from '../../src/audio/audio';
import { S, setS, newSave, zTextu, mk, has, dayN, zamkni } from '../../src/core/state';

let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 30 && console.log('CHYBA ' + t))),
  bez = () => {},
  J = JSON.stringify;
audio.sfx = audio.scene = bez as any;
SPD.sim = true;
zapomen.nove = (id: string, seed: number, danger: number, m: any) =>
  Game.fresh(id, seed, danger, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m), cast: +(id.split('#')[1] || 1) - 1 } as any);
function nova(id = 'saratov', seed = 123457) {
  setS(null as any);
  semeno(seed);
  zapomenLidi();
  const c = Game.fresh(id, seed, 1, KRAJ[MESTO[id].kraj].biome, { kraj: MESTO[id].kraj, vel: velikost(MESTO[id]), prvni: true } as any),
    city = postav(c, true);
  c.base = city.home!;
  c.own = [[c.base.b, c.base.sec, c.base.floor, c.base.flat].join('/')];
  const tvar = { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' };
  newSave({ cls: 'hornik', name: 'Z', zena: false, tvar, rod: 'sever', str: [], a: { ...POV.hornik.a } } as any, seed, id, c);
  S.dom = id;
  S.t = 12 * 1440 + 720;
  delete (S as any).uvod;
  Object.assign(S, { inv: [], store: [], eq: {}, parta: [], zamky: [], umi: [], uc: [], hrnec: [], rub: 5000, dluhy: [], auta: [] });
  const zpravy: string[] = [],
    okna: any[] = [],
    G: any = Object.create(Hra.prototype),
    V: any = {
      ...{ c, city, yard: new Yard(c, city), units: [], street: [], druzi: [], vzkazy: [], floor: null, mode: 'volno', lock: false },
      ...{ me: { x: 1, z: 1, path: [], play: bez, head: null }, lvl: { y: 0 }, e: { shake: 0, scene: new THREE.Scene() } },
      ...{ isHome: () => true, hrozi: () => null, spust: (v: any) => okna.push(v), save: bez, act: (_: any, __: any, f: any) => (f(), true) },
      ui: { toast: (t: string) => zpravy.push(t), float: bez }
    };
  for (const k of ['xp', 'look2', 'dress', 'checkGoals', 'calm', 'rebuild', 'moodNow', 'prekresli']) V[k] = bez;
  for (const k of ['hud', 'banner', 'close', 'news']) V.ui[k] = bez;
  V.pass = (m: number) => void (S.t += m);
  for (const k in V) Object.defineProperty(G, k, { value: V[k], writable: true, configurable: true, enumerable: true });
  return { G, c, zpravy, okna };
}

// ——— 1. připojit a zase odpojit bez jízdy: nic nevydělá a nic se neztratí ———
{
  nova();
  const stroj = (t: string, i: number, x: any = {}) => ({ id: 'q' + i, t, kde: S.city, st: 70 + i * 7, up: [], nak: [], ...x }) as any;
  for (const t of Object.keys(TAH))
    for (const u of Object.keys(TAH_NAVIC))
      for (const bpA of [0, 1])
        for (const bpX of [0, 1])
          for (const nad of [0, 0.5]) {
            const a = stroj(t, 1, { ...(bpA ? { bp: 1 } : {}), ...(AUT[t].pali?.[0] === 'kanystr' ? { nad: 0.3 } : {}) }),
              x = stroj(u, 2, { jm: 'Druhý', ...(bpX ? { bp: 1 } : {}), ...(nad ? { nad } : {}) }),
              kdo = `${t}${bpA ? ' bez papírů' : ''} + ${u}${bpX ? ' bez papírů' : ''}`;
            S.auta = [a, x];
            const a0 = J(a),
              { id: _, ...x0 } = JSON.parse(J(x)),
              zvlast = vykupAuta(a) + vykupAuta(x);
            if (!volneLok(a).includes(x)) {
              over(false, `${kdo}: stroj na stejném nádraží nejde připojit`);
              continue;
            }
            pripojLok(a, x);
            over(vykupAuta(a) <= zvlast + 5, `${kdo}: dohromady ${vykupAuta(a)}, zvlášť ${zvlast}`);
            // vpředu a zase zpátky
            if (!doCela(a, 0)) {
              over(vykupAuta(a) <= zvlast + 5, `${kdo} v čele: ${vykupAuta(a)}, zvlášť ${zvlast}`);
              over((a.nad || 0) === nad, `${kdo}: v čele má v nádrži ${a.nad || 0}, měla ${nad}`);
              doCela(a, 0);
            }
            over(!odpojLok(a, 0, 'zpet'), `${kdo}: nejde odpojit`);
            const { id: __, ...x1 } = S.auta!.find(q => q.id === 'zpet') as any;
            for (const k of ['t', 'st', 'jm', 'bp', 'nad', 'kde']) over(x1[k] === x0[k], `${kdo}: po odpojení ${k} ${x1[k]}, bylo ${x0[k]}`);
            over(J(x1.up) === J(x0.up), `${kdo}: po odpojení jiná výbava`);
            const a1 = JSON.parse(J(a)),
              a2 = JSON.parse(a0);
            for (const k of ['t', 'st', 'bp', 'nad']) over(a1[k] === a2[k], `${kdo}: stroj v čele má ${k} ${a1[k]}, měl ${a2[k]}`);
            over(vykupAuta(a) + vykupAuta(S.auta!.find(q => q.id === 'zpet') as any) === zvlast, `${kdo}: po odpojení jiná cena`);
          }
  // palivo v nádrži stačí i po přepřažení
  const d = stroj(
      Object.keys(TAH_NAVIC).find(t => AUT[t].pali?.[0] === 'kanystr')!,
      2,
      { nad: 0.5 }
    ),
    a = stroj('vlak', 1);
  S.auta = [a, d];
  S.store = [mk('kanystr', 1)];
  const pred = palivo('kanystr', d);
  pripojLok(a, d);
  odpojLok(a, 0, 'z');
  over(palivo('kanystr', S.auta!.find(q => q.id === 'z') as any) === pred, 'palivo se připojením ztratilo');

  // rozvybíraný nátěr jde s vagonem, po odpojeném zmizí a nic se za něj neplatí
  const V = VAGONY.slice(0, 5).map(v => v.id);
  for (let i = 0; i < V.length; i++)
    for (let k = 0; k < V.length; k++)
      for (const co of ['odpoj', 'presun'])
        for (let na = 0; na < (co === 'presun' ? V.length : 1); na++) {
          const a = stroj('vlak', 1, { vag: [...V] }),
            Q = tunSt(a);
          S.auta = [a];
          Q.kam = k;
          Q.nat = { [k]: 'noc' };
          posunNavrh(Q, co === 'odpoj' ? odpoj(a, i) : presun(a, i, na));
          const kde = `nátěr ${V[k]}, ${co} ${V[i]} → ${na}`;
          if (co === 'odpoj' && i === k) {
            over((Q.kam as any) === '' && !navrhy(a, Q).length && cenaZmen(a, Q) === 0, `${kde}: zůstal nátěr odpojeného vagonu`);
            over(
              upNatru(a, Q).every(u => !u.startsWith('n')),
              `${kde}: natřel se jiný vagon`
            );
          } else over(a.vag[Q.kam as number] === V[k] && Q.nat[String(Q.kam)] === 'noc', `${kde}: nátěr přeskočil jinam`);
        }
  const b = stroj('vlak', 1, { vag: ['sluzba'] }),
    r0 = S.rub;
  S.auta = [b];
  over(natri(b, 1, 'noc') !== 'ok' && S.rub === r0, 'zaplacený nátěr vagonu, který ve vlaku není');
  over(cenaZmen(b, { ...tunSt(b), nat: { 1: 'noc' }, kam: 1 }) === 0, 'cena za nátěr vagonu, který ve vlaku není');
}

// ——— 2. směnky: stejné číslo ve dvou městech jsou dva různí lidé ———
{
  const { G, c } = nova();
  let k = 0;
  kdeBydli.byt = () => `${++k}/0/0/1`;
  for (const [prvni, druhy] of [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1]
  ])
    for (const jak of ['splatky', 'odpustit', 'zrus']) {
      S.smenky = [];
      S.city = 'saratov';
      delete c.smenD;
      dluznik.kup(prvni);
      const A = S.smenky[0];
      const B0 = (S.cities.balakovo ||= zapomen.nove('balakovo', 1, 1, MESTO.balakovo || { ...MESTO.saratov, id: 'balakovo' }) as any);
      S.city = 'balakovo';
      delete B0.smenD;
      B0.crew ||= [];
      G.c = B0;
      dluznik.kup(druhy);
      const B = S.smenky[1];
      c.tips = [{ key: A.key!, ic: 'coin' } as any];
      B0.tips = [{ key: B.key!, ic: 'coin' } as any];
      const u: any = { npc: clovekTady('dl-' + B.id, 7 + k), st: 'klid' };
      u.npc.dluzi = dluznik.klic(B);
      const r0 = S.rub;
      if (jak === 'zrus') over(dluznik.zrus(u.npc.dluzi) === B.kolik, 'zrušila se jiná směnka');
      else {
        over(
          moznosti(G, u).some(o => o.id === 'vymahat' && o.cs.includes(String(B.kolik))),
          `dlužník ${B.kdo} nabízí jinou částku než ${B.kolik}`
        );
        odpovez(G, u, jak);
        if (jak === 'splatky') over(S.rub - r0 === Math.round(B.kolik * 0.55), `splátka ${S.rub - r0} z ${B.kolik}`);
      }
      over(S.smenky.length === 1 && S.smenky[0] === A, `${jak}: zmizel cizí dluh`);
      over(c.tips.length === 1 && !B0.tips.length, `${jak}: značka na mapě zůstala u špatného dlužníka`);
      G.c = c;
    }
}

// ——— 3. dluh: jedna cesta = den po dni; splatit během čekání na vymahače ———
{
  for (let dni = 1; dni <= 60; dni++)
    for (const do_ of [-3, 0, 2, 9]) {
      const dluh = () => [{ kdo: 'koop', kolik: 318, do: 13 + do_, mesto: S.city }] as any;
      const jeden = nova();
      S.dluhy = dluh();
      rustDluhu();
      S.t += dni * 1440;
      rustDluhu();
      const a = S.dluhy![0].kolik;
      S.t = 12 * 1440 + 720;
      S.dluhy = dluh();
      rustDluhu();
      for (let i = 0; i < dni; i++) {
        S.t += 1440;
        rustDluhu();
        rustDluhu();
        // uložit a načíst kdykoliv: úrok se nepřičte podruhé
        if (i % 7 === 3) setS(zTextu(J(S))!);
      }
      over(a === S.dluhy![0].kolik, `dluh po ${dni} dnech (splatnost ${do_}): najednou ${a}, po dnech ${S.dluhy![0].kolik}`);
      void jeden;
    }
  // pozice ze starší verze: co už narostlo, se nezapočítá znovu
  nova();
  S.dluhy = [{ kdo: 'koop', kolik: 400, do: 5, mesto: S.city }];
  setS(zTextu(J(S))!);
  rustDluhu();
  over(S.dluhy![0].kolik === 400, `starší dluh po načtení narostl na ${S.dluhy![0].kolik}`);
  S.t += 1440;
  rustDluhu();
  over(S.dluhy![0].kolik === 416, `starší dluh další den ${S.dluhy![0].kolik} místo 416`);
  // skutečná cesta: úrok za každý den a nejvýš jedna návštěva
  const ch = R.ch;
  R.ch = () => true;
  for (const dni of [1, 4, 9]) {
    const { G, okna } = nova();
    S.dluhy = [
      { kdo: 'koop', kolik: 318, do: 14, mesto: S.city },
      { kdo: 'koop', kolik: 200, do: 13, mesto: S.city }
    ];
    const d0 = dayN();
    S.t += dni * 1440;
    denDluhu(G, []);
    const u = okna.filter(o => o.s.id === 'vymahaci');
    over(u.length <= 1, `po ${dni} dnech přišli ${u.length}×`);
    if (!u.length) continue;
    const d = S.dluhy.filter(x => x.do < dayN()).sort((x, y) => y.kolik - x.kolik)[0],
      o = u[0];
    over(o.s.plati() && o.s.o[0].rub === d.kolik, 'vymahači chtějí jinou částku, než je dluh');
    // změnil se, než došli
    d.kolik += 50;
    over(!o.s.plati() && o.s.znovu().s.o[0].rub === d.kolik, 'vymahači chtějí starou částku');
    // splatil se na trhu, druhý dluh u stejného věřitele zůstal
    S.dluhy = S.dluhy.filter(x => x !== d);
    over(!o.s.plati() && !o.s.znovu(), 'vymahači chtějí dluh, který je splacený');
    over(S.dluhy.length === 1, 'splacením zmizel i druhý dluh');
    void d0;
  }
  // čekající návštěva se bez dluhu vůbec neotevře a příště zase může přijít
  const { G } = nova(),
    ukazane: any[] = [],
    st = globalThis.setTimeout,
    fronta: (() => void)[] = [];
  delete G.spust;
  Object.assign(G, { prihCeka: new Set(), goalAct: null });
  G.ui.st = {};
  G.ui.situace = (v: any) => (ukazane.push(v), Promise.resolve({}));
  (globalThis as any).setTimeout = (f: () => void) => (fronta.push(f), 0);
  const dojdou = () => {
    for (let i = 0; i < 80 && fronta.length; i++) fronta.shift()!();
  };
  const spust = (v: any) => Hra.prototype.spust.call(G, v, 'ulice', 0, true);
  const vym = () => {
    let v: any;
    denDluhu({ ...G, spust: (x: any) => (v = x) } as any, []);
    return v;
  };
  S.dluhy = [{ kdo: 'koop', kolik: 312, do: 5, mesto: S.city, ur: dayN() }];
  spust(vym());
  S.dluhy = [];
  dojdou();
  over(!ukazane.length && !G.prihCeka.size, 'na splacený dluh se okno otevřelo, nebo zůstalo viset');
  S.dluhy = [{ kdo: 'koop', kolik: 312, do: 5, mesto: S.city, ur: dayN() }];
  spust(vym());
  S.dluhy[0].kolik = 100;
  dojdou();
  over(ukazane.length === 1 && ukazane[0].s.o[0].rub === 100, 'okno neukázalo dluh, jaký je teď');
  globalThis.setTimeout = st;
  R.ch = ch;
}

// ——— 4. kocovina: začíná, když vyprchá pití, ať se čas posune jakkoliv ———
for (const skok of [1, 30, 60, 179, 181, 400, 599, 601, 1440, 4085]) {
  const { G } = nova(),
    t0 = S.t;
  dejUc('opily', 180);
  for (const [i, jak] of (['cesta', 'tik'] as const).entries()) {
    S.t = t0;
    S.uc = [{ id: 'opily', do: t0 + 180 }];
    S.t += skok;
    i ? ucTik(skok, G.ui) : prosle(G.ui);
    const k = S.uc.find(u => u.id === 'kocovina');
    over(skok < 180 ? !k : skok >= 600 ? !k && !S.uc.length : k?.do === t0 + 600, `po ${skok} min (${jak}): ${J(S.uc)}`);
  }
}
{
  const { G } = nova(),
    d0 = dayN();
  S.uc = [{ id: 'opily', do: S.t + 180 }];
  S.t += 3 * 1440;
  Object.assign(G, { catchUp: () => '', rozbiteLampy: [], morning: [] });
  try {
    dnyPryc(G, d0);
  } catch {}
  over(!S.uc.length, 'po třídenní cestě kocovina teprve začíná');
}

// ——— 5. hrnec ———
{
  const { G, zpravy } = nova();
  void zpravy;
  const vse = Object.keys(ITEMS).filter(i => doHrnce(i));
  S.store = [mk('uhli', 200), mk('drevo', 200)];
  G.fireNear = () => true;
  G.floor = null;
  G.isHome = () => false;
  const recepty = JIDLA.filter(j => !j.id.startsWith('z_'));
  // z plné spíže vyjde z každého receptu přesně to jídlo, na které hráč klikl
  for (const obracene of [0, 1])
    for (const j of recepty) {
      const Z = vse.map(i => ({ i, n: 3 }));
      if (obracene) Z.reverse();
      const V = slozky(j, Z);
      over(V && coZToho(V)?.id === j.id, `${j.cs}: z plné spíže vyjde ${V ? coZToho(V)?.cs : 'nic'} (${V})`);
      // bez poslední možnosti se nenabízí nic jiného
      if (V) over(!slozky(j, []), `${j.cs}: nabízí se z prázdné spíže`);
    }
  // libovolná hrstka surovin: když recept najde složení, vaří opravdu ono
  for (let q = 0; q < 400; q++) {
    const Z = Array.from({ length: 5 }, () => ({ i: R.pick(vse), n: R.int(1, 2) })).filter((z, i, L) => L.findIndex(x => x.i === z.i) === i);
    for (const j of recepty) {
      const V = slozky(j, Z);
      if (!V) continue;
      over(coZToho(V)?.id === j.id, `${j.cs} z ${J(Z)}: ${coZToho(V)?.cs}`);
      over(
        V.every(i => (Z.find(z => z.i === i)?.n || 0) >= V.filter(x => x === i).length),
        `${j.cs}: víc surovin, než je`
      );
    }
  }
  // kaviár zůstane, dokud je ryba, a zamčené až nakonec
  const kolac = recepty.find(j => j.cs === 'Rybí koláč')!,
    Z = ['kaviar', 'ryba', 'mouka'].map(i => ({ i, n: 1 }));
  over(!slozky(kolac, Z)!.includes('kaviar'), 'rybí koláč bere kaviár');
  over(!slozky(kolac, Z.slice(0, 1).concat(Z.slice(2))), 'rybí koláč se nabízí jen z kaviáru, i když z něj vyjdou bliny');
  over(coZToho(['mouka', 'kaviar'])?.id === 'carske', 'z mouky a kaviáru nejsou bliny');
  // sekera: jedna a zůstane
  over(!coZToho(['sekera', 'sekera']) && !coZToho(['sekera', 'sekera', 'pohanka']), 'dvě sekery něco uvaří');
  S.inv = [mk('sekera'), mk('sekera'), mk('pohanka'), mk('salo')];
  over(!uvar(G, ['sekera', 'sekera']), 'dvě sekery se uvařily');
  over(uvar(G, ['sekera', 'pohanka', 'salo'])?.id === 'sekyrka', 'kaše ze sekery nevyšla');
  over(has(S.inv, 'sekera') === 2 && !has(S.inv, 'pohanka') && !has(S.inv, 'salo'), 'kaše ze sekery vzala něco jiného než pohanku a špek');
  // porce: co je v batohu, to je i ve statistice
  for (const v of [0, 29.5, 29.9, 30, 74]) {
    S.dov.var = v;
    S.cv = {};
    S.inv = [mk('maso', 20)];
    const s0 = S.stats.uvareno || 0;
    for (let i = 0; i < 4; i++) uvar(G, ['maso', 'maso']);
    over((S.stats.uvareno || 0) - s0 === has(S.inv, 'esus'), `vaření ${v}: počítadlo ${(S.stats.uvareno || 0) - s0}, v batohu ${has(S.inv, 'esus')}`);
  }
  // schopnost Boršč platí celý den po každém jídle, i po boršči
  S.umi = ['varBorsc'];
  S.dov.var = 75;
  for (const j of JIDLA) {
    if (j === BRECKA || !JD[j.id]) continue;
    S.uc = [];
    const s: any = { i: 'esus', n: 1, u: [j.id, '40'] };
    S.inv = [s];
    const t = S.t;
    snezEsus(G, s);
    over((S.uc.find(u => u.id === 'borsc')?.do || 0) >= t + 1440, `${j.cs}: akce navíc nevydrží celý den`);
  }
}

// ——— 6. dárek u dveří: zamčené zůstane ———
{
  const { G, zpravy } = nova();
  const h: any = {};
  Object.assign(G, {
    floor: {
      b: { id: 3 },
      sec: 0,
      exit: [
        [0, 0],
        [0, 0]
      ]
    },
    house: () => h
  });
  G.darek = () => S.inv.filter(x => !ITEMS[x.i].slot && !x.jm && !S.zamky?.includes(x.i)).sort((a, b) => ITEMS[a.i].val - ITEMS[b.i].val)[0];
  S.inv = [mk('ocel')];
  zamkni(S.inv[0]);
  Hra.prototype.gift.call(G);
  over(!h.gift && has(S.inv, 'ocel') === 1 && zpravy.some(t => /zamčen/.test(t)), 'zamčená věc padla jako dárek, nebo hráč neví proč ne');
  S.inv.push(mk('lekarnicka'));
  // cestou ke dveřím se vybraný dárek zamkne
  G.act = (_: any, __: any, f: any) => (zamkni(S.inv[1]), f(), true);
  Hra.prototype.gift.call(G);
  over(!h.gift && S.inv.length === 2, 'dárek zamčený cestou ke dveřím se přesto dal');
  zamkni(S.inv[1]);
  G.act = (_: any, __: any, f: any) => (f(), true);
  Hra.prototype.gift.call(G);
  over(h.gift && has(S.inv, 'ocel') === 1 && !has(S.inv, 'lekarnicka'), 'odemčený dárek se nedal');
}

// ——— 7. příchozí: kdo se nevejde, počká, i přes uložení ———
{
  const { G, c } = nova(),
    p = POHLEDY.find(q => q.ef === 'lide')!,
    { b, sec } = c.base,
    h = (c.houses[b + '/' + sec] ||= {} as any) as any;
  Object.assign(h, { el: 1, top: 1, mine: true });
  for (let volno = 0; volno <= 5; volno++) {
    prepocti(G);
    const m = mista(c);
    if (m < 5) {
      over(false, `v domě je jen ${m} míst, zkouška nemá na čem běžet`);
      break;
    }
    c.lidi = m - volno;
    S.poh = { [p.id]: { t: 1, v: 1, l: 4 } } as any;
    denPohlednic([]);
    setS(zTextu(J(S))!);
    const q = S.poh![p.id].l || 0,
      prislo = S.cities[S.city].lidi! - (m - volno);
    over(prislo === Math.min(4, volno) && prislo + q === 4, `volno ${volno}: přišli ${prislo}, čekají ${q}`);
    G.c = S.cities[S.city];
    Object.assign(c, G.c);
    S.cities[S.city] = c;
  }
}

// ——— 8. „dnes už ne“ platí dnes: uložit těsně před půlnocí i po ní ———
{
  const { G } = nova(),
    u = () => ({ npc: clovekTady('9/9/9/9', 77) }) as any,
    x = u();
  S.inv = [mk('sachy')];
  S.lide[x.npc.c.id] = x.npc.c;
  S.t = 12 * 1440 + 1435;
  x.npc.hot.sachy = 1;
  x.npc.rub = 7;
  ulozRance();
  setS(zTextu(J(S))!);
  zapomenLidi();
  const y = u();
  over(y.npc.hot.sachy === 1 && y.npc.rub === 7, 'uložením ve stejný den se zapomnělo, co člověk dnes dělal');
  S.t += 10;
  ulozRance();
  setS(zTextu(J(S))!);
  zapomenLidi();
  over(!u().npc.hot.sachy, 'včerejší šachy platí i dnes');
  // kdo stojí na místě od včerejška, začíná nový den taky
  const z = u();
  z.npc.hot.sachy = 1;
  S.t += 1440;
  novyDen(z.npc);
  over(!z.npc.hot.sachy && u().npc === z.npc, 'kdo tu stál přes půlnoc, má pořád včerejšek');
  z.npc.hot.sachy = 1;
  novyDen(z.npc);
  over(z.npc.hot.sachy === 1, 'nový den se dá spustit dvakrát za den');
  void G;
}
console.log(zle ? `✗ závazky: ${zle} chyb z ${n}` : `závazky v pořádku, ${n} situací`);
process.exit(zle ? 1 : 0);
