// POZOR, PROZRAZUJE: karty: kdo je na obrázcích, jaké má balík ruby, na jakém stole se hraje a co kdo u karet prohodí. {muž|žena} podle mluvčího.
/** Barvy: piky, kříže, káry, srdce. */
export const BARVY = [
  { id: 'piky', cs: 'pikov', c: '#25282b', tint: '#33506a' },
  { id: 'krize', cs: 'křížov', c: '#25282b', tint: '#3f5a38' },
  { id: 'kary', cs: 'károv', c: '#a82f1f', tint: '#8a5a1c' },
  { id: 'srdce', cs: 'srdcov', c: '#a82f1f', tint: '#7c2a22' }
] as const;
/** Kluk, dáma a král každé barvy: lidé, které tu člověk potkává. Eso patří zvířeti. */
export const TVARE: string[][] = [
  ['kluk', 'zlodejka', 'veteran', 'vlk'],
  ['vojak', 'babka', 'deda', 'medved'],
  ['zek', 'vedkyne', 'obchodnik', 'krysa'],
  ['hornik', 'doktorka', 'opilec', 'pes']
];
export const JMENO_H = ['šestka', 'sedma', 'osma', 'devítka', 'desítka', 'kluk', 'dáma', 'král', 'eso'];
/** Ruby: barva podkladu, barva kresby a vzor. */
export const RUBY: { id: string; a: string; b: string; v: 'mriz' | 'mraz' | 'tajga' | 'koberec' | 'vlny' }[] = [
  { id: 'mriz', a: '#7c241b', b: '#e6c98a', v: 'mriz' },
  { id: 'mraz', a: '#22405e', b: '#cfe3ee', v: 'mraz' },
  { id: 'tajga', a: '#26442f', b: '#d8c58a', v: 'tajga' },
  { id: 'koberec', a: '#4f1f2b', b: '#d99a4a', v: 'koberec' },
  { id: 'vlny', a: '#2b2a33', b: '#c9a65e', v: 'vlny' }
];
/** Na čem se hraje: pozadí, světlo a co na stole leží (věc, místo v procentech, velikost, natočení). */
export interface StulD {
  id: string;
  cs: string;
  svetlo: string;
  mihani?: 1;
  jede?: 1;
  veci: [i: string, x: number, y: number, v: number, r: number][];
}
export const STOLY: Record<string, StulD> = {
  voskovka: { id: 'voskovka', cs: 'U kuchyňského stolu', svetlo: '#ffcf8a', veci: [['caj', 7, 84, 104, -10], ['cukr', 93, 82, 92, 12]] }, // prettier-ignore
  vlak: { id: 'vlak', cs: 'U okna ve voze', svetlo: '#ffc27a', jede: 1, veci: [['caj', 93, 83, 104, 8], ['suchary', 7, 85, 92, -16]] }, // prettier-ignore
  ohen: { id: 'ohen', cs: 'Na dece u ohně', svetlo: '#ff9a4a', mihani: 1, veci: [['tusonka', 7, 85, 94, -12], ['esus', 93, 83, 106, 8]] }, // prettier-ignore
  bedna: { id: 'bedna', cs: 'Na bedně', svetlo: '#ffd9a0', mihani: 1, veci: [['petrolejka', 93, 80, 122, 3], ['vodka', 7, 83, 104, -9]] }, // prettier-ignore
  sukno: { id: 'sukno', cs: 'V salonním voze', svetlo: '#ffdca6', jede: 1, veci: [['vino', 93, 82, 110, 7], ['hodinky', 7, 86, 78, -24]] } // prettier-ignore
};
/** Co kdo u karet prohodí. */
export const RECI: Record<string, string[]> = {
  rozdal: ['Rozdáno. Nekoukej mi do karet.', 'Karta není kůň, k ránu se vrátí.', 'Tak se ukaž.', 'Míchal{|a} jsem poctivě.'],
  zacinas: ['Začínáš.', 'Ty máš nejnižší trumf. Prosím.', 'Tvůj tah.'],
  zacinam: ['Začínám.', 'Nejnižší trumf mám já.', 'Nejdřív něco malého.'],
  utok: ['Tumáš.', 'A co tohle?', 'Něco malého na zub.', 'Uvidíme.', 'Tohle nepřebiješ.', 'Do páru.'],
  prihod: ['A ještě jednu.', 'Tahle k tomu patří.', 'Mám takovou taky.', 'Neboj, je jich víc.'],
  bije: ['Ne tak rychle.', 'Mám.', 'To nic není.', 'Přebito.', 'Slabé.'],
  trumf: ['Trumf.', 'Škoda jí. Ale beru si to.', 'S tímhle jsem počítal{|a}.'],
  beru: ['Beru. Zima bude dlouhá.', 'Dobře, sem s nimi.', 'Všechno se jednou hodí.', 'Beru, no.'],
  odhoz: ['Pryč s tím.', 'Čisto.', 'Další.'],
  bere: ['Hezky si je srovnej.', 'To je celá knihovna.', 'Však ty se jich zbavíš.', 'Nenastydni pod nimi.'],
  chycen: ['No jo. Dobré oko.', 'To mi přilezlo k ruce samo.', 'Jednou za čas se to povede.', 'Tak si všímáš. Dobře vědět.'],
  krive: ['Umíš to vůbec?', 'Podívej se pořádně.', 'Ta karta je v pořádku. Ty ne.'],
  kouka: ['Oči si nech na svých kartách!', 'Já to viděl{|a}.', 'Za tohle se bere.'],
  vyhral: ['A kdo je durak?', 'Nevadí. Neštěstí v kartách…', 'Příště ti nechám trumf.', 'Dobře se to hrálo. Mně.'],
  prohral: ['Durak jsem já. Stane se.', 'Od koho ses to učil{o}?', 'Zítra chci odvetu.', 'Karty nešly.'],
  nikdo: ['Nikdo. To se nestává.', 'Oba chytří, nebo oba hloupí.'],
  posledni: ['Už jen jedna.', 'A mám poslední.']
};
