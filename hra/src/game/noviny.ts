// Denní přehled: zprávy chodí jako krátké věty, tady se z nich udělá pořádek. Co je o penězích, sečte se podle toho, odkud
// přišly, věci se sečtou po druzích, co se opakuje, stačí jednou. Víc dní naráz tak vypadá stejně jako jeden.
import { ITEMS } from '../data/items';
import { PROBL } from '../data/problemy';
import { mn } from '../core/rod';
import { cz } from './obchod';

type Ton = '' | 'zle' | 'dobre';
/** Co je o čem: první pravidlo, které sedí, dá řádku ikonu a barvu. */
const O_CEM: [RegExp, string, Ton][] = [
  [/Neprošel nikdo|Závora na dveřích držela|přepadení odraženo/, 'shield', 'dobre'],
  [/v noci (jich )?přiš(el|li|lo)|vykradli|přepadli|dostalo zásah/, 'sirena', 'zle'],
  [/^(Odnesli|Snědli|Spálili|Ze skladu zmizelo|Z batohu zmizelo|Odvezli)|si odstupné/, 'bag', 'zle'],
  [/^Odvedli/, 'people', 'zle'],
  [/Zbylo po nich/, 'crate', 'dobre'],
  [/ odeš(el|la) v noci/, 'exit', 'zle'],
  [/ odejít\. Bez /, 'prsten', 'zle'],
  [/s obvazem|domlácen/, 'bandage', 'zle'],
  [/^(Chybí jídlo|Parta nemá co jíst|Doma dochází jídlo|Lidé doma mají hlad|Lidé ve vánici hladoví)/, 'food', 'zle'],
  [/^(Doma dochází uhlí|Lidem doma je zima|Lidem je ve vánici zima)/, 'fire', 'zle'],
  [/^Generátor/, 'bolt', 'zle'],
  [/^Sklad je plný/, 'crate', 'zle'],
  [/vánice (za|od)|velkou vánici/, 'cold', 'zle'],
  [/Pokuta|na pokutu nemáš|Nový dluh|Dluh roste|Není na výplaty|nesplněna|Nikdo nepomohl|už nikdo nezaplatí/, 'coin', 'zle'],
  [/ v noci zamrzla?\./, 'truck', 'zle'],
  [/^(Na mapě|Na žádné mapě|Nový kraj)/, 'map', 'dobre'],
  [/se vrátil|z práce/, 'kompas', 'dobre'],
  [/^Trať .*(přehradil|zapadla)/, 'kolej', 'zle'],
  [/^(Koleje|Trať)|: trať /, 'kolej', 'dobre'],
  [/^Parta .*se usadila|^Přespolní/, 'bandita', ''],
  [/zůstává|chce přidat|přiš(el|la)\.$|na nohou|přibylo lidí|přišlo \d+ (člověk|lid)/, 'people', 'dobre'],
  [/opraven|opravili/, 'hammer', 'dobre'],
  [/^Kočka/, 'cat', ''],
  [/naš(el|la) něco cenného/, 'search', 'dobre'],
  [/otevřela? stánek/, 'kram', ''],
  [/^Vědci/, 'veda', ''],
  [/plán/, 'plan', 'dobre'],
  [/^(Trasy|Řidiči)|v opravně|na celou opravu/, 'truck', ''],
  [/^Osad/, 'stan', ''],
  [/orma/, 'norma', ''],
  [/svítí celý/, 'bulb', 'dobre'],
  [/ stojí\. /, 'jerab', 'dobre'],
  [/₽/, 'coin', 'dobre'],
  [/dopis/, 'dopis', 'dobre'],
  [/^(Dvory|Doma přibylo|Dodávka)/, 'crate', 'dobre']
];
let PODLE: Map<string, string> | null = null,
  POTIZE: Map<string, string> | null = null;
/** „3× prkna“, „+2 Dřevo“ i „Ocel 4×“ → věc a počet. */
function kus(t: string): [string, number] | null {
  PODLE ||= new Map(Object.entries(ITEMS).map(([i, d]) => [d.cs.toLowerCase(), i]));
  const x = t.trim().replace(/[.!]$/, ''),
    a = /^\+?(\d+)\s?×?\s+(.+)$/.exec(x),
    b = /^(.+?)\s+(\d+)\s?×$/.exec(x),
    [jm, n] = a ? [a[2], +a[1]] : b ? [b[1], +b[2]] : [x, 1],
    i = PODLE.get(jm.toLowerCase());
  return i ? [i, n] : null;
}
/** Rozdělí zprávu na větu a seznam věcí na jejím konci, když tam nějaký je. */
export function rozeber(l: string): { t: string; L: [string, number][] } {
  const zk = (t: string, s: string) => {
    const L = s.split(', ').map(kus);
    return L.length && L.every(Boolean) ? { t, L: L as [string, number][] } : null;
  };
  if (/^\+\d/.test(l)) return zk('Přibylo doma', l) || { t: l, L: [] };
  const o = /^(Odnesli|Snědli|Spálili) (.+)$/.exec(l),
    k = l.lastIndexOf(': ');
  return (o && zk(o[1], o[2])) || (k > 0 && zk(l.slice(0, k), l.slice(k + 2))) || { t: l, L: [] };
}
/** Trápení města, o kterém zpráva je („Tomsk: tma ve škole“). */
export function potiz(l: string): string | null {
  POTIZE ||= new Map(Object.entries(PROBL).map(([i, p]) => [p.cs.toLowerCase(), i]));
  return POTIZE.get(/^[^:]+: (.+)$/.exec(l)?.[1] || '') || null;
}
export const ikonaZpravy = (l: string): [string, Ton] => {
  if (/^\+\d/.test(l)) return ['crate', 'dobre'];
  const p = potiz(l);
  if (p) return [PROBL[p].ic, 'zle'];
  const o = O_CEM.find(q => q[0].test(l));
  return o ? [o[1], o[2]] : ['note', ''];
};

// ——— peníze ———
export interface Prijem {
  cs: string;
  c: number;
  /** kolik zákazníků u toho bylo */ z?: number;
  /** co se za to prodalo */ v?: [string, number][];
}
const CASTKA = '([+−-]?\\d[\\d\\s,]*?)\\s?₽',
  zCastky = (s: string) => parseFloat(s.replace(/\s/g, '').replace('−', '-').replace('+', '').replace(',', '.')) || 0,
  /** Věta → odkud peníze jsou. Záporné znaménko = výdaj. */
  PENIZE: [RegExp, (m: RegExpExecArray) => Prijem][] = [
    [/^Krám: (\d+) zákazn\S+, \+(\d[\d\s]*) ₽$/, m => ({ cs: 'Krám', c: zCastky(m[2]), z: +m[1] })],
    [
      new RegExp(`^(Prodané přebytky): (.+), ${CASTKA}$`),
      m => {
        const v = m[2].split(', ').map(kus);
        return { cs: m[1], c: zCastky(m[3]), ...(v.every(Boolean) ? { v: v as [string, number][] } : {}) };
      }
    ],
    [new RegExp(`^(.+?): tržba ${CASTKA}$`), m => ({ cs: `Tržba, ${m[1]}`, c: zCastky(m[2]) })],
    [new RegExp(`^(.+?): z práce ${CASTKA}$`), m => ({ cs: `Práce, ${m[1]}`, c: zCastky(m[2]) })],
    [new RegExp(`^(.+?): dluh v krámě zaplacen, ${CASTKA}$`), m => ({ cs: `Dluh vrátil: ${m[1]}`, c: zCastky(m[2]) })],
    [new RegExp(`^Po rádiu přišlo ${CASTKA}$`), m => ({ cs: 'Po rádiu', c: zCastky(m[1]) })],
    [new RegExp(`^Zakázka propadla\\. Pokuta ${CASTKA}$`), m => ({ cs: 'Pokuta za zakázku', c: -zCastky(m[1]) })],
    [new RegExp(`^(.+?) je v opravně\\. Stálo to ${CASTKA}$`), m => ({ cs: `Opravna, ${m[1]}`, c: -zCastky(m[2]) })],
    [new RegExp(`^([^:]+(?:: [^:+−]+)?): ${CASTKA}$`), m => ({ cs: m[1], c: zCastky(m[2]) })]
  ];
export function penize(l: string): Prijem | null {
  for (const [r, f] of PENIZE) {
    const m = r.exec(l);
    if (m) return f(m);
  }
  return null;
}
const penizeCs = (p: Prijem) => {
  const c = `${p.c < 0 ? '−' : '+'}${cz(Math.abs(Math.round(p.c)))} ₽`;
  if (p.v?.length) return `${p.cs}: ${p.v.map(([i, n]) => `${n}× ${ITEMS[i].cs}, `).join('')}${c}`;
  return p.z == null ? `${p.cs}: ${c}` : `${p.cs}: ${mn(p.z, 'zákazník', 'zákazníci', 'zákazníků')}, ${c}`;
};

// ——— pořádek ———
/** Věci, které přibyly doma, ať je přinesl kdokoliv. */
const PRIBYLO = /^(\+\d|Doma vyrobili|Doma přibylo: )/;
/** Počty, které se za víc dní sečtou. */
const SOUCET: [RegExp, (n: number) => string][] = [
  [/^Doma přibylo lidí: (\d+)$/, n => `Doma přibylo lidí: ${n}`],
  ...['', ', nebylo co jíst', ', nebylo čím topit', ', nebylo co jíst ani čím topit'].map(
    p => [new RegExp(`^Doma ubylo lidí: (\\d+)${p}$`), (n: number) => `Doma ubylo lidí: ${n}${p}`] as [RegExp, (n: number) => string]
  ),
  [/^V noci lidé opravili (\d+) stroj\S*$/, n => `V noci lidé opravili ${mn(n, 'stroj', 'stroje', 'strojů')}`]
];
/** Stav, který se den ode dne mění: platí jen poslední zpráva. */
const POSLEDNI =
  /^(Rádio: velká vánice|Rádio hlásí|Sklad je plný|Chybí jídlo|Parta nemá co jíst|Vědci hlásí: zítra|Vědci hlásí: zóna|Generátor stojí|Doma dochází \S+|Lidé doma mají hlad|Lidem doma je zima|Dluh roste)/;
/** Sečte a srovná zprávy: peníze, věci, a pak zbytek v pořadí, jak přišel. Srovnané zprávy nechá, jak jsou. */
export function srovnej(V: string[]): string[] {
  const P = new Map<string, Prijem>(),
    D = new Map<string, number>(),
    C = new Map<number, number>(),
    Z: { k: string; t: string }[] = [],
    cena = ([i, n]: [string, number]) => ITEMS[i].val * n;
  for (const l of V) {
    const p = penize(l);
    if (p) {
      const q = P.get(p.cs);
      if (!q) P.set(p.cs, p);
      else ((q.c += p.c), p.z != null && (q.z = (q.z || 0) + p.z));
      if (q && p.v) {
        const v = new Map(q.v || []);
        for (const [i, n] of p.v) v.set(i, (v.get(i) || 0) + n);
        q.v = [...v].sort((a, b) => cena(b) - cena(a));
      }
      continue;
    }
    const r = PRIBYLO.test(l) ? rozeber(l) : null;
    if (r?.L.length) {
      for (const [i, n] of r.L) D.set(i, (D.get(i) || 0) + n);
      continue;
    }
    const s = SOUCET.findIndex(q => q[0].test(l));
    if (s >= 0) {
      if (!C.has(s)) Z.push({ k: 's' + s, t: '' });
      C.set(s, (C.get(s) || 0) + +SOUCET[s][0].exec(l)![1]);
      continue;
    }
    const k = /velk(á|ou) vánic/.test(l) ? 'vanice' : POSLEDNI.exec(l)?.[0] || l,
      stara = Z.find(z => z.k === k);
    if (stara) stara.t = l;
    else Z.push({ k, t: l });
  }
  for (const [s, n] of C) Z.find(z => z.k === 's' + s)!.t = SOUCET[s][1](n);
  return [
    ...[...P.values()].filter(p => Math.abs(p.c) >= 0.5 || p.z).map(penizeCs),
    ...(D.size
      ? [
          [...D]
            .sort((a, b) => cena(b) - cena(a))
            .map(([i, n]) => `+${n} ${ITEMS[i].cs}`)
            .join(', ')
        ]
      : []),
    ...Z.map(z => z.t)
  ];
}

// ——— do skupin ———
export type Skupina = 'noc' | 'pozor' | 'lide' | 'nove';
/** Co se dělo potmě: nájezd a co po něm zbylo, patří k sobě. */
const NOC =
    / v noci (jich )?přiš|v noci si někdo|na ně posvítil|^(Rozbito|Shořelo|Odnesli|Snědli|Spálili|Odvezli|Odvedli|Zbylo po nich|Závora na dveřích|A vzala? si odstupné)|zmizelo: | odeš(el|la) v noci/,
  LIDE =
    /na nohou|odeš(el|la|li|lo)|odejít|přiš(el|la|li)|[Zz]ůstan|nastěhoval|lidí|člověk|[Ll]idé|opraven|opravili|obvaz|domlácen|se vrátil|naš(el|la) |[Zz]ajat|psaní|[Ss]oused|šediny|zrcadle|^Hlava|[Pp]lnovous|[Kk]očka|snídala|[Mm]aringot/;
/** „Lev Orlov si otevřel stánek“: komu se něco přihodilo. Města mají za jménem dvojtečku. */
const JMENO = /^\p{Lu}\p{Ll}+ \p{Lu}\p{Ll}+ (?!svítí)\p{Ll}/u;
export function skupina(l: string): Skupina {
  if (NOC.test(l)) return 'noc';
  if (ikonaZpravy(l)[1] === 'zle' && !/obvaz|domlácen/.test(l)) return 'pozor';
  if (/^(Trať|Parta .*se usadila|Přespolní|Na mapě|Na žádné mapě|Nový kraj|Vědci|Osad)|: trať /.test(l)) return 'nove';
  return LIDE.test(l) || JMENO.test(l) ? 'lide' : 'nove';
}
export interface Prehled {
  penize: Prijem[];
  /** kolik to dělá dohromady */ suma: number;
  prib: [string, number][];
  sk: Record<Skupina, string[]>;
}
/** Zprávy roztříděné pro okno. `noc` = kolik prvních řádků je vyprávění o noci: ta se nesčítají a zůstanou nahoře. */
export function prehled(V: string[], noc = 0): Prehled {
  const O: Prehled = { penize: [], suma: 0, prib: [], sk: { noc: V.slice(0, noc), pozor: [], lide: [], nove: [] } };
  for (const l of srovnej(V.slice(noc))) {
    const p = penize(l);
    if (p) (O.penize.push(p), (O.suma += p.c));
    else if (/^\+\d/.test(l) && rozeber(l).L.length) O.prib = rozeber(l).L;
    else O.sk[skupina(l)].push(l);
  }
  O.penize.sort((a, b) => b.c - a.c);
  return O;
}
