// POZOR, PROZRAZUJE: malá místa kolem měst: vesnice, benzinky, doly, objekty bez jména. Polohy jsou předpočítané, druh a jméno dá semínko světa.
import { ZAC, ZACATKY } from './zacatky';
import { CITIES, City, MESTO } from './cities';
import POLOHY from '../../assets/mista.json';
import { project, unproject } from '../map/worldmap';
import { hash, rng } from '../core/rng';
import { VSECHNY, VEL } from './hlasy';
import { VYSTAVISTE } from './moskva';
import { ZASTAVKY, jeZast, semenoZ, zastM } from './zastavky';
export interface DruhM {
  id: string;
  cs: string;
  ic: string;
  /** jedna věta do mapy */ t: string;
  /** váha: základ a zvlášť podle kraje */ v: number;
  kr?: Record<string, number>;
  /** nebezpečí 0 až 5 */ neb: number;
  /** co z něj jde, když je tvoje: zboží a beden za den */ zb?: [string, number];
  jm: string[];
}
const V = [
  'Krasnoje',
  'Novaja Žizň',
  'Zarja',
  'Berjozovka',
  'Sosnovka',
  'Kamenka',
  'Rassvět',
  'Světlyj',
  'Dubrovka',
  'Ključi',
  'Poljana',
  'Dalnij',
  'Krutoj Jar',
  'Tichoje',
  'Volčje',
  'Novosjolki',
  'Vysokoje',
  'Černaja Rečka',
  'Bělyj Kameň',
  'Pervomajsk',
  'Ozjornyj',
  'Zelenyj Luč',
  'Vostok',
  'Staryj Most',
  'Malaja Vesna',
  'Mirnaja',
  'Medvěžje',
  'Osinki',
  'Lipovka',
  'Žuravli'
];
/** Vesnice mluví místní řečí. */
const VK: Record<string, string[]> = {
  asie: ['Kyzyl-Su', 'Ak-Kum', 'Karabulak', 'Jangi-Jer', 'Kok-Taš', 'Čul-Bulak', 'Urgut-Čaj', 'Toš-Kuduk', 'Sary-Čelek', 'Gazli-Kum'],
  kazach: ['Kara-Taš', 'Ak-Kol', 'Sary-Bulak', 'Žana-Žol', 'Kos-Aral', 'Temir-Kazyk', 'Uzun-Agač', 'Bes-Tau', 'Kyzyl-Žar', 'Aksaj'],
  ukraj: ['Vyšneve', 'Stepove', 'Červona Zirka', 'Zelenyj Haj', 'Sonjačne', 'Tychyj Chutir', 'Jabluneve', 'Bila Krynycja', 'Lypky', 'Novyj Svit'],
  jakut: ['Tojon-Ary', 'Ulachan-Kjujol', 'Byttach', 'Kyllach', 'Suntar-Ary', 'Taas-Jurjach', 'Čuranča-2', 'Bestjach'],
  povolzi: ['Volžanka', 'Staraja Majna', 'Kazačij Chutor', 'Zavolžje', 'Jurty Kalmyk', 'Tachtala', 'Krasnyj Bakeň', 'Peščanka', 'Utěs'],
  jih: ['Stanica Tichaja', 'Kazačij Brod', 'Goluboj Zaliv', 'Vinogradnaja', 'Stepnaja', 'Aul Čoch', 'Razdolje', 'Solnečnaja']
};
/** Kde se v jednom kraji mluví víc řečmi, patří vesnice k nejbližšímu městu. */
const VZ: [string, string[]][] = [
  [
    'minsk gomel mogilev vitebsk polock bobrujsk brest grodno baranovici pinsk',
    ['Bjarozy', 'Staryja Darohi', 'Pušča', 'Zalesse', 'Krynica', 'Azjory']
  ],
  ['vilnius kaunas klajpeda siauliai snieckus', ['Miškinė', 'Rasa', 'Ežerėliai', 'Pušynas', 'Paupys', 'Senoji Kalva']],
  ['riga daugavpils liepaja ventspils', ['Lielupe', 'Saulkalne', 'Kalnmuiža', 'Priedes', 'Vecmuiža', 'Bērzkalni']],
  ['tallinn paldiski parnu tartu narva', ['Vanamõisa', 'Kiviküla', 'Metsaääre', 'Mustjõe', 'Saareküla', 'Uusküla']],
  ['kisinev belcy tiraspol', ['Valea Mare', 'Satul Nou', 'Poiana', 'Izvoare', 'Dumbrava']],
  ['tbilisi kutaisi batumi poti suchumi', ['Zemo Kala', 'Mtisdziri', 'Kvemo Čala', 'Tkviavi', 'Šuachevi', 'Didi Vani']],
  ['jerevan mecamor leninakan kirovakan', ['Nor Ajgi', 'Dilidža', 'Lernapat', 'Karmir Kar', 'Vardenut', 'Ajgehovit']],
  ['baku sumgait kirovabad stepanakert nachicevan lenkoran', ['Gjul-Tepe', 'Jeni-Kend', 'Čaj-Kend', 'Kyzyl-Agač', 'Dag-Kesaman', 'Ardaši']]
];
const vesnice = (c: City) => VZ.find(([m]) => m.split(' ').includes(c.id))?.[1] || VK[c.kraj];
const D = (
  id: string,
  cs: string,
  ic: string,
  t: string,
  v: number,
  neb: number,
  jm: string[],
  kr?: Record<string, number>,
  zb?: [string, number]
): DruhM => ({ id, cs, ic, t, v, neb, jm, kr, zb });
export const DRUHY: DruhM[] = [
  D('vesnice', 'Vesnice', 'home', 'Pár domů, z komínů se kouří. Nebo taky ne.', 20, 1, V, { stred: 24, povolzi: 24, ukraj: 24 }, ['obili', 1.2]),
  D(
    'benzinka',
    'Benzinka',
    'fuel',
    'Tady se dá dotankovat. Když tě nechají.',
    9,
    2,
    ['Čerpačka 88. kilometr', 'Čerpačka U Mostu', 'Čerpačka č. 14', 'Čerpačka Stepní', 'Čerpačka Na Větru', 'Čerpačka č. 3'],
    { jakut: 3 },
    ['ropa', 1]
  ),
  D(
    'nadrazi',
    'Nádraží',
    'train',
    'Vagony tu stojí od té noci.',
    9,
    2,
    ['Stanice Zima', 'Stanice Tichá', 'Rozjezd 41', 'Stanice Severní', 'Stanice Oktjabrskaja', 'Rozjezd 117', 'Stanice Lomy'],
    { jakut: 1 },
    ['kov', 0.4]
  ),
  D(
    'dul',
    'Důl',
    'pick',
    'Dole je tma, ale taky to, co nahoře není.',
    3,
    3,
    ['Důl Komsomolskaja', 'Důl č. 7', 'Důl Kapitálnaja', 'Důl Zarubina', 'Štola 12'],
    { sever: 16, ukraj: 12, zsibir: 7, kazach: 9, ural: 8 },
    ['uhli', 2.4]
  ),
  D(
    'objekt',
    'Objekt',
    'secret',
    'Na žádné mapě není. Plot má pořád proud.',
    5,
    4,
    ['Objekt 217', 'Objekt 40', 'Objekt Lůno', 'Objekt 9-B', 'Objekt Ticho', 'Objekt 1024'],
    { ural: 13, stred: 8, dalny: 7 },
    ['naboje', 0.4]
  ),
  D(
    'pila',
    'Pila',
    'saw',
    'Kmeny ještě voní.',
    5,
    1,
    ['Pila Taježná', 'Pila č. 5', 'Lesnoj', 'Pila Na Potoce', 'Lespromchoz 8'],
    { vsibir: 18, sever: 9, dalny: 9, pobalti: 8 },
    ['drevo', 2.6]
  ),
  D(
    'rybarna',
    'Rybárna',
    'ryby',
    'Sítě visí, lodě leží.',
    5,
    1,
    ['Rybárna Čajka', 'Rybačij', 'Rybárna č. 2', 'Zátoka Naděžda', 'Rybárna U Majáku'],
    { dalny: 18, sever: 10, povolzi: 9, pobalti: 6 },
    ['ryby', 1.6]
  ),
  D(
    'sanatorium',
    'Sanatorium',
    'leky',
    'Kdysi léčilo plíce. Teď spíš děsí.',
    5,
    3,
    ['Sanatorium Úsvit', 'Sanatorium Bílé noci', 'Sanatorium Horník', 'Sanatorium Zapomnění', 'Sanatorium Jalovec'],
    { jih: 14, kavkaz: 10, pobalti: 8 },
    ['leky', 0.2]
  ),
  D(
    'stanice',
    'Vysílač',
    'antena',
    'Pořád něco vysílá. Nikdo neví komu.',
    5,
    2,
    ['Meteostanice 6', 'Vysílač Krkavec', 'Stanice Zarja', 'Radar Dněpr', 'Vysílač UVB'],
    { jakut: 9, dalny: 9, sever: 8, kazach: 7 },
    ['elektro', 0.3]
  ),
  D(
    'klaster',
    'Klášter',
    'star',
    'Zvony tu zvoní i bez lidí.',
    4,
    1,
    ['Klášter Tichého světla', 'Starý klášter', 'Klášter Na Skále', 'Pustina svatého Ilji'],
    { stred: 9, sever: 7, kavkaz: 13, pobalti: 7 },
    ['caj', 0.3]
  ),
  D(
    'kolchoz',
    'Kolchoz',
    'klas',
    'Sila stojí, traktor taky.',
    8,
    1,
    ['Kolchoz Cesta', 'Sovchoz Rudý říjen', 'Kolchoz Lán', 'Kolchoz Šestého kongresu', 'Sovchoz Východ'],
    { ukraj: 18, jih: 16, povolzi: 16, kazach: 14, asie: 6, jakut: 0 },
    ['obili', 2.6]
  ),
  D(
    'jurty',
    'Jurtoviště',
    'jurta',
    'Pohostí tě. Odmítnout se nesmí.',
    0,
    0,
    ['Jurty Sary-Arka', 'Jurty u Tří koní', 'Jurty Ak-Bulak', 'Jurty Modrý vlk'],
    { kazach: 14, asie: 10 },
    ['bavlna', 0.8]
  ),
  D(
    'letiste',
    'Letiště',
    'plane',
    'Pruh trávy a hangár s vraty dokořán.',
    4,
    2,
    ['Letiště Severní', 'Letiště Aeroflot 3', 'Letiště Kukuruznik', 'Polní letiště'],
    { jakut: 11, vsibir: 8, dalny: 7 }
  ),
  D(
    'tabor',
    'Tábor lupičů',
    'bandita',
    'Kouř, smích a hromada cizích věcí.',
    8,
    4,
    ['Tábor U Kotle', 'Tábor Na Křižovatce', 'Tábor V Lomu', 'Tábor Sedmi bratrů'],
    { jih: 14, kavkaz: 9 }
  ),
  D(
    'konvoj',
    'Rozbitý konvoj',
    'truck',
    'Kolona nedojela. Náklad možná jo.',
    6,
    3,
    ['Konvoj 31', 'Konvoj Aljoša', 'Konvoj na Východ', 'Ztracená kolona'],
    {}
  ),
  D(
    'hraz',
    'Přehrada',
    'prehrada',
    'Turbína by se točila. Kdyby ji někdo pustil.',
    2,
    3,
    ['Přehrada Mir', 'Hráz č. 2', 'Velká hráz', 'Stará hráz'],
    { vsibir: 12, povolzi: 9, kavkaz: 5 },
    ['elektro', 0.35]
  ),
  D('krater', 'Kráter', 'rad', 'Všechno shořelo. Něco se roztavilo a svítí.', 3, 3, ['Kráter 1', 'Skleněné pole', 'Díra', 'Kráter Slunce'], {
    stred: 9,
    ukraj: 9,
    ural: 6
  }),
  D(
    'rafinerie',
    'Rafinerie',
    'ropa',
    'Komín hoří i po konci světa.',
    2,
    3,
    ['Rafinerie č. 1', 'Naftové pole Samot', 'Vrt 118', 'Věčný plamen'],
    { zsibir: 18, kavkaz: 7, jih: 5, povolzi: 5 },
    ['ropa', 2.2]
  ),
  D(
    'sklad',
    'Státní rezerva',
    'crate',
    'Zásoby na sto let. Stráž taky.',
    4,
    4,
    ['Státní rezerva 4', 'Skladiště Jih', 'Sklad Gossnab', 'Rezerva U Tratě'],
    {},
    ['sul', 0.8]
  ),
  D(
    'raketa',
    'Spadlý stupeň',
    'raketa',
    'Spadlo to z nebe a bylo to drahé.',
    0,
    2,
    ['Stupeň Sojuzu', 'Trosky Eněrgije', 'Pole trosek'],
    { kazach: 10, jakut: 4, zsibir: 3 },
    undefined
  ),
  D(
    'vraky',
    'Hřbitov lodí',
    'lod',
    'Lodě leží na suchu. Moře odešlo.',
    0,
    2,
    ['Hřbitov lodí', 'Zátoka vraků', 'Suché přístaviště'],
    { dalny: 7, sever: 5, asie: 5, jih: 3, pobalti: 3 },
    ['kov', 0.6]
  ),
  D('pec', 'Huť', 'hut', 'Pec vyhasla. Skoro.', 2, 3, ['Huť č. 3', 'Huť Martěn', 'Slévárna Molot'], { ural: 15, ukraj: 8, vsibir: 6, stred: 4 }, [
    'kov',
    0.7
  ]),
  D(
    'bavlna',
    'Bavlníkový sovchoz',
    'bavlna',
    'Bílá pole a prázdná voda.',
    0,
    1,
    ['Sovchoz Bílé zlato', 'Sovchoz Pachtakor', 'Pole Šesté čety'],
    { asie: 18, kazach: 3 },
    ['bavlna', 2]
  ),
  D('cajovna', 'Čajové plantáže', 'cup', 'Terasy až do mraků.', 0, 1, ['Plantáž Čakva', 'Terasy Dagomys', 'Plantáž č. 8'], { kavkaz: 14, jih: 5 }, [
    'caj',
    1.4
  ]),
  D(
    'solivar',
    'Solivar',
    'sul',
    'Jezero, po kterém se dá chodit.',
    1,
    1,
    ['Solivar Baskunčak', 'Solné jezero', 'Solivar č. 1'],
    { povolzi: 7, jih: 7, kazach: 5, ukraj: 4 },
    ['sul', 2]
  )
];
export const DRUH: Record<string, DruhM> = Object.fromEntries(DRUHY.map(d => [d.id, d]));
/** Místa za hlasy z rádia: každé je jedno jediné, náhoda je nikdy nevybere. */
for (const v of VSECHNY) if (v.d !== 'cesta') DRUH['h_' + v.id] = { id: 'h_' + v.id, cs: v.ru, ic: v.ic, t: v.t, v: 0, neb: v.neb, jm: [v.cs] };
/** Zastávky na trati: vybírá je trať sama, ne okolí měst. */
for (const d of ZASTAVKY) DRUH[d.id] = { id: d.id, cs: d.cs, ic: d.ic, t: d.t, v: 0, neb: d.neb, jm: [d.cs] };
/** Místa, kde začínají jiné začátky: `město~n.polar`. */
for (const z of ZACATKY) DRUH['n_' + z.id] = { id: 'n_' + z.id, cs: z.misto, ic: z.ic, t: z.t, v: 0, neb: 1, jm: [z.misto] };
/** Hráčův vlak zevnitř; na mapě sám o sobě není. */
DRUH.souprava = { id: 'souprava', cs: 'Vlak', ic: 'train', t: 'Tvůj vlak.', v: 0, neb: 0, jm: ['Vlak'] };
/** Výstaviště Svazu za posledními domy Moskvy: taky jedno jediné. */
DRUH.vystava = {
  id: 'vystava',
  cs: 'Výstava Svazu',
  ic: 'fontana',
  t: 'Čtrnáct pavilonů kolem vodotrysku a nad nimi televizní věž.',
  v: 0,
  neb: 0,
  jm: ['Výstaviště']
};
export type DruhVody = 'reka' | 'jezero' | 'bazina' | 'nadrz' | 'more' | 'kaluz' | 'bazen' | 'sul';
/** Jaká voda je u místa, kam vedl hlas z rádia. Co tu není, to je řeka. */
const VODY: Record<string, DruhVody> = {
  ...Object.fromEntries(
    'sever1 sever2 jakut3 dalny0 dalny2 dalny4 dalny5 jih1 jih4 pobalti1 kavkaz2 kavkaz4'.split(' ').map(k => [k, 'more' as const])
  ),
  sever4: 'jezero',
  vsibir3: 'jezero',
  vsibir4: 'jezero',
  pobalti4: 'bazina',
  asie2: 'nadrz'
};
/** Jaká je voda na malém místě; undefined = je to město a pozná se to z jeho mapy. */
export const vodaMista = (id: string): DruhVody | undefined => {
  const m = misto(id) as Male | undefined;
  return m?.typ ? VODY[m.typ] || (m.more ? 'more' : 'reka') : undefined;
};
/** Co je poblízku místa, spočítané z mapy předem (tools/mista.ts). */
const VODA = 1,
  REKA = 2,
  KOLEJE = 4,
  HORY = 8;
const CAJ = new Set(['soci', 'kutaisi', 'batumi', 'poti', 'suchumi', 'lenkoran']);
/** Zeměpis: kolikrát častěji nebo řidčeji tam takové místo bývá. Lodě a rybáři jen u vody, vagony jen u kolejí, obilí ne v tundře. */
const SEDI: Record<string, (c: City, f: number) => number> = {
  vraky: (_, f) => (f & VODA ? 1.5 : 0),
  rybarna: (_, f) => (f & VODA ? 1.5 : f & REKA ? 0.9 : 0),
  hraz: (_, f) => (f & REKA ? 2 : 0),
  nadrazi: (_, f) => (f & KOLEJE ? 1.2 : 0),
  dul: (c, f) => (c.tags.includes('uhli') ? 2 : c.tags.includes('ocel') || f & HORY ? 1 : 0.3),
  pec: c => (c.tags.includes('ocel') ? 3 : 0.5),
  rafinerie: c => (c.tags.includes('ropa') ? 3 : 0.3),
  pila: (c, f) => (c.lat > 67.3 || c.tags.includes('poust') ? 0 : ['asie', 'kazach'].includes(c.kraj) && !(f & HORY) ? 0.2 : 1),
  kolchoz: c => (c.lat > 61 ? 0 : c.lat > 58 ? 0.6 : 1),
  klaster: c => (c.kraj === 'asie' ? 0 : c.kraj === 'kazach' ? 0.3 : 1),
  cajovna: c => (CAJ.has(c.id) ? 1.5 : 0),
  bavlna: c => (c.lat < 45.5 ? 1 : 0),
  solivar: (c, f) => (c.lat < 54 && (f & VODA || c.tags.includes('poust')) ? 1.3 : 0)
};
/** Jména, která patří jen k moři nebo k jezeru. */
const U_VODY = /Zátoka|Majáku/;
export interface Male extends City {
  typ: string;
  /** voda, u které leží, je moře nebo velké slané jezero */ more?: 1;
  /** město, ke kterému patří */ u: string;
}
let SEM = -1;
const HOT: Record<string, Male[]> = {},
  CI: Record<string, number> = Object.fromEntries(CITIES.map((c, i) => [c.id, i]));
/** Nový svět, nová místa: zavolá se po načtení nebo založení hry. */
export function semeno(s: number) {
  if (s === SEM) return;
  SEM = s;
  semenoZ(s);
  for (const k of Object.keys(HOT)) {
    for (const m of HOT[k]) delete MESTO[m.id];
    delete HOT[k];
  }
}
/** Místa kolem města, od nejbližšího. */
export function okoli(id: string): Male[] {
  if (HOT[id]) return HOT[id];
  const c = CITIES[CI[id]],
    o: Male[] = [];
  if (!c) return o;
  // tři čísla na místo: posun na východ, na jih a co je poblízku
  const P = (POLOHY as number[][])[CI[id]],
    r = rng(hash('okoli' + SEM + id)),
    [X, Y] = project(c.lat, c.lon),
    n = c.pop > 3 ? 5 : c.pop > 1 ? 4 : 3 + (r.ch(0.5) ? 1 : 0),
    byl = new Set<string>(),
    jm = new Set<string>();
  for (let k = 0; k < Math.min(n, P.length / 3); k++) {
    const f = P[k * 3 + 2],
      L = DRUHY.map(d => [d, byl.has(d.id) ? 0 : (d.kr?.[c.kraj] ?? d.v) * (SEDI[d.id]?.(c, f) ?? 1)] as const),
      tot = L.reduce((a, x) => a + x[1], 0);
    let q = r() * tot,
      d = L[0][0];
    for (const x of L) {
      q -= x[1];
      if (q <= 0) {
        d = x[0];
        break;
      }
    }
    byl.add(d.id);
    const N = (d.id === 'vesnice' ? vesnice(c) || d.jm : d.jm).filter(x => f & VODA || !U_VODY.test(x));
    let cs = r.pick(N);
    if (jm.has(cs)) cs = r.pick(N);
    jm.add(cs);
    const [lat, lon] = unproject(X + P[k * 3], Y + P[k * 3 + 1]),
      m: Male = {
        id: id + '~' + k,
        cs,
        ru: d.cs,
        lat,
        lon,
        lidi: 40 + (hash('lidi' + SEM + id + k) % 460),
        n: 3,
        pop: 1,
        tags: ['male', d.id, ...c.tags.filter(t => t === 'zima' || t === 'poust' || t === 'hory')],
        kraj: c.kraj,
        typ: d.id,
        ...(f & VODA ? { more: 1 as const } : {}),
        u: id
      };
    MESTO[m.id] = m;
    o.push(m);
  }
  // místo za hlasem stojí pořád stejně: s hlasem nezmizí a dá se najít i bez rádia
  for (const v of VSECHNY)
    if (v.u === id && v.d !== 'cesta') {
      const [lat, lon] = unproject(X + v.p[0], Y + v.p[1]);
      o.push(
        (MESTO[id + '~' + v.id] = {
          id: id + '~' + v.id,
          cs: v.cs,
          ru: v.ru,
          lat,
          lon,
          lidi: 3 + (hash('lidi' + SEM + v.id) % 40),
          n: 1,
          pop: 1,
          tags: ['male', 'hlas', ...c.tags.filter(t => t === 'zima' || t === 'poust' || t === 'hory')],
          kraj: c.kraj,
          typ: 'h_' + v.id,
          u: id
        } as Male)
      );
    }
  if (id === 'moskva') {
    const [lat, lon] = unproject(X + 12, Y - 12),
      d = DRUH.vystava;
    o.push(
      (MESTO[VYSTAVISTE] = {
        id: VYSTAVISTE,
        cs: d.jm[0],
        ru: d.cs,
        lat,
        lon,
        lidi: 40,
        n: 1,
        pop: 1,
        tags: ['male', d.id],
        kraj: c.kraj,
        typ: d.id,
        u: id
      } as Male)
    );
  }
  return (HOT[id] = o);
}
/** Id místa za hlasem → id hlasu. */
export const hlasMista = (id: string) => {
  const k = id.split('~')[1];
  return k && VEL[k] ? k : undefined;
};
/** Id hlasu → id místa, kam vede. */
export const mistoHlasu = (h: string) => VEL[h].u + '~' + h;
/** Id malého místa → záznam. Volá se všude, kde může přijít id z uložené hry. */
export function misto(id: string): City | undefined {
  if (!MESTO[id]) {
    if (jeVlak(id)) {
      const m = misto(odVlaku(id));
      if (m) MESTO[id] = { ...m, id, cs: 'Vlak', typ: 'souprava', u: kMestu(id), n: 1, pop: 1, lidi: 0, tags: ['male', 'souprava'] } as Male;
    } else if (jeZast(id)) zastM(id);
    else if (jeZacM(id)) zacM(id);
    else if (id.includes('~')) okoli(id.split('~')[0]);
    else if (id.includes('#')) {
      const [b, n] = id.split('#'),
        m = MESTO[b];
      if (m && +n <= casti(b).length)
        MESTO[id] = {
          ...m,
          id,
          cs: m.cs + ', ' + jmenoCasti(id),
          n: domuCasti(id),
          lidi: Math.round((m.lidi * domuCasti(id)) / m.n),
          pop: Math.max(2, m.pop - 1) as 2 | 3 | 4
        };
    }
  }
  return MESTO[id];
}
export const jeMale = (id: string) => id.includes('~');
/** Místo jiného začátku. Kdo tam nezačínal, ten ho na mapě nemá. */
export const jeZacM = (id: string) => id.includes('~n.');
function zacM(id: string) {
  const [u, k] = id.split('~n.'),
    c = MESTO[u],
    z = ZAC[k];
  if (!c || !z) return;
  const [X, Y] = project(c.lat, c.lon),
    [lat, lon] = unproject(X + z.d[0], Y + z.d[1]),
    m = {
      ...{ id, cs: z.misto, ru: z.misto, lat, lon, lidi: 0, n: 1, pop: 1, kraj: c.kraj, typ: 'n_' + k, u },
      tags: ['male', 'zacatek', ...c.tags.filter(t => t === 'zima' || t === 'poust' || t === 'hory')]
    } as Male,
    L = okoli(u);
  MESTO[id] = m;
  if (!L.some(q => q.id === id)) L.push(m);
}
/** Další čtvrť velkého města má v id křížek. */
export const jeCast = (id: string) => id.includes('#');
/** Města s obchodem a cenami: čtvrť patří ke svému městu, malé místo je samo za sebe. */
export const obecM = (id: string) => (jeCast(id) ? id.split('#')[0] : odVlaku(id));
/** Hráč je ve svém vlaku: místo se jmenuje podle města, u kterého vlak zrovna je. */
export const VLAK = '~vlak';
export const jeVlak = (id: string) => id.endsWith(VLAK);
export const odVlaku = (id: string) => (jeVlak(id) ? id.slice(0, -VLAK.length) : id);
/** Povaha čtvrti: s sídliště, p závody, v staré uličky, u ústavy a školy, r voda, d doly, n nádraží. */
export type Povaha = 's' | 'p' | 'v' | 'u' | 'r' | 'd' | 'n';
/** Skutečné čtvrti velkých měst, jak se jim říkalo. První část je vždycky střed; Moskva má každou podle její vysotky. */
const CTVRTI: Record<string, string> = {
  moskva: 'n Komsomolská|s Krasnyje Vorota|r Kotělniky|v Presňa|p Dorogomilovo|u Vrabčí hory|v Arbat',
  leningrad: 'v Něvský|r Vasiljevský ostrov|p Vyborgská strana|s Kupčino',
  kyjev: 'v Chreščatyk|v Podil|p Darnycja',
  taskent: 'v Střed|v Staré Město|s Čilanzar',
  charkov: '|s Saltovka',
  minsk: '|p Traktorový závod',
  gorkij: '|p Sormovo',
  novosibirsk: '|u Akademgorodok',
  sverdlovsk: '|p Uralmaš',
  kujbysev: '|p Bezymjanka',
  tbilisi: '|v Avlabari',
  jerevan: '|s Erebuni',
  dnepropetrovsk: '|p Južmaš',
  celjabinsk: '|p Traktorozavod',
  omsk: '|p Něfťaniki',
  baku: '|p Černé Město',
  'alma-ata': '|v Medeo',
  kazan: '|v Tatarská slobodka',
  perm: '|p Motovilicha',
  ufa: '|p Černikovka',
  doneck: '|d Petrovka',
  odesa: '|v Moldavanka',
  'rostov-na-donu': '|p Rostselmaš',
  volgograd: '|p Barrikady',
  saratov: '|p Zavodskoj',
  krasnojarsk: '|p Pravý břeh',
  riga: '|s Purvciems',
  voronez: '|p Levý břeh',
  zaporozi: '|p Socgorod',
  lvov: '|s Sychiv',
  'krivoj-rog': '|d Terny',
  kisinev: '|s Botanika',
  jaroslavl: '|s Bragino',
  izevsk: '|p Ižmaš',
  uljanovsk: '|p Zavolžje',
  toljatti: '|p Avtozavod',
  irkutsk: '|u Akademgorodok',
  vladivostok: '|r Mys Čurkin',
  krasnodar: '|s Jubilejnyj',
  frunze: '|s Asanbaj'
};
/** Kolik domů unese jedna část města; větší město se dělí. */
const DOMU_CAST = 32;
/** Všechny části města: první je střed, velká města jich mají víc. */
export function casti(id: string): string[] {
  const b = kMestu(id),
    m = MESTO[b],
    n = !m || jeMale(id) || m.n <= DOMU_CAST ? 1 : Math.ceil(m.n / 30);
  return Array.from({ length: n }, (_, i) => (i ? b + '#' + (i + 1) : b));
}
/** Kolik domů stojí v jedné části. Zbytek po dělení dostane střed. */
export function domuCasti(id: string): number {
  const [b, k] = id.split('#'),
    m = MESTO[b],
    n = m ? casti(b).length : 1;
  return m ? Math.floor(m.n / n) + ((+k || 1) <= m.n % n ? 1 : 0) : 4;
}
const zaznamC = (id: string) => {
  const [b, n] = id.split('#');
  return (CTVRTI[b] || '').split('|')[(+n || 1) - 1] || '';
};
export const povahaCasti = (id: string): Povaha | undefined => (zaznamC(id)[0] as Povaha) || undefined;
export const jmenoCasti = (id: string): string => (jeMale(id) && misto(id)?.cs) || zaznamC(id).slice(2) || (jeCast(id) ? 'Za tratí' : 'Střed');
/** Město, ke kterému místo patří (město samo sobě). */
export const kMestu = (id: string) => id.split(/[~#]/)[0];
/** Co stojí na směrovce u silnice. Obce a dvory tam mají svoje jméno, zbytek to, co k nim vede. */
export const NA_SMEROVCE: Record<string, string> = {
  benzinka: 'БЕНЗИН',
  nadrazi: 'СТАНЦИЯ',
  dul: 'ШАХТА',
  objekt: 'ПРОЕЗДА НЕТ',
  pila: 'ЛЕСХОЗ',
  rybarna: 'РЫБХОЗ',
  sanatorium: 'САНАТОРИЙ',
  stanice: 'МЕТЕОСТАНЦИЯ',
  klaster: 'МОНАСТЫРЬ',
  kolchoz: 'КОЛХОЗ',
  jurty: 'СТОЙБИЩЕ',
  letiste: 'АЭРОДРОМ',
  tabor: 'СТОЙ',
  konvoj: 'ОБЪЕЗД',
  hraz: 'ПЛОТИНА',
  krater: 'СТОЙ',
  rafinerie: 'НЕФТЕБАЗА',
  sklad: 'СКЛАД',
  raketa: 'ЗАПРЕТНАЯ ЗОНА',
  vraky: 'ПРИЧАЛ',
  pec: 'ДОМНА',
  bavlna: 'ХЛОПОК',
  cajovna: 'ЧАЙХАНА',
  solivar: 'СОЛЬ'
};
