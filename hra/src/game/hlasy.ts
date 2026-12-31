// POZOR, PROZRAZUJE: hlasy za tmy. Kdo se kdy ozve, jak daleko hráč slyší, jak kdo dopadl a co po něm zůstane stát doma.
import type { Hra } from './base';
import type { Konec } from '../world/hlasova';
import { S, HlasS, HlasyS, clamp, dayN, obdobi, pan, stat, storm, sviti, kdeSviti } from '../core/state';
import { hash, rng } from '../core/rng';
import type { Rng } from '../core/rng';
import { CITIES, City, MESTO, dLon } from '../data/cities';
import { STOZAR_KM } from './krajove';
import { misto, kMestu, hlasMista, mistoHlasu, okoli, jeMale, odVlaku } from '../data/mista';
import { VYSTAVISTE } from '../data/moskva';
import { DAR_PODLE, MOSKVA, VEL, VSECHNY, VELKE } from '../data/hlasy';
import type { Druh, StupenMoskvy, Velky } from '../data/hlasy';
import { MALE } from '../data/hlasy-male';
import { jeTam, type Volajici } from './odmeny';
import { MOCNE } from '../data/hlasy-moc';
import { prijelMoc, slozMoc, volaMoc } from './hlas-moc';
import { RECM } from '../data/kraft';
import type { Maly } from '../data/hlasy-male';
import { STANICE, xKraje } from '../data/radio';
import { kmM } from './doprava';
import { domov } from './svet';
import { dnyBezExpresu, dnyTam } from './kudytam';
import { silaTed, skore, slovo, slovoM, zacatek } from './sila';
import type { Slovo } from './sila';
import { objev } from './cestuj';
import { zapis } from './denik';
import { tma } from './nebe';
import { zDaru } from './dary';
import { nutne, pinKde } from './dilna';
import { skladV } from './dvory';
import { mn } from '../core/rod';

/** Kdy se stmívá na poslech: tehdy se na stupnici objevují nové hlasy. */
const VECER = 18 * 60;
/** Dnešní soumrak, ať už byl, nebo teprve bude. */
const soumrak = (t = S.t) => Math.floor(t / 1440) * 1440 + VECER;
/** Nejbližší večer; nejdřív za tři hodiny, ať je chvíli na oddech. */
export function pristiVecer(t = S.t): number {
  const d = soumrak(t);
  return d >= t + 180 ? d : d + 1440;
}
/** První hlas je tu hned, druhý, jakmile se setmí, a daleký až další večer. Moskva volá od první noci. */
export const hl = (): HlasyS =>
  (S.hl ||= { L: [], h: {}, dal: [S.t, Math.max(S.t, soumrak()), soumrak() + 1440], pre: [], dary: [], dosah: 0, mal: [] });

// ——— kdo volá ———
const PRED: Record<string, Maly> = Object.fromEntries([...MALE, ...MOCNE].map(m => [m.id, m])),
  MEM = new Map<string, Velky & { maly?: Maly }>();
/** Malý hlas se skládá z předlohy; id nese všechno, z čeho vznikl, takže je pokaždé stejný. */
function zPredlohy(id: string): (Velky & { maly?: Maly }) | undefined {
  const [, p, s, u, j] = id.split(':'),
    m0 = PRED[p],
    c = misto(u);
  if (!m0 || !c) return;
  const r = rng(+s),
    m = (m0.moc ? slozMoc(m0, j, u, r) : { ...m0, ...(j === '1' ? m0.jinak : {}) }) as Maly;
  return {
    id,
    d: m.d,
    kraj: c.kraj,
    u,
    p: [0, 0],
    cs: m.cs,
    ru: m.ru,
    ic: m.ic,
    neb: m.neb || 0,
    v: r.pick(m.v),
    vez: m.vez,
    t: m.t,
    chce: m.chce,
    kdo: m.kdo == null ? undefined : ['', m.kdo],
    s: m.s,
    o: m.o,
    dar: m.dar,
    zli: m.zli,
    lek: m.lek,
    hra: m.hra,
    maly: m
  };
}
export function vel(id: string): (Velky & { maly?: Maly }) | undefined {
  if (VEL[id]) return VEL[id];
  if (!MEM.has(id)) {
    const v = id.startsWith('m:') ? zPredlohy(id) : undefined;
    if (!v) return;
    MEM.set(id, v);
  }
  const v = MEM.get(id)!,
    po = v.maly?.po;
  // komu měla lampa vydržet do půlnoci, ten po půlnoci mluví potmě
  if (po) {
    const z = poPulnoci(id);
    v.v = z ? po.v : rng(+id.split(':')[2]).pick(v.maly!.v);
    v.t = z ? po.t : v.maly!.t;
    v.s = z ? po.s : v.maly!.s;
  }
  return v;
}
/** Uběhla od prvního zavolání půlnoc? Platí jen pro toho, kdo ještě čeká. */
export function poPulnoci(id: string): boolean {
  const h = S?.hl?.L.find(q => q.id === id);
  return !!h && dayN() > h.od && !S.hl!.h[id];
}
/** Co po hlasu stojí doma: podle toho, jak to s ním hráč vyřešil. */
export function darHlasu(id: string): [string, string] | null {
  const v = vel(id),
    d = DAR_PODLE[id]?.[S.hl?.jak?.[id]?.[0] ?? -1] || v?.dar;
  return d?.[0] ? [d[0], d[1]] : null;
}

// ——— kde je ten, kdo se nezastaví ———
export interface Zastavka {
  m: string;
  /** od kdy do kdy tam stojí (minuty) */ od: number;
  do: number;
}
/** Jízdní řád: kde zrovna stojí a kam pojede dál. Jezdí tam a zpátky. */
export function rad(v: Velky, n = 6, t = S.t): Zastavka[] {
  const T = v.trasa!,
    D = (v.den || 1) * 1440,
    c = Math.max(1, 2 * (T.length - 1)),
    f = (hash(v.id + S.seed) % c) * D + t,
    k = Math.floor(f / D),
    z = t - (f - k * D);
  return [...Array(n).keys()].map(j => {
    const i = (k + j) % c;
    return { m: T[i < T.length ? i : c - i], od: z + j * D, do: z + (j + 1) * D };
  });
}
/** Kde ho hráč dožene nejdřív: město, za kolik dní tam bude a do kdy tam počká. `pozde` = do té doby už přestane volat, takhle se nepotkají. */
export function potkani(v: Velky, kd = dnyTam): Zastavka & { den: number; pozde?: 1 } {
  const L = rad(v, 60),
    K = new Map<string, number>(),
    h = hl().L.find(q => q.id === v.id);
  let nej: (Zastavka & { den: number }) | null = null;
  for (const z of L) {
    if (!K.has(z.m)) K.set(z.m, kd(z.m));
    const cesta = K.get(z.m)! * 1440,
      tam = Math.max(S.t + cesta, z.od);
    if (S.t + cesta > z.do - 180) continue;
    if (!nej || tam < S.t + nej.den * 1440) nej = { ...z, den: (tam - S.t) / 1440 };
    // zastávky jdou po sobě: co začíná později, dřív už být nemůže
    if (z.od > S.t + nej.den * 1440) break;
  }
  const p = nej || { ...L[0], den: kd(L[0].m) },
    pozde = !nej || (!!h && Math.floor(S.t / 1440 + p.den) + 1 > h.do);
  return pozde ? { ...p, pozde: 1 } : p;
}
/** Místo, kam se za hlasem jede právě teď. */
export function cilH(h: HlasS): string {
  const v = vel(h.id);
  return v?.trasa ? h.tu || potkani(v).m : h.m;
}

/** Je ten, kdo volá, právě tady? U vlaku nestačí, že sem jednou dojede, ani že odsud volal poprvé. */
export function jeTu(h: HlasS, id = S.city): boolean {
  const v = vel(h.id);
  return v?.trasa ? h.tu === id || rad(v, 1)[0].m === id : h.m === id;
}

// ——— jak daleko je slyšet ———
export interface Zdroj {
  m: string;
  r: number;
  k: 'ja' | 'doma' | 'mesto' | 'vysilac';
}
const vysilac = () => !!S.moc?.st.some(q => q.id === 'vysilac' && q.hotovo);
/** Odkud všude hráč poslouchá: rádio u sebe, anténa doma, rozsvícená města a opravené vysílače. V noci se vlny odrážejí dál. */
export function zdroje(noc = tma(), bour = storm()): Zdroj[] {
  const H = hl(),
    n = 1 + noc * 0.55,
    dal = zDaru('dosah'),
    o: Zdroj[] = [{ m: S.city, r: (DOSAH + H.dosah) * n * (1 - bour * 0.35), k: 'ja' }];
  // anténa doma poslouchá pořád, i když je hráč pryč
  for (const c of Object.values(S.cities)) {
    const a = c.stations?.vysilacka || 0;
    // přístroj z cest stojí jen před hlavním domovem, osady slyší tak daleko, jak dosáhne jejich vlastní anténa
    const d = c.id === domov() ? dal : 0;
    // stožár na dvoře chytá stejně dobře stanice i volání
    const s = c.krs?.s ? STOZAR_KM : 0;
    if (a || d || s) o.push({ m: c.id, r: (DOSAH + a * 430 + H.dosah + d + s) * n, k: 'doma' });
  }
  for (const m of kdeSviti()) if (m !== S.city) o.push({ m, r: 420 * (1 + noc * 0.3), k: 'mesto' });
  for (const k of H.pre) o.push({ m: mistoHlasu('vys_' + k), r: 850 * (1 + noc * 0.3), k: 'vysilac' });
  return o;
}
/** Kolik kilometrů slyší obyčejné rádio ve dne. */
const DOSAH = 620;
/** Jak čistě je odsud nějaké místo slyšet, 0 až 1. */
export function sig(m: string, Z = zdroje()): number {
  if (vysilac()) return 1;
  let s = 0;
  for (const z of Z) s = Math.max(s, clamp(1.25 - kmM(z.m, m) / z.r, 0, 1));
  return s;
}
/** Past je slyšet podezřele čistě, ať je jakkoliv daleko. */
export function sigH(h: HlasS, Z?: Zdroj[]): number {
  const v = vel(h.id);
  if (!v) return 0;
  // na místě samém není co ladit a ticho je slyšet odevšad
  if (hlasTady()?.v.id === h.id || v.d === 'ticho') return 1;
  const s = sig(v.trasa ? rad(v, 1)[0].m : h.m, Z);
  return v.d === 'past' && s > 0.02 ? Math.max(0.92, s) : Math.max(s, h.nebe ? 0.3 : 0.05);
}
/** Slova, která projdou šumem. Čím blíž nebo čím lepší anténa, tím víc jich je. */
export function slova(id: string, s: number): string {
  const v = vel(id)!,
    k = clamp((s - 0.05) / 0.5, 0, 1);
  if (k >= 1) return v.v;
  const W = v.v.split(' ').map((w, i) => (hash(id + '~' + i) % 100 < k * 100 ? w : '…')),
    o: string[] = [];
  for (const w of W) if (w !== '…' || o[o.length - 1] !== '…') o.push(w);
  return o.join(' ');
}
/** Ví hráč přesně, odkud volá? Slabý hlas ukáže jen směr a písnička se musí zaměřit z víc měst. */
export const presne = (h: HlasS): boolean => {
  const v = vel(h.id);
  if (!v) return false;
  if (h.st === 2 || h.byl || v.d === 'ticho' || hlasTady()?.v.id === h.id) return true;
  return v.d === 'pisnicka' && !v.maly ? kruhPisne(h) === 0 : (h.s || 0) >= 0.35;
};
const KRUH = [260, 160, 80, 35, 0];
/** Poloměr kruhu, ve kterém písnička hraje. Každé další město, ze kterého ji hráč slyšel, ho zmenší. */
export const kruhPisne = (h: HlasS) => (h.byl || h.kde?.includes('!') ? 0 : KRUH[Math.min(4, h.kde?.length || 0)]);
/** Kruh na mapě: kde to asi je. Hledané místo v něm vždycky leží. null = ví se to přesně nebo o tom hráč neví nic. */
export function kruh(h: HlasS): { m: string; r: number; dx: number; dz: number } | null {
  const v = vel(h.id);
  if (!v || h.st === 0 || presne(h)) return null;
  const r = v.d === 'pisnicka' && !v.maly ? kruhPisne(h) : 110 + (1 - clamp((h.s || 0) / 0.35, 0, 1)) * 300,
    a = ((hash(h.id + S.seed) % 360) / 180) * Math.PI,
    q = 0.3 + (hash(h.id + 'q' + S.seed) % 40) / 100;
  return { m: v.trasa ? rad(v, 1)[0].m : h.m, r, dx: Math.cos(a) * r * q, dz: Math.sin(a) * r * q };
}

// ——— co se dá zvládnout ———
export function slovoH(h: HlasS): Slovo {
  const v = vel(h.id);
  return v ? slovoK(v, cilH(h)) : slovoM(h.m);
}
/** Jak těžké je to na místě: volá-li odtud hlas, platí to, co je za ním. */
export const slovoTam = (id: string): Slovo => {
  const h = hl().L.find(q => cilH(q) === id);
  return h ? slovoH(h) : slovoM(id);
};
/** Velké místo za hlasem hlídá jen ten, kdo volá. Kde nikdo zlý být nemá, tam se jde snáz. */
const slovoK = (v: Velky & { maly?: Maly }, m: string): Slovo => slovo(skore(silaTed(m)) + (!v.maly && !v.trasa && v.neb <= 1 ? 1.5 : 0));
/** Kolik dní je to tam. */
export const dnyH = (h: HlasS, kd = dnyTam): number => {
  const v = vel(h.id);
  // kdo na hráče čeká tady, k tomu se nikam nejede
  if (jeTu(h)) return 0;
  return v?.trasa ? potkani(v, kd).den : kd(h.m);
};
/** Kdy tam bude soupeř: záporné = už tam je tolik dní. */
export const souperZa = (h: HlasS) => (h.r == null ? null : (h.r - S.t) / 1440);
/** Jak to se závodem vypadá, když hráč vyrazí hned: rozhoduje, kdo tam doopravdy dojede dřív. */
export function kdoDriv(h: HlasS): 'ja' | 'tesne' | 'oni' | null {
  const r = souperZa(h);
  if (r == null) return null;
  const n = r - (jeTu(h) ? 0 : dnyH(h));
  return n <= 0 ? 'oni' : n < 0.25 ? 'tesne' : 'ja';
}

// ——— kdo se ozve ———
/** Nabídka a past zní stejně, tak se počítají za jeden druh. */
const SKUP: Record<Druh, string> = {
  moc: 'm',
  prosba: 'p',
  nabidka: 'n',
  past: 'n',
  nahravka: 's',
  souper: 'z',
  pisnicka: 'h',
  cisla: 'c',
  ticho: 't',
  cesta: 'j'
};
interface Kand {
  v: Velky;
  m: string;
  dny: number;
  sl: Slovo;
  nov: boolean;
  /** jak dobře ho bude v noci slyšet */ s: number;
}
const navstivene = () => new Set(Object.keys(S.cities).map(id => MESTO[kMestu(id)]?.kraj));
function vaha<T>(r: Rng, L: T[], w: (x: T) => number): T | null {
  if (!L.length) return null;
  const W = L.map(w);
  let k = r() * W.reduce((a, x) => a + x, 0);
  for (let i = 0; i < L.length; i++) if ((k -= W[i]) <= 0) return L[i];
  return L[L.length - 1];
}
/** Velké hlasy, které se teď můžou ozvat, i s tím, jak je to k nim daleko a jestli na to hráč stačí. */
function kandidati(H: HlasyS, kd: typeof dnyTam): Kand[] {
  const druhy = new Set(H.L.map(h => SKUP[vel(h.id)!.d])),
    N = navstivene(),
    Z = zdroje(1, 0),
    o: Kand[] = [];
  for (const v of VSECHNY) {
    // závod, který už jednou běžel, se podruhé nejede
    if (H.h[v.id] || H.zav?.[v.id] != null || H.L.some(h => h.id === v.id) || druhy.has(SKUP[v.d])) continue;
    if (v.obd && !v.obd.includes(obdobi())) continue;
    // umlknout může jen stanice, kterou hráč zná
    if (v.d === 'ticho' && (!S.stanice?.includes(v.kraj) || H.pre.includes(v.kraj))) continue;
    const z = v.trasa ? potkani(v, kd) : null,
      m = z ? z.m : mistoHlasu(v.id);
    if (m === S.city) continue;
    o.push({ v, m, dny: z ? z.den : kd(m), sl: slovoK(v, m), nov: !N.has(misto(m)!.kraj), s: v.d === 'ticho' ? 1 : sig(z ? rad(v, 1)[0].m : m, Z) });
  }
  return o;
}
/** Kolikrát radši se ozve ten, kdo dává věc, která hráči chybí do připnutého receptu. Kdo ji jen slibuje a nemá, tomu to nepomůže. */
function shani(): (w: Volajici) => number {
  const r = S.pin && RECM[S.pin],
    // doma i u sebe: co leží v dílně, pro kterou shání, to mu nechybí
    mam = (i: string) => [...S.inv, ...(skladV(pinKde()) || S.store)].reduce((a, s) => a + (s.i === i ? s.n : 0), 0),
    chce = new Set(
      r
        ? nutne(r)
            .filter(q => mam(q[0]) < q[1])
            .map(q => q[0])
        : []
    );
  return w => (w.vez.some(i => chce.has(i) && jeTam(w, i)) ? 2.4 : 1);
}
/** Malý hlas z některého města kolem: na skok, většinou tam, kde hráč ještě nebyl. */
function maly(H: HlasyS, r: Rng, kd: typeof dnyTam, od = 0, max = 1.3): string | null {
  const tu = kMestu(S.city),
    druhy = new Set(H.L.map(h => SKUP[vel(h.id)!.d])),
    N = navstivene(),
    volno = (id: string) => !H.L.some(h => h.m === id),
    blizko = (L: City[]) => L.map(c => ({ c, dny: kd(c.id) })).sort((a, b) => a.dny - b.dny),
    // vesnice, kolchozy a další místa kolem města, kde hráč je: na Sibiři je to jediné, co je po ruce
    M = blizko(okoli(tu).filter(c => !hlasMista(c.id) && c.id !== VYSTAVISTE && c.id !== S.city && volno(c.id))),
    V = blizko(CITIES.filter(c => c.id !== tu && c.id !== 'moskva' && volno(c.id)));
  let T = [...V, ...M].filter(x => x.dny > od && x.dny <= max);
  if (T.length < 3) T = [...T, ...[...M, ...V].filter(x => !T.includes(x)).slice(0, 5 - T.length)];
  const D = T.slice(0, 60).map(x => ({ ...x, sl: slovoM(x.c.id) })),
    X = D.some(x => x.sl === 'zvladnes') ? D.filter(x => x.sl === 'zvladnes') : D.some(x => x.sl === 'tesne') ? D.filter(x => x.sl === 'tesne') : D,
    // malý hlas volá nejradši odněkud cestou k velkému: kdo jde za ním, je zase o kus blíž
    cile = H.L.filter(h => !vel(h.id)!.maly && !kruh(h)).map(h => [cilH(h), kmM(S.city, cilH(h))] as const),
    cestou = (id: string) => cile.some(([m, km]) => km > 150 && kmM(S.city, id) + kmM(id, m) < km * 1.18),
    ves = dayN() < 9 ? 0.6 : 0.2,
    c = vaha(
      r,
      X,
      x => ((S.cities[x.c.id] ? 1 : 2.6) * (N.has(x.c.kraj) ? 1 : 1.6) * (jeMale(x.c.id) ? ves : 1) * (cestou(x.c.id) ? 4 : 1)) / (0.5 + x.dny)
    );
  if (!c) return null;
  const pes = !!S.zver?.includes('pes'),
    kocka = !!S.zver?.includes('kocka'),
    P = (hned: boolean) =>
      MALE.filter(
        m =>
          !druhy.has(SKUP[m.d]) &&
          !H.mal.slice(hned ? 0 : -3).includes(m.id) &&
          !(m.jednou && S.stats['hlm:' + m.id]) &&
          (!m.kr || m.kr.includes(c.c.kraj)) &&
          (!m.obd || m.obd.includes(obdobi())) &&
          !(m.id === 'mlade' && pes && kocka)
      ),
    chci = shani(),
    m = vaha(r, P(true).length ? P(true) : P(false), x => (x.w ?? 1) * chci(x));
  if (!m) return null;
  // kdo má psa, tomu nabídnou kotě
  const j = m.id === 'mlade' && (pes || kocka) ? pes : !!m.jinak && r.ch(0.27);
  return `m:${m.id}:${r.int(1, 999999)}:${c.c.id}:${j ? 1 : 0}`;
}
/** Vybere hlas na jedno ze tří míst: blízký, na který hráč stačí, troufalý a daleký. Stejná hra ve stejný den vybere pokaždé stejně. */
export function vyberHlas(sl: 0 | 1 | 2): string | null {
  const H = hl(),
    kd = dnyBezExpresu,
    r = rng(hash(S.seed + '/hlas/' + sl + '/' + dayN() + '/' + Object.keys(H.h).length + '/' + H.mal.length)),
    K = kandidati(H, kd),
    // kde už hráč hodně hlasů našel, odtud volá čím dál míň lidí a víc jich volá zdaleka
    tady = (x: Kand) => VELKE.filter(v => v.kraj === x.v.kraj && H.h[v.id]).length,
    chci = shani(),
    nov = (x: Kand) => (x.nov ? 2.2 : 1 / (1 + 0.35 * tady(x))) * chci(x.v);
  // otevřela se trať k sousedům: odtamtud se ozve někdo, ať je za čím jet
  if (H.zve && sl) {
    const Z = K.filter(x => x.v.kraj === H.zve && !['ticho', 'cesta'].includes(x.v.d)).sort(
      (a, b) => +(a.sl === 'jestene') - +(b.sl === 'jestene') || a.dny - b.dny
    )[0];
    delete H.zve;
    if (Z) return Z.v.id;
  }
  if (sl === 0) {
    // úplně první hlas je z rodného kraje a je to k němu kousek
    const prvni = VEL[MESTO[zacatek()].kraj + '0'];
    if (prvni && !stat0('hlasu') && !H.mal.length && !H.h[prvni.id] && kmM(S.city, mistoHlasu(prvni.id)) < 160) return prvni.id;
    // asi třetina blízkých hlasů otevírá něco, čím hráč ve Svazu roste: město, světlo, budovu nebo pána kraje
    const mocny = r.ch(0.33) && volaMoc(r, kd, sl);
    if (mocny) return mocny;
    const B = K.filter(x => x.sl === 'zvladnes' && x.dny <= 1.6 && x.s >= 0.35 && !['ticho', 'cesta'].includes(x.v.d));
    if (B.length && r.ch(0.55)) return vaha(r, B, x => nov(x) / (0.4 + x.dny))!.v.id;
    // kdo tenhle kraj už prochodil, toho volají odjinud: soused, a ne pořád stejný dvůr
    const kr = misto(S.city)!.kraj,
      znam = Object.values(S.cities).filter(c => c.kraj === kr).length;
    return (znam > 9 ? maly(H, r, kd, 0.6, 3.2) : maly(H, r, kd)) || B[0]?.v.id || null;
  }
  if (sl === 1) {
    const mocny = r.ch(0.24) && volaMoc(r, kd, sl);
    if (mocny) return mocny;
    const B = K.filter(x => x.dny <= 4.5 && x.s >= 0.38 && x.v.d !== 'ticho'),
      T = B.filter(x => x.sl === 'tesne'),
      Z = B.filter(x => x.sl === 'zvladnes' && x.dny > 0.5),
      L = T.length || Z.length ? [...T, ...Z] : B.filter(x => x.dny <= 2.5);
    return (vaha(r, L, x => (nov(x) * (x.sl === 'tesne' ? 1 : 0.4)) / (1 + x.dny / 2)) || { v: { id: maly(H, r, kd, 0.5, 2.6) } }).v.id;
  }
  const DAL = new Set<Druh>(['pisnicka', 'cisla', 'cesta', 'ticho', 'nahravka']),
    blizko = K.filter(x => x.dny <= 9 && x.dny > 0.6 && x.s > 0.06),
    // když už kolem nikdo velký nevolá, donese noc hlas od nejbližšího z těch, co jsou půl Svazu daleko
    F = blizko.length
      ? blizko
      : K.filter(x => x.dny > 0.6 && !x.v.trasa)
          .sort((a, b) => a.dny - b.dny)
          .slice(0, 5),
    L = F.some(x => DAL.has(x.v.d)) ? F.filter(x => DAL.has(x.v.d)) : F;
  return (
    vaha(r, L, x => (nov(x) * nov(x) * (x.sl === 'jestene' ? 0.35 : 1) * (x.v.d === 'ticho' ? 1.6 : 1)) / (1 + x.dny / 4)) || {
      v: { id: maly(H, r, kd, 0.8, 4) }
    }
  ).v.id;
}
const stat0 = (k: string) => S.stats[k] || 0;
const POSUN = [2.4, -2.6, 3.9];
/** Místo na stupnici: vedle stanice kraje, odkud volá, a ne přes jiný hlas. */
function naStupnici(H: HlasyS, v: Velky, sl: number): number {
  // stanice, která zmlkla, má na stupnici díru přesně tam, kde hrávala
  if (v.d === 'ticho') return xKraje(v.kraj);
  const X = xKraje(v.kraj),
    S0 = Object.values(STANICE).map(s => s.x);
  // když je u stanice kraje plno, hledá se dál a dál od ní: dva hlasy na jednom místě by nešly rozeznat
  const D = [POSUN[sl], -POSUN[sl], 1.7, -1.7, 4.4, -4.4, ...[...Array(200).keys()].map(i => (i % 2 ? -1 : 1) * (1.5 + (i >> 1)))];
  for (const [od, st] of [
    [1.6, 1.4],
    [1, 1]
  ])
    for (const d of D) {
      const x = clamp(X + d, 1.5, 98.5);
      if (!H.L.some(h => h.id !== v.id && Math.abs(h.x - x) < od) && !S0.some(s => Math.abs(s - x) < st)) return x;
    }
  return clamp(X + POSUN[sl], 1.5, 98.5);
}
/** Starší hra uměla posadit dva hlasy na totéž místo stupnice: ten druhý pak nešel naladit. */
export function srovnejHlasy() {
  const H = hl();
  H.L.forEach((h, i) => {
    const v = vel(h.id);
    if (v && v.d !== 'ticho' && H.L.some((q, j) => q !== h && Math.abs(q.x - h.x) < 1 && (j < i || vel(q.id)?.d === 'ticho')))
      h.x = naStupnici(H, v, h.sl);
  });
  // kdo volal o pomoc ještě ve starší verzi, tomu tady jeho starost zůstala
  prijelMoc();
}
/** Číslo ke dveřím: pořád stejné, i když ho hráč nikdy neslyšel. */
export const kodHlasu = (id: string) => [0, 1, 2].map(i => 1 + (hash(id + '#' + i + S.seed) % 9)).join('');
/** Ozve se nový hlas. */
export function pridejHlas(sl: 0 | 1 | 2, id = vyberHlas(sl)): HlasS | null {
  const H = hl(),
    v = id && vel(id);
  if (!v) {
    H.dal[sl] = pristiVecer(S.t + 1440);
    return null;
  }
  const m = v.trasa ? rad(v, 1)[0].m : v.maly ? v.u : mistoHlasu(v.id),
    dny = v.trasa ? potkani(v, dnyBezExpresu).den : dnyBezExpresu(m),
    d = dayN(),
    daleko = !v.maly && dny > 9,
    h: HlasS = { id: v.id, m, x: naStupnici(H, v, sl), od: d, do: d + clamp(Math.ceil(dny * 1.8 + 5), 7, daleko ? 45 : 15), st: 0, sl };
  if (daleko) h.nebe = 1;
  if (v.d === 'cisla') {
    h.kod = kodHlasu(v.id);
    h.vi = '???';
  }
  if (v.d === 'souper') h.r = Math.round(S.t + Math.max(2.6, 1.6 * dny + 1.2) * 1440);
  if (v.maly) {
    H.mal = [...H.mal, v.maly.id].slice(-9);
    stat('hlm:' + v.maly.id);
  }
  if (v.d === 'ticho') H.nem = [...new Set([...(H.nem || []), v.kraj])];
  H.L.push(h);
  return h;
}
/** Doplní prázdná místa na stupnici, když už je jejich čas. Vrátí, co je nového. */
export function vecerHlasu(): HlasS[] {
  dockaliSe();
  const H = hl(),
    o: HlasS[] = [];
  for (const sl of [0, 1, 2] as const) {
    if (S.t < H.dal[sl] || H.L.some(h => h.sl === sl)) continue;
    const h = pridejHlas(sl);
    if (h) o.push(h);
  }
  return o;
}
/** Závod o velké místo běží dál, i když už o něm nikdo nemluví. Jen ten, o kterém hráč ví. */
export function bezi(h: HlasS) {
  if (h.r != null && !vel(h.id)?.maly) (hl().zav ||= {})[h.id] = h.r;
}
/** Kdy na místo dorazí soupeř. Ať se o něm ještě mluví, nebo ne. */
export const zavod = (id: string, h?: HlasS): number | undefined => h?.r ?? S.hl?.zav?.[id];
/** Volá kvůli něčemu, co už je hotové: město svítí, kraj je bez pána. */
export function uzHotovo(v?: (Velky & { maly?: Maly }) | null): boolean {
  const k = v?.maly?.moc;
  return k === 'svetlo' ? sviti(v!.u) : k === 'pan' ? !!pan(MESTO[v!.u]?.kraj) : false;
}
/** Kdo se dočkal, volat přestane. Ke komu hráč zrovna přišel, ten mu to řekne sám. */
function dockaliSe() {
  for (const h of [...(S.hl?.L || [])]) {
    const v = vel(h.id);
    if (!uzHotovo(v) || jeTu(h)) continue;
    zmlkne(h);
    if (h.st) zapis('radio', `${misto(v!.u)!.cs}: „${v!.maly!.moc === 'svetlo' ? 'Už svítíme.' : 'Už je klid.'} Děkujeme.“`);
  }
}
/** Hlas zmlkl. Místo, odkud volal, na mapě zůstane. */
function zmlkne(h: HlasS) {
  const H = hl();
  if (h.st) bezi(h);
  H.L = H.L.filter(x => x !== h);
  H.dal[h.sl] = pristiVecer();
}
/** Než hráč dojel, lhůta uběhla: na místě už nikdo nečeká. Volá se ještě před příjezdem, dokud na něj nikdo nekouká. */
export function zmlkliCestou() {
  dockaliSe();
  for (const h of [...(S.hl?.L || [])]) if (h.do < dayN()) zmlkne(h);
}
/** Nový den: kdo dlouho volal, zmlkne, a kdo závodil, možná už dorazil. */
export function denHlasu(N: string[]) {
  dockaliSe();
  const H = hl(),
    d = dayN();
  for (const h of [...H.L]) {
    const v = vel(h.id);
    if (!v) {
      zmlkne(h);
      continue;
    }
    if (h.r != null && h.r <= S.t && h.r > S.t - 1440 && h.st && S.city !== h.m) N.push(`${v.rival || 'Někdo jiný'} tam už je. ${v.cs}`);
    // k tomu, u koho hráč zrovna stojí, se nemlčí
    if (h.do < d && !jeTu(h)) zmlkne(h);
  }
}

// ——— poslech ———
/** Hráč chytil hlas na stupnici. Vrátí, co se tím změnilo. */
export function slys(G: Hra, h: HlasS): { s: number; prvni: boolean; mapa: boolean } {
  const v = vel(h.id)!,
    s = sigH(h),
    prvni = !h.st,
    znal = presne(h);
  if (prvni) {
    h.st = 1;
    stat('hlasySlys');
    G.xp(8);
  }
  h.s = Math.max(h.s || 0, s);
  if (v.d === 'pisnicka' && !v.maly) {
    const tu = kMestu(S.city),
      K = (h.kde ||= []);
    if (!K.includes(tu)) {
      K.push(tu);
      // dobrá anténa zaměří víc na jedno poslouchání
      if ((S.cities[S.city]?.stations?.vysilacka || 0) >= 2) K.push('a' + K.length);
    }
    if (kmM(S.city, h.m) < 75 && !K.includes('!')) K.push('!');
  }
  if (h.kod) {
    const V = [...(h.vi || '???')];
    for (let i = 0; i < 3; i++) if (V[i] === '?' && 0.25 + (hash(h.id + 'k' + i) % 40) / 100 < s) V[i] = h.kod[i];
    h.vi = V.join('');
  }
  let mapa = false;
  if (presne(h)) {
    mapa = !znal || prvni;
    if (!v.trasa && !v.maly) objev(h.m);
  }
  return { s, prvni, mapa };
}
/** Hlas Moskvy. Každou noc jiná věta a nikdy nespěchá. */
/** Čím vším si hráč u Moskvy řekl o jinou větu, od nejstaršího po nejnovější. */
function stupneMoskvy(): StupenMoskvy[] {
  const sviti = kdeSviti().filter(m => kMestu(m) !== 'moskva').length,
    maj = Object.keys(S.mos?.maj || {}).length;
  return (
    [
      ['zacatek', true],
      ['pomohl', Object.values(hl().h).includes(1)],
      ['svetlo', sviti > 0],
      ['svetla', sviti > 3],
      ['mluvil', !!S.vys?.n],
      ['byl', !!S.mos],
      ['majak', maj > 0],
      ['vez', !!S.mos?.byl.ostankino],
      ['sedm', maj > 6]
    ] as [StupenMoskvy, boolean][]
  )
    .filter(q => q[1])
    .map(q => q[0]);
}
/** Na které straně od Moskvy se rozsvítilo naposledy. */
function kdeSvitlo(): string {
  const m =
      MESTO[
        kdeSviti()
          .filter(m => kMestu(m) !== 'moskva')
          .sort((a, b) => Math.abs(S.svit![b]) - Math.abs(S.svit![a]))[0]
      ],
    M = MESTO.moskva;
  if (!m) return 'Daleko';
  const s = m.lat - M.lat,
    v = dLon(M.lon, m.lon) * 0.56;
  return Math.abs(v) > Math.abs(s) ? (v > 0 ? 'Na východě' : 'Na západě') : s > 0 ? 'Na severu' : 'Na jihu';
}
/** Hráč naladil Moskvu: co hraje dnes. Nová věta zazní hned, jak na ni má nárok; jindy se střídají ty poslední. */
export function slysMoskvu(): string {
  const H = hl(),
    L = stupneMoskvy(),
    ted = L[L.length - 1],
    V = L.slice(-2).flatMap(k => MOSKVA.v[k]);
  H.mos = (H.mos || 0) + 1;
  const t = H.mosS === ted ? V[dayN() % V.length] : MOSKVA.v[ted][0];
  H.mosS = ted;
  return t
    .replace('{s}', kdeSvitlo())
    .replace('{n}', mn(kdeSviti().length, 'světlo', 'světla', 'světel'))
    .replace('{m}', String(Object.keys(S.mos?.maj || {}).length));
}
/** Co se o ní ví. */
export const oMoskve = () => (S.mos ? MOSKVA.znas : MOSKVA.t);
/** Kolik hlasů ještě nikdo neposlouchal. */
export const noveHlasy = () => hl().L.filter(h => !h.st).length;

// ——— na místě ———
/** Hlas, který volá právě odsud. Velká místa fungují, i když o nich hráč z rádia nic neví. */
export function hlasTady(id = S.city): { v: Velky & { maly?: Maly }; h?: HlasS } | null {
  const H = S.hl;
  if (!H) return null;
  const b = hlasMista(id);
  if (b) return H.h[b] || !VEL[b] ? null : { v: VEL[b], h: H.L.find(h => h.id === b) };
  for (const h of H.L) {
    const v = vel(h.id);
    if (!v) continue;
    if (v.maly ? v.u === id : v.trasa && (h.tu === id || rad(v, 1)[0].m === id)) return { v, h };
  }
  return null;
}
/** Co ve městě kvůli hlasu stojí navíc: buď ten, kdo volá, nebo ten, u koho hráč právě byl. */
export function kulisa(id = S?.city): (Velky & { maly?: Maly }) | null {
  // na titulní obrazovce ještě žádná hra není
  const H = S?.hl;
  if (!H || hlasMista(id)) return null;
  // kdo tu ještě čeká, má přednost před tím, s kým je domluveno
  return hlasTady(id)?.v || (H.po?.m === id && vel(H.po.id)) || null;
}
/** Podle čeho se pozná, že se město má postavit znovu: přijel cirkus, nebo naopak odjel. */
/** Bydlí na místě za hlasem někdo, kdo tam svítí doopravdy? Léčka svítí taky, ale nikdo tam není. */
export function uHlasuZiji(id: string): boolean {
  const v = VEL[hlasMista(id) || ''];
  if (!v) return false;
  const h = S.hl?.h[v.id];
  return h ? h === 1 && v.d !== 'ticho' : v.d === 'prosba' || v.d === 'nabidka' || v.d === 'pisnicka';
}
export const klicHlasu = (id: string) =>
  (kulisa(id)?.id || '') + (kulisa(id)?.maly?.po && poPulnoci(kulisa(id)!.id) ? '/tma' : '') || (S?.hl?.h[hlasMista(id) || ''] ? 'po' : '');
/** Příjezd do města: kdo tu zrovna stojí, ten na hráče počká, dokud sám neodjede. */
export function prijelH() {
  for (const h of S.hl?.L || []) {
    const v = vel(h.id);
    if (v?.trasa) h.tu = rad(v, 1)[0].m === S.city ? S.city : undefined;
    // kde volající bydlí, to se po návštěvě nezapomene; kdo jezdí, ten už bude příště jinde
    else if (v && jeTu(h)) h.byl = 1;
  }
  prijelMoc();
}
/** O oheň, který hráč rozdělal, se po jeho odjezdu nikdo nestará. */
export const dohorelo = (id = S.city) => void delete S.cities[odVlaku(id)]?.roz;
/** Odjezd: co zůstalo stát jen kvůli hráči, je pryč. */
export function odjelH() {
  dohorelo();
  const H = S.hl;
  if (!H) return;
  delete H.po;
  for (const h of H.L) delete h.tu;
}
/** Dopadlo to s ním špatně? U malého hlasu se to ví, dokud hráč neodejde. */
export const zleS = (id: string) => S?.hl?.h[id] === 2 || (S?.hl?.po?.id === id && !!S.hl.po.zle);
/** Jak skončil hlas, který patří k tomuhle místu: podle toho se postaví. */
export function konecU(misto: string): Konec | undefined {
  const id = hlasMista(misto) || '',
    h = S?.hl?.h[id];
  if (!h) return;
  const [v, ok] = S.hl!.jak?.[id] || [-1, 1];
  return { zle: h === 2, v, ok: !!ok, ...(S.hl!.dary.some(d => d.id === id) && { dar: darHlasu(id)?.[0] }) };
}
/** Která volba to byla: pozná se podle věty, kterou skončila. */
export function volbaZ(id: string, t: string): [number, 0 | 1] | undefined {
  const O = vel(id)?.o || [];
  for (const [i, o] of O.entries()) {
    if (o.ok?.t === t) return [i, 1];
    if (o.no?.t === t) return [i, 0];
  }
}
/** Hlas je vyřešený. `jak`: 1 = dopadl dobře a něco z něj zůstane doma, 2 = je po něm. */
export function uzavri(G: Hra, id: string, jak: 1 | 2, vol?: [number, 0 | 1], bezDaru?: boolean) {
  const H = hl(),
    v = vel(id),
    h = H.L.find(x => x.id === id);
  if (!v || H.h[id] || H.po?.id === id) return;
  if (!v.maly) {
    H.h[id] = jak;
    if (vol) (H.jak ||= {})[id] = vol;
  }
  if (H.zav) delete H.zav[id];
  // potíž města jde vyřešit i na dálku; pak tu po nikom nic nezůstane
  if (v.trasa || (v.maly && (!v.maly.moc || v.u === S.city))) H.po = { id, m: S.city, ...(jak === 2 && { zle: 1 as const }) };
  if (h) {
    H.L = H.L.filter(x => x !== h);
    // drobná volání z okolí časem řídnou, ať je slyšet ta velká
    H.dal[h.sl] = pristiVecer(S.t + (v.maly && dayN() > 8 ? 1440 * (1 + (hash(id) % 2)) : 0));
  }
  stat('hlasu');
  if (v.d !== 'cesta' && !v.maly) stat('hlasuV');
  zapis(v.ic, v.maly ? `${v.cs}, ${misto(v.u)!.cs}` : v.cs);
  if (v.d === 'ticho') {
    H.nem = H.nem?.filter(k => k !== v.kraj);
    if (jak === 1 && !H.pre.includes(v.kraj)) H.pre.push(v.kraj);
  }
  // co je jen slíbené, za to se děkuje, až se to stane
  if (jak === 1 && !bezDaru && v.dar[0] && v.dar[1] && !v.maly?.moc) H.dary.push({ id });
}
export { MOSKVA };
export type { Velky, Maly, Druh };
