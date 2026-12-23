// Režisér: vybere situaci podle toho, kde hráč je, co mu chybí a co dlouho neviděl. Umí i následky.
import { obecM } from '../data/mista';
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
  volne
} from '../core/state';
import { R, hash } from '../core/rng';
import { LOOT } from '../data/items';
import { MOD, ATTR } from '../data/rules';
import { SIT, SITM, Sit, Kon, Kde } from '../data/situace';
import type { Fx, Vol } from '../data/events';
import { DOVCS, POV, STR, SCH } from '../data/postava';
import { RYS } from '../data/lide';
import { MESTO } from '../data/cities';
import { novyClovek, uloz, veta, znami } from './lide';
import { dejUc, zrusUc } from './ucinky';
import { cvic } from './vyvoj';
import { kolikParty } from './parta';
import { zapis } from './denik';
export interface Kdo {
  c?: Clovek;
  q?: Crew;
  q2?: Crew;
  u?: Unit;
}
export type { Sit, Kde };
const zasoby = () => [S.inv, S.store];
/** Zvířata doma se v podmínkách píšou #pes, #kocka. */
const maVec = (i: string, n = 1) =>
  i[0] === '#' ? !!S.zver?.includes(i.slice(1)) : has(S.inv, i) + has(S.store, i) + Object.values(S.eq).filter(s => s?.i === i).length >= n;
export function kontext(G: Hra): Kon {
  const c = G.c,
    m = MESTO[S.city.split(/[~#]/)[0]];
  return {
    den: dayN(),
    noc: G.night() > 0.5,
    c,
    kraj: c.kraj || m?.kraj || 'stred',
    pop: m?.pop || 3,
    tag: t => !!m?.tags?.includes(t as any),
    mraz: temp() < -4,
    rok: obdobi(),
    ma: (i, n = 1) => maVec(i, n),
    lidi: [...S.parta, ...c.crew].filter(q => !q.vyp),
    s: S.parta,
    okna: c.own.length,
    stroju: G.yard?.y.m.length || 0,
    auto: !!S.auta?.length || S.stats.auto > 0,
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
  if (G.beds() > 0 && k.lidi.length < 3) o.add('lide');
  if (!k.ma('soucastky', 5) || !k.ma('ocel', 3)) o.add('dily');
  if (S.nrg < 35) o.add('klid');
  return o;
}
const maRysy = (q: Crew, s: Sit) => !s.rys || s.rys.some(r => q.rysy?.includes(r));
/** Najde k situaci lidi, kteří do ní pasují. */
function obsad(k: Kon, s: Sit, kde: Kde): Kdo | null {
  if (!s.kdo) return !s.kdy || s.kdy(k) ? {} : null;
  if (s.kdo === 'cizi' || s.kdo === 'znamy') {
    if (s.kdy && !s.kdy(k)) return null;
    const z = s.kdo === 'znamy' ? znami(R) : null;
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
  const k = kontext(G),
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
/** Smí hráč tuhle volbu? */
export function smi(v: Vol, G?: Hra): Smi {
  if (v.ma) {
    const i = v.ma.find(x => maVec(x));
    if (!i)
      return v.ma[0][0] === '#'
        ? { ok: false, vid: false }
        : { ok: false, vid: true, proc: 'chybí: ' + v.ma.map(x => it(x).cs.toLowerCase()).join(' nebo '), im: v.ma[0] };
    return i[0] === '#' ? { ok: true, vid: true } : { ok: true, vid: true, im: i };
  }
  if (v.da) {
    for (const [i, n] of v.da)
      if (volne(S.inv, i) + volne(S.store, i) < n)
        return { ok: false, vid: true, proc: `chybí: ${it(i).cs.toLowerCase()}${n > 1 ? ' ' + n + '×' : ''}`, im: i, n };
    return { ok: true, vid: true, im: v.da[0][0], n: v.da[0][1] };
  }
  if (v.um && !um(v.um)) return { ok: false, vid: true, proc: 'schopnost: ' + (SCH[v.um]?.cs || v.um) };
  if (v.um) return { ok: true, vid: true, dik: SCH[v.um]?.cs };
  if (v.cls) return S.cls === v.cls ? { ok: true, vid: true, dik: POV[v.cls].cs[S.zena ? 1 : 0] } : { ok: false, vid: false };
  if (v.str) return stranka(v.str) ? { ok: true, vid: true, dik: STR[v.str].cs[S.zena ? 1 : 0] } : { ok: false, vid: false };
  if (v.rys) {
    const q = [...S.parta, ...(G?.c.crew || [])].find(x => x.rysy?.includes(v.rys!));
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
  if (v.lidi && S.parta.length + (G?.c.crew.length || 0) < v.lidi) return { ok: false, vid: false };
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
  const T = LOOT[tbl],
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
/** Pověst: klíč m = tohle město, k = kraj, jinak přímo f:frakce. */
export function povest(kl: string, n: number) {
  const k = kl === 'm' ? 'm:' + obecM(S.city) : kl === 'k' ? 'k:' + (cityS().kraj || 'stred') : kl;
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
export const povCs = (k: string) => (k === 'm' ? 'pověst tady' : k === 'k' ? 'pověst v kraji' : FRAKCE_CS[k.slice(2)] || k);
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
  for (const [i, n] of f.vez || []) spend(zasoby(), i, n);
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
      q.zran = S.t + f.zran * 1440;
      if (S.parta.includes(q)) {
        S.parta = S.parta.filter(x => x !== q);
        c.crew.push(q);
        G.druzi.filter(u => u.crew === q).forEach(u => G.pustDruha(u));
      }
      pozn.push(`${q.name.split(' ')[0]} vynechá ${f.zran} ${f.zran === 1 ? 'den' : f.zran < 5 ? 'dny' : 'dní'}`);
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
      n = venku ? G.novyCrew(k.c || null) : G.beds() > 0 ? G.recruit(k.c ? ({ c: k.c } as any) : null) : null;
    if (n && venku) S.parta.push(n);
    pozn.push(n ? `${n.name} ${venku ? 'jde s tebou' : 'zůstává u tebe'}` : 'Nemáš volnou postel');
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
export function zaplat(v: Vol) {
  for (const [i, n] of v.da || []) spend(zasoby(), i, n);
  if (v.rub) S.rub = Math.max(0, S.rub - v.rub);
}
export const pocetVidenych = () => SIT.filter(s => S.vid[s.id] != null).length;
export { hash, stat, RYS };
export type { City };
