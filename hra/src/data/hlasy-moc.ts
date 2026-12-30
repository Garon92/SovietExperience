// POZOR, PROZRAZUJE: hlasy, které vedou k moci. Volají z obyčejných měst a otevírají to, co hra už má: potíže měst, světlo, budovy se správcem a pány krajů.
import type { Maly } from './hlasy-male';
import type { Dava } from '../game/dary';
/** potiz = město si neví rady, svetlo = chtějí rozsvítit, dum = zavření v budově, pan = někdo ví, jak na pána kraje */
export type Moc = 'potiz' | 'svetlo' | 'dum' | 'pan';
/** Co je slyšet z města, kde se něco pokazilo. Nejvýš osm slov, ostatní dodá sama potíž. */
export const VOLA_POTIZ: Record<string, string> = {
  fronta: 'Chleba došel v pět. Stojíme tu dál.',
  krysy: 'Ve skladu je slyšíme chodit. Je jich moc.',
  dodavka: 'Nejezte konzervy se zelenou etiketou. Pomozte nám.',
  zahony: 'Někdo nám v noci vykopal všechny brambory.',
  mlyn: 'Obilí máme. Mouku ne. Mlýn mlčí.',
  kolchoz: 'Traktor stojí a předseda taky. Nic nevezou.',
  led_ryby: 'Kra se utrhla. Vidíme jejich lampu.',
  sucho: 'Nepršelo od jara. Studna je prázdná.',
  kotel: 'Praskl nám kotel. Do rána vymrzneme.',
  okna: 'V celém domě není jediné sklo. Táhne.',
  park: 'Spálili jsme i lavičky. Co teď?',
  vagony: 'Uhlí projelo kolem. Ani nezpomalilo.',
  klicnik: 'Kotelna je zamčená. Topič odešel. I klíč.',
  chripka: 'Půl domu leží. Druhá půl kašle.',
  motory: 'Motory zamrzly. Nikdo k nám nedojede.',
  halda: 'Hoří halda za městem. Nejde uhasit.',
  trafo: 'Trafo hoří modře. Nikdo k němu nesmí.',
  odber: 'Světlo nám kradou. Víme kdo. Bojíme se.',
  zarovky: 'Zbyla nám jedna žárovka. Střídáme se.',
  vedeni: 'Drát leží přes silnici a prská.',
  pocitac: 'Počítač vypnul město. Ptá se na heslo.',
  nafta_dosla: 'Nemocnice jede na svíčky. Dochází i ty.',
  odchod: 'Odcházejí po jednom. Dveře nechávají otevřené.',
  deti: 'Děti se tu nudí. Něco rozebírají.',
  svatby: 'Dvě svatby, jeden sál. Přijďte rychle.',
  vlak_lidi: 'Přijel vlak. Dvě stě lidí, nikdo nemluví.',
  hokej: 'Dnes hrajeme s Kanadou. Nemáme na čem.',
  rozhlas: 'Tohle je jediné rádio, které tu hraje.',
  matriky: 'Na úřadě žije tisíc mrtvých. Berou příděly.',
  vypalne: 'Zítra si přijdou pro další. Nemáme.',
  noc: 'Stopy vedou k lesu. Zpátky žádné.',
  smecka: 'Děti nejdou ven. Před školou sedí psi.',
  sirena: 'Houká třetí den. Nikdo nespí.',
  konec: 'Ve středu prý všechno skončí. Zase.',
  utek: 'Utekli tři. Jeden sedí u nás v kuchyni.',
  kamen: 'Kluci našli kámen. V noci svítí.',
  klany: 'Střílejí se kvůli krávě. Už druhý den.',
  lod_duchu: 'V přístavu svítí loď. Nikdo na ní není.'
};
/** Co je slyšet, když už někde svítí hráčova města. */
export const VIDI_SVETLO = ['Vidíme na nebi vaše světlo. My chceme taky.', 'Prý rozsvěcíte města. Platí to i pro nás?'];
type Predl = Omit<Maly, 'o'> & { o: []; moc: Moc };
/** Volby na místě skládá hra (game/hlas-moc.ts), protože záleží na městě. */
export const MOCNE: Predl[] = [
  {
    id: 'potiz',
    moc: 'potiz',
    d: 'moc',
    ic: 'threat',
    cs: 'Potíž',
    ru: 'Lidi kolem lampy',
    v: ['Slyší nás někdo? Nevíme si rady.'],
    t: '',
    s: '',
    vez: ['@bolt:jedna opravená trafostanice', '@people:pověst v celém kraji'],
    kdo: 2,
    o: [],
    kul: ['barel', 'lavicka', 'bedna'],
    dar: ['', '']
  },
  {
    id: 'svetlo',
    moc: 'svetlo',
    d: 'moc',
    ic: 'bulb',
    cs: 'Devátý rok po tmě',
    ru: 'Lampa, která nesvítí',
    v: ['Devátý rok bez světla. Slyší nás někdo?', 'Máme kabel. Nemáme nikoho, kdo to umí.', 'Žárovky máme schované. Čekáme na proud.'],
    t: 'Čekají na někoho, kdo jim rozsvítí město.',
    s: '„Posbírali jsme, co šlo. Na jednu trafostanici to vyjde.“',
    vez: ['kabel', 'cu', '@bulb:město, které svítí'],
    kdo: 3,
    o: [],
    kul: ['lucerna', 'lavicka', 'kufr'],
    spolu: { n: 3 },
    dar: ['lampa_ulice', 'Pouliční lampa. Poslali ti ji ti, kterým zase svítí.']
  },
  {
    id: 'dum',
    moc: 'dum',
    d: 'moc',
    ic: 'door',
    cs: 'Zavření uvnitř',
    ru: 'Skříň přede dveřmi',
    // v kterém patře to je, se řekne až na místě: většina budov je jen přízemní
    v: ['Zatarasili jsme dveře. Pořád buší.', 'Jsme tu čtyři. Za dveřmi jsou oni.', 'Chodbou někdo chodí. My to nejsme.'],
    t: 'Drží se v jedné místnosti a zbytek domu má někdo jiný.',
    s: '„Já vylezl{|a} oknem. Tři jsou pořád uvnitř.“',
    vez: ['@home:budova, která dává dvojnásob', '@people:lidé, kteří v ní zůstanou'],
    kdo: 1,
    o: [],
    kul: ['kufr', 'ohniste', 'prekazky'],
    dar: ['kufry', 'Kufry těch, co byli zavření uvnitř. Už je nepotřebují.']
  },
  {
    id: 'pan',
    moc: 'pan',
    d: 'moc',
    ic: 'crown',
    cs: 'Vím, kde spí',
    ru: 'Dvůr za sídlem',
    v: ['Víme, kdo nám zhasíná. A kde spí.', 'Třetinu platíme nahoru. Letos chtějí půlku.', 'Hledám někoho, kdo se nebojí. Víc neřeknu.'],
    t: 'Zná slabinu toho, kdo tomuhle kraji vládne.',
    s: '„Všechno ti dát nemůžu. Vyber si jedno.“',
    vez: ['@crown:slabina pána kraje', '@map:kde sídlí'],
    kdo: 2,
    o: [],
    kul: ['barel', 'popelnice', 'krabice'],
    dar: ['kreslo', 'Křeslo po pánovi kraje. Nikdo si do něj nechce sednout.']
  }
];
/** Co jejich dárky dělají doma. */
export const DAR_MOC: Partial<Record<Moc, Dava>> = { svetlo: { obrana: 2 }, dum: { luzka: 1 }, pan: { obrana: 4 } };
/** Co se ozve v rádiu, když je hotovo. */
export const DIK: Record<Exclude<Moc, 'potiz'>, string[]> = {
  svetlo: ['Svítí to! Slyšíte? Svítí to!', 'Děti si myslí, že je ráno.'],
  dum: ['Jsme venku. Všichni čtyři.', 'Zůstaneme tady. Teď už je to naše i tvoje.'],
  pan: ['Dneska v noci nikdo nezhasl.', 'Nahoře je ticho. Poprvé.']
};
/** Pánova slabina: co s ní jde a co to na místě řekne. */
export interface Slabina {
  id: 'straze' | 'dopis' | 'upis';
  ic: string;
  cs: string;
  t: string;
  /** co to udělá */ da: string;
}
export const SLABINY: Slabina[] = [
  { id: 'straze', ic: 'people', cs: 'Odlákat stráže', t: '„Zakřičím, že hoří sklad. Půlka poběží.“', da: 'v sídle bude polovina jeho lidí' },
  { id: 'dopis', ic: 'dopis', cs: 'Vzít starý dopis', t: '„Přečti to nahlas. Pak bude chvíli ticho.“', da: 'mnohem snáz se nechá přesvědčit' },
  { id: 'upis', ic: 'papir', cs: 'Vzít dlužní úpis', t: '„Dluží víc, než má. Ať o tom ví.“', da: 'za odchod bude chtít skoro o polovinu míň' }
];
