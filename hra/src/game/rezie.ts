// Režisér: vybere situaci podle toho, kde hráč je, co mu chybí a co dlouho neviděl. Umí i následky.
import { obecM, misto } from '../data/mista';
import type { Hra } from './base';
import type { Unit } from './units';
import {
  S,
  St,
  City,
  Clovek,
  Crew,
  mk,
  add,
  take,
  spend,
  has,
  it,
  mod,
  um,
  clamp,
  maxHp,
  dayN,
  stat,
  stranka,
  temp,
  obdobi,
  cityS,
  volne,
  svoje
} from '../core/state';
import { R, hash } from '../core/rng';
import { ITEMS, LOOT } from '../data/items';
import { vKraji } from '../data/korist';
import { MOD, ATTR } from '../data/rules';
import { SIT, SITM, Sit, Kon, Kde } from '../data/situace';
import type { Fx, Vol } from '../data/events';
import { DOVCS, POV, STR, SCH } from '../data/postava';
import { RYS } from '../data/lide';
import { MESTO } from '../data/cities';
import { novyClovek, uloz, veta, znami } from './lide';
import { dejUc, zrusUc } from './ucinky';
import { cvic } from './vyvoj';
import { mn } from '../core/rod';
import { kamNovy, kolikParty, ulehl } from './parta';
import { zapis } from './denik';
import { AUT } from '../data/auta';
import { maDomov } from './svet';
import type { Auto } from './obchod';
import { sezona } from '../world/sezona';
import { proud } from './stanice';
export interface Kdo {
  c?: Clovek;
  q?: Crew;
  q2?: Crew;
  u?: Unit;
}
export type { Sit, Kde };
const zasoby = () => [S.inv, S.store];
/** Čím se právě jede a kam. Nastaví to mapa, když hráč vyrazí. */
let CESTA: { auto: Auto | null; cs: string; ic: string; kam: string; den: number } | null = null;
export const naCeste = (c: typeof CESTA) => void (CESTA = c);
export const cim = () =>
  !CESTA ? 'pesky' : CESTA.auto ? AUT[CESTA.auto.t].kudy : /vlak/i.test(CESTA.cs) || CESTA.ic === 'train' ? 'koleje' : 'pesky';
const motor = () => !!CESTA?.auto && !['kolo', 'sane'].includes(CESTA.auto.t);
/** Kam hráč při příhodě dosáhne: venku a v cizím bytě jen do batohu, na cestě i do auta, doma i do skladu. */
const dosah = (kde: Kde | undefined, G?: Hra): St[][] =>
  kde === 'ulice' || kde === 'dum' || kde === 'vytah' || (kde === 'noc' && !!G && !G.isHome())
    ? [S.inv]
    : kde === 'cesta'
      ? [S.inv, ...(CESTA?.auto ? [CESTA.auto.nak] : [])]
      : zasoby();
/** Zvířata doma se v podmínkách píšou #pes, #kocka. */
const maVec = (i: string, n = 1, L = zasoby()) =>
  i[0] === '#' ? !!S.zver?.includes(i.slice(1)) : L.reduce((a, l) => a + has(l, i), 0) + Object.values(S.eq).filter(s => s?.i === i).length >= n;
/** Kdo jde pěšky, ten neprojíždí a nepřidává plyn. */
const PESKY: Record<string, string> = {
    'Jet dál': 'Jít dál',
    Projet: 'Projít kolem',
    'Projet zhasnutý': 'Projít potmě',
    Objet: 'Obejít to',
    'Objet to polem': 'Obejít to polem',
    Přejet: 'Přejít',
    'Svézt ho': 'Vzít ho s sebou',
    'Nabídnout odvoz': 'Nabídnout doprovod',
    'Krotitelka jede s tebou.': 'Krotitelka jde s tebou.',
    'Půl nákladu je v řece.': 'Půl batohu je v řece.',
    'Jen vítr. Věděl, kam jedeš.': 'Jen vítr. Věděl, kam jdeš.',
    'Kolona lidí s peřinami. Jdou odtamtud, kam jedeš.': 'Kolona lidí s peřinami. Jdou odtamtud, kam jdeš.'
  },
  BEZ_MOTORU: Record<string, string> = {
    'Přidat plyn': 'Přidat do kroku',
    'Ve zpětném zrcátku pořád mává.': 'Když se ohlédneš, pořád mává.',
    'V zrcátku tam opravdu nic není.': 'Za zády tam opravdu nic není.',
    'Majáček bliká v zrcátku dál.': 'Majáček ti bliká v zádech dál.'
  };
export const naSvych = (t: string) => (!motor() && BEZ_MOTORU[t]) || (cim() === 'pesky' && PESKY[t]) || t;
/** Lidé, kteří u toho opravdu jsou: venku a na cestě jen parta, doma i ostatní. */
const uToho = (kde: Kde | undefined, G?: Hra): Crew[] =>
  [...S.parta, ...(G && !(['cesta', 'ulice', 'dum', 'vytah'] as (Kde | undefined)[]).includes(kde) ? G.c.crew : [])].filter(q => !q.vyp);
export function kontext(G: Hra, kde: Kde): Kon {
  const c = G.c,
    m = MESTO[S.city.split(/[~#]/)[0]],
    cesta = kde === 'cesta',
    cil = cesta && CESTA ? MESTO[CESTA.kam.split(/[~#]/)[0]] : null,
    B = maDomov(c) ? G.city.blds[c.base.b] : null;
  return {
    den: dayN(),
    noc: G.night() > 0.5,
    c,
    kde,
    T: temp(),
    snih: sezona(c.kraj || 'sever', obdobi()).snih > 0.2,
    cim: cesta ? cim() : 'pesky',
    proud: proud(c) > 1,
    // na cestě hraje jen to, co je s sebou: rádio v batohu, nebo v kabině
    radio: cesta ? motor() || maVec('radio', 1, dosah(kde, G)) : (c.stations.vysilacka || 0) > 0 || maVec('radio'),
    kamna: (c.stations.kamna || 0) > 0,
    vchodu: B?.tpl.length || 0,
    nahore: !B || c.base.floor >= B.floors - 1,
    kraj: (cil && R.ch(0.5) ? cil.kraj : c.kraj || m?.kraj) || 'stred',
    pop: m?.pop || 3,
    tag: t => !!m?.tags?.includes(t as any),
    mraz: temp() < -4,
    rok: obdobi(),
    ma: (i, n = 1) => maVec(i, n),
    lidi: uToho(kde, G),
    s: S.parta,
    okna: c.own.length,
    stroju: G.yard?.y.m.length || 0,
    auto: cesta && cim() === 'silnice' && motor(),
    pal: (cesta && CESTA?.auto && AUT[CESTA.auto.t].pali?.[0]) || '',
    jidla: zasoby()
      .flat()
      .reduce((a, s) => a + (it(s).food ? s.n : 0), 0),
    rub: S.rub
  };
}
/** Co hráči právě chybí. */
function nouze(G: Hra, k: Kon): Set<string> {
  const o = new Set<string>();
  if (k.jidla < 5) o.add('jidlo');
  if (S.warm < 45 || (k.mraz && !k.ma('drevo', 2) && !k.ma('uhli', 3))) o.add('teplo');
  if (S.hp < maxHp() * 0.5 || !k.ma('obvaz') || S.uc.some(u => ['otrava', 'nakaza', 'krvaci', 'nachlaz'].includes(u.id))) o.add('leky');
  if (S.rub < 25) o.add('rub');
  if (kamNovy(G) && k.lidi.length < 3) o.add('lide');
  if (!k.ma('soucastky', 5) || !k.ma('ocel', 3)) o.add('dily');
  if (S.nrg < 35) o.add('klid');
  return o;
}
const maRysy = (q: Crew, s: Sit) => !s.rys || s.rys.some(r => q.rysy?.includes(r));
/** Najde k situaci lidi, kteří do ní pasují. */
function obsad(k: Kon, s: Sit, kde: Kde): Kdo | null {
  // delší cesta zažije den i noc
  if (kde === 'cesta' && CESTA && CESTA.den > 0.4 && !k.noc) return obsad1({ ...k, noc: false }, s, kde) || obsad1({ ...k, noc: true }, s, kde);
  return obsad1(k, s, kde);
}
function obsad1(k: Kon, s: Sit, kde: Kde): Kdo | null {
  if (!s.kdo) return !s.kdy || s.kdy(k) ? {} : null;
  if (s.kdo === 'cizi' || s.kdo === 'znamy') {
    if (s.kdy && !s.kdy(k)) return null;
    const z = s.kdo === 'znamy' ? znami(R, 'x' + Math.floor(R() * 1e9)) : null;
    if (s.kdo === 'znamy' && !z) return null;
    return { c: z || novyClovek('x' + Math.floor(R() * 1e9), R, k.kraj) };
  }
  const L = R.shuf((kde === 'ulice' || kde === 'cesta' ? k.s : k.lidi).slice()).filter(q => maRysy(q, s));
  for (const q of L) {
    if (s.kdy && !s.kdy({ ...k, q })) continue;
    if (s.kdo !== 'dva') return { q };
    const q2 = k.lidi.find(x => x !== q);
    return q2 ? { q, q2 } : null;
  }
  return null;
}
/** Vybere situaci pro dané místo. Nic, co hráč viděl za posledních třicet dní. */
export function vyber(G: Hra, kde: Kde, o: { mirne?: boolean } = {}): { s: Sit; k: Kdo } | null {
  const k = kontext(G, kde),
    den = k.den,
    cekaji = (S.navaz || []).filter(n => n.den <= den && SITM[n.id]?.kde.includes(kde));
  for (const n of cekaji) {
    const s = SITM[n.id],
      q = [...S.parta, ...G.c.crew].find(x => x.id === n.kdo),
      kdo = n.kdo ? (q ? { q } : S.lide[n.kdo] ? { c: S.lide[n.kdo] } : null) : obsad(k, s, kde);
    if (!kdo) continue;
    S.navaz = S.navaz!.filter(x => x !== n);
    S.vid[s.id] = den;
    return { s, k: kdo };
  }
  const N = nouze(G, k),
    nap = S.vid['#nap'] || 0,
    V: [Sit, Kdo, number][] = [];
  for (const cekej of [30, 9]) {
    for (const s of SIT) {
      if (!s.kde.includes(kde) || s.jen || (s.kraj && !s.kraj.includes(k.kraj))) continue;
      if (kde === 'cesta' && !(s.cim || ['pesky', 'silnice']).includes(k.cim)) continue;
      const v = S.vid[s.id];
      if (v != null && (s.jednou || den - v < cekej)) continue;
      if (o.mirne && s.o.some(x => x.ok.boj || x.no?.boj)) continue;
      const kdo = obsad(k, s, kde);
      if (!kdo) continue;
      let w = (s.w || 1) * (v == null ? 2 : 1) * (s.kraj ? 2.4 : 1) * (s.pro && N.has(s.pro) ? 1.9 : 1) * (s.kdo === 'parta' ? 1.2 : 1);
      if (s.nap) w *= s.nap * nap > 0 ? 0.55 : 1.35;
      V.push([s, kdo, w]);
    }
    if (V.length > 2) break;
  }
  if (!V.length) return null;
  let r = R() * V.reduce((a, x) => a + x[2], 0),
    z = V[0];
  for (const x of V) {
    r -= x[2];
    if (r <= 0) {
      z = x;
      break;
    }
  }
  S.vid[z[0].id] = den;
  S.vid['#nap'] = clamp(nap * 0.7 + (z[0].nap || 0), -3, 3);
  return { s: z[0], k: z[1] };
}
/** Doplní jména a rod. */
export function text(t: string, k: Kdo = {}): string {
  const p = k.q || k.c,
    j = (x?: { name: string }) => (x ? x.name.split(' ')[0] : 'Někdo');
  return veta(
    t
      .replace(/\{jm\}/g, j(p))
      .replace(/\{jm2\}/g, j(k.q2))
      .replace(/\{\|\}/g, ''),
    !!p?.f
  );
}
export interface Smi {
  ok: boolean;
  /** má se volba vůbec ukázat */ vid: boolean;
  /** co chybí */ proc?: string;
  im?: string;
  n?: number;
  /** čím se otevřela */ dik?: string;
}
/** Jídlo po ruce, nejlevnější napřed. */
const jidlo = (L: St[][]) =>
  L.flat()
    .filter(s => it(s).food && !svoje(s))
    .sort((a, b) => it(a).val - it(b).val);
/** Zbraň, ze které jde hned vystřelit: má něco v sobě, nebo jsou k ní náboje. */
const strelna = (L: St[][]) =>
  ([S.eq.zbran, S.eq.zbran2, ...S.inv].filter(Boolean) as St[]).find(s => {
    const a = it(s).ammo;
    return !!a && ((s.z || 0) > 0 || L.some(l => volne(l, a) > 0));
  });
/** Smí hráč tuhle volbu? */
export function smi(v: Vol, G?: Hra, kde?: Kde): Smi {
  const L = dosah(kde, G);
  if (v.ma) {
    const i = v.ma.find(x => maVec(x, 1, L));
    if (!i)
      return v.ma[0][0] === '#'
        ? { ok: false, vid: false }
        : { ok: false, vid: true, proc: 'chybí: ' + v.ma.map(x => it(x).cs.toLowerCase()).join(' nebo '), im: v.ma[0] };
    return i[0] === '#' ? { ok: true, vid: true } : { ok: true, vid: true, im: i };
  }
  if (v.da) {
    for (const [i, n] of v.da)
      if (L.reduce((a, l) => a + volne(l, i), 0) < n)
        return {
          ok: false,
          vid: true,
          proc: `${L.length < 2 && volne(S.store, i) >= n ? 'máš doma' : 'chybí'}: ${it(i).cs.toLowerCase()}${n > 1 ? ' ' + n + '×' : ''}`,
          im: i,
          n
        };
    return { ok: true, vid: true, im: v.da[0][0], n: v.da[0][1] };
  }
  if (v.jid) {
    const J = jidlo(L);
    return J.reduce((a, s) => a + s.n, 0) < v.jid
      ? { ok: false, vid: true, proc: 'chybí: jídlo', im: 'chleb' }
      : { ok: true, vid: true, im: J[0].i, n: v.jid };
  }
  if (v.strel) {
    const s = strelna(L);
    return s ? { ok: true, vid: true, im: s.i } : { ok: false, vid: true, proc: 'chybí: nabitá zbraň', im: 'puska' };
  }
  if (v.um && !um(v.um)) return { ok: false, vid: true, proc: 'schopnost: ' + (SCH[v.um]?.cs || v.um) };
  if (v.um) return { ok: true, vid: true, dik: SCH[v.um]?.cs };
  if (v.cls) return S.cls === v.cls ? { ok: true, vid: true, dik: POV[v.cls].cs[S.zena ? 1 : 0] } : { ok: false, vid: false };
  if (v.str) return stranka(v.str) ? { ok: true, vid: true, dik: STR[v.str].cs[S.zena ? 1 : 0] } : { ok: false, vid: false };
  if (v.rys) {
    const q = uToho(kde, G).find(x => x.rysy?.includes(v.rys!));
    return q ? { ok: true, vid: true, dik: q.name.split(' ')[0] } : { ok: false, vid: false };
  }
  if (v.dov)
    return S.dov[v.dov[0]] >= v.dov[1]
      ? { ok: true, vid: true, dik: DOVCS[v.dov[0]] }
      : { ok: false, vid: true, proc: `${DOVCS[v.dov[0]]} ${v.dov[1]}, máš ${Math.floor(S.dov[v.dov[0]])}` };
  if (v.a)
    return S.a[v.a[0]] >= v.a[1]
      ? { ok: true, vid: true, dik: ATTR[v.a[0]][0] }
      : { ok: false, vid: true, proc: `${ATTR[v.a[0]][0]} ${v.a[1]}, máš ${S.a[v.a[0]]}` };
  if (v.lidi && uToho(kde, G).length < v.lidi) return { ok: false, vid: false };
  if (v.rub && S.rub < v.rub) return { ok: false, vid: true, proc: `máš jen ${Math.floor(S.rub)} ₽` };
  return { ok: true, vid: true };
}
/** Šance i s rozpisem. */
export function sanceV(v: Vol): { p: number; z: [string, number][] } {
  if (v.p >= 100) return { p: 100, z: [] };
  const z: [string, number][] = [['základ', v.p]];
  if (v.m) {
    const b = Math.round(mod(v.m) * (v.m === 'dodge' || v.m === 'light' ? 1 : 0.35));
    if (b) z.push([MOD[v.m][0], b]);
  }
  const s = (S.a.ste - 4) * 2;
  if (s) z.push(['štěstí', s]);
  return {
    p: Math.round(
      clamp(
        z.reduce((a, x) => a + x[1], 0),
        5,
        95
      )
    ),
    z
  };
}
/** Kořist z tabulky. */
export function zTabulky(tbl: string, n: number, bonus = 0): St[] {
  const kraj = (CESTA && misto(CESTA.kam)?.kraj) || cityS().kraj || 'stred',
    T = LOOT[tbl]?.map(([i, w, m]) => [i, w * vKraji(ITEMS[i].kr, kraj), m] as [string, number, number?]),
    o: St[] = [];
  if (!T) return o;
  const tot = T.reduce((a, x) => a + x[1], 0);
  for (let i = 0; i < n; i++) {
    let k = R() * tot;
    for (const x of T) {
      k -= x[1];
      if (k <= 0) {
        add(o, mk(x[0], R.int(1, x[2] || 1), bonus + mod('rare')));
        break;
      }
    }
  }
  return o;
}
/** Pověst: klíč m = tohle město, k = kraj, jinak přímo f:frakce. Co se stane cestou, to se vypráví tam, kam jedeš. */
export function povest(kl: string, n: number) {
  const k = kl === 'm' ? 'm:' + obecM(CESTA?.kam || S.city) : kl === 'k' ? 'k:' + ((CESTA ? misto(CESTA.kam)?.kraj : cityS().kraj) || 'stred') : kl;
  // v kukle tě pozná jen půlka svědků
  if (n < 0 && /^[mk]:/.test(k) && S.eq.oblicej?.i === 'kukla') n *= 0.5;
  S.pov[k] = clamp((S.pov[k] || 0) + n, -100, 100);
  // mluvčí kraje: co uděláš v jednom městě, ví celý kraj
  if (k[0] === 'm' && n > 0 && um('recKraj')) povest('k', n * 0.5);
}
export const FRAKCE_CS: Record<string, string> = {
  odbory: 'odbory',
  armada: 'armáda',
  koop: 'kooperativa',
  verici: 'věřící',
  vedci: 'vědci',
  vor: 'vorové'
};
export const povCs = (k: string) =>
  k === 'm' ? (CESTA ? 'pověst, ' + misto(CESTA.kam)!.cs : 'pověst tady') : k[0] === 'k' ? 'pověst v kraji' : FRAKCE_CS[k.slice(2)] || k;
/** Provede následky a vrátí, co se hráči ukáže. */
export function ucin(G: Hra, f: Fx, k: Kdo = {}, kde?: Kde): { got: St[]; pozn: string[]; boj?: [string, number] } {
  const got: St[] = [],
    pozn: string[] = [],
    c = G.c;
  if (f.loot) {
    const L = zTabulky(f.loot, f.n || 3, 40);
    for (const s of L) {
      got.push({ ...s });
      add(S.inv, s);
    }
  }
  if (f.give) {
    const s = mk(f.give, 1, 30);
    got.push({ ...s });
    add(S.inv, s);
  }
  if (f.lose)
    for (let i = 0; i < f.lose; i++) {
      const L = S.inv.filter(s => !it(s).slot && !s.jm);
      if (!L.length) break;
      const s = R.pick(L),
        n = Math.ceil(s.n / 2);
      pozn.push(`−${n} ${it(s).cs}`);
      take(S.inv, s, n);
    }
  for (const [i, n] of f.vez || []) spend(dosah(kde, G), i, n);
  for (const [i, n] of f.skl || []) {
    got.push({ i, n });
    add(S.store, mk(i, n));
  }
  if (f.ztr) {
    const L = S.store.filter(s => it(s).food);
    let q = Math.ceil(L.reduce((a, s) => a + s.n, 0) * f.ztr);
    const z = q;
    while (q-- > 0 && L.length) {
      const s = R.pick(L);
      take(S.store, s, 1);
      if (s.n <= 0) L.splice(L.indexOf(s), 1);
    }
    if (z) pozn.push(`−${z} jídla ze skladu`);
  }
  if (f.rub) {
    S.rub = Math.max(0, S.rub + f.rub);
    pozn.push(`${f.rub > 0 ? '+' : '−'}${Math.abs(f.rub)} ₽`);
  }
  if (f.hp) S.hp = clamp(S.hp + f.hp, 5, maxHp());
  if (f.warm) S.warm = clamp(S.warm + f.warm, 0, 100);
  if (f.food) S.food = clamp(S.food + f.food, 0, 100);
  if (f.water) S.water = clamp(S.water + f.water, 0, 100);
  if (f.rad) S.rad = clamp(S.rad + f.rad * (stranka('plice') && f.rad > 0 ? 0.5 : 1), 0, 100);
  if (f.h) {
    const d = dayN();
    S.t = f.h < 0 ? Math.max(Math.floor(S.t / 1440) * 1440, S.t + f.h * 60) : S.t + f.h * 60;
    if (dayN() !== d) G.newDay();
    G.smenaUlice();
  }
  if (f.nrg) S.nrg = clamp(S.nrg + f.nrg, 0, 100);
  if (f.calm && G.floor) G.calm(f.calm, f.calm > 0 ? 'Klid' : 'Neklid', 'quiet');
  if (f.xp) G.xp(f.xp);
  if (f.fce) {
    const z = f.fce();
    if (z) pozn.push(z);
  }
  for (const [p, n] of Object.entries(f.pov || {})) povest(p, n);
  if (f.uc) dejUc(f.uc[0], (f.uc[1] || 1) * 1440);
  if (f.bez) zrusUc(f.bez);
  if (f.dov) cvic(f.dov[0], f.dov[1] * 12);
  if (f.vz && k.c) {
    k.c.vz = clamp(k.c.vz + f.vz, -100, 100);
    uloz(k.c);
  }
  const q = k.q;
  if (q) {
    if (f.ver) q.ver = clamp((q.ver ?? 50) + f.ver, 0, 100);
    if (f.dovp) {
      const d = (Object.entries(q.dov || {}).sort((a, b) => b[1]! - a[1]!)[0]?.[0] || 'mec') as any;
      (q.dov ||= {})[d as 'mec'] = Math.min(100, ((q.dov as any)[d] || 0) + f.dovp);
      pozn.push(`${q.name.split(' ')[0]}: ${DOVCS[d as 'mec'].toLowerCase()} +${f.dovp}`);
    }
    if (f.zran) {
      // zraněný se vrací domů, i když se to stalo cestou nebo v cizím městě
      const venku = S.parta.includes(q),
        t = ulehl(G, q, f.zran * 1440);
      pozn.push(venku ? t : `${q.name.split(' ')[0]} vynechá ${mn(f.zran, 'den', 'dny', 'dní')}`);
    }
    if (f.odejde) {
      S.parta = S.parta.filter(x => x !== q);
      c.crew = c.crew.filter(x => x !== q);
      G.druzi.filter(u => u.crew === q).forEach(u => G.pustDruha(u));
      if (S.lide[q.id]) S.lide[q.id].mesto = c.id;
      zapis('exit', q.name + (q.f ? ' odešla' : ' odešel'));
    }
  } else if (f.odejde && k.u) (k as any).pryc = true;
  if (f.nal)
    for (const x of [...S.parta, ...c.crew]) {
      x.mood = clamp(x.mood + f.nal, -3, 3);
      x.ver = clamp((x.ver ?? 50) + f.nal * 3, 0, 100);
    }
  if (f.crew || f.jde) {
    const venku = kde === 'cesta' && S.parta.length < kolikParty(),
      n = venku ? G.novyCrew(k.c || null) : G.recruit(k.c ? ({ c: k.c } as any) : null);
    if (n && venku) S.parta.push(n);
    pozn.push(
      n
        ? `${n.name} ${S.parta.includes(n) ? 'jde s tebou' : 'zůstává u tebe'}`
        : maDomov(c)
          ? 'Není kam: nemáš volnou postel'
          : 'Není kam: víc lidí s tebou nejde'
    );
    if (n && k.u) (k as any).pryc = true;
  }
  if (f.tip) {
    const t = G.tip(k.c ? ({ c: k.c } as any) : ({ trait: 'poctivy' } as any));
    if (t) pozn.push(t);
  }
  if (f.kod) {
    S.kody = (S.kody || 0) + 1;
    pozn.push('Znáš číslo k jednomu trezoru');
  }
  if (f.plan) {
    const p = G.naucPlan(f.plan === '?' ? undefined : f.plan);
    if (p) pozn.push('Nový plán: ' + p);
  }
  if (f.dluh) {
    (S.dluhy ||= []).push({ kdo: 'lichvar', kolik: f.dluh, do: dayN() + 7, mesto: S.city });
    pozn.push(`Dlužíš ${f.dluh} ₽`);
  }
  if (f.najezd) {
    if (f.najezd > 0) {
      c.klidDo = Math.max(c.klidDo || 0, dayN()) + f.najezd;
      pozn.push('Nájezd se odkládá');
    } else {
      // po osmé večer už se to týká až zítřejší noci
      c.vynuc = dayN() + Math.max(S.t % 1440 >= 1200 ? 1 : 0, 1 + f.najezd);
      pozn.push('Přijdou brzy');
    }
  }
  if (f.mesto) for (const [x, n] of Object.entries(f.mesto)) G.cislo(x as any, n!);
  if (f.rozbij && G.yard) {
    const M = G.yard.y.m.filter(m => m.hp > 0 && !['sklad', 'rozvadec'].includes(m.k));
    for (let i = 0; i < f.rozbij && M.length; i++) {
      const m = M.splice(R.int(0, M.length - 1), 1)[0];
      m.hp = 0;
      pozn.push('Rozbité: ' + G.yard.def(m.k).cs);
    }
  }
  if (f.stuj) {
    c.stoji = Math.max(c.stoji || 0, S.t) + f.stuj * 60;
    pozn.push(`Dvůr stojí ${f.stuj} h`);
  }
  if (f.cena) G.zasobaMesta(f.cena[0], f.cena[1]);
  if (f.zver && !S.zver?.includes(f.zver)) {
    (S.zver ||= []).push(f.zver);
    pozn.push(f.zver === 'pes' ? 'Máš psa' : 'Máš kočku');
    zapis(f.zver === 'pes' ? 'dog' : 'cat', f.zver === 'pes' ? 'Přidal se pes' : 'Přidala se kočka');
  }
  if (f.dal) (S.navaz ||= []).push({ id: f.dal[0], den: dayN() + f.dal[1], kdo: q?.id || (k.c && S.lide[k.c.id] ? k.c.id : undefined) });
  if (pozn.some(x => /Máš|odešel|odešla/.test(x))) G.ui.hud();
  return { got, pozn, boj: f.boj };
}
/** Zaplatí, co volba stojí. */
export function zaplat(v: Vol, kde?: Kde, G?: Hra) {
  for (const [i, n] of v.da || []) spend(dosah(kde, G), i, n);
  if (v.rub) S.rub = Math.max(0, S.rub - v.rub);
  const L = dosah(kde, G);
  for (let n = v.jid || 0; n > 0; n--) {
    const s = jidlo(L)[0];
    if (s) spend(L, s.i, 1);
  }
  const g = v.strel ? strelna(L) : undefined;
  if (g) {
    // nejdřív to, co je v zásobníku, pak z batohu
    const z = Math.min(v.strel!, g.z || 0);
    if (z) g.z = g.z! - z;
    if (v.strel! > z) spend(L, it(g).ammo!, v.strel! - z);
  }
}
export const pocetVidenych = () => SIT.filter(s => S.vid[s.id] != null).length;
export { hash, stat, RYS };
export type { City };
