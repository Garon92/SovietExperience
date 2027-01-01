// Opice: v bohatém rozehraném světě náhodně kliká do všeho. Hledá pády, zaseknutí a nesmysly v textech.
//   node tools/build.mjs --robot && node tools/test/opice.mjs
import { Z as zoci } from '../../src/game/zoci';
import { volby as volbyHry } from '../../src/core/volby';
import { strana } from '../../src/core/strana';
import { TAHY, Tah } from '../../src/data/najezdy';
import { nastavTah } from '../../src/game/pani';
import { prijeli } from '../../src/game/tahy';
import { G as G0, ui as ui0, pust, spi, klid, tah, Z, nemackej } from './robot';
import { S, add, mk, val, dayN, kg, maxHp } from '../../src/core/state';
import { SPD } from '../../src/game/units';
import { rng } from '../../src/core/rng';
import { ITEMS } from '../../src/data/items';
import { DOVN, PRAHY, dvojice, CESTY, STRANKY } from '../../src/data/postava';
import { STATIONS, PERKS, FOES } from '../../src/data/rules';
import { RECEPTY } from '../../src/data/kraft';
import { JIDLA } from '../../src/data/kuchyne';
import { VYZKUM, STAVBY, JE_PAS } from '../../src/data/vyroba';
import { FRAKCE, STAVBY5, VYHLASKY } from '../../src/data/moc';
import * as VYP from '../../src/game/vyprava';
import { KRAJE } from '../../src/data/kraje';
import { CITIES } from '../../src/data/cities';
import { AUTA, VYL } from '../../src/data/auta';
import * as MOC from '../../src/game/moc';
import { zalozOsadu } from '../../src/game/osady';
import { vyber } from '../../src/game/rezie';
import { prestup, dorazil, objevU, nove } from '../../src/game/cestuj';
import { okolo, pouzijVenku } from '../../src/game/venku';
import { makeNpc } from '../../src/game/people';
import { okoli, obecM } from '../../src/data/mista';
import './situace';
import './zive';
import './hlasyzive';
import './radiozive';
import './souboje';
import './noci';
import './zvukzive';

const G = G0 as any,
  ui = ui0 as any,
  w = window as any,
  stopa: string[] = [];
let r = rng(1),
  nyni = '';
const T0 = performance.now();
const O = {
  akci: 0,
  okna: {} as Record<string, number>,
  prvku: {} as Record<string, number>,
  chyby: {} as Record<string, { n: number; stopa: string }>,
  akce: {} as Record<string, number>,
  uvaz: 0
};
w.O = O;
const pis = (t: string) => {
  const k = t.replace(/\d{3,}/g, '#').slice(0, 420);
  (O.chyby[k] ||= {
    n: 0,
    stopa: stopa.slice(-7).join(' → ') + ' → ' + nyni + ' [' + ui.cur + ', ' + G.mode + ', ' + S.city + (G.floor ? ' patro ' + G.floor.f : '') + ']'
  }).n++;
};
const zas = (e: any) =>
  String(e?.stack || e)
    .split('\n')
    .slice(0, 7)
    .map(l => l.replace(/\(?file:.*robot\.html[^:]*/, ''))
    .join(' < ')
    .slice(0, 700);
addEventListener('error', e => pis('CHYBA ' + zas(e.error || e.message)));
addEventListener('unhandledrejection', e => pis('SLIB ' + zas(e.reason)));
const ce = console.error;
console.error = (...a: any[]) => {
  pis('KONZOLE ' + a.map(zas).join(' ').slice(0, 600));
  ce(...a);
};
const zkus = (cs: string, f: () => any) => {
  try {
    return f();
  } catch (e) {
    pis('PŘÍPRAVA ' + cs + ' ' + zas(e));
  }
};

/** Pokročilá hra: peníze, dovednosti, věci, lidé, auta, rozsvícená města. */
function bohaty(stupen: number) {
  const c = G.c,
    k = stupen; // 0–1
  S.rub = Math.round(r.f(300, 60000) * k);
  S.lvl = Math.max(1, Math.round(r.f(6, 28) * k));
  S.pts = r.int(0, 5);
  S.stats.mapa = 1;
  S.t += Math.round(r.int(2, 90) * k) * 1440;
  for (const d of DOVN) S.dov[d] = Math.round(r.f(5, 100) * k);
  for (const a of Object.keys(S.a)) (S.a as any)[a] = r.int(2, 11);
  for (const d of DOVN)
    for (const at of PRAHY)
      if (S.dov[d] >= at) {
        const L = dvojice(d, at);
        if (r.ch(0.8)) S.umi.push(r.pick(L).id);
        else S.volby.push([d, at]);
      }
  S.umi = [...new Set(S.umi)];
  S.cesty = r.shuf(CESTY.map(x => x.id)).slice(0, r.int(0, 2));
  S.str = r.shuf(STRANKY.map(x => x.id)).slice(0, 3);
  for (const p of PERKS) if (r.ch(0.4 * k)) S.perks[p.id] = r.int(1, p.max || 1);
  S.plany = RECEPTY.filter(x => x.plan && r.ch(0.7 * k)).map(x => x.id);
  S.vyz = VYZKUM.filter(u => !u.nek && r.ch(0.8 * k)).map(u => u.id);
  if (r.ch(0.5)) S.vyzN = Object.fromEntries(VYZKUM.filter(u => u.nek).map(u => [u.id, r.int(0, 9)]));
  if (r.ch(0.6 * k)) {
    // kosmodrom ve městě, kde hráč je
    const m = obecM(S.city);
    S.moc.st.push({ id: 'kosmodrom', m, f: 3, dano: {}, hotovo: 1 } as any);
    G.pridejVec(m, 'rampa');
    if (r.ch(0.5)) S.moc.rak = { dano: {}, n: r.int(1, 9), dru: { poc: r.int(0, 5), nav: r.int(0, 5) } };
  }
  S.hrnec = JIDLA.filter(() => r.ch(0.7)).map(j => j.id);
  for (const i of Object.keys(ITEMS))
    if (r.ch(0.75))
      add(S.store, { ...mk(i, ITEMS[i].slot ? 1 : r.int(1, Math.ceil(60 * k)), r.ch(0.3) ? r.int(5, 95) : 0, ITEMS[i].slot ? r.int(0, 3) : 0) });
  for (let i = 0; i < 16; i++) {
    const q = r.pick(Object.keys(ITEMS));
    add(S.inv, mk(q, ITEMS[q].slot ? 1 : r.int(1, 8)));
  }
  for (const [q, d] of Object.entries(ITEMS))
    if (d.slot && r.ch(0.12)) (S.eq as any)[d.slot === 'zbran' && d.ammo ? 'zbran2' : d.slot] = mk(q, 1, r.int(0, 60), r.int(0, 3));
  for (const q of STATIONS.map(s => s.id)) c.stations[q] = r.int(0, 3);
  for (const f of FRAKCE) S.pov['f:' + f.id] = r.int(-70, 95);
  for (const q of Object.values(KRAJE)) S.pov['k:' + q.id] = r.int(-60, 95);
  S.pasky = Object.values(KRAJE)
    .filter(() => r.ch(0.4))
    .map(q => q.id);
  S.mapy = Object.values(KRAJE)
    .filter(() => r.ch(0.4))
    .map(q => q.id);
  S.auta = AUTA.filter(() => r.ch(0.7 * k)).map((a, i) => ({
    id: 'z' + i,
    t: a.id,
    kde: S.city,
    st: r.int(15, 100),
    nak: r.ch(0.4) ? [mk('ocel', r.int(1, 20))] : [],
    up: Object.values(VYL)
      .filter(v => !v.ne?.includes(a.id) && r.ch(0.3))
      .map(v => v.id)
  }));
  if (k > 0.5) for (let i = 0; i < 4; i++) zkus('nábor', () => G.recruit(makeNpc('o' + i, r.int(1, 1e9), false, c.kraj || 'sever')));
  if (k > 0.4) {
    const M = r.shuf(CITIES.map(x => x.id)).slice(0, r.int(1, 24));
    if (r.ch(0.6)) M.push(S.city);
    for (const m of M) zkus('svit ' + m, () => ((S.cities[m] ||= nove(m)), MOC.rozsvit(G, m)));
    for (const q of Object.values(KRAJE)) if (r.ch(0.25)) zkus('šéf ' + q.id, () => MOC.sefPadl(G, q.id));
  }
  for (const s of okoli(S.city) || []) if (r.ch(0.5)) zkus('okolí', () => objevU(S.city, 1));
  zkus('oblékni', () => G.dress());
  zkus('stanice', () => G.solids?.());
  for (let i = 0; i < 3; i++) zkus('den', () => G.newDay());
  ui.hud();
}

const videt = (e: HTMLElement) => {
  const b = e.getBoundingClientRect();
  return b.width > 2 && b.height > 2 && b.right > 0 && b.bottom > 0 && b.left < innerWidth && b.top < innerHeight;
};
const JDE =
  'button,input,select,textarea,.it,.sl,.o,.bt,.tb,[data-v],[data-k],[data-i],[data-t],[data-z],[data-o],[data-j],[data-m],[data-u],[data-a],[data-id],[data-e],[data-c],[data-n],[data-w],[data-r],[data-h],[data-jet],[data-ver],[data-mo],[data-zp],[data-ka],[data-kz],canvas';
const popis = (e: HTMLElement) =>
  e.tagName.toLowerCase() +
  (e.className ? '.' + String(e.className).split(' ')[0] : '') +
  ' ' +
  Object.entries(e.dataset)
    .filter(([k]) => k !== 'tip')
    .map(([k, v]) => k + '=' + v)
    .join(',')
    .slice(0, 40) +
  ' „' +
  (e.innerText || '').replace(/\s+/g, ' ').slice(0, 22) +
  '“';
/** Všechno, co hráč má: batoh, sklad, na sobě, v autech, u lidí i v krabicích. */
function majetek() {
  const x: Record<string, number> = {},
    p = (s: any) => s && (x[s.i] = (x[s.i] || 0) + s.n);
  for (const L of [S.inv, S.store, ...((S.auta || []) as any[]).map(a => a.nak), ...Object.values(G.c.boxes)] as any[][]) L.forEach(p);
  for (const q of [{ eq: S.eq }, ...S.parta, ...Object.values(S.cities).flatMap(c => c.crew)] as any[]) Object.values(q.eq || {}).forEach(p);
  return x;
}
/** Tahle kliknutí věci jen přesouvají: nic nesmí zmizet ani přibýt. */
const PRESUN: Record<string, string> = {
  bag: '[data-vse],[data-x=put],[data-x=take],[data-x=on],[data-x=off]',
  loot: '[data-l=all],.it',
  lide: '.gr .it,[data-svl]'
};
function udalost(e: HTMLElement, jak: string, x?: number, y?: number) {
  const v = PRESUN[ui.cur],
    hlidej = v && (((jak === 'klik' || jak === 'shift') && e.closest(v)) || (ui.cur === 'bag' && jak === 'táhni' && G.isHome())),
    pred = hlidej ? majetek() : null,
    okno = ui.cur;
  posliUdalost(e, jak, x, y);
  if (!pred) return;
  const po = majetek();
  for (const i of new Set([...Object.keys(pred), ...Object.keys(po)])) {
    const d = (po[i] || 0) - (pred[i] || 0);
    // přetažením na postavu se jídlo sní a lék spotřebuje
    if (Math.abs(d) > 1e-6 && !(jak === 'táhni' && !ITEMS[i].slot && d === -1)) pis(`PŘESUN ${okno} ${jak} ${druh(e)} ${i} ${d > 0 ? '+' : ''}${d}`);
  }
}
function posliUdalost(e: HTMLElement, jak: string, x?: number, y?: number) {
  const b = e.getBoundingClientRect(),
    cx = x ?? b.left + b.width * r.f(0.2, 0.8),
    cy = y ?? b.top + b.height * r.f(0.2, 0.8),
    o: any = {
      bubbles: true,
      cancelable: true,
      clientX: cx,
      clientY: cy,
      pointerId: 1,
      pointerType: 'mouse',
      button: jak === 'pravé' ? 2 : 0,
      buttons: 1,
      shiftKey: jak === 'shift',
      isPrimary: true,
      view: window
    };
  e.dispatchEvent(new PointerEvent('pointerover', o));
  e.dispatchEvent(new PointerEvent('pointermove', o));
  if (jak === 'nad') return;
  e.dispatchEvent(new PointerEvent('pointerdown', o));
  if (jak === 'táhni') {
    const q = r.pick([...document.querySelectorAll<HTMLElement>('#ui .it, #ui .sl, #ui .vyp')].filter(videt)) || e,
      d = q.getBoundingClientRect(),
      m = { ...o, clientX: d.left + d.width / 2, clientY: d.top + d.height / 2 };
    e.dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: cx + 14, clientY: cy + 9 }));
    e.dispatchEvent(new PointerEvent('pointermove', m));
    e.dispatchEvent(new PointerEvent('pointerup', m));
    return;
  }
  e.dispatchEvent(new PointerEvent('pointerup', o));
  if (jak === 'pravé') return void e.dispatchEvent(new MouseEvent('contextmenu', o));
  e.dispatchEvent(new MouseEvent('click', o));
  if (jak === 'dvoj') {
    e.dispatchEvent(new MouseEvent('click', { ...o, detail: 2 }));
    e.dispatchEvent(new MouseEvent('dblclick', { ...o, detail: 2 }));
  }
}
/** Klikne na něco v otevřeném okně, jinak v ovládání dole. */
function klikni(): boolean {
  const wn = [...document.querySelectorAll<HTMLElement>('#wn, .op, .pri, .rz, .st, #st')].filter(videt),
    K = r.ch(0.88) && wn.length ? wn : [document.getElementById('ui')!],
    L = K.flatMap(k => [...k.querySelectorAll<HTMLElement>(JDE)]).filter(videt);
  if (!L.length) return false;
  // stejné druhy prvků se střídají: co se klikalo míň, má přednost
  const V = Array.from({ length: 5 }, () => r.pick(L)).sort((a, b) => (O.prvku[ui.cur + druh(a)] || 0) - (O.prvku[ui.cur + druh(b)] || 0)),
    e = V[0],
    q = ui.cur + druh(e);
  O.prvku[q] = (O.prvku[q] || 0) + 1;
  if (/smaz|Smaz|nová hra|Nová hra|Hlavní|titul/i.test(e.innerText || '')) return false;
  if (e instanceof HTMLInputElement) {
    if (e.type === 'range') e.value = String(r.f(+e.min || 0, +e.max || 1));
    else if (e.type === 'file') return false;
    else e.value = r.pick(['', '5', '-3', '999999', 'abc', '0']);
    nyni = 'input ' + popis(e);
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  // na vypnuté tlačítko prohlížeč klik nepustí, jen najetí s vysvětlením
  const jak = (e.closest('button') as HTMLButtonElement | null)?.disabled
    ? 'nad'
    : (r.w({ klik: 70, nad: 14, pravé: 4, dvoj: 4, shift: 4, táhni: 4 } as any) as any as string);
  nyni = jak + ' ' + popis(e);
  udalost(e, jak);
  return true;
}
const druh = (e: HTMLElement) =>
  e.tagName +
  '.' +
  String(e.className).split(' ')[0] +
  Object.keys(e.dataset)
    .filter(k => k !== 'tip' && k !== 'tic')
    .join();
function platno() {
  const cv = w.se.e.r.domElement as HTMLElement;
  nyni = 'plátno';
  udalost(cv, r.w({ klik: 70, nad: 15, pravé: 15 } as any) as any, r.f(60, innerWidth - 60), r.f(80, innerHeight - 90));
}
const KL = [
  'Escape',
  'Enter',
  ' ',
  'Tab',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  'q',
  'e',
  'r',
  'f',
  'g',
  'h',
  'i',
  'c',
  'm',
  'b',
  'k',
  'l',
  'n',
  'o',
  'p',
  'u',
  'v',
  'x',
  'y',
  'z',
  't',
  'j',
  'w',
  'a',
  's',
  'd',
  'p',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'F1',
  '?'
];
function klavesa(k = r.pick(KL)) {
  nyni = 'klávesa ' + k;
  const o = { key: k, code: k.length === 1 ? 'Key' + k.toUpperCase() : k, bubbles: true, cancelable: true };
  (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', o));
  (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keyup', o));
}
const OK = [
  'bag',
  'postava',
  'base',
  'map',
  'moc',
  'rest',
  'level',
  'menu',
  'stavba',
  'torch',
  'boots',
  'w1',
  'w2',
  'n:food',
  'n:water',
  'n:warm',
  'n:rad',
  'n:hp',
  'n:nrg'
];
/** Velké činy: to, na co by se klikáním dlouho nedostalo. */
const CINY: Record<string, [number, () => any]> = {
  okno: [30, () => ui.cmd((nyni = r.pick(OK)))],
  trh: [5, () => ui.trh(r.pick([undefined, 'zakazky', 'ceny', 'auta', 'pult', 'burza'] as any))],
  auta: [4, () => ui.auta()],
  dilna: [5, () => ui.dilna(r.pick(['vyrob', 'vybava']))],
  hrnec: [4, () => ui.hrnec()],
  nastenka: [2, () => ui.board()],
  rampa: [3, () => ui.rampa()],
  // všechno na start: ať se dá odstartovat i podruhé
  naklad: [
    1,
    () =>
      (
        [
          ['dil_rak', 10],
          ['druzice', 1],
          ['ropa', 40]
        ] as [string, number][]
      ).forEach(([i, n]) => add(S.store, mk(i, n)))
  ],
  prehled: [
    3,
    () => (ui.st.on || G.floor ? 0 : ui.st.open(), ui.st.on && ui.st.cmd(r.pick(['pr', 'vy', 'c:veda', 'c:pasy', 'kopie', 'povys', 'z', 'zz'])))
  ],
  mapa: [5, () => ui.map(r.pick(['zeme', 'mesto']))],
  radio: [7, () => ui.radio(r.ch(0.25))],
  mapaKraj: [2, () => ui.mapaKraj(r.pick(Object.keys(KRAJE)))],
  trafo: [3, () => G.city.trafo?.length && !G.floor && ui.trafo(0)],
  zakladna: [5, () => ui.base(r.pick(['stavba', 'lide', 'sklad', 'dvur', 'vyzkum']))],
  rozhovor: [
    10,
    () => {
      const u = G.units.filter((u: any) => u.npc && u.st !== 'mrtvy');
      if (u.length) ui.talk(r.pick(u));
    }
  ],
  dum: [
    12,
    () => {
      if (G.floor) return G.exit();
      const e = r.pick(G.city.entries) as any;
      if (e) G.enterFloor(e.b, e.sec, 0, 'vchod');
    }
  ],
  patro: [10, () => G.floor && G.stairs(r.ch(0.7))],
  domu: [4, () => G.c.base.b >= 0 && G.enterFloor(G.c.base.b, G.c.base.sec, G.c.base.floor, 'domu')],
  spanek: [3, () => G.sleep(r.pick([1, 4, 8]))],
  den: [3, () => G.newDay()],
  cesta: [
    4,
    () => {
      // uprostřed zatmívačky se cestovat nedá ani ve hře
      if (G.lock) return;
      const M = r.pick([...CITIES.map(c => c.id), ...(okoli(S.city) || []).map((m: any) => m.id)]),
        d0 = dayN(),
        nov = !S.cities[M],
        od = S.city;
      nyni = 'cesta ' + od + '→' + M;
      prestup(G, M, 0);
      dorazil(G, { km: r.int(5, 3000), auto: null }, '', d0, nov);
    }
  ],
  situace: [
    8,
    () => {
      const kde = r.pick(G.floor ? ['dum', 'vytah', 'noc', 'parta'] : ['ulice', 'mesto', 'dvur', 'cesta', 'parta']) as any,
        v = vyber(G, kde);
      nyni = 'situace ' + kde + ' ' + (v?.s.id || '–');
      if (v) G.spust(v, kde, 0);
    }
  ],
  boj: [
    3,
    () => {
      const f = r.pick(Object.keys(FOES));
      nyni = 'boj ' + f;
      G.jump(f, r.int(1, 4), r.ch(0.5));
    }
  ],
  vec: [
    8,
    () => {
      const s = r.pick(S.inv) as any;
      if (s) {
        nyni = 'použít ' + s.i;
        G.use(s);
      }
    }
  ],
  venku: [
    8,
    () => {
      if (G.floor) return;
      const L = okolo(G, 30);
      if (!L.length) return;
      const z = r.pick(L) as any;
      nyni = 'venku ' + z.p.k;
      return pouzijVenku(G, z);
    }
  ],
  jdi: [10, () => G.act([G.me.x + r.int(-12, 12), G.me.z + r.int(-12, 12)], true, () => {}, true)],
  dvere: [
    8,
    () => {
      if (!G.floor) return;
      const L = (G.lvl.doors || []).filter((d: any) => d.f || d.flat);
      const d = r.pick((G.lvl.doors || []) as any[]) as any;
      void L;
      if (d) G.act([d.x, d.z], true, () => {}, true);
    }
  ],
  cas: [3, () => (S.t += r.int(1, 14) * 60)],
  najezd: [
    4,
    () => {
      const Y = G.yard;
      if (!Y || G.floor || G.rd) return;
      const t = r.pick(Object.keys(TAHY)) as Tah;
      nyni = 'nájezd ' + t;
      nastavTah(G.c, t);
      Y.y.wave = r.int(0, 12);
      G.live();
    }
  ],
  // totéž přes rozhodovací okno: doma, na dvoře i z druhého konce města
  noc: [
    3,
    () => {
      if (!G.yard || G.rd || G.mode !== 'volno') return;
      const t = r.pick(Object.keys(TAHY)) as Tah;
      nyni = 'noc ' + t;
      nastavTah(G.c, t);
      void prijeli(G, false);
    }
  ],
  dvur: [
    4,
    () => {
      // postaví pár strojů hned vedle, ať je co ovládat a co bránit
      const Y = G.yard;
      if (!Y || G.floor) return;
      const k = r.pick(Object.keys(STAVBY).filter(q => !JE_PAS(q) && q !== 'podchod' && q !== 'potrubi'));
      nyni = 'postaví ' + k;
      for (let i = 0; i < 160; i++) {
        const x = G.me.x + r.int(-22, 22),
          z = G.me.z + r.int(-22, 22),
          o = r.int(0, 3) as any;
        if (Y.why(k, x, z, o)) continue;
        const m: any = { id: Y.y.n++, k, x, z, r: o, hp: Y.hpMax(k), rec: 0, in: { uhli: 9 }, out: 0, p: 0 };
        if (k === 'kulomet') m.am = 36;
        Y.y.m.push(m);
        Y.index();
        Y.sver++;
        G.solids();
        break;
      }
    }
  ],
  smrt: [3, () => G.hurt(9999)],
  dobyt: [
    2,
    () => {
      const e = r.pick(G.city.entries) as any;
      if (e && !G.floor) G.capture(e.b, e.sec);
    }
  ],
  problem: [2, () => MOC.novyProblem(S.city)],
  moc: [
    3,
    () => {
      const s = r.pick(STAVBY5);
      nyni = 'velká stavba ' + s.id;
      if (!MOC.stavbaNe(s, S.city)) MOC.zacniStavbu(G, s);
      const x = r.pick(MOC.mocS().st);
      if (x) MOC.navez(G, x);
    }
  ],
  vyhlas: [2, () => MOC.vyhlas(G, S.city, r.pick(VYHLASKY).id)],
  plan: [1, () => r.pick(MOC.nabidka()) && MOC.zacniPlan(G, r.pick(MOC.nabidka()))],
  osada: [2, () => zalozOsadu(G)],
  vyprava: [2, () => VYP.vysli(G, r.pick(['sber', 'lov', 'pruzkum', 'karty']), r.shuf([...G.c.crew]).slice(0, 2))],
  tyden: [
    1,
    () => {
      for (let i = 0; i < 7; i++) {
        S.t += 1440;
        G.newDay();
      }
    }
  ],
  obleceni: [
    2,
    () => {
      for (const [q, d] of Object.entries(ITEMS))
        if (d.slot && r.ch(0.1)) (S.eq as any)[d.slot === 'zbran' && d.ammo ? 'zbran2' : d.slot] = mk(q, 1, r.int(0, 60), r.int(0, 3));
      G.dress();
    }
  ],
  zdravi: [6, () => ((S.hp = maxHp()), (S.food = S.water = S.warm = S.nrg = 90), (S.rad = 0))],
  stavba: [
    6,
    () => {
      if (G.floor) return;
      if (!ui.st.on) return ui.yard();
      const k = r.pick(Object.keys(STAVBY));
      nyni = 'stavět ' + k;
      ui.st.open(k);
    }
  ],
  stroj: [
    4,
    () => {
      const L = G.yard?.y.m || [];
      if (!L.length || G.floor) return;
      const m = r.pick(L) as any;
      nyni = 'stroj ' + m.k;
      if (!ui.st.on) ui.st.open();
      ui.st.machine(m);
    }
  ]
};
const vahy = Object.fromEntries(Object.entries(CINY).map(([k, v]) => [k, v[0]]));
const NESMYSL = /undefined|\bNaN\b|\[object|Infinity|\bnull\b|function|=>/;
let kont = 0;
function kontrola() {
  const t = (document.getElementById('ui') as HTMLElement).innerText,
    m = t.match(NESMYSL);
  if (m) pis('TEXT „' + t.slice(Math.max(0, m.index! - 45), m.index! + 40).replace(/\s+/g, ' ') + '“');
  for (const q of document.querySelectorAll<HTMLElement>('#ui [data-tip]'))
    if (NESMYSL.test(q.dataset.tip!)) pis('BUBLINA „' + q.dataset.tip!.slice(0, 160) + '“');
  if (++kont % 12) return;
  // čísla v uložené hře
  const jdi = (o: any, c: string, d = 0) => {
    if (d > 7 || !o) return;
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'number' && !Number.isFinite(v)) pis('ČÍSLO ' + c + '.' + k + ' = ' + v);
      else if (typeof v === 'object') jdi(v, c + '.' + (/^\d|:|~|#/.test(k) ? '*' : k), d + 1);
    }
  };
  jdi(S, 'S');
  for (const [n, L] of [
    ['inv', S.inv],
    ['store', S.store]
  ] as const)
    for (const s of L) if (!(s.n > 0) || !ITEMS[s.i]) pis('POČET ' + n + ' ' + s.i + ' × ' + s.n);
  if (S.rub < 0) pis('ZÁPORNÉ PENÍZE');
}
/** Peníze v mínusu se hlásí ve chvíli, kdy do něj spadnou: stopa pak ukáže viníka. */
let hlidana: unknown = null;
function hlidejPenize() {
  if (hlidana === S) return;
  hlidana = S;
  let v = S.rub;
  Object.defineProperty(S, 'rub', {
    configurable: true,
    enumerable: true,
    get: () => v,
    set: x => {
      if (x < 0 && v >= 0) pis(`DO MÍNUSU z ${Math.round(v)} na ${Math.round(x)} ` + zas(new Error().stack));
      v = x;
    }
  });
}
export async function opice(o: { seed: number; ms: number; stupen: number }) {
  r = rng(o.seed * 77 + 5);
  nemackej();
  SPD.k = 1e6;
  SPD.sim = true;
  S.goals.uvod = 1;
  const e = w.se.e,
    snimek = e.frame.bind(e);
  e.frame = () => {};
  zkus('bohatý svět', () => bohaty(o.stupen));
  // kdo naposled zamkl hru, když ji pak nikdo neodemkne
  let zamek = !!G.lock,
    odkud = '';
  Object.defineProperty(G, 'lock', {
    configurable: true,
    get: () => zamek,
    set: v => {
      if (v && !zamek) odkud = nyni + ' ' + zas(new Error().stack);
      zamek = v;
    }
  });
  const T = performance.now();
  let zam = 0,
    zamT = 0,
    stej = 0,
    posl = '';
  while (performance.now() - T < o.ms) {
    O.akci++;
    hlidejPenize();
    if (O.akci % 5 === 0) await spi(1);
    nyni = '';
    try {
      if (G.mode === 'konec') {
        const b = [...document.querySelectorAll<HTMLElement>('#wn [data-o]:not([disabled]), #wn button:not([disabled])')].filter(videt);
        nyni = 'prohra';
        if (ui.cur === 'dead' && r.ch(0.6)) {
          // nic, co přijde se zpožděním, nesmí obrazovku prohry zavřít
          const k = r.pick(['close', 'captured', 'news', 'bag', 'map', 'level', 'situace', 'klavesa', 'boj', 'rest']);
          nyni = 'prohra a ' + k;
          if (k === 'close') ui.close();
          else if (k === 'captured') ui.captured((r.pick(G.city.entries) as any).b + '/0');
          else if (k === 'news') ui.news(['Zkouška'], 'Den');
          else if (k === 'klavesa') klavesa(r.pick(['Escape', 'i', 'm', 'h', 'b', 'n', 'F1']));
          else if (k === 'boj') G.jump('lupic', 1);
          else if (k === 'situace') void ui.situace({ s: { id: 'x', kde: ['dum'], ic: 'crown', t: 'x', o: [] }, k: {} }, 'dum');
          else ui[k]();
          if (ui.cur !== 'dead' || G.mode !== 'konec') pis('PROHRA ZMIZELA po ' + k + ' okno=' + ui.cur + ' ' + G.mode);
        }
        if (b.length) udalost(r.pick(b), 'klik');
        await spi(6);
        if (++zam > 400) {
          pis('KONEC VISÍ');
          break;
        }
        continue;
      }
      if (G.mode === 'boj') {
        const F = G.F;
        zam = 0;
        if (F && F.my && !F.busy && !F.over) {
          if (r.ch(0.3)) r.ch(0.4) ? platno() : r.ch(0.7) ? klikni() : klavesa();
          else {
            nyni = 'tah';
            await tah(F);
          }
          if (F.round > 50) F.end('opice');
          if (S.hp < maxHp() * 0.3 && r.ch(0.7)) S.hp = maxHp();
        }
        await pust();
        if (++stej > 3000) {
          pis('BOJ VISÍ my=' + F?.my + ' busy=' + F?.busy + ' over=' + F?.over);
          break;
        }
        continue;
      }
      stej = 0;
      const okno = ui.cur || (document.querySelector('.op') ? 'event' : '') || (ui.st.on ? 'stavba' : '');
      if (okno) O.okna[okno] = (O.okna[okno] || 0) + 1;
      // zámek bez okna: něco drží hru
      if (G.lock && !okno) {
        await pust();
        G.update(0.03);
        if (!zam) zamT = performance.now();
        if (++zam % 200 === 199) await spi(4);
        // některé záběry trvají skutečné dvě vteřiny, takže nestačí počítat kroky
        if (zam > 2600 && performance.now() - zamT > 6000) {
          pis('ZÁMEK DRŽÍ okno=' + ui.cur + ' ' + odkud);
          O.uvaz++;
          G.lock = false;
          zam = 0;
        }
        continue;
      }
      zam = 0;
      if (okno && r.ch(0.86)) {
        klikni();
        if (r.ch(0.06)) {
          if (okno !== 'event') klavesa('Escape');
        }
        if (okno === posl) {
          if (okno !== 'event' && r.ch(0.03)) ui.close();
        }
        posl = okno;
      } else if (r.ch(0.16)) klavesa();
      else if (r.ch(0.2)) platno();
      else if (r.ch(0.18)) klikni();
      else if (!okno || r.ch(0.4)) {
        const k = r.w(vahy as any) as any as string;
        nyni = k;
        O.akce[k] = (O.akce[k] || 0) + 1;
        const v = CINY[k][1]();
        if (v && typeof v.then === 'function') v.catch((e: any) => pis('SLIB ' + k + ' ' + zas(e)));
      }
      for (let i = 0; i < 3; i++) {
        await pust();
        G.update(0.05);
      }
      if (O.akci % 9 === 0) snimek(0.03);
      ui.frame?.(0.05);
      kontrola();
    } catch (e) {
      pis('PÁD ' + zas(e));
      await spi(3);
    }
    if (nyni) stopa.push(nyni);
    if (stopa.length > 30) stopa.splice(0, 15);
  }
  return JSON.stringify({
    seed: o.seed,
    ...O,
    prvku: Object.keys(O.prvku).length,
    den: dayN(),
    lvl: S.lvl,
    mesto: S.city,
    startu: S.moc.rak?.n || 0,
    kg: Math.round(kg()),
    sklad: S.store.reduce((a, s) => a + val(s), 0),
    ms: Math.round(performance.now() - T0)
  });
}
w.opice = opice;
w.bohaty = bohaty;
void Z;
void klid;
// pohled z očí: zkoušky otáčejí hlavou a přepínají pohled přímo
(window as any).zoci = zoci;
(window as any).volbyHry = volbyHry;
(window as any).strana = strana;
