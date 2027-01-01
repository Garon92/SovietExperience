// POZOR, PROZRAZUJE: setkání u hlasu. Kdo tam čeká, kdo se skrývá, kdo přijel dřív a co se stane, když hráč dojde až k němu.
import { strana } from '../core/strana';
import { uvodTicho, krokU } from './uvod';
import type { Goal, Hra } from './base';
import type { Fx, Vol } from '../data/events';
import type { Lek } from '../data/hlasy';
import { hlidejDiv, usadStrazce } from './divy';
import { hlasMista } from '../data/mista';
import type { Clovek, HlasS } from '../core/state';
import type { Dov } from '../data/postava';
import { S, clamp, dayN, neb } from '../core/state';
import { hash, rng, R } from '../core/rng';
import type { P2 } from '../world/level';
import { audio, VlnaD } from '../audio/audio';
import { hlasMer } from '../ui/mer';
import { zamekOkno } from '../ui/zamek';
import { bezi, hlasTady, klicHlasu, kodHlasu, uzHotovo, vecerHlasu, vel, zavod, zleS, Velky, Maly } from './hlasy';
import { prijimac } from './radio';
import { vyucen } from './lide';
import { objednany, Npc } from './people';
import { podoba } from './podoba';
import { SPD, Unit } from './units';
import { bylLek, smiLek, rozsvit, stin, zachvej, zhasinej } from './strach';
import type { Kdo } from './rezie';
import { volbyMoci } from './uhlasu-moc';
import { svatebni } from './hloucek';

type V = Velky & { maly?: Maly };
const DEN = 1440;
/** Jak dlouho rozebírají místo ti, kdo přijeli dřív (minuty). */
const NAKLADAJI = 4 * DEN;
/** Značka u hlasu: co se tu už stalo. */
const zn = (id: string, k: string) => 'hl:' + id + '/' + k;
const uid = (id: string) => 'hl:' + id;
const cekej = (ms: number) => new Promise<void>(d => setTimeout(d, ms));
const spot = (G: Hra) => G.city.spots.find(s => (s.t as string) === 'hlas');
const zlych = (v: V) => (v.zli || []).flatMap(([f, n]) => Array<string>(n).fill(f));
/** Koho hráč pozná jménem nebo aspoň hlasem: ten, kdo volal. */
const volal = (v: V) => (v.maly ? v.maly.kdo : v.kdo) !== undefined && v.kdo !== undefined;

// ——— na čem to stojí ———
type Stav = 'past' | 'hlidano' | 'zamek' | 'souper' | 'pozde' | 'volno';
function stav(G: Hra, v: V, h?: HlasS): Stav {
  const c = G.c,
    zbyva = zlych(v).some((_, j) => !c.dead[`${uid(v.id)}:${j}`]);
  if (v.d === 'past') return zbyva ? 'past' : 'volno';
  if (v.d === 'ticho') return zbyva ? 'hlidano' : 'volno';
  if (v.d === 'cisla') return c.met[zn(v.id, 'kod')] ? 'volno' : 'zamek';
  if (v.d === 'souper') {
    const r = zavod(v.id, h);
    if (r == null || c.met[zn(v.id, 'pryc')] || !zbyva || S.t < r) return 'volno';
    return S.t < r + NAKLADAJI ? 'souper' : 'pozde';
  }
  return 'volno';
}

// ——— kdo tam stojí ———
/** Nejbližší volná dlaždice; `mimo` z ní vyřadí tu, kam si má stoupnout hráč. */
export function vedle(G: Hra, x: number, z: number, od: number, po: number, ok: (p: P2) => boolean = () => true): P2 | null {
  const L = G.city.lvl;
  for (let r = od; r <= po; r++) {
    const M: P2[] = [];
    for (let a = -r; a <= r; a++)
      for (let b = -r; b <= r; b++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
        const p: P2 = [x + a, z + b];
        if (L.free(...p) && !G.street.some(u => u.x === p[0] && u.z === p[1]) && !(G.me && G.me.x === p[0] && G.me.z === p[1]) && ok(p)) M.push(p);
      }
    // nejradši před věcí, ne za ní: tam je na něj vidět
    if (M.length) return M.sort((p, q) => q[0] + q[1] - p[0] - p[1])[0];
  }
  return null;
}
/** Volná místa v mezikruží, daleko od sebe a kam se dá dojít. */
function rozmisti(
  G: Hra,
  x: number,
  z: number,
  od: number,
  po: number,
  n: number,
  r: { shuf<T>(L: T[]): T[] },
  ok: (p: P2) => boolean = () => true
): P2[] {
  const L = G.city.lvl,
    M: P2[] = [],
    o: P2[] = [];
  for (let a = -po; a <= po; a++)
    for (let b = -po; b <= po; b++) {
      const d = Math.hypot(a, b);
      if (d >= od && d <= po && L.free(x + a, z + b) && ok([x + a, z + b])) M.push([x + a, z + b]);
    }
  r.shuf(M);
  for (const mezera of [3.5, 2, 1])
    for (const p of M) {
      if (o.length >= n) return o;
      if (o.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < mezera)) continue;
      if (G.street.some(u => u.x === p[0] && u.z === p[1])) continue;
      if (L.path(p, [x, z], { near: true, shut: true, max: 5000 })) o.push(p);
    }
  return o;
}
function nepritel(G: Hra, v: V, f: string, id: string, p: P2, st: Unit['st'], n: number): Unit {
  const u = G.foe(f, id, p, G.street, 0, st, n);
  u.hlas = v.id;
  // kdo si na někoho počkal, ten si to na poslední chvíli nerozmyslí
  u.pritel = false;
  return u;
}
/** Rozestaví u hlasu lidi. Volá se pokaždé, když se plní ulice; kdo už stojí, zůstane. */
export function usad(G: Hra) {
  usadStrazce(G);
  const sp = spot(G);
  if (!sp) return;
  const t = hlasTady(),
    po = !t,
    v: V | undefined = t?.v || vel(S.hl?.po?.m === S.city ? S.hl!.po!.id : hlasMista(S.city) || '');
  if (!v) return;
  const c = G.c,
    r = rng(hash(v.id + '/lidi/' + S.seed)),
    je = (id: string) => G.street.some(u => u.id === id) || !!c.met[id] || !!c.dead[id],
    st = t && stav(G, v, t.h);
  // kdo volal, stojí u svého světla, i když už nevolá. Když to dopadlo špatně, není tu nikdo
  if (volal(v) && !(po && zleS(v.id)) && !je(uid(v.id))) {
    const p = vedle(G, sp.x, sp.z, 1, 4);
    if (p) {
      const [jm, vek] = v.kdo!,
        u = G.npc(objednany(uid(v.id), hash(v.id + S.seed), jm, { vek, zena: zenaHlasu(v) }), p, G.street, 0);
      u.hlas = v.id;
      umi(u.npc?.c || null, REMESLO[v.id]);
      const spolu = v.maly?.spolu;
      if (spolu?.par) u.a?.setLook(svatebni(!!zenaHlasu(v)));
      // kdo tu není sám, zůstane stát u svých a nejde si sednout jinam
      if (spolu) u.cin = 'idle';
      const s = G.city.start || [sp.x + 5, sp.z + 5];
      u.ry = u.tr = Math.atan2(s[0] - p[0], s[1] - p[1]);
    }
  }
  if (!t) return;
  const Z = zlych(v),
    zije = Z.map((f, j) => [f, `${uid(v.id)}:${j}`] as const).filter(([, id]) => !je(id));
  if (st === 'past') {
    // kdo tomu nevěřil, ten je vidí dřív než oni jeho. Kdo už do toho jednou šlápl, taky
    if (t.h?.ver === 0 || c.met[zn(v.id, 'past')]) {
      const M = rozmisti(G, sp.x, sp.z, 3, 9, zije.length, r);
      zije.forEach(([f, id], i) => M[i] && (nepritel(G, v, f, id, M[i], 'sedi', Z.length).home = [M[i]]));
    }
  } else if (st === 'hlidano' || (v.d === 'prosba' && Z.length)) {
    // u vysílače žijí jiní, kolem vesnice krouží vlci
    const M = st === 'hlidano' ? rozmisti(G, sp.x, sp.z, 3, 10, zije.length, r) : rozmisti(G, sp.x, sp.z, 17, 26, zije.length, r);
    zije.forEach(([f, id], i) => M[i] && nepritel(G, v, f, id, M[i], 'bloudi', Z.length));
  } else if (st === 'souper') {
    const M = rozmisti(G, sp.x, sp.z, 1, 7, Z.length, r);
    Z.forEach((_, j) => {
      const id = `${uid(v.id)}:r${j}`;
      if (!M[j] || je(id) || c.dead[`${uid(v.id)}:${j}`]) return;
      const n = objednany(id, hash(id + S.seed), '', { zena: false });
      n.por = n.c!.por = 'maskovany';
      const u = G.npc(n, M[j], G.street, 0);
      u.hlas = v.id;
      u.ry = u.tr = Math.atan2(sp.x - M[j][0], sp.z - M[j][1]);
    });
  }
  kolem(G, v, sp, r, je);
}
/** Kde je nebezpečno, tam nečeká jen hlas. Krouží kolem a hráč se jim může vyhnout. */
function kolem(G: Hra, v: V, sp: { x: number; z: number }, r: ReturnType<typeof rng>, je: (id: string) => boolean) {
  const D = neb(G.c);
  if (!G.city.vlastni || D < 1 || ['past', 'souper', 'ticho'].includes(v.d) || v.zli) return;
  const n = Math.min(4, 1 + Math.round(D * 0.6)),
    druh = r.pick(D < 2 ? (['pes', 'vlk', 'lupic'] as const) : (['vlk', 'maroder', 'lupic', 'vojak'] as const)),
    f = G.koho(druh, v.id),
    s = G.city.start || [sp.x, sp.z],
    M = rozmisti(G, sp.x, sp.z, 13, 34, 1, r, p => Math.hypot(p[0] - s[0], p[1] - s[1]) > 17);
  if (!M[0]) return;
  const P = rozmisti(G, M[0][0], M[0][1], 0, 5, n, r);
  P.forEach((p, j) => {
    const id = `${uid(v.id)}:o${j}`;
    if (!je(id)) G.foe(f, id, p, G.street, 0, 'bloudi', n);
  });
}

// ——— co je slyšet ———
/** Volá žena? Platí stejně pro hlas v rádiu, pro postavu na místě i pro toho, kdo jde s hráčem. */
export const zenaHlasu = (v: V): boolean | undefined =>
  !v.kdo ? undefined : v.maly ? (v.maly.zena != null ? !!v.maly.zena : hash(v.id + 'zena') % 2 === 0) : v.kdo[2] === 'z';
/** Jak hlas zní; stejný popis dostane rádio i místo. */
export const vlnaD = (v: V): VlnaD => ({
  id: v.id,
  d: v.d === 'moc' ? 'prosba' : v.d,
  kraj: v.kraj,
  lek: v.lek,
  hra: v.hra,
  kod: v.d === 'cisla' ? kodHlasu(v.id) : undefined,
  zena: zenaHlasu(v),
  vek: v.kdo?.[1],
  nal: v.d === 'prosba' || v.d === 'moc' ? -0.7 : v.d === 'nabidka' ? 0.4 : v.d === 'past' ? 0.6 : 0
});
/** Kdo hraje, kdy zmlkl a co už hráč slyšel. Platí, dokud neodjede. */
let U: { m: string; id: string; mlci: number; zdravil?: boolean; prvni?: boolean; r0: number } | null = null,
  hraje = '',
  tik = 0;
const umlc = (G: Hra) => {
  if (hraje) audio.vlna(null);
  hraje = '';
  hlasMer(G.ui as any, null);
};
/** Kdy nejdřív se má na stupnici něco změnit. */
const H0 = () => Math.min(...S.hl!.dal.map((t, sl) => (S.hl!.L.some(h => h.sl === sl) ? Infinity : t)));
/** Hlas je slyšet z místa, odkud vychází, a čím blíž je hráč, tím víc se kolem něj děje. */
export function hlidejHlas(G: Hra, dt: number) {
  if ((tik -= dt) > 0) return;
  tik = 0.2;
  if (G.me) hlidejDiv(G);
  if (!G.me || !S.hl || G.mode === 'konec') return void (U && umlc(G), (U = null));
  // na stupnici se ozval někdo nový
  if (H0() <= S.t && !uvodTicho() && krokU() !== 'vecer' && vecerHlasu().length && prijimac(G)) {
    audio.sfx('static', { vol: 0.35, rate: 0.8 });
    G.ui.toast('V rádiu někdo mluví', 'radio', 1);
    G.ui.hud();
  }
  // hlas je vyřešený a místo ještě vypadá postaru
  if (G.mode === 'volno' && !G.lock && !G.floor && !G.ui.cur && G.city.vlastni && G.city.hl !== undefined && G.city.hl !== klicHlasu(S.city))
    return void promena(G);
  // do obyčejného města někdo přijel nebo z něj odjel a hráč na něj čeká venku. Uvnitř se město překreslí samo
  if (!G.floor && G.city.hl !== undefined && !G.city.vlastni && G.city.hl !== klicHlasu(S.city) && klidVenku(G)) return void prijezd(G);
  const t = hlasTady(),
    sp = t && spot(G);
  if (!t || !sp) return void (U && umlc(G), (U = null));
  const { v, h } = t,
    me = G.me,
    d = Math.hypot(me.px - sp.x - 0.5, me.pz - sp.z - 0.5);
  if (!U || U.id !== v.id || U.m !== S.city) U = { m: S.city, id: v.id, mlci: 0, r0: Math.max(46, d + 8) };
  const blizko = clamp(1 - d / U.r0, 0, 1),
    st = stav(G, v, h),
    ted = performance.now(),
    // u zavřených oken a v boji se neposlouchá; z přijímače hraje rádio samo
    ticho = G.mode === 'boj' || G.ui.cur === 'radio' || v.d === 'ticho' || U.mlci > ted || (st !== 'volno' && st !== 'past' && st !== 'zamek');
  if (ticho) {
    if (hraje) audio.vlna(null);
    hraje = '';
  } else {
    audio.vlna(vlnaD(v), {
      v: Math.pow(blizko, 1.5) * (G.floor ? 0.55 : 1),
      pan: clamp(strana(sp.x - me.px, sp.z - me.pz) / 30, -0.85, 0.85),
      tlum: G.floor ? 0.7 : clamp((d - 14) / 60, 0, 0.45),
      sig: 1
    });
    hraje = v.id;
  }
  hlasMer(G.ui as any, G.mode === 'volno' ? blizko : null, { ic: v.ic, t: v.cs });
  if (G.mode !== 'volno' || G.lock || G.floor || G.scena) return;
  // co hráč viděl na vlastní oči, to platí, i když o tom rádio nemluvilo
  if (h && (st === 'souper' || st === 'pozde')) bezi(h);
  if (st === 'souper' && !G.street.some(u => u.hlas === v.id && u.st !== 'mrtvy')) return void dojeli(G, v, sp);
  if (st === 'pozde') odvezli(G, v);
  if (v.d === 'souper' && st === 'volno' && !U.prvni && h?.r && !G.c.met[zn(v.id, 'pryc')]) {
    U.prvni = true;
    if (S.t < h.r) G.ui.toast('Zatím tu nikdo jiný není', 'hodiny', 1);
  }
  if (d < 7 && !U.zdravil && G.ui.cur === '') pozdrav(G, v, h?.ver === 0);
  if (d < 8.5 && st === 'past' && !G.street.some(u => u.hlas === v.id && u.side === 'zly' && u.st !== 'mrtvy')) return void zaklapni(G, v);
  if (d < 9.5 && v.lek && !G.c.met[zn(v.id, 'lek')]) lekni(G, v, sp);
}
const POZDRAVY: Record<string, string[]> = {
  prosba: ['Tady! Jsme tady!', 'Ono to někdo slyšel.', 'Už jsem ani nedoufal.', 'Přišel jsi. Vážně.'],
  nabidka: ['Tak přece někdo.', 'Ruce z kapes. No vidíš.', 'Pojď blíž, nekoušu.'],
  pisnicka: ['Ještě sloka. Sedni si.', 'Pst. Teď přijde to hezké.', 'Věděl jsem, že se to nese.'],
  cesta: ['Za chvíli jedeme dál.', 'Pojď se ohřát, než pojedeme.', 'Dlouho tu nestojíme.'],
  jine: ['Slyšíš to taky?']
};
function pozdrav(G: Hra, v: V, zbran: boolean) {
  const u = G.street.find(q => q.id === uid(v.id) && q.st !== 'mrtvy');
  U!.zdravil = true;
  if (!u) return;
  const L = (POZDRAVY[v.d === 'moc' ? 'prosba' : v.d] || POZDRAVY.jine).filter(x => !(u.npc?.f && /jsem/.test(x))),
    [x, y, z] = u.head;
  // ať bublina nezakryje značku nad hlavou
  G.ui.float([x, y + 0.75, z], zbran ? (ozbrojen() ? 'Nestřílej!' : 'Proč stojíš tak daleko?') : L[hash(v.id) % L.length], '#f0dca0');
  u.face(G.me.x, G.me.z);
}

// ——— leknutí ———
const ODPOVEDI = ['Kdo je tam?', 'Stůj.', 'Dýcháš jinak než ostatní.', 'Konečně.'];
const LEKNI: Record<Lek, (G: Hra, v: V, sp: { x: number; z: number }) => number> = {
  // zmlkne, jakmile je hráč u něj. Když odejde, začne znovu
  stop: () => {
    audio.ztis(0, 5);
    return 9e9;
  },
  zhasne: (G, _v, sp) => {
    audio.ztis(0, 7);
    const ms = zhasinej(G, sp.x, sp.z, 30, 5),
      m = S.city;
    audio.srdce(0.7, 6);
    setTimeout(() => {
      if (S.city !== m || G.mode !== 'volno' || G.lock) return;
      void G.dim(0.62, 500);
      setTimeout(() => G.dim(0, 900), 4600);
    }, ms);
    return 8000;
  },
  dvere: (G, _v, sp) => {
    const B = G.city.entries.filter(e => Math.hypot(e.out[0] - sp.x, e.out[1] - sp.z) < 40),
      e = B[Math.floor(Math.random() * B.length)]?.out || [sp.x - 8, sp.z],
      pan = clamp(strana(e[0] - G.me.x, e[1] - G.me.z) / 24, -0.9, 0.9);
    audio.ztis(0, 5);
    audio.sfx('skrip', { vol: 0.5, rate: 0.7, pan });
    setTimeout(() => {
      audio.sfx('lek_dvere', { vol: 0.9, pan });
      zachvej(G, sp.x, sp.z, 30, 500);
      G.e.shake = Math.max(G.e.shake || 0, 0.12);
    }, 1500);
    return 5000;
  },
  stin: G => {
    audio.ztis(0.15, 9);
    stin(G, { d: 13, ms: 20000 });
    return 1200;
  },
  odpoved: (G, v, sp) => {
    // dvě vteřiny ticha a pak promluví na hráče, zblízka a bez rádia
    const s = audio.odpovi(vlnaD(v));
    setTimeout(() => {
      if (S.city !== U?.m || G.mode === 'boj') return;
      if (!s) audio.sfx('static', { vol: 0.5 });
      G.ui.float([sp.x + 0.5, 1.9, sp.z + 0.5], ODPOVEDI[hash(v.id) % ODPOVEDI.length], '#cfe6ff');
      audio.srdce(0.5, 4);
    }, 1900);
    return Math.max(5200, (s + 2) * 1000);
  },
  zvoni: (G, _v, sp) => {
    const m = S.city;
    audio.ztis(0.1, 8);
    for (let i = 0; i < 4; i++)
      setTimeout(
        () =>
          S.city === m &&
          !G.ui.cur &&
          G.mode === 'volno' &&
          audio.sfx('telefon', { vol: 0.75, pan: clamp(strana(sp.x - G.me.px, sp.z - G.me.pz) / 30, -0.8, 0.8) }),
        400 + i * 2300
      );
    return 9500;
  }
};
function lekni(G: Hra, v: V, sp: { x: number; z: number }) {
  if (!smiLek()) return;
  G.c.met[zn(v.id, 'lek')] = 1;
  bylLek();
  if (hraje) audio.vlna(null);
  hraje = '';
  const ms = LEKNI[v.lek!](G, v, sp);
  U!.mlci = performance.now() + ms;
  if (ms < 1e6) return;
  // kdo couvne, ten to za zády zase uslyší
  const m = S.city,
    T = setInterval(() => {
      if (S.city !== m || !U || U.id !== v.id) return clearInterval(T);
      if (Math.hypot(G.me.px - sp.x, G.me.pz - sp.z) < 16) return;
      U.mlci = 0;
      clearInterval(T);
    }, 400);
}

// ——— léčka ———
const HLASKY = [
  'Říkal jsem, že někdo přijde.',
  'Další. To je dneska třetí.',
  'Na ten hlas slyší každý.',
  'Batoh polož na zem.',
  'Teplo tu není. Ale ty tu zůstaneš.'
];
/** Věta ze tmy: je vidět jen ona, a to tam, odkud přišla. */
export function zeTmy(G: Hra, u: { head: [number, number, number] }, t: string, jak = '') {
  const p = G.e.worldToScreen(...u.head),
    e = document.createElement('div');
  e.className = 'zetmy ' + jak;
  e.textContent = t;
  e.style.left = clamp(p.x, 190, innerWidth - 190) + 'px';
  e.style.top = clamp(p.y, 120, innerHeight - 120) + 'px';
  document.body.append(e);
  setTimeout(() => e.remove(), 2700);
}
async function zaklapni(G: Hra, v: V) {
  const c = G.c,
    m = S.city;
  c.met[zn(v.id, 'past')] = 1;
  G.lock = true;
  G.me.path = [];
  G.goalAct = null;
  G.me.run = false;
  bylLek();
  umlc(G);
  audio.ztis(0, 6);
  const obraz = document.body.classList;
  obraz.add('scena');
  // nejdřív zmlkne hlas, pak zhasne lampa po lampě a nakonec i okna. Ve tmě je slyšet, že tu nikdo není sám
  await cekej(650);
  const ms = zhasinej(G, G.me.x, G.me.z, 26, 1.7);
  audio.srdce(0.9, 5);
  await cekej(Math.max(200, ms - 350));
  await G.dim(0.92, 380);
  await cekej(420);
  const zpet = () => {
    G.lock = false;
    obraz.remove('scena');
    return G.dim(0, 420);
  };
  if (S.city !== m || G.mode !== 'volno' || G.floor) return void zpet();
  const Z = zlych(v)
      .map((f, j) => [f, `${uid(v.id)}:${j}`] as const)
      .filter(([, id]) => !c.dead[id]),
    vidi = (p: P2) => G.lvl.los([G.me.x, G.me.z], p),
    P = rozmisti(G, G.me.x, G.me.z, 5, 9, Z.length, R, vidi),
    L = Z.filter((_, i) => P[i]).map(([f, id], i) => {
      const u = nepritel(G, v, f, id, P[i], 'zly', Z.length);
      u.angry = true;
      u.vis = true;
      u.face(G.me.x, G.me.z);
      u.ry = u.tr;
      return u;
    });
  G.units = G.street;
  G.look2();
  if (!L.length) return void zpet();
  // první, co z nich je, jsou kroky a hlas; vidět jsou, až když světla zase naskočí
  const zvire = ['vlk', 'pes', 'krysa', 'medved', 'ozarpes', 'bledy'].includes(L[0].foe!.id);
  for (let i = 0; i < Math.min(4, L.length + 1); i++) {
    const u = L[i % L.length];
    audio.sfx(zvire ? 'growl' : 'step_snow', {
      vol: 0.55 + i * 0.12,
      rate: 0.8 + (i % 2) * 0.1,
      pan: clamp(strana(u.px - G.me.px, u.pz - G.me.pz) / 12, -0.9, 0.9)
    });
    await cekej(210);
  }
  if (!zvire) zeTmy(G, L[0], HLASKY[hash(v.id) % HLASKY.length]);
  await cekej(zvire ? 500 : 1300);
  audio.sfx('light_on', { vol: 0.8, rate: 0.8 });
  G.e.shake = Math.max(G.e.shake || 0, 0.1);
  await zpet();
  if (S.city === m && G.mode === 'volno' && !G.lock) G.fight(false, L[0]);
}

// ——— první pohled ———
/** Nejdřív je vidět jen světlo v dálce a slyšet hlas, teprve potom kamera doletí tmou k hráči. Klik nebo klávesa ji přeskočí. */
export async function prilet(G: Hra) {
  const t = hlasTady(),
    sp = spot(G),
    m = S.city;
  if (SPD.sim || !t || !sp || G.floor) return;
  const x0 = sp.x + 0.5,
    z0 = sp.z + 0.5,
    d = Math.hypot(G.me.px - x0, G.me.pz - z0);
  if (d < 12) return;
  let dal = false;
  const obraz = document.body.classList,
    klik = (e: Event) => {
      dal = true;
      e.stopPropagation();
      e.preventDefault();
    },
    plati = () => S.city === m && G.mode === 'volno' && !G.F,
    pockej = async (ms: number) => {
      for (const od = performance.now(); performance.now() - od < ms && !dal && plati();) await new Promise(r => requestAnimationFrame(r));
    };
  G.view.reveal(x0, z0, 9);
  G.scena = { x: x0, z: z0, ppm: G.basePpm() * 1.12, y: 1.1 };
  G.e.snap(x0, 1.1, z0);
  obraz.add('scena');
  // okno s mapou se teprve zavírá
  for (let i = 0; i < 30 && G.ui.cur; i++) await cekej(40);
  addEventListener('pointerdown', klik, true);
  addEventListener('keydown', klik, true);
  await pockej(900);
  // tatáž věta, za kterou hráč jel: poprvé bez šumu
  const u = G.street.find(q => q.id === uid(t.v.id));
  if (plati() && !dal) zeTmy(G, u || { head: [x0, 2.4, z0] }, `„${t.v.v.split(/(?<=[.!?…])\s/)[0].replace(/[„“]/g, '')}“`, 'teply');
  await pockej(2300);
  const ms = clamp(d * 55, 1500, 3000),
    od = performance.now();
  while (!dal && plati()) {
    const k = Math.min(1, (performance.now() - od) / ms),
      q = k * k * (3 - 2 * k);
    G.scena = { x: x0 + (G.me.px - x0) * q, z: z0 + (G.me.pz - z0) * q, ppm: G.basePpm() * (1.12 - 0.12 * q), y: 1.1 };
    if (k >= 1) break;
    await new Promise(r => requestAnimationFrame(r));
  }
  removeEventListener('pointerdown', klik, true);
  removeEventListener('keydown', klik, true);
  document.querySelectorAll('.zetmy').forEach(q => q.remove());
  G.scena = null;
  obraz.remove('scena');
  if (dal && plati()) G.e.snap(G.me.px, 0.9, G.me.pz);
}

// ——— kdo přijel dřív ———
/** Hráč ještě kopal, když zastavilo druhé auto. */
function dojeli(G: Hra, v: V, sp: { x: number; z: number }) {
  usad(G);
  const L = G.street.filter(u => u.hlas === v.id && u.side === 'npc');
  if (!L.length) return void (G.c.met[zn(v.id, 'pryc')] = 1);
  G.units = G.street;
  audio.sfx('motor', { vol: 0.8, pan: -0.4 });
  G.ui.toast(`${v.rival || 'Někdo'}: jsou tu taky`, 'hodiny', -1);
  // přijdou od vjezdu, ne z nebe
  const s = G.city.start;
  if (s)
    for (const u of L) {
      const p = vedle(G, s[0], s[1], 0, 6),
        kam: P2 = [u.x, u.z],
        c = p && G.city.lvl.path(p, kam, { near: true, shut: true, max: 30000 });
      if (!p || !c) continue;
      u.at(...p);
      u.spd = 3.6;
      u.goto(c);
    }
  void sp;
}
const souperi = (G: Hra, v: V) => G.street.filter(u => u.hlas === v.id && u.side === 'npc' && u.id !== uid(v.id) && u.st !== 'mrtvy');
function odejdou(G: Hra, v: V) {
  G.c.met[zn(v.id, 'pryc')] = 1;
  audio.sfx('motor', { vol: 0.7, pan: 0.3 });
  for (const u of souperi(G, v)) {
    u.npc!.gone = u.npc!.left = true;
    G.c.met[u.id] = 1;
    G.zmizi(u);
  }
}
/** Naložili a jedou: na ulici po nich zbudou jen koleje, stejně jako po načtení. Kdo se s hráčem zrovna pere, ten zůstane. */
const jedou = new WeakSet<Unit>();
function odvezli(G: Hra, v: V) {
  const L = G.street.filter(u => u.hlas === v.id && u.id !== uid(v.id) && u.st !== 'mrtvy' && !jedou.has(u));
  if (!L.length || L.some(u => u.side === 'zly' && u.honi > 0)) return;
  audio.sfx('motor', { vol: 0.7, pan: 0.3 });
  G.ui.toast(`${v.rival || 'Někdo'}: naložili a jsou pryč`, 'hodiny', -1);
  for (const u of L) {
    jedou.add(u);
    if (u.npc) u.npc.gone = u.npc.left = true;
    G.zmizi(u);
  }
}
/** Domluva skončila: z těch samých lidí se stanou protivníci. */
function rvacka(G: Hra, v: V) {
  const Z = zlych(v),
    L = souperi(G, v).map((u, j) => {
      const f = nepritel(G, v, Z[j % Z.length], `${uid(v.id)}:${j}`, [u.x, u.z], 'zly', Z.length);
      f.a.dispose();
      f.a = u.a;
      f.ry = f.tr = u.ry;
      f.angry = f.vis = true;
      G.street.splice(G.street.indexOf(u), 1);
      return f;
    });
  G.units = G.street;
  if (L[0]) G.fight(true, L[0]);
}
const volba = (cs: string, ic: string, p: number, ok: Fx, no?: Fx, x: Partial<Vol> = {}): Vol => ({ cs, ic, p, ok, no, ...x });
async function jednej(G: Hra, v: V) {
  const c = G.c,
    cena = Math.round((30 + neb(c) * 35) / 5) * 5,
    tbl = v.o.flatMap(o => [o.ok?.loot, o.no?.loot]).find(Boolean) || 'zasoby';
  let boj = false;
  const o: Vol[] = [
    volba('Vyhnat je', 'swords', 100, { t: '„Tak si pro to pojď.“', fce: () => void (boj = true) }),
    volba('Zaplatit, ať jedou', 'coin', 100, { t: 'Přepočítali to dvakrát a nasedli.', fce: () => odejdou(G, v) }, undefined, { rub: cena }),
    ...(c.met[zn(v.id, 'mluvil')]
      ? []
      : [
          volba(
            'Domluvit se na půl',
            'hand',
            45,
            {
              t: '„Půlka je víc než díra v hlavě.“ Svou půlku si odvezli hned.',
              xp: 25,
              fce: () => {
                c.met[zn(v.id, 'pul')] = 1;
                odejdou(G, v);
              }
            },
            { t: '„My jsme dělit nikdy neuměli.“', fce: () => void (c.met[zn(v.id, 'mluvil')] = 1) },
            { m: 'talk' }
          )
        ]),
    volba('Počkat, co nechají', 'hodiny', 100, {
      t: 'Odjeli za tmy. Pár věcí se jim nevešlo.',
      h: 6,
      warm: -20,
      loot: tbl,
      n: 2,
      hl: 2,
      fce: () => odejdou(G, v)
    }),
    volba('Odejít', 'end', 100, { t: 'Nikdo se za tebou neotočil.' })
  ];
  await G.ui.situace(
    {
      s: { id: uid(v.id) + '/r', kde: ['hlas'], t: `Přijeli dřív. ${v.rival || 'Cizí parta'}. „Hledáš tu něco?“`, ic: 'hodiny', o },
      k: { hlas: v.id }
    },
    'hlas'
  );
  if (boj) rvacka(G, v);
}
async function stopy(G: Hra, v: V) {
  const tbl = v.o.flatMap(o => [o.ok?.loot, o.no?.loot]).find(Boolean) || 'zasoby',
    o: Vol[] = [
      volba('Posbírat zbytky', 'crate', 100, { t: 'Spěchali. Tohle jim upadlo.', loot: tbl, n: 3, xp: 20, hl: 2 }),
      volba('Nechat to být', 'end', 100, { t: 'Příště vyraz dřív.' })
    ];
  await G.ui.situace(
    {
      s: {
        id: uid(v.id) + '/p',
        kde: ['hlas'],
        t: `Hluboké koleje a prázdno. ${v.rival || 'Někdo'} tu už byl${/^[A-ZÁ-Ž][a-zá-ž]+ parta|^Písečná|^Stepní/.test(v.rival || '') ? 'a' : 'i'}.`,
        ic: 'hodiny',
        o
      },
      k: { hlas: v.id }
    },
    'hlas'
  );
}

// ——— číslo u dveří ———
async function zadej(G: Hra, v: V, h?: HlasS) {
  const c = G.c,
    r = await zamekOkno(G.ui as any, kodHlasu(v.id), h?.vi || '???');
  if (r === 'pryc') return;
  const sp = spot(G);
  if (r === 'ok') {
    c.met[zn(v.id, 'kod')] = 1;
    umlc(G);
    audio.sfx('open', { vol: 0.9, rate: 0.6 });
    if (sp) zachvej(G, sp.x, sp.z, 20, 900);
    G.save();
    await cekej(700);
    return void otevriHlas(G);
  }
  const n = (c.met[zn(v.id, 'zle')] = (c.met[zn(v.id, 'zle')] || 0) + 1);
  audio.sfx('pojistky', { vol: 0.6 });
  if (sp) zachvej(G, sp.x, sp.z, 26, 700);
  G.ui.toast(n % 2 ? 'Uvnitř se něco rozběhlo' : 'Někdo to slyšel', 'sirena', -1);
  if (n % 2) return;
  audio.sfx('siren', { vol: 0.5 });
  setTimeout(() => G.mode === 'volno' && !G.lock && !G.floor && S.city === U?.m && G.jump(G.koho('vojak', v.id + n), neb(c) > 2 ? 3 : 2), 2600);
}

// ——— samotné setkání ———
/** Čím je ten, kdo volá: co má ve jménu nebo co o něm příběh řekne, to doopravdy umí. */
export const REMESLO: Record<string, [Dov, string]> = {
  sever5: ['riz', 'strojvedoucí'],
  stred4: ['rec', 'zvoník'],
  povolzi0: ['riz', 'převozník'],
  povolzi4: ['vel', 'kapitánka'],
  ural0: ['mec', 'kovář'],
  ural4: ['vel', 'mistrová'],
  zsibir0: ['mec', 'vrtmistr'],
  zsibir2: ['var', 'botanička'],
  zsibir5: ['vel', 'velitelka'],
  vsibir0: ['mec', 'hrázná'],
  vsibir3: ['var', 'rybář'],
  vsibir5: ['rec', 'principál'],
  dalny0: ['var', 'kuchař'],
  jih0: ['var', 'mlynářka'],
  jih3: ['vel', 'ataman'],
  ukraj2: ['rec', 'houslistka'],
  pobalti0: ['mec', 'radista'],
  pobalti2: ['rec', 'varhanice'],
  kavkaz0: ['rec', 'tamada'],
  kavkaz3: ['var', 'pastýř'],
  kavkaz5: ['vel', 'dispečerka'],
  kazach4: ['var', 'sadař'],
  asie0: ['obc', 'karavanbaši'],
  asie5: ['obc', 'kupkyně']
};
/** Kdo se k hráči přidá, když to není ten, kdo volal. `um` = řemeslo, které o něm příběh řekl. */
export const JDE: Record<string, { vek: number; zena: boolean; um?: [Dov, string] }> = {
  sever2: { vek: 2, zena: false, um: ['var', 'kuchař'] },
  sever3: { vek: 1, zena: false },
  povolzi4: { vek: 1, zena: true },
  ural2: { vek: 2, zena: false, um: ['mec', 'horník'] },
  ural4: { vek: 1, zena: false, um: ['mec', 'soustružník'] },
  zsibir3: { vek: 1, zena: false },
  zsibir4: { vek: 1, zena: true, um: ['lec', 'doktorka'] },
  vsibir5: { vek: 1, zena: true, um: ['tez', 'akrobatka'] },
  jakut3: { vek: 2, zena: false },
  dalny3: { vek: 1, zena: false, um: ['riz', 'řidič'] },
  jih1: { vek: 1, zena: false, um: ['obc', 'číšník'] },
  jih4: { vek: 3, zena: true },
  pobalti3: { vek: 0, zena: false },
  kavkaz5: { vek: 0, zena: false },
  asie2: { vek: 0, zena: false, um: ['rec', 'hudebník'] }
};
const umi = (c: Clovek | null, r?: [Dov, string]) => (c && r ? vyucen(c, ...r) : c);
export const kdoJde =
  (v: V, n?: Npc): (() => Clovek | null) =>
  () =>
    JDE[v.id] || !n?.c ? umi(objednany(uid(v.id) + '/jde', hash(v.id + 'jde' + S.seed), '', JDE[v.id] || {}).c || null, JDE[v.id]?.um) : n.c;
/** Má na sobě nějakou zbraň? Bez ní se na ni nemůže nikdo dívat. */
export const ozbrojen = () => Object.entries(S.eq).some(([k, s]) => !!s && k.startsWith('zbran'));
/** Kdo přišel se zbraní v ruce nebo si drží odstup, tomu se hůř věří. */
const strach = (o: Vol): Vol => {
  const f = (x?: Fx): Fx | undefined =>
    x && { ...x, pov: x.pov && Object.fromEntries(Object.entries(x.pov).map(([k, n]) => [k, n > 0 ? Math.ceil(n / 2) : n])) };
  return { ...o, p: o.p < 100 ? Math.max(5, o.p - 15) : 100, ok: f(o.ok)!, no: f(o.no) };
};
/** Druhou půlku si odvezli ti, se kterými se hráč domluvil. */
const pulka = (o: Vol): Vol => {
  const f = (x?: Fx): Fx | undefined =>
    x && { ...x, n: x.n && Math.ceil(x.n / 2), skl: x.skl?.map(([i, n]) => [i, Math.ceil(n / 2)] as [string, number]) };
  return { ...o, ok: f(o.ok)!, no: f(o.no) };
};
/** Mluví tenhle člověk za hlas, který ještě není vyřešený? */
/** Lístek v rohu, dokud se místo nerozhodne. */
export function listekHlasu(): Goal | null {
  const t = hlasTady();
  if (!t) return null;
  const tise = t.v.d === 'ticho';
  return {
    id: 'hlas',
    cs: tise ? 'Zjisti, proč tu ztichli' : 'Najdi, kdo volá',
    ic: t.v.ic,
    n: 1,
    have: () => 0,
    xp: 0,
    h: tise ? 'něco tu vysílalo a přestalo' : 'čím užší stín v oku, tím blíž jsi'
  };
}
export const mluviHlas = (u: Unit) => !!u.hlas && hlasTady()?.v.id === u.hlas;
/** Hráč došel až k němu. */
export async function otevriHlas(G: Hra) {
  const t = hlasTady();
  if (!t || G.mode !== 'volno' || G.lock) return;
  const { v, h } = t,
    c = G.c,
    st = stav(G, v, h);
  if (G.units.some(u => u.side === 'zly' && u.st !== 'mrtvy' && u.honi > 0 && u.vis)) return void G.ui.toast('Teď ne', 'swords', -1);
  if (st === 'past') {
    const u = G.street.find(q => q.hlas === v.id && q.side === 'zly' && q.st !== 'mrtvy');
    return void (u ? G.fight(true, u) : zaklapni(G, v));
  }
  if (st === 'hlidano') return void G.ui.toast('Nejdřív to tu musí být prázdné', 'swords', -1);
  if (st === 'zamek') return void zadej(G, v, h);
  if (st === 'souper') return void jednej(G, v);
  if (st === 'pozde') return void stopy(G, v);
  const u = G.street.find(q => q.id === uid(v.id) && q.st !== 'mrtvy'),
    opatrne = h?.ver === 0 && !!u;
  let o = v.maly?.moc ? volbyMoci(G, v) : (v.o as Vol[]);
  if (opatrne) o = o.map(strach);
  if (c.met[zn(v.id, 'pul')]) o = o.map(pulka);
  const k: Kdo = { c: u?.npc?.c, u, hlas: v.id, jde: kdoJde(v, u?.npc) };
  if (u) {
    u.face(G.me.x, G.me.z);
    if (u.npc) u.npc.known = true;
  }
  const s = uzHotovo(v)
    ? v.maly!.moc === 'svetlo'
      ? 'Okna svítí. Koukají na ně zvenku.'
      : 'Dveře dokořán. Nikdo už nemluví potichu.'
    : (v.maly?.sT?.(Math.floor((S.t % 1440) / 60)) ?? v.s);
  await G.ui.situace(
    {
      s: {
        id: uid(v.id),
        kde: ['hlas'],
        t: opatrne ? (ozbrojen() ? 'Dívají se ti na zbraň. ' : 'Držíš se dál a oni to vidí. ') + s : s,
        ic: v.ic,
        o
      },
      k
    },
    'hlas'
  );
}
/** Značka na místě, odkud hlas vychází. Kde stojí člověk, tam má značku on. */
export function znacka(G: Hra): { ic: string; l: string; c: string } | null {
  const t = hlasTady();
  if (!t) return null;
  const { v, h } = t,
    st = stav(G, v, h);
  if (G.street.some(u => u.hlas === v.id && u.side === 'npc' && u.st !== 'mrtvy')) return null;
  if (st === 'zamek') return { ic: 'klavesy', l: 'Zadat číslo', c: 'p l' };
  if (st === 'hlidano') return { ic: v.ic, l: 'Vysílač', c: 'e' };
  if (v.d === 'ticho') return { ic: 'oprava', l: 'Opravit vysílač', c: 'p l' };
  if (st === 'pozde') return { ic: 'hodiny', l: 'Co po nich zbylo', c: 'p l' };
  if (v.d === 'past' && st === 'volno') return { ic: 'crate', l: 'Prohledat to tu', c: 'p l' };
  return { ic: v.ic, l: v.d === 'souper' || v.d === 'cisla' ? 'Podívat se' : 'Odtud to volá', c: 'p l' };
}
/** Jak se jmenuje na ulici: dokud neřekne jméno, je to ten, kdo volal. */
export const kdoTo = (u: Unit) => (/:r\d+$/.test(u.id) ? 'Domluvit se' : u.npc?.f ? 'Ta, která volala' : 'Ten, kdo volal');

// ——— proměna místa ———
/** Hráč venku nic nedělá a nikdo po něm nejde: teprve tehdy se smí ulice postavit znovu. */
const klidVenku = (G: Hra) =>
  G.mode === 'volno' &&
  !G.lock &&
  !G.ui.cur &&
  !G.scena &&
  !G.rd &&
  !G.cam &&
  !G.goalAct &&
  !G.me.path.length &&
  !(G.ui as any).ulc?.on &&
  !G.street.some(u => u.angry || (u.side === 'zly' && u.st !== 'mrtvy' && u.path.length > 0 && u.dist(G.me) < 14));
/** Kdo jezdí od města k městu, právě dorazil nebo odjel: mrknutí a je to na ulici vidět. */
async function prijezd(G: Hra) {
  const m = S.city;
  G.lock = true;
  umlc(G);
  U = null;
  try {
    await G.dim(1, 350);
    if (S.city === m && !G.floor) G.obnovVen();
    await G.dim(0, 700);
  } finally {
    G.lock = false;
  }
  if (S.city !== m || !hlasTady()) return;
  audio.sfx('static', { vol: 0.3, rate: 0.8 });
  G.ui.toast('Někdo přijel. Je to slyšet', 'radio', 1);
}
/** Hlas je vyřešený: chvíle tmy a místo vypadá jinak. Tam, kde to dopadlo dobře, se rozsvítí. */
async function promena(G: Hra) {
  const m = S.city,
    dobre = S.hl?.h[hlasMista(m) || ''] === 1;
  G.lock = true;
  umlc(G);
  audio.ztis(0.1, 5);
  const u0 = spot(G);
  // kde to dopadlo špatně, tam světla pohasnou jedno po druhém a pak už je slyšet jen dech
  if (!dobre && u0 && !SPD.sim) {
    await new Promise(r => setTimeout(r, zhasinej(G, u0.x, u0.z, 50, 0) + 500));
    audio.sfx('dech_mraz', { vol: 0.5 });
  }
  await G.dim(1, dobre ? 800 : 400);
  if (S.city === m && !G.floor) G.obnovVen();
  const sp = spot(G);
  if (dobre && sp) rozsvit(G, sp.x, sp.z, 40, 900);
  await G.dim(0, 1100);
  G.lock = false;
}
