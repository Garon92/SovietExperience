// Nábytek: co jde v bytě přestavět, z čeho se vyrobí, co stojí za to odnést z cizího bytu a jak moc je s ním doma útulno.
import { SCRAP } from './rules';
/** Je to přidělané nebo to není nábytek: tím se nehýbe. */
export const PEVNE = new Set([
  'zachod',
  'umyvadlo',
  'radiator',
  'sut',
  'propad',
  'ledopad',
  'led_podlaha',
  'zavej',
  'ohorely',
  'barikada',
  'lampa_vchod',
  // první svíčka patří k oknu i s parapetem, na kterém stojí
  'svicka'
]);
/** O kolik přidá útulnu první kus svého druhu. Druhé stejné křeslo už nic nezmění. */
export const UTULNE: Record<string, number> = Object.fromEntries(
  `1 pohovka kreslo stul kuch_stul knihovna stenka skrin botnik kober_zem kober_zed lampa kvetina vesak obrazy linka lednice plakaty
1 kolo_zed kresby radiotocka hracky skrabadlo sazenice telefon tabule_doma cinky knihy_hromada mapa_spendliky siciak zehlici
2 koutek trofej zbran_zed mapa_svaz televize sachy_stolek samovar_stolek hodiny_zed letadylka citronik parohy loutky violoncello stromek fotky_rodina ikona_kout
2 stojan police_namornik psaci_stroj aparat hodinar_stul platna fotky panna sedacka_auto visuta_sit
3 piano gramofon akvarium vlacky hvezdar kuze_medvedi`
    .split('\n')
    .flatMap(r => {
      const [n, ...K] = r.split(' ');
      return K.map(k => [k, +n]);
    })
);
/** Od kolika bodů je další stupeň a jak se mu říká. */
export const STUPNE_UTULNA: [number, string][] = [
  [0, 'Holé zdi'],
  [6, 'Dá se tu spát'],
  [12, 'Útulno'],
  [20, 'Jako doma'],
  [30, 'Lepší než dřív'],
  [42, 'Závidí celý vchod']
];
/** Co si hráč umí stlouct sám. Zbytek se dá jen najít. */
export const VYROBIT = [
  'postel',
  'pohovka',
  'kreslo',
  'zidle',
  'stul',
  'kuch_stul',
  'skrin',
  'knihovna',
  'stenka',
  'linka',
  'botnik',
  'vesak',
  'lampa',
  'kober_zem',
  'kober_zed',
  'obrazy',
  'mapa_spendliky',
  'kvetina'
];
const JINAK: Record<string, [string, number][]> = {
  zbran_zed: [['prkna', 1]],
  kober_zem: [['latka', 6]],
  kober_zed: [['latka', 5]],
  obrazy: [
    ['prkna', 1],
    ['papir', 2]
  ],
  mapa_spendliky: [
    ['papir', 3],
    ['hrebiky', 1]
  ],
  kvetina: [
    ['drevo', 1],
    ['voda', 1]
  ],
  lampa: [
    ['zarovka', 2],
    ['latka', 2],
    ['drat', 1]
  ]
};
/** Cena kusu. Vždycky víc, než kolik z něj jde rozebráním dostat zpátky. */
export const cenaKusu = (k: string): [string, number][] =>
  JINAK[k] || (SCRAP[k] || [['prkna', 3]]).map(([i, n]) => [i, i === 'prkna' ? Math.ceil(n * 2.5) : n * 2] as [string, number]);
