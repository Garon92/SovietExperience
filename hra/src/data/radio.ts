// Rádio a kazety: co stojí na stupnici a co je napsané na nálepce. Hudbu k tomu dělá audio podle kraje.
export interface Stanice {
  /** jméno města na stupnici */ ru: string;
  cs: string;
  /** místo na stupnici 0–100 */ x: number;
  khz: number;
  /** nálepka kazety, barva papíru */ kazeta: string;
  kdo: string;
  b: string;
}
const s = (ru: string, cs: string, x: number, khz: number, kazeta: string, kdo: string, b: string): Stanice => ({ ru, cs, x, khz, kazeta, kdo, b });
export const STANICE: Record<string, Stanice> = {
  sever: s('Ленинград', 'Leningrad', 5, 164, 'Polární noc', 'VIA Závěj', '#8fb0c4'),
  pobalti: s('Минск', 'Minsk', 12, 198, 'Vlnolam', 'Trio Jantar', '#d0a24a'),
  ukraj: s('Киев', 'Kyjev', 18.5, 227, 'Slunečnice', 'VIA Stoh', '#e0c04a'),
  stred: s('Тула', 'Tula', 25, 243, 'Samovar o půlnoci', 'Harmonikáři Zábřeží', '#b8863c'),
  moskva: s('Москва', 'Moskva', 28.5, 261, 'Poslední metro', 'Orchestr Linka 5', '#c25840'),
  jih: s('Ростов', 'Rostov', 32, 549, 'Step po dešti', 'Bratři Kovylovi', '#b98a3e'),
  kavkaz: s('Тбилиси', 'Tbilisi', 38.5, 612, 'Dva břehy', 'Sbor z Horní', '#8c3f52'),
  povolzi: s('Волгоград', 'Volgograd', 45.5, 684, 'Řeka domů', 'Kvartet Přívoz', '#4f86a0'),
  ural: s('Свердловск', 'Sverdlovsk', 52.5, 747, 'Noční směna', 'VIA Vysoká pec', '#8a8f96'),
  kazach: s('Алма-Ата', 'Alma-Ata', 59.5, 819, 'Start v pět ráno', 'Kosmodrom 7', '#5e7fb8'),
  asie: s('Ташкент', 'Taškent', 66, 909, 'Zahrada za zdí', 'Soubor Čajovna', '#3f9a8c'),
  zsibir: s('Новосибирск', 'Novosibirsk', 73, 1026, 'Hořící plyn', 'Duo Pochodeň', '#d07a3a'),
  vsibir: s('Красноярск', 'Krasnojarsk', 79.5, 1134, 'Přehrada', 'VIA Turbína', '#4f8a5e'),
  jakut: s('Якутск', 'Jakutsk', 86, 1251, 'Padesát pod nulou', 'Hlasy ledu', '#a9c4d8'),
  dalny: s('Владивосток', 'Vladivostok', 93, 1395, 'Poslední přístav', 'Kapela Maják', '#6d6fae')
};
/** Moskva je na stupnici zvlášť: svítí mezi Tulou a Rostovem a každou noc volá. */
export const MOSKVA_X = STANICE.moskva.x;
/** Stanice krajů tak, jak stojí na stupnici vedle sebe. */
export const NA_STUPNICI = Object.keys(STANICE)
  .filter(k => k !== 'moskva')
  .sort((a, b) => STANICE[a].x - STANICE[b].x);
/** Kde na stupnici je místo pro hlas z kraje. */
export const xKraje = (k: string) => STANICE[k]?.x ?? MOSKVA_X;
/** Kolik kHz ukazuje jehla. */
export function khz(x: number): number {
  const L = Object.values(STANICE).sort((a, b) => a.x - b.x),
    i = Math.min(L.length - 1, Math.max(1, L.findIndex(q => q.x >= x) < 0 ? L.length - 1 : L.findIndex(q => q.x >= x))),
    a = L[i - 1],
    b = L[i];
  return Math.round(Math.max(150, a.khz + ((b.khz - a.khz) * (x - a.x)) / (b.x - a.x)));
}
