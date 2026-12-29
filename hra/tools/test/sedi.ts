// Co hra předem řekne, to potom sedí: trasy aut, rozvržení boje, plížení a podzemí. Každé pravidlo i s druhou stranou.
import { auto, boj, druhe, konec, nacti, nova, osoba, over, pocet, presun, text } from './svet';
import { KRAJ } from '../../src/data/kraje';
import { mestaP } from '../../src/data/podzemi';
import { TRIK, ZARE } from '../../src/data/boj';
import { TUNELY } from '../../src/data/moskva-metro';
import { ukolySmeru } from '../../src/game/smery';
import * as O from '../../src/game/obchod';
import * as T from '../../src/game/trasy';
import * as D from '../../src/game/doprava';
import * as MM from '../../src/game/moskva-metro';
import * as P from '../../src/game/podzemi';
import { klicTrati } from '../../src/game/koleje';
import { skladV } from '../../src/game/dvory';
import { IX, LO, M } from '../../src/game/svaz';
import { Fight } from '../../src/game/combat';
import { zeTmy, zautoc } from '../../src/game/plizeni';
import { napadni } from '../../src/game/misto';
import { srovnejPany } from '../../src/game/moc';
import { fStanice, fTunelu } from '../../src/world/moskva-metro';
import { Floor } from '../../src/world/interior';
import { R } from '../../src/core/rng';
import { S, dayN, it, kusy, mk } from '../../src/core/state';

const bez = () => {},
  dozni = async () => {
    for (let i = 0; i < 30; i++) await Promise.resolve();
  };

// ═════════ trasy: odhad je to, co se pak stane ═════════
const nakup = { tdo: true } as any,
  zeSkladu = { sklad: true, tdo: true } as any,
  E = () => O.svaz(),
  zasoba = (m: string, z: string) => E().s[IX[m] * M + O.ZBI[z]];
const trasa = (rub: number, sklad: any[] = []) => {
  const { G } = nova('vorkuta', 171995);
  druhe('inta');
  Object.assign(S, { trate: [klicTrati('vorkuta', 'inta')], rub, store: sklad, lvl: 6, dif: 1, auta: [auto('uaz')] });
  O.zapisCeny('inta');
  return { G, a: S.auta[0] };
};
const rano = () => ((S.t += 1440), O.denSvazu(null as any, []));
const jeden = (G: any) => {
  const N: string[] = [];
  T.denTras(G, N);
  return N;
};
{
  // dvě auta nevyberou z trhu víc, než na něm je
  for (const n of [1, 2, 4, 7]) {
    const { G, a } = trasa(90000);
    for (let i = 0; i < n; i++) {
      const b = i ? auto('uaz', 'v' + i) : a;
      if (i) S.auta.push(b);
      over(T.zalozTrasu(G, b, 'vorkuta', 'inta', 'obili', '', 0, nakup) === 'ok', `trasa ${i} nejde založit`);
    }
    rano();
    const e = E(),
      k = O.ZBI.obili,
      pred = zasoba('vorkuta', 'obili'),
      puv = e.zmena.bind(e);
    let ubylo = 0,
      pod = 0;
    e.zmena = (m: number, q: number, x: number) => {
      puv(m, q, x);
      if (m === IX.vorkuta && q === k && x < 0) ((ubylo -= x), (pod += +(e.s[IX.vorkuta * M + k] < 0)));
    };
    jeden(G);
    const vezou =
      T.trasy().reduce((s, t) => s + (t.nak || []).reduce((q: number, x: any) => q + x[1], 0), 0) +
      pocet(skladV('inta'), O.ZB.obili.i) * O.objem(O.ZB.obili.i);
    over(ubylo <= pred + 0.01 && !pod, `${n} aut odvezlo ${ubylo} z ${pred}`);
    over(vezou <= ubylo + 1.01, `${n} aut veze ${vezou}, z trhu ubylo ${ubylo}`);
    over(zasoba('vorkuta', 'obili') > 0, `${n} aut: trh zůstal prázdný`);
  }
  over(LO > 0 && LO < 1, 'zásoba, která městu zůstane');
}
for (const rub of [0, 5000]) {
  // bez peněz na palivo se nikam nejede, a odhad to ví
  const { G, a } = trasa(rub, [kusy('talony', 126), kusy('ocel', 90)]),
    o = T.odhad(G, a, 'vorkuta', 'inta', 'kov', '', 0, zeSkladu);
  T.zalozTrasu(G, a, 'vorkuta', 'inta', 'kov', '', 0, zeSkladu);
  for (let d = 0; d < 14; d++) (rano(), jeden(G));
  const vCili = pocet(skladV('inta'), 'ocel');
  over(!!o.tam.length === !!rub, `s ${rub} ₽ odhad nakládá ${text(o.tam)}`);
  over(!!o.kusu === !!rub && !!vCili === !!rub, `s ${rub} ₽ odhad slibuje ${o.kusu}, za 14 dní dojelo ${vCili}`);
}
{
  // plný sklad v cíli: co tam už veze jiné auto, odsud i odjinud, s tím odhad počítá
  const V = [0, 1, 2].map(jiny => {
    const { G, a } = trasa(20000);
    if (jiny) {
      const b = auto('uaz', 'stary');
      S.auta.push(b);
      S.store = [kusy('ryba', 120)];
      over(T.zalozTrasu(G, b, 'vorkuta', 'inta', 'ryby', '', 0, nakup) === 'ok', 'první trasa nejde založit');
      const t = T.trasy()[0];
      // je v půlce cesty a naloží mu celý sklad v cíli
      Object.assign(t, { p: 0.5, smer: 1, jede: 1, nak: [['ryby', Math.round(120 * O.objem('ryba')), 300, [kusy('ryba', 120)]]] });
      S.store = [];
      if (jiny === 2) t.a = 'pecora';
    }
    const o = T.odhad(G, a, 'vorkuta', 'inta', 'ryby', '', 0, nakup).kusu;
    let vezl = 0;
    if (jiny === 1) {
      T.zalozTrasu(G, a, 'vorkuta', 'inta', 'ryby', '', 0, nakup);
      const pred = pocet(skladV('inta'), 'ryba') + pocet(T.trasy()[0].nak?.[0]?.[3], 'ryba');
      for (let d = 0; d < 7; d++) (rano(), jeden(G));
      vezl = pocet(skladV('inta'), 'ryba') - pred;
      over(!!o === vezl > 0, `za plným autem odhad slibuje ${o}, dojelo ${vezl}`);
    }
    return o;
  });
  over(V[0] > 0 && V[1] < V[0] && V[2] < V[0], `odhad: volno ${V[0]}, za autem odsud ${V[1]}, za autem odjinud ${V[2]}`);
}
for (const teren of [false, true]) {
  // zkratka přes terén: stejné kilometry v plánu, v detailu i ve splněném úkolu
  const { G, a } = trasa(20000);
  S.dov.riz = 100;
  if (teren) S.umi.push('rizTeren');
  const j = T.jizda(G, a, 'vorkuta', 'moskva');
  T.zalozTrasu(G, a, 'vorkuta', 'moskva', '*', '*', 0, {} as any);
  const t = T.trasy()[0],
    q = ukolySmeru().find(([, v]) => v.id === 'dalka')?.[1];
  over(t && Math.abs(T.trasaKm(t) - j.km) <= 1, `terén ${teren}: plán ${j.km} km, detail ${t && T.trasaKm(t)}`);
  over(!q || Math.abs(q.have() - j.km) <= 1, `terén ${teren}: úkol uznal ${q?.have()} z ${j.km}`);
  over(D.planCesty(G, 'moskva', a, 'vorkuta').km === j.km, `terén ${teren}: mapa říká jiné kilometry`);
}
for (const rub of [0, 20000]) {
  // velení se učí z cest, ne ze stání bez paliva
  const { G, a } = trasa(rub, [kusy('ocel', 90)]),
    q = osoba(G, 1, { job: 'ridic' });
  G.c.crew = [q];
  T.zalozTrasu(G, a, 'vorkuta', 'inta', 'kov', '', 0, zeSkladu, q);
  const pred = S.dov.vel;
  for (let d = 0; d < 6; d++) (rano(), jeden(G));
  over(S.dov.vel > pred === !!rub, `s ${rub} ₽ velení ${pred} → ${S.dov.vel}`);
}

// ═════════ boj ═════════
const Z = (i: string, n = 1) => ({ ...mk(i, 1), ...(n ? { z: n } : {}) }) as any,
  /** scéna s opravdovou mřížkou dosahu */ scena = (zbran: any = null) => {
    const q = boj();
    delete q.f.calc;
    q.f.my = true;
    S.eq = zbran ? { zbran } : ({} as any);
    q.f.after = q.f.uklouz = bez;
    Object.assign(q.G, { guards: [] });
    q.G.me.goto = ([p]: any) => ([q.G.me.x, q.G.me.z] = p);
    Object.assign(q.G.e, { lamps: [], outdoor: () => {} });
    return q;
  };
{
  // kosa: dosáhne dál, tak k němu nechodí až na dotek, a co slíbí nápověda, to se stane
  for (const ap of [5, 6, 7.4, 9])
    for (const [dx, dz] of [
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [5, 0],
      [7, 0],
      [2, 2],
      [3, 1],
      [3, 2],
      [4, 3],
      [5, 2]
    ]) {
      const { f, postav, G } = scena(Z('kosa', 0)),
        u = postav('lupic', 2 + dx, 3 + dz);
      f.ap = ap;
      f.calc();
      const slib = f.coKlik(u),
        stihne = f.stihne(u),
        // jde to vůbec? Stačí jediné místo, odkud dosáhne a na ránu ještě zbude
        jde = [...f.reach].some(([k, c]: any) => {
          const [x, z] = k.split(',').map(Number);
          return ap - c >= f.cost() && Math.hypot(u.x - x, u.z - z) <= it(S.eq.zbran!).rng! + 0.6 && G.lvl.los([x, z], [u.x, u.z]);
        }),
        kde = `kosa na ${dx}/${dz} s ${ap} akcemi`;
      let rana = 0;
      f.chance = ((puv: any) => (q: any) => (puv.call(f, q) ? 100 : 0))(Fight.prototype.chance);
      f.zasah = f.after = bez;
      // úder poznáme podle toho, že hra začne čekat, až dozní
      Object.defineProperty(f, 'dozniva', { get: () => false, set: v => v && rana++, configurable: true });
      await f.attack(u);
      const ma = !/nezbudou|Nedostaneš/.test(slib);
      over(ma === jde && !!rana === jde && stihne === jde, `${kde}: jde to ${jde}, „${slib}“, rány ${rana}, stihne ${stihne}`);
    }
}
{
  // dýka: jistá rána jen zezadu
  for (const [ry, zezadu] of [
    [Math.PI / 2, true],
    [-Math.PI / 2, false]
  ] as const) {
    const { f, postav } = scena({ ...Z('nuz', 0), jm: 'dyka' }),
      u = postav('lupic', 3);
    u.ry = u.tr = ry;
    f.zaloha = true;
    const [lo] = f.odhad(u);
    over(lo >= u.hp === zezadu, `dýka ${zezadu ? 'zezadu' : 'zepředu'}: odhad ${lo} z ${u.hp}`);
    over(f.podriznout(u, 'dyka') === zezadu, `dýka ${zezadu ? 'zezadu' : 'zepředu'} rozhoduje jinak`);
  }
}
{
  // kdo do rvačky nepatří, na toho se neútočí a nic to nestojí
  const { f, postav, G } = scena(),
    u = postav('lupic', 5);
  f.foes = [];
  over(f.mimo(u) && /neplete/.test(f.coKlik(u)), 'mimo boj: ' + f.coKlik(u));
  f.foes = [u];
  f.calc();
  over(!f.mimo(u) && !/neplete/.test(f.coKlik(u)), 'v boji: ' + f.coKlik(u));
  u.st = 'mrtvy';
  over(!f.mimo(u), 'mrtvý se bere jako přihlížející');
  void G;
}
for (const d of [2, 5, 7, 8, 10]) {
  // záblesk oslní přesně ty, co stojí v nakresleném kruhu
  for (const dz of [0, 3]) {
    const { f, postav, G, parta } = scena(),
      u = postav('hlasatel', 2 + d, 3 + dz),
      m = parta(3, 3);
    G.e.flash = 0;
    over(TRIK.hlasatel === 'zare', 'kdo září');
    await f.zazari(u);
    const jeV = (c: any) => Math.hypot(u.x - c.x, u.z - c.z) <= ZARE;
    over(!!G.me.fx.oslepen === jeV(G.me), `záblesk na ${d}: hráč oslepen ${G.me.fx.oslepen}`);
    over(!!m.fx.oslepen === jeV(m), `záblesk na ${d}: parťák oslepen ${m.fx.oslepen}`);
  }
}
for (const cls of ['hornik', 'kuchar', 'doktorka']) {
  // kdo udeřil schopností, ten udeřil naposled; kdo se jen ošetřil, ten ne
  const { f, postav, parta } = scena();
  S.cls = cls as any;
  const m = parta(2, 5);
  postav('lupic', 3);
  f.ap = 12;
  f.calc();
  f.bil = m;
  f.harm = f.fx = f.refresh = bez;
  await f.skill();
  over((f.bil === f.G.me) === (cls !== 'doktorka'), `${cls}: naposled udeřil ${f.bil === f.G.me ? 'hráč' : 'parťák'}`);
}
{
  // přes kouř střílí parťák stejně špatně jako hráč
  const V = [false, true].map(async kour => {
    let trefil = 0;
    for (let i = 0; i < 60; i++) {
      const { f, postav, parta } = scena(),
        m = parta(3, 3);
      m.crew.eq = { zbran: Z('sks', 9) };
      postav('lupic', 9);
      f.ef.vKouri = () => kour;
      f.harm = () => trefil++;
      await f.mateTurn(m);
    }
    return trefil;
  });
  const [cisto, dym] = [await V[0], await V[1]];
  over(cisto > dym * 1.5 && cisto > 20, `parťák: bez kouře ${cisto} zásahů ze 60, v kouři ${dym}`);
}
for (const spi of [false, true]) {
  // překvapení končí, jakmile se někdo z nich probere
  const { f, postav } = scena(),
    u = postav('lupic', 6);
  if (spi) u.fx.omracen = 3;
  f.zaloha = true;
  f.foeTurn = bez;
  f.start = f.kolo = bez;
  await f.enemies();
  over(f.zaloha === spi, `po jejich tahu (omráčený ${spi}) o hráči ${f.zaloha ? 'nevědí' : 'vědí'}`);
}
for (const zed of [false, true]) {
  // ze schodů se utíká, když se na ně dá stoupnout
  const { f, G } = scena();
  G.floor = { up: { at: [G.me.x + 1, G.me.z + 1] } };
  if (zed) G.lvl.step = () => false;
  over(f.canFlee() === (zed ? null : 'nahoru'), `schody ${zed ? 'za zdí' : 'vedle'}: ${f.canFlee()}`);
  G.floor.up.at = [G.me.x, G.me.z];
  over(f.canFlee() === 'nahoru', 'na schodech nejde utéct');
}

// ═════════ kdo začal a kdo koho překvapil ═════════
const zacni = (first: boolean, vedi: boolean, pliz: boolean, veteran: boolean) => {
  const { G, postav } = boj();
  postav('lupic', 6);
  S.umi = [];
  S.cls = 'hornik' as any;
  if (veteran) (S as any).povolani = 'veteran';
  Object.assign(G, { plizi: pliz, druzi: [], naDosah: () => true, klidny: () => false, look2: bez });
  G.me.pliz = pliz;
  const start = Fight.prototype.start;
  (Fight.prototype as any).start = bez;
  const f = new Fight(G, first, G.units[0], vedi);
  Fight.prototype.start = start;
  return f;
};
for (const pliz of [false, true])
  for (const vedi of [false, true]) {
    const f = zacni(true, vedi, pliz, false);
    over(f.zacal && f.zaloha === !vedi && f.zeTmy === (!vedi && pliz), `začíná hráč, vědí ${vedi}, plíží se ${pliz}: ${f.zaloha}/${f.zeTmy}`);
    const g = zacni(false, vedi, pliz, false);
    over(!g.zaloha && !g.zeTmy, `začínají oni, plíží se ${pliz}: překvapení ${g.zaloha}/${g.zeTmy}`);
  }

// ═════════ potichu ═════════
const potme = (zbran: any, kind = 'clovek', angry = false) => {
  const { G, postav } = boj(),
    u = postav('lupic', 6);
  u.a = { look: { kind } };
  u.angry = angry;
  u.ry = Math.PI / 2;
  Object.assign(G, { mode: 'volno', lock: false, plizi: true, F: null, occu: () => false, floor: null, naDosah: () => true });
  G.me.pliz = true;
  S.eq = zbran ? { zbran } : ({} as any);
  const D: string[] = [];
  G.fight = (_: boolean, q: any) => (D.push('boj ' + (q === u)), (G.mode = 'boj'));
  G.calm = (n: number) => D.push('klid ' + n);
  G.act = (p: any, _: any, f: any) => (D.push('jde'), (G.me.x = p[0]), (G.me.z = p[1]), f());
  G.ui.busy = async () => (D.push('omračuje'), false);
  return { G, u, D };
};
for (const zbran of [null, Z('sks', 5)]) {
  const A = potme(zbran);
  zeTmy(A.G, A.u);
  await dozni();
  over(!A.D.some(x => x.startsWith('boj')), `potichu (${zbran?.i}): ${A.D}`);
  const B = potme(zbran);
  zeTmy(B.G, B.u, true);
  over(B.D.includes('boj true'), `rovnou (${zbran?.i}): ${B.D}`);
}
for (const [kind, angry, trest] of [
  ['najemnik', false, true],
  ['najemnik', true, false],
  ['clovek', false, false]
] as const)
  for (const jak of ['zpříma', 'potmě']) {
    const { G, u, D } = potme(Z('sks', 5), kind, angry);
    if (jak === 'zpříma') zautoc(G, u);
    else zeTmy(G, u, true);
    over(D.includes('klid -20') === trest, `${kind}, rozzlobený ${angry}, ${jak}: ${D}`);
  }
{
  // na dálku se napřed doběhne, a boj začne s tím, na koho hráč klikl
  const { G, u, D } = potme(null);
  G.me.pliz = G.plizi = false;
  let blizko = false;
  G.naDosah = () => blizko;
  G.act = (_: any, __: any, f: any) => (D.push('jde'), (blizko = true), f());
  napadni(G, u);
  await dozni();
  over(D[0] !== 'boj true' || blizko, `zdálky hned boj: ${D}`);
}

// ═════════ pod zemí ═════════
{
  // kdo padl, ten nezmění, kdo je tu s ním: ani po načtení, ani po opravě
  for (const m of mestaP().slice(0, 14)) {
    const { G } = nova('vorkuta', 4242);
    presun(G, m);
    const c = S.cities[S.city];
    G.c = c;
    G.load();
    const pz = c.pz;
    if (!pz) continue;
    const b = G.city.blds[pz.b],
      k = [pz.b, pz.sec, -2, 1].join('/');
    G.foe = (kdo: string, uid: string, p: number[], L: any[], y: number) => {
      const u = { id: uid, foe: { id: kdo }, x: p[0], z: p[1], y, side: 'zly', st: 'bloudi', dispose: bez };
      L.push(u);
      return u;
    };
    G.npc = bez;
    const kdo = () => {
      const F = (G.floor = new Floor(b, pz.sec, -2, c.seed, { own: new Set(), fixed: {}, kraj: c.kraj, pz } as any));
      G.lvl = F.lvl;
      G.units = [];
      P.vstupPodz(G, F);
      P.obsadPodz(G, F, k);
      return G.units.filter((u: any) => u.foe).map((u: any) => u.id + ' ' + u.foe.id) as string[];
    };
    const cele = kdo();
    for (const x of cele.slice(0, 6)) {
      const id = x.split(' ')[0];
      c.dead[id] = 1;
      const po = kdo();
      over(text(po) === text(cele.filter(y => y !== x)), `${m}: bez ${id} jsou dole ${text(po)}`);
      delete c.dead[id];
    }
    P.opustPodz();
  }
}
{
  // metro: ředitelův konec se dopoví i po načtení, jen jednou, a počítá se jako pán kraje
  const { G } = nova('vorkuta', 4242);
  druhe('inta');
  S.cities.vorkuta.lidi = 5;
  presun(G, 'moskva');
  G.load();
  const vchod = G.city.blds.find((b: any) => b.stanic != null);
  G.foe = () => ({});
  G.npc = () => ({});
  over(!!vchod, 'v Moskvě není metro');
  // padl v boji, ale hra se zavřela, než dobojovali ostatní
  Object.assign((S.moc ||= {} as any), { sef: { moskva: dayN() } });
  S.stats.pani = 1;
  const F = {
    b: vchod,
    f: fStanice(7),
    sec: 0,
    y: 0,
    lvl: { boxes: [{ id: 'pytel|x|?0|Ředitel' }, { id: 'skrin' }], ox: 0, oz: 0, free: () => true, los: () => true }
  } as any;
  const d0 = S.mos?.dole || 0;
  for (let i = 0; i < 3; i++) {
    G.floor = F;
    try {
      MM.vstupMetro(G, F);
    } catch {
      // bez obrazu se stanice nedostaví; pravidla proběhla dřív
    }
  }
  over(S.mos?.byl.povoleno, 'po načtení se nahoru nesmí');
  over((S.stats.pani || 0) === 1, `poražených pánů ${S.stats.pani}`);
  over((S.mos?.dole || 0) - (d0 || 0) <= 12.01, `důvěra se připsala víckrát: ${d0} → ${S.mos?.dole}`);
  over(F.lvl.boxes.length === 1 && F.lvl.boxes[0].id.startsWith('pytel|'), 'k prohledání zůstalo ' + text(F.lvl.boxes));
  over(P.vMetru(F) && !P.vMetru({ ...F, f: 0 }) && !P.vMetru({ b: {}, f: -1 } as any), 'co je metro');
  S.stats.pani = 0;
  srovnejPany(G);
  over(S.stats.pani === 1, 'stará pozice pána nedopočítala');
  void [fTunelu, TUNELY, KRAJ, nacti, R];
}
konec();
