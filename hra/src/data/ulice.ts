// Vlastní ulice: co se dá před domem postavit, z čeho a kolik to přidá krásy.
export interface KusU {
  /** skupina v liště */ g: SkupU;
  c: [string, number][];
  /** kolik krásy přidá první kus; druhý stejný půlku, třetí čtvrtinu */ b: number;
  /** od kterého stupně ulice ho lidé pomůžou postavit */ od?: number;
  /** co na něm je navíc */ t?: string;
  /** bez světla by to byla jen tyč: svítí v noci */ sv?: 1;
}
export type SkupU = 'svetlo' | 'sezeni' | 'zelen' | 'hra' | 'ozdoba' | 'cesta';
export const SKUPINY_U: [SkupU, string, string][] = [
  ['svetlo', 'Světlo', 'lampaU'],
  ['sezeni', 'Posezení', 'lavicka'],
  ['zelen', 'Zeleň', 'sazenice'],
  ['hra', 'Pro děti a hry', 'houpacka'],
  ['ozdoba', 'Ozdoby', 'socha'],
  ['cesta', 'Cesty a ploty', 'walk']
];
const K = (g: SkupU, b: number, c: string, o: Partial<KusU> = {}): KusU => ({
  g,
  b,
  c: c.split(' ').map(x => [x.replace(/\d+$/, ''), +x.match(/\d+$/)![0]] as [string, number]),
  ...o
});
export const ULICE: Record<string, KusU> = {
  lampa_hrib: K('svetlo', 2, 'cihly2 sklo1 zarovka1', { sv: 1 }),
  lampa_ulice: K('svetlo', 3, 'cement4 trubka1 zarovka1 drat2', { sv: 1 }),
  lucerna: K('svetlo', 3, 'srot8 sklo2 zarovka1', { sv: 1 }),
  lampa_tri: K('svetlo', 5, 'ocel4 sklo4 zarovka3 drat3', { sv: 1 }),
  girlanda: K('svetlo', 4, 'drat4 zarovka3 prkna4', { sv: 1 }),
  strom_svetla: K('svetlo', 6, 'sazenice1 cihly8 drat4 zarovka4', { sv: 1, od: 1 }),
  hodiny_ulice: K('svetlo', 6, 'ocel4 soucastky6 sklo2 zarovka1', { sv: 1, od: 1 }),
  lavicka: K('sezeni', 2, 'prkna4 hrebiky4', { t: 'Večer na ní někdo sedí.' }),
  sachy: K('sezeni', 3, 'cement3 prkna3 barva1', { t: 'Partie se dohraje, i kdyby trakaře padaly.' }),
  altan: K('sezeni', 6, 'prkna16 hrebiky12 barva2', { od: 1 }),
  pergola: K('sezeni', 6, 'prkna12 hrebiky8 sazenice1', { od: 1, t: 'V létě se zazelená, na podzim visí víno.' }),
  mozaika_zast: K('sezeni', 8, 'cement10 sklo8 barva4 zarovka1', { sv: 1, od: 2, t: 'Kde stojí zastávka, tam se dá obnovit linka.' }),
  stul_hostina: K('sezeni', 5, 'prkna10 hrebiky8 latka4', { od: 1 }),
  zahon: K('zelen', 3, 'cihly8 papir1', { t: 'Pod sněhem spí, na jaře vykvete.' }),
  labut: K('zelen', 3, 'pneu1 barva1', { t: 'Musí být na každém dvoře.' }),
  zahon_pneu: K('zelen', 3, 'guma3 barva2'),
  zivy_plot: K('zelen', 2, 'drevo6'),
  ker: K('zelen', 1, 'drevo2'),
  briza: K('zelen', 3, 'drevo8 lano1'),
  smrk: K('zelen', 3, 'drevo10 lano1'),
  borovice: K('zelen', 3, 'drevo10 lano1'),
  jablon: K('zelen', 4, 'drevo8 sazenice1', { t: 'V létě a na podzim dá jednou za šest dní pár jablek.' }),
  budka_ptaci: K('zelen', 2, 'prkna3 hrebiky3'),
  zelnik: K('zelen', 2, 'prkna4 obili2'),
  houpacka: K('hra', 3, 'trubka2 lano2 prkna2'),
  piskoviste: K('hra', 3, 'prkna6 pisek8 barva1'),
  kolotoc: K('hra', 4, 'ocel4 lozisko1 barva1'),
  slon: K('hra', 7, 'cement14 trubka2 barva4', { od: 1, t: 'Schody jsou vzadu, jede se po chobotu.' }),
  raketa: K('hra', 7, 'trubka6 plat1 barva3', { od: 2 }),
  stul_pingpong: K('hra', 3, 'cement5 prkna4'),
  sachovnice: K('hra', 6, 'cement10 prkna8 barva2', { od: 1 }),
  kluziste: K('hra', 7, 'prkna20 hrebiky12 zarovka2', { od: 2, sv: 1 }),
  tanecni: K('hra', 9, 'prkna24 hrebiky16 zarovka8 drat8', { od: 2, sv: 1, t: 'Večer se tu tančí. Páry z toho vznikají snáz.' }),
  srnky: K('ozdoba', 5, 'cement8 drat3 barva1'),
  dalekohled_ul: K('ozdoba', 4, 'ocel3 sklo2 soucastky3', { od: 1 }),
  socha_veslo: K('ozdoba', 7, 'cement16 drat4', { od: 1 }),
  globus_sputnik: K('ozdoba', 9, 'ocel8 sklo10 barva4 zarovka2', { od: 2, sv: 1 }),
  brana_dvur: K('ozdoba', 8, 'ocel10 cihly12 zarovka8 drat6', { od: 2, sv: 1, t: 'Kdo projde pod ní, je doma.' }),
  socha_kosmonaut: K('ozdoba', 10, 'titan1 ocel10 barva2 zarovka2', { od: 3, sv: 1 }),
  kvet_fontana: K('ozdoba', 14, 'cement24 sklo20 cu6 trubka4 zarovka3', { od: 3, sv: 1, t: 'V zimě zamrzne a svítí i tak.' }),
  letadlo_sloup: K('ozdoba', 14, 'hlinik10 ocel12 cement12 barva4', { od: 4, sv: 1 }),
  dlazba: K('cesta', 0.25, 'cement1'),
  dlazba_cihla: K('cesta', 0.25, 'cihly2'),
  dlazba_prkna: K('cesta', 0.2, 'prkna1'),
  plot_latkovy: K('cesta', 1, 'prkna3 hrebiky3'),
  plot_proutek: K('cesta', 1, 'drevo4'),
  zidka_kamen: K('cesta', 1.5, 'cihly8 cement2')
};
/** Kreslí se tažením, dlaždici po dlaždici. */
export const DLAZBY = new Set(['dlazba', 'dlazba_cihla', 'dlazba_prkna']);
/** Od kolika bodů je další stupeň a jak se mu říká. */
export const STUPNE_U: [number, string][] = [
  [0, 'Holý dvůr'],
  [8, 'Už to tu žije'],
  [24, 'Pěkná ulice'],
  [48, 'Dvůr s duší'],
  [80, 'Jako na pohlednici'],
  [120, 'Jezdí se sem dívat']
];
/** Rozebrání vrátí všechno, ať se dá zkoušet. */
export const cenaU = (k: string): [string, number][] => ULICE[k]?.c || [];
/** O kolik rychleji přibývají sousedé i zákazníci, když městem jezdí autobus. */
export const LAKA_LINKA = 0.12;
