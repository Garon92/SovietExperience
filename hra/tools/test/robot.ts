// Zkušební robot: hraje celou hru zrychleně a zapisuje, jak je těžká a co se v ní používá.
//   node tools/build.mjs --robot && node tools/test/roboti.mjs
import { namape, soused } from '../../src/game/dalsikraj';
import { jenTu, koupitJen } from '../../src/game/jentady';
import '../../src/main';
import type { Hra } from '../../src/game/base';
import type { Unit } from '../../src/game/units';
import type { Door } from '../../src/world/level';
import { SPD } from '../../src/game/units';
import { S, St, it, has, add, mk, take, mod, maxHp, maxAp, maxKg, kg, dayN, um, val, spend, need, temp, neb } from '../../src/core/state';
import { rng, R } from '../../src/core/rng';
import { ITEMS } from '../../src/data/items';
import { skore } from '../../src/game/sila';
import { CESTY, dvojice, SCH, DOV, Dov } from '../../src/data/postava';
import { STATIONS, JOBS } from '../../src/data/rules';
import { PERKS } from '../../src/data/rules';
import { RECEPTY } from '../../src/data/kraft';
import * as VYV from '../../src/game/vyvoj';
import * as OB from '../../src/game/obchod';
import { RADKY } from '../../src/ui/trh';
import * as DI from '../../src/game/dilna';
import * as HR from '../../src/game/hrnec';
import * as CE from '../../src/game/cestuj';
import * as DO from '../../src/game/doprava';
import * as UM from '../../src/game/umim';
import { moznosti, odpovez } from '../../src/game/rozhovor';
import { okolo, dlazdice, pouzijVenku } from '../../src/game/venku';
import { kolemVoda } from '../../src/game/pouziti';
import { misto, okoli, kMestu, mistoHlasu } from '../../src/data/mista';
import { VSECHNY } from '../../src/data/hlasy';
import { domov, postav } from '../../src/game/svet';
import { pozemky, STAVENI, stavetNejde, zacniStavbu } from '../../src/game/pristav';
import { CITIES } from '../../src/data/cities';
import { cenaStroje } from '../../src/game/vliv';
import { umiStavet } from '../../src/game/yard';
import { cilH, dnyH, hl, hlasTady, presne, slovoH, slys, vecerHlasu, vel } from '../../src/game/hlasy';
import { otevriHlas } from '../../src/game/uhlasu';
import { VYZKUM } from '../../src/data/vyroba';
import { cil, otevreny, zarad } from '../../src/game/vyzkum';
import { obytny, jeDum } from '../../src/world/domy';
import { cenaOpravy, opraveny, opravitJde, opravVchod, zije } from '../../src/game/obyvatele';
import { IC } from '../../src/ui/icons.gen';
/** domased = stavitel, který nikdy nevyjede z města: ani jemu se nesmí nic zlého stát jen za to, že sedí doma */
export type Styl = 'opatrny' | 'rvac' | 'kupec' | 'stavitel' | 'nahodny' | 'poutnik' | 'domased';
/** Ikona, která neexistuje, se ve hře ukáže jako lupa a nikdo si toho nevšimne. Zkoušky je sbírají. */
const bezIkony = ((window as any).chybiIkony = new Set<string>());
Object.setPrototypeOf(IC, new Proxy({}, { get: (_, k) => (typeof k === 'string' && k !== 'toJSON' && k !== 'then' && bezIkony.add(k), undefined) }));
const w = window as any,
  G = w.se.G as Hra,
  ui = w.se.ui;
let r = rng(1),
  styl: Styl = 'rvac';

// ——— čas ———
const kanal = new MessageChannel(),
  fronta: (() => void)[] = [];
kanal.port1.onmessage = () => fronta.shift()?.();
/** Pustí ke slovu, co čeká. */
const pust = () =>
  new Promise<void>(k => {
    fronta.push(k);
    kanal.port2.postMessage(0);
  });
const jeStavitel = () => styl === 'stavitel' || styl === 'domased';
/** Hlídá, aby se do stavu hry nikdy nedostalo něco, co není číslo. Zapíše, odkud to přišlo. */
const hlidane = new WeakSet<object>();
function hlidej() {
  if (hlidane.has(S)) return;
  hlidane.add(S);
  for (const k of ['hp', 'food', 'water', 'warm', 'nrg', 'rad', 'rub', 'xp', 't', 'hluk'] as const) {
    let v = (S as any)[k];
    if (v === undefined) continue;
    Object.defineProperty(S, k, {
      enumerable: true,
      configurable: true,
      get: () => v,
      set: x => {
        if (typeof x === 'number' && !Number.isFinite(x)) {
          const odkud = (new Error().stack || '')
            .split('\n')
            .slice(2, 8)
            .map(s =>
              s
                .trim()
                .replace(/^at /, '')
                .replace(/file:.*?:(\d+):\d+/, '$1')
            )
            .join(' < ');
          const c = `NENÍ ČÍSLO ${k}: ${odkud}`;
          if (!Z.chyby.includes(c)) Z.chyby.push(c);
          return;
        }
        v = x;
      }
    });
  }
}
const spi = (ms: number) => new Promise<void>(k => setTimeout(k, ms));
/** Odhad, kolik minut by u toho strávil člověk. */
let hrano = 0;
const cas = (s: number) => (hrano += s / 60);
/** Počká, až se něco dodělá: chůze, dveře, schody. */
async function klid(n = 900) {
  for (let i = 0; i < n; i++) {
    await pust();
    if (G.mode !== 'volno') return;
    if (!G.lock && !G.me.path.length && !(G as any).goalAct) return;
    G.update(0.03);
    if (i % 120 === 119) await spi(1);
  }
}
/** Chůze skutečnou cestou; zároveň odhadne, jak dlouho by trvala. */
async function jdi(cil: any, blizko: boolean, f: () => void = () => {}, max = 900) {
  const x = G.me.x,
    z = G.me.z;
  if (!G.act(cil, blizko, f, true)) return false;
  await klid(max);
  cas(Math.hypot(G.me.x - x, G.me.z - z) / 4.6);
  return true;
}

// ——— zápis ———
const Z = {
  /** Co robot zrovna dělá (když by se zasekl). */ kde: '',
  boje: [] as any[],
  dny: [] as any[],
  smrti: [] as any[],
  novinky: [] as [number, number, string][],
  /** úkol: den, kdy ho splnil */ cile: {} as Record<string, number>,
  /** poutník: den, hlas, kraj, jak to dopadlo */ hlasy: [] as [number, string, string, string][],
  pouzito: {} as Record<string, number>,
  udal: {} as Record<string, number>,
  chyby: [] as string[]
};
w.Z = Z;
const bylo = new Set<string>();
const nove = (k: string) => {
  if (bylo.has(k)) return;
  bylo.add(k);
  Z.novinky.push([dayN(), Math.round(hrano), k]);
};
const uz = (k: string, n = 1) => (Z.pouzito[k] = (Z.pouzito[k] || 0) + n);
const ud = (k: string, n = 1) => (Z.udal[k] = (Z.udal[k] || 0) + n);
addEventListener('error', e => Z.chyby.push('CHYBA ' + (e.error?.stack || e.message).slice(0, 400)));
addEventListener('unhandledrejection', e => Z.chyby.push('SLIB ' + String((e.reason as any)?.stack || e.reason).slice(0, 400)));

// ——— okna, která se otevřou sama ———
let mackat = true;
const klik = (e: Element | null | undefined) => (e ? ((e as HTMLElement).click(), true) : false);
function okna() {
  if (!mackat) return;
  const dal = document.querySelector('.op [data-e]');
  if (dal) return void klik(dal);
  const V = [...document.querySelectorAll('.op [data-v]:not([data-off])')];
  if (V.length) {
    cas(9);
    ud('prihody');
    return void klik(r.pick(V));
  }
  const c = ui.cur;
  if (!c) return;
  if (c === 'dead') {
    const O = [...ui.wn.querySelectorAll('[data-o]')].filter((b: any) => !b.disabled);
    if (O.length) klik(r.pick(O) as Element);
    else klik(ui.wn.querySelector('button'));
  } else if (c === 'captured') klik(r.pick([...ui.wn.querySelectorAll('[data-r]')]) as Element);
  else if (['news', 'rules', 'level', 'loot', 'talk', 'vyvoj', 'base', 'trh', 'board', 'uvod'].includes(c)) ui.close();
  else if (c === 'dvere_snih') klik(ui.wn.querySelector('[data-jo]'));
  else if (c !== 'event') {
    ud('okno ' + c);
    ui.close();
  }
}
setInterval(() => (window as any).bezOken || okna(), 4);

// ——— výbava ———
const leky = () => S.inv.filter(s => it(s).hp && it(s).cat === 'leky').sort((a, b) => it(b).hp! - it(a).hp!);
const jeStrelna = (s?: St | null) => !!s && !!it(s).ammo;
/** Co věc na těle udělá: hrubý odhad, jaký by si udělal člověk podle bublin. */
function cenaVeci(s: St): number {
  const d = it(s),
    q = 1 + (s.q || 0) * 0.13;
  let v = 0;
  if (d.dmg) v = (((d.dmg[0] + d.dmg[1]) / 2) * (d.ammo ? 1 : 1) * 10) / d.ap!;
  else v = (d.arm || 0) * 2 + (d.heat || 0) * (temp() < 0 ? 1.4 : 0.4) + (d.cap || 0) * 0.9 + (d.kg || 0) * -0.3;
  for (const [, x] of s.m || []) v += Math.abs(x) * 0.12;
  return v * q * (1 - Math.max(0, (s.o || 0) - 60) / 90);
}
function oblec() {
  const doma = G.isHome(),
    Q = doma ? [S.inv, S.store] : [S.inv];
  for (const L of Q)
    for (const s of [...L]) {
      const d = it(s);
      if (!d.slot) continue;
      if (d.slot === 'zbran') {
        const kam = d.ammo ? 'zbran2' : 'zbran';
        if (d.ammo && has(S.inv, d.ammo) + has(S.store, d.ammo) < 8) continue;
        const c = S.eq[kam];
        if (!c || cenaVeci(s) > cenaVeci(c) + 0.5) {
          take(L, s);
          if (c) add(doma ? S.store : S.inv, c);
          S.eq[kam] = s;
          s.n = 1;
          uz('nosit:' + s.i);
          nove('zbraň ' + d.cs);
        }
      } else {
        const c = S.eq[d.slot];
        if (d.slot === 'svetlo' ? !c : !c || cenaVeci(s) > cenaVeci(c) + 0.4) {
          take(L, s);
          if (c) add(doma ? S.store : S.inv, c);
          S.eq[d.slot] = s;
          s.n = 1;
          uz('nosit:' + s.i);
        }
      }
    }
  G.dress();
}

// ——— boj ———
/** Měření jednoho boje: co přišlo, co se dostalo přes pancíř, co hráč rozdal a co si zahojil. */
const M = { syr: 0, ran: 0, hoj: 0, dal: 0, utoku: 0, obal: false, stopa: [] as string[] };
function mer(F: any) {
  M.syr = M.ran = M.hoj = M.dal = M.utoku = 0;
  M.stopa.length = 0;
  if (M.obal) return;
  M.obal = true;
  const P = Object.getPrototypeOf(F),
    mz = P.meZasah,
    ha = P.harm,
    ra = P.rana,
    ite = P.item;
  P.meZasah = function (q: number, u: any, cr: any) {
    const h = S.hp;
    M.syr += q;
    const v = mz.call(this, q, u, cr);
    M.ran += Math.max(0, h - S.hp);
    return v;
  };
  P.rana = function (u: any, c: any, hit: any, k: any) {
    if (c === G.me) M.utoku++;
    return ra.call(this, u, c, hit, k);
  };
  P.harm = async function (u: any, k: number, cr: any, d: any) {
    const h = u.hp,
      v = await ha.call(this, u, k, cr, d);
    M.dal += Math.max(0, h - Math.max(0, u.hp));
    return v;
  };
  // kdyby se boj zasekl, je vidět, ve které funkci
  for (const k of [
    'done',
    'mateTurn',
    'foeTurn',
    'enemies',
    'blow',
    'yield',
    'dopad',
    'prchni',
    'krok',
    'strel',
    'udri',
    'attack',
    'udelej',
    'hod'
  ]) {
    const f = P[k];
    if (!f) continue;
    P[k] = function (...a: any[]) {
      const z = k + (a[0]?.name ? ':' + a[0].name : '');
      M.stopa.push(z);
      const v = f.apply(this, a),
        ven = () => {
          const i = M.stopa.lastIndexOf(z);
          if (i >= 0) M.stopa.splice(i, 1);
        };
      if (v && typeof v.then === 'function')
        return v.then(
          (x: any) => (ven(), x),
          (e: any) => (ven(), Promise.reject(e))
        );
      ven();
      return v;
    };
  }
  P.item = function (s: any) {
    const h = S.hp,
      v = ite.call(this, s);
    M.hoj += Math.max(0, S.hp - h);
    return v;
  };
}
export const nastavStyl = (s: Styl) => void (styl = s);
export async function boj() {
  Z.kde = 'boj';
  const F0 = G.F;
  if (!F0) return void (await pust());
  mer(F0);
  const h0 = S.hp,
    kdo = F0.foes.map(u => u.foe!.id + (u.elite ? '*' : '')).join('+'),
    n = F0.foes.length,
    hpS = F0.foes.reduce((a, u) => a + u.max, 0),
    v0 = S.stats.vyhry || 0,
    kde = G.floor ? 'dům' : 'venku';
  let kol = 0,
    i = 0;
  while (G.mode === 'boj' && i++ < 6000) {
    const F = G.F;
    if (!F || !F.my || F.busy || F.over) {
      await pust();
      if (i % 300 === 299) await spi(2);
      continue;
    }
    kol = Math.max(kol, F.round);
    await tah(F);
    await pust();
    if (kol > 60) {
      Z.chyby.push(
        'BOJ BEZ KONCE ' +
          kdo +
          ' ' +
          F.foes
            .map(u =>
              [
                u.foe!.id,
                Math.round(u.hp),
                u.dist(G.me),
                u.st,
                u.uteka ? 'utíká' : '',
                JSON.stringify(u.fx),
                Math.round(u.mor),
                u.pritel ? 'přítel' : ''
              ].join(':')
            )
            .join(' ') +
          ' klid=' +
          (F as any).klid +
          ' zbraň=' +
          (S.eq[S.hold]?.i || 'pěst')
      );
      {
        // co by kdo udělal: dráha, příměří, kdo kde stojí a jeden zapsaný tah soupeřů
        const X = F as any,
          L0: string[] = [];
        for (const k of ['krok', 'udri', 'strel', 'zlomi', 'prchni', 'uhnou']) {
          const f = X[k];
          X[k] = (...a: any[]) => {
            L0.push(k + '(' + (a[0]?.id || '') + (Array.isArray(a[1]) ? ' ' + a[1] : '') + ')');
            return f.apply(X, a);
          };
        }
        const pred = F.foes.map(
          u =>
            `${u.id}@${u.x},${u.z} cesta ${JSON.stringify(X.cestaK(u, X.koho(u), true))} ap ${u.foe!.ap} step ${u.foe!.step} ai ${u.foe!.ai} raid ${!!u.raid}`
        );
        Z.chyby.push(
          'ROZBOR ' +
            pred.join(' ; ') +
            ` | já ${G.me.x},${G.me.z} klid ${X.klid} drží ${S.hold} ${JSON.stringify(S.eq[S.hold])} cena ${F.cost()} | lidé ` +
            G.units
              .filter(u => u.st !== 'mrtvy')
              .map(u => `${u.id.slice(0, 14)}:${u.side}:${u.st}@${u.x},${u.z}`)
              .join(' ') +
            ' | umí ' +
            F.umi()
              .filter(t => t.ok)
              .map(t => t.id)
              .join() +
            ' | parta ' +
            F.mates.map(u => `${u.x},${u.z}`).join(' ')
        );
        await F.done();
        await pust();
        Z.chyby.push('TAH ' + L0.join(' ').slice(0, 500) + ' → ' + F.foes.map(u => `${u.x},${u.z}`).join(' '));
      }
      if (!Z.udal.mapa) {
        ud('mapa');
        const L = G.lvl,
          m: string[] = [];
        for (let z = G.me.z - 7; z <= G.me.z + 7; z++) {
          let t = '';
          for (let x = G.me.x - 7; x <= G.me.x + 7; x++) {
            const u = F.foes.find(q => q.x === x && q.z === z);
            t +=
              (L.in(x, z) ? (['.', '|', '/', '|', 'o', '+'][L.ww[L.i(x, z)]] ?? '?') : ' ') +
              (x === G.me.x && z === G.me.z
                ? '@'
                : u
                  ? u.foe!.id[0].toUpperCase()
                  : !L.in(x, z)
                    ? ' '
                    : L.solid[L.i(x, z)]
                      ? L.low[L.i(x, z)]
                        ? 'n'
                        : '#'
                      : L.wn[L.i(x, z)]
                        ? '^'
                        : '_');
          }
          m.push(t);
        }
        Z.chyby.push(
          'MAPA ' +
            (G.floor ? G.floor.b.kind + ' ' + G.floor.f : 'ulice') +
            ' ap ' +
            F.ap +
            ' los ' +
            F.foes
              .map(
                u =>
                  L.los([G.me.x, G.me.z], [u.x, u.z]) +
                  ' ' +
                  F.chance(u) +
                  ' ' +
                  JSON.stringify(
                    L.path([u.x, u.z], [G.me.x, G.me.z], { near: true, shut: true, busy: (x: number, z: number) => F.occ(x, z) })?.length
                  )
              )
              .join(', ') +
            '\n' +
            m.join('\n')
        );
      }
      F.end('robot');
      break;
    }
  }
  if (G.mode === 'boj')
    Z.chyby.push(
      `BOJ VISÍ ${kdo} my=${G.F?.my} busy=${G.F?.busy} konec=${G.F?.over} kolo=${G.F?.round} hp=${Math.round(S.hp)} zámek=${G.lock} okno=${ui.cur} stopa=${M.stopa.join('>')} soupeři=${G.F?.foes.map(u => u.st + Math.round(u.hp)).join()} parta=${(G.F as any)?.mates?.length}`
    );
  cas(12 + kol * 9);
  const vyhra = (S.stats.vyhry || 0) > v0;
  Z.boje.push([
    dayN(),
    S.lvl,
    kdo,
    n,
    Math.round(h0),
    Math.round(Math.max(0, S.hp)),
    maxHp(),
    kol,
    vyhra ? 1 : S.hp > 0 && (G.mode as string) !== 'konec' ? 2 : 0,
    kde,
    G.c.danger,
    Math.round(hpS),
    Math.round(M.syr),
    Math.round(M.ran),
    M.utoku,
    Math.round(M.dal),
    Math.round(M.hoj),
    Math.round(mod('arm')),
    S.eq[S.hold]?.i || 'pěst'
  ]);
  if (vyhra) oblec();
}
async function tah(F: NonNullable<Hra['F']>) {
  const ap0 = F.ap,
    hp = S.hp / maxHp(),
    L = F.foes.filter(u => u.st !== 'mrtvy'),
    op = styl === 'opatrny',
    lek = leky()[0];
  if (!L.length) return void (await F.done());
  if (hp < (op ? 0.5 : 0.36) && lek && F.ap >= (um('lecObvaz') ? 1 : 3)) {
    uz('v boji:' + lek.i);
    F.item(lek);
    return;
  }
  if (hp < (op ? 0.34 : 0.18) && F.canFlee() && F.ap >= 2) {
    ud('útěk z boje');
    return F.flee();
  }
  const U = F.umi().filter(t => t.ok),
    maU = (id: string) => U.find(t => t.id === id);
  if (hp < 0.35 && maU('zmiz')) return void (uz('um:zmiz'), await F.udelej('zmiz'));
  for (const id of ['signal', 'kulomet', 'vstan', 'has', 'papir', 'pozdrav'])
    if (maU(id) && (id !== 'signal' || L.length > 1 || hp < 0.5)) return void (uz('um:' + id), await F.udelej(id));
  if (hp < 0.45 && maU('dost')) return void (uz('um:dost'), await F.udelej('dost'));
  if (styl === 'kupec' && maU('uplatek') && S.rub > 80 && r.ch(0.5)) return void (uz('um:uplatek'), await F.udelej('uplatek'));
  // hodit do hloučku
  const H = S.inv.find(s => ['granat', 'molotov', 'dynamit', 'kourovka'].includes(s.i));
  if (H && F.ap >= it(H).ap! && it(H).dmg) {
    const c = L.map(u => [u, L.filter(q => Math.hypot(q.x - u.x, q.z - u.z) < 1.9).length] as [Unit, number]).sort((a, b) => b[1] - a[1])[0];
    if ((c[1] > 1 || c[0].max > 110) && c[0].dist(G.me) > 2.6 && Math.hypot(c[0].x - G.me.x, c[0].z - G.me.z) < it(H).rng!) {
      uz('hod:' + H.i);
      F.hazi = H;
      await F.hod(c[0].x, c[0].z);
      if (F.hazi) F.hazi = null;
      else return;
    }
  }
  // zbraň a cíl s nejlepším poměrem
  let nej: { s: 'zbran' | 'zbran2'; u: Unit; v: number; ch: number } | null = null;
  const ma = S.hold;
  for (const s of ['zbran', 'zbran2'] as const) {
    S.hold = s;
    // prázdná zbraň znamená pěsti; to jen v první ruce
    if (S.eq[s] && !F.w() && s === 'zbran2') continue;
    const d = F.d();
    if (d.ammo && F.w() && F.nabito(F.w()!) < (d.use || 1) && F.ap < F.prebitAp() + 1) continue;
    for (const u of L) {
      let ch = F.chance(u),
        k = 1;
      if (!ch && (d.rng || 1) <= 2) {
        const p = G.lvl.path([G.me.x, G.me.z], [u.x, u.z], { boj: true, busy: (x: number, z: number) => F.occ(x, z), shut: true });
        if (!p) continue;
        k = p.length + F.cost() <= F.ap ? 0.7 : 0.32 / (1 + p.length / 12);
        ch = 72;
      }
      if (!ch) continue;
      const [a, b] = F.odhad(u),
        e = (a + b) / 2,
        zab = Math.min(1.5, 0.75 + (e / Math.max(1, u.hp)) * 0.7);
      const v = ((ch / 100) * Math.min(e, u.hp + 6) * zab * k) / F.cost();
      if (!nej || v > nej.v) nej = { s, u, v, ch };
    }
  }
  S.hold = ma;
  if (nej) {
    if (S.hold !== nej.s) {
      S.hold = nej.s;
      F.calc();
    }
    if (F.ap >= F.cost() || (F.d().ammo && F.ap >= F.prebitAp())) {
      const hp0 = nej.u.hp;
      await F.attack(nej.u);
      if (S.eq[S.hold]) uz('zbraň:' + S.eq[S.hold]!.i);
      if (F.over || F.ap !== ap0 || nej.u.hp !== hp0) return;
    } else if ((F.d().rng || 1) <= 2 && nej.u.dist(G.me) > 1) {
      // aspoň dojít blíž
      await F.attack(nej.u);
      if (F.over || F.ap !== ap0) return;
    }
  }
  if (F.my && !F.over && !F.busy) await F.done();
}

// ——— tělo a růst ———
const NEJDU = (): boolean => S.hp < maxHp() * (styl === 'opatrny' ? 0.55 : 0.42) || S.nrg < 24 || S.warm < 28 || S.food < 14 || S.water < 14;
async function potreby() {
  Z.kde = 'potreby';
  const Q = () => (G.isHome() ? [...S.inv, ...S.store] : S.inv);
  for (const [co, klic] of [
    ['food', 'food'],
    ['water', 'water']
  ] as const)
    for (let i = 0; i < 9 && S[co] < 52; i++) {
      const L = Q()
        .filter(s => (s.i === 'esus' && co === 'food') || (it(s) as any)[klic] > 0)
        .sort((a, b) => ((it(b) as any)[klic] || 30) / (it(b).val + 1) - ((it(a) as any)[klic] || 30) / (it(a).val + 1));
      if (!L.length) break;
      uz('jíst:' + L[0].i);
      if (!G.use(L[0])) break;
    }
  for (let i = 0; i < 4 && S.hp < maxHp() * 0.6; i++) {
    const s = Q()
      .filter(s => it(s).cat === 'leky' && it(s).hp)
      .sort((a, b) => it(a).val - it(b).val)[0];
    if (!s) break;
    uz('léčit:' + s.i);
    if (!G.use(s)) break;
  }
  for (const u of S.uc) {
    const lek = ({ krvaci: 'obvaz', zlom: 'dlaha', nachlaz: 'prasky', otrava: 'uhlicko', nakaza: 'penicilin' } as any)[u.id],
      s = lek && Q().find(x => x.i === lek);
    if (s) {
      uz('léčit:' + lek);
      G.use(s);
    }
  }
  if (S.rad > 40) {
    const s = Q().find(x => it(x).rad && it(x).rad! < 0) || Q().find(x => ['jod', 'vodka'].includes(x.i));
    if (s) G.use(s);
  }
  await pust();
}
/** Věci venku: studna, když je žízeň, a občas cokoliv, co je po cestě. */
let venkuNaposled = 0;
async function venku(jenVoda = false) {
  if (G.floor || G.mode !== 'volno') return false;
  const L = okolo(G, jenVoda ? 60 : 9).filter(z => !z.d.ne?.(G, z.p) && (!jenVoda || ['studna', 'pumpa', 'automat'].includes(z.p.k)));
  for (const z of L.slice(0, jenVoda ? 3 : 1)) {
    const D = dlazdice(z.p).filter(p => G.lvl.free(...p));
    if (!D.length || !(await jdi(D, false, () => {}, 900)) || G.mode !== 'volno' || G.floor) continue;
    void pouzijVenku(G, z.i);
    await klid(300);
    cas(6);
    uz('venku:' + z.p.k);
    return true;
  }
  return false;
}
const VLASTNOST: Record<Styl, any[]> = {
  opatrny: ['mrs', 'ste', 'vyd', 'mrs', 'roz'],
  rvac: ['sil', 'vyd', 'sil', 'mrs'],
  kupec: ['vyr', 'vyd', 'ste', 'mrs'],
  stavitel: ['roz', 'vyd', 'sil', 'mrs'],
  nahodny: ['sil', 'mrs', 'vyd', 'roz', 'vyr', 'ste'],
  poutnik: ['vyd', 'mrs', 'sil', 'vyr'],
  domased: ['roz', 'vyd', 'sil', 'mrs']
};
function rust() {
  while (S.pasB! > 0) {
    const V = (styl === 'nahodny' ? VLASTNOST.nahodny : VLASTNOST[styl]).filter(k => (S.a as any)[k] < 10);
    if (!V.length) break;
    (S.a as any)[r.pick(V)]++;
    S.pasB!--;
  }
  while (S.pts > 0) {
    const a = styl === 'nahodny' ? r.pick(VLASTNOST.nahodny) : VLASTNOST[styl][S.lvl % VLASTNOST[styl].length];
    if (!S.pick?.length) S.pick = G.offer();
    (S.a as any)[a] = Math.min(14, (S.a as any)[a] + 1);
    const p = r.pick(S.pick!);
    S.perks[p] = (S.perks[p] || 0) + 1;
    S.pts--;
    S.pick = undefined;
    cas(20);
  }
  while (S.volby.length) {
    const [d, p] = S.volby[0],
      V = dvojice(d as Dov, p).filter(s => !um(s.id));
    if (!V.length) {
      S.volby.shift();
      continue;
    }
    const s = r.pick(V);
    if (!VYV.vezmi(s.id)) S.volby.shift();
    uz('schopnost:' + s.id);
    nove('schopnost ' + s.cs);
    cas(25);
  }
  const C = CESTY.filter(VYV.cestaJde);
  if (C.length) {
    const c = r.pick(C);
    S.cesty.push(c.id);
    uz('cesta:' + c.id);
    nove('cesta ' + c.cs);
  }
}

/** Kolik lidí se jménem hráč má: s sebou i doma. */
const jmen = () => S.parta.length + Object.values(S.cities).reduce((a: number, c: any) => a + c.crew.length, 0);
/** Vchod, který jde právě teď opravit: napřed svůj, pak zabrané. */
function kOprave(): [number, number] | null {
  const c = G.c;
  for (const k of [c.base.b + '/' + c.base.sec, ...Object.keys(c.houses).filter(k => c.houses[k].mine)]) {
    const [b, s] = k.split('/').map(Number);
    if (G.city.blds[b] && !opraveny(c.houses[k]) && !opravitJde(G, b, s)) return [b, s];
  }
  return null;
}
const cenaD = ([b, s]: [number, number], co: 'el' | 'top') => {
  const B = G.city.blds[b];
  return cenaOpravy(G.c, co, B.top?.[s] ?? B.floors, jeDum(B));
};
/** Opraví proud a topení, na co má materiál. */
function opravuj() {
  for (let i = 0; i < 4; i++) {
    const D = kOprave();
    if (!D) return;
    const h = G.c.houses[D[0] + '/' + D[1]],
      co = (['el', 'top'] as const).find(k => !h?.[k] && G.can(cenaD(D, k)));
    if (!co || !opravVchod(G, D[0], D[1], co)) return;
    G.lit();
    nove(co === 'el' ? 'proud v domě' : 'topení v domě');
    ud('opravy domu');
    cas(9);
  }
}
/** Kdo staví, ten si doma přistaví dům, sotva na něj má. */
function postavDum() {
  if (!jeStavitel() || zije(G.c) < 6) return;
  const d = r.shuf(STAVENI.filter(d => !stavetNejde(G, d)))[0],
    q = d && pozemky(G, d, 3)[0];
  if (!q || !zacniStavbu(G, d, q)) return;
  if (G.floor) G.prekresli();
  else G.obnovVen();
  G.yard?.setZone();
  nove('stavba: ' + d.cs);
  cas(30);
}
/** Co chybí na nejbližší stanici, opravu domu a stroj: podle toho se rozebírá a nakupuje. */
function chybi(): Record<string, number> {
  const o: Record<string, number> = {},
    c = G.c,
    P = (L: [string, number][]) => {
      for (const [i, n] of L) {
        const x = n - has(S.inv, i) - has(S.store, i);
        if (x > 0) o[i] = Math.max(o[i] || 0, x);
      }
    };
  let n = 0;
  for (const id of STANICE[styl]) {
    const st = STATIONS.find(s => s.id === id)!,
      l = c.stations[id] || 0;
    if (l >= st.cost.length || (l && dayN() < 6)) continue;
    P(st.cost[l]);
    if (++n >= 2) break;
  }
  const D = kOprave();
  if (D) for (const co of ['el', 'top'] as const) if (!c.houses[D[0] + '/' + D[1]]?.[co]) P(cenaD(D, co));
  if (jeStavitel() || dayN() > 8) for (const k of ['pec', 'kulomet', 'kotel']) if (!G.yard?.tally(k)) P(cenaStroje(k as any) as any);
  return o;
}
// ——— domy ———
const NECHAT = new Set([
  'drat',
  'klice',
  'paklice',
  'pacidlo',
  'propustka',
  'razitko',
  'granat',
  'molotov',
  'dynamit',
  'svetlice',
  'maska',
  'filtr',
  'varic',
  'naradi'
]);
/** Vezme z krabice, co se vyplatí nést. */
function ber(L: St[]) {
  const plno = () => kg() > maxKg() - 0.6;
  for (const s of [...L].sort((a, b) => val(b) / (it(b).kg * b.n + 0.1) - val(a) / (it(a).kg * a.n + 0.1))) {
    if (plno() && it(s).kg > 0.15) {
      // vyměnit nejhorší za lepší
      const x = S.inv
        .filter(q => !it(q).slot && !NECHAT.has(q.i) && it(q).kg > 0.2)
        .sort((a, b) => val(a) / (it(a).kg * a.n) - val(b) / (it(b).kg * b.n))[0];
      if (!x || val(x) / (it(x).kg * x.n) > (val(s) / (it(s).kg * s.n)) * 0.7) continue;
      take(S.inv, x);
    }
    const volno = Math.max(1, Math.floor((maxKg() - kg()) / Math.max(0.01, it(s).kg))),
      x = take(L, s, Math.min(s.n, volno));
    if (x) {
      add(S.inv, x);
      uz('našel:' + x.i, x.n);
      if (it(x).q >= 3 || x.jm) nove('věc ' + it(x).cs);
    }
  }
}
async function schranky(byt?: number) {
  Z.kde = 'schranky';
  const F = G.floor!;
  for (const b of G.lvl.boxes.filter(b => !G.opened(b) && !G.isStore(b) && b.room != null && (byt === undefined || F.rooms[b.room].flat === byt))) {
    if (G.mode !== 'volno' || G.floor !== F) return;
    if (byt === undefined && F.rooms[b.room!].flat > 0 && !F.b.styl) continue;
    void G.search(b);
    await klid(400);
    cas(3.5);
    // trezor: dokud je čím a šance za to stojí
    if (b.tbl === 'trezor' && !G.c.boxes[b.id])
      for (let i = 0; i < 6 && G.mode === 'volno' && G.floor === F; i++) {
        const o = UM.trezor(G)
          .filter(o => !o.no && (o.p ?? 100) > 15)
          .sort((a, b) => (b.p ?? 100) - (a.p ?? 100))[0];
        if (!o) break;
        uz('trezor:' + o.id);
        ui.close();
        const ok = await G.trezorDo(b, o.id);
        cas(4);
        await pust();
        if (!ok) continue;
        void G.search(b, false, true);
        await klid(400);
        cas(3.5);
        break;
      }
    if (G.mode !== 'volno') return;
    const L = G.c.boxes[b.id];
    ui.close();
    if (L) ber(L);
  }
  // nábytek na prkna a součástky, když jsou potřeba
  if (Object.keys(chybi()).some(i => ['prkna', 'soucastky', 'hrebiky', 'latka', 'drat'].includes(i)))
    for (const b of G.lvl.boxes.filter(b => b.room != null && G.scrap(b) && G.opened(b) && G.empty(b)).slice(0, 3)) {
      if (G.mode !== 'volno' || G.floor !== F || kg() > maxKg() * 0.9) break;
      void G.takeApart(b);
      await klid(400);
      cas(5);
      ud('rozebráno');
    }
  // pytle po padlých
  for (const [k, L] of Object.entries(G.c.boxes)) if (k.startsWith('pytel') && k.includes('|' + F.lvl.id + '|') && L.length) ber(L);
}
const nepratele = () => G.units.filter(u => u.side === 'zly' && u.st !== 'mrtvy' && u.vis);
/** Projde patro: dveře, soupeři, krabice. */
async function patro() {
  Z.kde = 'patro';
  const F = G.floor!,
    c = G.c;
  if (F.b.styl && !obytny(F.b)) await schranky();
  for (const d of G.lvl.doors.filter(d => d.kind === 'byt') as Door[]) {
    if (G.mode !== 'volno' || G.floor !== F || NEJDU() || kg() > maxKg() * 1.08) return;
    const klic = [F.b.id, F.sec, F.f, d.flat].join('/');
    if (c.own.includes(klic) || (d.brick && !r.ch(0.15))) continue;
    if (!d.open) {
      const T = G.doorTiles(d).filter(p => G.lvl.free(...p));
      if (!T.length || !(await jdi(T, false))) continue;
      if (G.mode !== 'volno') return;
      if (styl !== 'rvac' || r.ch(0.4)) {
        const v = await G.doorDo(d, 'zvonit');
        cas(3);
        // opatrný nechodí tam, kde to šramotí, když na to nemá
        if (v === 'nekdo' && (styl === 'opatrny' || S.hp < maxHp() * 0.6) && r.ch(0.55)) continue;
      }
      for (let i = 0; i < 5 && !d.open && (G.mode as string) === 'volno'; i++) {
        const O = UM.dvere(G, d).filter(o => !o.no && o.id !== 'zvonit' && (o.p === undefined || o.p > 15));
        if (!O.length) break;
        const o = (r.ch(0.75) ? O.sort((a, b) => (b.p ?? 100) - (b.zle ? 25 : 0) - ((a.p ?? 100) - (a.zle ? 25 : 0)))[0] : r.pick(O))!;
        uz('dveře:' + o.id);
        await G.doorDo(d, o.id);
        cas(4);
        await pust();
      }
      if (d.open) ud('bytů otevřeno');
      else {
        ud('byt neotevřen');
        continue;
      }
    }
    await klid(60);
    if ((G.mode as any) === 'boj') await boj();
    if (G.mode !== 'volno' || G.floor !== F) return;
    // vejít dovnitř; kdo tam je, ten se ozve
    const M = F.rooms
      .filter(q => q.flat === d.flat)
      .flatMap(q => q.cells)
      .filter(p => G.lvl.free(...p));
    if (M.length) await jdi(r.pick(M), false);
    if ((G.mode as string) === 'boj') await boj();
    if (G.mode !== 'volno' || G.floor !== F) return;
    // s lidmi se dá mluvit
    const n = G.units.find(u => u.side === 'npc' && u.npc && !u.crew && F.room(u.x, u.z)?.flat === d.flat);
    if (n) await rozhovor(n);
    await schranky(d.flat);
    if ((G.mode as any) === 'boj') await boj();
  }
}
async function rozhovor(u: Unit) {
  Z.kde = 'rozhovor';
  if (G.mode !== 'volno') return;
  await jdi([u.x, u.z], true);
  if (G.mode !== 'volno') return;
  mackat = false;
  try {
    G.talk(u);
    nove('rozhovor');
    ud('rozhovorů');
    // koho má kam uložit, toho zkusí přibrat
    const M = moznosti(G, u).filter(m => !m.off),
      nab = M.find(m => (m.id === 'nabrat' || m.id === 'plat') && (m.p ?? 100) > 24),
      prani = M.find(m => m.id === 'prani');
    if (prani && r.ch(0.7)) {
      ud('přání splněno');
      odpovez(G, u, 'prani');
    } else if (nab && r.ch(styl === 'nahodny' ? 0.4 : 0.85)) {
      const n0 = jmen();
      odpovez(G, u, nab.id);
      ud(jmen() > n0 ? 'nábor vyšel' : 'nábor nevyšel');
      if (jmen() > n0) nove('parťák ' + jmen());
    }
    for (let i = 0; i < 4 && ui.cur === 'talk'; i++) {
      const B = [...ui.wn.querySelectorAll('button')].filter((b: any) => !b.disabled && b.offsetParent && !b.classList.contains('x'));
      if (!B.length) break;
      klik(r.pick(B) as Element);
      cas(6);
      await pust();
      await spi(1);
    }
    if (ui.cur && ui.cur !== 'dead') ui.close();
  } catch (e: any) {
    Z.chyby.push('ROZHOVOR ' + (e.stack || e).slice(0, 300));
  }
  mackat = true;
  await klid(60);
}
async function dum(e: any) {
  Z.kde = 'dum';
  const c = G.c;
  if (!(await jdi(e.out, false, () => G.enter(e), 1500))) return false;
  await klid();
  if (G.mode === 'boj') return true;
  if (!G.floor) return false;
  const B = G.floor.b;
  nove('dům ' + B.kind);
  ud('domů');
  const h = G.house(B.id, G.floor.sec);
  void h;
  let max = 14;
  while (G.floor && G.mode === 'volno' && max-- > 0) {
    await patro();
    if (G.mode !== 'volno' || !G.floor) break;
    await potreby();
    rust();
    // při potřebách mohl robot z domu vyjít
    const F = G.floor;
    if (!F) break;
    const horni = !F.up,
      silny = S.lvl >= 4 + c.danger || styl === 'rvac';
    if (NEJDU() || kg() > maxKg() * 0.97 || horni) break;
    // nejvyšší patro patří domovníkovi: tam se chodí, až na to je
    if (F.f + 1 >= (B.top?.[F.sec] ?? B.floors) - 1 && !silny && r.ch(0.8)) break;
    G.stairs(true);
    await klid();
    cas(2);
  }
  while (G.floor && G.mode === 'volno' && G.floor.f > 0) {
    G.stairs(false);
    await klid();
    cas(1.5);
  }
  if (G.floor && G.mode === 'volno') {
    G.exit();
    await klid();
  }
  return true;
}

// ——— doma ———
async function domu() {
  Z.kde = 'domu';
  const c = G.c;
  if (G.isHome()) return true;
  if (G.floor && !(G.floor.b.id === c.base.b && G.floor.sec === c.base.sec)) {
    while (G.floor && G.mode === 'volno' && G.floor.f > 0) {
      G.stairs(false);
      await klid();
    }
    while (G.floor && G.mode === 'volno' && G.floor.f < 0) {
      G.stairs(true);
      await klid();
    }
    if (G.mode !== 'volno') return false;
    if (G.floor) G.exit();
    await klid();
  }
  if (G.mode !== 'volno') return false;
  if (!G.floor) {
    const e = G.city.entries.find(e => e.b === c.base.b && e.sec === c.base.sec);
    if (!e || !(await jdi(e.out, false, () => G.enter(e), 1500))) return false;
    await klid();
  }
  let g = 24;
  while (G.floor && G.mode === 'volno' && G.floor.f !== c.base.floor && g-- > 0) {
    G.stairs(G.floor.f < c.base.floor);
    await klid();
    cas(1.5);
  }
  if (!G.floor || G.mode !== 'volno') return false;
  const M = G.floor.rooms
    .filter(q => q.flat === c.base.flat && q.type !== 'koupelna')
    .flatMap(q => q.cells)
    .filter(p => G.lvl.free(...p));
  // nejbližší políčko může být zastavěné nábytkem, tak se zkusí další
  M.sort((a, b) => Math.hypot(a[0] - G.me.x, a[1] - G.me.z) - Math.hypot(b[0] - G.me.x, b[1] - G.me.z));
  for (const c of M.slice(0, 12)) if (G.isHome() || (await jdi(c, false))) break;
  return G.isHome();
}
const STANICE: Record<Styl, string[]> = {
  opatrny: ['kamna', 'lekar', 'palanda', 'ponk', 'sici', 'truhlik', 'zbrojnice', 'vysilacka', 'generator'],
  rvac: ['kamna', 'ponk', 'zbrojnice', 'palanda', 'lekar', 'sici', 'truhlik', 'generator', 'vysilacka'],
  kupec: ['kamna', 'palanda', 'vysilacka', 'truhlik', 'ponk', 'sici', 'lekar', 'zbrojnice', 'generator'],
  stavitel: ['kamna', 'ponk', 'palanda', 'generator', 'zbrojnice', 'truhlik', 'sici', 'lekar', 'vysilacka'],
  nahodny: ['kamna', 'ponk', 'palanda', 'zbrojnice', 'lekar', 'truhlik', 'sici', 'vysilacka', 'generator'],
  poutnik: ['kamna', 'vysilacka', 'ponk', 'palanda', 'lekar', 'truhlik', 'sici', 'zbrojnice', 'generator'],
  domased: ['kamna', 'ponk', 'palanda', 'generator', 'zbrojnice', 'truhlik', 'sici', 'lekar', 'vysilacka']
};
const DOKUP: [string, number][] = [
  ['obvaz', 4],
  ['voda', 5],
  ['tusonka', 4],
  ['drat', 6],
  ['naboje9', 24],
  ['naboje12', 12],
  ['naboje762', 20]
];
async function doma() {
  Z.kde = 'doma';
  if (!(await domu())) return;
  cas(25);
  const c = G.c;
  // vyložit
  for (const s of [...S.inv]) {
    const d = it(s),
      nech = NECHAT.has(s.i) ? 8 : d.cat === 'naboje' ? 60 : d.cat === 'leky' ? 4 : d.food || d.water ? 3 : 0;
    if (s.n > nech) {
      const x = take(S.inv, s, s.n - nech);
      if (x) add(S.store, x);
    }
  }
  await potreby();
  rust();
  oblec();
  // stanice
  for (const id of STANICE[styl]) {
    const st = STATIONS.find(s => s.id === id)!,
      l = c.stations[id] || 0;
    if (l >= st.cost.length || (l && r.ch(0.5))) continue;
    if (await G.build(id)) {
      nove('stanice ' + st.cs + (l ? ' ' + (l + 1) : ''));
      cas(12);
    }
  }
  opravuj();
  postavDum();
  await dilna();
  await vareni();
  oblec();
  for (const q of c.crew) if (!q.job || (q.job as string) === 'nic') q.job = r.pick(Object.keys(JOBS)) as any;
  // nástěnka
  for (const j of G.jobs2()) {
    if (!j.on && r.ch(0.7)) G.jobTake(j);
    if (j.on && G.jobHave(j) >= j.n) {
      G.jobDone(j);
      ud('zakázky z nástěnky');
      nove('zakázka');
    }
  }
  if (jeStavitel() || r.ch(0.25)) dvur();
  G.checkGoals();
  // spánek
  const h = (S.t % 1440) / 60;
  if (S.nrg < 45 || h > 20.5 || h < 5 || S.hp < maxHp() * 0.5) {
    await potreby();
    denik();
    await G.sleep(8);
    ud('spánků');
    cas(8);
    await klid(300);
    await potreby();
  }
  // s sebou
  for (const [i, n] of DOKUP) {
    const x = n - has(S.inv, i),
      s = S.store.find(q => q.i === i);
    if (x > 0 && s) {
      const y = take(S.store, s, Math.min(s.n, x));
      if (y) add(S.inv, y);
    }
  }
}
async function dilna() {
  Z.kde = 'dilna';
  let n = 0;
  const L = RECEPTY.filter(x => !DI.brani(G, x));
  for (const x of r.shuf(L)) {
    if (n >= 5) break;
    const d = ITEMS[x.out],
      mam = has(S.inv, x.out) + has(S.store, x.out);
    if (d.slot) {
      const k = d.slot === 'zbran' ? (d.ammo ? 'zbran2' : 'zbran') : d.slot,
        c = S.eq[k as 'zbran'];
      if (mam || (c && cenaVeci({ i: x.out, n: 1 } as St) <= cenaVeci(c) + 0.5)) continue;
    } else if (mam >= (d.cat === 'naboje' ? 40 : d.cat === 'leky' ? 6 : 3)) continue;
    if (DI.brani(G, x)) continue;
    if (DI.vyrob(G, x)) {
      n++;
      uz('vyrobit:' + x.id);
      nove('výroba ' + d.cs);
      cas(8);
    }
  }
  for (const s of Object.values(S.eq)) if (s && (s.o || 0) > 45 && !DI.braniOprave(G, s) && DI.oprav(G, s)) uz('oprava');
  await pust();
}
async function vareni() {
  Z.kde = 'vareni';
  if (!HR.ohen(G)) return;
  for (let i = 0; i < 2 && has(S.inv, 'esus') < 3; i++) {
    const Q = HR.zasoby(G).filter(x => x.n > 0 && x.i !== 'sekera');
    if (!Q.length) return;
    const L = r
        .shuf(Q)
        .slice(0, r.int(1, 3))
        .map(x => x.i),
      j = HR.uvar(G, L);
    if (j) {
      uz('vařit:' + j.id);
      nove('jídlo ' + j.cs);
      cas(10);
    }
  }
}
// ——— dvůr ———
const STAVBY = [
  'kulomet',
  'pec',
  'kreslirna',
  'ustav',
  'kotel',
  'sklad',
  'dilna',
  'sloup',
  'katr',
  'kulomet',
  'reflektor',
  'zed',
  'zed',
  'zed',
  'vez',
  'elektro',
  'kulomet',
  'sirena',
  'opravna',
  'municka',
  'delo'
];
function dvur() {
  const Y = G.yard;
  if (!Y) return;
  for (const m of Y.y.m) {
    if (m.hp <= 0) G.fix(m);
    if (m.k === 'kulomet' && (m.am || 0) < 12) {
      const n = Math.min(36, has(S.store, 'naboje762') + has(S.inv, 'naboje762'));
      if (n > 5) {
        spend([S.store, S.inv], 'naboje762', n);
        m.am = (m.am || 0) + n;
      }
    }
  }
  // výzkum: co je hotové, vybrat, výkresy a suroviny doplnit z ruky
  if (Y.tally('ustav') && !cil()) {
    const u = VYZKUM.filter(u => !u.nek && otevreny(u)).sort((a, b) => a.n * a.b.length - b.n * b.b.length)[0];
    if (u && zarad(u.id)) uz('výzkum');
  }
  for (const m of Y.y.m) {
    if (m.hp <= 0 || m.k === 'sklad' || m.k === 'kulomet') continue;
    const o = Y.rec(m)?.out,
      n = Math.floor(m.out || 0);
    if (o && n > 0) {
      add(S.store, mk(o, n));
      m.out -= n;
      ud('z dvora ' + o, n);
    }
    if (['kreslirna', 'ustav', 'pec', 'kotel'].includes(m.k)) Y.naplnit(m);
  }
  for (const k of STAVBY) {
    if (Y.tally(k) >= STAVBY.filter(x => x === k).length + Math.floor(dayN() / 8)) continue;
    const C = cenaStroje(k as any);
    if (!C.length || !G.can(C) || !umiStavet(k)) continue;
    const e = G.city.entries.find(e => e.b === G.c.base.b && e.sec === G.c.base.sec)!;
    let ok = false;
    for (let q = 3; q < 26 && !ok; q++)
      for (let i = 0; i < 14 && !ok; i++) {
        const x = Math.round(e.out[0] + r.f(-q, q)),
          z = Math.round(e.out[1] + r.f(-q, q));
        if (Y.why(k as any, x, z, 0)) continue;
        if (Y.cells({ k, x, z, r: 0 }).some(([a, b]) => Y.at.has(b * 1000 + a))) continue;
        G.pay(C);
        const m = Y.put(k as any, x, z, 0);
        if (k === 'kulomet') m.am = 0;
        ok = true;
        uz('stroj:' + k);
        nove('stroj ' + Y.def(k).cs);
        cas(20);
      }
    if (r.ch(0.4)) break;
  }
  Y.index();
}

// ——— trh a cesty ———
async function trh() {
  Z.kde = 'trh';
  const t = G.city.spots.find(s => s.t === 'trh');
  if (!t || G.mode !== 'volno') return false;
  if (G.floor) {
    G.exit();
    await klid();
  }
  if (G.floor || !(await jdi([t.x, t.z], true, () => {}, 1500)) || G.mode !== 'volno') return false;
  nove('trh');
  cas(40);
  const r0 = S.rub;
  // prodat, co doma jen leží
  for (const [L, k] of [
    [S.inv, 'batoh'],
    [S.store, 'sklad']
  ] as const)
    for (const s of [...L]) {
      const d = it(s),
        nech = (d.cat as string) === 'cennost' ? 0 : d.slot ? 0 : d.cat === 'material' ? 25 : 8;
      if (d.zvl || s.jm || (d.slot && s.n < 1) || d.cat === 'naboje' || d.cat === 'leky') continue;
      if (d.slot && val(s) > 60 && r.ch(0.5)) continue;
      if (s.n > nech) OB.prodat(G, s, s.n - nech, k);
    }
  ud('trh vydělal', S.rub - r0);
  // koupit, co chybí
  for (const [i, n] of DOKUP) {
    const x = n - has(S.inv, i);
    // kupuje jen to, co na tržišti opravdu leží
    if (x > 0 && RADKY.some(z => z.i === i) && OB.cenaKoupe(i, x) < S.rub * 0.35) {
      const m = OB.koupit(G, i, x, 'batoh');
      if (m) uz('koupit:' + i, m);
    }
  }
  for (const [i, n] of Object.entries(chybi())) {
    if (!RADKY.some(z => z.i === i)) continue;
    const m = Math.min(n, OB.naSklade(i));
    if (m > 0 && OB.cenaKoupe(i, m) < S.rub * 0.4) {
      const x = OB.koupit(G, i, m, 'sklad');
      if (x) uz('koupit:' + i, x);
    }
  }
  if (OB.znamPult()) {
    const P = OB.podPultem();
    for (const x of P.L) {
      const c = x.c;
      if (c && c < S.rub * 0.5 && r.ch(0.3)) {
        const v = OB.koupPult(G, x, 'batoh');
        ud('pod pultem ' + v);
        break;
      }
    }
  }
  // zakázky
  // slíbí jen to, co má po ruce: zakázku naslepo by nesplnil a jen platil pokuty
  for (const z of OB.nabidky())
    if (OB.poRuce(z.i) >= z.n && r.ch(styl === 'kupec' ? 0.6 : 0.2) && OB.mojeZak().length < 2) (OB.vezmiZak(G, z, 'sklad'), ud('zakázek vzato'));
  for (const z of [...OB.mojeZak()]) if (OB.predejZak(G, z)) (ud('zakázek splněno'), nove('obchodní zakázka'));
  oblec();
  G.ui.hud();
  return true;
}
async function auto() {
  Z.kde = 'auto';
  if ((S.auta || []).length) return;
  const L = DO.nabidkaAut().filter(n => (n as any).cena <= S.rub * 0.85);
  if (L.length) {
    const n = L.sort((a, b) => (b as any).cena - (a as any).cena)[0],
      v = DO.kupAuto(n);
    ud('auto ' + v);
    if (v === 'ok' || v === '') nove('auto');
  }
}
async function cesta(kam?: string) {
  if (styl === 'domased') return;
  Z.kde = 'cesta';
  const A = OB.autaTu()[0] || null,
    M = kam
      ? [kam]
      : r
          .shuf([...okoli(kMestu(S.city)).map(m => m.id), ...Object.keys(S.cities)])
          .filter(id => id !== S.city)
          .slice(0, 8);
  if (!kam) for (const m of r.shuf(CITIES).slice(0, 60)) if (DO.kmM(S.city, m.id) < (A ? 700 : 160) && m.id !== S.city) M.push(m.id);
  for (const id of r.shuf(M)) {
    // když ví, kam chce, vezme to nejrychlejší, čím to jde, jako hráč na kartě cesty
    const c =
      (kam &&
        DO.cim(id)
          .map(a => DO.planCesty(G, id, a))
          .filter(c => !c.ne && !(c.pal && c.pal[2] < c.pal[1]) && DO.dopad(c).hp < S.hp * 0.95)
          .sort((a, b) => a.den - b.den)[0]) ||
      DO.planCesty(G, id, A);
    if (c.ne || (c.pal && c.pal[2] < c.pal[1]) || (c.den > 4 && !kam)) {
      if (kam) (ud('tam to nejde: ' + (c.ne || 'palivo')), w.TR?.push(`${dayN()} ${kam} nejde ${c.ne || 'palivo'}`));
      continue;
    }
    const d = DO.dopad(c);
    if (d.hp >= S.hp * (kam ? 0.95 : 0.6)) {
      if (kam)
        (ud(`tam bych nedošel: ${c.auto ? 'autem' : 'pěšky'} ${c.km} km`),
          w.TR?.push(`${dayN()} ${kam} nedošel by, hp −${Math.round(d.hp)} z ${Math.round(S.hp)}, ${JSON.stringify(d).slice(0, 120)}`));
      continue;
    }
    if (G.floor) {
      G.exit();
      await klid();
    }
    if (G.mode !== 'volno') return;
    for (const [i, n] of [
      ['tusonka', 4],
      ['voda', 6]
    ] as const) {
      const s = S.store.find(q => q.i === i);
      if (s) add(S.inv, take(S.store, s, Math.min(n, s.n))!);
    }
    const v = CE.cestuj(G, c);
    ud('cesta ' + v);
    if (v === 'ok') {
      nove('místo ' + misto(id)!.cs);
      cas(60);
      await klid(300);
      await spi(4);
      await klid(300);
    }
    return;
  }
}

// ——— poutník: večer poslouchá a jde za tím, co ho nejvíc láká ———
const marne: Record<string, number> = {};
let odDomova = 0;
const vVoze = () => S.inv.reduce((a, s) => a + (it(s).food ? s.n : 0), 0);
/** Promrzlý člověk jde nejdřív k ohni. Vyhaslý si rozdělá, když má čím. */
async function kOhni(): Promise<boolean> {
  if (G.floor || S.warm > 45) return false;
  const L = G.city.props
    .map((p, i) => ({ p, i, d: Math.hypot(p.x - G.me.x, p.z - G.me.z) }))
    .filter(q => (q.p.k === 'ohniste' || q.p.k === 'barel') && !q.p.off && (q.p.on || (q.p.zhasle && has(S.inv, 'drevo') + has(S.inv, 'uhli') > 0)))
    .sort((a, b) => a.d - b.d);
  if (!L.length || !(await jdi(dlazdice(L[0].p), true, () => {}, 2500)) || G.mode !== 'volno') return false;
  ud(L[0].p.zhasle ? 'oheň rozdělán' : 'ohřátí u ohně');
  if (L[0].p.zhasle) await pouzijVenku(G, L[0].i);
  for (let i = 0; i < 3 && S.warm < 80; i++) await G.warmUp();
  return S.warm > 45;
}
/** Kde nejsou domy, tam se nedá přespat ani nic sehnat: odtud se jde pryč, dokud to jde. */
async function pryc(): Promise<boolean> {
  // u hlasu, ke kterému se ani popáté nedostal, nezůstane sedět bez vody
  if (G.floor || G.city.entries.length || (hlasTady() && (marne[hlasTady().v.id] || 0) < 5)) return false;
  const t = S.city,
    dom = domov();
  await kOhni();
  for (const m of [dom, kMestu(t)]) {
    if (!m || m === S.city) continue;
    await cesta(m);
    if (S.city !== t) return true;
  }
  return false;
}
/** Kam vede úkol s věcí od sousedů, když ho hráč zrovna vidí a jde to stihnout. */
function zaVeci(): string {
  const g = G.goals().find(q => q.id === 'soused'),
    s = g && soused();
  if (!s || styl === 'domased') return '';
  if (!Z.udal['úkol: věc od sousedů, den']) Z.udal['úkol: věc od sousedů, den'] = dayN();
  return s.den <= 6 ? s.m : '';
}
let marneJen = '';
const drzi = (i: string) => [S.inv, S.store, ...OB.autaTu().map(a => a.nak)].some(l => has(l, i) > 0);
async function poutnik(h: number): Promise<boolean> {
  Z.kde = 'poutník';
  await kOhni();
  const tu = hlasTady(),
    H = hl();
  if (tu && (marne[tu.v.id] || 0) < 5) {
    if (S.hp < maxHp() * 0.5) return false;
    const id = tu.v.id,
      sp = G.city.spots.find(s => (s.t as string) === 'hlas');
    marne[id] = (marne[id] || 0) + 1;
    if (G.floor) {
      G.exit();
      await klid();
    }
    const tr = (t: string) => w.TR?.push(`${dayN()} ${h.toFixed(1)} ${id} ${t}`);
    if (!sp || !(await jdi([[sp.x, sp.z]], true, () => {}, 2500)))
      return (tr('nedošel ' + !!sp + ' ' + G.mode + ' ' + G.lock + ' ' + G.me.x + ',' + G.me.z + ' → ' + sp?.x + ',' + sp?.z), true);
    tr('došel ' + G.mode);
    if (G.mode !== 'volno') return true;
    if (tu.h?.kod) tu.h.vi = tu.h.kod;
    // u hlasu někdo hlídá: dokud tam je, nikdo nepromluví
    const hlidka = G.street.find(u => u.side === 'zly' && u.st !== 'mrtvy' && (u as any).hlas === id);
    if (hlidka && slovoH(H.L.find(x => x.id === id) || H.L[0]) !== 'jestene') {
      G.fight(true, hlidka);
      if ((G.mode as string) === 'boj') return true;
    }
    void otevriHlas(G);
    for (let i = 0; i < 400 && (i < 40 || document.querySelector('.pri')); i++) await spi(5);
    tr('po okně ' + H.h[id] + ' ' + G.mode + ' ' + G.lock + ' zlých ' + G.units.filter(u => u.side === 'zly' && u.st !== 'mrtvy').length);
    cas(40);
    // slib se plní jinde, tady už není co dělat
    if (tu.v.maly?.moc) marne[id] = 9;
    if (H.h[id] || H.po?.id === id || S.ukoly?.some(u => u.hl === id)) {
      Z.hlasy.push([dayN(), id, misto(S.city)!.kraj, H.h[id] === 2 ? 'zle' : 'dobře']);
      nove('hlas ' + id);
      odDomova++;
    }
    return true;
  }
  if (h >= 17 || h < 5) {
    vecerHlasu();
    for (const x of H.L) slys(G, x);
  }
  const dom = domov();
  if (h < 5 || h > 19) return false;
  // domů s věcmi, pro jídlo a podívat se, co tam přibylo
  if (dom && S.city !== dom && (odDomova >= 3 || vVoze() < 3 || kg() > maxKg() * 0.9 || S.hp < maxHp() * 0.5)) {
    const t = S.city,
      pl = DO.planCesty(G, dom, OB.autaTu()[0] || null);
    if (pl.jidlo <= pl.mam || pl.den < 0.8) await cesta(dom);
    if (S.city === dom) odDomova = 0;
    if (S.city !== t) return true;
  }
  if (S.city === dom && r.ch(0.5) && (vVoze() < 4 || kg() > maxKg() * 0.8)) return false;
  const byl = new Set(Object.keys(S.cities).map(i => misto(i)?.kraj)),
    L = H.L.filter(x => x.st && slovoH(x) !== 'jestene' && !(marne[x.id] >= 5))
      .map(x => {
        const m = presne(x) ? cilH(x) : kMestu(x.m);
        return { x, m, q: ((slovoH(x) === 'zvladnes' ? 1 : 0.8) * (byl.has(misto(m)!.kraj) ? 1 : 1.7) * (vel(x.id)!.maly ? 1 : 3)) / (1 + dnyH(x)) };
      })
      .filter(q => q.m !== S.city)
      .sort((a, b) => b.q - a.q);
  w.TR?.push(`${dayN()} ${h.toFixed(1)} v ${S.city}: ${H.L.map(x => x.id + ' ' + slovoH(x) + ' ' + dnyH(x).toFixed(1)).join(' | ')} → ${L[0]?.m}`);
  if (!L.length) return false;
  const t = S.city,
    pl = DO.planCesty(G, L[0].m, OB.autaTu()[0] || null);
  // na dlouhou cestu se nejdřív shání jídlo
  if (pl.jidlo > pl.mam && pl.den > 0.8) return false;
  await cesta(L[0].m);
  if (S.city === t) marne[L[0].x.id] = (marne[L[0].x.id] || 0) + 1;
  return S.city !== t;
}

// ——— deník měření ———
let posl = 0;
function denik() {
  if (posl === dayN()) return;
  posl = dayN();
  if (Object.keys(S.mapaD || {}).length > 1 + (S.mapaD?.ma ? 1 : 0)) Z.udal['doma svítí cizí kraj, den'] ||= dayN();
  Z.dny.push({
    d: dayN(),
    min: Math.round(hrano),
    lvl: S.lvl,
    hp: Math.round(S.hp) + '/' + maxHp(),
    n: [S.food, S.water, S.warm, S.nrg].map(Math.round).join(' '),
    rub: Math.round(S.rub),
    maj: Math.round(S.store.reduce((a, s) => a + val(s), 0)),
    okna: G.windows(),
    lidi: zije(G.c),
    pr: jmen(),
    st: Object.values(G.c.stations).reduce((a, b) => a + (b || 0), 0),
    zb: [S.eq.zbran, S.eq.zbran2].map(s => (s ? s.i + (s.q ? '+' + s.q : '') : '–')).join('/'),
    arm: Math.round(mod('arm')),
    mes: Object.keys(S.cities).length,
    dov: (Object.entries(S.dov) as [string, number][])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([k, v]) => k + Math.round(v))
      .join(' '),
    dvur: G.yard?.y.m.filter(m => m.hp > 0).length || 0,
    naj: S.stats.najezdy || 0,
    sk: Math.round(skore(neb(G.c)) * 10) / 10,
    pr2: (G.c.board || [])
      .filter(j => j.k === 'parta')
      .map(j => `${j.i}×${j.n}/${j.h} s${j.sil}`)
      .join()
  });
}

// ——— celá hra ———
export async function hraj(o: { styl: Styl; dni: number; ms: number; seed: number; dif?: number }) {
  styl = o.styl;
  r = rng(o.seed * 31 + 7);
  SPD.k = 1e6;
  SPD.sim = true;
  w.se.e.frame = () => {};
  if (o.dif !== undefined) S.dif = o.dif as any;
  const T = performance.now(),
    byl: Record<string, number> = {};
  let smrti = 0,
    beh = 0,
    trhDen = 0,
    cestaDen = 0,
    navrat = 0,
    uvazl = 0;
  while (performance.now() - T < o.ms && dayN() <= o.dni && Z.chyby.length < 25) {
    beh++;
    if (w.TR && w.TR.length < 400)
      w.TR.push(
        `   ${dayN()} ${((S.t % 1440) / 60).toFixed(1)} ${S.city} ${G.mode} ${G.floor ? 'dům' : 'venku'} hp${Math.round(S.hp)} j${Math.round(S.food)} v${Math.round(S.water)} t${Math.round(S.warm)} s${Math.round(S.nrg)} dom${G.c.base.b}`
      );
    try {
      hlidej();
      for (const g of Object.keys(S.goals)) Z.cile[g] ??= dayN();
      if (beh % 6 === 0) await spi(1);
      if (G.mode === 'konec') {
        const posledniSmrt =
          (G.zabil ? G.zabil.id : 'tělo') +
          ` j${Math.round(S.food)} v${Math.round(S.water)} t${Math.round(S.warm)} z${Math.round(S.rad)} ` +
          S.uc.map(u => u.id).join(',');
        const t = performance.now();
        while ((G.mode as string) === 'konec' && performance.now() - t < 6000) await spi(5);
        if ((G.mode as string) === 'konec') {
          Z.chyby.push('KONEC VISÍ okno=' + ui.cur);
          break;
        }
        smrti++;
        Z.smrti.push([dayN(), Math.round(hrano), S.lvl, posledniSmrt]);
        continue;
      }
      if (G.mode === 'boj') {
        await boj();
        continue;
      }
      await klid(400);
      if (G.mode !== 'volno') continue;
      const poslB = Z.boje[Z.boje.length - 1];
      void poslB;
      rust();
      await potreby();
      if (G.mode !== 'volno') continue;
      const h = (S.t % 1440) / 60;
      if (!G.floor && S.water < 30 && has(S.inv, 'voda') < 1 && beh - venkuNaposled > 6) {
        venkuNaposled = beh;
        if (await venku(true)) continue;
      }
      for (let i = 0; i < 4 && !G.floor && S.water < 18 && S.warm > 24; i++) {
        const v = kolemVoda(G);
        if (!v) break;
        v.f();
        ud(v.cs);
      }
      if (G.mode !== 'volno') continue;
      if (!G.floor && beh - venkuNaposled > 5 && r.ch(0.35)) {
        venkuNaposled = beh;
        if (await venku()) continue;
      }
      if (styl === 'poutnik' && ((!G.floor && S.warm < 45 && (await kOhni())) || (await pryc()))) continue;
      if (styl === 'poutnik' && !NEJDU() && beh > 1 && (dayN() > 1 || h > 17) && (await poutnik(h))) continue;
      if (NEJDU() || h > 20.5 || h < 5 || kg() > maxKg() * 0.95 || beh === 1) {
        if (G.c.base.b >= 0) {
          await doma();
          if (G.mode === 'volno' && NEJDU() && S.nrg < 30) await G.sleep(8);
        } else {
          // v cizím městě se spí, kde to jde
          denik();
          for (const s of [...S.inv])
            if (kg() > maxKg() * 0.9 && !it(s).slot && !NECHAT.has(s.i) && it(s).kg * s.n > 2) (add(S.store, take(S.inv, s)!), ud('odloženo'));
          if (G.floor || !G.city.entries.some(e => obytny(G.city.blds[e.b])) || S.nrg < 12) {
            await G.sleep(8);
            ud(G.floor ? 'spánků v cizím domě' : 'spánků venku');
            await klid(300);
            await potreby();
          } else await cizi();
        }
        if (G.mode === 'volno' && G.isHome()) {
          G.exit();
          await klid();
        }
        continue;
      }
      if (dayN() >= trhDen && G.city.spots.some(s => s.t === 'trh') && h > 7) {
        trhDen = dayN() + (styl === 'kupec' ? 1 : 2);
        await trh();
        await auto();
        continue;
      }
      // v sousedním kraji koupí, co doma nemají
      if (G.c.base.b < 0 && jenTu() && !namape()[G.c.kraj!] && !drzi(jenTu()) && G.city.spots.some(s => s.t === 'trh') && h > 7 && h < 20) {
        const kam = OB.autaTu()[0]?.id || 'batoh';
        let n = koupitJen(G as any, 1, kam);
        if (!n && marneJen !== S.city + dayN()) {
          // za rubly tu nic není nebo chybí peníze: napřed se něco prodá
          marneJen = S.city + dayN();
          await trh();
          n = koupitJen(G as any, 1, kam);
        }
        ud(n ? 'koupil věc od sousedů' : 'na věc od sousedů nemá');
        nove('kraj ' + G.c.kraj);
      }
      if (G.c.base.b < 0 && dayN() >= navrat && h > 5 && h < 16) {
        // z výpravy domů; když to nejde, sežene se jídlo a zkusí se to zítra
        navrat = dayN() + 1;
        const tu = S.city;
        await cesta(Object.values(S.cities).find(c => c.base.b >= 0)?.id);
        if (S.city === tu && ++uvazl > 3) {
          ud('uvázl v cizím městě');
          uvazl = 0;
        } else if (S.city !== tu) uvazl = 0;
        cestaDen = dayN() + (styl === 'kupec' ? 2 : 4);
        continue;
      }
      if (G.c.base.b >= 0 && dayN() >= cestaDen && dayN() > 4 && h > 5 && h < 13 && S.hp > maxHp() * 0.7) {
        cestaDen = dayN() + (styl === 'kupec' ? 2 : 4);
        const s = zaVeci();
        if (s) await cesta(s);
        else if (r.ch(0.8)) await cesta();
        navrat = dayN() + r.int(1, 2);
        continue;
      }
      if (G.floor) {
        if (!G.isHome()) await patro();
        if ((G.mode as string) === 'volno' && G.floor) {
          while (G.floor && G.mode === 'volno' && G.floor.f > 0) {
            G.stairs(false);
            await klid();
          }
          if (G.floor && G.mode === 'volno') G.exit();
          await klid();
        }
        continue;
      }
      const E = G.city.entries
        .filter(e => !(e.b === G.c.base.b && e.sec === G.c.base.sec))
        .map(e => ({ e, d: Math.hypot(e.out[0] - G.me.x, e.out[1] - G.me.z) + (byl[S.city + e.b + '/' + e.sec] || 0) * 90 + r.f(0, 12) }))
        .sort((a, b) => a.d - b.d);
      if (!E.length) {
        await cesta();
        S.t += 60;
        continue;
      }
      const e = E[0].e,
        k = S.city + e.b + '/' + e.sec;
      byl[k] = (byl[k] || 0) + 1;
      if (!(await dum(e))) S.t += 10;
      denik();
    } catch (e: any) {
      Z.chyby.push('ROBOT ' + String(e?.stack || e).slice(0, 500));
      G.lock = false;
      await spi(20);
    }
  }
  denik();
  const vis = Z.boje.length,
    v = Z.boje.filter(b => b[8] === 1).length;
  return JSON.stringify({
    styl,
    seed: o.seed,
    cls: S.cls,
    kraj: S.rod,
    s: Math.round((performance.now() - T) / 100) / 10,
    beh,
    hodin: +(hrano / 60).toFixed(1),
    den: dayN(),
    lvl: S.lvl,
    boju: vis,
    vyher: v,
    smrti,
    potreba: need(S.lvl),
    ap: maxAp(),
    Z,
    stats: S.stats
  });
}
async function cizi() {
  Z.kde = 'cizi';
  const E = G.city.entries.filter(e => obytny(G.city.blds[e.b]));
  if (!G.floor && E.length) {
    const e = r.pick(E);
    if (!(await jdi(e.out, false, () => G.enter(e), 1500))) S.t += 60;
    await klid();
  } else {
    S.t += 60;
    if (G.floor) {
      G.exit();
      await klid();
    }
  }
}
/** První večer nováčka: kdo volá, jak je to daleko a v jakém stavu by tam pěšky došel. */
const R0 = {
  /** U kterého hlasu se nedá zahřát? */
  ohne() {
    const o: Record<string, string[]> = {};
    for (const v of VSECHNY) {
      if (v.d === 'cesta') continue;
      const id = mistoHlasu(v.id);
      if (!id || !misto(id)) continue;
      const c = CE.nove(id),
        E = postav(c, false),
        s = E.spots.find(q => (q.t as string) === 'hlas')!,
        F = E.props.filter(p => (p.k === 'ohniste' || p.k === 'barel') && Math.hypot(p.x - s.x, p.z - s.z) < 12),
        k = !F.length ? 'ŽÁDNÝ' : F.some(p => p.on && !p.zhasle) ? 'hoří' : 'vyhaslé';
      (o[k] ||= []).push(v.id + ':' + v.d);
    }
    return Object.entries(o)
      .map(([k, L]) => k + ' ' + L.length + ': ' + L.join(' '))
      .join('\n');
  },
  hlasy() {
    vecerHlasu();
    return (
      `teplo na sobě ${Math.round(mod('heat'))}, venku ${Math.round(temp())}: ` +
      hl()
        .L.map(x => {
          const c = DO.planCesty(G, cilH(x), null),
            d = DO.dopad(c);
          return `${vel(x.id)!.maly ? 'malý' : 'velký'} ${slovoH(x)} ${c.km} km ${c.den.toFixed(1)} d, zima ${c.zima}, jídlo ${c.mam}/${c.jidlo} → teplo ${d.warm} hp −${d.hp}`;
        })
        .join(' | ')
    );
  }
};
w.robot = { hraj, Z, SCH, PERKS, DOV, R, R0 };
export { G, ui, pust, spi, klid, tah, Z };
export const nemackej = () => void (mackat = false);
