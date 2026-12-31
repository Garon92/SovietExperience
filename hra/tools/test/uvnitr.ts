// Totéž platí všude: hry, telefony a zásoby v pokojích jako na ulici, příhody podle toho, kdo řídí, poruchy podle stroje a v boji ceny předem.
import { boj, konec, nova, over } from './svet';
import { S, has, it, kusy, mk, val } from '../../src/core/state';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { ITEMS } from '../../src/data/items';
import { AUT, AUTA, NEKAZI_SE } from '../../src/data/auta';
import { SIT } from '../../src/data/situace';
import { SCH, STRANKY } from '../../src/data/postava';
import { UCINEK } from '../../src/game/bonusy';
import { UVNITR, VENKU_D, ciziVec, delatUvnitr, pouzijUvnitr, vPokoji } from '../../src/game/venku';
import { kontext, naCeste, polohaTed, ucin } from '../../src/game/rezie';
import { ledPraskl, porucha } from '../../src/game/prepad';
import { ADRENALIN, korist, poKyseline } from '../../src/game/combat';
import { prikladSberu, zbytky } from '../../src/game/dilna';
import { rychle } from '../../src/ui/boj';
import { audio } from '../../src/audio/audio';
import { Floor } from '../../src/world/interior';
import { obytny } from '../../src/world/domy';
import { pouzijVec } from '../../src/game/pouziti';

const zvuky: string[] = [],
  POSLOUCHEJ = () => {
    zvuky.length = 0;
    (audio as any).sfx = (k: string) => void zvuky.push(k);
  };

async function pokoje() {
  const videno: Record<string, number> = {};
  for (const id of Object.values(KRAJ).map(k => k.start)) {
    const { G, zpravy } = nova(id, 4242);
    POSLOUCHEJ();
    S.t = 1440 * 40 + 720;
    G.ui.busy = async () => true;
    G.mode = 'volno';
    G.svedek = () => {};
    G.poSmrti = () => false;
    G.night = () => 0;
    G.isHome = () => false;
    G.units = [];
    Object.assign(G.me, { face() {}, play() {}, head: [0, 0, 0] });
    for (const b of G.city.blds)
      for (const f of [-1, 0, 1]) {
        let F: any;
        try {
          F = new Floor(b, 0, f, S.seed, { own: new Set(), fixed: {}, gone: {}, kraj: MESTO[id].kraj } as any);
        } catch {
          continue;
        }
        const L = F.puts.map((p: any, i: number) => [p, i]).filter(([p]: any) => UVNITR[p.k] && !p.broken);
        if (!L.length) continue;
        Object.assign(G, { floor: F, lvl: F.lvl, visRooms: new Set(F.rooms.map((r: any) => r.id)), lock: false });
        G.ui.busy = async () => true;
        for (const [p, i] of L) {
          if ((videno[p.k] || 0) >= 14) continue;
          videno[p.k] = (videno[p.k] || 0) + 1;
          Object.assign(G.me, { px: p.x, pz: p.z, x: Math.floor(p.x), z: Math.floor(p.z) });
          G.occ = () => 'nikdo';
          S.nrg = 60;
          S.warm = 60;
          S.inv = [];
          const kde = `${id} ${b.id} ${f} ${p.k}`,
            d = delatUvnitr(G, p),
            jen = !!UVNITR[p.k].verejne && obytny(b);
          over(!!d === !jen, `${kde}: ${d ? 'nabízí se, i když patří někomu' : 'nejde použít'}`);
          if (!d) continue;
          const n = vPokoji(G).find(q => q.p.k === p.k);
          over(!!n || d.kdy?.(G, p) === false, `${kde}: stojím u toho a nic se nenabízí`);
          over((VENKU_D[p.k] || VENKU_D.sachy).cs === d.cs || !!UVNITR[p.k].zasoba, `${kde}: venku se to jmenuje jinak`);
          // doma hraje jen hra
          G.isHome = () => true;
          over(
            vPokoji(G).every(q => UVNITR[q.p.k].hra),
            `${kde}: doma se nabízí i to, co doma není`
          );
          G.isHome = () => false;
          if (!UVNITR[p.k].zasoba) continue;
          // zásoba: komu patří, jednou, a pak je prázdná i na pohled
          G.occ = () => 'lide';
          const cizi = ciziVec(G, p);
          over(/cizí/.test(delatUvnitr(G, p)!.cs) === cizi, `${kde}: ${cizi ? 'neříká, že je to cizí' : 'tvrdí, že je to cizí'}`);
          G.occ = () => 'nikdo';
          G.lock = false;
          await pouzijUvnitr(G, i);
          over(S.inv.length > 0, `${kde}: nic z toho nebylo (${zpravy.slice(-1)[0]})`);
          S.t += 1440 * 60;
          over(!vPokoji(G).some(q => q.i === i), `${kde}: po dvou měsících je zásoba zpátky`);
          const F2: any = new Floor(b, 0, f, S.seed, { own: new Set(), fixed: {}, gone: G.c.gone, kraj: MESTO[id].kraj } as any),
            p2 = F2.puts.find((q: any) => q.k === p.k && Math.abs(q.x - p.x) < 0.3 && Math.abs(q.z - p.z) < 0.3);
          over(p2?.txt === 'dno', `${kde}: vybráno, a vypadá to plné`);
        }
      }
  }
  for (const k of ['stul_pingpong', 'kulecnik', 'lavicka', 'lavice_skolni', 'sudy_voda'])
    over(!!videno[k], `${k}: v pokojích není ani jeden, zkouška ho neviděla`);
}

/** Čím se jede a kdo to řídí. */
const CESTY: [string, any, string, string, boolean][] = [
  ['vlastní vlak', 'parni', 'vorkuta', 'pecora', true],
  ['ruční drezína', 'drezina', 'vorkuta', 'pecora', true],
  ['osobní vlak', 'spoj', 'vorkuta', 'pecora', false],
  ['expres', 'expres', 'moskva', 'omsk', false],
  ['vlastní loď', 'lod', 'murmansk', 'archangelsk', true],
  ['letadlo', 'an2', 'vorkuta', 'norilsk', true]
];
/** Co může udělat jen ten, kdo řídí nebo smí zastavit. */
const RIDIC =
  /Nezastavovat|Obeplout|Přespat|Rozbít žárovku|Jet dál|^Projet|Jít za hlasem|Vytáhnout|Proklouznout|Přirazit|Přeskočit|Zachytit ho|Svézt/;
function role() {
  for (const [cs, t, od, kam, ridi] of CESTY) {
    if (!AUT[t] || !MESTO[od] || !MESTO[kam]) {
      over(false, `${cs}: zkouška nezná ${t} ${od} ${kam}`);
      continue;
    }
    const { G } = nova(od, 171995),
      c: any = {
        auto: { t, st: 90, nak: [], up: [], kde: od },
        cs: '',
        ic: '',
        kam,
        den: 3,
        pres: [od, kam],
        useky: [[1, AUT[t].kudy === 'voda' ? 'more' : 'zem']]
      };
    for (const hod of [2, 14])
      for (const mes of [10, 100, 200]) {
        S.t = 1440 * mes + hod * 60;
        naCeste(c, undefined, undefined, od, 0.5);
        const k = kontext(G, 'cesta'),
          L = SIT.filter(
            s =>
              s.kde.includes('cesta') &&
              !s.jen &&
              (s.cim || ['pesky', 'silnice']).includes(k.cim as any) &&
              (!s.kraj || s.kraj.includes(k.kraj)) &&
              (!s.kdy || s.kdy(k))
          );
        naCeste(null);
        for (const s of L) if (!ridi) over(!s.o.some(o => RIDIC.test(o.cs)), `${cs}: cestující má v „${s.id}“ co dělat jen řidiči`);
        if (ridi && k.cim === 'koleje')
          over(
            L.some(s => s.id === 'j_stoji'),
            `${cs}: strojvedoucí nemá návěst`
          );
        if (!ridi) over(L.filter(s => /^t_/.test(s.id)).length >= 6, `${cs}: ve vagonu se nic neděje (${L.length})`);
      }
  }
  // na přívozu velí kapitán, na vlastní lodi hráč
  const ma = (id: string, k: any) => {
    const s = SIT.find(x => x.id === id)!;
    return !s.kdy || !!s.kdy(k);
  };
  for (const vuz of ['lod', 'uaz', ''])
    for (const T of [-15, 12])
      for (const noc of [false, true])
        for (const povrch of ['more', 'reka']) {
          const k: any = { vuz, cim: 'voda', T, noc, povrch, mraz: T < 0, kraj: 'dalny', radio: true, snih: false };
          for (const id of ['w_kry', 'w_rez', 'w_vor', 'w_lucerna', 'w_majak', 'j_boje', 'r_dalny2'])
            if (vuz !== 'lod') over(!ma(id, k), `přívoz: „${id}“ řeší cestující`);
          for (const id of ['w_bidla', 'w_kormidlo']) if (vuz === 'lod') over(!ma(id, k), `vlastní loď: „${id}“ mluví o kapitánovi`);
        }
  // letadlo: kam dosedne, záleží na podnebí, a vždycky je právě jedna možnost
  const TICHO = SIT.filter(s => s.id.startsWith('a_ticho'));
  for (const kraj of Object.keys(KRAJ))
    for (let T = -40; T <= 38; T += 3) {
      const L = TICHO.filter(s => s.kdy!({ T, kraj, cim: 'vzduch', vuz: 'an2' } as any)),
        t = L[0]?.o[0].no?.t || '';
      over(L.length === 1, `${kraj} ${T}°: motor ztichne ${L.length}×`);
      over(/zamrzl/.test(t) === T <= -8, `${kraj} ${T}°: „${t}“`);
      over(!/písek/.test(t) || ['asie', 'kazach'].includes(kraj), `${kraj} ${T}°: písek`);
    }
}

function stroje() {
  // co nemá motor, tomu nezakašle
  for (const a of AUTA) {
    if (NEKAZI_SE.has(a.id)) continue;
    const { G } = nova('vorkuta', 171995);
    for (let i = 0; i < 24; i++) {
      const t = porucha(G, { auto: { t: a.id, st: 50, nak: [], up: [] }, kam: 'inta' } as any).s.t as string;
      if (!a.pali) over(!/otor|kapot|Kouř|kotl|Lokomotiv/.test(t), `${a.cs}: „${t}“`);
      if (a.pali?.[0] === 'uhli') over(!/otor|kapot/.test(t), `${a.cs}: „${t}“`);
      if (a.pali?.[0] === 'maso') over(/Spřežení/.test(t), `${a.cs}: „${t}“`);
    }
  }
  // led: co půjde do vody, je vidět předem a je to pravda
  for (const L of [
    [],
    [['uhli', 1]],
    [['uhli', 40]],
    [
      ['uhli', 7],
      ['chleb', 3],
      ['prkna', 11]
    ]
  ] as [string, number][][]) {
    const { G } = nova('vorkuta', 171995),
      a: any = { t: 'zil', st: 80, nak: L.map(([i, n]) => kusy(i, n)), up: [] },
      o = ledPraskl(G, { auto: a, kam: 'inta' } as any).s.o,
      v = o.find((q: any) => q.p === 88),
      pred = a.nak.reduce((n: number, s: any) => n + s.n, 0);
    over(!!v, `led, ${L.length} druhů: volba za 88 % chybí`);
    over(!L.length === /Vyskočit/.test(v.cs), `led, ${L.length} druhů: „${v.cs}“`);
    v.ok.fce();
    const pryc = pred - a.nak.reduce((n: number, s: any) => n + s.n, 0);
    over(pryc === (parseInt((v.vp || '0').replace('−', '')) || 0), `led: slíbeno ${v.vp}, pod led šlo ${pryc}`);
  }
  // světla pod křídlem zůstanou tam, kde byla vidět
  {
    const { G } = nova('vorkuta', 171995);
    naCeste({ auto: { t: 'an2', st: 90, nak: [], up: [] }, cs: '', ic: '', kam: 'norilsk', den: 1 } as any, undefined, undefined, 'vorkuta', 0.4);
    const p = polohaTed()!,
      v = SIT.find(s => s.id === 'j_svetla')!.o.find(o => o.ok.svetla)!,
      r = ucin(G, v.ok, {}, 'cesta');
    naCeste(null);
    over(
      !!v && S.svetla?.length === 1 && Math.abs(S.svetla[0][0] - p[0]) + Math.abs(S.svetla[0][1] - p[1]) < 1e-6,
      `světla: na mapě ${JSON.stringify(S.svetla)}, vidět byla v ${p}`
    );
    over(
      r.pozn.some(x => /světla/.test(x)),
      'světla: hra neřekne, že jsou na mapě'
    );
  }
}

async function souboj() {
  // cena na věci = co se opravdu odečte
  for (const obvaz of [false, true]) {
    const B = boj(),
      { G, f, postav } = B;
    S.umi = obvaz ? ['lecObvaz'] : [];
    postav('lupic', 5);
    G.use = () => true;
    f.after = () => {};
    f.dopad = async () => {};
    G.me.head = [0, 0, 0];
    G.lvl.los = () => true;
    S.inv = Object.values(ITEMS)
      .filter(d => d.hod || ['obvaz', 'lekarnicka', 'zelenka', 'vodka', 'adrenalin', 'morfium', 'dlaha', 'prasky'].includes(d.id))
      .map(d => mk(d.id, 2));
    for (const s of [...rychle()]) {
      Object.assign(f, { my: true, busy: false, ap: 14, hazi: null, over: false });
      const slib = f.cenaVeci(s);
      f.item(s);
      if (it(s).hod) await f.hod(4, 3);
      const ubylo = 14 - f.ap + (s.i === 'adrenalin' ? ADRENALIN : 0);
      over(Math.abs(slib - ubylo) < 1e-6, `${s.i}${obvaz ? ' s Rychlým obvazem' : ''}: na věci ${slib}, ubylo ${ubylo}`);
    }
  }
  // komu vyletí zbraň z ruky, ten ji nemá ani na modelu, a leží u něj
  for (const id of ['maroder', 'lupic', 'vojak']) {
    const { f, postav } = boj();
    const u = postav(id, 4),
      look: any = { ...u.a.look, hand: 'samopal' };
    u.a = { look, setLook: (l: any) => Object.assign(look, l) };
    const pred = f.silaRany(u);
    f.vyraz(u);
    over(look.hand === null, `${id}: vyražená zbraň je pořád v ruce`);
    over(pred === 1 && f.silaRany(u) < 0.61, `${id}: rána beze zbraně ${f.silaRany(u)}`);
    over(korist({ c: S.cities.vorkuta, G: 0 } as any, u).some(s => s.i === 'samopal') || !it(mk('samopal', 1)), `${id}: vyražená zbraň se ztratila`);
  }
  // lampa: jen ta, která svítí a je na ni vidět; oheň ne
  {
    const { G, f } = boj(),
      L = (o: any) => ({ x: 6, z: 3, y: 2.3, color: 0xffb35a, int: 5, dist: 8, flicker: 0.05, on: true, ...o });
    f.my = true;
    G.me.x = 2;
    G.me.z = 3;
    for (const [cs, lamps, vid, jde] of [
      ['žádná', [], true, false],
      ['svítí', [L({})], true, true],
      ['zhaslá', [L({ int: 0 })], true, false],
      ['v jiném pokoji', [L({ on: false })], true, false],
      ['za zdí', [L({})], false, false],
      ['kamna', [L({ y: 0.6, flicker: 0.35, color: 0xff8436 })], true, false],
      ['televize', [L({ y: 0.95, flicker: 0.6, color: 0x8fc7ff })], true, false]
    ] as [string, any[], boolean, boolean][]) {
      G.floor = { y: 0, lamps };
      G.lvl.los = () => vid;
      f.dark = false;
      over(!!f.lampa() === jde, `lampa ${cs}: ${jde ? 'nejde sestřelit' : 'nabízí se'}`);
    }
    const ohen = L({ y: 0.6, flicker: 0.35, color: 0xff8436 }),
      sv = L({}),
      dal = L({ x: 15, on: false });
    G.floor = { y: 0, lamps: [ohen, sv, dal] };
    G.lvl.los = () => true;
    f.dark = false;
    f.zhasni(f.lampa());
    over(!sv.int && !dal.int && ohen.int === 5 && f.dark, `zkrat: lampa ${sv.int}, vedle ${dal.int}, oheň ${ohen.int}`);
    // tlačítko říká totéž
    S.umi = ['strLampa'];
    S.eq.zbran = Object.assign(mk('pistole', 1), { z: 6 });
    S.hold = 'zbran';
    for (const lamps of [[], [L({})]]) {
      G.floor = { y: 0, lamps };
      f.dark = false;
      f.ap = 9;
      const t = f.umi().find((q: any) => q.id === 'lampa');
      over(!!t && t.ok === !!lamps.length && /nesvítí/.test(t.t) === !lamps.length, `Zhasni, lamp ${lamps.length}: ${JSON.stringify(t)}`);
    }
  }
  // kyselina: řekne, kolik pancíře zbylo
  for (const arm of [0, 4, 9, 10, 22]) {
    const { G, f, postav, zapis } = boj(),
      u = postav('lupic', 4);
    u.foe = { ...u.foe, arm };
    f.harm = async () => {};
    G.lvl.los = () => true;
    f.my = true;
    const slib = poKyseline(u);
    await f.dopad(it(mk('kyselina', 1)), 4, 3, G.me);
    const t = zapis.find((x: string) => /Pancíř|Leptá/.test(x)) || '';
    over(u.foe.arm === slib && slib === Math.max(0, arm - 9), `kyselina na ${arm}: slíbeno ${slib}, zbylo ${u.foe.arm}`);
    over(/pryč/.test(t) === (arm > 0 && !slib) && (!slib || t.includes('zbývá ' + slib)), `kyselina na ${arm}: „${t}“`);
  }
}

async function hudba() {
  for (const [i, zvuk] of [
    ['deska', 'deska'],
    ['harmonika', 'harmonika'],
    ['kytara', 'kytara'],
    ['magnetofon', 'radio']
  ]) {
    const { G, zpravy } = nova('vorkuta', 171995);
    POSLOUCHEJ();
    Object.assign(G, { isHome: () => false, poSmrti: () => false, mode: 'volno', units: [] });
    G.me.play = () => {};
    S.inv = [kusy('deska', 3), ...['magnetofon', 'harmonika', 'kytara'].map(q => mk(q, 1))];
    G.floor = { f: 1, b: { id: 5, kind: 'panel' }, sec: 0, puts: [], rooms: [], room: () => undefined, lvl: { id: 'x' } };
    const ma = () => has(S.inv, 'deska');
    const pust = () =>
      pouzijVec(
        G,
        S.inv.find(s => s.i === i)!
      );
    pust();
    over(zvuky.includes(zvuk), `${i}: hraje ${zvuky.join(', ') || 'nic'}`);
    const n = ma();
    zvuky.length = 0;
    pust();
    over(!zvuky.includes(zvuk), `${i}: tuhle už znají, a stejně hraje`);
    over(ma() === n, `${i}: odmítnuto, a deska je pryč`);
    over(
      zpravy.some((t: string) => /už znají/.test(t)),
      `${i}: hra neřekla, proč nehraje`
    );
  }
}

function texty() {
  over(!/vrak/.test(STRANKY.find(s => s.id === 'ruce')!.t), 'Zlaté ruce slibují něco z vraku');
  over(/nábytk/.test(UCINEK.oprava.t) && /nábytk/.test(STRANKY.find(s => s.id === 'ruce')!.t), 'Zlaté ruce neříkají, z čeho vytěží víc');
  over(!/tři akce/.test(it(mk('adrenalin', 1)).hint || ''), 'adrenalin slibuje pořád tři akce');
  over(/svítící/.test(SCH.strLampa.t), 'Zhasni neříká, že chce svítící lampu');
  nova('vorkuta', 171995);
  S.inv = [kusy('kniha', 3), mk('samovar', 1), mk('hodinky', 1), mk('kytara', 1), kusy('chleb', 2)].filter(s => val(s) > 0);
  const kusu = (i: string, vic: boolean) => zbytky(mk(i, 1), vic).reduce((a, x) => a + x[1], 0),
    P = prikladSberu();
  over(P.length > 0, 'Bez ztráty kytičky: žádný příklad z batohu');
  for (const t of P) {
    const s = S.inv.find(q => t.startsWith(it(q).cs + ':'))!,
      [a, b] = [kusu(s.i, false), kusu(s.i, true)];
    over(b > a ? t.includes(`${a} → ${b}`) : t.includes('pořád ' + a), `příklad „${t}“, doopravdy ${a} a ${b}`);
  }
}

await pokoje();
role();
stroje();
await souboj();
await hudba();
texty();
konec();
