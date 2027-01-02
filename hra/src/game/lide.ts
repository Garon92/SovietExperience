// Lidé: kdo to je, co si o hráči myslí a jak se zachová. povaha + město + pověst + poslední zážitek + kostka.
import { recNaDojem } from './dojem';
import { oken, rozsviceno } from './obyvatele';
import { rng, Rng, R, clamp, hash } from '../core/rng';
import { S, St, Clovek, Crew, mk, add, mod, has, cityS, it, dayN, stranka, um, povol, krajS, maJm } from '../core/state';
import { LOOT } from '../data/items';
import { DOVN, Dov, POV } from '../data/postava';
import { RYS, RYSY, PRANI, TAJ, PRN, TJ, CO_CHCE, LEKY_CHCE, PRACE, MLADI, PAMET, ODP, Sklon, Rys } from '../data/lide';
import { jmeno } from '../data/jmena';
import { tvarKraje, tvarLidi } from '../render/portret/lide';
import { CITIES, MESTO } from '../data/cities';
import { ohni, mn } from '../core/rod';
import type { Npc } from './people';
import { misto, obecM, odVlaku } from '../data/mista';
import { povidaSe } from './smery';
import { DRIVE, DRIVE_MLADY, DRIVE_RYS, TA_NOC, TA_NOC_MLADY, TA_NOC_RYS, TA_NOC_STARY, NALADY } from '../data/minulost';
import { OSUD } from '../data/osudy';
/** {muž|žena} podle mluvčího, [muž|žena] a {o} podle hráče. */
export const veta = (t: string, f: boolean, co = '') =>
  ohni(t)
    .replace(/\{co\}/g, co)
    .replace(/\{o\}/g, S?.zena ? 'a' : '')
    .replace(/\{ý\}/g, S?.zena ? 'á' : 'ý')
    .replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, a, b) => (f ? b : a))
    .replace(/\[([^\]|]*)\|([^\]|]*)\]/g, (_, a, b) => (S?.zena ? b : a));
export const rekni = (k: string, f: boolean) => veta(R.pick(ODP[k] || ['…']), f);
/** Kolik let má která tvář. Hladká tvář je do čtyřiceti, vrásky přijdou až pak. */
const VEK = [
  [17, 25],
  [26, 39],
  [43, 60],
  [62, 79]
];
/** Do které ze čtyř skupin věk patří: 0 mladý až 3 starý. */
export const vekSk = (v: number) => (v < 26 ? 0 : v < 42 ? 1 : v < 61 ? 2 : 3);
/** Věk, jak ho řekne ten, kdo člověka jen vidí: „kolem třiceti“, „něco přes čtyřicet“. */
export function odOka(vek: number): string {
  if (vek < 20) return 'sotva dvacet';
  const z = vek % 10,
    d = Math.floor(vek / 10) - 2;
  return z > 2 && z < 8
    ? 'něco přes ' + ['dvacet', 'třicet', 'čtyřicet', 'padesát', 'šedesát', 'sedmdesát', 'osmdesát'][d]
    : 'kolem ' + ['dvaceti', 'třiceti', 'čtyřiceti', 'padesáti', 'šedesáti', 'sedmdesáti', 'osmdesáti'][z > 7 ? d + 1 : d];
}
/** Příjmení bez mužské a ženské koncovky, ať se pozná rodina. */
const kmen = (n = '') => (n.trim().split(' ').pop() || '').toLowerCase().replace(/(ová|aja|a|ij|yj)$/, '');
/** Jméno, které hráč ještě nepotkal; ani jmenovec to není. */
function noveJmeno(id: string, kraj: string, f: boolean, r: Rng): string {
  let n = jmeno(kraj, f, r);
  const zna = new Set(
      Object.values(S?.lide || {})
        .filter(c => c.id !== id)
        .map(c => c.name)
    ),
    q = rng(hash('jm' + id)),
    ja = kmen(S?.name);
  for (let i = 0; i < 16 && (zna.has(n) || (ja && kmen(n) === ja)); i++) n = jmeno(kraj, f, q);
  return n;
}
/** Vylosuje člověka: tvář, jméno podle kraje, dvě až tři povahy, přání a každému čtvrtému tajemství. */
export function novyClovek(id: string, r: Rng, kraj: string, o: { obchod?: boolean; tvar?: number } = {}): Clovek {
  const por = o.tvar ?? tvarKraje(kraj, r),
    t = tvarLidi(por),
    f = !!t.zena,
    [a, b] = VEK[t.vek || 0],
    rysy: string[] = [],
    n = r.ch(0.45) ? 3 : 2;
  while (rysy.length < n) {
    const q =
      o.obchod && !rysy.length ? r.pick(['lakomy', 'poctivy', 'vypocitavy', 'upovidany', 'lhar', 'sberatel', 'hodny', 'podezrivy']) : r.pick(RYSY).id;
    if (rysy.includes(q) || rysy.some(x => RYS[x].ne?.includes(q) || RYS[q].ne?.includes(x))) continue;
    rysy.push(q);
  }
  const p = r.pick(PRACE),
    dov: Partial<Record<Dov, number>> = { [p[2]]: r.int(22, 46) };
  for (const x of rysy) for (const [d, k] of Object.entries(RYS[x].um || {})) dov[d as Dov] = (dov[d as Dov] || r.int(4, 14)) + k!;
  const c: Clovek = {
    id,
    name: noveJmeno(id, kraj, f, r),
    f,
    por: 'l' + por,
    vek: r.int(a, b),
    kraj,
    rysy,
    zn: [],
    pam: [],
    vz: 0,
    mesto: S?.city || '',
    lvl: r.int(1, 3),
    dov
  };
  (c as any).pr = PRACE.indexOf(p);
  if (r.ch(o.obchod ? 0.12 : 0.62)) dejPrani(c, r);
  if (r.ch(0.26)) c.taj = r.pick(TAJ.filter(t => t.id !== 'skryse' && tajSedi(t.id, c.vek))).id;
  if (r.ch(0.34)) c.fr = r.w({ odbory: 24, armada: 14, koop: 20, verici: 16, vedci: 12, vor: 14 });
  return c;
}
/**
 * O kom příběh řekl, že něco umí, ten to doopravdy umí nejlíp ze všeho a tak se i představí. Jméno, povaha a ostatní zůstanou, jak se vylosovaly.
 * Kdo už řemeslo má, tomu se nic nemění.
 */
export function vyucen(c: Clovek, d: Dov, cs: string): Clovek {
  if (c.rem) return c;
  c.rem = cs;
  (c as any).pr = PRACE.findIndex(p => p[2] === d);
  const jine = Object.entries(c.dov).filter(([k]) => k !== d),
    nej = Math.max(0, ...jine.map(x => x[1]!));
  c.dov[d] = Math.max(c.dov[d] || 0, nej + 6, 30 + (hash(c.id + 'rem') % 17));
  return c;
}
/** Má město, kde hráč je, vůbec byty? Nastaví to hra, když město postaví. */
export const mestoMa = { byty: true };
/** Bydlí tu hráč? Od chvíle, kdy si tu rozsvítí první okno, a ne až po načtení. */
const bydliTu = () => !S || !cityS() || cityS().base.b >= 0;
/** Přání, na která jsou potřeba byty nebo hráčův domov. V osadě o třech chalupách by nešla splnit. */
export const nesplnitelne = (id?: string) =>
  (!mestoMa.byty && ['vzkaz', 'najit', 'svetlo', 'klid'].includes(id || '')) || (id === 'svetlo' && !bydliTu());
/** Města kraje kromě toho, kde hráč zrovna je (nebo kromě `krome`). Moskva je v kraji sama: odtud se chce kamkoliv. */
const jinam = (kraj: string, krome = S?.city) => {
  const tu = krome?.split(/[~#]/)[0],
    L = CITIES.filter(m => m.kraj === kraj && m.id !== tu);
  return L.length ? L : CITIES.filter(m => m.id !== tu);
};
/** Kam by člověk chtěl domů. Pokaždé stejně: hráč to musí vědět dřív, než to slíbí. Kdo jede s ním, tomu rodina cestou neodejde jinam. */
export const kamDomu = (c: Clovek) => {
  const L = jinam(c.kraj, c.tajm);
  return L[hash(c.id + 'domu') % L.length].id;
};
export function dejPrani(c: Clovek, r: Rng) {
  const W: Record<string, number> = {
    vec: 26,
    domu: 8,
    pomsta: 8,
    lek: 10,
    prace: 12,
    vzkaz: 9,
    najit: 9,
    svetlo: 6,
    spolecnost: 10,
    dluh: 8,
    hrob: 6,
    klid: 5
  };
  for (const k in W) if (nesplnitelne(k)) W[k] = 0;
  const id = r.w(W);
  c.prani = id;
  c.pn =
    id === 'vec'
      ? r.pick(CO_CHCE)
      : id === 'lek'
        ? r.pick(LEKY_CHCE)
        : id === 'domu'
          ? r.pick(jinam(c.kraj)).id
          : id === 'svetlo'
            ? String(Math.max(3, (S && cityS() ? rozsviceno(cityS()) || 1 : 1) + r.int(2, 4)))
            : id === 'dluh'
              ? String(r.int(3, 9) * 5)
              : id === 'pomsta'
                ? '2'
                : '';
}
/** Co člověk chce, jeho slovy. */
export function praniRec(c: Clovek): string {
  const p = PRN[c.prani || ''];
  if (!p) return '';
  const t = p.rec[hash(c.id) % p.rec.length].replace('{dite}', c.vek < 27 ? 'Bráška' : c.vek < 58 ? 'Dcera' : 'Vnučka'),
    co =
      c.prani === 'vec' || c.prani === 'lek'
        ? it(c.pn!).cs.toLowerCase()
        : c.prani === 'domu'
          ? MESTO[c.pn!]?.cs || ''
          : c.prani === 'prace'
            ? 'dělat jako ' + (c.rem || PRACE[(c as any).pr || 0][c.f ? 1 : 0])
            : c.pn || '';
  return veta(t, c.f, co);
}
export const praniJak = (c: Clovek) => {
  if (!c.prani) return '';
  if (c.prani === 'svetlo') return `Rozsviť ${mn(+c.pn!, 'okno', 'okna', 'oken')}.`;
  if (c.prani === 'domu') return veta(`Vezmi {ho|ji} s sebou do města ${misto(c.pn!)?.cs || '?'}.`, c.f);
  return veta(PRN[c.prani].jak, c.f) + (c.prani === 'vec' || c.prani === 'lek' ? ` (${it(c.pn!).cs})` : '');
};
export const rysJm = (id: string, f: boolean) => RYS[id].cs[f ? 1 : 0];
/** Co dělá: mladí se teprve učí, staří už to mají za sebou. */
export const prace = (c: Clovek) => {
  const p = (c as any).pr || 0,
    j = c.f ? 1 : 0;
  if (c.rem) return c.rem;
  return c.vek < 21 ? MLADI[p][j] : c.vek > 61 ? 'dřív ' + PRACE[p][j] : PRACE[p][j];
};
/** Vybere z vět vždycky stejnou: člověk si svoji minulost nevymýšlí pokaždé znovu. */
const stala = (L: string[], c: Clovek, k: string) => L[hash(c.id + c.name + k) % L.length];
/** Jak to o sobě řekne: podle toho, co dělal, a jaký je. */
export function praceRec(c: Clovek): string {
  const p = (c as any).pr || 0,
    j = c.f ? 1 : 0,
    co = c.rem || (c.vek < 21 ? MLADI[p][j] : PRACE[p][j]),
    d = DRIVE[p],
    rys = c.rysy.find(x => DRIVE_RYS[x]),
    t =
      rys && hash(c.id + 'rysem') % 100 < 38
        ? stala(DRIVE_RYS[rys], c, 'rys')
        : c.vek < 21
          ? stala(DRIVE_MLADY, c, 'ml')
          : stala([...d.o, ...((c.f ? d.z : d.m) || [])], c, 'dr');
  return t.replace('{co}', co).replace('{Co}', co[0].toUpperCase() + co.slice(1));
}
/** Kde ho zastihla ta noc. */
export function nocRec(c: Clovek): string {
  const rys = c.rysy.find(x => TA_NOC_RYS[x]),
    h = hash(c.id + 'noc') % 100;
  return rys && h < 45
    ? stala(TA_NOC_RYS[rys], c, 'r')
    : stala(c.vek < 21 && h < 80 ? TA_NOC_MLADY : c.vek > 61 && h < 70 ? TA_NOC_STARY : TA_NOC, c, 'n');
}
/** Jakou má dneska náladu. Drží celý den a zítra je jiná; většinou žádná zvláštní. */
export function nalada(c: Clovek): string {
  if (!S || c.nem) return '';
  const h = hash(c.id + '/nalada/' + dayN());
  if (h % 100 > 41) return '';
  const w: [string, number][] = [
      ['hlad', 20 + clamp((cityS().danger - 1) * 5, 0, 25)],
      ['smutek', 20 + (maRys(c, 'cernovidec') ? 20 : 0)],
      ['radost', 24 + (maRys(c, 'vtipalek') || maRys(c, 'prostoduchy') ? 20 : 0)],
      ['strach', maRys(c, 'hrdina') ? 0 : 16 + (maRys(c, 'zbabely') ? 24 : 0)],
      ['spech', maRys(c, 'liny') ? 0 : 14 + (maRys(c, 'pracovity') ? 16 : 0)]
    ],
    s = w.reduce((a, x) => a + x[1], 0);
  let k = (h >>> 8) % s;
  for (const [n, v] of w)
    if ((k -= v) < 0)
      // komu hráč dneska dal najíst, ten hlad nemá
      return n === 'hlad' && c.jed === dayN() ? '' : n;
  return '';
}
/** Co nálada udělá s tím, o co hráč žádá. */
const NAL: Record<string, Partial<Record<string, number>>> = {
  hlad: { nabor: 10, hrozba: 8 },
  smutek: { tajemstvi: -18, karty: 6, ukecat: -8 },
  radost: { nabor: 12, tajemstvi: 12, karty: 0, ukecat: 12, dar: 12 },
  strach: { nabor: -22, hrozba: 20, tajemstvi: -8 },
  spech: { nabor: -8, tajemstvi: -10, ukecat: -8 }
};
/** Tajemství musí sedět k věku: dvacetiletý dílnu nevedl. */
const TAJ_OD: Record<string, [number, number]> = { mistr: [34, 99], kod: [23, 99], dezerter: [18, 48], rodina: [19, 74], vina: [19, 99] };
export const tajSedi = (id: string, vek: number) => vek >= (TAJ_OD[id]?.[0] ?? 0) && vek <= (TAJ_OD[id]?.[1] ?? 99);
/** Dá se tu ještě někudy projít pod městem tak, aby o tom hráč nevěděl? Číslo poklopu, který nejde zvednout shora. */
export const tajnaCesta = (mesto = S.city): number => {
  const pz = S.cities[mesto]?.pz;
  return pz && pz.p.length > 1 ? pz.p.findIndex((p, i) => !!p && !pz.o.includes(i)) : -1;
};
/** Co ten člověk tají. O skryté cestě mluví, jen když nějaká je; jinak ví, kam se co schovalo. */
export const tajD = (c: { taj?: string; tajm?: string }) => TJ[c.taj === 'pruchod' && tajnaCesta(c.tajm) < 0 ? 'skryse' : c.taj!];
/** Tajemství jeho slovy. */
export const tajRec = (c: Clovek) => veta(tajD(c).rec.replace('{syn}', c.vek < 24 ? 'Bráškovi' : c.vek < 56 ? 'Synovi' : 'Vnukovi'), c.f);
/** Součet sklonů ze všech povah. */
export const sklon = (rysy: string[] | undefined, k: Sklon) => (rysy || []).reduce((a, x) => a + (RYS[x]?.p[k] || 0), 0);
/** Hráč poznal kus jeho povahy. Zapíše se na kartu parťáka i k člověku samému: ví to dál, i když se rozejdou nebo se hra zavře. */
export function odhal(q: { id: string; zn?: string[] }, rys: string) {
  for (const L of [(q.zn ||= []), S.lide[q.id]?.zn]) if (L && !L.includes(rys)) L.push(rys);
}
export const maRys = (x: { rysy?: string[] } | undefined, id: string) => !!x?.rysy?.includes(id);
// ——— paměť ———
const PAM: Record<string, number> = {
  dar: 8,
  dal: 10,
  stul: 12,
  vedl: 14,
  jeho: 20,
  splnil: 34,
  okradl: -38,
  hrozil: -30,
  obchod: 4,
  lhal: -16,
  zradil: -60,
  zahral: 5,
  caj: 5,
  hudba: 5,
  sachy: 5,
  pil: 9,
  dopis: 14,
  slysel: 14,
  slyselz: -16,
  pomohl: 20,
  videl: -10,
  videldat: 5,
  ubranil: 10,
  rozsvitil: 16,
  pan: 12,
  zabil: -70
};
/** Z vazby `druh:id` udělá druh a člověka. */
export const pribuzny = (q: string): [string, Clovek | undefined] => {
  const n = q.indexOf(':');
  return [q.slice(0, n), S.lide[q.slice(n + 1)]];
};
/** Zapíše, co hráč člověku udělal; příbuzní a známí se to dozvědí. */
export function pamatuj(c: Clovek, co: string, sit = true) {
  c.pam.push([co, Math.round(S.t)]);
  if (c.pam.length > 5) c.pam.shift();
  c.vz = clamp(c.vz + (PAM[co] || 0) * 0.5, -100, 100);
  if (!S.lide[c.id]) uloz(c);
  if (!sit || !c.rod) return;
  for (const q of c.rod) {
    // samo id má dvojtečku taky (třeba kdo stává na ulici), dělí se jen podle té první
    const [druh, k] = pribuzny(q);
    if (!k || k.mrtvy) continue;
    // komu je zadlužený nebo s kým je ve při, ten se raduje z opaku
    const zn = (PAM[co] || 0) * (druh === 'zast' ? -1 : 1);
    if (Math.abs(zn) > 8) pamatuj(k, zn > 0 ? 'slysel' : 'slyselz', false);
  }
}
/** Kdo jde s hráčem nebo u něj bydlí, ať je právě kdekoliv. Každý člověk je takhle nejvýš jeden. */
export const uHrace = (id: string): Crew | undefined =>
  S.parta.find(q => q.id === id) ||
  Object.values(S.cities)
    .flatMap(m => m.crew || [])
    .find(q => q.id === id);
/** Ve kterém městě bydlí ten, kdo patří k hráči a není po ruce; '' = je tu. */
export const kdeBydli = (id: string) => {
  const c = S.parta.some(q => q.id === id) ? undefined : Object.values(S.cities).find(m => m.crew?.some(q => q.id === id));
  return c && c.id !== S.city ? misto(c.id)?.cs || '' : '';
};
/** Dostal lék, který potřeboval: horečka je pryč a s ní i prosba o něj a tajemství, že je nemocný. */
export function vylec(c: Clovek) {
  c.nem = undefined;
  if (c.prani === 'lek') c.prani = c.pn = undefined;
  if (c.taj === 'nemoc') c.taj = c.tajz = undefined;
}
/** Na kom hra ještě stojí: kdo žije s hráčem, komu něco slíbil, koho veze, kdo stůně a s kým má něco přijít. */
function potrebni(): Set<string> {
  return new Set([
    ...[...S.parta, ...Object.values(S.cities).flatMap(m => m.crew || [])].map(q => q.id),
    ...(S.ukoly || []).map(u => u.kdo || ''),
    ...(S.vezu || []).map(v => v.id),
    ...(S.navaz || []).map(n => n.kdo || '')
  ]);
}
/** Zařadí člověka mezi známé; občas ho sváže s někým, koho už hráč zná. */
export function uloz(c: Clovek) {
  if (S.lide[c.id]) return;
  // koho hráč potká ve vlaku, ten je z města, ve kterém vlak zrovna stojí
  const m = odVlaku(S.city),
    Z = Object.values(S.lide).filter(q => q.mesto === m && !q.mrtvy);
  c.mesto = m;
  S.lide[c.id] = c;
  if (Z.length && !c.rod && R.ch(0.34)) {
    const k = R.pick(Z),
      d = R.pick(['rodina', 'rodina', 'dluh', 'zast', 'pratel']);
    if (d === 'rodina' && c.name.split(' ')[1] && Math.abs(c.vek - k.vek) < 50) {
      c.rod = ['rodina:' + k.id];
      (k.rod ||= []).push('rodina:' + c.id);
    } else {
      c.rod = [(d === 'rodina' ? 'pratel' : d) + ':' + k.id];
      (k.rod ||= []).push((d === 'rodina' ? 'pratel' : d) + ':' + c.id);
    }
  }
  const L = Object.values(S.lide);
  if (L.length > 160) {
    // kdo je na někoho navázaný, toho hra nezapomene; když není koho, ať je známých o pár víc
    const P = potrebni(),
      x = L.filter(q => !q.rod && Math.abs(q.vz) < 12 && q.id !== c.id && !P.has(q.id) && !q.nem).sort(
        (a, b) => (a.pam.at(-1)?.[1] || 0) - (b.pam.at(-1)?.[1] || 0)
      )[0];
    if (x) delete S.lide[x.id];
  }
}
export const povestM = (m = S.city) => S.pov['m:' + obecM(m)] || 0;
export const povestK = (k = krajS().id) => S.pov['k:' + k] || 0;
export const VZT: Record<string, string> = { par: 'žijí spolu', rodina: 'rodina', dluh: 'dluh', zast: 've při', pratel: 'přátelé' };
/** Co si o hráči myslí: hlad, pověst, poslední zážitek. Vrací součet i rozpis pro vysvětlivku. */
export function ochota(n: Npc, co: 'nabor' | 'hrozba' | 'tajemstvi' | 'karty' | 'ukecat' | 'dar'): { p: number; z: [string, number][] } {
  const c = n.c!,
    z: [string, number][] = [],
    P = (t: string, v: number) => Math.round(v) && z.push([t, Math.round(v)]),
    pam = c.pam.reduce(
      (a, [k, t]) => a + (PAM[k] || 0) * Math.max(0.15, 1 - (S.t - t) / (1440 * (maRys(c, 'pomstychtivy') && PAM[k] < 0 ? 40 : 18))),
      0
    ),
    hlad = clamp((cityS().danger - 1) * 4, 0, 24);
  if (co === 'nabor') {
    z.push(['základ', 5]);
    P('povaha', sklon(c.rysy, 'druz') * 0.8);
    P('tvoje řeč', mod('talk'));
    P('co si o tobě myslí', c.vz * 0.55 + n.mood * 6);
    P('pověst', povestM() * 0.3 + povestK() * 0.15);
    P('hlad ve městě', hlad);
    P('světla', Math.min(18, oken(cityS()) * 1.2));
    if (c.prani === 'prace') z.push(['hledá práci', 45]);
    if (povol('ucitel') && c.vek < 28) z.push(['učíš mladé', 15]);
  } else if (co === 'hrozba') {
    const w = S.eq[S.hold],
      armed = !!w && (it(w).dmg?.[1] || 0) > 11;
    z.push(['základ', 24]);
    P('síla', S.a.sil * 5);
    if (armed) z.push(['zbraň v ruce', 20]);
    if (maJm('argument')) z.push(['Pádný argument', 100]);
    if (has(S.inv, 'odznak') || has(S.inv, 'medaile')) P('odznak na klopě', c.fr === 'armada' ? 14 : 4);
    P('řeč', mod('talk') * 0.25);
    P(sklon(c.rysy, 'odv') > 0 ? 'nebojí se' : 'bojí se', -sklon(c.rysy, 'odv') * 0.8);
    P('zkušenosti', -c.lvl * 6);
    if (n.trader) z.push(['obchodník', -12]);
    if (S.eq.telo?.i === 'plast' && has(S.inv, 'odznak')) z.push(['kabát a odznak', 10]);
    if (um('recVaha')) z.push(['vážné slovo', 18]);
  } else if (co === 'tajemstvi') {
    P('řeč', mod('talk'));
    P('co si o tobě myslí', c.vz * 0.8 + n.mood * 7);
    P('povaha', sklon(c.rysy, 'druz') * 0.5 - (maRys(c, 'mlcenlivy') ? 20 : 0) + (maRys(c, 'upovidany') ? 20 : 0));
    if (S.uc.some(u => u.id === 'opily')) z.push(['pili jste spolu', 18]);
  } else if (co === 'karty') {
    z.push(['základ', 46]);
    P('štěstí', S.a.ste * 3);
    if (stranka('kostky')) z.push(['cinknuté kostky', 14]);
    // co o člověku ještě nevíš, to jen tušíš
    if (maRys(c, 'hrac')) z.push([c.zn.includes('hrac') ? 'hraje často' : 'jistá ruka', -10]);
    if (maRys(c, 'lhar') || maRys(c, 'dlouhoprsty')) z.push([c.zn.some(x => x === 'lhar' || x === 'dlouhoprsty') ? 'podvádí' : 'něco nesedí', -8]);
  } else if (co === 'ukecat') {
    z.push(['základ', 23]);
    P('řeč', mod('talk'));
    P('povaha', sklon(c.rysy, 'dar') * 0.6 - sklon(c.rysy, 'vzt') * 0.4);
    P('co si o tobě myslí', c.vz * 0.5 + n.mood * 6);
    P('pověst', povestM() * 0.3);
  } else {
    P('povaha', sklon(c.rysy, 'dar'));
    P('hlad ve městě', -hlad * 0.6);
    P('co si o tobě myslí', c.vz * 0.4 + n.mood * 5);
  }
  if (pam && co !== 'karty') P('pamatuje si', clamp(pam * 0.25, -30, 30));
  const nal = nalada(c);
  if (nal) P(NALADY[nal].cs[c.f ? 1 : 0], NAL[nal][co] || 0);
  return {
    // s Pádným argumentem v ruce pohrůžka vyjde vždycky, i přes strop, který platí pro všechno ostatní
    p:
      co === 'hrozba' && maJm('argument')
        ? 100
        : Math.round(
            clamp(
              z.reduce((a, x) => a + x[1], 0),
              3,
              96
            )
          ),
    z
  };
}
/** Kostka u rozhodnutí: blázen má větší rozptyl. */
export const kostka = (c: Clovek) => R.f(-1, 1) * (maRys(c, 'blazen') ? 55 : 20);
/** Pozdrav: paměť má přednost, potom přání, potom povaha. */
export function pozdrav(c: Clovek): string {
  // co se mu přihodilo, když u toho hráč nebyl, to řekne první
  if (c.os && !c.os[2] && OSUD[c.os[0]]) return veta(R.pick(OSUD[c.os[0]].rec), c.f, c.pn && c.prani === 'lek' ? it(c.pn).cs.toLowerCase() : '');
  const nal = nalada(c),
    m = [...c.pam].reverse().find(([k]) => PAMET[k]);
  if (m && R.ch(nal ? 0.45 : 0.75)) return veta(R.pick(PAMET[m[0]]), c.f);
  if (nal && R.ch(0.8)) return veta(R.pick(NALADY[nal].rec), c.f);
  const d = recNaDojem();
  if (d) return veta(d, c.f);
  if (povestM() < -25 && R.ch(0.5)) return veta(R.pick(PAMET.slyselz), c.f);
  const s = povidaSe(c.id);
  if (s) return veta(s, c.f);
  if (povestM() > 30 && R.ch(0.3)) return veta(R.pick(PAMET.slysel), c.f);
  // kdo hráče vidí poprvé, ten ho neosloví jako starého známého
  const L = (RYS[R.pick(c.rysy)] as Rys).rec.filter(t => c.pam.length || !/Dlouho jsme se neviděli/.test(t));
  return veta(R.pick(L), c.f);
}
/** Povahu hráč pozná z chování: roz a řeč pomáhají. */
export function poznej(c: Clovek, sila = 1): string | null {
  const L = c.rysy.filter(x => !c.zn.includes(x));
  if (!L.length || !R.ch(clamp((0.18 + S.a.roz * 0.07 + S.dov.rec * 0.003) * sila, 0, 0.95))) return null;
  const x = R.pick(L);
  c.zn.push(x);
  return x;
}
/** Zásoby člověka podle toho, kdo je a odkud. */
export function ranec(c: Clovek, r: Rng, trader: boolean): St[] {
  const T = trader
      ? r.shuf(['zasoby', 'lekar', 'dilna', 'satnik', 'bedna', 'obyvak', 'kiosek', 'trezor']).slice(0, 3)
      : [r.pick(['zasoby', 'kufr', 'postel', 'koupelna'])],
    cnt = trader ? r.int(9, 13) : r.int(1, 4),
    o: St[] = [];
  for (let i = 0; i < cnt; i++) {
    const t = LOOT[r.pick(T)],
      tot = t.reduce((a, x) => a + x[1], 0);
    let k = r() * tot,
      p = t[0];
    for (const x of t) {
      k -= x[1];
      if (k <= 0) {
        p = x;
        break;
      }
    }
    add(o, mk(p[0], r.int(1, p[2] || 1), trader ? 60 : 10));
  }
  if (c.taj === 'zlodej') add(o, mk('hodinky', 1));
  return o;
}
/** Kdo kde dnes stojí: jeden člověk smí být jen na jednom místě. */
const kdeStoji = new Map<string, string>();
/** Ulice se rozestavuje znovu: stojí jen ti, na které je vidět. */
export const nikdoNestoji = (L: { id: string; npc?: { c?: Clovek } | null }[] = []) => {
  kdeStoji.clear();
  for (const u of L) if (u.npc?.c) kdeStoji.set(u.npc.c.id, u.id);
};
/** Kdo z dřívějška by tu dneska mohl být. Jen kdo se toulá: obyvatel bytu je doma a prodavač na trhu. */
export const znami = (r: Rng, misto: string) => {
  const predp = S.city + '/',
    ted = misto.replace(/:.*$/, ':'),
    // kdo se přistěhoval odjinud, ten tu ještě nemá svůj byt: potká se na ulici
    odjinud = (c: Clovek) => c.id.includes('/') && obecM(c.id.slice(0, c.id.indexOf('/'))) !== obecM(S.city),
    L = Object.values(S.lide).filter(
      c =>
        c.mesto === S.city &&
        !c.mrtvy &&
        c.pam.length &&
        !kdeStoji.has(c.id) &&
        // tulák: potkali se na ulici, ne u něj doma
        (odjinud(c)
          ? /^[szfxc]?\d/.test(c.id.slice(c.id.indexOf('/') + 1))
          : /^[szfxc]\d/.test(c.id.startsWith(predp) ? c.id.slice(predp.length) : c.id)) &&
        !c.id.startsWith(predp + ted) &&
        !S.parta.some(q => q.id === c.id) &&
        !cityS().crew.some(q => q.id === c.id)
    );
  // kdo má co říct, ten se potká spíš
  const c = L.length && r.ch(0.45) ? r.pick(L.flatMap(q => (q.os && !q.os[2] ? [q, q, q] : [q]))) : null;
  if (c) kdeStoji.set(c.id, misto);
  return c;
};
export { DOVN, POV, TJ, PRN, PRANI, TAJ };
