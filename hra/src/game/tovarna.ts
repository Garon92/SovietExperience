// Továrna: výzkum, vylepšování strojů, haly v domech, poruchy a uložené šablony. Pravidla bez oken.
import type { Game } from './game';
import { S, Mach, Hala, Sablona, Crew, stat, dayN, clamp, add, mk } from '../core/state';
import type { Rec } from '../data/vyroba';
import { STAVBY, Stavba, STUPNE, VYZKUM, Uzel, HALA, DO_HALY, jdeLep, slotu, MODULY, VOZY } from '../data/vyroba';
import { POR, PORUCHY, PorKon } from '../data/poruchy';
import { PORUCHY_SAMY, umiStavet, ZABRANY, rid } from './yard';
import { R } from '../core/rng';
import { poruchyV, cenaStroje } from './vliv';
import { maVyz, stupenN } from './vyzkum';
import { cvic } from './vyvoj';
import { zapis } from './denik';
import { audio } from '../audio/audio';
import type { Sit } from '../data/situace';
import type { Vol } from '../data/events';
type Dv = Game & { count(i: string): number; can(c: [string, number][]): boolean; pay(c: [string, number][]): void };
type N = [string, number][];
// ——— výzkum ———
export { maVyz, otevreny } from './vyzkum';
/** Kolik výkresů první barvy by šlo hned vložit: podle toho se rozsvítí tlačítko výzkumu. */
export const ustavu = (G: Game) => G.yard?.tally('ustav') || 0;
/** Co se stane, když ústav něco dokončí. Volá se i při doháněném čase, proto bez oken. */
export function vyzkumHotov(G: Game, u: Uzel) {
  stat('vyzkumu');
  G.xp(u.nek ? 40 : 25 + VYZKUM.filter(x => !x.nek && maVyz(x.id)).length * 4);
  cvic('mec', 60, 'vyzkum');
  zapis(u.ic, 'Výzkum: ' + u.cs + (u.nek ? ' ' + stupenN(u.id) : ''));
  audio.sfx('level_up', { vol: 0.8 });
  if (u.id === 'pancir')
    for (const c of Object.values(S.cities)) for (const m of c.yard?.m || []) if (STAVBY[m.k as Stavba]?.cat === 'obrana' && m.hp > 0) m.hp *= 2;
  if (G.yard) G.yard.znovu = true;
  G.ui?.vyzkumHotov?.(u);
}
/** Kresba od ruky: pár součástek a chvíle času za jeden červený výkres. */
export const RUKA = { z: [['soucastky', 1], ['drat', 1]] as N, min: 12 }; // prettier-ignore
// ——— stupně strojů ———
export const dalsiStupen = (m: Mach) => (jdeLep(m.k) ? STUPNE[(m.lv || 0) + 1] : undefined);
export function vylepsi(G: Game, m: Mach): boolean {
  const s = dalsiStupen(m);
  if (!s || !maVyz(s.v) || !(G as Dv).can(s.cena)) return false;
  (G as Dv).pay(s.cena);
  m.lv = (m.lv || 0) + 1;
  stat('vylepseno');
  cvic('mec', 30, 'stupen');
  if (G.yard.rekord('lv' + m.lv + m.k, G.yard.y.m.filter(q => q.k === m.k && (q.lv || 0) >= m.lv!).length)) G.xp(14);
  audio.sfx('build');
  const [x, z] = G.yard.mid(m);
  G.yv.spark(x, z, 6);
  G.ui.float([x, 2, z], s.cs + '!', '#ffd77a', true);
  G.yard.index();
  G.save();
  return true;
}
// ——— moduly a vozíky ———
/** Kolik má stroj míst na moduly; dokud se nevyzkoumají, žádné. */
export const mistaM = (m: Mach) => (maVyz('moduly') ? slotu(m.k, m.lv) : 0);
export function vlozModul(G: Game, m: Mach, i: string): boolean {
  if (!MODULY[i] || (m.mo?.length || 0) >= mistaM(m) || (G as Dv).count(i) < 1) return false;
  (G as Dv).pay([[i, 1]]);
  (m.mo ||= []).push(i);
  stat('modulu');
  cvic('mec', 20, 'modul');
  audio.sfx('place' as any, { vol: 0.7 });
  const [x, z] = G.yard.mid(m);
  G.yv.spark(x, z, 4);
  G.yard.index();
  G.save();
  return true;
}
export function vyndejModul(G: Game, m: Mach, n: number): boolean {
  const i = m.mo?.[n];
  if (!i) return false;
  m.mo!.splice(n, 1);
  if (!m.mo!.length) ((m.mo = undefined), (m.vb = undefined));
  add(S.store, mk(i, 1));
  audio.sfx('click');
  G.yard.index();
  G.save();
  return true;
}
export function pridejVozik(G: Game, m: Mach): boolean {
  if ((m.voz || VOZY.zaklad) >= VOZY.max || !(G as Dv).can(VOZY.cena)) return false;
  (G as Dv).pay(VOZY.cena);
  m.voz = (m.voz || VOZY.zaklad) + 1;
  stat('voziku');
  G.xp(12);
  audio.sfx('build');
  G.yard.index();
  G.save();
  return true;
}
/** Nakreslí červený výkres od ruky; chvíle času a pár součástek. */
export function nakresli(G: Game, n = 1): boolean {
  const c = RUKA.z.map(([i, k]) => [i, k * n]) as N;
  if (!(G as Dv).can(c)) return false;
  (G as Dv).pay(c);
  add(S.store, mk('v_cerv', n));
  G.pass(RUKA.min * n);
  stat('kresleni', n);
  cvic('mec', 6 * n, 'kresba');
  audio.sfx('paper', { vol: 0.8 });
  G.save();
  return true;
}
// ——— haly ———
export const patraVchodu = (G: Game, k: string) => {
  const [b, s] = k.split('/').map(Number),
    B = G.city.blds[b];
  return B ? (B.top?.[s] ?? B.floors) : 0;
};
/** Kolik pater jde přestavět: obydlená zůstanou lidem. */
export const halaMax = (G: Game, k: string) => {
  const obyd = new Set(G.c.own.filter(o => o.startsWith(k + '/')).map(o => o.split('/')[2]));
  return Math.min(HALA.max, Math.max(0, patraVchodu(G, k) - obyd.size));
};
export const halaJde = (G: Game, k: string): string =>
  !maVyz('haly') ? 'nejdřív výzkum Haly' : !G.c.houses[k]?.mine ? 'vchod musí být tvůj' : halaMax(G, k) < 1 ? 'všude se bydlí' : '';
export const cenaPatra = (h?: Hala): N => HALA.patro.map(([i, n]) => [i, Math.round(n * (1 + (h?.n || 0) * 0.25))]);
export function pridejPatro(G: Game, k: string): boolean {
  if (halaJde(G, k)) return false;
  const H = (G.c.haly ||= {}),
    c = cenaPatra(H[k]);
  if ((H[k]?.n || 0) >= halaMax(G, k) || !(G as Dv).can(c)) return false;
  (G as Dv).pay(c);
  H[k] ||= { k: DO_HALY.find(umiStavet) || 'dilna', rec: 0, n: 0, p: 0 };
  H[k].n++;
  stat('hal');
  cvic('mec', 60, 'hala');
  G.xp(45);
  audio.sfx('build');
  G.yard.index();
  G.save();
  return true;
}
export const vyrobyHaly = () => DO_HALY.filter(umiStavet);
/** Kdo může halu vést: kdokoliv z domu, kdo ještě nevede jinou. */
export const mistri = (G: Game, h: Hala): Crew[] =>
  G.c.crew.filter(q => q.id === h.mistr || !Object.values(G.c.haly || {}).some(x => x.mistr === q.id));
// ——— poruchy ———
const naladaDomu = (G: Game) => (G.c.crew.length ? G.c.crew.reduce((a, q) => a + q.mood, 0) / G.c.crew.length : 1);
export const kontext = (G: Game, m: Mach): PorKon => ({
  env: G.yard.env,
  mraz: STAVBY[m.k as Stavba]?.mraz ?? -24,
  izolace: maVyz('izolace'),
  lidi: G.c.crew.length,
  nal: naladaDomu(G),
  okna: G.windows(),
  kraj: G.c.kraj || '',
  den: dayN()
});
/** Nejvýš jedna nová porucha za den; čím víc strojů běží, tím spíš. Vrací větu do ranních zpráv. */
export function denPoruch(G: Game, N: string[]) {
  const Y = G.yard;
  if (!Y) return;
  // co se spraví samo přes noc
  for (const m of Y.y.m)
    if (m.po && m.pd && m.pd <= dayN()) {
      m.po = undefined;
      m.pd = undefined;
    }
  const L = Y.y.m.filter(m => m.hp > 0 && !m.po && Y.rt.get(m)?.st === 'jede' && STAVBY[m.k as Stavba]),
    ted = Y.y.m.filter(m => m.po).length;
  if (dayN() < 3 || L.length < 4 || ted > 1) return;
  if (!R.ch(clamp(0.1 + L.length * 0.012, 0, 0.42) * poruchyV())) return;
  const m = porouchej(G);
  if (m) N.push(`${STAVBY[m.k as Stavba]!.cs}: ${POR[m.po!].cs.toLowerCase()}`);
}
export function porouchej(G: Game, id?: string): Mach | null {
  const Y = G.yard,
    V: [number, Mach, string][] = [];
  for (const m of Y.y.m) {
    if (m.hp <= 0 || m.po || ZABRANY.has(m.k)) continue;
    const k = kontext(G, m);
    for (const p of PORUCHY) if ((id ? p.id === id : p.w > 0 && (!p.kdy || p.kdy(k))) && p.na.includes(m.k)) V.push([id ? 1 : p.w, m, p.id]);
  }
  if (!V.length) return null;
  const s = V.reduce((a, v) => a + v[0], 0);
  let r = R() * s;
  const v = V.find(v => (r -= v[0]) <= 0) || V[0];
  v[1].po = v[2];
  Y.sver++;
  return v[1];
}
/** Porucha jako situace: volby se strojem něco udělají. */
export function poruchaSit(G: Game, m: Mach): Pick<Sit, 't' | 'ic' | 'o'> {
  const p = POR[m.po!],
    Y = G.yard,
    konec = (z: string) => () => {
      if (z === 'H') m.po = undefined;
      else if (z === 'D') m.pd = dayN() + 1;
      else if (z === 'R') {
        m.hp = 0;
        m.po = undefined;
      } else if (z === 'P') m.hp = Math.max(1, Math.round(m.hp * 0.55));
      Y.index();
      G.solids();
      G.yv.relight = true;
      if (z === 'H') {
        stat('poruch');
        cvic('mec', 24, 'porucha');
        const [x, zz] = Y.mid(m);
        G.yv.spark(x, zz, 5);
      }
      return z === 'D' ? 'Zítra to pojede samo' : z === 'R' ? 'Stroj je rozbitý' : z === 'P' ? 'Stroj to odnesl' : undefined;
    };
  return {
    t: p.t,
    ic: p.ic,
    o: p.o.filter(Boolean).map(v => {
      const { z, ok, no, ...x } = v!;
      return { ...x, ok: { ...ok, fce: konec(z[0]) }, no: no ? { ...no, fce: z[1] ? konec(z[1]) : undefined } : undefined } as Vol;
    })
  };
}
export const samaSeSpravi = (m: Mach) => !!m.pd;
export { PORUCHY_SAMY };
// ——— šablony ———
type MSab = Sablona['m'][number];
/** Zapíše stroj tak, aby šel postavit jinde: výrobek, moduly i nastavení výhybky. */
export const opis = (G: Game, m: Mach, ax = 0, az = 0): MSab => {
  const r = G.yard.rec(m);
  return {
    k: m.k,
    x: m.x - ax,
    z: m.z - az,
    r: m.r,
    rec: m.rec,
    co: r && rid(r),
    f: m.k === 'vydej' ? m.f : undefined,
    mo: m.mo?.slice(),
    vf: m.vf && { ...m.vf },
    vp: m.vp,
    lv: m.lv || undefined,
    voz: m.voz,
    bv: m.bv
  };
};
/** Nastaví stroj podle jiného stejného: výrobek, třídění, vozíky a moduly, které jsou v zásobách. */
export function nastavPodle(G: Game, m: Mach, s: MSab, moduly = true): boolean {
  if (m.k !== s.k) return false;
  const Y = G.yard,
    L = Y.recs(m);
  if (L.length) {
    const n = receptTady(L, s);
    if (n !== m.rec || (m.co && L[n] && rid(L[n]) !== m.co)) zmenVyrobek(G, m, n);
  }
  if (m.k === 'vydej' && s.f && m.f !== s.f) {
    if (m.out && m.f) add(S.store, mk(m.f, m.out));
    m.out = 0;
    m.f = s.f;
  }
  m.vf = s.vf && { ...s.vf };
  m.vp = s.vp;
  m.bv = s.bv;
  if (moduly)
    for (const i of s.mo || [])
      if ((m.mo?.length || 0) < mistaM(m) && (m.mo || []).filter(x => x === i).length < s.mo!.filter(x => x === i).length && (G as Dv).count(i) > 0) {
        (G as Dv).pay([[i, 1]]);
        (m.mo ||= []).push(i);
      }
  Y.index();
  return true;
}
/** Přepne výrobek a co bylo uvnitř, vrátí domů. */
export function zmenVyrobek(G: Game, m: Mach, n: number) {
  const Y = G.yard,
    r = Y.rec(m);
  if (r?.out && m.out > 0) add(S.store, mk(r.out, m.out));
  // rozdělaná várka se vrátí celá
  if (m.p > 0 && r?.out) for (const [i, k] of r.in) add(S.store, mk(i, k));
  m.out = 0;
  m.p = 0;
  Y.vyber(m, n);
  const q = Y.rec(m);
  for (const [i, k] of Object.entries(m.in))
    if (k > 0 && !q?.in.some(x => x[0] === i)) {
      add(S.store, mk(i, Math.floor(k)));
      delete m.in[i];
    }
  Y.index();
}
/** Vylepší všechno v obdélníku: pásy na nejrychlejší vyzkoumané, stroje o stupeň. Vrací [pásů, strojů, chybí]. */
export function povysPlochu(
  G: Game,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  pred: (x: number, z: number) => void
): [number, number, N | null] {
  const Y = G.yard,
    l = maVyz('pasy3') ? 2 : maVyz('pasy2') ? 1 : 0;
  let b = 0,
    s = 0,
    /** cena toho, na co už nezbylo */ chybi: N | null = null;
  if (l)
    for (const q of Y.y.b) {
      if (q.x < x0 || q.x > x1 || q.z < z0 || q.z > z1 || (q.l || 0) >= l) continue;
      const c = cenaStroje(l === 2 ? 'pas3' : 'pas2') as N;
      if (!(G as Dv).can(c)) {
        chybi = c;
        break;
      }
      pred(q.x, q.z);
      const stare = Y.cenaPasu(q);
      (G as Dv).pay(c);
      if (!q.u) for (const [i, n] of stare) add(S.store, mk(i, n));
      else if (q.l) for (const [i, n] of cenaStroje('pas2') as N) add(S.store, mk(i, n));
      q.l = l;
      b++;
    }
  for (const m of [...Y.y.m]) {
    if (!Y.cells(m).some(([x, z]) => x >= x0 && x <= x1 && z >= z0 && z <= z1) || m.hp <= 0) continue;
    const d = dalsiStupen(m);
    if (!d || !maVyz(d.v)) continue;
    if (!(G as Dv).can(d.cena)) {
      chybi ||= d.cena;
      continue;
    }
    pred(m.x, m.z);
    (G as Dv).pay(d.cena);
    m.lv = (m.lv || 0) + 1;
    stat('vylepseno');
    if (Y.rekord('lv' + m.lv + m.k, Y.y.m.filter(q => q.k === m.k && (q.lv || 0) >= m.lv!).length)) G.xp(14);
    s++;
  }
  if (b || s) {
    Y.index();
    audio.sfx('build');
    cvic('mec', Math.min(120, b * 2 + s * 24), 'stupen');
    G.save();
  }
  return [b, s, chybi];
}
/** Uloží všechno v obdélníku dlaždic jako kus, který jde postavit znovu. */
export function vystrihni(G: Game, x0: number, z0: number, x1: number, z1: number): Sablona | null {
  const Y = G.yard,
    M = Y.y.m.filter(m => m.hp > 0 && Y.cells(m).every(([x, z]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)),
    B = Y.y.b.filter(b => b.x >= x0 && b.x <= x1 && b.z >= z0 && b.z <= z1),
    P = (Y.y.tr || []).map(k => [k % 1000, Math.floor(k / 1000)] as [number, number]).filter(([x, z]) => x >= x0 && x <= x1 && z >= z0 && z <= z1);
  if (M.length + B.length + P.length < 1) return null;
  const C = [...M.flatMap(m => Y.cells(m)), ...B.map(b => [b.x, b.z]), ...P],
    ax = Math.min(...C.map(c => c[0])),
    az = Math.min(...C.map(c => c[1])),
    hl = M.filter(m => STAVBY[m.k as Stavba]?.recs).sort((a, b) => STAVBY[b.k as Stavba]!.cost.length - STAVBY[a.k as Stavba]!.cost.length)[0];
  return {
    cs: hl ? STAVBY[hl.k as Stavba]!.cs : M[0] ? STAVBY[M[0].k as Stavba]!.cs : B.length ? 'Pásy' : 'Potrubí',
    w: Math.max(...C.map(c => c[0])) - ax + 1,
    d: Math.max(...C.map(c => c[1])) - az + 1,
    m: M.map(m => opis(G, m, ax, az)),
    b: B.map(b => ({ x: b.x - ax, z: b.z - az, d: b.d, x2: b.x2, l: b.l, u: b.u })),
    t: P.length ? P.map(([x, z]) => [x - ax, z - az]) : undefined
  };
}
export function ulozSablonu(G: Game, x0: number, z0: number, x1: number, z1: number): Sablona | null {
  const s = vystrihni(G, x0, z0, x1, z1);
  if (!s || s.m.length + s.b.length + (s.t?.length || 0) < 2) return null;
  const L = (S.sablony ||= []),
    n = L.filter(q => q.cs.replace(/ \d+$/, '') === s.cs).length;
  if (n) s.cs += ' ' + (n + 1);
  L.unshift(s);
  if (L.length > 12) L.pop();
  G.save();
  return s;
}
/** Jak rychlý pás tu jde položit: co není vyzkoumané, bude obyčejný. */
const pasTed = (l?: 1 | 2): 0 | 1 | 2 => (l === 2 && maVyz('pasy3') ? 2 : l && maVyz('pasy2') ? 1 : 0);
/** Na jaký stupeň stroj v téhle hře teď jde. */
const stupenTed = (m: MSab) => {
  let l = 0;
  while (l < (m.lv || 0) && jdeLep(m.k) && STUPNE[l + 1] && maVyz(STUPNE[l + 1].v)) l++;
  return l;
};
export function cenaSablony(G: Game, s: Sablona, lepsi = false): N {
  const o = new Map<string, number>(),
    p = (c: N, k = 1) => c.forEach(([i, n]) => o.set(i, (o.get(i) || 0) + n * k));
  for (const m of s.m) {
    p(cenaStroje(m.k as Stavba));
    if (lepsi) for (let l = 1; l <= stupenTed(m); l++) p(STUPNE[l].cena);
    if (lepsi) for (let n = VOZY.zaklad; n < (m.voz || 0); n++) p(VOZY.cena);
  }
  for (const b of s.b) p(G.yard.cenaPasu({ l: pasTed(b.l) || undefined, u: b.u }));
  if (s.t?.length) p(cenaStroje('potrubi'), s.t.length);
  return [...o].filter(q => q[1]).sort((a, b) => b[1] - a[1]) as N;
}
/** Co šabloně na tomhle místě vadí; '' = nic. Rypadlo bez haldy se prostě vynechá. */
export function sablonaJde(
  G: Game,
  s: Sablona,
  x: number,
  z: number,
  /** co se před stavbou uklidí */ pryc?: (x: number, z: number) => boolean
): { vadi: string; bez: number } {
  const Y = G.yard;
  let vadi = '',
    bez = 0;
  for (const m of s.m) {
    if (!umiStavet(m.k)) return { vadi: 'Chybí výzkum: ' + STAVBY[m.k as Stavba]!.cs, bez };
    const w = Y.why(m.k as Stavba, x + m.x, z + m.z, m.r, undefined, pryc);
    if (w.startsWith('Musí stát') || w.startsWith('Tady není') || w.startsWith('Pod sněhem')) bez++;
    else if (w || Y.cells({ ...m, x: x + m.x, z: z + m.z }).some(([a, b]) => Y.at.has(b * 1000 + a))) vadi ||= w || 'Tady už něco stojí';
  }
  for (const b of s.b) {
    if (b.u && !umiStavet('podchod')) return { vadi: 'Chybí výzkum: Podchod', bez };
    const w = Y.why('pas', x + b.x, z + b.z, 0, undefined, pryc);
    if (w || Y.at.has((z + b.z) * 1000 + x + b.x)) vadi ||= w || 'Tady už něco stojí';
  }
  for (const [a, b] of s.t || []) {
    if (!umiStavet('potrubi')) return { vadi: 'Chybí výzkum: Potrubí', bez };
    const w = Y.why('potrubi', x + a, z + b, 0, undefined, pryc);
    if (w) vadi ||= w;
  }
  // jednotlivě by průchod nechaly, dohromady ho zavřou
  vadi ||= Y.zavre(s.m.filter(m => STAVBY[m.k as Stavba]!.solid && !ZABRANY.has(m.k)).flatMap(m => Y.cells({ ...m, x: x + m.x, z: z + m.z })));
  return { vadi, bez };
}
/** Stejný výrobek v tomhle kraji; když tu nejde, první recept, který jde. */
export const receptTady = (R: Rec[], m: { rec: number; co?: string }) => {
  const i = m.co ? R.findIndex(r => rid(r) === m.co) : -1,
    j = i >= 0 || !m.co ? i : R.findIndex(r => (r.out || r.in[0]?.[0]) === m.co!.split('<')[0] || (r.in[0]?.[0] || '') === m.co!.split('<')[1]);
  return j >= 0 ? j : Math.max(0, Math.min(m.co ? 0 : m.rec, R.length - 1));
};
export function postavSablonu(G: Game, s: Sablona, x: number, z: number, tise = false): boolean {
  if (sablonaJde(G, s, x, z).vadi) return false;
  const Y = G.yard,
    M = s.m.filter(m => !Y.why(m.k as Stavba, x + m.x, z + m.z, m.r)),
    drahe = cenaSablony(G, { ...s, m: M }, true),
    // vylepšení se zaplatí, jen když je z čeho; jinak stojí nové stroje
    lep = (G as Dv).can(drahe),
    c = lep ? drahe : cenaSablony(G, { ...s, m: M });
  if (!(G as Dv).can(c)) return false;
  (G as Dv).pay(c);
  for (const b of s.b) {
    const l = pasTed(b.l);
    Y.y.b.push({ x: x + b.x, z: z + b.z, d: b.d, its: [], ...(b.x2 && { x2: 1 as const }), ...(l && { l }), ...(b.u && { u: b.u }) });
  }
  for (const [a, b] of s.t || []) {
    const k = (z + b) * 1000 + x + a;
    if (!(Y.y.tr ||= []).includes(k)) Y.y.tr.push(k);
  }
  for (const m of M) {
    const L = Y.recs({ k: m.k, x: x + m.x, z: z + m.z, r: m.r }),
      n = receptTady(L, m),
      mo: string[] = [];
    // moduly se doplní, když jsou v zásobách
    for (const i of m.mo || [])
      if (mo.length < (maVyz('moduly') ? slotu(m.k, lep ? stupenTed(m) : 0) : 0) && (G as Dv).count(i) > 0) {
        (G as Dv).pay([[i, 1]]);
        mo.push(i);
      }
    Y.y.m.push({
      id: Y.y.n++,
      k: m.k,
      x: x + m.x,
      z: z + m.z,
      r: m.r,
      hp: Y.hpMax(m.k),
      rec: n,
      co: L[n] && rid(L[n]),
      in: {},
      out: 0,
      p: 0,
      f: m.f,
      mo: mo.length ? mo : undefined,
      vf: m.vf && { ...m.vf },
      vp: m.vp,
      voz: m.k === 'vozovna' ? (lep && m.voz) || VOZY.zaklad : undefined,
      bv: m.bv,
      lv: (lep && stupenTed(m)) || undefined,
      am: m.k === 'kulomet' ? 0 : undefined
    });
  }
  Y.index();
  G.solids();
  if (tise) return true;
  stat('stroje', M.length);
  stat('sablon');
  G.xp(4 * M.filter(m => Y.rekord(m.k, Y.tally(m.k))).length);
  G.e.shake = Math.max(G.e.shake, 0.4);
  audio.sfx('place' as any);
  G.save();
  return true;
}
