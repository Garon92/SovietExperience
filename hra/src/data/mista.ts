// POZOR, PROZRAZUJE: malá místa kolem měst: vesnice, benzinky, doly, objekty bez jména. Polohy jsou předpočítané, druh a jméno dá semínko světa.
import { CITIES, City, MESTO } from './cities';
import POLOHY from '../../assets/mista.json';
import { project, unproject } from '../map/worldmap';
import { hash, rng } from '../core/rng';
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
  kavkaz: ['Zemo Kala', 'Mtisdziri', 'Nor Ajgi', 'Dilidža', 'Kvemo Čala', 'Gjul-Tepe', 'Tkviavi', 'Lernapat', 'Ardaši', 'Šuachevi'],
  asie: ['Kyzyl-Su', 'Ak-Kum', 'Karabulak', 'Jangi-Jer', 'Kok-Taš', 'Čul-Bulak', 'Urgut-Čaj', 'Toš-Kuduk', 'Sary-Čelek', 'Gazli-Kum'],
  kazach: ['Kara-Taš', 'Ak-Kol', 'Sary-Bulak', 'Žana-Žol', 'Kos-Aral', 'Temir-Kazyk', 'Uzun-Agač', 'Bes-Tau', 'Kyzyl-Žar', 'Aksaj'],
  pobalti: ['Lielupe', 'Saulkalne', 'Miškinė', 'Vanamõisa', 'Bjarozy', 'Staryja Darohi', 'Kalnmuiža', 'Rasa', 'Valea Mare', 'Pušča'],
  ukraj: ['Vyšneve', 'Stepove', 'Červona Zirka', 'Zelenyj Haj', 'Sonjačne', 'Tychyj Chutir', 'Jabluneve', 'Bila Krynycja', 'Lypky', 'Novyj Svit'],
  jakut: ['Tojon-Ary', 'Ulachan-Kjujol', 'Byttach', 'Kyllach', 'Suntar-Ary', 'Taas-Jurjach', 'Čuranča-2', 'Bestjach'],
  povolzi: ['Volžanka', 'Staraja Majna', 'Kazačij Chutor', 'Zavolžje', 'Jurty Kalmyk', 'Tachtala', 'Krasnyj Bakeň', 'Peščanka', 'Utěs'],
  jih: ['Stanica Tichaja', 'Kazačij Brod', 'Goluboj Zaliv', 'Vinogradnaja', 'Stepnaja', 'Aul Čoch', 'Razdolje', 'Solnečnaja']
};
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
    'Pruh trávy a hangár na zámek.',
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
    ['Přehrada Mir', 'Hráz č. 2', 'Přehrada Sajany', 'Stará hráz'],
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
export interface Male extends City {
  typ: string;
  /** město, ke kterému patří */ u: string;
}
let SEM = -1;
const HOT: Record<string, Male[]> = {},
  CI: Record<string, number> = Object.fromEntries(CITIES.map((c, i) => [c.id, i]));
/** Nový svět, nová místa: zavolá se po načtení nebo založení hry. */
export function semeno(s: number) {
  if (s === SEM) return;
  SEM = s;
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
  const P = (POLOHY as number[][])[CI[id]],
    r = rng(hash('okoli' + SEM + id)),
    [X, Y] = project(c.lat, c.lon),
    n = c.pop > 3 ? 5 : c.pop > 1 ? 4 : 3 + (r.ch(0.5) ? 1 : 0),
    byl = new Set<string>(),
    jm = new Set<string>();
  for (let k = 0; k < Math.min(n, P.length / 2); k++) {
    const L = DRUHY.map(d => [d, byl.has(d.id) ? 0 : (d.kr?.[c.kraj] ?? d.v)] as const),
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
    const N = d.id === 'vesnice' ? VK[c.kraj] || d.jm : d.jm;
    let cs = r.pick(N);
    if (jm.has(cs)) cs = r.pick(N);
    jm.add(cs);
    const [lat, lon] = unproject(X + P[k * 2], Y + P[k * 2 + 1]),
      m: Male = {
        id: id + '~' + k,
        cs,
        ru: d.cs,
        lat,
        lon,
        pop: 1,
        tags: ['male', d.id, ...c.tags.filter(t => t === 'zima' || t === 'poust' || t === 'hory')],
        kraj: c.kraj,
        typ: d.id,
        u: id
      };
    MESTO[m.id] = m;
    o.push(m);
  }
  return (HOT[id] = o);
}
/** Id malého místa → záznam. Volá se všude, kde může přijít id z uložené hry. */
export function misto(id: string): City | undefined {
  if (!MESTO[id]) {
    if (id.includes('~')) okoli(id.split('~')[0]);
    else if (id.includes('#')) {
      const [b, n] = id.split('#'),
        m = MESTO[b];
      if (m) MESTO[id] = { ...m, id, cs: m.cs + ', ' + jmenoCasti(id), ru: m.ru, pop: Math.max(2, m.pop - 1) as 2 | 3 | 4 };
      void n;
    }
  }
  return MESTO[id];
}
export const jeMale = (id: string) => id.includes('~');
/** Další čtvrť velkého města má v id křížek. */
export const jeCast = (id: string) => id.includes('#');
/** Města s obchodem a cenami: čtvrť patří ke svému městu, malé místo je samo za sebe. */
export const obecM = (id: string) => (jeCast(id) ? id.split('#')[0] : id);
const JMC: Record<string, string[]> = {
  '': ['Zářečí', 'Dělnická', 'Za tratí', 'Nový Svět', 'Slobodka', 'Horní Město', 'Za mostem', 'U závodu'],
  dalny: ['Přístavní', 'Na sopce', 'Za mysem', 'Námořnická'],
  asie: ['Stará medína', 'Nové Město', 'Za kanálem', 'Hliněná'],
  kavkaz: ['Horní Město', 'Za řekou', 'Kamenná', 'Vinařská'],
  pobalti: ['Staré Město', 'Přístavní', 'Za hradbami', 'Borová'],
  jakut: ['Na kůlech', 'Za řekou', 'Letiště', 'Ledová'],
  sever: ['Šachetní', 'Za teplovodem', 'Přístavní', 'Polární'],
  kazach: ['Stepní', 'Za sily', 'Hvězdná', 'Nové Město']
};
/** Všechny čtvrti města: první je střed, velká mají dvě nebo tři. */
export function casti(id: string): string[] {
  const b = kMestu(id),
    m = MESTO[b],
    n = !m || jeMale(id) ? 1 : m.pop >= 5 ? 3 : m.pop >= 4 ? 2 : 1;
  return Array.from({ length: n }, (_, i) => (i ? b + '#' + (i + 1) : b));
}
export function jmenoCasti(id: string): string {
  const [b, n] = id.split('#');
  if (!n) return 'Střed';
  const L = JMC[MESTO[b]?.kraj] || JMC[''],
    r = rng(hash('casti' + b)),
    P = r.shuf(L.slice());
  return P[(+n - 2) % P.length];
}
/** Město, ke kterému místo patří (město samo sobě). */
export const kMestu = (id: string) => id.split(/[~#]/)[0];
