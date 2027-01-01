// Vyzkouší naživo zbytek: problémy měst třemi cestami, věci na ulici, použití každé věci, drobnosti, nový domov, směnky, mstu a zajatce.
import { POV } from '../../src/data/postava';
import { jeZena } from '../../src/data/jmena';
import { Floor } from '../../src/world/interior';
import { G as G0, ui as ui0, spi, nemackej } from './robot';
import { S, add, mk, maxHp, dayN } from '../../src/core/state';
import { SPD } from '../../src/game/units';
import { ITEMS } from '../../src/data/items';
import { PROBLEMY } from '../../src/data/problemy';
import { CITIES } from '../../src/data/cities';
import { KRAJE_SVAZU as KRAJE } from '../../src/data/kraje';
import * as MOC from '../../src/game/moc';
import { VENKU_D, pouzijVenku } from '../../src/game/venku';
import { prestup, nove } from '../../src/game/cestuj';
import { dluznik } from '../../src/game/dluznik';
import { zajmi, denUmeni } from '../../src/game/umeni';
import { navezRaketu, odpal, ukazRaketu } from '../../src/game/raketa';
import { zrada } from '../../src/game/pravidla';
import { moznosti, odpovez } from '../../src/game/rozhovor';
import { novyClovek, dejPrani, nesplnitelne } from '../../src/game/lide';
import { kdeZije, svolaniObchodnici } from '../../src/game/ulice';
import { DRUH } from '../../src/data/nepratele';
import { zClovek } from '../../src/game/people';
import { R, rng } from '../../src/core/rng';
import { bytyPatra, hloubka, obytny, jeDum, patro } from '../../src/world/domy';
import { PROPS } from '../../src/world/props';
import { domov, jeDomov, jeOsada, maDomov, postav } from '../../src/game/svet';
import { denDoma } from '../../src/game/domov';
import { druzinaPryc, druzinaSem, hojeni, lezi, osetri } from '../../src/game/parta';
import { okoli } from '../../src/data/mista';
import { Yard } from '../../src/game/yard';
import { SMERY, UKOLY, smerCile } from '../../src/data/smery';
import { hl } from '../../src/game/hlasy';
import { stehovani, trateZeStartu } from './zive-cesta';
import { hodnost, jdiSmerem, nazev, titul, vyhoda, zkusHodnosti } from '../../src/game/smery';

const G = G0 as any,
  ui = ui0 as any,
  w = window as any,
  VADA = /undefined|NaN|\[object|\{|\}|null|Infinity/;
const Z = { udelano: {} as Record<string, number>, vady: [] as string[], pozn: [] as string[] };
w.Zz = Z;
const ano = (k: string) => (Z.udelano[k] = (Z.udelano[k] || 0) + 1),
  vada = (t: string) => Z.vady.push(t.slice(0, 340));
/** Zpět do klidu: žádné okno, žádný boj, plné zdraví. */
/** Při zkoušce hráč neumře: souboje běží doopravdy a smrt by na dvě vteřiny zastavila všechno ostatní. */
function nesmrtelny() {
  const puvodni = G.hurt.bind(G);
  G.hurt = (n: number, soft?: boolean) => puvodni(Math.min(n, Math.max(0, S.hp - 1)), soft);
}
async function klid() {
  if (G.F) G.F.end('zkouška', true);
  await spi(3);
  for (let j = 0; j < 8 && ui.cur; j++) {
    ui.close();
    await spi(0);
  }
  document.querySelectorAll('.pri').forEach(q => q.remove());
  G.poVyhre = undefined;
  G.lock = false;
  G.mode = 'volno';
  S.hp = maxHp();
  S.food = S.water = S.warm = S.nrg = 80;
  S.rad = 0;
}
async function venku() {
  await klid();
  if (!G.floor) return;
  G.exit();
  for (let i = 0; i < 400 && (G.floor || G.lock); i++) {
    G.update(0.03);
    await spi(2);
  }
  await klid();
}
async function jdi(id: string) {
  await klid();
  prestup(G, id, 0);
  await spi(5);
  await klid();
}
/** Napsané zprávy od posledního dotazu: v žádné nesmí být díra. */
let hlasky: string[] = [];
function poslouchej() {
  for (const f of ['toast', 'banner', 'float']) {
    const p = ui[f].bind(ui);
    ui[f] = (...a: any[]) => {
      hlasky.push(a.filter(x => typeof x === 'string').join(' | '));
      return p(...a);
    };
  }
}
function zpravy(kdo: string) {
  for (const h of hlasky) if (VADA.test(h)) vada(`${kdo} ZPRÁVA ${h}`);
  const n = hlasky.length;
  hlasky = [];
  return n;
}
const pokus = async (kdo: string, f: () => any) => {
  try {
    return await f();
  } catch (e: any) {
    vada(`${kdo} SPADLO ${String(e?.stack || e)}`);
  }
};

/** Do skladu; výstroj po kusech, protože každý kus má svůj stav. */
const dej = (i: string, n: number) => {
  if (!ITEMS[i].slot) return void add(S.store, mk(i, n));
  for (let j = 0; j < n; j++) add(S.store, mk(i, 1));
};

// ——— problémy měst ———
async function problemy() {
  for (const P of PROBLEMY) {
    const kr = P.kr?.[0],
      m =
        CITIES.find(c => (!kr || c.kraj === kr) && (!P.tag || P.tag.some(t => c.tags.includes(t as any))) && c.pop >= 2) ||
        CITIES.find(c => c.id === 'moskva')!;
    if (S.city !== m.id) await jdi(m.id);
    for (const jak of ['sila', 'obchod', 'tech', 'nezdar'] as const) {
      await klid();
      const s = MOC.mocS(),
        p: any = { id: P.id, m: m.id, do: dayN() + 5, k: 1 };
      s.prob = [p];
      S.svit![m.id] = 1;
      S.rub = 90000;
      for (const [i, n] of [...P.tech[1], ...(Array.isArray(P.obchod[1]) ? P.obchod[1] : [])]) dej(i, n * 3);
      S.dov[P.tech[2]] = jak === 'nezdar' ? 0 : 100;
      const r = MOC.reseni(p);
      if (r.obchod.ne || r.tech.ne) vada(`problém ${P.id} nejde: ${r.obchod.ne || r.tech.ne}`);
      if (jak === 'sila') {
        // na vytíženém stroji chvíli trvá, než zmizí zámek po příjezdu
        for (let i = 0; i < 60 && !document.querySelector('.mct'); i++) {
          if (!ui.cur) ui.cmd('moc');
          await spi(i ? 25 : 2);
        }
        const t = (document.querySelector('.mct') as HTMLElement)?.innerText || '';
        if (!t)
          vada(`problém ${P.id} OKNO NENÍ (${ui.cur}, ${G.mode}${G.lock ? ', zámek' : ''}, ${document.querySelector('#wn .w')?.className || 'nic'})`);
        if (VADA.test(t)) vada(`problém ${P.id} OKNO ${t.match(VADA)![0]}`);
        const k = document.querySelector<HTMLElement>('.mcq');
        if (k && k.scrollWidth > k.clientWidth + 2) vada(`problém ${P.id} PŘETÉKÁ`);
        ui.close();
        await klid();
        await venku();
        let hotovo = false;
        G.poVyhre = () => (MOC.vyreseno(G, p, 'sila'), (hotovo = true));
        G.jump(r.sila.foe, Math.min(8, r.sila.n), true);
        for (let i = 0; i < 100 && G.mode !== 'boj'; i++) await spi(5);
        if (G.mode !== 'boj') vada(`problém ${P.id} BOJ NEZAČAL ${r.sila.foe}`);
        else {
          // soupeři padnou
          for (const u of G.units.filter((u: any) => u.side === 'zly')) {
            u.hp = 0;
            u.st = 'mrtvy';
          }
          G.F.end('Vyhráls', true);
          for (let q = 0; q < 60 && !hotovo; q++) await spi(40);
          if (!hotovo) vada(`problém ${P.id} VÝHRA NIC NEUDĚLALA`);
        }
      } else if (jak === 'obchod') await pokus(`problém ${P.id} obchod`, () => MOC.zaplatProblem(G, p) || vada(`problém ${P.id} obchod nešel`));
      else
        for (let i = 0; i < (jak === 'nezdar' ? 40 : 60) && !p.jak; i++)
          await pokus(`problém ${P.id} tech`, () => (MOC.opravProblem(G, p), P.tech[1].forEach(([q, n]) => dej(q, n * 2))));
      zpravy('problém ' + P.id);
      ano('problém ' + jak);
    }
  }
  MOC.mocS().prob = [];
  S.store = S.store.slice(0, 40);
}
// ——— věci na ulici ———
async function ulice() {
  await jdi('moskva');
  for (const k of Object.keys(VENKU_D)) {
    await venku();
    if (!(PROPS as any)[k]) {
      vada('věc na ulici bez podoby: ' + k);
      continue;
    }
    for (let j = 0; j < 4; j++) {
      const p: any = { k, x: G.me.x + 2, z: G.me.z, ry: 0 };
      G.city.props.push(p);
      const i = G.city.props.length - 1;
      S.t = Math.floor(S.t / 1440) * 1440 + [600, 780, 1260, 420][j];
      S.rub = 500;
      await pokus('ulice ' + k, () => pouzijVenku(G, i));
      zpravy('ulice ' + k);
      G.city.props.pop();
      ano('ulice');
      for (let q = 0; q < 200 && (G.mode === 'boj' || G.lock); q++) {
        if (G.F) G.F.end('zkouška', true);
        await spi(3);
      }
      await klid();
    }
  }
}
// ——— každá věc v ruce ———
async function veci() {
  for (const kde of ['doma', 'venku']) {
    if (kde === 'venku') await venku();
    for (const i of Object.keys(ITEMS)) {
      await klid();
      S.hp = Math.round(maxHp() * 0.6);
      S.food = S.water = S.warm = S.nrg = 40;
      S.rad = 50;
      S.inv = [];
      const s = mk(i, 1);
      add(S.inv, s);
      const pred = JSON.stringify(S.inv),
        uc = JSON.stringify(S.uc);
      const v = await pokus(`použít ${i} ${kde}`, () => G.use(S.inv[0]));
      await spi(1);
      for (let q = 0; q < 700 && (G.lock || G.mode === 'boj'); q++) {
        if (G.F) G.F.end('zkouška', true);
        G.update(0.03);
        await spi(2);
      }
      if (G.lock) vada(`použít ${i} ${kde} ZÁMEK DRŽÍ`);
      if (v && !zpravy('použít ' + i) && JSON.stringify(S.inv) === pred && !ui.cur && JSON.stringify(S.uc) === uc)
        Z.pozn.push(`použít ${i} ${kde}: nic se nestalo`);
      hlasky = [];
      ano('věc ' + kde);
    }
  }
}
// ——— drobnosti ———
/** Příhoda nezavře otevřenou skříň: počká, až si hráč vezme, co našel. */
async function prihodaPocka() {
  const puvodni = ui.situace;
  let prisla = false;
  ui.situace = async () => void (prisla = true);
  ui.cur = 'loot';
  G.spust({ s: {}, k: {} }, 'ulice', 0);
  await cekej(900);
  if (prisla) vada('příhoda zavřela otevřenou skříň');
  ui.cur = '';
  await cekej(900);
  if (!prisla) vada('příhoda po zavření skříně nepřišla');
  ui.situace = puvodni;
  ano('příhoda počkala');
  await klid();
}
const cekej = (ms: number) => new Promise(r => setTimeout(r, ms));
async function drobnosti() {
  await venku();
  await prihodaPocka();
  for (const k of KRAJE) {
    const m = MOC.jeHlavni ? CITIES.find(c => c.kraj === k.id && MOC.jeHlavni(c.id))! : CITIES.find(c => c.kraj === k.id)!;
    await jdi(m.id);
    await venku();
    // auto u domu: neprojde se jím ani po přestavbě dvora, a když se staví na jeho místě, uhne
    const moje = S.auta;
    S.auta = [{ id: 'zk' + k.id, t: 'ziguli', kde: S.city, st: 80, nak: [], up: [] } as any];
    await pokus('auto ' + k.id, () => {
      const L = G.city.lvl,
        kde = () => [...G.vozy!.L.values()][0],
        xz = (i: number) => [i % L.w, Math.floor(i / L.w)] as [number, number];
      G.vozySem();
      if (!kde()) return void Z.pozn.push('auto nemá kde stát ' + k.id);
      for (let i = 0; i < 4 && kde(); i++) {
        const p = xz(kde().cs[i]);
        if (i) (G.yard.put('pec', ...p, 0), ano('na místě auta se staví'));
        else G.yard.index();
        G.solids();
        const s = kde();
        if (!s) Z.pozn.push('auto po přestavbě nemá kde stát ' + k.id);
        else if (s.cs.some(q => !L.solid[q])) vada('autem se dá projít ' + k.id);
        else if (s.cs.some(q => G.yard.zabrano(...xz(q)))) vada('auto stojí na strojích ' + k.id);
        ano('auto parkuje');
      }
    });
    S.auta = moje;
    G.vozySem();
    for (const [jm, f] of [
      ['noviny', () => G.noviny()],
      ['noviny', () => G.noviny()],
      ['kazeta', () => G.kazeta(mk('kazeta', 1))],
      ['dopis', () => G.dopis()],
      ['mapa', () => G.mapaKraje()],
      ['fotka', () => (add(S.inv, mk('film', 1)), G.vyfot())],
      ['ryby', () => G.ryby()],
      ['ryby', () => G.ryby()]
    ] as [string, () => any][]) {
      const v = await pokus(jm + ' ' + k.id, f);
      if (jm === 'dopis' && !v) Z.pozn.push('dopis bez adresy ' + k.id);
      zpravy(jm + ' ' + k.id);
      ano(jm);
      await klid();
    }
    // ráno po ránu: zprávy ze dvora a z kraje
    for (let i = 0; i < 3; i++) await pokus('ráno ' + k.id, () => G.newDay());
    zpravy('ráno ' + k.id);
    ano('ráno');
    await klid();
  }
}
// ——— osady ———
/** Zabydlí se v prvním bytě města, kde to jde: poprvé je to domov, dál už jen osady. */
/** Kolik políček hráč opravdu obejde: i šikmo a škvírami mezi stroji. */
const krokem = (L: any, od: [number, number]) => {
  const D = new Set<number>([L.i(...od)]),
    Q = [od];
  while (Q.length) {
    const [x, z] = Q.pop()!;
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++) {
        const X = x + i,
          Z = z + j;
        if ((!i && !j) || !L.in(X, Z) || D.has(L.i(X, Z)) || !L.free(X, Z) || !L.step(x, z, i, j, false)) continue;
        D.add(L.i(X, Z));
        Q.push([X, Z]);
      }
  }
  return D.size;
};
async function domaTady(): Promise<boolean> {
  await venku();
  for (const [i, n] of [
    ['zarovka', 90],
    ['prkna', 900],
    ['drat', 300],
    ['hrebiky', 300]
  ] as [string, number][])
    add(S.inv, mk(i, n));
  const B = G.city.blds.map((b: any, i: number) => ({ b, i })).filter((q: any) => obytny(q.b) || jeDum(q.b));
  for (const { b, i } of B.slice(0, 40)) {
    await pokus('domov ' + S.city, () => G.enterFloor(i, 0, b.floors > 1 ? 1 : 0, b.floors > 1 ? 'nahoru' : 'vchod'));
    await spi(3);
    if (!G.floor) continue;
    for (const f of G.floor.flats) {
      for (const u of G.units.filter((u: any) => u.side === 'zly' || (u.npc && !u.npc.hired))) G.units.splice(G.units.indexOf(u), 1);
      const F = G.floor;
      if (G.canSettle(F.b.id, F.sec, F.f, f.n) !== 'ok') continue;
      G.me.at(...(F.rooms.find((r: any) => r.flat === f.n)?.cells[0] || [G.me.x, G.me.z]));
      if (await pokus('domov ' + S.city, () => G.settle(f.n))) return true;
    }
  }
  return false;
}
async function domovy() {
  if (!domov()) return vada('osady: hráč nemá domov');
  const D = S.dom,
    doma = S.cities[D!];
  for (const k of KRAJE) {
    const m = CITIES.find(c => c.kraj === k.id && c.id !== S.city && !(S.cities[c.id]?.own || []).length && c.pop >= 2)!;
    await jdi(m.id);
    const parta0 = doma.crew.length + S.parta.length,
      lidi0 = doma.lidi || 0;
    if (!(await domaTady())) vada('osada v kraji ' + k.id + ' (' + m.id + ') nejde založit');
    else {
      ano('osada');
      if (!maDomov(G.c)) vada('osada ' + k.id + ' se nezapsala');
      if (!G.isHome()) vada('osada ' + k.id + ' není doma');
      if (S.dom !== D || !jeOsada(G.c) || !S.moc.osady[m.id]) vada('osada ' + k.id + ' nemá správce, nebo přebila domov');
      // dvůr u nového domova
      await pokus('dvůr ' + k.id, () => (G.yard.setZone(), G.yv?.refresh?.()));
      if (!G.yard.zone && !G.yard.z) Z.pozn.push('dvůr bez zóny ' + k.id);
      for (let i = 0; i < 2; i++) await pokus('den v osadě ' + k.id, () => G.newDay());
      if (G.raidAt() > 0) vada('osada ' + k.id + ' čeká nájezd');
      if (G.c.crew.length) vada('osada ' + k.id + ' má vlastní partu');
      if (doma.crew.length + S.parta.length < parta0) vada('osada ' + k.id + ' stála doma člověka z party');
      if ((doma.lidi || 0) < lidi0 - 3) vada('osada ' + k.id + ' vyhnala lidi z domova');
    }
    zpravy('osada ' + k.id);
    await klid();
  }
}
// ——— parta: raněný leží doma, uzdravený zase bojuje, ošetření pomáhá, kdo jde s hráčem, ten jí ———
async function parta() {
  await venku();
  // parta bydlí jen v hlavním domově
  if (!jeDomov(G.c) && domov()) await jdi(domov()!);
  if (!maDomov(G.c)) await domaTady();
  if (!maDomov(G.c)) return vada('parta: není kde bydlet');
  for (const i of ['obvaz', 'lekarnicka', 'brambory', 'suchary']) add(S.store, mk(i, 30));
  S.umi.push('lecVstan');
  S.parta = [];
  const q = G.novyCrew(null),
    d = G.novyCrew(null),
    c = G.c;
  Object.assign(q, { lvl: 4, ver: 60, mood: 1, rysy: [] });
  Object.assign(d, { lvl: 3, ver: 60, mood: 1, rysy: [], job: 'hleda' });
  S.parta.push(q);
  c.crew.push(d);
  // kdo se vyležel, je v boji znovu; kdo leží, ne
  const vBoji = async (zran: number | undefined, hp?: number) => {
    await venku();
    q.zran = zran;
    q.hp = hp;
    druzinaPryc(G);
    druzinaSem(G);
    const p = [
      [2, 0],
      [0, 2],
      [-2, 0],
      [0, -2],
      [3, 1],
      [-3, 1]
    ]
      .map(([a, b]) => [G.me.x + a, G.me.z + b])
      .find(([a, b]) => G.lvl.free(a, b) && !G.occu(a, b))!;
    const u = G.foe('lupic', 'zkp' + Math.random(), p, G.units, G.me.y, 'klid');
    u.vis = true;
    G.fight(true, u);
    return G.F;
  };
  let F = await vBoji(S.t - 60);
  if (!F) return vada('parta: boj nezačal');
  if (!F.mates.some((u: any) => u.crew === q)) vada('parta: uzdravený parťák nebojuje');
  else ano('uzdravený bojuje');
  // v boji ho jde ošetřit
  const m = F.mates.find((u: any) => u.crew === q);
  if (m) {
    m.hp = 5;
    m.at(
      ...([
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1]
      ]
        .map(([a, b]) => [G.me.x + a, G.me.z + b])
        .find(([a, b]) => G.lvl.free(a, b) && !G.occu(a, b)) || [m.x, m.z])
    );
    add(S.inv, mk('obvaz', 2));
    F.ap = 12;
    F.my = true;
    F.busy = false;
    if (!F.umi().some((t: any) => t.id === 'osetri' && t.ok)) vada('parta: v boji nejde ošetřit');
    else {
      await pokus('ošetření v boji', () => F.udelej('osetri'));
      if (m.hp <= 5) vada('parta: ošetření v boji nic nepřidalo');
      else ano('ošetřený v boji');
    }
    // a když padne, jde se domů vyležet
    F.mateZasah(m, 9999);
    F.end('zkouška', true);
    if (S.parta.includes(q) || !c.crew.includes(q)) vada('parta: padlý nešel domů');
    if (!lezi(q)) vada('parta: padlý neleží');
    if (G.druzi.some((u: any) => u.crew === q)) vada('parta: padlý dál stojí vedle hráče');
    ano('padlý jde domů');
  } else F.end('zkouška', true);
  await klid();
  // ležící leží v posteli, i když je poledne
  S.t = Math.floor(S.t / 1440) * 1440 + 12 * 60;
  q.zran = S.t + 4000;
  G.enterFloor(c.base.b, c.base.sec, c.base.floor, c.base.floor > 0 ? 'nahoru' : 'vchod');
  await spi(3);
  const l = G.units.find((u: any) => u.id === q.id);
  if (!l) vada('parta: raněný doma není');
  else if (!['spi', 'sit'].includes(l.cin)) vada('parta: raněný doma pobíhá');
  else ano('raněný doma ' + l.cin);
  // ošetření v posteli ukrátí ležení, ošetřovna taky, třetí stupeň zvedne do rána
  const z0 = q.zran!;
  if (!osetri(G, q) || (q.zran || 0) >= z0) vada('parta: ošetření ležícího nic nezkrátilo');
  else ano('ošetřený doma');
  for (const [st, dni] of [
    [0, 3],
    [2, 2],
    [3, 1]
  ]) {
    c.stations.lekar = st;
    q.zran = S.t + 2880;
    let n = 0;
    while (q.zran && n < 9) {
      S.t += 1440;
      denDoma(G, [], () => 0);
      n++;
    }
    if (n > dni) vada(`parta: s ošetřovnou ${st} leží ${n} dní místo ${dni}`);
    else ano('vyležel se');
  }
  // rány se zahojí i bez obvazu
  q.hp = 10;
  S.parta = [q];
  c.crew = c.crew.filter((x: any) => x !== q);
  druzinaPryc(G);
  hojeni(G, 8 * 60, true);
  if ((q.hp || 999) <= 20) vada('parta: spánek ránu nezahojil');
  else ano('spánek hojí');
  // doma jí ze skladu, jinde z batohu
  const jidel = (L: any[]) => L.filter(s => (ITEMS[s.i].food || 0) > 4).reduce((a, s) => a + s.n, 0);
  let a = jidel(S.store);
  denDoma(G, [], () => 0);
  if (jidel(S.store) !== a - 2) vada(`parta: doma snědli ${a - jidel(S.store)} místo 2`);
  else ano('jedí doma');
  c.crew = c.crew.filter((x: any) => x !== d);
  await venku();
  // vysílačka třetího stupně: obchodník u domu, ne ve dveřích
  c.stations.vysilacka = 3;
  let vid = 0;
  for (let i = 0; i < 6; i++) {
    S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 11 * 60;
    if (!svolaniObchodnici(c)) continue;
    G.spawnStreet();
    const e = G.city.entries.find((e: any) => e.b === c.base.b && e.sec === c.base.sec).out,
      O = G.street.filter((u: any) => u.npc?.trader && /:v\d$/.test(u.id));
    if (!O.length) vada('parta: vysílačka nikoho nesvolala');
    for (const u of O) {
      const r = Math.hypot(u.x - e[0], u.z - e[1]);
      if (r < 2 || r > 9) vada(`parta: svolaný obchodník stojí ${r.toFixed(1)} od dveří`);
    }
    vid += O.length;
  }
  if (vid) ano('svolaní obchodníci');
  // v cizím městě parta snídá z batohu
  const jinam = CITIES.find(x => x.id !== S.city && !S.cities[x.id])!.id;
  await jdi(jinam);
  S.inv = S.inv.filter((s: any) => !(ITEMS[s.i].food! > 4));
  add(S.inv, mk('brambory', 5));
  a = jidel(S.inv);
  const N: string[] = [];
  denDoma(G, N, () => 0);
  if (jidel(S.inv) !== a - 1) vada('parta: na cestách nejí z batohu');
  else ano('jedí na cestách');
  if (!N.some(x => /batohu/.test(x))) vada('parta: snídani z batohu nikdo neohlásil');
  S.parta = [];
  druzinaPryc(G);
  S.umi.splice(S.umi.lastIndexOf('lecVstan'), 1);
}
// ——— adresy: kam hra hráče pošle, tam musí byt být, nesmí být zazděný a dlužník musí být doma ———
async function adresy() {
  for (const id of ['moskva', 'vorkuta', 'baku', 'riga', 'samarkand', 'vladivostok']) {
    if (S.city !== id) await jdi(id);
    await venku();
    for (let i = 0; i < 14; i++) {
      S.inv = S.inv.slice(0, 20);
      const k = G.volnyByt();
      if (!k) {
        Z.pozn.push('bez bytů: ' + id);
        break;
      }
      (S.smenky ||= []).push({ id: 'zk' + i, kdo: 'Zkouška', kolik: 100, za: 10, mesto: id, key: k, do: dayN() + 9 });
      const [b, sec, f, n] = k.split('/').map(Number);
      await pokus('adresa', () => G.enterFloor(b, sec, f, f > 0 ? 'nahoru' : 'vchod'));
      const fl = G.floor.flats.find((q: any) => q.n === n),
        u = G.units.find((q: any) => q.npc?.dluzi === id + '/zk' + i);
      if (!fl) vada(`adresa ${id} ${k} (${G.city.blds[b].kind}): byt není`);
      else if (fl.brick) vada(`adresa ${id} ${k}: zazděno`);
      else if (!u) vada(`adresa ${id} ${k}: nikdo doma`);
      else ano('adresa');
      if (fl?.ceka) ano('adresa místo zdi');
      const d = S.rub;
      if (u && i % 5 === 0) {
        // vymáhání, které skončilo rvačkou: kdo prohraje, zaplatí
        G.naNoze(u);
        // dokud se perou, směnka platí: když hráč uteče, dlužník bydlí dál tam, kde bydlel
        if (!S.smenky!.some((q: any) => q.id === 'zk' + i)) vada('směnka zmizela dřív, než bylo po rvačce');
        const w = G.units.find((q: any) => q.dluh > 0);
        if (!w) vada('dluh se po rvačce ztratil');
        else if ((G.kapsy(w), S.rub !== d + 100)) vada(`dluh po výhře ${S.rub - d}`);
        else if (S.smenky!.some((q: any) => q.id === 'zk' + i)) vada('dluh po rvačce visí dál');
        else ano('dluh po rvačce');
        await klid();
      }
      if (u && i % 5 && u.npc.f !== jeZena(u.npc.name)) vada('dlužník: jméno a tvář nesedí ' + u.npc.name);
      S.smenky = S.smenky!.filter((q: any) => q.id !== 'zk' + i);
      await venku();
      // dopis: adresát je doma a zaplatí hned ve dveřích
      if (i < 6) {
        const n0 = (G.c.board || []).length;
        if (!G.dopis()) vada('dopis bez adresy ' + id);
        else {
          const j = G.c.board[G.c.board.length - 1],
            [b, s, f] = j.key.split('/').map(Number),
            r0 = S.inv.reduce((a, q) => a + q.n, 0);
          await pokus('dopis', () => G.enterFloor(b, s, f, f > 0 ? 'nahoru' : 'vchod'));
          if (!G.units.some((q: any) => q.npc?.id === G.c.adr[j.key])) vada(`dopis ${id} ${j.key}: adresát není doma`);
          await pokus('dopis předat', () => G.entered(j.key));
          if (G.c.board.length !== n0) vada(`dopis ${id}: lístek zůstal`);
          if (S.inv.reduce((a, q) => a + q.n, 0) <= r0) vada(`dopis ${id}: bez odměny`);
          else ano('dopis');
          zpravy('dopis');
          await venku();
        }
      }
    }
  }
}
/** Ve dne i v noci: ke každému, kdo v domě je, se dá dojít, a kdo sedí nebo leží, patří do té místnosti. */
async function obyvatele() {
  for (const id of ['leningrad', 'vorkuta', 'kyjev', 'tbilisi', 'jakutsk', 'alma-ata']) {
    if (!CITIES.some(m => m.id === id)) {
      Z.pozn.push('neznám město ' + id);
      continue;
    }
    if (S.city !== id) await jdi(id);
    await venku();
    const E = G.city.entries as { b: number; sec: number }[];
    for (let i = 0; i < 44; i++) {
      const e = E[(i * 7) % E.length],
        b = G.city.blds[e.b],
        pater = b.top?.[e.sec] ?? b.floors,
        f = i % 3 ? (i * 5) % pater : 0;
      S.t = Math.floor(S.t / 1440) * 1440 + (i % 2 ? 840 : 1410);
      S.goals.uvod = 1;
      if (f && !patro(b, e.sec, f).rows.some((x: string) => x.includes('0'))) continue;
      await pokus('dům', () => G.enterFloor(e.b, e.sec, f, f > 0 ? 'nahoru' : 'vchod'));
      const F = G.floor;
      if (!F) continue;
      const L = G.lvl,
        D = L.dosah(G.me.x, G.me.z, 2);
      for (const u of G.units) {
        if (u.st === 'mrtvy') continue;
        const kdo = `${id} ${b.kind} ${[e.b, e.sec, f].join('/')} ${u.foe?.id || 'člověk'} ${u.cin || u.st}`,
          byt = F.flat(F.room(u.x, u.z)?.flat);
        if (byt?.brick) vada('bydlí za zdí: ' + kdo);
        else if (
          !D[L.i(u.x, u.z)] &&
          ![
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ].some(([a, c]) => L.in(u.x + a, u.z + c) && D[L.i(u.x + a, u.z + c)] && L.step(u.x, u.z, a, c, 2))
        )
          vada('nedá se k němu dojít: ' + kdo);
        else ano('obyvatel');
        if (u.cin && F.room(u.x, u.z) !== F.room(Math.floor(u.px), Math.floor(u.pz))) vada('stojí za zdí: ' + kdo);
        if (u.cin) ano('něco dělá');
      }
      await venku();
    }
  }
}
// ——— každé město: má všechno, co po hráči může hra chtít? ———
async function mesta() {
  const S0 = JSON.stringify(Object.keys(S.cities)),
    bez: Record<string, string[]> = {},
    zap = (k: string, id: string) => (bez[k] ||= []).push(id);
  let i = 0;
  for (const m of [...CITIES, ...CITIES.filter((_, j) => j % 12 === 0).flatMap(m => okoli(m.id))] as any[]) {
    const c = nove(m.id),
      E = postav(c, false),
      byty = E.blds.filter(b => obytny(b) && b.tpl.some((_, s) => (b.top?.[s] ?? b.floors) >= 2)),
      T = new Set(E.spots.map(s => s.t));
    ano('město');
    if (!byty.length) zap('byty', m.id);
    if (!byty.some(b => b.tpl.some((_, s) => bytyPatra(b, s, 0).length))) zap('adresy', m.id);
    if (!E.props.some(p => p.k === 'nastenka')) T.has('trh') ? vada(`${m.id}: tržiště bez nástěnky`) : zap('nástěnka', m.id);
    if (!T.has('trh')) zap('trh', m.id);
    if (!['vojaci', 'letiste', 'konvoj', 'brana', 'vrtulnik'].some(t => T.has(t))) zap('vojáci', m.id);
    if (!['silnice', 'hriste', 'park', 'jine', 'pila', 'zona', 'vrtulnik'].some(t => T.has(t))) zap('vlci', m.id);
    if (!E.entries.length) zap('vchody', m.id);
    if (!E.start) zap('začátek', m.id);
    if (!(E as any).zone && !E.home) zap('dvůr', m.id);
    if (++i % 6 === 0) await spi(0);
  }
  for (const [k, L] of Object.entries(bez)) Z.pozn.push(`${k} chybí v ${L.length}: ${L.slice(0, 12).join(', ')}`);
  if (JSON.stringify(Object.keys(S.cities)) !== S0) Z.pozn.push('zkouška založila města');
}
// ——— každé patro každého domu: do každého bytu vedou dveře a ke každé skříni se dá dojít ———
async function patra() {
  const videl = new Map<string, number>(),
    zprava = new Set<string>();
  let n = 0,
    kouty = 0;
  for (const kr of new Set(CITIES.map(m => m.kraj))) {
    const M = CITIES.filter(m => m.kraj === kr);
    // největší, prostřední a nejmenší město kraje a k tomu jedna vesnice
    for (const id of new Set([M[0], M[M.length >> 1], M[M.length - 1], ...okoli(M[0].id).slice(0, 2)].map((m: any) => m.id))) {
      const c = nove(id),
        E = postav(c, false);
      for (const b of E.blds)
        for (let s = 0; s < b.tpl.length; s++) {
          const hor = (b.top?.[s] ?? b.floors) - 1;
          for (const f of new Set([0, 1, hor, -1, -2])) {
            if (f > hor || -f > hloubka(b)) continue;
            // stejný půdorys stačí osmkrát: nábytek se losuje, zdi ne
            const vz = [b.kind, f < 0 ? f : f === 0 ? 0 : f === hor ? 2 : 1, patro(b, s, f).rows.join('/')].join('|');
            if ((videl.get(vz) || 0) >= 8) continue;
            videl.set(vz, (videl.get(vz) || 0) + 1);
            const /* zatopená komora se napřed odčerpá, teprve pak se dá jít dál */ F = new Floor(b, s, f, c.seed, { pz: { vo: 1 } } as any),
              L = F.lvl,
              od = (F.exit?.[0] || F.up?.at || F.down?.at) as [number, number] | undefined,
              kde = `${b.kind} ${id} ${[b.id, s, f].join('/')} [${patro(b, s, f).rows[0]}]`,
              hlas = (t: string) => {
                const k = vz + t.replace(/\d+/g, '');
                if (!zprava.has(k)) (zprava.add(k), vada(`${t} · ${kde}`));
              };
            if (++n % 25 === 0) await spi(0);
            if (!od) {
              // sál přes dvě podlaží má schodů nula a nahoře nic není
              if (patro(b, s, f).rows.some(x => x.includes('0'))) hlas('patro bez vstupu');
              continue;
            }
            // zazděné byty se probourají, jejich dveře počítáme jako dveře
            for (const d of L.doors) if (d.brick) L.setEdge(d.x, d.z, d.side, 2);
            const D = L.dosah(od[0], od[1], 2);
            for (const R of F.rooms)
              if (!['skala', 'p_zem'].includes(R.type) && !R.cells.some(([x, z]: [number, number]) => D[L.i(x, z)]))
                hlas(`místnost ${R.type} (byt ${R.flat}) nemá dveře`);
            // volné je jen to, kam se dá dojít: jinak by tam stál někdo, na koho nejde dosáhnout
            for (const R of F.rooms)
              for (const [x, z] of R.cells as [number, number][])
                if (L.free(x, z) && !D[L.i(x, z)]) hlas(`v ${R.type} je volné místo, kam se nedá dojít`);
            kouty += L.kout?.reduce((a, q) => a + q, 0) || 0;
            for (const q of [F.up, F.down]) if (q && !D[L.i(...(q.at as [number, number]))]) hlas('ke schodům se nedá dojít');
            for (const q of L.boxes) {
              let ok = false;
              for (let x = q.x - 1; x <= q.x + q.w; x++)
                for (let z = q.z - 1; z <= q.z + q.d; z++)
                  if ((x < q.x || x >= q.x + q.w) !== (z < q.z || z >= q.z + q.d) && L.in(x, z) && D[L.i(x, z)]) ok = true;
              if (!ok) hlas(`${q.cs} v ${F.rooms[q.room!]?.type} není k dosažení`);
            }
            // kdo sedí, musí umět vstát a musí se k němu dát dojít
            for (const q of F.seats)
              if (
                ![
                  [1, 0],
                  [-1, 0],
                  [0, 1],
                  [0, -1]
                ].some(([a, e]) => L.step(q.x, q.z, a, e, 2) && D[L.i(q.x + a, q.z + e)])
              )
                hlas(`sedadlo v ${F.rooms[q.room]?.type} je zastavěné`);
            ano('patro');
            F.dispose();
          }
        }
      ano('město');
      await spi(0);
    }
  }
  Z.pozn.push(`různých půdorysů ${videl.size}, pater ${n}, zastavěných koutů ${kouty}`);
}
// ——— lístky a přání: hra smí chtít jen to, co tady jde splnit ———
async function listky() {
  const M = [...CITIES.filter((_, j) => j % 9 === 0), ...CITIES.filter((_, j) => j % 40 === 0).flatMap(m => okoli(m.id))] as any[];
  for (const m of M) {
    await jdi(m.id);
    const bez = !G.city.blds.some(obytny);
    for (let i = 0; i < 12; i++) {
      delete G.c.board;
      for (const j of G.jobs2()) {
        if (j.k === 'zabij') {
          const kde = kdeZije(G, j.i);
          if (!kde) vada(`lístek ${m.id}: ${j.i} tu nikde není`);
          j.on = true;
          const v = Object.keys(DRUH).find(k => DRUH[k] === j.i) || j.i;
          G.killed(v);
          if (j.h !== 1) vada(`lístek ${j.i}: ${v} se nepočítá`);
        } else if (j.k === 'byt') {
          if (bez) vada(`lístek ${m.id}: byt, ale žádné byty tu nejsou`);
        }
        ano('lístek');
      }
      const c = novyClovek(S.city + '/zk' + i, R, G.c.kraj);
      dejPrani(c, R);
      if (nesplnitelne(c.prani)) vada(`přání ${m.id}: ${c.prani}`);
      ano('přání');
    }
    delete G.c.board;
    zpravy('lístek');
  }
}
// ——— začátky: v každém ze čtrnácti startovních měst jde rozsvítit druhé okno a u domu je co prohledat ———
async function zacatky() {
  // první úkol chce dvě součástky: z domácího sporáku musí být u každého povolání, i když nemá čím rozebírat
  for (const k of Object.keys(POV)) {
    const inv = S.inv,
      eq = S.eq,
      je = G.isStore;
    S.inv = POV[k].start.map(([i, n]) => ({ i, n }) as any);
    S.eq = {};
    G.isStore = () => true;
    const n = G.zRozebrani({ kind: 'sporak' } as any).co.find((c: any) => c.i === 'soucastky')?.od || 0;
    G.isStore = je;
    S.inv = inv;
    S.eq = eq;
    ano('začátek povolání');
    if (n < 2) vada(`začátek ${k}: ze sporáku jsou jen ${n} součástky a první úkol chce dvě`);
  }
  for (const kr of KRAJE)
    for (let s = 0; s < 12; s++) {
      const c = { ...nove(kr.start), seed: 9000 + s * 137 },
        E = postav(c, true),
        h = E.home,
        b = E.blds[h.b];
      let volno = 0,
        byty = 0;
      if (h.b < 0 || !b) {
        vada(`začátek ${kr.start}: žádný domov`);
        continue;
      }
      for (const f of [h.floor - 1, h.floor, h.floor + 1]) {
        if (f < 0 || f >= (b.top?.[h.sec] ?? b.floors)) continue;
        const F = new Floor(b, h.sec, f, c.seed, { own: new Set(f === h.floor ? [h.flat] : []), gone: c.gone } as any);
        for (const q of F.flats) if (!(f === h.floor && q.n === h.flat)) (byty++, q.brick || volno++);
        F.dispose();
      }
      // první dílna: po opravě rypadla a doplnění pásu musí šrot opravdu dojet do skladu
      const c2 = { ...c, base: h, yard: undefined } as any,
        Y = new Yard(c2, E);
      Y.starter();
      const m = Y.y.m.find(m => m.k === 'rypadlo');
      if (!m) Z.pozn.push(`začátek ${kr.start} seed ${c.seed}: u domu není rypadlo`);
      else if (!Y.y.b.length) vada(`začátek ${kr.start} seed ${c.seed}: rypadlo bez pásu a skladu`);
      else {
        const D = Y.dira(),
          smer = Y.smery(D);
        D.forEach(([x, z], i) => Y.lay(x, z, smer[i], false, 0));
        const zbyva = Y.dira().length;
        m.hp = Y.hpMax('rypadlo');
        const bylo = JSON.stringify(S.store);
        Y.run(180);
        S.store = JSON.parse(bylo);
        ano('první pás ' + D.length);
        if (zbyva || !Y.y.made['>srot']) vada(`začátek ${kr.start} seed ${c.seed}: pás nejede (děr ${D.length}, zbývá ${zbyva})`);
      }
      // stavitel, který zastaví dvůr, jak to jen jde: ode dveří se pořád musí dát dojít do města
      if (s < 4) {
        const en = E.entries.find(e => e.b === h.b && e.sec === h.sec)!,
          L = E.lvl,
          r = rng(c.seed + 5),
          pevne = L.solid.slice();
        let n = 0,
          ne = 0;
        for (let i = 0; i < 900; i++) {
          const k = r.pick(['pec', 'sklad', 'sloup', 'kotel', 'vetrnik'] as any[]),
            x = en.out[0] + r.int(-9, 9),
            z = en.out[1] + r.int(-9, 9),
            w = Y.why(k, x, z, 0);
          if (/vchod/.test(w)) ne++;
          if (w || Y.cells({ k, x, z, r: 0 }).some(([a, b]) => Y.at.has(b * 1000 + a))) continue;
          Y.put(k, x, z, 0);
          n++;
        }
        for (const m of Y.y.m) for (const [x, z] of Y.cells(m)) L.solid[L.i(x, z)] = 1;
        // mezi stroji se dá protáhnout šikmo, stejně jako ve hře
        L.stroje = Y.skviry();
        const kam = krokem(L, en.out);
        L.stroje = undefined;
        L.solid.set(pevne);
        ano('zastavěný dvůr ' + (ne ? 'hlídal' : 'volný'));
        if (n < 12) Z.pozn.push(`začátek ${kr.start} seed ${c.seed}: na dvůr se vešlo jen ${n} strojů`);
        if (kam < 1500) vada(`začátek ${kr.start} seed ${c.seed}: stroje zavřely vchod, dojít se dá jen na ${kam} políček`);
      }
      ano('začátek');
      if (!volno) vada(`začátek ${kr.start} seed ${c.seed}: z ${byty} bytů kolem domova není volný žádný`);
      if (s % 4 === 3) await spi(0);
    }
}
// ——— směnky, msta, zajatci ———
async function dluhy() {
  await jdi('moskva');
  await venku();
  S.rub = 9000;
  for (let i = 0; i < 2; i++) {
    const L = dluznik.nabidka();
    if (!L.length) vada('směnky: žádná nabídka');
    const e = dluznik.kup(0);
    if (e) Z.pozn.push('směnka: ' + e);
    else ano('směnka');
  }
  for (const s of [...(S.smenky || [])]) {
    const [b, sec, f] = s.key!.split('/').map(Number);
    await pokus('dlužník', () => G.enterFloor(b, sec, f, f > 0 ? 'nahoru' : 'vchod'));
    await spi(3);
    const u = G.units.find((q: any) => q.npc?.dluzi === s.id);
    if (!u) {
      vada('dlužník doma není ' + s.key);
      continue;
    }
    ano('dlužník doma');
    for (const id of ['splatky', 'vymahat', 'odpustit']) {
      const M = await pokus('dlužník možnosti', () => moznosti(G, u));
      if (!M?.some((x: any) => x.id === id)) continue;
      const o = await pokus('dlužník ' + id, () => odpovez(G, u, id));
      if (o && VADA.test(JSON.stringify(o.t))) vada('dlužník ' + id + ' ' + o.t);
      ano('dlužník ' + id);
      break;
    }
    await venku();
  }
  // msta na Kavkaze
  const kv = CITIES.find(c => c.kraj === 'kavkaz' && c.pop >= 2)!;
  await jdi(kv.id);
  await venku();
  zrada(G);
  S.t = Math.floor(S.t / 1440) * 1440 + 1439;
  await pokus('msta', () => G.pass(600));
  await klid();
  G.evT = -1e9;
  for (const u of G.units.filter((u: any) => u.side === 'zly')) G.units.splice(G.units.indexOf(u), 1);
  await pokus('msta', () => G.venku(3));
  for (let i = 0; i < 100 && G.mode !== 'boj'; i++) await spi(5);
  if (G.mode === 'boj') ano('msta');
  else
    Z.pozn.push(
      'msta nepřišla druhý den: ' +
        JSON.stringify([S.cities[S.city]?.met?.msta, dayN(), S.cities[S.city]?.met?.mstaHotova, !!G.floor, G.mode, G.lock, !!G.rd, S.t])
    );
  await klid();
  // zajatci
  G.c.zaj = [];
  zajmi(G.c);
  zajmi(G.c);
  if (G.c.zaj.length !== 2) vada('zajatci se nezapsali');
  S.t += 6 * 1440;
  const N: string[] = [];
  await pokus('zajatci', () => denUmeni(G, N, () => {}));
  if (G.c.zaj.length) vada('zajatci neodešli');
  if (!N.length || N.some(x => VADA.test(x))) vada('zajatci zpráva ' + N.join());
  ano('zajatci');
  zpravy('dluhy');
}
// ——— rozhovory: každá odpověď u spousty různých lidí ———
async function rozhovory() {
  await jdi('moskva');
  await venku();
  const U = G.units.filter((u: any) => u.npc);
  if (!U.length) return void vada('v Moskvě nikdo není');
  for (let i = 0; i < 90; i++) {
    const kr = KRAJE[i % KRAJE.length].id,
      c = novyClovek('zk' + i, R, kr),
      u = U[i % U.length];
    c.vz = [-60, 0, 30, 80][i % 4];
    S.rub = 3000;
    S.parta = [];
    for (const k of ['vodka', 'caj', 'chleb', 'penicilin', 'cigarety', 'kytara', 'sachy', 'karty', 'kniha', 'tusonka'])
      if (ITEMS[k]) add(S.inv, mk(k, 2));
    if (c.pn && ITEMS[c.pn]) add(S.inv, mk(c.pn, 1));
    const bylo = new Set<string>();
    for (let krok = 0; krok < 60; krok++) {
      await klid();
      if (!u.npc || u.npc.id !== 'zk' + i) u.npc = zClovek('zk' + i, c, i);
      if (!G.units.includes(u)) G.units.push(u);
      u.st = 'stoji';
      u.side = 'druh' === u.side ? 'druh' : 'npc';
      u.npc.left = false;
      const L = await pokus('rozhovor nabídka', () => [...moznosti(G, u), ...['ptat', 'dat', 'spolu', 'tlak'].flatMap(q => moznosti(G, u, q))]);
      const m = L?.find((x: any) => !x.off && !x.sub && !bylo.has(x.id) && x.id !== 'obchod' && x.id !== 'trh');
      for (const x of L || [])
        if (VADA.test([x.cs, x.t, x.off].filter(Boolean).join(' '))) vada('rozhovor nabídka ' + x.id + ': ' + [x.cs, x.t, x.off].join(' | '));
      if (!m) break;
      bylo.add(m.id);
      const o = await pokus('rozhovor ' + m.id, () => odpovez(G, u, m.id));
      if (o && VADA.test([o.t, ...(o.pozn || [])].join(' '))) vada('rozhovor ' + m.id + ': ' + [o.t, ...(o.pozn || [])].join(' | '));
      if (o && o.t && o.t.length > 110) Z.pozn.push(`rozhovor ${m.id}: ${o.t.length} znaků`);
      zpravy('rozhovor ' + m.id);
      ano('rozhovor ' + m.id.split(':')[0]);
    }
  }
}
/** Kde se létalo, tam se opraví stará rampa a druhá vedle ní nevyroste. Raketa přibývá po dílech a start ji odveze. */
async function raketa() {
  for (const m of CITIES.filter(c => c.tags.includes('vesmir'))) {
    await jdi(m.id);
    await venku();
    const R = () => G.city.props.filter((p: any) => p.k === 'rampa' && !p.off);
    const stara = R()[0],
      chci = (co: string, jo: boolean) => jo || vada(`raketa ${m.id}: ${co}`);
    if (stara) ano('stará rampa');
    chci('stará rampa svítí nebo má raketu', !stara || (!stara.on && stara.txt === 'bez'));
    S.moc.rak = undefined;
    S.moc.st = S.moc.st.filter(x => x.id !== 'kosmodrom');
    G.stavbaVeMeste(m.id, 'rampa', 'st0');
    chci('ramp při stavbě je ' + R().length, R().length === 1);
    G.stavbaVeMeste(m.id, 'rampa', '');
    S.moc.st.push({ id: 'kosmodrom', m: m.id, f: 4, dano: {}, hotovo: dayN() });
    chci('ramp je ' + R().length, R().length === 1);
    chci('k rampě se nedá jít', G.city.spots.filter((s: any) => s.t === 'rampa').length === 1);
    chci('zůstalo lešení', !G.city.props.some((p: any) => /^(st|op)\d$/.test(p.txt || '') && !p.off));
    const vez = (n: number) => {
      S.inv = [mk('dil_rak', n)];
      navezRaketu(G);
      return R()[0]?.txt;
    };
    chci('po čtyřech dílech', vez(4) === 'd4');
    chci('po deseti dílech', vez(6) === undefined);
    chci('bez paliva nejde letět', !odpal(G, 'spoj'));
    S.inv = [mk('druzice', 1), mk('ropa', 40)];
    navezRaketu(G);
    const v = odpal(G, 'spoj');
    chci('start', !!v && v.n === 1);
    ukazRaketu(G);
    chci('po startu je prázdno', R()[0]?.txt === 'bez');
    await jdi(m.id === 'kaluga' ? 'tula' : 'kaluga');
    await jdi(m.id);
    chci('po návratu je ramp ' + R().length, R().length === 1 && R()[0].on && R()[0].txt === 'bez');
    zpravy('raketa');
    ano('kosmodrom');
  }
}
// ——— pět směrů: každý úkol existuje, hodnosti jdou za sebou, Moskva se nevnucuje a dárek stojí doma ———
async function smery() {
  await klid();
  const V = () => new Map<string, any>(G.vsechnyUkoly().map((g: any) => [g.id, g])),
    chci = (t: string, ok: any) => (ok ? ano('směr') : vada('směry: ' + t));
  const u = V();
  for (const s of SMERY) {
    for (const id of UKOLY[s.id]) if (!u.has(id)) (s.id === 'mosk' ? Z.pozn : Z.vady).push('úkol, který neexistuje: ' + id);
    for (const h of s.hod) if (!UKOLY[s.id].includes(h[2])) vada('hodnost mimo směr: ' + h[2]);
  }
  for (const g of u.values()) {
    if (!smerCile[g.id]) vada('úkol bez směru: ' + g.id);
    if (!(g.n > 0) || VADA.test(g.cs + (g.h || ''))) vada('úkol je vadný: ' + g.id + ' ' + g.cs);
  }
  if (!maDomov(G.c)) await domaTady();
  for (const s of SMERY) {
    S.goals = { uvod: 1 } as any;
    S.smery = undefined;
    chci('Moskva se vnucuje', !G.goals().some((g: any) => smerCile[g.id] === 'mosk'));
    jdiSmerem(s.id);
    const L = G.naListku();
    if (s.id !== 'mosk') chci(s.id + ': první na lístku není jeho', smerCile[L[0].id] === s.id && smerCile[L[1].id] !== s.id);
    for (const [i, h] of s.hod.entries()) {
      S.goals[h[2]] = 1;
      zkusHodnosti(G, true);
      chci(s.id + ': hodnost ' + (i + 1), hodnost(s.id) === i + 1 && nazev(s.id) && vyhoda(s.id, i + 1));
    }
    chci(s.id + ': titul', titul()?.id === s.id);
    chci(
      s.id + ': dárek nepřišel',
      hl().dary.some(d => d.id === 's:' + s.id)
    );
    hl().dary = hl().dary.filter(d => d.id === 's:' + s.id);
    await venku();
    G.obnovVen();
    await spi(5);
    chci(
      s.id + ': dárek doma nestojí',
      G.city.props.some((p: any) => p.dar === 's:' + s.id)
    );
    await pokus('zápisník ' + s.id, () => ui.cmd('zapisnik'));
    chci(s.id + ': v zápisníku není pět karet', document.querySelectorAll('.smk').length === 5 && document.querySelector('.smk.on'));
    zpravy('směr ' + s.id);
    await klid();
  }
}
export async function zive(casti: string[]) {
  nemackej();
  SPD.k = 1e6;
  SPD.sim = true;
  w.se.e.frame = () => {};
  S.goals.uvod = 1;
  S.lvl = 15;
  S.svit ||= {};
  nesmrtelny();
  poslouchej();
  const P = { ano, vada, klid, pozn: (t: string) => void Z.pozn.push(t.slice(0, 340)) };
  const C: Record<string, () => Promise<any>> = {
    problemy,
    ulice,
    veci,
    drobnosti,
    domovy,
    parta,
    adresy,
    mesta,
    zacatky,
    listky,
    dluhy,
    rozhovory,
    raketa,
    patra,
    obyvatele,
    smery,
    stehovani: () => stehovani(P),
    trate: () => trateZeStartu(P)
  };
  for (const c of casti) await pokus(c, C[c]);
  return JSON.stringify(Z);
}
w.ziveZkus = zive;
