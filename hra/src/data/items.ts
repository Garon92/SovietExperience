// Všechny věci ve hře. Pořadí a id odpovídá atlasu assets/items.webp. Druhá polovina je ve veci.ts.
import { KORIST } from './korist';
import { VECI } from './veci';
export type Cat = 'jidlo' | 'leky' | 'zbran' | 'naboje' | 'odev' | 'nastroj' | 'material' | 'cennost';
export type Slot = 'zbran' | 'zbran2' | 'hlava' | 'oblicej' | 'telo' | 'vesta' | 'ruce' | 'nohy' | 'zada' | 'svetlo';
/** Druh suroviny do hrnce. */
export type Druh = 'maso' | 'ryba' | 'koren' | 'zrno' | 'koreni' | 'sladke' | 'alkohol' | 'tuk';
/** Dvanáct druhů zboží, se kterými počítá ekonomika Svazu. */
export type Zb = 'obili' | 'ryby' | 'uhli' | 'ropa' | 'kov' | 'drevo' | 'bavlna' | 'leky' | 'elektro' | 'naboje' | 'caj' | 'sul';
export interface Item {
  id: string;
  cs: string;
  cat: Cat;
  kg: number;
  val: number;
  q: number;
  food?: number;
  water?: number;
  warm?: number;
  nrg?: number;
  hp?: number;
  rad?: number;
  slot?: Slot;
  arm?: number;
  heat?: number;
  cap?: number;
  dmg?: [number, number];
  ap?: number;
  rng?: number;
  hit?: number;
  crit?: number;
  noise?: number;
  ammo?: string;
  use?: number;
  quiet?: number;
  stack?: number;
  hint?: string;
  look?: string;
  /** kolik ran je v zásobníku */ mag?: number;
  /** druh suroviny do hrnce */ druh?: Druh;
  /** do které skupiny zboží patří (cena se řídí městem) */ zb?: Zb;
  /** materiál: pevnost, váha, mráz, vodivost (0–10) */ mat?: [number, number, number, number];
  /** házecí: co udělá při dopadu */ hod?: 'ohen' | 'vybuch' | 'kour' | 'kyselina' | 'zar' | 'plyn';
  /** výbava navíc: ochrana před zářením %, před horkem, ruší postih */ ochr?: number;
  chlad?: number;
  /** kraje, kde je běžná */ kr?: string[];
  /** jen pro příběh a zakázky, nejde koupit */ zvl?: 1;
  /** z dílny: násobek opotřebení, jak snáší mráz (0–10, běžně 5), o kolik míň se zasekává */ ot?: number;
  mz?: number;
  jam?: number;
  /** bonusy z úprav */ mm?: [any, number][];
  /** zvláštní účinky z úprav */ ef?: Partial<Record<'krvaci' | 'omracen' | 'prurez' | 'lept' | 'bajonet' | 'svetlo' | 'skrys', number>>;
}
const I = (id: string, cs: string, cat: Cat, kg: number, val: number, q: number, o: Partial<Item> = {}): Item => ({ id, cs, cat, kg, val, q, ...o });
export const QN = ['běžné', 'dobré', 'deficit', 'import', 'ze Západu'],
  QC = ['#8f8a78', '#7fa04c', '#4f8fc4', '#a565c0', '#e08a2c'];
const L: Item[] = [
  I('tusonka', 'Tušonka', 'jidlo', 0.5, 12, 1, { food: 45 }),
  I('sguscenka', 'Sgušonka', 'jidlo', 0.4, 14, 2, { food: 32, nrg: 10 }),
  I('chleb', 'Černý chléb', 'jidlo', 0.6, 6, 0, { food: 26 }),
  I('sproty', 'Šproty', 'jidlo', 0.2, 8, 1, { food: 20 }),
  I('okurky', 'Okurky', 'jidlo', 1.6, 7, 0, { food: 14, water: 18 }),
  I('pohanka', 'Pohanka', 'jidlo', 0.8, 6, 0, { food: 22, hint: 'syrová skoro nezasytí, uvař ji' }),
  I('caj', 'Čaj', 'jidlo', 0.05, 9, 1, { warm: 22, nrg: 6, water: 4 }),
  I('cukr', 'Cukr', 'jidlo', 0.5, 8, 1, { food: 10, nrg: 12 }),
  I('vodka', 'Vodka', 'jidlo', 0.6, 14, 1, { warm: 30, nrg: -10, water: -6 }),
  I('voda', 'Voda', 'jidlo', 0.7, 4, 0, { water: 42 }),
  I('brambory', 'Brambory', 'jidlo', 1, 6, 0, { food: 24, hint: 'syrové skoro nezasytí, uvař je' }),
  I('cokolada', 'Čokoláda', 'jidlo', 0.1, 16, 2, { food: 16, nrg: 16 }),
  I('obvaz', 'Obvaz', 'leky', 0.05, 9, 0, { hp: 20 }),
  I('jod', 'Jód', 'leky', 0.05, 14, 1, { rad: -30 }),
  I('penicilin', 'Penicilin', 'leky', 0.05, 30, 3, { hp: 45 }),
  I('zelenka', 'Zelenka', 'leky', 0.05, 7, 0, { hp: 10 }),
  I('lekarnicka', 'Lékárnička', 'leky', 0.5, 38, 2, { hp: 60, rad: -10 }),
  I('prasky', 'Prášky', 'leky', 0.02, 10, 1, { hp: 12, nrg: 14 }),
  I('gp5', 'Plynovka GP-5', 'odev', 0.9, 34, 2, { slot: 'oblicej', arm: 1, heat: 1, look: 'gp5', hint: 'bez filtru zastaví jen půlku záření' }),
  I('filtr', 'Filtr', 'nastroj', 0.3, 18, 1, { hint: 'do plynovky, vydrží 90 minut v záření' }),
  I('usanka', 'Ušanka', 'odev', 0.3, 16, 1, { slot: 'hlava', arm: 1, heat: 4, look: 'usanka' }),
  I('vatnik', 'Vatník', 'odev', 2, 22, 1, { slot: 'telo', arm: 3, heat: 6, look: 'vatnik' }),
  I('valenky', 'Valenky', 'odev', 1.4, 18, 1, { slot: 'nohy', arm: 0, heat: 5, quiet: 25, look: 'valenky' }),
  I('bagancata', 'Bagančata', 'odev', 1.6, 18, 1, { slot: 'nohy', arm: 2, heat: 2, look: 'boty' }),
  I('helma', 'Helma', 'odev', 1.3, 30, 2, { slot: 'hlava', arm: 6, heat: 1, look: 'helma' }),
  I('vesta', 'Neprůstřelka', 'odev', 6, 70, 3, { slot: 'vesta', arm: 13, look: 'vest' }),
  I('batoh', 'Batoh', 'odev', 1.2, 26, 1, { slot: 'zada', cap: 16, look: 'pack' }),
  I('nuz', 'Nůž', 'zbran', 0.2, 12, 0, { slot: 'zbran', dmg: [5, 9], ap: 3, rng: 1, hit: 8, crit: 14, noise: 2, look: 'nuz' }),
  I('sekera', 'Sekera', 'zbran', 1.8, 26, 1, { slot: 'zbran', dmg: [10, 18], ap: 5, rng: 1, hit: -2, crit: 8, noise: 5, look: 'sekera' }),
  I('pacidlo', 'Páčidlo', 'zbran', 1.9, 22, 0, {
    slot: 'zbran',
    dmg: [7, 12],
    ap: 4,
    rng: 1,
    hit: 2,
    crit: 5,
    noise: 5,
    look: 'pacidlo',
    hint: 'otevře i zamčené'
  }),
  I('hasak', 'Hasák', 'zbran', 2.2, 18, 0, { slot: 'zbran', dmg: [7, 13], ap: 4, rng: 1, hit: 0, crit: 6, noise: 5, look: 'hasak' }),
  I('pistole', 'Pistole', 'zbran', 0.8, 60, 2, {
    slot: 'zbran',
    dmg: [11, 17],
    ap: 4,
    rng: 12,
    hit: 4,
    crit: 10,
    noise: 14,
    ammo: 'naboje9',
    look: 'pistole'
  }),
  I('brokovnice', 'Dvouhlavňovka', 'zbran', 3.2, 85, 2, {
    slot: 'zbran',
    dmg: [20, 38],
    ap: 5,
    rng: 6,
    hit: 14,
    crit: 8,
    noise: 18,
    ammo: 'naboje12',
    look: 'brokovnice'
  }),
  I('puska', 'Mosinka', 'zbran', 4, 110, 3, {
    slot: 'zbran',
    dmg: [26, 42],
    ap: 6,
    rng: 22,
    hit: 8,
    crit: 18,
    noise: 18,
    ammo: 'naboje762',
    look: 'puska'
  }),
  I('samopal', 'Kalašnikov', 'zbran', 3.6, 170, 4, {
    slot: 'zbran',
    dmg: [24, 40],
    ap: 5,
    rng: 15,
    hit: 2,
    crit: 12,
    noise: 20,
    ammo: 'naboje762',
    use: 3,
    look: 'samopal'
  }),
  I('molotov', 'Molotov', 'zbran', 0.7, 20, 1, { dmg: [18, 30], ap: 5, rng: 8, noise: 12, look: 'molotov', hint: 'hoří kolem dokola' }),
  I('naboje9', 'Náboje 9 mm', 'naboje', 0.01, 3, 1, { stack: 6 }),
  I('naboje12', 'Broky', 'naboje', 0.04, 4, 1, { stack: 4 }),
  I('naboje762', 'Náboje 7,62', 'naboje', 0.02, 4, 2, { stack: 5 }),
  I('baterka', 'Baterka', 'nastroj', 0.3, 16, 0, { slot: 'svetlo' }),
  I('baterie', 'Plochá baterie', 'nastroj', 0.15, 7, 0, { hint: 'do baterky' }),
  I('radio', 'Rádio', 'cennost', 0.6, 26, 2),
  I('dozimetr', 'Dozimetr', 'nastroj', 1, 36, 2, { hint: 'v batohu ukáže záření na mapě' }),
  I('budik', 'Budík', 'nastroj', 0.4, 9, 0, { hint: 'odláká nájemníky' }),
  I('hodinky', 'Hodinky', 'cennost', 0.05, 30, 2),
  I('magnetofon', 'Magneťák', 'nastroj', 1.6, 40, 3, { hint: 'uklidní dům' }),
  I('fotak', 'Foťák', 'cennost', 0.6, 34, 2),
  I('zarovka', 'Žárovka', 'material', 0.04, 10, 1, { hint: 'rozsvítí okno' }),
  I('elektronka', 'Elektronka', 'material', 0.04, 12, 1),
  I('hra', 'Digihra', 'cennost', 0.1, 56, 3),
  I('hrebiky', 'Hřebíky', 'material', 0.2, 3, 0),
  I('prkna', 'Prkna', 'material', 1, 4, 0),
  I('drevo', 'Dřevo', 'material', 1.2, 3, 0, { hint: 'do kamen' }),
  I('latka', 'Látka', 'material', 0.3, 4, 0),
  I('drat', 'Drát', 'material', 0.3, 4, 0, { hint: 'i jako šperhák' }),
  I('izolepa', 'Modrá izolepa', 'material', 0.1, 9, 1),
  I('lano', 'Lano', 'material', 0.8, 7, 0),
  I('kanystr', 'Benzín', 'material', 4, 30, 2, { hint: 'do auta, do lampy a do generátoru' }),
  I('soucastky', 'Součástky', 'material', 0.4, 7, 1),
  I('cigarety', 'Cigarety', 'cennost', 0.03, 10, 1),
  I('zapalky', 'Zápalky', 'nastroj', 0.02, 4, 0),
  I('svicka', 'Svíčka', 'nastroj', 0.1, 4, 0),
  I('mydlo', 'Mýdlo', 'cennost', 0.2, 6, 0, { hint: 'po umytí se líp mluví i obchoduje' }),
  I('samovar', 'Samovar', 'cennost', 3.2, 60, 3),
  I('matrjoska', 'Matrjoška', 'cennost', 0.3, 18, 1),
  I('odznak', 'Odznak', 'cennost', 0.02, 12, 1),
  I('harmonika', 'Harmonika', 'cennost', 4, 55, 2),
  I('klice', 'Svazek klíčů', 'nastroj', 0.1, 14, 1, { hint: 'možná sedne do dveří, čím víc svazků, tím spíš' }),
  I('noviny', 'Noviny', 'material', 0.1, 1, 0),
  I('kniha', 'Kniha', 'cennost', 0.4, 7, 0, { hint: 'přečti, zkušenosti' }),
  I('sachy', 'Šachy', 'cennost', 0.8, 15, 1),
  I('cihly', 'Cihly', 'material', 2.2, 3, 0),
  I('uhli', 'Uhlí', 'material', 0.8, 3, 0, { hint: 'do pece, kotle i kamen' }),
  I('srot', 'Šrot', 'material', 0.6, 2, 0, { hint: 'na pásy a ocel' }),
  I('ocel', 'Ocel', 'material', 0.8, 9, 1, { hint: 'ze šrotu a uhlí' })
];
// doplnění starších věcí: zásobníky, druhy do hrnce, zboží a vlastnosti materiálů
const DOPLN: Record<string, Partial<Item>> = {
  pistole: { mag: 8 },
  brokovnice: { mag: 2 },
  puska: { mag: 5 },
  samopal: { mag: 30 },
  molotov: { hod: 'ohen' },
  tusonka: { druh: 'maso', zb: 'obili' },
  chleb: { druh: 'zrno', zb: 'obili' },
  pohanka: { druh: 'zrno', zb: 'obili' },
  brambory: { druh: 'koren', zb: 'obili' },
  okurky: { druh: 'koren', zb: 'obili' },
  sproty: { druh: 'ryba', zb: 'ryby' },
  sguscenka: { druh: 'sladke', zb: 'obili' },
  cukr: { druh: 'sladke', zb: 'obili' },
  cokolada: { druh: 'sladke', zb: 'caj' },
  vodka: { druh: 'alkohol', zb: 'obili' },
  caj: { druh: 'koreni', zb: 'caj' },
  cigarety: { zb: 'caj' },
  obvaz: { zb: 'leky' },
  jod: { zb: 'leky' },
  penicilin: { zb: 'leky' },
  zelenka: { zb: 'leky' },
  lekarnicka: { zb: 'leky' },
  prasky: { zb: 'leky' },
  naboje9: { zb: 'naboje' },
  naboje12: { zb: 'naboje' },
  naboje762: { zb: 'naboje' },
  zarovka: { zb: 'elektro' },
  elektronka: { zb: 'elektro' },
  baterie: { zb: 'elektro' },
  radio: { zb: 'elektro' },
  hra: { zb: 'elektro' },
  soucastky: { zb: 'kov' },
  hrebiky: { zb: 'kov' },
  srot: { zb: 'kov', mat: [5, 8, 4, 6] },
  ocel: { zb: 'kov', mat: [8, 8, 5, 5] },
  drat: { zb: 'kov' },
  prkna: { zb: 'drevo', mat: [3, 4, 7, 0] },
  drevo: { zb: 'drevo', mat: [2, 4, 6, 0] },
  latka: { zb: 'bavlna', mat: [2, 1, 5, 0] },
  lano: { zb: 'bavlna' },
  uhli: { zb: 'uhli' },
  kanystr: { zb: 'ropa' },
  gp5: { ochr: 92 }
};
for (const i of L) Object.assign(i, DOPLN[i.id]);
export const ITEMS: Record<string, Item> = Object.fromEntries([...L, ...VECI].map(i => [i.id, i]));
/** Syrové skoro nezasytí, chce to uvařit. */
export const SYROVE = new Set(['pohanka', 'brambory', 'maso', 'ryba', 'ryze', 'houby']);
export const sytiSyrove = 0.4,
  sytiVarene = 1.7;
export const ORDER = [...L, ...VECI].map(i => i.id);
/** Kořist podle druhu schránky: [věc, váha, max kusů]. */
export const LOOT: Record<string, [string, number, number?][]> = {
  kuchyn: [
    ['chleb', 6],
    ['pohanka', 8],
    ['caj', 5],
    ['cukr', 5],
    ['okurky', 6],
    ['tusonka', 5],
    ['voda', 7],
    ['nuz', 3],
    ['zapalky', 5],
    ['vodka', 4],
    ['mydlo', 3],
    ['sproty', 5],
    ['brambory', 5, 2]
  ],
  lednice: [
    ['okurky', 8],
    ['tusonka', 5],
    ['sguscenka', 5],
    ['voda', 10],
    ['vodka', 6],
    ['sproty', 5],
    ['cokolada', 2],
    ['brambory', 4, 2]
  ],
  obyvak: [
    ['kniha', 9],
    ['vodka', 6],
    ['matrjoska', 5],
    ['fotak', 3],
    ['sachy', 4],
    ['caj', 5],
    ['cigarety', 7],
    ['hodinky', 3],
    ['radio', 3],
    ['odznak', 5],
    ['hra', 1],
    ['cokolada', 4],
    ['zarovka', 6],
    ['samovar', 1.5],
    ['harmonika', 1],
    ['magnetofon', 1.5]
  ],
  satnik: [
    ['latka', 10],
    ['usanka', 5],
    ['vatnik', 4],
    ['valenky', 5],
    ['bagancata', 5],
    ['batoh', 3],
    ['cigarety', 5],
    ['klice', 5],
    ['hodinky', 2],
    ['odznak', 4],
    ['baterka', 4],
    ['gp5', 2.5]
  ],
  postel: [
    ['latka', 8],
    ['kniha', 5],
    ['cigarety', 6],
    ['noviny', 7],
    ['obvaz', 4],
    ['vodka', 4],
    ['pistole', 0.5],
    ['cokolada', 3],
    ['svicka', 4]
  ],
  knihy: [
    ['kniha', 14],
    ['noviny', 8],
    ['odznak', 4],
    ['cigarety', 4],
    ['fotak', 1.5],
    ['sachy', 4],
    ['klice', 3]
  ],
  koupelna: [
    ['mydlo', 9],
    ['obvaz', 8],
    ['zelenka', 8],
    ['jod', 5],
    ['prasky', 6],
    ['voda', 5],
    ['latka', 4],
    ['penicilin', 1]
  ],
  lekar: [
    ['obvaz', 12, 3],
    ['jod', 9, 2],
    ['penicilin', 6],
    ['lekarnicka', 5],
    ['prasky', 9, 2],
    ['zelenka', 7]
  ],
  dilna: [
    ['hrebiky', 10, 3],
    ['drat', 8, 2],
    ['soucastky', 9, 3],
    ['izolepa', 6],
    ['hasak', 4],
    ['pacidlo', 4],
    ['sekera', 2],
    ['elektronka', 4],
    ['latka', 6, 2]
  ],
  kufr: [
    ['latka', 7],
    ['cigarety', 5, 2],
    ['vodka', 4],
    ['fotak', 3],
    ['hodinky', 3],
    ['lekarnicka', 2],
    ['klice', 4],
    ['naboje9', 4, 2],
    ['tusonka', 5, 2],
    ['matrjoska', 3]
  ],
  krabice: [
    ['noviny', 8],
    ['zarovka', 7, 2],
    ['elektronka', 5],
    ['drat', 6],
    ['kniha', 5],
    ['svicka', 6, 2],
    ['hrebiky', 6],
    ['budik', 4],
    ['izolepa', 4],
    ['soucastky', 6],
    ['baterie', 7]
  ],
  bedna: [
    ['naboje762', 7, 3],
    ['naboje9', 7, 3],
    ['tusonka', 8, 3],
    ['filtr', 5],
    ['gp5', 3],
    ['helma', 3],
    ['obvaz', 5, 2],
    ['prkna', 5, 2],
    ['naboje12', 4, 2]
  ],
  trezor: [
    ['hodinky', 8],
    ['pistole', 5],
    ['naboje9', 7, 3],
    ['fotak', 4],
    ['brokovnice', 3],
    ['naboje12', 5, 3],
    ['penicilin', 4],
    ['hra', 3],
    ['puska', 1.5],
    ['cigarety', 6, 4]
  ],
  zbrane: [
    ['puska', 4],
    ['brokovnice', 5],
    ['naboje762', 10, 4],
    ['naboje12', 9, 4],
    ['pistole', 5],
    ['vesta', 2]
  ],
  zasoby: [
    ['tusonka', 8, 2],
    ['pohanka', 9, 2],
    ['chleb', 5],
    ['caj', 5],
    ['cukr', 6],
    ['okurky', 7],
    ['sguscenka', 5],
    ['zapalky', 6],
    ['mydlo', 5],
    ['vodka', 5],
    ['sproty', 6]
  ],
  auto: [
    ['kanystr', 5],
    ['soucastky', 10, 3],
    ['hasak', 5],
    ['drat', 5],
    ['lano', 5],
    ['baterka', 4],
    ['cigarety', 6],
    ['lekarnicka', 2.5],
    ['baterie', 4],
    ['pacidlo', 4]
  ],
  autobus: [
    ['noviny', 8],
    ['cigarety', 6],
    ['soucastky', 8, 3],
    ['kanystr', 4],
    ['voda', 5],
    ['cokolada', 3],
    ['latka', 5],
    ['klice', 3]
  ],
  odpad: [
    ['noviny', 10],
    ['latka', 6],
    ['drat', 6],
    ['prkna', 6],
    ['zarovka', 2],
    ['chleb', 2],
    ['mydlo', 2]
  ],
  kiosek: [
    ['cigarety', 10, 3],
    ['zapalky', 8, 2],
    ['noviny', 9, 2],
    ['cokolada', 6, 2],
    ['odznak', 5],
    ['mydlo', 5],
    ['baterie', 6]
  ],
  garaz: [
    ['soucastky', 10, 3],
    ['hrebiky', 9, 3],
    ['kanystr', 7],
    ['hasak', 5],
    ['sekera', 4],
    ['lano', 6],
    ['prkna', 9, 3],
    ['drat', 7, 2],
    ['okurky', 6, 2],
    ['brambory', 7, 3],
    ['pacidlo', 4],
    ['izolepa', 5]
  ],
  vojsko: [
    ['naboje762', 10, 4],
    ['lekarnicka', 6],
    ['samopal', 2],
    ['vesta', 3],
    ['helma', 5],
    ['filtr', 6],
    ['gp5', 5],
    ['tusonka', 8, 3],
    ['naboje9', 7, 3],
    ['dozimetr', 4],
    ['molotov', 4]
  ]
};
for (const k in KORIST) LOOT[k] = (LOOT[k] || []).concat(KORIST[k]);
/** Kdo v bytě bydlel → co tam najdeš navíc. */
export const THEME: Record<string, { cs: string; ic: string; add: [string, number, number?][]; lock: number }> = {
  rodina: {
    cs: 'rodina',
    ic: 'people',
    add: [
      ['sguscenka', 5],
      ['cokolada', 4],
      ['hra', 1.5],
      ['matrjoska', 4]
    ],
    lock: 0
  },
  duchodci: {
    cs: 'důchodci',
    ic: 'tea',
    add: [
      ['okurky', 8, 2],
      ['prasky', 6],
      ['caj', 6],
      ['samovar', 2.5],
      ['valenky', 4]
    ],
    lock: 0
  },
  opilec: {
    cs: 'opilec',
    ic: 'vodka',
    add: [
      ['vodka', 14, 2],
      ['cigarety', 8],
      ['okurky', 5]
    ],
    lock: 0
  },
  inzenyr: {
    cs: 'inženýr',
    ic: 'gears',
    add: [
      ['elektronka', 9, 2],
      ['drat', 8, 2],
      ['soucastky', 8, 2],
      ['radio', 4],
      ['magnetofon', 3],
      ['dozimetr', 2]
    ],
    lock: 1
  },
  myslivec: {
    cs: 'myslivec',
    ic: 'target',
    add: [
      ['naboje12', 11, 3],
      ['brokovnice', 3.5],
      ['nuz', 6],
      ['naboje762', 6, 2],
      ['puska', 1.5]
    ],
    lock: 2
  },
  doktor: {
    cs: 'doktorka',
    ic: 'bandage',
    add: [
      ['obvaz', 10, 2],
      ['penicilin', 6],
      ['jod', 8],
      ['lekarnicka', 5]
    ],
    lock: 1
  },
  ucitel: {
    cs: 'učitel',
    ic: 'book',
    add: [
      ['kniha', 14, 2],
      ['sachy', 5],
      ['caj', 5]
    ],
    lock: 0
  },
  smelinar: {
    cs: 'šmelinář',
    ic: 'crate',
    add: [
      ['cigarety', 10, 3],
      ['hodinky', 7],
      ['cokolada', 7, 2],
      ['fotak', 6],
      ['hra', 4],
      ['magnetofon', 4],
      ['vesta', 1]
    ],
    lock: 3
  },
  hudebnik: {
    cs: 'muzikant',
    ic: 'music',
    add: [
      ['harmonika', 6],
      ['magnetofon', 7],
      ['vodka', 6]
    ],
    lock: 0
  },
  prazdny: { cs: 'prázdný', ic: 'x', add: [], lock: 0 },
  zaklad: { cs: 'domov', ic: 'home', add: [], lock: 0 }
};
