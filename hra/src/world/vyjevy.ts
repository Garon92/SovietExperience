// POZOR, PROZRAZUJE: co se stalo v místnostech veřejných budov
// Výjevy: na většině pater veřejné budovy je jedna místnost, která prozradí, co tu lidé dělali naposledy. Stojí z obyčejných věcí
// v neobyčejném uspořádání a hráč k ní dostane jedinou větu, když do ní poprvé vejde. V jedné budově se žádný neopakuje.
import { hash, rng } from '../core/rng';
import type { Room } from './interior';
import type { BK, Bld } from './panelak';
import type { RT } from './plan';
export interface Vyjev {
  i: string;
  r: RT[];
  /** jen v těchhle domech; jinak kdekoliv, kde je ta místnost */ d?: BK[];
  /** co tam stojí (zápis z najemnici.ts) */ s: string[];
  /** jediná věta */ t: string;
  /** obvyklé zařízení se už nepřidává */ jen?: boolean;
  /** objeví se, jen když na něj přijde řada v příběhu (game/vydani.ts) */ zvl?: 1;
  /** o čem věta mluví: bez toho se výjev nekoná; výchozí je první věc ze seznamu */ m?: string[];
}
const TRIDY: RT[] = ['trida', 'druzina', 'knihovna', 'hudebna'],
  KANC: RT[] = ['kancelar', 'archiv', 'redakce', 'rysovna', 'reditel', 'sborovna', 'zasedacka'],
  LEK: RT[] = ['luzka', 'detska_h', 'porodnice', 'ordinace', 'sesterna', 'rehabilitace'],
  SPOLEC: RT[] = ['jidelna', 'jidelna_v', 'spol', 'tanecni', 'obradni', 'bar', 'herna', 'foyer'],
  LUZKA: RT[] = ['hpokoj', 'hpokoj_l', 'noclehy'];
export const VYJEVY: Vyjev[] = [
  // ——— škola a děti ———
  {
    i: 'hodina',
    r: TRIDY,
    s: ['kamna_plech', 'matrace', 'matrace', 'matrace', 'kresby @NW', 'kresby @NW', 'hracky'],
    m: ['matrace'],
    t: 'Učilo se tu dál. Jen už se odsud nechodilo domů.',
    jen: true
  },
  {
    i: 'svaty',
    r: ['trida', 'druzina', 'detska_h', 'spol'],
    s: ['stromek°| stromek', 'darky', 'darky', 'zidle', 'zidle', 'kresby @NW'],
    m: ['darky'],
    t: 'Dárky zůstaly zabalené.'
  },
  {
    i: 'loutky',
    r: ['druzina', 'detska_h', 'knihovna', 'satna_her'],
    s: ['loutky', 'zidle 0 0; zidle 1 0; zidle 2 0?', 'svicky*', 'hracky'],
    t: 'Hráli tu divadlo, aby nebylo slyšet, co je venku.'
  },
  {
    i: 'vlacky',
    r: ['druzina', 'spol', 'kabinet', 'detska_h'],
    s: ['vlacky°| vlacky', 'zidle', 'lahve'],
    t: 'Jízdní řád psaný dětskou rukou. Všechny vlaky jedou domů.'
  },
  {
    i: 'dopisy',
    r: ['posta', 'archiv', 'redakce', 'kancelar'],
    s: ['pytle', 'pytle', 'pytle', 'psaci_stul 0 0; zidle 0 1 2', 'svicky*', 'matrace'],
    t: 'Někdo roztřídil i dopisy, které už nebylo komu doručit.'
  },
  {
    i: 'taborak',
    r: ['telocvicna', 'trida', 'sal', 'tanecni'],
    s: ['ohorely°| ohorely', 'matrace', 'matrace', 'kufry_doma', 'kocarek', 'sut'],
    t: 'Topili vším, co hořelo. Nakonec i parketami.'
  },
  // ——— nemocnice ———
  {
    i: 'sluzba',
    r: LEK,
    s: ['psaci_stul 0 0; zidle 0 1 2', 'svicky*', 'samovar_stolek', 'kapacka', 'kresby @NW'],
    t: 'Směna skončila v šest. Hodinky na stole ukazují víc.'
  },
  {
    i: 'prazdne',
    r: ['luzka', 'porodnice', 'detska_h'],
    s: ['# luzko 2 3 0 8', 'kufry_doma', 'botnik'],
    t: 'Všechna lůžka ustlaná. Boty zůstaly pod nimi.',
    jen: true
  },
  { i: 'kocarky', r: ['porodnice', 'cekarna', 'chodba_h'], s: ['kocarek', 'kocarek', 'kocarek', 'latky'], t: 'Kočárky čekají srovnané podle čísel.' },
  {
    i: 'izolace',
    r: ['luzka', 'ordinace', 'rehabilitace', 'hpokoj'],
    s: ['barikada', 'luzko', 'lahve', 'carky @NW', 'kybliky'],
    m: ['barikada', 'carky'],
    t: 'Zavřeli se zevnitř. Čárek na zdi je čtyřicet.'
  },
  {
    i: 'leky',
    r: ['lekarna', 'sesterna', 'ordinace'],
    s: ['skrin_leky @NW', 'skrin_leky @NW', 'knihy_hromada', 'vaha', 'svicky*'],
    m: ['vaha'],
    t: 'Seznam jmen a gramů. Poslední řádek patří tomu, kdo ho psal.'
  },
  // ——— úřady a práce ———
  {
    i: 'spisy',
    r: KANC,
    s: ['ohorely', 'kartoteka @NW', 'kartoteka @NW', 'knihy_hromada', 'knihy_hromada', 'krabice'],
    t: 'Pálili tu spisy. Nestihli to.'
  },
  {
    i: 'zapis',
    r: ['zasedacka', 'reditel', 'sborovna', 'obradni'],
    s: ['stul 0 1; stul 2 1?; zidle 0 0; zidle 1 0; zidle 0 2 2; zidle 1 2 2?', 'svicky*', 'mapa_spendliky @NW'],
    t: 'Zápis z porady končí uprostřed slova.'
  },
  { i: 'prespal', r: KANC, s: ['matrace', 'susak', 'kamna_plech', 'fotky @NW'], t: 'Do práce už nedocházel. Zůstal v ní.' },
  {
    i: 'spojeni',
    r: ['ustredna', 'velin', 'kabinet', 'radio'],
    s: ['radiostena', 'telefon', 'telefon', 'matrace', 'lahve', 'carky @NW'],
    t: 'U mikrofonu je seznam měst. Škrtaná jsou všechna.'
  },
  {
    i: 'zpravy',
    r: ['redakce', 'kancelar', 'ustredna', 'knihovna'],
    s: ['noviny_stoh', 'noviny_stoh', 'noviny_stoh', 'psaci_stroj', 'lampa'],
    t: 'Zítřejší noviny. Datum nesedí o tři roky.'
  },
  {
    i: 'zpravy2',
    r: ['redakce', 'kancelar', 'ustredna', 'knihovna'],
    s: ['noviny_stoh', 'noviny_stoh', 'noviny_stoh', 'lampa', 'svicky*'],
    t: 'Ty samé noviny. Jen na nich něco nesedí s těmi prvními.',
    zvl: 1
  },
  {
    i: 'vykres',
    r: ['rysovna', 'kabinet', 'dilna', 'montaz', 'sborovna'],
    s: ['rysovaci_prkno', 'letadylka', 'svicky*', 'zidle', 'lahve'],
    t: 'Na prkně je člun. Pro čtyřicet lidí a dvě krávy.'
  },
  {
    i: 'odbory',
    r: ['satna_p', 'dilna', 'montaz', 'jidelna_v', 'rozvodna'],
    s: ['zidle 0 0; zidle 1 0; zidle 2 0?', 'kamna_plech', 'nastenka @NW', 'lahve', 'sachy_stolek'],
    m: ['nastenka'],
    t: 'Rozpis směn pokračuje ještě rok po poslední výplatě.'
  },
  // ——— kultura a hotely ———
  { i: 'svatba', r: SPOLEC, s: ['svatba°| svatba', 'gramofon', 'lahve', 'lahve', 'kvetina'], t: 'Prostřeno pro třicet. Najedli se jen dva.' },
  {
    i: 'tanec',
    r: ['tanecni', 'spol', 'foyer', 'bar', 'hudebna'],
    s: ['gramofon°| gramofon', 'zidle', 'zidle', 'lahve', 'svicky*'],
    t: 'Deska je ohraná do hladka. Tancovalo se dlouho.'
  },
  {
    i: 'kufry',
    r: [...LUZKA, 'uschovna', 'cekarna', 'cekarna_n'],
    s: ['kufry_doma', 'kufry_doma', 'kufry_doma', 'kocarek', 'fotky @NW'],
    t: 'Zabaleno, převázáno, podepsáno. A nikdo nepřišel.'
  },
  {
    i: 'maskerna',
    r: ['satna_her', 'satna', 'hpokoj_l'],
    s: ['zrcadlo_herec*', 'figurina', 'figurina', 'satstvo', 'svicky*'],
    t: 'Na zrcadle rtěnkou: hrajeme, i kdyby přišel jeden.'
  },
  {
    i: 'platna',
    r: ['sklad_kulis', 'vystava_m', 'spol', 'zahrada_z'],
    s: ['platna', 'platna', 'stojan', 'kybliky', 'zidle'],
    t: 'Pořád jedno okno a za ním pokaždé jiné jaro.'
  },
  {
    i: 'uly',
    r: ['zahrada_z', 'kabinet', 'sklad_kulis', 'druzina'],
    s: ['uly', 'sazenice', 'sazenice', 'kybliky'],
    t: 'Zachránili úl. Přestěhovali ho k topení.'
  },
  {
    i: 'zahradnik',
    r: ['zahrada_z', 'chodba_h', 'spol', 'rehabilitace'],
    s: ['vana_zahradka', 'truhlik_rajce', 'truhlik_rajce', 'kresby @NW', 'kybliky'],
    m: ['truhlik_rajce'],
    t: 'Cedulky u rostlin nesou jména lidí.'
  },
  {
    i: 'stan',
    r: [...LUZKA, 'spol', 'zasedacka', 'cekarna'],
    s: ['stan_pokoj°| stan_pokoj', 'svicky*', 'kufry_doma', 'knihy_hromada'],
    t: 'Stan uvnitř domu. V něm je pořád o tři stupně víc.'
  },
  {
    i: 'sachy',
    r: ['spol', 'herna', 'kurarna', 'vratnice', 'cajovna'],
    s: ['sachy_stolek 0 0; zidle 1 0 3 | sachy_stolek', 'svicky*', 'lahve', 'carky @NW'],
    t: 'Rozehraná partie. Bílý je na tahu už dvě zimy.'
  },
  {
    i: 'pokladna',
    r: ['pokladna', 'uschovna', 'cekarna_n'],
    s: ['noviny_stoh', 'kybliky', 'satstvo', 'kufry_doma'],
    t: 'Jízdenky srovnané po stovkách. Prodaly se do jedné.',
    d: ['nadrazi']
  },
  {
    i: 'propusteni',
    r: ['recepce', 'sesterna', 'archiv', 'cekarna'],
    s: ['kartoteka', 'kartoteka', 'satstvo', 'kybliky'],
    t: 'Kartotéka podle abecedy. U všech stejný den propuštění.',
    d: ['nemocnice', 'poliklinika', 'lazne']
  },
  {
    i: 'host',
    r: ['recepce', 'hpokoj', 'bar'],
    s: ['knihy_hromada', 'kufry_doma', 'kufr', 'svicky*'],
    t: 'Poslední zápis v knize hostů: prosím nerušit.',
    d: ['hotel', 'lazne']
  },
  {
    i: 'fronta',
    r: ['prepazky', 'posta', 'cekarna', 'vestibul'],
    s: ['zidle 0 0; zidle 1 0; zidle 2 0?', 'satstvo', 'kufry_doma', 'kufr'],
    t: 'Fronta se rozešla. Židle drží místo kabátem.',
    d: ['urad', 'poliklinika', 'nadrazi']
  },
  // ——— kasárna a vězení ———
  {
    i: 'postele',
    r: ['noclehy', 'satna_p'],
    s: ['# palanda_voj 3 3 0 5', 'fotky @NW', 'fotky @NW', 'svicky*'],
    m: ['palanda_voj', 'fotky'],
    t: 'U každé postele fotografie. Obrácené ke zdi.',
    jen: true
  },
  {
    i: 'kapela',
    r: ['spol', 'noclehy', 'hudebna', 'jidelna_v'],
    s: ['bubny', 'violoncello', 'gramofon', 'zidle', 'zidle'],
    t: 'Cvičili jedinou píseň. Noty končí před refrénem.'
  },
  { i: 'odchod', r: ['cela', 'navstevy', 'straznice'], s: ['kufr', 'satstvo', 'carky @NW', 'zidle'], t: 'Dveře nechali odemčené. Odešel jen jeden.' },
  {
    i: 'krejci',
    r: ['pradelna', 'dilna', 'satna', 'kocarkarna'],
    s: ['latky', 'latky', 'panna', 'zehlici', 'svicky*'],
    m: ['panna'],
    t: 'Ze stanů se tu šily dětské kabáty.'
  }
];
/** Co o výjevech na patře rozhodlo město (game/vydani.ts). */
export interface VyjevyMesta {
  /** tenhle tu hráč už jednou měl, a v které místnosti */ muj?: [string, number];
  /** tyhle už jsou jinde */ bylo: string[];
  /** tenhle má přednost */ dej?: string;
}
const MA = new Map<string, Vyjev[]>();
/** Podle čeho se výjev pozná. */
export const hlavniVec = (v: Vyjev): string[] => v.m || [v.s[0].match(/[a-z_]+/)![0]];
/**
 * Které výjevy se na patro hodí a do které místnosti, od nejlepšího. Vyberou se z domu, takže se v něm nic neopakuje.
 * `o` říká, co už o tom rozhodlo město: který výjev tu hráč jednou měl, které už má jinde a který má přednost.
 */
export function vyjevyPatra(b: Bld, f: number, rooms: Room[], o?: VyjevyMesta): { v: Vyjev; room: number }[] {
  if (f < 0) return [];
  const k = b.seed + '/' + b.id,
    r = rng(hash(k + '/vyjev/' + f)),
    kam = (v: Vyjev) => r.shuf(rooms.filter(q => v.r.includes(q.type) && q.cells.length > 13)).map(q => ({ v, room: q.id })),
    dej = o?.muj?.[0] || o?.dej,
    napred = dej ? VYJEVY.filter(v => v.i === dej).flatMap(kam) : [];
  if (o?.muj) return napred.sort((a, b) => +(b.room === o.muj![1]) - +(a.room === o.muj![1]));
  if (!r.ch(0.7)) return napred;
  let L = MA.get(k);
  if (!L) {
    if (MA.size > 60) MA.clear();
    MA.set(k, (L = rng(hash(k + '/výjevy')).shuf(VYJEVY.filter(v => !v.zvl && (!v.d || v.d.includes(b.kind))))));
  }
  // každé patro má z pořadí vlastní díl: dvě patra tak nikdy nesáhnou po stejném
  const n = Math.max(1, Math.floor(L.length / Math.max(3, b.floors)));
  return [
    ...napred,
    ...L.slice(f * n, f * n + n)
      .filter(v => !o?.bylo.includes(v.i))
      .flatMap(kam)
  ];
}
