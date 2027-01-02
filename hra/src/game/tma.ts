// POZOR, PROZRAZUJE: okraj světla. Která rozsvícená města si tma může vzít zpátky, kdo za tím je, jak se dá světlo podržet a jak vrátit.
// Pravda o tom, jestli město svítí, je jen jedna: sviti() v core/state. Tady se jen rozhoduje, co z ní na čas vypadne.
import type { Hra } from './base';
import { S, Crew, TmaS, clamp, dayN, kdeSviti, pan, prizen, stat, sviti, um } from '../core/state';
import { hash, rng } from '../core/rng';
import { CITIES, MESTO } from '../data/cities';
import { HLAVNI } from '../data/moc';
import { SEFOVE } from '../data/nepratele';
import type { Vol } from '../data/events';
import { obecM } from '../data/mista';
import { IX, kmI } from './svaz';
import { kmCesty } from './doprava';
import { cisla, hlavniZ, zaznamy } from './moc';
import { sviti as trhSviti } from './obchod';
import { domov, maDomov } from './svet';
import { hlidkuji, platny } from './domov';
import { roste } from './parta';
import { kolikMuze } from './obyvatele';
import { silaM } from './sila';
import { panSkoncil } from './pani';
import { slibena } from './vyprava';
import { opraveno, poKolejich, useky } from './koleje';
import { povest } from './rezie';
import { zapis } from './denik';
import { mn } from '../core/rod';
import { divPodle } from '../world/divy';
import { audio } from '../audio/audio';
import { varovano } from './vysilani';

/** Číslo noci: noc patří k večeru, kterým začala (od poledne do poledne). */
export const nocT = (t = S.t) => Math.floor((t - 720) / 1440);
/** Kolik minut po poledni tma přijde: půl jedenácté večer. */
export const KDY = 10.5 * 60;
/** Od kolika svítících měst už hráč nedostává okno, jen zprávu a značku na mapě: velká říše by ho jinak uklikala. */
const OKEN = 12;
const T = (): TmaS => (S.tma ||= { m: {}, od: 0, st: {}, la: {} });
/** Kolikátý den to je podle kalendáře. Tma chodí večer dne, jehož číslo má její noc, a co má svítit, svítí od půlnoci po té noci. */
const dnes = () => Math.floor(S.t / 1440);
/** Za kolik dní sáhne tma na město: 0 = dnes večer. */
const doTmy = (n: number) => Math.max(0, n - dnes());
/** Za kolik dní bude zase svítit: světlo se vrací o půlnoci. */
const doSvetla = (zp: number) => Math.max(1, zp + 1 - dnes());
/** Co opravdu hrozí. Když hráč ve městě mezitím bydlí nebo kolem svítí, varování už neplatí. */
export const hrozba = () => {
  const h = S.tma?.hr;
  return h && okraj(h.m) ? h : undefined;
};

// ——— kde světlo končí ———
const NEJ = new Map<string, string[]>();
/** Čtyři nejbližší města. Podle nich se pozná, jestli je kolem ještě tma. */
export function sousedni(id: string): string[] {
  let L = NEJ.get(id);
  if (!L) {
    const a = IX[id];
    if (a === undefined) return [];
    L = CITIES.map((c, i) => [c.id, i === a ? 1e9 : kmI(a, i)] as [string, number])
      .sort((x, y) => x[1] - y[1])
      .slice(0, 4)
      .map(x => x[0]);
    NEJ.set(id, L);
  }
  return L;
}
/** Bydlí tam hráč? Na domov ani na osady tma nesahá. */
const bydli = (id: string) => Object.values(S.cities).some(c => maDomov(c) && obecM(c.id) === id);
/** Který pán na to město dosáhne; prázdné = uvnitř světla je klid. Tma bez pána sama nikam nejde. */
export function okraj(id: string): string {
  // majáky v Moskvě drží sedm věží, na ty tma nedosáhne
  if (!sviti(id) || !MESTO[id] || id === 'moskva' || bydli(id)) return '';
  const V = sousedni(id)
      .filter(x => !sviti(x))
      .map(x => MESTO[x].kraj)
      // Moskva je dobrovolná: tma u jejích sousedů nesmí záviset na tom, jestli tam hráč byl
      .filter(k => SEFOVE[k] && !pan(k) && (k !== 'moskva' || MESTO[id].kraj === k)),
    k = MESTO[id].kraj;
  return V.includes(k) ? k : V[0] || '';
}
export const naOkraji = () =>
  kdeSviti()
    .map(m => ({ m, k: okraj(m) }))
    .filter(x => x.k);

// ——— jak pevně město drží ———
const kmDomu = (m: string) => {
  const d = domov();
  return d && IX[obecM(d)] !== undefined && IX[m] !== undefined ? kmI(IX[obecM(d)], IX[m]) : 700;
};
/** Vede sem opravená trať? */
const trat = (id: string) => useky().some(([a, b]) => (a === id || b === id) && opraveno(a, b));
/** Na kolik procent město vydrží, když na něj tma sáhne, a z čeho se to skládá. Každé číslo jde změnit. */
export function odolnost(id: string, k = okraj(id)): { p: number; z: [string, number][] } {
  const t = T(),
    D = zaznamy(id).flatMap(c => c.druhy || []),
    z = (
      [
        ['lidé u vypínače', 44],
        [SEFOVE[k]?.cs || 'tma', -Math.max(0, (silaM(HLAVNI[k] || '') || 4) - 2) * 5],
        ['pán je až z vedlejšího kraje', MESTO[id]?.kraj !== k ? 12 : 0],
        ['daleko od domova', -Math.min(18, Math.round(kmDomu(id) / 90))],
        ['lampy navíc', Math.min(LAMP, t.la[id] || 0) * 18],
        ['opravená trať', trat(id) ? 14 : 0],
        ['vojáci v kasárnách', D.includes('kasarna') ? 16 : 0],
        ['domobrana', um('velMesto') ? 14 : 0],
        ['hlídka, kterou vyučili tvoji lidé', t.vy?.[id] ? 12 : 0],
        ['přízeň armády', prizen('armada') >= 3 ? 10 : 0],
        // co ve městě svítilo i dřív a hráč to našel, u toho lidé drží nejdéle
        [divPodle(S.cities[id]?.div)?.cs || '', S.cities[id]?.div ? 10 : 0],
        ['celý kraj svítí', S.moc.kraje[MESTO[id]?.kraj] ? 12 : 0],
        ['varování z rádia', varovano()],
        ['pověst ve městě', Math.round(clamp(S.pov['m:' + id] || 0, -60, 60) * 0.2)]
      ] as [string, number][]
    ).filter(x => x[1]);
  return {
    p: clamp(
      z.reduce((a, x) => a + x[1], 0),
      8,
      94
    ),
    z
  };
}
/** Slovo místo čísla. */
export const slovoT = (p: number) => (p >= 100 ? 'vydrží' : p >= 65 ? 'nejspíš vydrží' : p >= 40 ? 'těžko říct' : 'nejspíš zhasne');

// ——— data pro mapu a pro ostatní oblasti ———
export interface Ohrozeni {
  m: string;
  /** hrozi = přijde to některou z příštích nocí, tma = už nesvítí */ stav: 'hrozi' | 'tma';
  /** kraj pána, který za tím je, a jeho jméno */ k: string;
  jm: string;
  /** za kolik nocí to přijde (hrozi), nebo za kolik se světlo vrátí samo (tma) */ za: number;
  /** na kolik procent vydrží (jen hrozi); 100 = hráč to zařídil */ p: number;
  /** na lehčí obtížnost lampy jen cukají */ jen?: 1;
  /** opravář už je na cestě (jen tma) */ op?: 1;
}
/** Co mapa ukáže: nejvýš jedno ohrožené město a všechna zhaslá. */
export function ohrozene(): Ohrozeni[] {
  const t = S.tma,
    h = hrozba(),
    o: Ohrozeni[] = [];
  if (!t) return o;
  if (h)
    o.push({
      m: h.m,
      stav: 'hrozi',
      k: h.k,
      jm: SEFOVE[h.k]?.cs || '',
      za: doTmy(h.n),
      p: S.dif === 0 || drziDo(h.m) >= h.n ? 100 : odolnost(h.m, h.k).p,
      ...(S.dif === 0 ? { jen: 1 as const } : {})
    });
  for (const [m, x] of Object.entries(t.m))
    o.push({ m, stav: 'tma', k: x.k, jm: SEFOVE[x.k]?.cs || '', za: doSvetla(x.zp), p: 0, ...(x.op ? { op: 1 as const } : {}) });
  return o;
}
export const zhaslo = (id: string) => !!S.tma?.m[obecM(id)];
/** Kam odešli lidé ze zhaslého města: k nejbližším sousedům, kde se svítí. */
const kamOdesli = (m: string) => [...sousedni(m), ...kdeSviti()].find(x => sviti(x));
/** Pár z nich dojde až k hráči, když má doma volno a čím topit. Vrátí kolik. */
function dojdou(m: string): number {
  const d = S.cities[domov()],
    n = d ? clamp(kolikMuze(d) - (d.lidi || 0), 0, 2 + Math.min(6, MESTO[m]?.pop || 1)) : 0;
  if (n) d!.lidi = (d!.lidi || 0) + n;
  return n;
}
/**
 * Se světlem se vrátí domů. Každý čtvrtý už zůstane. Odejdou odtamtud, kde opravdu jsou. Starší záznam neříká kde: dokud se
 * hráč nestěhoval, jsou doma; potom už to nejde poznat, a tak zůstanou, ať neodejde nikdo, kdo tam bydlel odjakživa.
 */
function vratiSe(x: { u?: number; uk?: Record<string, number> }): number {
  const kde = x.uk || (x.u && !S.stats.stehovani && domov() ? { [domov()]: x.u } : {});
  let jde = Math.ceil((x.u || 0) * 0.75),
    o = 0;
  for (const [id, n] of Object.entries(kde)) {
    const d = S.cities[id],
      z = Math.min(d?.lidi || 0, n, jde);
    if (z <= 0) continue;
    d!.lidi! -= z;
    jde -= z;
    o += z;
  }
  return o;
}
/** Které kraje hrají v hudbě: kde se svítí nebo už nevládne pán, a zároveň tam zrovna nic nezhaslo. */
export function krajeHraji(): string[] {
  const o = new Set(kdeSviti().map(m => MESTO[m]?.kraj)),
    tma = new Set(Object.keys(S.tma?.m || {}).map(m => MESTO[m]?.kraj));
  for (const [k, v] of Object.entries(S.moc?.sef || {})) if (v) o.add(k);
  return [...o].filter(k => k && !tma.has(k));
}
/** Světlo se někde změnilo: hudba ví, který nástroj chybí, a trh, kde je víc lidí a práce. */
export function svetloSeZmenilo() {
  audio.svit(krajeHraji());
  trhSviti();
}

// ——— co s tím hráč může udělat ———
const drziDo = (m: string) => S.tma?.st[m] || 0;
export const drzi = (m: string, doN: number) => void (T().st[m] = Math.max(drziDo(m), doN));
/** Kdo z domova může vyrazit držet světlo: dva nejlepší hlídači, kteří to do té noci stihnou. Kdo čeká na slíbený odvoz, zůstane. */
export function vyjezd(m: string, n: number): Crew[] {
  const d = S.cities[domov()],
    L = d
      ? hlidkuji(d)
          .filter(q => !q.uci && !slibena(q.id))
          .sort((a, b) => platny(b) - platny(a))
      : [];
  return L.length >= 2 && kmDomu(m) <= 350 + 700 * doTmy(n) ? L.slice(0, 2) : [];
}
/** Za kolik dní jsou z hlídky zpátky. */
const navratHlidky = (m: string, n: number) => doTmy(n) + 1 + Math.round(kmDomu(m) / 700);
function vyrazHlidku(G: Hra, L: Crew[], m: string, n: number) {
  const z = dayN() + navratHlidky(m, n);
  for (const q of L) ((q.vyp = 'hlidka'), (q.vypDo = [z, m]));
  drzi(m, n + 2);
  (T().vy ||= {})[m] = 1;
  // odešli: na dvoře ani doma už nestojí
  G.oblecParty?.();
}
/** Ráno: kdo se vrací z cizího vypínače, je zase doma. */
export function denHlidek(G: Hra, N: string[]) {
  for (const c of Object.values(S.cities)) {
    const L = c.crew.filter(q => q.vyp === 'hlidka' && dayN() >= (q.vypDo?.[0] ?? 0));
    if (!L.length) continue;
    const m = L[0].vypDo?.[1] || '';
    for (const q of L) {
      delete q.vyp;
      delete q.vypDo;
      q.ver = clamp((q.ver ?? 50) + 5, 0, 100);
    }
    roste(G as never, L, 40);
    if (MESTO[m]) S.pov['m:' + m] = clamp((S.pov['m:' + m] || 0) + 6, -100, 100);
    N.push(`${L.map(q => q.name.split(' ')[0]).join(' a ')} jsou zpátky z hlídky${MESTO[m] ? `: ${MESTO[m].cs}` : ''}`);
    if (c.id === S.city && G.floor) G.oblecParty();
  }
}
/** Cena hlídky u vypínače. */
export const cenaHlidky = (m: string) => Math.round(((60 + (MESTO[m]?.pop || 1) * 45) * (1 + Math.min(1, kmDomu(m) / 1800))) / 10) * 10;
export const lampyDo = (m: string): [string, number][] => [
  ['zarovka', 3 + (MESTO[m]?.pop || 1)],
  ['kabel', 1 + Math.floor((MESTO[m]?.pop || 1) / 2)]
];
/** Víc než tři zásilky lamp už město neposílí. */
const LAMP = 3;
/** Volby, jak ohrožené město podržet. Dvě jsou jisté, třetí je dobrodružství a čtvrtá nic nestojí. */
export function posily(G: Hra): Vol[] {
  const h = hrozba();
  if (!h) return [];
  const m = h.m,
    tam = obecM(S.city) === m,
    moji = vyjezd(m, h.n),
    jdou = moji.map(q => q.name.split(' ')[0]).join(' a '),
    kdyZa = (d: number) => `za ${mn(d, 'den', 'dny', 'dní')}`,
    /** tuhle noc už je o město postaráno, nebo lampy jen cukají: hlídka by nic nezlepšila */ jiste = S.dif === 0 || drziDo(m) >= h.n,
    /** víc lamp už se nevejde: další zásilka jen podrží, co svítí */ plno = (T().la[m] || 0) >= LAMP;
  return [
    // lampy, které by nic nezlepšily ani neprodloužily, si město nevezme
    ...(plno && drziDo(m) >= h.n + 9
      ? []
      : [
          {
            cs: 'Poslat žárovky a kabel',
            ic: 'bulb',
            p: 100,
            da: lampyDo(m),
            dar: 1,
            vp: jiste && !plno ? 'napořád' : 'vydrží',
            ok: {
              t: plno ? 'Nové žárovky místo spálených. Zase to chvíli vydrží.' : 'O dvě ulice víc světla. A napořád.',
              fce: () => {
                T().la[m] = Math.min(LAMP, (T().la[m] || 0) + 1);
                drzi(m, h.n + 9);
              }
            }
          }
        ]),
    ...(jiste
      ? []
      : [
          {
            cs: 'Zaplatit hlídku',
            ic: 'eye',
            p: 100,
            rub: cenaHlidky(m),
            vp: 'vydrží',
            ok: { t: '„Budeme u vypínače sedět celou noc.“', fce: () => drzi(m, h.n + 2) }
          },
          ...(moji.length
            ? [
                {
                  cs: 'Poslat dva svoje hlídače',
                  ic: 'people',
                  p: 100,
                  vp: `zpátky ${kdyZa(navratHlidky(m, h.n))}`,
                  co: `jdou ${jdou}, místní hlídka se to naučí napořád`,
                  ok: { t: `${jdou} berou baterky. Místní se od nich učí.`, fce: () => vyrazHlidku(G, vyjezd(m, h.n), m, h.n) }
                }
              ]
            : [])
        ]),
    tam
      ? { cs: 'Zůstat a být u toho', ic: 'fist', p: 100, vp: kdyCs(h.n), ok: { t: 'Lidi si vedle tebe sedli. Je jim líp.' } }
      : {
          cs: 'Dojet tam a být u toho',
          ic: 'map',
          p: 100,
          // i z vesnice, zastávky nebo z vlaku je to kus cesty
          vp: kmCesty(S.city, m) + ' km',
          ok: { t: 'Do té doby musíš stát u vypínače.', po: () => G.ui.map('zeme', m) }
        },
    { cs: 'Nechat to na nich', ic: 'end', p: 100, vp: slovoT(jiste ? 100 : odolnost(m, h.k).p), ok: { t: 'Sedí tam u lamp a čekají.' } }
  ] as Vol[];
}
/** Kdy tma přijde, slovy a podle kalendáře. */
export const kdyTma = (za: number) => (za <= 0 ? 'dnes ve 22.30' : za === 1 ? 'zítra ve 22.30' : `za ${mn(za, 'den', 'dny', 'dní')} ve 22.30`);
const kdyCs = (n: number) => kdyTma(doTmy(n));
/** Situace, kterou se hráč dozví, že na některé město sahá tma. Dá se otevřít i z mapy. */
export function varovani(G: Hra): { s: any; k: {} } {
  const h = T().hr!,
    /** co o městě platilo, když se zpráva psala */ stav = () => (hrozba()?.m === h.m ? [S.tma!.hr!.n, drziDo(h.m), S.tma!.la[h.m] || 0].join() : ''),
    psano = stav();
  const t =
    S.dif === 0
      ? '„Lampy cukají. Zhasnout ale nezhasnou.“'
      : drziDo(h.m) >= h.n
        ? '„Lampy hlídáme. Tuhle noc vydrží.“'
        : '„Krajní lampy cukají a nikdo k nim nechce jít.“';
  return {
    s: {
      id: 'tma',
      kde: ['mesto'],
      ic: 'bulb',
      t: `${MESTO[h.m].cs}: ${t}`,
      o: posily(G),
      // než ji hráč otevře, mohl se o město postarat v okně Moc: pak platí nová nabídka, ne stará
      plati: () => stav() === psano,
      znovu: () => (stav() ? varovani(G) : null)
    } as any,
    k: {}
  };
}

// ——— vracení světla ———
/** Co stojí oprava: zlomek toho, co první rozsvícení. */
export const cenaOpravy = (m: string): [string, number][] => [
  ['kabel', 1 + Math.floor((MESTO[m]?.pop || 1) / 3)],
  ['soucastky', 1 + Math.floor((MESTO[m]?.pop || 1) / 2)]
];
/** Za kolik dní bude svítit, když opravář vyrazí hned. Kam vede z domova opravená trať, tam je vlakem do rána. */
export const denOpravy = (m: string) => (poKolejich(obecM(domov()), m) ? 1 : 1 + Math.min(3, Math.round(kmDomu(m) / 700)));
/** Pošle do zhaslého města opraváře. Materiál dává ten, kdo ho posílá. */
function opravar(m: string) {
  const x = T().m[m];
  if (!x) return;
  x.op = 1;
  // „do rána“ je do rána, ať vyrazí dopoledne, nebo odpoledne
  x.zp = Math.min(x.zp, dnes() + denOpravy(m) - 1);
  audio.sfx('repair', { vol: 0.6 });
}
/** Zhaslé město: poslat opraváře, dojet, nebo počkat. Otevře se ráno poté, nebo z mapy. */
export function zhasleOkno(G: Hra, m: string): { s: any; k: {} } {
  const x = T().m[m],
    kam = kamOdesli(m),
    za = doSvetla(x.zp),
    op = x.op;
  return {
    s: {
      id: 'tma',
      kde: ['mesto'],
      ic: 'moon',
      t:
        MESTO[m].cs +
        (x.op
          ? ': tma. Opravář už je na cestě.'
          : `: tma. Lidé přečkávají jinde: ${[kam && MESTO[kam].cs, x.u && 'u tebe doma'].filter(Boolean).join(' a ') || 've sklepích'}.`),
      o: [
        // kdo by dorazil, až když už se svítí, toho nemá smysl posílat
        ...(x.op || denOpravy(m) > za
          ? []
          : [
              {
                cs: 'Poslat opraváře',
                ic: 'wrench',
                p: 100,
                da: cenaOpravy(m),
                dar: 1,
                vp: 'za ' + mn(denOpravy(m), 'den', 'dny', 'dní'),
                ok: { t: 'Vyrazil s taškou přes rameno.', fce: () => opravar(m) }
              }
            ]),
        ...(obecM(S.city) === m
          ? []
          : [{ cs: 'Dojet tam a nahodit to', ic: 'map', p: 100, ok: { t: 'Stačí nová pojistka v trafostanici.', po: () => G.ui.map('zeme', m) } }]),
        { cs: 'Počkat', ic: 'end', p: 100, vp: 'samo za ' + mn(za, 'den', 'dny', 'dní'), ok: { t: 'Jednou se někdo odváží.' } }
      ],
      plati: () => S.tma?.m[m] === x && x.op === op,
      znovu: () => (S.tma?.m[m] ? zhasleOkno(G, m) : null)
    } as any,
    k: {}
  };
}
/** Co ohrožené nebo zhaslé město nabízí; null = s tím městem nic není. Pro mapu a pro okno moci. */
export const coSTmou = (G: Hra, m: string) => (S.tma?.m[m] ? zhasleOkno(G, m) : hrozba()?.m === m ? varovani(G) : null);
/** Světlo je zpátky: ať ho nahodil hráč, opravář, nebo lidé sami. Vrátí, kolik lidí od hráče odešlo domů. */
export function vratSvetlo(m: string, hrac = false): number {
  const t = T();
  if (!t.m[m]) return 0;
  const doma = vratiSe(t.m[m]);
  delete t.m[m];
  // co se vrátilo, chvíli drží
  drzi(m, nocT() + (hrac ? 14 : 7));
  const c = hlavniZ(m);
  if (c) {
    const x = cisla(c);
    x.strach = clamp(x.strach - 14, 0, 100);
    x.lide = clamp(x.lide + 8, 0, 100);
  }
  if (hrac || doma) povest('m:' + m, (hrac ? 6 : 0) + (doma ? 4 : 0));
  stat('vraceno');
  svetloSeZmenilo();
  return doma;
}
/** Celý kraj svítí: co v něm tma držela, to pustí. */
export function krajSviti(k: string) {
  for (const m of Object.keys(S.tma?.m || {})) if (MESTO[m]?.kraj === k) vratSvetlo(m, true);
  svetloSeZmenilo();
}

/** Pán kraje skončil: města, která držel ve tmě, zase svítí, koho odvedl, ten se vrátí, a na domov už nikoho nepošle. */
export function panPryc(k: string) {
  if (S.tma?.hr?.k === k) delete S.tma.hr;
  for (const [m, x] of Object.entries(S.tma?.m || {})) if (x.k === k) vratSvetlo(m, true);
  panSkoncil(k);
  svetloSeZmenilo();
}

// ——— kdy a na koho ———
/** Kolik měst smí být ve tmě naráz: malému světlu nejvýš jedno. */
export const strop = () => {
  const n = Object.keys(S.svit || {}).length;
  return n <= 8 ? 1 : n <= 25 ? 2 : 3;
};
/** Kolik nocí je mezi dvěma pokusy. */
const pauza = (r: () => number) => {
  const n = naOkraji().length;
  return Math.max(3, [8, 7, 5][S.dif ?? 1] - (n > 8 ? 1 : 0) - (n > 20 ? 1 : 0) + Math.floor(r() * 3));
};
/** Vybere město, na které tma sáhne za dvě noci. */
function vyber(n: number) {
  const t = T();
  if (t.hr || n < t.od || Object.keys(t.m).length >= strop()) return;
  // čerstvě rozsvícené město má pár dní klid, ať si ho hráč užije
  const L = naOkraji()
    .filter(x => dayN() - Math.abs(S.svit?.[x.m] || 0) >= 4 && drziDo(x.m) < n + 2)
    .map(x => [x, Math.pow(104 - odolnost(x.m, x.k).p, 1.3)] as [{ m: string; k: string }, number]);
  if (!L.length) return;
  let q = rng(hash(S.seed + '/tma/' + n))() * L.reduce((a, v) => a + v[1], 0);
  const [x] = L.find(v => (q -= v[1]) <= 0) || L[0];
  t.hr = { m: x.m, n: n + 2, k: x.k };
}
export type Jak = 'drzi' | 'cuka' | 'zhasla';
export interface Vysl {
  m: string;
  k: string;
  jak: Jak;
}
/** Přišla ta noc. Kostka patří k noci, ne k tomu, kdy se kdo podívá. `hrac` = hráč stál u toho a rozhodl to sám. */
export function rozhodni(hrac?: boolean): Vysl | null {
  const t = T(),
    h = t.hr;
  if (!h) return null;
  delete t.hr;
  const r = rng(hash(S.seed + '/zhasne/' + h.n + h.m));
  t.od = h.n + pauza(r);
  // mezitím se mohlo stát cokoliv: pán padl, kolem se rozsvítilo, hráč se tam přestěhoval
  if (!okraj(h.m)) return null;
  const jak: Jak = S.dif === 0 ? 'cuka' : (hrac ?? (drziDo(h.m) >= h.n || r.ch(odolnost(h.m, h.k).p / 100))) ? 'drzi' : 'zhasla';
  if (jak === 'zhasla') zhasniMesto(h.m, h.k, h.n);
  else if (jak === 'drzi') {
    drzi(h.m, h.n + 5);
    stat('udrzeno');
    povest('m:' + h.m, hrac ? 8 : 3);
  }
  return { m: h.m, k: h.k, jak };
}
export function zhasniMesto(m: string, k: string, n = nocT()) {
  const r = rng(hash(S.seed + '/zpet/' + n + m));
  const u = dojdou(m);
  T().m[m] = { ...(u ? { u, uk: { [domov()]: u } } : {}), n, k, zp: n + [5, 8, 12][S.dif ?? 1] + Math.floor(r() * 3) };
  const c = hlavniZ(m);
  if (c) {
    const x = cisla(c);
    x.strach = clamp(x.strach + 18, 0, 100);
    x.lide = clamp(x.lide - 8, 0, 100);
  }
  stat('zhaslo');
  zapis('moon', `${MESTO[m].cs}: tma`);
  svetloSeZmenilo();
}
/** Hráč se právě pere u vypínače: jak to s městem dopadne, se pozná až po boji. */
export const uVypinace = { ted: () => false };
/** Je zrovna teď noc, kdy to přijde? */
export const jeCas = () => {
  const h = S.tma?.hr;
  return !!h && S.t >= h.n * 1440 + 720 + KDY;
};
/** Jedna věta, jak to dopadlo. Jméno města stojí vždycky zvlášť, ať nezáleží na jeho rodu. */
export const zprava = (v: Vysl) => {
  const u = S.tma?.m[v.m]?.u;
  return (
    MESTO[v.m].cs +
    (v.jak === 'zhasla'
      ? ': od noci tma' + (u ? `, ${mn(u, 'člověk došel až k tobě', 'lidé došli až k tobě', 'lidí došlo až k tobě')}` : '')
      : v.jak === 'cuka'
        ? ': lampy cukaly celou noc, ale svítí'
        : ': tma se otočila u posledních domů')
  );
};
/** Jednou denně, i na cestě: co se vrátilo, co zhaslo, když se hráč nedíval, a na koho si tma myslí teď. */
export function denTmy(N: string[]) {
  // nový den začíná uprostřed noci; kdo se probral až odpoledne, tomu se počítá stejně
  const n = dnes() - 1;
  // kdo se o město zrovna pere, ten rozhodne sám
  if (jeCas() && !uVypinace.ted()) {
    const v = rozhodni();
    if (v) N.push(zprava(v));
  }
  for (const [m, x] of Object.entries(S.tma?.m || {}))
    if (n >= x.zp) {
      const u = vratSvetlo(m, !!x.op);
      N.push(
        `${MESTO[m].cs}: zase světlo` + (u ? `, ${mn(u, 'člověk od tebe odešel domů', 'lidé od tebe odešli domů', 'lidí od tebe odešlo domů')}` : '')
      );
    }
  if (Object.keys(S.svit || {}).length) vyber(n);
}
/** Řekne hráči, co je nového: nejdřív co zhaslo, potom co hrozí. Každou věc jednou a jen ve dne. */
export function rekniTmu(G: Hra) {
  const t = S.tma,
    h = (S.t % 1440) / 60;
  if (!t || h < 6 || h >= 22 || G.mode !== 'volno' || G.lock || G.ui.cur || G.rd) return;
  const z = Object.entries(t.m).find(([, x]) => !x.rek);
  if (z) {
    z[1].rek = 1;
    if (kdeSviti().length <= OKEN) G.spust(zhasleOkno(G, z[0]), 'mesto', 900);
    else G.ui.toast(`${MESTO[z[0]].cs}: tma`, 'moon', -1);
    return;
  }
  if (!t.hr || t.hr.rek) return;
  t.hr.rek = 1;
  if (S.dif > 0 && kdeSviti().length <= OKEN) G.spust(varovani(G), 'mesto', 900);
  else G.ui.toast(`${MESTO[t.hr.m].cs}: cukají lampy`, 'bulb', S.dif ? -1 : 0);
}
