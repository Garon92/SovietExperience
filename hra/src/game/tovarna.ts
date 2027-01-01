// Továrna: výzkum, vylepšování strojů, haly v domech, poruchy a uložené šablony. Pravidla bez oken.
import { jeDomov } from './svet';
import { samoSpravi } from './dvory';
import { coNaPatrech, mista, mistNaPatre, NaPatre, patraHaly, prace, prepocti, rukyParty } from './obyvatele';
import { cile } from './adresa';
import { bytyPatra, obytny } from '../world/domy';
import type { Game } from './game';
import { S, Mach, Belt, Hala, Sablona, Crew, stat, dayN, clamp, add, mk, it, pribude, vyrobene, has } from '../core/state';
import type { Rec } from '../data/vyroba';
import {
  STAVBY,
  Stavba,
  STUPNE,
  VYZKUM,
  Uzel,
  HALA,
  DO_HALY,
  jdeLep,
  slotu,
  MODULY,
  VOZY,
  LAZEN,
  PRESTAVBY,
  PrestId,
  Prestavba,
  jdePrestavet,
  jdeNaplno,
  NAPLNO
} from '../data/vyroba';
import { POR, PORUCHY, PorKon } from '../data/poruchy';
import { PORUCHY_SAMY, umiStavet, ZABRANY, key, podleKlice, rid } from './yard';
import { opisR } from './rizeni';
import { R } from '../core/rng';
import { poruchyV, cenaStroje, slevaStroju } from './vliv';
import { barvy, cil, davek, hotovoD, maVyz, stupenN } from './vyzkum';
import { cvic } from './vyvoj';
import { zapis } from './denik';
import { audio } from '../audio/audio';
import type { Sit } from '../data/situace';
import type { Vol } from '../data/events';
import { odpracuj, stranou } from './prace';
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
/** Stroje na dvoře, na které je vyzkoumaný další stupeň; `ok` = je na něj i materiál. */
export const jdeVylepsit = (G: Game): { m: Mach; ok: boolean }[] =>
  G.yard.y.m.flatMap(m => {
    const s = m.hp > 0 ? dalsiStupen(m) : undefined;
    return s && maVyz(s.v) ? [{ m, ok: (G as Dv).can(s.cena) }] : [];
  });
/**
 * Zapíše vyšší stupeň stroje a řekne, jestli je to na tomhle dvoře něco nového. Vrátit ho a dát znovu umí každý:
 * za to nejsou zkušenosti, cvik ani splněný cíl.
 */
function novyStupen(Y: Game['yard'], m: Mach): boolean {
  Y.rekord('lep', Y.y.m.filter(q => q.lv).length);
  return Y.rekord('lv' + m.lv + m.k, Y.y.m.filter(q => q.k === m.k && (q.lv || 0) >= m.lv!).length);
}
/** Kolik různých strojů už hráč na svých dvorech vylepšil. */
export const vylepsenych = (): number =>
  Object.values(S.cities).reduce((a, c) => a + (c.yard ? Math.max(c.yard.nej?.lep || 0, c.yard.m.filter(m => m.lv).length) : 0), 0);
/** Změní, kolik stroj vydrží, a nechá ho stejně potlučený: celý zůstane celý a oprava stojí pořád stejně. */
function stejneBity(Y: Game['yard'], m: Mach, f: () => void) {
  const dil = m.hp / Y.hpMax(m);
  f();
  m.hp = Y.hpMax(m) * (dil > 1 - 1e-9 ? 1 : dil);
}
export function vylepsi(G: Game, m: Mach): boolean {
  const s = dalsiStupen(m);
  if (!s || !maVyz(s.v) || !(G as Dv).can(s.cena)) return false;
  (G as Dv).pay(s.cena);
  dobehne(G.yard, m);
  m.lv = (m.lv || 0) + 1;
  if (novyStupen(G.yard, m)) {
    stat('vylepseno');
    cvic('mec', 30, 'stupen');
    G.xp(14);
  }
  audio.sfx('build');
  const [x, z] = G.yard.mid(m);
  G.yv.spark(x, z, 6);
  G.ui.float([x, 2, z], s.cs + '!', '#ffd77a', true);
  G.yard.index();
  G.save();
  return true;
}
/** Co se se strojem stane, když dostane modul nebo stupeň. Jen to, co se opravdu změní. */
export interface Dopad {
  r: [string, string, number?][];
  /** lázeň by na to neměla dost proudu: kolik aspoň chce a kolik dostane */ lazen?: [number, number];
}
export function dopad(Y: Game['yard'], m: Mach, z: Partial<Mach>): Dopad {
  const a = { ...m, dob: undefined },
    b = { ...a, ...z },
    c = (n: number) => String(Math.round(n * 10) / 10).replace('.', ','),
    r: Dopad['r'] = [],
    zmena = (cs: string, p: number, q: number, j: string, lip: 1 | -1) => {
      if (c(p) !== c(q)) r.push([cs, `${c(p)} → ${c(q)}${j}`, q > p === lip > 0 ? 1 : -1]);
    };
  zmena('tempo', Y.tempoStale(a) * 100, Y.tempoStale(b) * 100, ' %', 1);
  zmena('kusů navíc', Y.navic(a) * 100, Y.navic(b) * 100, ' %', 1);
  zmena('proud', Y.kwOf(a), Y.kwOf(b), ' kW', -1);
  zmena('kouř', Y.dym(a), Y.dym(b), '', -1);
  const o: Dopad = { r },
    kw = Y.kwOf(b);
  if (m.k === 'elektrolyza' && kw > Y.kwOf(a) && Y.satKdyby(m, kw) < LAZEN.sat)
    o.lazen = [Math.ceil(kw * LAZEN.sat), Math.floor(Y.satKdyby(m, kw) * kw)];
  return o;
}
/** Lázeň s rozjetou várkou dostává modul nebo stupeň: várka doběhne na starý příkon, jinak by ztuhla a suroviny by byly pryč. */
const dobehne = (Y: Game['yard'], m: Mach) => {
  if (m.k === 'elektrolyza' && m.p > 0) m.dob ??= Y.kwOf(m);
};
// ——— moduly a vozíky ———
/** Kolik má stroj míst na moduly; dokud se nevyzkoumají, žádné. */
export const mistaM = (m: Mach) => (maVyz('moduly') ? slotu(m.k, m.lv) : 0);
export function vlozModul(G: Game, m: Mach, i: string): boolean {
  if (!MODULY[i] || (m.mo?.length || 0) >= mistaM(m) || (G as Dv).count(i) < 1) return false;
  (G as Dv).pay([[i, 1]]);
  dobehne(G.yard, m);
  (m.mo ||= []).push(i);
  // učí jen modul navíc: vyndat ho a vrátit umí každý
  const n = novychModulu(G.yard, 1);
  if (n) {
    stat('modulu', n);
    cvic('mec', 20, 'modul');
  }
  audio.sfx('place', { vol: 0.7 });
  const [x, z] = G.yard.mid(m);
  G.yv.spark(x, z, 4);
  G.yard.index();
  G.save();
  return true;
}
/** O kolik je teď na dvoře osazených modulů víc než kdy dřív. `ted` = kolik jich právě přibylo. */
function novychModulu(Y: Game['yard'], ted: number): number {
  const n = Y.y.m.reduce((a, m) => a + (m.mo?.length || 0), 0),
    d = Math.min(ted, n - (Y.y.nej?.mo ?? n - ted));
  return Y.rekord('mo', n) ? d : 0;
}
/** Vozíky nad to, co tu kdy jezdilo: jen ty jsou nové, i když se vozovna přestaví. */
const novychVoziku = (Y: Game['yard']) =>
  Y.rekord(
    'voz',
    Y.y.m.reduce((a, m) => a + (m.k === 'vozovna' ? Math.max(0, (m.voz || VOZY.zaklad) - VOZY.zaklad) : 0), 0)
  );
export function vyndejModul(G: Game, m: Mach, n: number): boolean {
  const i = m.mo?.[n];
  if (!i) return false;
  // vyndat úsporu taky přidá
  dobehne(G.yard, m);
  m.mo!.splice(n, 1);
  if (!m.mo!.length) ((m.mo = undefined), (m.vb = m.vbp = undefined));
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
  if (novychVoziku(G.yard)) G.xp(12);
  audio.sfx('build');
  G.yard.index();
  G.save();
  return true;
}
// ——— přestavby krajovou věcí a naplno ———
/** Které přestavby na stroj ještě jdou. Dokud krajovou věc neznáš, nenabídne se nic. */
export const prestavby = (m: Mach): Prestavba[] => PRESTAVBY.filter(p => jdePrestavet(p, m.k) && maVyz(p.v) && (m.pr?.[p.id] || 0) < p.max);
export function prestav(G: Game, m: Mach, id: PrestId): boolean {
  const p = prestavby(m).find(p => p.id === id);
  if (!p || m.hp <= 0 || !(G as Dv).can([[p.i, 1]])) return false;
  (G as Dv).pay([[p.i, 1]]);
  stejneBity(G.yard, m, () => (m.pr = { ...m.pr, [id]: (m.pr?.[id] || 0) + 1 }));
  // zkušenost je za nový kus, ne za to, že se tentýž vrátí a dá znovu
  if (
    G.yard.rekord(
      'prn' + id,
      G.yard.y.m.reduce((a, q) => a + (q.pr?.[id] || 0), 0)
    )
  ) {
    stat('prestaveb');
    cvic('mec', 40, 'prestavba');
  }
  if (G.yard.rekord('pr' + id, G.yard.y.m.filter(q => q.pr?.[id]).length)) G.xp(30);
  audio.sfx('build');
  const [x, z] = G.yard.mid(m);
  G.yv.spark(x, z, 8);
  G.ui.float([x, 2, z], p.cs, '#ffd77a', true);
  G.yard.index();
  G.save();
  return true;
}
/** Vrátí stroji dřívější stupeň a přestavby, nebo je znovu přidá. Jede přitom dál: palivo, náklad ani rozdělaná práce se nehnou. */
export function naStav(G: Game, m: Mach, v: Pick<Mach, 'lv' | 'pr'>): boolean {
  if (m.hp <= 0) return false;
  const plus: N = [],
    minus: N = [],
    a = m.lv || 0,
    b = v.lv || 0;
  for (let l = Math.min(a, b) + 1; l <= Math.max(a, b); l++) (b > a ? plus : minus).push(...(STUPNE[l].cena as N));
  for (const p of PRESTAVBY) {
    const n = (v.pr?.[p.id] || 0) - (m.pr?.[p.id] || 0);
    if (n) (n > 0 ? plus : minus).push([p.i, Math.abs(n)]);
  }
  if (!(G as Dv).can(plus)) return false;
  (G as Dv).pay(plus);
  stejneBity(G.yard, m, () => {
    m.lv = b || undefined;
    m.pr = v.pr && { ...v.pr };
  });
  // nižší stupeň má míň míst: modul, který se nevejde, jde zpátky do skladu
  while ((m.mo?.length || 0) > mistaM(m)) minus.push([m.mo!.pop()!, 1]);
  for (const [i, n] of minus) pribude(S.store, i, n);
  return true;
}
/** Naplno: rychleji, ale s kouřem a poruchami. Přepíná se za chodu. */
export function naplno(G: Game, m: Mach): boolean {
  if (!jdeNaplno(m.k)) return false;
  m.dor = m.dor ? undefined : 1;
  audio.sfx(m.dor ? 'motor_nahoru' : 'click', { vol: 0.6 });
  G.yard.index();
  G.save();
  return true;
}
/** Kolik červených výkresů ještě chybí k výzkumu na řadě: mimo ty v zásobách, v ústavech i ten, na kterém se zrovna dělá. */
export function chybiCervene(G: Game): number {
  const u = cil();
  if (!u || !barvy(u).includes('v_cerv')) return 0;
  const vUstavu = (G.yard?.y.m || [])
    .filter(m => m.k === 'ustav' && m.hp > 0)
    .reduce((a, m) => a + (m.in.v_cerv || 0) + (m.p > 0 && m.vy === u.id ? 1 : 0), 0);
  return Math.max(0, Math.ceil(davek(u) - hotovoD(u) - 1e-6) - has(S.store, 'v_cerv') - vUstavu);
}
/** Kolik jich jde nakreslit najednou: na co je materiál, nejvýš půl směny v kuse. */
export const najednou = (G: Game) => Math.min(20, chybiCervene(G), ...RUKA.z.map(([i, n]) => Math.floor((G as Dv).count(i) / n)));
/** Nakreslí červený výkres od ruky; chvíle času a pár součástek. */
export function nakresli(G: Game, n = 1): boolean {
  const c = RUKA.z.map(([i, k]) => [i, k * n]) as N;
  if (G.poSmrti() || !odpracuj(G as never, RUKA.min * n, stranou([S.store, S.inv], c))) return false;
  add(S.store, mk('v_cerv', n));
  stat('kresleni', n);
  cvic('mec', 6 * n, 'kresba');
  audio.sfx('paper', { vol: 0.8 });
  G.save();
  return true;
}
// ——— haly ———
/** Co je na kterém patře. Kde máš ještě něco vyřídit, tam se nebourá. */
export function patraVchodu(G: Game, k: string): NaPatre[] {
  const C = cile(G as any).filter(q => q.t !== 'oprav');
  return coNaPatrech(G as any, k).map((q, f) => (!q && C.some(t => t.k.startsWith(`${k}/${f}/`)) ? 'cizi' : q));
}
/** Které patro přijde na řadu: nejvyšší prázdné. Když se bydlí všude, tak nejvyšší s lidmi, pro které je místo jinde. -1 = žádné. */
export function dalsiPatro(G: Game, k: string, L = patraVchodu(G, k)): number {
  if ((G.c.haly?.[k]?.n || 0) >= HALA.max) return -1;
  const f = L.lastIndexOf('');
  if (f >= 0) return f;
  const q = L.lastIndexOf('lide');
  return q >= 0 && mista(G.c) - mistNaPatre(G as any, k, q) >= (G.c.lidi || 0) ? q : -1;
}
/** Vchod, ve kterém hráč stojí a kde se dá stavět hala. Ve vlastním bytě a pod zemí nic. */
export function vchodHaly(G: Game): string {
  const F = G.floor;
  if (!F || F.f < 0 || !maVyz('haly') || G.isHome()) return '';
  const k = F.b.id + '/' + F.sec;
  return G.c.houses[k]?.mine && obytny(F.b) ? k : '';
}
export const halaJde = (G: Game, k: string): string =>
  !maVyz('haly')
    ? 'nejdřív výzkum Haly'
    : !G.c.houses[k]?.mine
      ? 'vchod musí být tvůj'
      : !G.c.haly?.[k] && dalsiPatro(G, k) < 0
        ? 'všude se bydlí a jinde není místo'
        : '';
export const cenaPatra = (h?: Hala): N => HALA.patro.map(([i, n]) => [i, Math.round(n * (1 + (h?.n || 0) * 0.25))]);
/** Přestaví jedno patro. Co v jeho bytech leželo, odnesou do skladu. Vrací, kolik kusů to bylo, nebo -1, když to nejde. */
export function pridejPatro(G: Game, k: string): number {
  if (halaJde(G, k)) return -1;
  const H = (G.c.haly ||= {}),
    c = cenaPatra(H[k]),
    f = dalsiPatro(G, k),
    [b, s] = k.split('/').map(Number);
  if (f < 0 || !(G as Dv).can(c)) return -1;
  (G as Dv).pay(c);
  const veci = G.vynesPatro(b, s, f);
  H[k] ||= { k: DO_HALY.find(umiStavet) || 'dilna', rec: 0, n: 0, p: 0 };
  patraHaly(G as any, k).push(f);
  H[k].n++;
  prepocti(G as any);
  stat('hal');
  cvic('mec', 60, 'hala');
  G.xp(45);
  audio.sfx('build');
  G.yard.index();
  // stojíš právě na něm: ať je proměna vidět hned
  if (G.floor && G.floor.b.id === b && G.floor.sec === s && G.floor.f === f) G.rebuild();
  G.save();
  return veci;
}
export const vyrobyHaly = () => DO_HALY.filter(umiStavet);
// ——— poruchy ———
/** Jak se lidem doma daří, 1 = nic jim nechybí. */
const naladaDomu = (G: Game) => 1 - 0.9 * Math.max(G.c.zle?.jidlo || 0, G.c.zle?.teplo || 0);
export const kontext = (G: Game, m: Mach): PorKon => ({
  env: G.yard.env,
  mraz: STAVBY[m.k as Stavba]?.mraz ?? -24,
  izolace: maVyz('izolace'),
  lidi: Math.round(prace(G.c).stroje / 3) + rukyParty(G.c),
  nal: naladaDomu(G),
  okna: G.windows(),
  kraj: G.c.kraj || '',
  den: dayN()
});
/** Nejvýš jedna nová porucha za den; čím víc strojů běží, tím spíš. Vrací větu do ranních zpráv. */
export function denPoruch(G: Game, N: string[]) {
  const Y = G.yard;
  if (!Y) return;
  samoSpravi(Y.y.m, jeDomov(G.c));
  if (!jeDomov(G.c)) return;
  const L = Y.y.m.filter(m => m.hp > 0 && !m.po && Y.rt.get(m)?.st === 'jede' && STAVBY[m.k as Stavba]),
    ted = Y.y.m.filter(m => m.po).length;
  if (dayN() < 3 || L.length < 4 || ted > 1) return;
  // hnaný stroj se počítá za víc než jeden
  const hnane = L.filter(m => m.dor).length;
  if (!R.ch(clamp(0.1 + L.length * 0.012 + hnane * 0.03, 0, 0.55) * poruchyV())) return;
  const m = porouchej(G);
  if (m) N.push(`${STAVBY[m.k as Stavba]!.cs}: ${POR[m.po!].cs.toLowerCase()}`);
}
export function porouchej(G: Game, id?: string): Mach | null {
  const Y = G.yard,
    V: [number, Mach, string][] = [];
  for (const m of Y.y.m) {
    if (m.hp <= 0 || m.po || ZABRANY.has(m.k)) continue;
    const k = kontext(G, m);
    for (const p of PORUCHY)
      if ((id ? p.id === id : p.w > 0 && (!p.kdy || p.kdy(k))) && p.na.includes(m.k)) V.push([id ? 1 : p.w * (m.dor ? NAPLNO.porucha : 1), m, p.id]);
  }
  if (!V.length) return null;
  const s = V.reduce((a, v) => a + v[0], 0);
  let r = R() * s;
  const v = V.find(v => (r -= v[0]) <= 0) || V[0];
  v[1].po = v[2];
  // na téhle se ještě nikdo na ničem nedohodl
  v[1].pd = undefined;
  Y.sver++;
  return v[1];
}
/** Porucha jako situace: volby se strojem něco udělají. */
export function poruchaSit(G: Game, m: Mach): Pick<Sit, 't' | 'ic' | 'o'> {
  const p = POR[m.po!],
    Y = G.yard,
    konec = (z: string) => () => {
      if (z === 'H') m.po = m.pd = undefined;
      else if (z === 'D') m.pd = dayN() + 1;
      else if (z === 'R') {
        m.hp = 0;
        m.po = m.pd = undefined;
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
    // do zítřka se odkládá jednou: když už to někdo slíbil, zbývá jen to spravit hned
    o: p.o
      .filter(v => v && !(m.pd && v.z[0] === 'D'))
      .map(v => {
        const { z, ok, no, ...x } = v!;
        return { ...x, ok: { ...ok, fce: konec(z[0]) }, no: no ? { ...no, fce: z[1] ? konec(z[1]) : undefined } : undefined } as Vol;
      })
  };
}
export const samaSeSpravi = (m: Mach) => !!m.po && !!m.pd;
/** Kam těsně ke stroji přistavit sklad, aby do něj stekl vedlejší produkt: celou hranou a pokud to jde, ne na pásy kolem. */
export function mistoSkladu(G: Game, m: Mach): [number, number] | null {
  const Y = G.yard!,
    [w, d] = Y.size('sklad'),
    [W, D] = Y.size(m.k, m.r);
  let naj: [number, number] | null = null,
    b = 1e9;
  for (let x = m.x - w; x <= m.x + W; x++)
    for (let z = m.z - d; z <= m.z + D; z++) {
      const a = Math.min(x + w, m.x + W) - Math.max(x, m.x),
        c = Math.min(z + d, m.z + D) - Math.max(z, m.z);
      // dotýkat se musí stěnou, roh nestačí
      if (!((a > 0 && !c) || (c > 0 && !a))) continue;
      const C = Y.cells({ k: 'sklad', x, z, r: 0 });
      if (C.some(([i, j]) => Y.at.has(key(i, j))) || Y.why('sklad', x, z)) continue;
      const pasu = Y.y.b.filter(q => q.x >= x - 1 && q.x <= x + w && q.z >= z - 1 && q.z <= z + d).length,
        s = pasu * 2 - Math.max(a, c);
      if (s < b) {
        b = s;
        naj = [x, z];
      }
    }
  return naj;
}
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
    bv: m.bv,
    dor: m.dor,
    pr: m.pr && { ...m.pr },
    kdy: opisR(m.kdy),
    pt: m.pt,
    jen: m.jen
  };
};
/**
 * Nastaví stroj podle jiného stejného: výrobek, třídění, vozíky a moduly, které jsou v zásobách. Vrátí, co k tomu chybělo.
 * Bez modulů = přesný návrat k tomu, co na stroji bylo, tedy i k prázdnému výdeji.
 */
export function nastavPodle(G: Game, m: Mach, s: MSab, moduly = true): string[] {
  const chybi: string[] = [];
  if (m.k !== s.k) return chybi;
  const Y = G.yard,
    L = Y.recs(m);
  if (L.length) {
    const n = receptTady(L, s);
    if (n !== m.rec || (m.co && L[n] && rid(L[n]) !== m.co)) {
      const ted = Y.rec(m);
      if (!zmenVyrobek(G, m, n)) chybi.push(...kDosazeni(ted, L[n]).map(q => q[0]));
    }
  }
  if (m.k === 'vydej' && (s.f || !moduly) && m.f !== s.f) {
    if (m.out && m.f) add(S.store, mk(m.f, m.out));
    m.out = 0;
    m.f = s.f;
  }
  m.vf = s.vf && { ...s.vf };
  m.vp = s.vp;
  m.bv = s.bv;
  m.dor = s.dor;
  m.kdy = opisR(s.kdy);
  m.pt = s.pt;
  if (s.jen) m.jen = s.jen;
  else delete m.jen;
  if (moduly && s.pr) {
    // stejně jako při ruční přestavbě: celý stroj je s plátem zase celý, poškozený se tím nespraví
    const pr = vezmiPr(G, m, s.pr);
    if (pr) stejneBity(Y, m, () => (m.pr = { ...m.pr, ...pr }));
    chybi.push(...prestavby(m).flatMap(p => ((m.pr?.[p.id] || 0) < (s.pr![p.id] || 0) ? [p.i] : [])));
  }
  let vlozeno = 0;
  if (moduly)
    for (const i of s.mo || [])
      if ((m.mo?.length || 0) < mistaM(m) && (m.mo || []).filter(x => x === i).length < s.mo!.filter(x => x === i).length && (G as Dv).count(i) > 0) {
        (G as Dv).pay([[i, 1]]);
        (m.mo ||= []).push(i);
        vlozeno++;
      }
  // moduly, na které má stroj místo, ale v zásobách nejsou
  if (moduly && (m.mo?.length || 0) < mistaM(m))
    chybi.push(...(s.mo || []).filter((i, j, A) => A.indexOf(i) === j && A.filter(x => x === i).length > (m.mo || []).filter(x => x === i).length));
  // stejný počet jako při ručním vkládání: učí jen modul navíc
  const n = vlozeno ? novychModulu(Y, vlozeno) : 0;
  if (n) {
    stat('modulu', n);
    for (let k = 0; k < n; k++) cvic('mec', 20, 'modul');
  }
  Y.index();
  return [...new Set(chybi)];
}
/** Vrátí stroji přesně tohle nastavení, i s moduly a přestavbami, které navíc dostal. Stroj přitom stojí a jede dál. Vrátí, jestli na to všechno bylo. */
export function naNastaveni(G: Game, m: Mach, s: MSab): boolean {
  if (m.k !== s.k || !naStav(G, m, { lv: m.lv, pr: s.pr })) return false;
  const chce = [...(s.mo || [])],
    mo: string[] = [];
  for (const i of m.mo || []) {
    const j = chce.indexOf(i);
    if (j < 0) add(S.store, mk(i, 1));
    else mo.push(...chce.splice(j, 1));
  }
  while (chce.length && mo.length < mistaM(m) && (G as Dv).count(chce[0]) > 0) {
    (G as Dv).pay([[chce[0], 1]]);
    mo.push(chce.shift()!);
  }
  m.mo = mo.length ? mo : undefined;
  nastavPodle(G, m, s, false);
  return !chce.length && opis(G, m).co === s.co && (m.k !== 'vydej' || m.f === s.f);
}
/** Přestavby podle vzoru, na které jsou v zásobách věci. */
const vezmiPr = (G: Game, m: Mach, vzor: NonNullable<Mach['pr']>): Mach['pr'] => {
  const o: Mach['pr'] = {};
  for (const p of prestavby(m))
    for (let n = m.pr?.[p.id] || 0; n < (vzor[p.id] || 0) && (G as Dv).can([[p.i, 1]]); n++) {
      (G as Dv).pay([[p.i, 1]]);
      o[p.id] = n + 1;
    }
  return Object.keys(o).length ? o : undefined;
};
/** Co se musí dosadit, když se z `r` přejde na `novy`: co už ve stroji roste, to se jen přesadí. */
export const kDosazeni = (r: Rec | undefined, novy: Rec | undefined): N =>
  (novy?.z || []).map(([i, k]) => [i, k - (r?.z?.find(q => q[0] === i)?.[1] || 0)] as [string, number]).filter(q => q[1] > 0);
/** Je to pořád ten samý výrobek? */
export const tyzVyrobek = (r: Rec | undefined, novy: Rec | undefined) => !!r && !!novy && (r === novy || rid(r) === rid(novy));
/** Přepne výrobek a co bylo uvnitř, vrátí domů. Co se sází, stojí jednou sazenice; po vykopání se vrátí. */
export function zmenVyrobek(G: Game, m: Mach, n: number): boolean {
  const Y = G.yard,
    r = Y.rec(m),
    novy = Y.recs(m)[n];
  // klik na to, co už běží, nesmí vysypat rozdělanou várku ani palivo
  if (tyzVyrobek(r, novy)) return (Y.vyber(m, n), true);
  const chce = kDosazeni(r, novy);
  if (chce.length) {
    if (!(G as Dv).can(chce)) return false;
    (G as Dv).pay(chce);
  }
  for (const [i, k] of kDosazeni(novy, r)) add(S.store, mk(i, k));
  if (r?.b && m.ob) pribude(S.store, r.b[0], m.ob);
  m.ob = undefined;
  if (r?.out && m.out > 0) vyrobene(S.store, r.out, m.out);
  // rozdělaná várka se vrátí celá
  if (m.p > 0 && r?.out) for (const [i, k] of r.in) pribude(S.store, i, k);
  m.out = 0;
  m.p = 0;
  Y.vyber(m, n);
  const q = Y.rec(m);
  for (const [i, k] of Object.entries(m.in))
    if (k > 0 && !q?.in.some(x => x[0] === i)) {
      pribude(S.store, i, Math.floor(k));
      delete m.in[i];
    }
  for (const [i, k] of Object.entries(m.bed || {}))
    if (!q?.in.some(x => x[0] === i)) {
      pribude(S.store, i, k);
      delete m.bed![i];
    }
  Y.index();
  return true;
}
/** Vylepší všechno v obdélníku: pásy na nejrychlejší vyzkoumané, stroje o stupeň. Vrací [pásů, strojů, chybí]. */
export function povysPlochu(
  G: Game,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  /** díl pásu, který se za chvíli změní */ pred: (x: number, z: number) => void,
  /** stroj, který dostal stupeň, a co měl předtím: stojí dál, jen je lepší */ povysen: (m: Mach, byl: Pick<Mach, 'lv' | 'pr'>) => void = () => {}
): [number, number, N | null] {
  const Y = G.yard,
    l = maVyz('pasy3') ? 2 : maVyz('pasy2') ? 1 : 0;
  /** Rychlých dílů pásu na celém dvoře: cvik je jen za ty, které tu ještě nebyly. */
  const rychlych = () => Y.y.b.reduce((a, q) => a + (q.l || 0), 0),
    pasu0 = Math.max(Y.y.nej?.rychly || 0, rychlych());
  let b = 0,
    s = 0,
    novych = 0,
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
    const byl = { lv: m.lv, pr: m.pr && { ...m.pr } };
    (G as Dv).pay(d.cena);
    m.lv = (m.lv || 0) + 1;
    povysen(m, byl);
    if (novyStupen(Y, m)) {
      stat('vylepseno');
      G.xp(14);
      novych++;
    }
    s++;
  }
  if (b || s) {
    Y.index();
    audio.sfx('build');
    const pasu = Math.min(b, Math.max(0, rychlych() - pasu0));
    Y.rekord('rychly', rychlych());
    if (pasu || novych) cvic('mec', Math.min(120, pasu * 2 + novych * 24), 'stupen');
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
  return kusDvora(G, M, B, P)?.s || null;
}
/** Z těchhle strojů, pásů a potrubí udělá kus, který jde postavit znovu. x a z říkají, kde jeho roh stál. */
export function kusDvora(G: Game, M: Mach[], B: Belt[], P: [number, number][]): { s: Sablona; x: number; z: number } | null {
  const Y = G.yard;
  if (M.length + B.length + P.length < 1) return null;
  const C = [...M.flatMap(m => Y.cells(m)), ...B.map(b => [b.x, b.z]), ...P],
    ax = Math.min(...C.map(c => c[0])),
    az = Math.min(...C.map(c => c[1])),
    hl = M.filter(m => STAVBY[m.k as Stavba]?.recs).sort((a, b) => STAVBY[b.k as Stavba]!.cost.length - STAVBY[a.k as Stavba]!.cost.length)[0];
  return {
    x: ax,
    z: az,
    s: {
      cs: hl ? STAVBY[hl.k as Stavba]!.cs : M[0] ? STAVBY[M[0].k as Stavba]!.cs : B.length ? 'Pásy' : 'Potrubí',
      w: Math.max(...C.map(c => c[0])) - ax + 1,
      d: Math.max(...C.map(c => c[1])) - az + 1,
      m: M.map(m => opis(G, m, ax, az)),
      b: B.map(b => ({ x: b.x - ax, z: b.z - az, d: b.d, x2: b.x2, l: b.l, u: b.u })),
      t: P.length ? P.map(([x, z]) => [x - ax, z - az]) : undefined
    }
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
    p(cenaStroje(m.k as Stavba, m.sl));
    if (lepsi) for (let l = 1; l <= stupenTed(m); l++) p(STUPNE[l].cena);
    if (lepsi) for (let n = VOZY.zaklad; n < (m.voz || 0); n++) p(VOZY.cena);
  }
  for (const b of s.b) p(G.yard.cenaPasu({ l: pasTed(b.l) || undefined, u: b.u }));
  if (s.t?.length) p(cenaStroje('potrubi'), s.t.length);
  return [...o].filter(q => q[1]).sort((a, b) => b[1] - a[1]) as N;
}
/** Co se do stroje ze šablony v tomhle kraji zasadí: recepty a který z nich to bude. */
const vysadba = (G: Game, m: MSab, x = 0, z = 0) => {
  const L = G.yard.recs({ k: m.k, x: x + m.x, z: z + m.z, r: m.r });
  return { L, n: receptTady(L, m) };
};
/** Co stavba ze šablony opravdu vezme: vylepšení, jen když je na všechna, a moduly a přestavby, které jsou v zásobách. Podle toho se platí i kreslí. */
export function ucetSablony(
  G: Game,
  s: Sablona
): { c: N; lep: boolean; navic: N; /** co poroste místo toho, na co nejsou sazenice */ misto: string } {
  const drahe = cenaSablony(G, s, true),
    lep = (G as Dv).can(drahe),
    zaklad = cenaSablony(G, s),
    o = new Map<string, number>(lep ? drahe : zaklad),
    zbyva = (i: string) => (G as Dv).count(i) - (o.get(i) || 0),
    vem = (i: string) => (zbyva(i) >= 1 ? !!o.set(i, (o.get(i) || 0) + 1) : false);
  let misto = '';
  for (const m of s.m) {
    const { L, n: r } = vysadba(G, m);
    if (L[r]?.z) {
      if (L[r].z!.every(([i, n]) => zbyva(i) >= n)) for (const [i, n] of L[r].z!) o.set(i, (o.get(i) || 0) + n);
      else misto = it(L[0].out).cs.toLowerCase();
    }
    if (m.pr) for (const p of prestavby({ k: m.k } as Mach)) for (let n = 0; n < (m.pr[p.id] || 0) && vem(p.i); n++);
    let n = maVyz('moduly') ? slotu(m.k, lep ? stupenTed(m) : 0) : 0;
    for (const i of m.mo || []) if (n > 0 && vem(i)) n--;
  }
  const z = new Map(zaklad);
  return {
    c: [...o].sort((a, b) => b[1] - a[1]) as N,
    lep: lep && drahe.some(([i, n]) => n > (z.get(i) || 0)),
    misto,
    navic: [...o].map(([i, n]) => [i, n - (z.get(i) || 0)]).filter(q => (q[1] as number) > 0) as N
  };
}
/** Moduly a přestavby, které stroje v šabloně mají: kdyby byly všechny po ruce, dostane je i kopie. */
export function doplnkySablony(s: Sablona): N {
  const o = new Map<string, number>(),
    p = (i: string, n: number) => n > 0 && o.set(i, (o.get(i) || 0) + n);
  for (const m of s.m) {
    if (m.pr) for (const q of prestavby({ k: m.k } as Mach)) p(q.i, m.pr[q.id] || 0);
    const n = maVyz('moduly') ? slotu(m.k, stupenTed(m)) : 0;
    for (const i of (m.mo || []).slice(0, n)) p(i, 1);
  }
  return [...o] as N;
}
/** Dá novému stroji stupeň a vozíky podle vzoru. Zaplacené už to je, započítá se to stejně jako ruční vylepšení. */
export function jakoVylepseny(G: Game, m: Mach, s: MSab) {
  const l = stupenTed(s),
    voz = m.k === 'vozovna' ? Math.max(0, (s.voz || VOZY.zaklad) - VOZY.zaklad) : 0;
  for (let i = 0; i < l; i++) {
    m.lv = i + 1;
    if (novyStupen(G.yard, m)) {
      stat('vylepseno');
      cvic('mec', 30, 'stupen');
      G.xp(14);
    }
  }
  if (voz) {
    m.voz = VOZY.zaklad + voz;
    stat('voziku', voz);
  }
  m.hp = G.yard.hpMax(m);
}
/** Co ze šablony na tomhle místě opravdu přibude: trubka, která tu už leží, ani rypadlo bez haldy se neplatí. */
export function naMiste(G: Game, s: Sablona, x: number, z: number, pryc?: (x: number, z: number) => boolean): Sablona {
  const Y = G.yard,
    m = s.m.filter(m => !Y.why(m.k as Stavba, x + m.x, z + m.z, m.r, volno(G), pryc)),
    // pod strojem trubka nevede, stejně jako když se staví rukou
    byla = new Set(m.flatMap(m => Y.cells({ ...m, x: x + m.x, z: z + m.z }).map(([a, b]) => b * 1000 + a)));
  return {
    ...s,
    m,
    t: (s.t || []).filter(([a, b]) => {
      const k = (z + b) * 1000 + x + a;
      return !Y.y.tr?.includes(k) && !byla.has(k) && !!byla.add(k);
    })
  };
}
/** Stojí na políčku někdo živý? Tam se stroj postavit nedá, zůstal by uvnitř. */
export const nekdoTu = (G: Game, x: number, z: number): boolean =>
  !!G.units?.some(u => u.st !== 'mrtvy' && u.x === x && u.z === z) || (G.me?.x === x && G.me?.z === z);
const volno = (G: Game) => (x: number, z: number) => !nekdoTu(G, x, z);
const prazdna = (s: Sablona) => !s.m.length && !s.b.length && !s.t?.length;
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
    const w = Y.why(m.k as Stavba, x + m.x, z + m.z, m.r, volno(G), pryc);
    if (w.startsWith('Musí stát') || w.startsWith('Tady není') || w.startsWith('Tady sníh')) bez++;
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
  const bude = naMiste(G, s, x, z, pryc);
  if (!vadi && !prazdna(s) && prazdna(bude)) vadi = bez ? 'Tady z toho nejde postavit nic' : 'Tohle už tu stojí';
  vadi ||= Y.zavre(bude.m.filter(m => STAVBY[m.k as Stavba]!.solid && !ZABRANY.has(m.k)).flatMap(m => Y.cells({ ...m, x: x + m.x, z: z + m.z })));
  return { vadi, bez };
}
/** Stejný výrobek v tomhle kraji; když tu nejde, první recept, který jde. */
export const receptTady = (R: Rec[], m: { rec: number; co?: string }) => {
  const i = m.co ? R.indexOf(podleKlice(R, m.co, m.rec)!) : -1,
    j = i >= 0 || !m.co ? i : R.findIndex(r => (r.out || r.in[0]?.[0]) === m.co!.split('<')[0] || (r.in[0]?.[0] || '') === m.co!.split('<')[1]);
  return j >= 0 ? j : Math.max(0, Math.min(m.co ? 0 : m.rec, R.length - 1));
};
export function postavSablonu(G: Game, s: Sablona, x: number, z: number, tise = false): boolean {
  if (sablonaJde(G, s, x, z).vadi) return false;
  const Y = G.yard,
    nove = naMiste(G, s, x, z),
    M = nove.m,
    drahe = cenaSablony(G, nove, true),
    // vylepšení se zaplatí, jen když je z čeho; jinak stojí nové stroje
    lep = (G as Dv).can(drahe),
    c = lep ? drahe : cenaSablony(G, nove);
  if (!(G as Dv).can(c)) return false;
  (G as Dv).pay(c);
  for (const b of s.b) {
    const l = pasTed(b.l);
    Y.y.b.push({ x: x + b.x, z: z + b.z, d: b.d, its: [], ...(b.x2 && { x2: 1 as const }), ...(l && { l }), ...(b.u && { u: b.u }) });
  }
  // co leželo pod novým strojem, jde do skladu, stejně jako při ruční stavbě
  for (const m of M) for (const [a, b] of Y.cells({ ...m, x: x + m.x, z: z + m.z })) Y.trubkaPryc(a, b);
  for (const [a, b] of nove.t || []) (Y.y.tr ||= []).push((z + b) * 1000 + x + a);
  for (const m of M) {
    const V = vysadba(G, m, x, z),
      L = V.L,
      mo: string[] = [];
    let n = V.n;
    if (L[n]?.z) {
      if ((G as Dv).can(L[n].z!)) (G as Dv).pay(L[n].z!);
      else n = 0;
    }
    const pr = m.pr && vezmiPr(G, { k: m.k } as Mach, m.pr);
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
      hp: Y.hpMax({ k: m.k, pr }),
      sl: m.sl ?? (slevaStroju() ? 1 : 0),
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
      dor: m.dor,
      pr,
      kdy: opisR(m.kdy),
      pt: m.pt,
      ...(m.jen && { jen: m.jen }),
      // krok zpět a stěhování vrací tentýž stroj, ze šablony vzniká nový
      nv: tise ? m.nv : (S.stats.stroje = (S.stats.stroje || 0) + 1),
      lv: (lep && stupenTed(m)) || undefined,
      am: m.k === 'kulomet' ? 0 : undefined
    });
  }
  Y.index();
  G.solids();
  if (tise) return true;
  // co se zaplatilo, to se počítá stejně, jako kdyby se to vylepšilo ručně
  const N = Y.y.m.slice(-M.length || Y.y.m.length),
    lv = N.reduce((a, m) => a + (m.lv || 0), 0),
    mo = novychModulu(
      Y,
      N.reduce((a, m) => a + (m.mo?.length || 0), 0)
    ),
    voz = N.reduce((a, m) => a + (m.k === 'vozovna' ? Math.max(0, (m.voz || VOZY.zaklad) - VOZY.zaklad) : 0), 0);
  if (lv) stat('vylepseno', lv);
  Y.rekord('lep', Y.y.m.filter(q => q.lv).length);
  for (const k of new Set(N.filter(m => m.lv).map(m => m.k)))
    for (let l = 1; l < STUPNE.length; l++) if (Y.rekord('lv' + l + k, Y.y.m.filter(q => q.k === k && (q.lv || 0) >= l).length)) G.xp(14);
  if (mo) stat('modulu', mo);
  if (voz) stat('voziku', voz);
  if (voz && novychVoziku(Y)) G.xp(12);
  stat('sablon');
  G.xp(4 * M.filter(m => Y.rekord(m.k, Y.tally(m.k))).length);
  G.e.shake = Math.max(G.e.shake, 0.4);
  audio.sfx('place');
  G.save();
  return true;
}
