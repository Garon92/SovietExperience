// POZOR, PROZRAZUJE: co hra o světě tvrdí, to v něm opravdu je. Za rozsvíceným oknem někdo bydlí a dá se k němu dojít,
// palanda stojí v pokoji, který kvůli ní svítí, a v novém domově je kde spát i co poslouchat.
// node tools/test/spust.mjs sousedi
import { boj, konec, nova, over, presun } from './svet';
import { dayN, mk, S } from '../../src/core/state';
import { KRAJ } from '../../src/data/kraje';
import { skorapka } from '../../src/world/domy3d';
import { obytny, patro } from '../../src/world/domy';
import { Floor } from '../../src/world/interior';
import { CITIES, MESTO } from '../../src/data/cities';
import { ITEMS } from '../../src/data/items';
import { FOES } from '../../src/data/rules';
import { DRUHY, okoli } from '../../src/data/mista';
import { jeVojak } from '../../src/data/nepratele';
import { STR, VLASTNOSTI } from '../../src/data/postava';
import { hod, zbyva } from '../../src/core/stesti';
import { PROPS } from '../../src/world/props';
import { Game } from '../../src/game/game';
import { postav } from '../../src/game/svet';
import { radkyDaru, vynosDaru } from '../../src/game/dary';
import { darHlasu } from '../../src/game/hlasy';
import { nalezU } from '../../src/game/obdobi';
import { delat, dlazdice, trvaV } from '../../src/game/venku';
import { bytyPatra, jeDum } from '../../src/world/domy';
import { jeLuzko } from '../../src/game/cinnost';
import { zaridDomov } from '../../src/game/zarid';
import { planCesty } from '../../src/game/doprava';
import { nocNaCeste, nocPo } from '../../src/game/nebe';
import { dnyBezExpresu, kudyTam } from '../../src/game/kudytam';
import * as K from '../../src/game/koleje';
import * as X from '../../src/game/expres';
import * as Z from '../../src/game/zastavky';
import { nove } from '../../src/game/cestuj';
import * as O from '../../src/game/obyvatele';

const START = Object.values(KRAJ).map(k => k.start as string);
/** Okna fasády tak, jak je zná pohled na město. */
const pohled = (G: any) => {
  const M = new Map<string, string[]>();
  for (const b of G.city.blds)
    if (obytny(b))
      for (const w of skorapka(b, false).wins as any[]) {
        const k = [w.b, w.sec, w.floor, w.flat].join('/');
        if (!(M.get(k) || []).includes(w.ch)) M.set(k, [...(M.get(k) || []), w.ch]);
      }
  G.view = { ...G.view, pokoje: (k: string) => M.get(k) || [], druhe: new Map() };
};
const NESPI = ['kuchyn', 'lodzie', 'spiz', 'koupelna', 'predsin'];

// ═════════ za každým světlem jde dojít až k posteli ═════════
let bytu = 0,
  zdi = 0,
  paland = 0;
for (const seed of [4242, 7])
  for (const id of START) {
    const { G } = nova(id, seed),
      c = G.c;
    pohled(G);
    Object.assign(c.houses[c.base.b + '/' + c.base.sec], { el: true, top: true, voda: true, mine: true });
    c.lidi = 0;
    O.prepocti(G);
    for (const st of [1, 2, 3]) {
      c.stations.palanda = st;
      c.lidi = O.mista(c);
      const D = O.pokojePaland(G),
        P = O.palandyV(G),
        sviti = [...D].filter(x => x[1]).map(x => x[0]),
        stoji = [...P].flatMap(([k, L]) => L.map(([ch, sv]) => [`${k}/${ch}`, sv] as const));
      over(
        sviti.sort().join() ===
          stoji
            .filter(x => x[1])
            .map(x => x[0])
            .sort()
            .join(),
        `${id}, palandy ${st}: svítí ${sviti}, palandy stojí v ${stoji}`
      );
      for (const k of O.obyvane(G)) {
        const [b, s, f, n] = k.split('/').map(Number),
          m = patro(G.city.blds[b], s, f).map,
          prom = {
            own: new Set<number>(),
            fixed: {},
            kraj: c.kraj,
            svetlo: () => 0xffb870,
            bydli: (x: number) => O.bydli(G, `${b}/${s}/${f}/${x}`),
            palandy: (x: number) => P.get(`${b}/${s}/${f}/${x}`) || [],
            ted: S.t
          },
          zed = new Floor(G.city.blds[b], s, f, c.seed, prom as any).flat(n)!.brick,
          gone = { ...c.gone, ...(zed ? { ['byt|' + k]: S.t } : {}) },
          F = new Floor(G.city.blds[b], s, f, c.seed, { ...prom, gone } as any),
          fl = F.flat(n)!;
        bytu++;
        if (zed) zdi++;
        over(!fl.brick && !F.lvl.doors.some(d => d.flat === n && d.brick), `${id} ${k}: bydlí tu lidé a je zazděno`);
        if (zed)
          over(
            F.puts.some(p => p.k === 'sut' && F.rooms[p.room].type === 'schody'),
            `${id} ${k}: po rozebrané zdi není na chodbě ani stopa`
          );
        for (const [ch, sv] of P.get(k) || []) {
          const R = F.rooms.find(r => r.flat === n && r.ch === ch);
          paland++;
          over(!!R && !NESPI.includes(m[ch]), `${id} ${k}/${ch}: palanda patří do místnosti ${m[ch]}`);
          if (!R) continue;
          over(
            F.puts.some(p => p.k === 'palanda' && p.room === R.id),
            `${id} ${k}/${ch}: v pokoji (${R.type}, ${R.cells.length} polí) palanda není`
          );
          if (sv)
            over(
              F.lamps.some(l => l.room === R.id && l.int > 0),
              `${id} ${k}/${ch}: okno svítí, v pokoji je tma`
            );
          if (sv)
            over(
              R.cells.some(q => F.lvl.free(...q)),
              `${id} ${k}/${ch}: v pokoji se nedá stát`
            );
        }
        over(
          !F.puts.some(p => p.k === 'palanda' && NESPI.includes(F.rooms[p.room].type) && F.rooms[p.room].flat === n && P.has(k)),
          `${id} ${k}: palanda v kuchyni nebo na lodžii`
        );
      }
    }
  }
over(bytu > 300 && zdi > 0 && paland > 100, `zkouška nic nezkouší: bytů ${bytu}, zdí ${zdi}, paland ${paland}`);

// ═════════ nová osada: postel, přijímač i lampa se vejdou do každého bytu ═════════
{
  const { G } = nova('tula', 4242);
  let n0 = 0,
    komora = 0;
  const L = Object.values(MESTO).filter(m => !(m as any).vlastni);
  L.forEach((m, i) => {
    if (i % 7 !== 3) return;
    let E: any;
    try {
      presun(G, m.id);
      E = G.city;
    } catch {
      return;
    }
    if (!E?.blds) return;
    for (const b of E.blds)
      if (obytny(b) || jeDum(b))
        for (let s = 0; s < b.tpl.length; s++)
          for (let f = 0; f < Math.min(3, b.floors); f++)
            for (const n of bytyPatra(b, s, f)) {
              const F = new Floor(b, s, f, S.seed, { own: new Set(), fixed: {}, gone: {}, kraj: m.kraj } as any);
              if (!F.flat(n) || F.flat(n)!.brick) continue;
              const c: any = {},
                kde = `${m.id} ${b.id}/${s}/${f}/${n}`,
                bylo = F.puts.length;
              zaridDomov(F, n, c);
              n0++;
              komora += c.komora?.length || 0;
              const tu = F.puts.filter(p => F.rooms[p.room].flat === n);
              over(
                tu.some(p => jeLuzko(p.k)),
                `${kde}: v novém domově není kde spát`
              );
              over(
                tu.some(p => p.k === 'prijimac'),
                `${kde}: v novém domově není rádio`
              );
              over((c.komora?.length || 0) <= 2 && F.puts.length >= bylo, `${kde}: vyneslo se ${c.komora?.length} kusů`);
            }
  });
  over(n0 > 500, `zkouška osad nic nezkouší: ${n0} bytů`);
  console.log(`bytů ${n0}, do komory ${komora}`);
}

// ═════════ expres: tabule, jízdenka, mapa i rádio čtou týž jízdní řád ═════════
for (const [seed, kde] of [
  [4242, 'kirov'],
  [77, 'omsk']
] as [number, string][]) {
  const { G } = nova(kde, seed);
  S.t = 40 * 1440 + 720;
  S.rub = 1e5;
  S.auta = [];
  S.trate = K.useky().map(u => K.klicTrati(u[0], u[1]));
  S.zast = {};
  for (const [a, b] of K.useky()) for (const z of Z.naUseku(a, b)) S.zast[z.id] = 1;
  S.vcM = 3;
  Z.pokrok();
  const L = Z.velka()!.L,
    st = L.filter(m => X.expresV(m).some(x => !x.jen)),
    t0 = S.t;
  for (const m of st) S.cities[m] ||= nove(m);
  over(st.length > 6, `expres staví jen v ${st.length} městech`);
  let daleko = 0,
    rychlejsi = 0;
  for (const den of [0, 2, 9, 23])
    for (const od of st) {
      S.city = od;
      S.t = t0 + den * 1440;
      const cile = X.expresV(od).flatMap(x => X.vystupy(od, x.kam));
      over(cile.length === st.length - 1, `${od}: z expresu jde vystoupit na ${cile.length} místech z ${st.length - 1}`);
      for (const v of cile) {
        const c = planCesty(G, v.z, X.EXPRES()),
          e = X.expresem(od, v.z)!;
        over(
          !c.ne && Math.abs(c.ceka! - e.za) < 1e-6 && Math.abs(c.den * 1440 - v.bude) < 1e-6,
          `${od} → ${v.z}: jízdenka ${c.ne} ${c.ceka} ${c.den * 1440}, řád ${e.za} ${v.bude}`
        );
        over(c.jizdne === K.jizdne(v.km, true), `${od} → ${v.z}: na výběru ${K.jizdne(v.km, true)}, na jízdence ${c.jizdne}`);
        over(!c.rych.some(r => /sníh|celkem|běžně/.test(r[0])), `${od} → ${v.z}: jízdní řád se vymlouvá na sníh`);
        if (dayN(S.t + e.za) - dayN() > 2) {
          daleko++;
          over(
            c.rych.some(r => r[0].includes(`${dayN(S.t + e.za)}. den`)),
            `${od} → ${v.z}: odjezd za ${dayN(S.t + e.za) - dayN()} dní bez data`
          );
        }
        // noc na cestě je noc až po odjezdu
        const k = nocNaCeste(c.den, c.ceka);
        if (k >= 0) over(nocPo((c.ceka! + (c.den * 1440 - c.ceka!) * k) / 1440, 1), `${od} → ${v.z}: v ${k} cesty je den`);
      }
    }
  // deset minut před odjezdem je expres rychlejší než osobák, a rada to ví
  for (const od of st) {
    S.city = od;
    for (const x of X.expresV(od)) {
      S.t = t0 + 12 * 1440;
      S.t += X.expresV(od).find(q => q.kam === x.kam)!.odj - 10;
      const v = X.vystupy(od, x.kam)[0],
        r = kudyTam(v.z);
      over(
        r.t === 'expres' && Math.abs(r.den * 1440 - v.bude) < 1,
        `${od} → ${v.z}: rada říká ${r.t} ${Math.round(r.den * 24)} h, expres ${Math.round(v.bude / 60)} h`
      );
      over(dnyBezExpresu(v.z) > r.den, `${od} → ${v.z}: lhůty se řídí expresem`);
      rychlejsi++;
      S.t += 12;
      const p = kudyTam(v.z);
      over(p.t !== 'expres' || p.den * 1440 > v.jede + 60, `${od} → ${v.z}: ujetý expres se pořád radí`);
      S.t -= 12;
      const r0 = S.rub;
      S.rub = K.jizdne(v.km, true) - 1;
      over(kudyTam(v.z).t !== 'expres', `${od} → ${v.z}: radí expres a nemáš na něj`);
      S.rub = r0;
    }
  }
  over(daleko > 5 && rychlejsi > 10, `zkouška expresu nic nezkouší: ${daleko} ${rychlejsi}`);
}

// ═════════ krátery, rafinerie a letiště: co se u věci píše, to s hráčem udělá ═════════
{
  const { G } = nova('vorkuta', 4242);
  Object.assign(G, {
    rad: Game.prototype.rad,
    ciste: Game.prototype.ciste,
    davka: Game.prototype.davka,
    propusti: (Game.prototype as any).propusti,
    units: [],
    floor: null
  });
  S.t = 17 * 1440 + 720;
  S.eq = {} as any;
  S.warm = 25;
  let odpociva = 0,
    zadna = 0,
    horaku = 0,
    zhasle = 0,
    hangaru = 0;
  for (const m of CITIES.flatMap(c => okoli(c.id))) {
    if (!['krater', 'rafinerie', 'letiste'].includes(m.typ)) continue;
    const c = (S.cities[m.id] ||= nove(m.id));
    S.city = m.id;
    const E = postav(c);
    Object.assign(G, { c, city: E, lvl: E.lvl });
    if (m.typ === 'rafinerie')
      for (const p of E.props.filter(p => p.k === 'horak' && !p.off)) {
        const d = delat(p)!;
        horaku++;
        if (!p.on) zhasle++;
        over(!!d.ne?.(G, p) === !p.on, `${m.id}: ${p.on ? 'hořící hořák nehřeje' : 'zhaslý hořák hřeje'}`);
      }
    if (m.typ === 'letiste') hangaru += E.blds.filter(b => b.kind === 'hangar').length;
    if (m.typ !== 'krater') continue;
    for (const p of E.props.filter(p => nalezU(p as any) && !p.off)) {
      const d = delat(p);
      if (!d) continue;
      const D = dlazdice(p),
        kraj = D.flatMap(([x, z]) =>
          [
            [x - 1, z],
            [x + 1, z],
            [x, z - 1],
            [x, z + 1]
          ].filter(([a, b]) => E.lvl.free(a, b))
        ) as [number, number][];
      if (!kraj.some(q => G.rad(...q) > 0)) continue;
      const jde = kraj.some(q => !G.rad(...q));
      for (let x = Math.floor(p.x) - 5; x <= p.x + 5; x += 2)
        for (let z = Math.floor(p.z) - 5; z <= p.z + 5; z += 2) {
          if (!E.lvl.free(x, z) || G.rad(x, z)) continue;
          G.me = { x, z } as any;
          S.inv = [];
          over(!G.ciste(D, trvaV(d)), `${m.id} ${p.k}: vyhýbá se i bez dozimetru`);
          S.inv = [mk('dozimetr')];
          const v = G.ciste(D, trvaV(d));
          if (!v) {
            over(!E.lvl.path([x, z], D, { near: true, shut: true }), `${m.id} ${p.k}: s dozimetrem se k tomu nedojde`);
            continue;
          }
          const [a, b] = v.p[v.p.length - 1] || [x, z],
            dosah = !!E.lvl.path(
              [x, z],
              kraj.filter(q => !G.rad(...q)),
              { shut: true }
            );
          over(
            kraj.some(q => q[0] === a && q[1] === b),
            `${m.id} ${p.k}: došel jinam než k věci`
          );
          over(!(jde && dosah) || (!G.rad(a, b) && !v.davka), `${m.id} ${p.k}: stojí v záření, a čistá strana tu je`);
          if (G.rad(a, b)) {
            zadna++;
            over(Math.abs(v.davka - trvaV(d) * G.rad(a, b)) < 1e-6, `${m.id} ${p.k}: slibuje ${v.davka}, schytá ${trvaV(d) * G.rad(a, b)}`);
          } else odpociva++;
        }
    }
  }
  over(odpociva > 100 && zadna > 5 && horaku > 40 && zhasle > 5, `místa se nezkouší: ${odpociva} ${zadna} ${horaku} ${zhasle}`);
  over(hangaru > 20 && !DRUHY.find(d => d.id === 'letiste')!.t.includes('zámek'), 'hangár je otevřený, a píše se, že je zamčený');
  // předem řečená dávka je ta, kterou hráč opravdu schytá, i s maskou, filtrem a oblečením
  const T = { S, ui: { toast() {} }, maska: (Game.prototype as any).maska, propusti: (Game.prototype as any).propusti };
  for (const [maska, filt, filtru, telo] of [
    [null, 0, 0, null],
    ['gp5', 90, 0, null],
    ['gp5', 10, 0, null],
    ['gp5', 10, 2, 'l1'],
    ['gp5', 0, 0, null]
  ] as [string | null, number, number, string | null][])
    for (const min of [20, 45, 120]) {
      S.eq = {} as any;
      if (maska) S.eq.oblicej = mk(maska);
      if (telo && ITEMS[telo]) S.eq.telo = mk(telo);
      S.filt = filt;
      S.inv = filtru ? [{ ...mk('filtr'), n: filtru }] : [];
      S.rad = 0;
      const ceka = Math.min(100, Game.prototype.davka.call(T as any, min, 0.4));
      (Game.prototype as any).ozareni.call(T, min, 0.4);
      over(
        Math.abs(S.rad - ceka) < 1e-6,
        `${maska || 'bez masky'} ${filt}+${filtru} ${telo || ''} ${min} min: slíbeno ${ceka.toFixed(2)}, schytal ${S.rad.toFixed(2)}`
      );
    }
}

// ═════════ cisterna: kdo ji nepřivezl, tomu doma nestojí ═════════
{
  nova('vorkuta', 4242);
  S.hl = { ...(S.hl as any), jak: {}, dary: [{ id: 'stred3', m: S.city }] };
  const co = (j?: number) => {
    S.hl!.jak = j == null ? {} : ({ stred3: [j, 1] } as any);
    const N: string[] = [];
    for (let d = 0; d < 12; d++) vynosDaru(i => void N.push(i), d, true);
    return [darHlasu('stred3')![0], [...new Set(N)].join(), radkyDaru('stred3')[0]?.[1]] as const;
  };
  over(co(1)[0] === 'cisterna' && co(1)[1] === 'ropa', `celá cisterna: ${co(1)}`);
  over(co(0)[0] !== 'cisterna' && !!PROPS[co(0)[0] as keyof typeof PROPS] && co(0)[1] !== 'ropa' && !!co(0)[1], `stočená cisterna: ${co(0)}`);
  over(co(0)[2]!.includes(ITEMS[co(0)[1]].cs.toLowerCase()), `popis daru neříká, co dává: ${co(0)}`);
}

// ═════════ vlastnosti: co slibují, to jde spočítat ═════════
{
  const { G, f, postav: dej } = boj();
  void G;
  const A = { ...S.a },
    vojaci: string[] = [];
  S.str = [];
  for (const id of Object.keys(FOES)) {
    const F = FOES[id];
    if (!F || F.stroj) continue;
    const u = dej(id, 8, 3);
    if (!u) continue;
    const o = [7, 8].map(n => ((S.a = { ...A, mrs: n }), f.sanceNa(u, f.G.me, 0, false))),
      navic = o[0] - o[1] > 6;
    if (o[1] > 6 && o[0] < 95) over(navic === jeVojak(F), `${F.cs}: uhýbání ${o.join(' → ')} a ${jeVojak(F) ? 'je' : 'není'} voják`);
    if (navic) vojaci.push(id);
  }
  over(vojaci.length > 4 && ['vojak', 'strazny', 'kulometcik'].every(v => vojaci.includes(v)), `vojáci: ${vojaci}`);
  // Síla 6: levnější je přesně to, co karta jmenuje
  const zlevni = Object.values(ITEMS)
    .filter(d => d.slot === 'zbran' && d.ap && !d.ammo && d.ap >= 6)
    .map(d => d.id);
  over(
    zlevni.length === 1 && ITEMS[zlevni[0]].cs === 'Palice' && ITEMS[zlevni[0]].ap === 6 && /palicí.*5.*6/.test(VLASTNOSTI.sil[0]),
    `Síla 6 zlevní ${zlevni}, karta říká ${VLASTNOSTI.sil[0]}`
  );
  // Smolař: o polovinu je o polovinu
  const ot = (str: string[]) => {
    S.str = str as any;
    const w = mk('kladivo');
    w.o = 0;
    for (let i = 0; i < 10; i++) (f as any).opotrebuj(w, ITEMS.kladivo);
    return w.o!;
  };
  over(Math.abs(ot(['smolar']) / ot([]) - 1.5) < 1e-6, `Smolař: opotřebení ${ot(['smolar'])} proti ${ot([])}`);
  // druhý pokus pomůže jen někdy, a na dnešek se odečte, až když pomohl
  S.a = { ...A, ste: 6 };
  S.str = [];
  let pomohl = 0,
    nic = 0;
  for (let i = 0; i < 400; i++) {
    S.dnes = {} as any;
    S.smula = {};
    const v = hod(33);
    if (v.znovu) pomohl++;
    if (!v.ok) {
      nic++;
      over(zbyva() === 1, 'pokus, který nepomohl, se odečetl');
    }
  }
  over(pomohl > 40 && nic > 100, `druhý pokus: pomohl ${pomohl}, nepomohl ${nic}`);
  over(
    [VLASTNOSTI.ste[0], STR.kostky.t].every(t => /zkusíš znovu/.test(t) && !/vyjde/.test(t.replace('nevyjde', ''))),
    'karta slibuje, že druhý pokus vyjde vždycky'
  );
}

konec();
