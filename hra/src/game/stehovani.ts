// Stěhování domova. Co se vejde do vagonů nebo na náklaďáky, jede s hráčem; zbytek zůstane v osadě, kterou převezme správce.
// Nic se cestou neztratí: co je zrovna naložené, leží v S.steh, a kdyby se hra uprostřed zavřela, vyloží se to při dalším spuštění.
import { prestehujPozvane } from './osudy';
import { dorovnejMapu } from './dalsikraj';
import { dorovnejPalandy } from './zarid';
import type { Hra } from './base';
import type { City, Sablona, St } from '../core/state';
import { pamatky } from './pamet';
import { S, add, mk, has, it, spend, stat, sviti, dayN, jeZam, um } from '../core/state';
import { nejedeSe } from './vanice';
import { mn } from '../core/rod';
import { ITEMS } from '../data/items';
import { NABIDKA } from '../data/cesta';
import type { Sit } from '../data/situace';
import { STATIONS } from '../data/rules';
import { Lozisko, STAVBY, Stavba } from '../data/vyroba';
import { AUT, NEJEDE, poKoleji } from '../data/auta';
import { misto, kMestu, jeMale, hlasMista, jeVlak } from '../data/mista';
import { VYSTAVISTE } from '../data/moskva';
import { STROJE, StrojKind } from '../world/stroje';
import { bytyPatra, jeDum, obytny } from '../world/domy';
import { naKolejich } from '../world/trat-mesta';
import type { Estate } from '../world/estate';
import type { P2 } from '../world/level';
import { Auto, objem, kapacita, naplneno, zabira } from './obchod';
import { svych } from './dvory';
import { naLane, planCesty, pocastiNe } from './doprava';
import { poKolejich, naTrati } from './koleje';
import { Yard, umiStavet } from './yard';
import { cenaStroje } from './vliv';
import { uklidit } from './mojeulice';
import { kusDvora, sablonaJde, postavSablonu } from './tovarna';
import { NADRZ, kdeStoji, klicZasuvek, vemKus } from './stanice';
import { PROPS, propBox } from '../world/props';
import type { Put } from '../world/interior';
import { domov, maDomov, postav } from './svet';
import { staneSeDomovem } from './osady';
import { prepocti, mista, V_MARINGOTCE } from './obyvatele';
import { zVagonu } from './vagon';
import { naVlaku } from './souprava';
import { remesloK } from '../data/remesla';
import { hodiny } from './nebe';
import { dozenDoOdjezdu, prestup } from './cestuj';
import { zapis } from './denik';
import { hosteJedou } from './tma';
import { stoji as darySem } from './dary';

/** Kolik beden uveze vagon a kolik půjčený náklaďák. */
export const VUZ = 60,
  NAKLADAK = 40;
/** Kolik vagonů utáhne lokomotiva od železničářů, kolik která vlastní a kolik řidičů se dá sehnat. */
const NAJEM = 14,
  TAHNE: Record<string, number> = { motorova: 2, parni: 16, vlak: 20, obrneny: 18, kolos: 26 },
  RIDICU = 16;
/** Kolik beden zabere auto na plošině. */
const PLOCHA: Record<string, number> = { kolo: 1, sane: 2, sobi: 3, ural: 5, ziguli: 10, uaz: 11, zil: 26, kamaz: 34 };

export type Co = 'vybava' | 'lide' | 'stroje' | 'auta' | 'sklad';
export interface Volba {
  /** kolik vagonů nebo půjčených náklaďáků; bez čísla tolik, aby se vešlo všechno */ vozu?: number;
  /** co zůstane tady */ bez?: Co[];
  /** hráč už je v cíli a doma nakládají bez něj */ zDaleka?: boolean;
  /** byt, který si hráč vybral sám: stojí v něm */ byt?: City['base'];
}
export interface Kus {
  id: Co | 'jmena';
  cs: string;
  ic: string;
  tip: string;
  /** kolik beden to je a kolik se jich veze */ chce: number;
  jede: number;
  /** kolik kusů je a kolik jich jede */ je: number;
  ks: number;
}
export interface StehPlan {
  kam: string;
  vlak: boolean;
  /** vlastní lokomotiva; null = půjčí ji železničáři */ auto: Auto | null;
  vozu: number;
  max: number;
  /** kolik vozů by stačilo na všechno */ dost: number;
  /** co uvezou vlastní náklaďáky v koloně */ svoje: number;
  kap: number;
  K: Kus[];
  /** čím se jede: věc, kolik jí chce, kolik jí je */ pal: [string, number, number];
  km: number;
  /** kolik z toho se jen veze na přívozu: tam motor stojí */ voda: number;
  den: number;
  /** vozy, které samy nejedou: po silnici zůstanou, kde stojí */ stoji: string[];
  /** vozy, které se v koloně jen vezou a samy nic neuvezou: psi a skútr bez sněhu */ veze: string[];
  /** vlastní vozy, které jedou samy */ jedou: Auto[];
  /** hráč už je v cíli: doma naložili bez něj a jedou za ním */ zDaleka: boolean;
  /** kolik místa na dvoře chce to, co se veze */ treba: number;
  /** byt, který si hráč vybral sám */ byt?: City['base'];
  /** proč to nejde */ ne: string;
}
// ——— co doma je ———
const skladM = (c: City) => (c.id === S.city ? S.store : (c.sklad ||= []));
/** Co ze dvora jde rozebrat a jinde zase postavit. Čemu hráč ještě nerozumí a co je rozbité, to nechá být. */
export const jdeVzit = (c: City) => ({
  M: (c.yard?.m || []).filter(m => STAVBY[m.k as Stavba] && umiStavet(m.k) && m.hp > 0),
  B: (c.yard?.b || []).filter(b => !b.u || umiStavet('podchod')),
  P: umiStavet('potrubi') ? c.yard?.tr || [] : []
});
/**
 * Nábytek, který jede s výbavou: od každé stanice její kus. Palandy podle stupně, i s těmi v komoře;
 * co v bytě stálo navíc, není výbava a zůstane, kde je.
 */
function kusyVybavy(c: City): { byt: string; p: Put; id: string }[] {
  const V: { byt: string; p: Put; id: string }[] = [];
  for (const [id, l] of Object.entries(c.stations)) {
    const byt = l && kdeStoji(c, id),
      k = STATIONS.find(s => s.id === id)?.prop,
      hl = byt && c.puts[byt]?.findLast(q => q.k === k);
    if (!byt) continue;
    if (hl) V.push({ byt, p: hl, id });
    if (id !== 'palanda') continue;
    const vKomore = (c.komora || []).filter(q => q.k === 'palanda').length,
      // napřed ty, které přibyly se stupni, a z bytu, kde stojí ta hlavní
      moje = (p: Put) => +(p.seed >= 100 && p.seed < 110),
      dalsi = c.own
        .flatMap(b => (c.puts[b] || []).filter(p => p.k === 'palanda' && p !== hl).map(p => ({ byt: b, p, id: '' })))
        .sort((a, b) => moje(b.p) - moje(a.p) || +(b.byt === byt) - +(a.byt === byt));
    V.push(...dalsi.slice(0, Math.max(0, l - 1 - vKomore)));
  }
  return V;
}
/** Co je v zásuvkách výbavy: jede to se skladem. */
const vZasuvkach = (c: City): St[] => kusyVybavy(c).flatMap(v => c.boxes[klicZasuvek(v.byt, v.p)] || []);
const plocha = (k: string) => {
  const d = STROJE[k as StrojKind];
  return d ? d.w * d.d : 1;
};
const silnicni = (a: Auto) => !poKoleji(a.t) && !['lod', 'an2'].includes(a.t);
/** Jede po svých? Stejná mez jako na mapě: s čím se nedá vyjet na cestu, to neodveze ani domácnost. */
const jedeSam = (a: Auto) => a.st >= NEJEDE;
/** Něco v koloně uveze? Kolona jede po silnici na benzín: psi a co potřebuje sníh, když žádný není, se jen vezou. */
const vKolone = (a: Auto, od: string, kam: string) => !it(AUT[a.t]?.pali?.[0] || 'kanystr').food && !pocastiNe(a, od, kam);
/** Kdy se tam dorazí: na nové místo se přijíždí až za svítání. */
export const prijezdSteh = (P: StehPlan) => svitani(S.t + P.den * 1440, P.kam);
const doma = (c: City) => ((S.auta || []) as Auto[]).filter(a => a.kde === c.id && !a.trasa && !a.vrak);
// ——— dá se tam bydlet ———
const BYD = new Map<string, boolean>();
/** Je v tom místě byt nebo domek, kde by se dalo začít? */
export function daSeBydlet(id: string): boolean {
  const c = S.cities[id];
  if (!c || hlasMista(id) || id === VYSTAVISTE) return false;
  // ve městě se bydlet dá vždycky (hlídá to test:slibdomova); stavět kvůli tomu celé město by okno zdrželo
  if (maDomov(c) || !jeMale(id)) return true;
  const k = c.seed + id;
  if (!BYD.has(k)) BYD.set(k, bydliste(postav(c)).length > 0);
  return BYD.get(k)!;
}
const bydliste = (E: Estate) =>
  E.entries.filter(e => E.blds[e.b] && (obytny(E.blds[e.b]) || jeDum(E.blds[e.b])) && bytyPatra(E.blds[e.b], e.sec, 0).length);
/** Hra tak, jak by vypadala v jiném městě: stačí na otázky, kdo tam kde bydlí. Dům se staví dlouho, poslední se pamatuje. */
let jinde: { c: City; seed: number; E: Estate } | null = null;
function odtud(G: Hra, c: City): Hra {
  if (c.id === S.city) return G;
  if (jinde?.c !== c || jinde.seed !== c.seed) jinde = { c, seed: c.seed, E: postav(c) };
  return Object.create(G, { c: { value: c }, city: { value: jinde.E } });
}
/** Prázdný byt, do kterého by se v tom místě dalo opravdu nastěhovat. */
export function bytV(G: Hra, id: string): City['base'] | null {
  const c = S.cities[id];
  if (!c || !daSeBydlet(id)) return null;
  if (maDomov(c)) return c.base;
  const H = odtud(G, c);
  for (const e of bydliste(H.city)) {
    const b = volnyByt(H, e.b, e.sec);
    if (b) return b;
  }
  return null;
}
/** Kam by se dalo přestěhovat: všude, kde hráč byl a kde stojí nějaký dům. */
export const kamJde = () => Object.keys(S.cities).filter(id => id !== domov() && daSeBydlet(id));

// ——— plán ———
export function planSteh(G: Hra, kam: string, v: Volba = {}): StehPlan {
  const c = S.cities[domov()],
    od = c?.id || S.city,
    bez = v.bez || [],
    kol = c ? poKolejich(od, kam) : null,
    A = c ? doma(c) : [],
    vlak = !!kol,
    zDaleka = v.zDaleka ?? (S.city === kam && kam !== od),
    P: StehPlan = {
      kam,
      vlak,
      zDaleka,
      auto: null,
      vozu: 0,
      max: 0,
      dost: 0,
      svoje: 0,
      kap: 0,
      K: [],
      pal: ['uhli', 0, 0],
      km: kol?.km || 0,
      voda: 0,
      den: 0,
      stoji: [],
      veze: [],
      jedou: [],
      treba: 0,
      byt: v.byt,
      ne: ''
    };
  if (!c) return { ...P, ne: 'Nejdřív musíš někde bydlet' };
  if (kam === od) return { ...P, ne: 'Tady už bydlíš' };
  const D = jdeVzit(c);
  P.treba = bez.includes('stroje') ? 0 : D.M.length * 7 + D.B.length;
  const // kdo je s hráčem v cíli, ten se už nikam neveze
    jmen = c.crew.length + (zDaleka ? 0 : S.parta.length),
    vyb = Object.values(c.stations).reduce((a, n) => a + n * 2, 0),
    // co kolonu samo netáhne, zabere na korbě místo i s nákladem
    vezene = vlak ? [] : A.filter(a => silnicni(a) && jedeSam(a) && !vKolone(a, od, kam)),
    str = Math.ceil(D.M.reduce((a, m) => a + plocha(m.k) * 0.9, 0) + D.B.length * 0.12 + D.P.length * 0.08),
    // na plošinu se vejde i vrak, který visí na laně za autem
    Au = A.filter(silnicni).flatMap(a => [a, ...(vlak ? [naLane(a, od) || []].flat() : [])]),
    kus = (id: Kus['id'], cs: string, ic: string, chce: number, je: number, tip: string): Kus => ({ id, cs, ic, chce, je, tip, jede: 0, ks: 0 });
  P.K = [
    zDaleka
      ? kus('jmena', 'Tvoji lidé', 'people', jmen, jmen, 'Kdo zůstal doma a má jméno. Naloží a přijede za tebou.')
      : kus('jmena', 'Ty a tvoji', 'people', jmen, jmen + 1, 'Parta a každý, kdo má jméno. Bez nich se nejede.'),
    kus(
      'vybava',
      'Výbava bytu',
      'hammer',
      vyb,
      Object.keys(c.stations).length,
      'Kamna, ponk a co sis doma postavil. V novém bytě to bude hned stát.'
    ),
    kus('lide', 'Obyvatelé', 'home', c.lidi || 0, c.lidi || 0, 'Kdo pojede, dostane střechu nad hlavou. Kdo zůstane, bude žít v osadě.'),
    kus(
      'stroje',
      'Dvůr',
      'gears',
      str,
      D.M.length || D.B.length + D.P.length,
      'Stroje, pásy i proud se rozeberou a na novém dvoře zase postaví. Co je rozbité, zůstane.'
    ),
    ...(vlak && Au.length
      ? [
          kus(
            'auta',
            'Auta na plošinách',
            'truck',
            Au.reduce((a, q) => a + (PLOCHA[q.t] || 10), 0),
            Au.length,
            'Pojedou s sebou, i s nákladem.'
          )
        ]
      : []),
    ...(vezene.length
      ? [
          kus(
            'auta',
            'Na korbě',
            'truck',
            Math.ceil(vezene.reduce((a, q) => a + (PLOCHA[q.t] || 10) + zabira(q), 0)),
            vezene.length,
            'Kolona jede po silnici na benzín. Psi a co potřebuje sníh se jen vezou, i se svým nákladem.'
          )
        ]
      : []),
    kus('sklad', 'Sklad', 'crate', 0, 0, 'Napřed jídlo a topení, pak to nejcennější. Co se nevejde, zůstane v osadě a jde poslat trasou.')
  ];
  // ——— čím se jede ———
  let zas = bez.includes('vybava') ? [] : vZasuvkach(c);
  /** Co by se vezlo ze skladu, až se z něj vezme palivo; s věcmi, které jsou v zásuvkách výbavy. */
  const naklad = (pal: [string, number, number?], V: Auto[] = jedouci()) => [...poPalivu(skladM(c), pal, c, V, zDaleka), ...zas],
    chce = P.K.filter(k => k.id === 'jmena' || !bez.includes(k.id)).reduce((a, k) => a + k.chce, 0),
    N = Au.filter(a => jedeSam(a) && vKolone(a, od, kam)),
    /** Čí náklad smí zaplatit palivo: vozy, které samy jedou. */
    jedouci = () => (P.auto ? [P.auto] : vlak ? [] : N),
    /** Kolik vozů stačí. Palivo na cestu se spálí ze skladu, tak pro něj nikdo další vagon nepřipojí. */
    staci = (nej: number, uveze: (n: number) => number, pal: (n: number) => [string, number], V: (n: number) => Auto[] = jedouci) => {
      let n = nej;
      while (n < 400 && chce + (bez.includes('sklad') ? 0 : naplneno(naklad(pal(n), V(n)))) > uveze(n) + 1e-6) n++;
      return n;
    };
  if (vlak) {
    const Ms = A.filter(a => TAHNE[a.t] && jedeSam(a)).sort((a, b) => TAHNE[b.t] - TAHNE[a.t]),
      M = Ms[0],
      palL = (a: Auto | null, vozu: number): [string, number] => {
        const [i, n] = AUT[a?.t || 'parni'].pali || AUT.parni.pali!;
        return [i, Math.max(1, Math.ceil(Math.pow(P.km / 100, 0.8) * n * (0.25 + 0.055 * vozu)))];
      },
      // vlastní lokomotiva, když tolik vagonů utáhne; jinak ji půjčí železničáři a vlastní jede na konci. Přednost má ta, pro kterou je palivo
      tahne = (n: number) => {
        const L = Ms.filter(a => TAHNE[a.t] >= n);
        return (
          L.find(a => {
            const [i, k] = palL(a, n);
            return maPaliva(i, c, [a], zDaleka) >= k;
          }) ||
          L[0] ||
          null
        );
      },
      pal = (vozu: number) => palL(tahne(vozu), vozu);
    P.dost = staci(
      1,
      n => n * VUZ,
      pal,
      n => [tahne(n) || []].flat()
    );
    P.max = Math.max(NAJEM, M ? TAHNE[M.t] : 0);
    P.vozu = Math.min(P.max, Math.max(1, v.vozu ?? P.dost));
    P.auto = tahne(P.vozu);
    P.kap = P.vozu * VUZ;
    P.pal = [...pal(P.vozu), 0];
    P.den = P.km / 520 + 0.4;
  } else {
    P.stoji = Au.filter(a => !jedeSam(a)).map(a => AUT[a.t].cs);
    P.svoje = N.reduce((a, q) => a + Math.max(0, kapacita(q) - zabira(q)), 0);
    // jen jestli se tam dá dojet: kolik lidí se vejde, to se počítá z celé kolony
    const c2 = planCesty(G, kam, { id: '~', t: 'zil', kde: od, st: 100, up: [], nak: [] } as Auto, od, false, true);
    if (c2.ne) return { ...P, km: c2.km, ne: nejedeSe(od, kam) ? c2.ne : 'Po zemi se tam nedá dojet' };
    P.km = c2.km;
    P.voda = Math.min(c2.km, c2.voda || 0);
    // motor běží jen po souši a jen tomu, kdo ho má: na kole a na přívozu se nic nespálí
    const zem = P.km - P.voda,
      motoru = N.filter(a => AUT[a.t].pali).length,
      pal = (n: number): [string, number] => [
        'kanystr',
        zem > 0 && n + motoru ? Math.max(1, Math.ceil(Math.pow(zem / 100, 0.85) * 0.34 * (n + motoru))) : 0
      ];
    P.dost = staci(0, n => P.svoje + n * NAKLADAK, pal);
    P.max = RIDICU;
    P.vozu = Math.min(P.max, Math.max(N.length ? 0 : 1, v.vozu ?? P.dost));
    P.kap = P.svoje + P.vozu * NAKLADAK;
    P.pal = [...pal(P.vozu), 0];
    // kdo jede jen na kole, jede tak rychle jako kolo
    const sam = !P.vozu && !motoru && N[0] ? planCesty(G, kam, N[0], od, false, true) : null;
    P.den = (sam && !sam.ne ? Math.max(sam.den, c2.den) : c2.den) * 1.1 + 0.4;
  }
  P.jedou = jedouci();
  P.pal[2] = maPaliva(P.pal[0], c, P.jedou, zDaleka);
  // výbava, která se nevejde, zůstane i s tím, co je v ní
  if (P.K[0].chce + P.K[1].chce > P.kap + 1e-6) zas = [];
  const L2 = naklad(P.pal),
    sklad = P.K.find(k => k.id === 'sklad')!;
  sklad.chce = naplneno(L2);
  sklad.je = L2.reduce((a, s) => a + s.n, 0);
  // ——— co se vejde ———
  let volno = P.kap;
  for (const k of P.K) {
    if (k.id !== 'jmena' && bez.includes(k.id)) continue;
    if (k.chce <= volno + 1e-6) ((k.jede = k.chce), (k.ks = k.je));
    else if (k.id === 'lide' || k.id === 'sklad') {
      // půl člověka se nesveze: co po celých lidech zbude, to je místo pro sklad
      k.jede = k.id === 'lide' ? Math.max(0, Math.floor(volno + 1e-6)) : Math.max(0, volno);
      k.ks = k.id === 'lide' ? k.jede : nalozit(L2, volno)[0].reduce((a, s) => a + s.n, 0);
    }
    volno -= k.jede;
  }
  if (P.K.some(k => k.id === 'auta' && k.ks)) P.veze = vezene.map(a => AUT[a.t].cs);
  P.ne = nejde(G, P, c);
  return P;
}
/** Uhlí jde nahradit dřevem, benzín naftou; obojího je pak třeba víc. */
const NAHRADA: Record<string, [string, number]> = { uhli: ['drevo', 3], kanystr: ['ropa', 10] };
const maPaliva = (i: string, c: City, vozy: Auto[] = [], zDaleka = false) => {
  const z = (x: string) =>
      ITEMS[x] ? [skladM(c), ...(c.id === S.city && !zDaleka ? [S.inv] : []), ...vozy.map(a => a.nak)].reduce((a, L) => a + vlastni(L, x), 0) : 0,
    n = NAHRADA[i];
  return z(i) + (n ? Math.floor(z(n[0]) / n[1]) : 0);
};
/** Kolik z té hromady je hráčovo a smí do nádrže. Svěřený náklad není palivo, ať leží kdekoliv. */
const vlastni = (L: St[], i: string) => Math.max(0, Math.floor(svych(L, i)));
/** Co ve skladu zbude, až se z něj vezme palivo na cestu. Bere se stejně jako při placení: sklad, batoh, naložené vozy, a nakonec náhradní. */
function poPalivu(L: St[], [i, n]: [string, number, number?], c: City, vozy: Auto[], zDaleka: boolean): St[] {
  const o = L.map(s => ({ ...s })),
    jinde = (x: string) => (c.id === S.city && !zDaleka ? vlastni(S.inv, x) : 0) + vozy.reduce((a, v) => a + vlastni(v.nak, x), 0),
    q = NAHRADA[i],
    m = Math.min(n, vlastni(L, i));
  if (m) spend([o], i, m);
  const zb = n - m - jinde(i);
  if (q && zb > 0) spend([o], q[0], Math.min(vlastni(L, q[0]), zb * q[1]));
  return o;
}
function zaplatPalivo([i, n]: [string, number, number], vozy: Auto[] = [], /** batoh má hráč jinde */ bezBatohu = false) {
  let zb = n;
  const ber = (x: string, k: number) => {
      for (const L of [S.store, ...(bezBatohu ? [] : [S.inv]), ...vozy.map(a => a.nak)]) {
        const m = Math.min(k, vlastni(L, x));
        if (m > 0 && spend([L], x, m)) k -= m;
      }
      return k;
    },
    q = NAHRADA[i];
  zb = ber(i, zb);
  if (q && zb > 0) ber(q[0], zb * q[1]);
}
function nejde(G: Hra, P: StehPlan, c: City): string {
  if (!S.cities[P.kam]) return 'Nejdřív se tam podívej';
  if (hlasMista(P.kam) || !daSeBydlet(P.kam)) return 'Není tam kde bydlet';
  if (S.uvod) return 'Napřed se tady zabydli';
  if (P.zDaleka) {
    // na peróně čekáš ty: někdo jiný musí doma rozebrat dvůr a naložit
    if (!c.crew.length && !c.lidi) return 'Doma není nikdo, kdo by naložil';
  } else if (S.city !== c.id) return naVlaku() ? 'Nejdřív vystup z vlaku' : 'Rozhodni se doma, nebo až na místě';
  if (G.rd) return 'Na dvoře se bojuje';
  // vlak ve vánici nevyjede nikdy, po silnici projede ten, kdo to v závějích umí
  const van = (P.vlak || !um('rizSnih')) && nejedeSe(c.id, P.kam);
  if (van) return van;
  if (!bytV(G, P.kam)) return 'Všude tam už někdo bydlí';
  if (P.K[0].jede < P.K[0].chce) return `Tvoji lidé se nevejdou, přidej ${P.vlak ? 'vagon' : 'náklaďák'}`;
  if (P.pal[2] < P.pal[1]) return `Chybí ${it(P.pal[0]).cs.toLowerCase()}, ještě ${P.pal[1] - P.pal[2]}×`;
  return '';
}
/** Kde je první světlo po cestě: na nové místo se přijíždí za svítání. */
export function svitani(t: number, kam = S.city): number {
  // slunce vychází podle místa, kam se jede, a každý den jindy
  for (let den = Math.floor(t / 1440); ; den++) {
    const r = den * 1440 + (hodiny(misto(kam)?.lat, den + 1).up ?? 8.2) * 60 + 6;
    if (r >= t) return r;
  }
}
/** Rozdělí sklad na to, co se vejde, a co zůstane. Napřed něco k topení a k jídlu, pak to, co má na bednu největší cenu. */
export function nalozit(L: St[], kap: number): [St[], St[]] {
  const J: St[] = [],
    zb = new Map(L.map(s => [s, s.n])),
    vem = (s: St, max: number) => {
      const o = objem(s.i),
        n = Math.min(zb.get(s)!, max, o > 0 ? Math.floor(kap / o + 1e-6) : 1e9);
      if (n <= 0) return 0;
      zb.set(s, zb.get(s)! - n);
      kap -= n * o;
      const j = J.find(q => q === s || (q as any).__s === s);
      if (j) j.n += n;
      else J.push(Object.defineProperty({ ...s, n }, '__s', { value: s, enumerable: false }));
      return n;
    };
  let uhli = 40,
    jidla = 30;
  for (const s of L) {
    if (['uhli', 'drevo'].includes(s.i)) uhli -= vem(s, uhli);
    else if (it(s).cat === 'jidlo') jidla -= vem(s, jidla);
  }
  const cena = (s: St) => (jeZam(s) ? 1e6 : 0) + it(s).val / Math.max(0.004, objem(s.i));
  for (const s of L.slice().sort((a, b) => cena(b) - cena(a))) vem(s, 1e9);
  return [J.map(s => ({ ...s })), L.filter(s => zb.get(s)! > 0).map(s => ({ ...s, n: zb.get(s)! }))];
}

// ——— nakládání ———
/** Rozebere dvůr: materiál padá do S.store, vrátí, jak byl dvůr poskládaný. */
function seberDvur(G: Hra, c: City): Sablona | null {
  const Y = G.yard,
    { M, B, P } = jdeVzit(c),
    kus = kusDvora(
      G,
      M,
      B,
      P.map(k => [k % 1000, Math.floor(k / 1000)] as [number, number])
    );
  // na novém dvoře to budou pořád tytéž stroje, ne nově postavené
  kus?.s.m.forEach((q, j) => ((q.nv = M[j].nv), (q.sl = M[j].sl)));
  for (const o of [...M, ...B]) Y.take(o.x, o.z, true);
  if (P.length) {
    const jen = new Set(P);
    c.yard!.tr = (c.yard!.tr || []).filter(k => !jen.has(k));
    for (const [i, n] of cenaStroje('potrubi')) add(S.store, mk(i, n * P.length));
  }
  Y.index();
  return kus?.s || null;
}
/** Naloží a odjede: od téhle chvíle je všechno v S.steh a hráč stojí v novém městě. Vrátí, co se povedlo. */
export interface Vylozeno {
  /** podle čeho se opravdu jelo: z dálky se to přepočítá až doma */ P: StehPlan;
  nov: boolean;
  od: string;
  d0: number;
  lidi: number;
  stroju: number;
  /** stroje, na které na novém dvoře není místo: leží rozebrané ve skladu a jako šablona */ rozebrano: number;
  beden: number;
  zustalo: number;
}
export function prestehuj(G: Hra, P: StehPlan): Vylozeno | null {
  // z dřívějška může něco čekat na vyložení
  dolozSteh(G);
  const v0: Volba = { vozu: P.vozu, bez: P.K.filter(k => !k.jede && k.chce).map(k => k.id as Co), zDaleka: P.zDaleka, byt: P.byt };
  if (P.ne || planSteh(G, P.kam, v0).ne) return null;
  const od = S.t;
  if (P.zDaleka) {
    // hra se na chvíli podívá domů, rozebere a naloží to tam, a pak se vrátí za hráčem
    const tu = S.city;
    G.zapisKde();
    if (G.floor) G.packSeen();
    prestup(G, domov(), od, true);
    dozenDoOdjezdu(G, od, 'než se nakládalo');
    P = planSteh(G, tu, v0);
    if (P.ne) {
      prestup(G, tu, od, true);
      return null;
    }
  }
  const o = G.c,
    d0 = dayN(),
    k = (id: Kus['id']) => P.K.find(q => q.id === id),
    jede = (id: Kus['id']) => !!k(id)?.ks,
    byt = novyByt(G, P)!;
  zaplatPalivo(P.pal, P.jedou, P.zDaleka);
  const sklad = S.store,
    vyb = jede('vybava') ? kusyVybavy(o) : [];
  for (const { byt: b, p } of vyb) {
    const q = vemKus(o, b, o.puts[b].indexOf(p));
    // do čeho se nikdo nepodíval, to se vysype až teď
    const d = PROPS[p.k] as { box?: string; cs: string };
    if (q.plny && d.box) q.obsah = G.roll({ id: '', kind: p.k, cs: d.cs, x: 0, z: 0, w: 1, d: 1, tbl: d.box, seed: p.seed });
    for (const s of q.obsah || []) add(sklad, s);
  }
  S.store = [];
  const dvur = jede('stroje') ? seberDvur(G, o) : null,
    mat = S.store,
    // co se našlo v zásuvkách až při nakládání, tomu patří místo, které ještě zbývá
    volno = P.kap - P.K.reduce((a, q) => a + (q.id === 'sklad' ? 0 : q.jede), 0),
    [bere, zbyde] = jede('sklad') || !k('sklad')!.chce ? nalozit(sklad, Math.max(k('sklad')!.jede, volno)) : [[], sklad];
  S.store = zbyde;
  const H = (S.steh = {
    kam: P.kam,
    od: o.id,
    byt,
    L: [...bere, ...mat],
    lidi: k('lide')?.ks || 0,
    deti: 0,
    odk: o.lidiOd,
    stan: {} as Record<string, number>,
    kusy: dvur ? [dvur] : [],
    lim: o.lim,
    min: o.min,
    komora: undefined as typeof o.komora,
    pal: undefined as number | undefined,
    benz: undefined as number | undefined
  });
  hosteJedou(o.id, P.kam, H.lidi, o.lidi || 0);
  // děti jedou s rodiči
  if (o.deti) {
    H.deti = Math.min(o.deti, H.lidi);
    o.deti -= H.deti;
  }
  o.lidi = Math.max(0, (o.lidi || 0) - H.lidi);
  if (o.vagon) o.vagon.n = Math.min(o.vagon.n, o.lidi);
  // kdo odjel, po tom tu prázdná maringotka nezůstane
  srovnejMaringotky(o);
  if (jede('vybava')) {
    for (const [id, l] of Object.entries(o.stations)) if (l) H.stan[id] = l;
    H.pal = vyb.filter(v => !v.id).length;
    // co je v nádrži, jede s agregátem
    if (H.stan.generator) {
      H.benz = o.benz;
      delete o.benz;
    }
    o.stations = {};
    o.stan = {};
    H.komora = o.komora;
    delete o.komora;
  }
  // trofeje, zbraně ze zdí a kouty party se nenechávají nikde
  H.komora = [...pamatky(o), ...(H.komora || [])];
  for (const a of doma(o))
    if (silnicni(a) ? (P.vlak || (jedeSam(a) && !vKolone(a, o.id, P.kam)) ? jede('auta') : jedeSam(a)) : poKoleji(a.t) && P.vlak) {
      // co visí na laně, jede taky: za autem, nebo na plošině vedle něj
      const vrak = naLane(a, o.id);
      if (vrak) vrak.kde = P.kam;
      a.kde = P.kam;
    }
  for (const d of S.dodavky || []) if (d.kam === o.id) d.kam = P.kam;
  S.t = prijezdSteh(P);
  if (G.floor) G.packSeen();
  const nov = prestup(G, P.kam, od, P.zDaleka);
  if (!P.zDaleka) dozenDoOdjezdu(G, od);
  const v = vyloz(G)!;
  // starý dvůr dál jede jen s tím, co v něm zůstalo
  if (dvur) {
    delete o.tok;
    delete o.tokM;
    delete o.tokV;
    delete o.tokK;
    delete o.tokH;
    delete o.tokR;
    delete o.zlom;
  }
  stat('stehovani');
  zapis('home', `Nový domov: ${misto(P.kam)!.cs}`);
  return { P, nov, od: o.id, d0, beden: Math.round(naplneno(bere)), zustalo: Math.round(naplneno(zbyde)), ...v };
}

// ——— začít tady a nic nevozit ———
/** Proč se domov nedá mít hned tady; '' = jde. Nic se nepoveze, tak stačí být na místě a mít tu zabydlený byt. */
export function tadyNe(G: Hra): string {
  const d = domov();
  if (!d || !S.cities[d]) return 'Nejdřív musíš někde bydlet';
  if (naVlaku()) return 'Nejdřív vystup z vlaku';
  const c = S.cities[S.city];
  if (!c || c.id === d) return 'Tady už bydlíš';
  if (S.uvod) return 'Napřed se zabydli doma';
  if (!daSeBydlet(c.id)) return 'Není tu kde bydlet';
  if (G.rd) return 'Na dvoře se bojuje';
  return maDomov(c) ? '' : 'Nejdřív tu zabydli prázdný byt';
}
/** Co všechno by ve starém domově zůstalo. */
export function zustane() {
  const c = S.cities[domov()];
  return {
    kdo: c?.crew.map(q => q.name.split(' ')[0]) || [],
    lidi: c?.lidi || 0,
    stroju: c?.yard?.m.length || 0,
    beden: c ? Math.round(naplneno(skladM(c))) : 0
  };
}
/**
 * Domov je odteď tady, hned a zadarmo: s hráčem je jen ten, koho si přivezl. Nic se nestěhuje a nic se neztratí,
 * ze starého domova je osada i s těmi, kdo v něm zůstali.
 */
export function zacniTady(G: Hra): boolean {
  // z dřívějška může něco čekat na vyložení
  dolozSteh(G);
  if (tadyNe(G)) return false;
  const n = G.c,
    o = S.cities[domov()],
    k = S.kram;
  // krám si hráč otevře i tady, zboží z regálů ale zůstane, kde je
  if (k && k.m === o.id) for (const s of k.Z.splice(0)) add(skladM(o), s);
  staneSeDomovem(n, true);
  // první dny je na novém místě klid
  n.klidDo = Math.max(n.klidDo || 0, dayN() + 4);
  G.yard.setZone();
  dorovnejMapu(n);
  prepocti(G);
  G.yv.relight = true;
  stat('stehovani');
  zapis('home', `Nový domov: ${misto(n.id)!.cs}`);
  return true;
}

// ——— vykládání ———
/**
 * Když se hra zavřela uprostřed stěhování: v cíli se vyloží, co přijelo. Dřív se dalo vyrazit i tam, kde nebyl volný byt;
 * náklad pak ležel v cíli, a lidé, výbava i dvůr visely ve vzduchu. Ti se vrátí domů, jakmile je tam i hráč.
 */
export function dolozSteh(G: Hra) {
  const H = S.steh;
  if (!H) return;
  // náklad ze starší hry už v cíli leží, podruhé se nepřipíše
  if (!H.byt) H.L = [];
  if (S.city === H.od && maDomov(G.c)) {
    hosteJedou(H.kam, H.od, 1, 1);
    H.kam = H.od;
  }
  vyloz(G);
}
/** Vyloží, co přijelo: byt, výbavu, lidi i dvůr. Hráč zůstane stát doma v bytě. Jinde než v cíli se nevykládá nic. */
export function vyloz(G: Hra): { lidi: number; stroju: number; rozebrano: number } | null {
  const H = S.steh;
  if (!H || S.city !== H.kam) return null;
  const n = G.c,
    v = { lidi: H.lidi, stroju: 0, rozebrano: 0 };
  // co se složí, to už na cestě není: podruhé se to nepřipíše, ať se hra načte kolikrát chce
  for (const s of H.L.splice(0)) add(S.store, s);
  if (!maDomov(n)) {
    // do bytu, který stál v plánu; kdyby ho mezitím někdo obsadil, do nejbližšího podobného
    const b =
      H.byt && jeVolny(G, H.byt)
        ? H.byt
        : vyberByt(
            G,
            H.lidi,
            H.kusy.reduce((a, s) => a + s.m.length * 7 + s.b.length, 0)
          ) || H.byt;
    if (b) {
      n.base = b;
      n.own.push([b.b, b.sec, b.floor, b.flat].join('/'));
      n.dead[[b.b, b.sec, b.floor, b.flat].join('/')] = 1;
    }
  }
  if (!maDomov(n)) return null;
  staneSeDomovem(n);
  // každé město má svoje meze: starý dvůr jede dál podle svých
  if (H.lim && !n.lim) n.lim = { ...H.lim };
  if (H.min && !n.min) n.min = { ...H.min };
  n.lidi = (n.lidi || 0) + H.lidi;
  if (H.deti) n.deti = (n.deti || 0) + H.deti;
  if (H.lidi) prestehujPozvane(H.od, n.id, H.lidi);
  // kdo se stěhuje, ten se o sebe umí postarat stejně jako doma
  if (H.odk != null) n.lidiOd = Math.min(n.lidiOd ?? H.odk, H.odk);
  n.lidiMax = Math.max(n.lidiMax || 0, n.lidi);
  // první dny je na novém místě klid
  n.klidDo = Math.max(n.klidDo || 0, dayN() + 4);
  G.yard.setZone();
  G.enterFloor(n.base.b, n.base.sec, n.base.floor, 'domu');
  // kolik paland se tu musí objevit navíc: co přijelo vedle té hlavní, a když ji zastane kus, který tu už stál, tak i ona sama
  const pal = H.pal != null && H.stan.palanda && !n.stations.palanda ? H.pal + (G.zaklad('palanda') ? 1 : 0) : 0;
  for (const [id, l] of Object.entries(H.stan)) vybavBy(G, id, l);
  prelejNadrz(n, H.benz);
  if (H.komora?.length) n.komora = [...H.komora, ...(n.komora || [])];
  dorovnejPalandy(G, n.stations.palanda ? pal : 0);
  // mapa přijela až teď s výbavou: svítí na ní i nový domov
  dorovnejMapu(n);
  G.rebuild();
  prepocti(G);
  n.vag = Math.max(0, Math.ceil((n.lidi - mista({ ...n, vag: 0 })) / V_MARINGOTCE)) || undefined;
  for (const s of H.kusy) {
    const [a, b] = rozloz(G, s);
    v.stroju += a;
    v.rozebrano += b;
  }
  G.yv.relight = true;
  delete S.steh;
  return v;
}
/** Postaví přivezenou stanici. Když tu už jedna stojí, platí ta lepší a z druhé je materiál. */
function vybavBy(G: Hra, id: string, l: number) {
  const c = G.c,
    st = STATIONS.find(s => s.id === id);
  if (!st) return;
  const byla = c.stations[id] || 0,
    zpet = (n: number) => {
      // první kanystr je náplň do nádrže, ne materiál: co v ní zbylo, přelije se zvlášť
      for (let i = 0; i < n; i++) for (const [x, k] of st.cost[i] || []) if (i || x !== 'kanystr') add(S.store, mk(x as string, k as number));
    };
  if (!byla && !G.placeStation(id)) return zpet(l);
  c.stations[id] = Math.max(byla, l);
  if (byla) zpet(Math.min(byla, l));
}
/** Přivezený benzín: do nádrže se vejde jeden kanystr, co je nad to, zůstane v kanystrech ve skladu. */
function prelejNadrz(c: City, b?: number) {
  if (b == null) return;
  // méně než jeden den není benzín, jen značka, že dnešek ještě doběhne: ta se nesčítá
  const cely = (x = 0) => (x < 1 ? 0 : x),
    dnes = b > 0 || !!c.benz;
  let vse = cely(b) + cely(c.benz);
  while (vse > NADRZ || (vse >= NADRZ && !c.stations.generator)) {
    add(S.store, mk('kanystr', 1));
    vse -= NADRZ;
  }
  if (c.stations.generator) c.benz = vse || (dnes ? 0.5 : 0);
}
/** Který byt vybrat: kus rovného dvora pro stroje, haldy na dosah, byty pro lidi a k nádraží kousek. */
export function vyberByt(G: Hra, lidi: number, treba: number): City['base'] | null {
  const E = G.city,
    L = E.lvl,
    s0: P2 = E.start || [E.w / 2, E.h / 2],
    nad: P2 = E.trat ? (([a, s]: P2) => (E.trat!.svisle ? [s, a] : [a, s]) as P2)([(E.trat.an[0] + E.trat.an[1]) / 2, E.trat.nast[0]]) : s0,
    V: { s: number; b: City['base'] }[] = [];
  for (const e of bydliste(E)) {
    const B = E.blds[e.b],
      pater = Math.min(B.top?.[e.sec] ?? B.floors, 9),
      [ox, oz] = e.out;
    let rovno = 0,
      bytu = 0;
    for (let z = oz - 32; z <= oz + 32; z += 3)
      for (let x = ox - 32; x <= ox + 32; x += 3)
        if (Math.hypot(x - ox, z - oz) < 33 && L.in(x, z) && !L.solid[L.i(x, z)] && !naKolejich(E, x, z)) rovno += 9;
    for (let f = 0; f < pater; f++) bytu += bytyPatra(B, e.sec, f).length;
    const byt = volnyByt(G, e.b, e.sec);
    if (!byt) continue;
    V.push({
      s:
        Math.min(1, rovno / Math.max(700, treba * 2.2)) * 30 +
        Math.min(4, new Set(G.haldyU(e.b, e.sec, true).map(h => h.k)).size) * 9 +
        Math.min(1, bytu / Math.max(4, lidi / 3)) * 14 -
        Math.hypot(ox - nad[0], oz - nad[1]) / 9,
      b: byt
    });
  }
  return V.sort((a, b) => b.s - a.s)[0]?.b || null;
}
/** Je byt pořád prázdný? */
const jeVolny = (G: Hra, { b, sec, floor, flat }: City['base']) =>
  !['domovnik', 'lide'].includes(G.occZaklad(b, sec, floor, flat)) && !G.c.adr?.[`${b}/${sec}/${floor}/${flat}`];
/** Kde se bude bydlet: byt, který si hráč vybral, jinak ten, kolem kterého se vejde, co se veze. */
export function novyByt(G: Hra, P: StehPlan): City['base'] | null {
  const c = S.cities[P.kam];
  if (!c) return null;
  const H = odtud(G, c);
  if (P.byt && jeVolny(H, P.byt)) return P.byt;
  return (!maDomov(c) && vyberByt(H, P.K.find(k => k.id === 'lide')?.ks || 0, P.treba)) || bytV(G, P.kam);
}
export interface Okolo {
  /** na kolika polích kolem domova jde stavět, i po úklidu */ pole: number;
  /** ložiska, ke kterým dosáhne rypadlo, a kolik jich je */ haldy: [Lozisko, number][];
  /** v kolika domech se dá bydlet */ domu: number;
}
let okolo: { k: string; c: City; o: Okolo }[] = [];
/** Co by bylo kolem domova v bytě `b`: počítá se ze stejné ulice a stejnými pravidly, podle kterých se pak staví. */
export function okoloDomu(G: Hra, id: string, b: City['base']): Okolo {
  const c = S.cities[id],
    moje = Object.keys(c.houses).filter(k => c.houses[k].mine),
    k = [id, c.seed, b.b, b.sec, moje, dayN()].join();
  const bylo = okolo.find(q => q.k === k && q.c === c);
  if (bylo) return bylo.o;
  const H = odtud(G, c),
    E = H.city,
    // dvůr nanečisto: nic na něm nestojí a nic se z něj neuloží
    Y = new Yard({ ...c, base: b, yard: { m: [], b: [], n: 1, wave: 0, made: {} } } as City, E),
    // co se před stavbou uklidí, nepřekáží
    veci = new Set<number>(),
    haldy = new Map<Lozisko, number>();
  if (H === G && G.base0) Y.pevne = G.base0[0];
  for (const p of E.props) {
    if (p.off || !uklidit(p)) continue;
    const q = propBox(p);
    for (let z = q.z; z < q.z + q.h; z++) for (let x = q.x; x < q.x + q.w; x++) veci.add(z * E.w + x);
  }
  let pole = 0;
  for (let z = 1; z < E.h - 1; z++)
    for (let x = 1; x < E.w - 1; x++) if (Y.inZone(x, z) && !Y.why('pas', x, z, 0, undefined, (a, b) => veci.has(b * E.w + a))) pole++;
  for (const e of E.entries) {
    const tady = e.b === b.b && e.sec === b.sec;
    if (tady || c.houses[e.b + '/' + e.sec]?.mine) for (const h of H.haldyU(e.b, e.sec, tady)) haldy.set(h.k, Math.max(haldy.get(h.k) || 0, h.n));
  }
  const o: Okolo = { pole, haldy: [...haldy].sort((a, b) => b[1] - a[1]), domu: new Set(bydliste(E).map(e => e.b)).size };
  okolo = [{ k, c, o }, ...okolo].slice(0, 8);
  return o;
}
/** Prázdný byt ve vchodě, co nejblíž k zemi, ale ať pod ním ještě někdo může bydlet. */
function volnyByt(G: Hra, b: number, sec: number): City['base'] | null {
  const B = G.city.blds[b],
    p = Math.min(B.top?.[sec] ?? B.floors, 9),
    F = [...Array(p).keys()].sort((x, y) => Math.abs(x - Math.min(2, p - 2)) - Math.abs(y - Math.min(2, p - 2)));
  for (const zly of [false, true])
    for (const f of F)
      for (const n of bytyPatra(B, sec, f)) {
        const o = G.occZaklad(b, sec, f, n);
        if ((o === 'nic' || (zly && o !== 'domovnik' && o !== 'lide')) && !G.c.adr?.[`${b}/${sec}/${f}/${n}`]) return { b, sec, floor: f, flat: n };
      }
  return null;
}

// ——— dvůr na novém místě ———
const bunky = (G: Hra, s: Sablona): P2[] => [
  ...s.m.flatMap(m => G.yard.cells(m)),
  ...s.b.map(b => [b.x, b.z] as P2),
  ...(s.t || []).map(([x, z]) => [x, z] as P2)
];
/** Rozdělí kus dvora na ostrůvky, mezi kterými je aspoň tolik volných políček. */
export function ostrovy(G: Hra, s: Sablona, mezera: number): Sablona[] {
  const Y = G.yard,
    V: { m?: Sablona['m'][0]; b?: Sablona['b'][0]; t?: [number, number]; c: P2[]; g: number }[] = [
      ...s.m.map(m => ({ m, c: Y.cells(m), g: -1 })),
      ...s.b.map(b => ({ b, c: [[b.x, b.z]] as P2[], g: -1 })),
      ...(s.t || []).map(t => ({ t: t as [number, number], c: [[t[0], t[1]]] as P2[], g: -1 }))
    ],
    kde = new Map<number, number[]>();
  V.forEach((v, i) => v.c.forEach(([x, z]) => kde.set(z * 1000 + x, [...(kde.get(z * 1000 + x) || []), i])));
  let g = 0;
  for (let i = 0; i < V.length; i++) {
    if (V[i].g >= 0) continue;
    const Q = [i];
    V[i].g = g;
    for (const q of Q)
      for (const [x, z] of V[q].c)
        for (let a = -mezera; a <= mezera; a++)
          for (let b = -mezera; b <= mezera; b++)
            for (const j of kde.get((z + b) * 1000 + x + a) || [])
              if (V[j].g < 0) {
                V[j].g = g;
                Q.push(j);
              }
    g++;
  }
  return [...Array(g).keys()].map(g => {
    const W = V.filter(v => v.g === g),
      C = W.flatMap(v => v.c),
      ax = Math.min(...C.map(c => c[0])),
      az = Math.min(...C.map(c => c[1]));
    return {
      cs: s.cs,
      w: Math.max(...C.map(c => c[0])) - ax + 1,
      d: Math.max(...C.map(c => c[1])) - az + 1,
      m: W.filter(v => v.m).map(v => ({ ...v.m!, x: v.m!.x - ax, z: v.m!.z - az })),
      b: W.filter(v => v.b).map(v => ({ ...v.b!, x: v.b!.x - ax, z: v.b!.z - az })),
      t: W.some(v => v.t) ? W.filter(v => v.t).map(v => [v.t![0] - ax, v.t![1] - az] as [number, number]) : undefined
    };
  });
}
/** Kam se kus na novém dvoře vejde: co nejblíž dveřím, rypadla k haldám a kola k vodě. */
function najdiKus(G: Hra, s: Sablona): P2 | null {
  const Y = G.yard,
    E = G.city,
    e = E.entries.find(e => e.b === G.c.base.b && e.sec === G.c.base.sec);
  if (!e) return null;
  const [ox, oz] = e.out,
    C = bunky(G, s),
    volno = (x: number, z: number) =>
      Y.inZone(x, z) &&
      !E.lvl.solid[E.lvl.i(x, z)] &&
      !E.lvl.vozy?.has(E.lvl.i(x, z)) &&
      !Y.at.has(z * 1000 + x) &&
      !Y.tr.has(z * 1000 + x) &&
      !naKolejich(E, x, z),
    V = new Uint8Array(E.w * E.h),
    N: { x: number; z: number; s: number }[] = [],
    U = s.m.filter(m => m.k === 'rypadlo' || m.k === 'vodni');
  for (let z = Math.max(0, oz - 36); z < Math.min(E.h, oz + 36); z++)
    for (let x = Math.max(0, ox - 36); x < Math.min(E.w, ox + 36); x++) if (volno(x, z)) V[z * E.w + x] = 1;
  for (let z = Math.max(1, oz - 36); z < Math.min(E.h - s.d, oz + 36); z++)
    dal: for (let x = Math.max(1, ox - 36); x < Math.min(E.w - s.w, ox + 36); x++) {
      for (const [a, b] of C) if (!V[(z + b) * E.w + x + a]) continue dal;
      let k = 0;
      for (const m of U) {
        const c = Y.cells({ ...m, x: x + m.x, z: z + m.z });
        if (m.k === 'vodni' ? Y.uVody(c) : Y.heapBy(c)) k++;
      }
      N.push({ x, z, s: k * 40 - Math.hypot(x + s.w / 2 - ox, z + s.d / 2 - oz) });
    }
  N.sort((a, b) => b.s - a.s);
  // vedle sebe ležící místa mají stejnou vadu: zkouší se po pár krocích
  const Z: typeof N = [];
  for (const q of N) {
    if (Z.length > 24) break;
    if (Z.some(z => Math.abs(z.x - q.x) + Math.abs(z.z - q.z) < 3)) continue;
    Z.push(q);
    if (!sablonaJde(G, s, q.x, q.z).vadi) return [q.x, q.z];
  }
  return null;
}
/** Postaví přivezený dvůr. Vrátí, kolik strojů stojí a kolik jich zůstalo rozebraných. */
function rozloz(G: Hra, cely: Sablona): [number, number] {
  let stoji = 0;
  const velky = (s: Sablona) => s.m.length * 6 + s.b.length,
    zkus = (s: Sablona, mezera: number) => {
      const p = najdiKus(G, s),
        bylo = G.yard.y.m.length;
      if (p && postavSablonu(G, s, p[0], p[1], true)) return void (stoji += G.yard.y.m.length - bylo);
      // celé se to nevešlo: zkusí se menší kusy, nakonec stroj po stroji
      for (let m = mezera; m >= 0; m--) {
        const D = ostrovy(G, s, m);
        if (D.length > 1) return D.sort((a, b) => velky(b) - velky(a)).forEach(d => zkus(d, m - 1));
      }
      if (s.m.length > 1) s.m.forEach(m => zkus({ cs: s.cs, w: 1, d: 1, m: [{ ...m, x: 0, z: 0 }], b: [] }, -1));
    };
  zkus(cely, 4);
  // co se nevešlo, i rypadlo, na které tu není halda, zůstalo jako materiál ve skladu
  return [stoji, cely.m.length - stoji];
}
// ——— po stěhování ———
/** Nechá v místě jen tolik maringotek, kolik je jich potřeba. Vrátí, jestli odjela i poslední. */
function srovnejMaringotky(c: City): boolean {
  if (!c.vag) return false;
  const treba = Math.max(0, Math.ceil(((c.lidi || 0) - mista({ ...c, vag: 0 })) / V_MARINGOTCE));
  if (treba >= c.vag) return false;
  c.vag = treba || undefined;
  return !treba;
}
/** Maringotky se vyprazdňují, jak přibývá opravených domů, doma i v osadě. Volá se jednou za den. */
export function denStehovani(N: string[]) {
  for (const c of Object.values(S.cities)) {
    const n = zVagonu(c),
      doma = c.id === domov();
    if (n && doma) N.push(c.vagon!.n ? 'Část lidí z vagonu už bydlí v domě' : 'Vagon je prázdný. Lidé z vlaku už bydlí v domě');
    if (srovnejMaringotky(c) && doma) N.push('Z maringotek se všichni nastěhovali do bytů');
  }
}
/** Co se stěhuje vždycky a nic neváží. */
export const vzdycky = () => {
  const p = Object.keys(S.poh || {}).length,
    d = darySem().length;
  return [p ? mn(p, 'pohlednice', 'pohlednice', 'pohlednic') : '', d ? mn(d, 'dar', 'dary', 'darů') : ''].filter(Boolean).join(' a ');
};
/** Kolika strojům na domácím dvoře by to v tom městě šlo líp než teď: kvůli řemeslu, kterým město žije. */
export function zrychli(id: string): number {
  const d = S.cities[domov()];
  return (d?.yard?.m || []).filter(m => m.hp > 0 && remesloK(id, m.k) > remesloK(d.id, m.k) + 1e-6).length;
}
/** Dá se tam bydlet? „jde“ = hráč tam už byl, „napred“ = ať se tam napřed podívá, prázdné = tady se o domově nemluví. */
export function sem(id: string): 'jde' | 'napred' | '' {
  const d = domov();
  if (!d || id === d || S.uvod || hlasMista(id) || id === VYSTAVISTE || jeVlak(id)) return '';
  if (S.cities[id]) return daSeBydlet(id) ? 'jde' : '';
  return jeMale(id) ? '' : 'napred';
}
/** Je to místo pro domov lepší než tohle? Větší město, nádraží, když doma žádné není, nebo řemeslo, které znají lidé tam. */
export function lepsi(id: string): 'dvur' | 'trat' | 'remeslo' | '' {
  const c = S.cities[id],
    d = S.cities[domov()];
  if (!c || !d || id === d.id || jeMale(id) || hlasMista(id)) return '';
  if (jeMale(d.id) || (d.vel || 1) < (c.vel || 1)) return 'dvur';
  if (naTrati(kMestu(id)) && !naTrati(kMestu(d.id))) return 'trat';
  // kvůli dvěma strojům se nestěhuje
  return zrychli(id) >= 3 ? 'remeslo' : '';
}
/** Totéž pár slovy pro kartu na mapě. */
export const procSem = (id: string) => ({ dvur: 'větší město, víc domů', trat: 'leží na trati', remeslo: 'rychlejší dvůr', '': '' })[lepsi(id)];
/** V lepším městě hráči jednou nabídnou, ať se přistěhuje. Vrátí situaci, nebo nic. */
export function nabidka(G: Hra): { s: Sit; k: Record<string, never> } | null {
  const l = lepsi(S.city),
    bylo = (S.nabK ||= []);
  // napřed musí být doma co milovat, a než se sem přijde podruhé, ví už hráč sám
  if (!l || S.uvod || dayN() < 9 || bylo.includes(S.city) || bylo.length >= 3 || !(sviti(kMestu(S.city)) || S.moc.osady[S.city])) return null;
  if (S.nabD && dayN() - S.nabD < 12) return null;
  if (!bytV(G, S.city)) return null;
  bylo.push(S.city);
  S.nabD = dayN();
  const kam = S.city;
  return { s: NABIDKA(l, () => void setTimeout(() => G.ui.stehovani(kam), 400)), k: {} };
}
