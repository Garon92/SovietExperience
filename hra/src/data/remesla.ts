// Řemeslo města: čím tam lidé žili, to jim jde od ruky. Komu tam stojí dvůr, tomu tyhle stroje jedou rychleji.
// Čím menší město, tím víc žilo jednou věcí, a tím větší je to rozdíl. Velkoměsto má zase víc domů a lepší obchody.
import { MESTO } from './cities';
import { jeMale, kMestu, misto, type Male } from './mista';
import { hash } from '../core/rng';
export interface Remeslo {
  id: string;
  cs: string;
  ic: string;
  /** které stroje to zrychlí */ stroje: string[];
  /** totéž slovy, „rychlejší jsou …“ */ co: string;
  /** jde o zdroje: nejedou rychleji, ale dají víc proudu */ proud?: 1;
}
const R = (id: string, cs: string, ic: string, stroje: string, co: string, proud?: 1): Remeslo => ({
  id,
  cs,
  ic,
  stroje: stroje.split(' '),
  co,
  proud
});
export const REMESLA: Record<string, Remeslo> = Object.fromEntries(
  [
    R('hute', 'Hutě', 'hut', 'pec slevarna koksovna elektrolyza', 'pece, slévárny a koksovny'),
    R('doly', 'Doly', 'pick', 'rypadlo hlubina', 'rypadla a hlubinné vrty'),
    R('nafta', 'Nafta', 'ropa', 'vrt rafinerie', 'vrty a rafinerie'),
    R('atom', 'Energetika', 'rad', 'kotel turbo teplarna agregat', 'kotle, teplárny a turbíny', 1),
    R('vesmir', 'Kosmodrom', 'raketa', 'ustav kreslirna montaz', 'kreslírny, ústavy a montáže'),
    R('zbrojovka', 'Zbrojovka', 'armada', 'municka slevarna', 'muniční dílny a slévárny'),
    R('pristav', 'Přístav', 'lod', 'konzervarna prekladiste', 'konzervárny a překladiště'),
    R('lom', 'Kamenolomy', 'hory', 'betonarka rypadlo', 'betonárky a rypadla'),
    R('textil', 'Textilky', 'bavlna', 'tkalcovna', 'tkalcovny'),
    R('caj', 'Čaj a víno', 'cup', 'cajovna palirna sklenik', 'čajovny, palírny a skleníky'),
    R('drevo', 'Dřevo', 'les', 'katr dilna', 'katry a dílny'),
    R('obili', 'Obilí', 'obili', 'pole mlyn pekarna', 'pole, mlýny a pekárny'),
    R('elektro', 'Elektro', 'elektro', 'elektro kabelovna', 'elektrodílny a kabelovny'),
    R('strojirny', 'Strojírny', 'gears', 'dilna montaz', 'dílny a montážní haly')
  ].map(r => [r.id, r])
);
/** Čím žije město, které v téhle vlastnosti vyniká. Pořadí = co je vzácnější, to je pro něj důležitější. */
const Z_POVAHY: [string, string][] = [
  ['vesmir', 'vesmir'],
  ['jadro', 'atom'],
  ['ocel', 'hute'],
  ['uhli', 'doly'],
  ['ropa', 'nafta'],
  ['pristav', 'pristav'],
  ['armada', 'zbrojovka'],
  ['hory', 'lom']
];
/** A čím ostatní města v kraji. */
const V_KRAJI: Record<string, string[]> = {
  sever: ['doly', 'drevo', 'pristav'],
  stred: ['strojirny', 'elektro', 'textil', 'obili'],
  povolzi: ['obili', 'strojirny', 'zbrojovka'],
  ural: ['hute', 'zbrojovka', 'strojirny'],
  zsibir: ['nafta', 'drevo', 'obili'],
  vsibir: ['drevo', 'hute', 'doly'],
  jakut: ['doly', 'drevo'],
  dalny: ['drevo', 'pristav', 'strojirny'],
  jih: ['obili', 'strojirny', 'caj'],
  ukraj: ['obili', 'strojirny', 'elektro', 'doly'],
  pobalti: ['elektro', 'strojirny', 'drevo', 'textil'],
  kavkaz: ['caj', 'lom'],
  kazach: ['obili', 'hute', 'doly'],
  asie: ['textil', 'caj']
};
/** Malá místa u měst žijí jen tím, kvůli čemu stojí. */
const Z_MISTA: Record<string, string> = {
  dul: 'doly',
  pec: 'hute',
  rafinerie: 'nafta',
  pila: 'drevo',
  kolchoz: 'obili',
  vesnice: 'obili',
  cajovna: 'caj',
  bavlna: 'textil',
  rybarna: 'pristav',
  vraky: 'hute',
  hraz: 'atom',
  raketa: 'vesmir',
  objekt: 'zbrojovka'
};
/** O kolik to řemeslo zrychlí: osada, městečko, město, velké město, milionové. */
const SILA = [0, 0.6, 0.5, 0.35, 0.25, 0.15];
const pam = new Map<string, [Remeslo, number] | null>();
/** Řemeslo místa a o kolik zrychlí svoje stroje; null = nemá žádné. */
export function remesloM(id: string): [Remeslo, number] | null {
  const v = pam.get(id);
  if (v !== undefined) return v;
  const b = kMestu(id),
    m = MESTO[b];
  let r = '';
  if (jeMale(id)) r = Z_MISTA[(misto(id) as Male | undefined)?.typ || ''] || '';
  else if (m && b !== 'moskva') {
    const L = V_KRAJI[m.kraj] || [];
    r = Z_POVAHY.find(([t]) => (m.tags as string[]).includes(t))?.[1] || L[hash('remeslo' + b) % L.length] || '';
  }
  const o = r ? ([REMESLA[r], SILA[jeMale(id) ? 1 : m.pop]] as [Remeslo, number]) : null;
  pam.set(id, o);
  return o;
}
/** O kolik je ve městě rychlejší tenhle stroj; 0 = o nic. U zdrojů o kolik dají víc proudu. */
export function remesloK(id: string, stroj: string): number {
  const r = remesloM(id);
  return r && r[0].stroje.includes(stroj) ? r[1] : 0;
}
/** Kolikrát míň nájezdníků chodí tam, kde o hráči nemá kdo vyprávět: v osadě a v městečku. */
export const klidM = (id: string): number => (jeMale(id) ? 0.7 : ({ 1: 0.7, 2: 0.85 } as Record<number, number>)[MESTO[kMestu(id)]?.pop] || 1);
