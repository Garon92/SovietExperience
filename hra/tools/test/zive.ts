// Vyzkouší naživo zbytek: problémy měst třemi cestami, věci na ulici, použití každé věci, drobnosti, nový domov, směnky, mstu a zajatce.
import { G as G0, ui as ui0, spi, nemackej } from './robot';
import { S, add, mk, maxHp, dayN } from '../../src/core/state';
import { SPD } from '../../src/game/units';
import { ITEMS } from '../../src/data/items';
import { PROBLEMY } from '../../src/data/problemy';
import { CITIES } from '../../src/data/cities';
import { KRAJE } from '../../src/data/kraje';
import * as MOC from '../../src/game/moc';
import { VENKU_D, pouzijVenku } from '../../src/game/venku';
import { prestup } from '../../src/game/cestuj';
import { dluznik } from '../../src/game/dluznik';
import { zajmi, denUmeni } from '../../src/game/umeni';
import { zrada } from '../../src/game/pravidla';
import { moznosti, odpovez } from '../../src/game/rozhovor';
import { novyClovek } from '../../src/game/lide';
import { zClovek } from '../../src/game/people';
import { R } from '../../src/core/rng';
import { obytny, jeDum } from '../../src/world/domy';
import { PROPS } from '../../src/world/props';
import { maDomov } from '../../src/game/svet';

const G = G0 as any,
  ui = ui0 as any,
  w = window as any,
  VADA = /undefined|NaN|\[object|\{|\}|null|Infinity/;
const Z = { udelano: {} as Record<string, number>, vady: [] as string[], pozn: [] as string[] };
w.Zz = Z;
const ano = (k: string) => (Z.udelano[k] = (Z.udelano[k] || 0) + 1),
  vada = (t: string) => Z.vady.push(t.slice(0, 340));
/** Zpět do klidu: žádné okno, žádný boj, plné zdraví. */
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
        ui.cmd('moc');
        await spi(2);
        const t = (document.querySelector('.mct') as HTMLElement)?.innerText || '';
        if (!t) vada(`problém ${P.id} OKNO NENÍ`);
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
async function drobnosti() {
  for (const k of KRAJE) {
    const m = MOC.jeHlavni ? CITIES.find(c => c.kraj === k.id && MOC.jeHlavni(c.id))! : CITIES.find(c => c.kraj === k.id)!;
    await jdi(m.id);
    await venku();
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
// ——— domov jinde ———
async function domovy() {
  for (const k of KRAJE) {
    const m = CITIES.find(c => c.kraj === k.id && c.id !== S.city && !(S.cities[c.id]?.own || []).length && c.pop >= 2)!;
    await jdi(m.id);
    await venku();
    for (const [i, n] of [
      ['zarovka', 90],
      ['prkna', 900],
      ['drat', 300],
      ['hrebiky', 300]
    ] as [string, number][])
      add(S.inv, mk(i, n));
    let ok = false;
    const B = G.city.blds.map((b: any, i: number) => ({ b, i })).filter((q: any) => obytny(q.b) || jeDum(q.b));
    for (const { b, i } of B.slice(0, 14)) {
      if (ok) break;
      await pokus('domov ' + k.id, () => G.enterFloor(i, 0, b.floors > 1 ? 1 : 0, b.floors > 1 ? 'nahoru' : 'vchod'));
      await spi(3);
      if (!G.floor) continue;
      for (const f of G.floor.flats) {
        for (const u of G.units.filter((u: any) => u.side === 'zly' || (u.npc && !u.npc.hired))) G.units.splice(G.units.indexOf(u), 1);
        const F = G.floor;
        if (G.canSettle(F.b.id, F.sec, F.f, f.n) !== 'ok') continue;
        G.me.at(...(F.rooms.find((r: any) => r.flat === f.n)?.cells[0] || [G.me.x, G.me.z]));
        ok = !!(await pokus('domov ' + k.id, () => G.settle(f.n)));
        if (ok) break;
      }
    }
    if (!ok) vada('domov v kraji ' + k.id + ' (' + m.id + ') nejde založit');
    else {
      ano('domov');
      if (!maDomov(G.c)) vada('domov ' + k.id + ' se nezapsal');
      if (!G.isHome()) vada('domov ' + k.id + ' není doma');
      // dvůr u nového domova
      await pokus('dvůr ' + k.id, () => (G.yard.setZone(), G.yv?.refresh?.()));
      if (!G.yard.zone && !G.yard.z) Z.pozn.push('dvůr bez zóny ' + k.id);
      for (let i = 0; i < 2; i++) await pokus('den v novém domově ' + k.id, () => G.newDay());
    }
    zpravy('domov ' + k.id);
    await klid();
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
export async function zive(casti: string[]) {
  nemackej();
  SPD.k = 1e6;
  SPD.sim = true;
  w.se.e.frame = () => {};
  S.goals.uvod = 1;
  S.lvl = 15;
  S.svit ||= {};
  poslouchej();
  const C: Record<string, () => Promise<void>> = { problemy, ulice, veci, drobnosti, domovy, dluhy, rozhovory };
  for (const c of casti) await pokus(c, C[c]);
  return JSON.stringify(Z);
}
w.ziveZkus = zive;
