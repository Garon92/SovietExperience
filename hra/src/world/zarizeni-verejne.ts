// Čím se liší dvě kanceláře, dvě třídy a dva pokoje: každá místnost veřejné budovy má několik podob a losuje se z nich.
// Zápis kroků je stejný jako u bytů (najemnici.ts); „# kus sx sz okraj n“ postaví pravidelné řady.
import type { RT } from './plan';
import type { Zar } from './zarizeni';
import { Zarizovac } from './najemnici';
import { CTVRTI_M } from '../data/moskva';
type Podoba = string[];
/** Místnosti, které mají jen tyhle podoby. */
const PODOBY: Partial<Record<RT, Podoba[]>> = {
  telocvicna: [
    ['zebriny @NW', 'zebriny @NW', 'zebriny @NW', 'kos_basket @NW', 'koza 0 3; matrace 0 5?', 'koza', 'lavicka', '70% lavicka', '50% cinky'],
    ['zebriny @NW', 'zebriny @NW', 'kos_basket @NW', '# stul_pingpong 5 4 2 2', 'lavicka', 'matrace', '60% matrace', '50% koza'],
    ['kos_basket @NW', 'zebriny @NW', '# matrace 3 2 2 6', 'koza°| koza', 'lavicka', '60% piano', '50% cinky'],
    ['zebriny @NW', 'zebriny @NW', '# palanda_voj 3 3 2 6', 'kamna_plech*', 'kufry_doma', 'pytle', 'susak']
  ],
  druzina: [
    [
      'kuch_stul 0 1; zidle 0 0; zidle 0 2 2?; zidle 1 1 3?',
      'kuch_stul 0 1; zidle 0 0; zidle 0 2 2?',
      'hracky',
      'hracky',
      'kresby @NW',
      'detska_kola',
      'skrin @NW'
    ],
    ['kober_zem°', 'hracky', 'hracky', 'piano @NW', 'akvarium*', 'kresby @NW', 'zidle', 'zidle', '50% kvetina'],
    [
      'lavice_skolni 0 0; lavice_skolni 1 0?; lavice_skolni 2 0?',
      'televize* @NW',
      'regal_knihy @NW',
      'hracky',
      'kresby @NW',
      'sachy_stolek',
      'truhlik'
    ]
  ],
  detska_h: [
    [
      'postylka 0 0; postylka 1 0; postylka 2 0?; postylka 3 0?',
      'postylka 0 0; postylka 1 0?',
      'hracky',
      'kresby @NW',
      'skrin_leky @NW',
      'kapacka',
      'zidle'
    ],
    ['# luzko 2 3 0 6', 'kresby @NW', 'hracky', 'kapacka', 'umyvadlo @NW', 'detska_kola'],
    ['postylka 0 0; kreslo 1 0?', 'postylka 0 0; kreslo 1 0?', 'postylka', 'luzko', 'akvarium* @NW', 'hracky', 'kresby @NW', 'vaha']
  ],
  sborovna: [
    [
      'stul 0 1; stul 2 1?; zidle 0 0; zidle 1 0; zidle 2 0?; zidle 0 2 2; zidle 2 2 2?',
      'skrin_listky @NW',
      'nastenka @NW',
      'samovar_stolek*',
      'knihovna @NW',
      'vesak'
    ],
    ['psaci_stul 0 0*; zidle 0 1 2', 'psaci_stul 0 0; zidle 0 1 2', 'regal_knihy @NW', 'hodiny_zed @NW', 'pohovka', 'telefon', 'globus'],
    ['=hosti', '=sedacka', 'skrin_listky @NW', 'radiotocka @NW', 'kvetina', 'busta', '60% kartoteka']
  ],
  kabinet: [
    ['kostra', 'vitrina* | vitrina', 'skrin @NW', 'psaci_stul 0 0*; zidle 0 1 2', 'akvarium', 'knihy_hromada'],
    ['globus', 'mapa_spendliky @NW', 'regal_knihy @NW', 'psaci_stul 0 0*; zidle 0 1 2', 'globus', '50% stojan_kniha'],
    ['violoncello', 'gramofon', 'police_kompoty @NW', 'psaci_stul 0 0; zidle 0 1 2', 'knihy_hromada', 'bubny'],
    ['rysovaci_prkno*', 'skrin @NW', 'busta', 'platna', 'regal @NW', 'zidle'],
    ['radiostena* @NW', 'regal_dily @NW', 'ponk', 'zidle', 'krabice'],
    ['trofej @NW', 'trofej @NW', 'prapory @NW', 'psaci_stul 0 0; zidle 0 1 2', 'koza', 'skrin @NW']
  ],
  sesterna: [
    ['skrin_leky @NW', 'skrin_leky @NW', 'psaci_stul 0 0*; zidle 0 1 2', 'umyvadlo @NW', 'samovar_stolek*', 'vesak'],
    ['pohovka', 'skrin_leky @NW', 'kuch_stul 0 0; zidle 1 0 3; zidle 0 1 2?', 'telefon', 'kartoteka @NW', 'radiotocka @NW'],
    ['luzko', 'skrin_leky @NW', 'kartoteka @NW', 'psaci_stul 0 0; zidle 0 1 2', 'kapacka', '60% siciak']
  ],
  porodnice: [
    ['postylka 0 0; postylka 1 0; postylka 2 0?; postylka 3 0?', 'luzko', 'luzko', 'lampa_operacni', 'vaha', 'umyvadlo @NW'],
    ['luzko 0 0; postylka 1 0', 'luzko 0 0; postylka 1 0', 'luzko 0 0; postylka 1 0?', 'skrin_leky @NW', 'kvetina', 'zidle'],
    ['postylka 0 0; postylka 1 0; postylka 2 0?', 'kreslo', 'kreslo', 'kocarek', 'vaha', 'latky', 'kamna_plech*', 'kvetina']
  ],
  rehabilitace: [
    ['zebriny @NW', 'matrace', 'matrace', 'cinky', 'koza', 'zidle', '50% vana_lecebna'],
    ['vana_lecebna', 'vana_lecebna', 'lavicka', 'zebriny @NW', 'umyvadlo @NW', 'skrin @NW'],
    ['luzko', 'luzko', 'zebriny @NW', 'cinky', 'rozvadec* @NW', 'psaci_stul 0 0; zidle 0 1 2', 'kostra']
  ],
  vratnice: [
    ['klice_vratny @NW', 'psaci_stul 0 0*; zidle 0 1 2', 'kamna_plech*', 'telefon', 'vesak'],
    ['klice_vratny @NW', 'kuch_stul 0 0; zidle 1 0 3 | kuch_stul', 'televize* @NW', 'matrace', 'samovar_stolek*'],
    ['klice_vratny @NW', 'kreslo', 'skrin_listky @NW', 'telefon', 'sachy_stolek', 'radiotocka @NW']
  ],
  ustredna: [
    ['spojovatelka 0 0*; zidle 0 1 2; zidle 1 1 2?; zidle 2 1 2? @NW | spojovatelka*', 'spojovatelka* @NW', 'rozvadec* @NW', 'vesak', 'kvetina'],
    [
      'spojovatelka 0 0*; zidle 1 1 2? @NW | spojovatelka*',
      'radiostena* @NW',
      'rozvadec* @NW',
      'telefon',
      'psaci_stul 0 0; zidle 0 1 2',
      'hodiny_zed @NW'
    ],
    ['spojovatelka 0 0; zidle 0 1 2? @NW | spojovatelka', 'matrace', 'matrace', 'kamna_plech*', 'telefon', 'telefon', 'krabice']
  ],
  posta: [
    ['prepazka°| prepazka', 'skrin_listky @NW', 'skrin_listky @NW', 'vaha', 'telefon', 'telefon', 'noviny_stoh', 'lavice_cekarna', 'pytle'],
    ['prepazka*°| prepazka*', 'skrin_listky @NW', 'pytle', 'pytle', 'krabice', 'krabice', 'vaha', 'stul 0 0; zidle 0 1 2', 'nastenka @NW'],
    [
      'skrin_listky @NW',
      'skrin_listky @NW',
      'prepazka°| prepazka',
      'psaci_stroj* | psaci_stroj',
      'zidle',
      'hodiny_zed @NW',
      'lavice_cekarna',
      'palma'
    ]
  ],
  redakce: [
    ['lis_tisk', 'psaci_stroj 0 0*; zidle 0 1 2', 'psaci_stroj 0 0; zidle 0 1 2', 'noviny_stoh', 'noviny_stoh', 'nastenka @NW', 'telefon'],
    ['psaci_stroj 0 0*; zidle 0 1 2', 'psaci_stroj 0 0; zidle 0 1 2', 'temna_komora*', 'fotky @NW', 'fotky @NW', 'noviny_stoh', 'kartoteka @NW'],
    ['lis_tisk', 'lis_tisk', 'noviny_stoh', 'noviny_stoh', 'noviny_stoh', 'plakaty @NW', 'pohovka', 'lahve']
  ],
  rysovna: [
    ['# rysovaci_prkno 3 3 1 8', 'skrin_listky @NW', 'mapa_spendliky @NW', 'zidle', 'zidle'],
    ['rysovaci_prkno*', 'rysovaci_prkno*', 'rysovaci_prkno', 'rysovaci_prkno', 'stul°', 'regal @NW', 'kvetina', 'telefon'],
    ['rysovaci_prkno*', 'rysovaci_prkno', 'letadylka', 'vitrina*', 'psaci_stul 0 0; zidle 0 1 2', 'plakaty @NW', 'busta']
  ],
  obradni: [
    ['svatba°| svatba', 'koberec_dlouhy°', 'piano @NW', 'kreslo', 'kreslo', 'prapory @NW', 'kvetina', 'palma'],
    ['# sedadla 4 2 2 6', 'stul @N', 'vlajky @NW', 'busta', 'kvetina', 'kvetina', 'gramofon'],
    ['stul_prostreny°| stul_prostreny', 'stul_prostreny', 'svatba', 'lahve', 'gramofon*', 'zidle', 'zidle', 'palma', 'hodiny_zed @NW']
  ],
  vystava_m: [
    ['vitrina*', 'vitrina', 'vitrina*°', 'mapa_stena @NW', 'busta', 'trofej @NW', 'stojan_kniha'],
    ['vitrina*', 'figurina', 'figurina', 'obrazy @NW', 'obrazy @NW', 'dzbany', 'truhla_malovana', 'vitrina'],
    ['vitrina*°| vitrina*', 'letadylka', 'fotky @NW', 'fotky @NW', 'globus', 'radiostena @NW', 'vitrina', 'lavicka'],
    ['vitrina*', 'platna', 'obrazy @NW', 'obrazy @NW', 'busta', 'busta', 'lavicka', 'vitrina']
  ],
  spol: [
    ['kulecnik°| kulecnik', '=sedacka', 'sachy_stolek', 'gramofon*', 'lampa*', 'palma'],
    ['=telka', '=hosti', 'plakaty @NW', 'sachy_stolek', 'noviny_stoh', 'kvetina'],
    ['stul_pingpong°| stul_pingpong', 'pohovka', 'radiotocka @NW', 'akvarium*', 'lahve', 'zidle'],
    ['piano @NW', 'kreslo', 'kreslo', 'pohovka', 'kober_zem°', 'regal_knihy @NW', 'samovar_stolek*', 'citronik'],
    ['matrace', 'matrace', 'matrace', 'kamna_plech*', 'kufry_doma', 'susak', 'krabice']
  ],
  kurarna: [
    ['lavicka', 'zidle', 'kybliky', 'plakaty @NW', 'lahve'],
    ['kreslo', 'kreslo?', 'sachy_stolek', 'kybliky', 'noviny_stoh'],
    ['zidle', 'zidle', 'kuch_stul', 'lahve', 'satstvo', 'nastenka @NW']
  ],
  hpokoj_l: [
    ['postel 0 0; kober_zed 0 0?; lampa 2 0*? @NW', '=telka', 'citronik', 'skrin @NW', 'obrazy @NW', 'stul_prostreny'],
    ['=postel', 'piano @NW', '=sedacka', 'palma', 'skrin @NW', 'hodiny_zed @NW', 'kober_zem°'],
    ['=postel', '=psaci', 'kreslo', 'telefon', 'trezor @NW', 'lahve', 'kufry_doma', 'obrazy @NW'],
    ['=postel', 'vana', 'figurina', 'satstvo', 'gramofon*', 'lahve', 'skrin @NW', 'kreslo']
  ],
  zahrada_z: [
    ['palma', 'palma', 'citronik', 'citronik', 'truhlik', 'truhlik', 'sazenice', 'lavicka', 'kvetina', 'kvetina'],
    ['akvarium* @NW', 'palma', 'citronik', 'kreslo', 'kreslo', 'truhlik_rajce', 'truhlik_rajce', 'kvetina', 'kvetina', 'lavicka'],
    ['# truhlik_rajce 3 2 1 8', 'sazenice', 'sazenice', 'kybliky', 'kamna_plech*', 'palma', 'pytle']
  ],
  tanecni: [
    [
      'bubny 0 0; piano 3 0? @N | bubny',
      'violoncello',
      'gramofon*',
      'stul_prostreny',
      'kuch_stul 0 0; zidle 1 0 3',
      'kuch_stul 0 0; zidle 1 0 3',
      'zidle',
      'lahve'
    ],
    ['piano @NW', 'zebriny @NW', 'zebriny @NW', 'lavicka', 'lavicka', 'gramofon*', 'zidle', 'plakaty @NW'],
    ['gramofon*', 'pult @NW', '=hosti', '=hosti', 'zidle', 'zidle', 'plakaty @NW', 'palma', 'lahve']
  ],
  satna_her: [
    ['zrcadlo_herec 0 0*; zidle 0 1 2 @NW', 'zrcadlo_herec 0 0*; zidle 0 1 2 @NW', 'panna', 'figurina', 'vesak', 'latky'],
    ['zrcadlo_herec 0 0*; zidle 1 1 2 @NW', 'pohovka', 'panna', 'plakaty @NW', 'kvetina', 'lahve', 'skrin @NW'],
    ['zrcadlo_herec 0 0; zidle 0 1 2 @NW', 'siciak', 'latky', 'latky', 'panna', 'panna', 'zehlici', 'truhla_malovana']
  ],
  sklad_kulis: [
    ['platna', 'platna', 'figurina', 'figurina', 'truhla_malovana', 'letadylka', 'regal @NW'],
    ['platna', 'busta', 'busta', 'palma', 'svatba', 'kreslo', 'latky', 'regal @NW'],
    ['bubny', 'platna', 'prapory', 'prapory', 'krabice', 'krabice', 'panna', 'truhla_malovana']
  ],
  montaz: [
    ['# dopravnik 3 4 2 9', 'ponk 0 0; zidle 0 1 2?', 'ponk 0 0; zidle 0 1 2?', 'regal_dily @NW', 'regal_dily @NW', 'nastenka @NW'],
    ['# ponk 3 3 2 9', 'lis', 'regal_dily @NW', 'regal_dily @NW', 'vrtacka', 'krabice', 'krabice'],
    ['# dopravnik 3 5 2 6', 'radiostena', 'radiostena', 'televize', 'televize', 'televize', 'regal_dily @NW', 'ponk', 'zidle']
  ],
  navstevy: [
    ['prepazka°| prepazka', 'zidle', 'zidle', 'zidle', 'telefon', 'nastenka @NW', 'lavicka'],
    ['stul 0 1; zidle 0 0; zidle 0 2 2', 'stul 0 1; zidle 0 0; zidle 1 2 2', 'nastenka @NW', 'lavicka', 'hodiny_zed @NW'],
    ['prepazka°| prepazka', 'zidle', 'zidle', 'lavice_cekarna', 'lavice_cekarna', 'telefon', 'kvetina', 'kresby @NW']
  ],
  pradelna: [
    ['pracka 0 0; pracka 1 0?; pracka 2 0? @NW', 'susak', 'susak', 'zehlici', 'kybliky', 'latky'],
    ['vana', 'pracka @NW', 'susak', 'susak', 'kybliky', 'kybliky', 'lavicka', 'kamna_plech*'],
    ['pracka 0 0; pracka 1 0? @NW', 'zehlici', 'zehlici', 'latky', 'latky', 'susak', 'radiotocka @NW']
  ],
  posilovna: [
    ['cinky', 'cinky', 'zebriny @NW', 'lavicka', 'plakaty @NW', 'matrace'],
    ['cinky', 'koza', 'matrace', 'matrace', 'zebriny @NW', 'trofej @NW', 'zidle'],
    ['stul_pingpong°| stul_pingpong', 'cinky', 'plakaty @NW', 'lavicka', 'radiotocka* @NW']
  ],
  kocarkarna: [
    ['kocarek', 'kocarek', 'kocarek', 'sane_naklad', 'kolo_zed @NW', 'detska_kola'],
    ['kolo_zed @NW', 'kolo_zed @NW', 'sane_naklad', 'lyze_kout', 'kocarek', 'botnik'],
    ['kocarek', 'detska_kola', 'detska_kola', 'susak', 'krabice', 'lyze_kout']
  ]
};
/** Co se přidá k obvyklému zařízení, ať nejsou dvě stejné místnosti po sobě. Prázdná podoba = nic navíc. */
const NAVIC: Partial<Record<RT, Podoba[]>> = {
  trida: [
    ['mapa_stena @NW', 'globus'],
    ['kostra', 'akvarium', 'truhlik'],
    ['kresby @NW', 'detska_kola'],
    ['prapory @NW', 'busta'],
    ['radiostena @NW', 'regal_dily @NW'],
    ['plakaty @NW', 'letadylka'],
    ['matrace', 'matrace', 'kamna_plech*', 'kufry_doma'],
    []
  ],
  kancelar: [
    ['psaci_stroj 0 0; zidle 0 1 2', 'palma'],
    ['samovar_stolek*', 'citronik', 'radiotocka @NW'],
    ['mapa_spendliky @NW', 'telefon'],
    ['noviny_stoh', 'knihy_hromada', 'knihy_hromada'],
    ['kreslo', 'kreslo', 'lahve', 'sachy_stolek'],
    ['matrace', 'kufry_doma', 'kamna_plech*'],
    ['fotky @NW', 'kvetina', 'akvarium*'],
    []
  ],
  ordinace: [
    ['kostra', 'vaha'],
    ['lampa_operacni', 'umyvadlo @NW'],
    ['kresby @NW', 'hracky'],
    ['vana_lecebna'],
    ['kartoteka @NW', 'kartoteka @NW', 'kvetina'],
    []
  ],
  cekarna: [['palma', 'noviny_stoh'], ['hracky', 'kresby @NW'], ['televize* @NW', 'zidle'], ['matrace', 'kufry_doma', 'kocarek'], ['akvarium*'], []],
  luzka: [['kvetina', 'radiotocka @NW'], ['sachy_stolek', 'zidle'], ['televize* @NW'], ['kresby @NW'], ['kreslo', 'noviny_stoh'], []],
  hpokoj: [
    ['kufry_doma', 'lahve'],
    ['obrazy @NW', 'kreslo'],
    ['radiotocka* @NW', 'citronik'],
    ['susak', 'kocarek'],
    ['=psaci'],
    ['gramofon', 'satstvo'],
    ['sachy_stolek', 'zidle', 'zidle'],
    []
  ],
  cela: [['carky @NW'], ['fotky @NW'], ['satstvo'], ['knihy_hromada'], ['kresby @NW'], []],
  noclehy: [
    ['sachy_stolek', 'plakaty @NW'],
    ['gramofon', 'kufry_doma'],
    ['susak', 'botnik'],
    ['cinky', 'plakaty @NW'],
    ['radiotocka @NW', 'lahve'],
    []
  ],
  archiv: [
    ['stul 0 0*; zidle 0 1 2'],
    ['psaci_stroj', 'zidle'],
    ['knihy_hromada', 'knihy_hromada', 'krabice'],
    ['matrace', 'kamna_plech*'],
    ['trezor @NW'],
    []
  ],
  zasedacka: [
    ['vlajky @NW'],
    ['mapa_stena @NW'],
    ['samovar_stolek*', 'citronik'],
    ['vitrina'],
    ['palma', 'telefon'],
    ['matrace', 'matrace', 'kamna_plech*'],
    []
  ],
  jidelna: [['akvarium*'], ['obrazy @NW', 'palma'], ['stul_prostreny', 'lahve'], ['plakaty @NW', 'kvetina'], ['piano @NW'], []],
  knihovna: [['stojan_kniha', 'busta'], ['kreslo', 'lampa*'], ['kresby @NW', 'hracky'], ['noviny_stoh', 'noviny_stoh'], []],
  satna: [['klice_vratny @NW'], ['lavicka', 'botnik'], ['kocarek'], ['zidle', 'noviny_stoh'], []],
  sklep: [
    ['lyze_kout', 'sane_naklad'],
    ['police_kompoty @NW', 'hromada_brambor'],
    ['kolo_zed @NW', 'krabice'],
    ['temna_komora'],
    ['postel', 'kamna_plech*'],
    ['regal_knihy @NW'],
    ['ponk'],
    []
  ],
  laborator: [['kostra'], ['akvarium*'], ['nastenka @NW', 'kvetina'], ['salovy_pocitac', 'zidle'], ['psaci_stul 0 0*; zidle 0 1 2'], []],
  dilna: [['regal_dily @NW', 'krabice'], ['vrtacka'], ['radiotocka @NW', 'plakaty @NW'], ['kufry_doma', 'matrace'], []]
};
/**
 * Co se pozná z cedule nade dveřmi: každý druh obchodu, pošta i radnice má uvnitř aspoň dvě věci, které jinde nejsou.
 * Nic z toho se neprohledává, takže kořist je všude stejná.
 */
export const NAPISY: Record<string, Partial<Record<RT, Podoba>>> = {
  МОЛОКО: { obchod: ['prepravky', 'konve_mleko'], sklad: ['konve_mleko', 'prepravky @NWE | prepravky', 'konve_mleko'] },
  ХЛЕБ: { obchod: ['pytle'], sklad: ['pytle', 'pytle'] },
  ГАСТРОНОМ: { obchod: ['haky_uzenin @NW | haky_uzenin° @NW'], sklad: ['konve_mleko'] },
  ТОВАРЫ: { obchod: ['kartony @NWE | kartony', 'kartony'], sklad: ['kartony', 'kartony'] },
  ПОЧТА: {
    obchod: ['trideni @NW | trideni° @NW', 'pytle_posta', 'vozik_posta'],
    sklad: ['pytle_posta', 'pytle_posta', 'vozik_posta'],
    archiv: ['pytle_posta', 'trideni @NW']
  },
  ГОРСОВЕТ: {
    prepazky: ['skrin_listky @NW'],
    zasedacka: ['plan_ulic* @NW | plan_ulic*° @NW', 'otisky_zed @NW'],
    velin: ['plan_ulic* @NW | plan_ulic*° @NW'],
    chodba: ['otisky_zed @NW']
  }
};
/** Odkud se vysílalo: pult s mikrofonem a deska, která tam zůstala. Zbytek pokoje patří tomu, kdo tu bydlí. */
export function vysilani(F: Zar['F'], R: Zar['R'], r: Zar['r'], on: boolean) {
  const Z = new Zarizovac(F, R, r, on);
  for (const s of ['pult @NW | pult', 'gramofon', 'mapa_stena @NW', 'zidle']) Z.krok(s);
}
/** Místnost, do které se vchází z ulice: na opravdové poště se za přepážkou třídí, na radnici visí plán. */
export const HLAVNI_MISTNOST: Record<string, Podoba[]> = {
  'ПОЧТА posta': [
    [
      'trideni @NW | trideni° @NW',
      'prepazka° @NW | prepazka',
      'pytle_posta',
      'vozik_posta',
      'skrin_listky @NW',
      'vaha',
      'telefon',
      'telefon',
      'lavice_cekarna',
      'noviny_stoh'
    ],
    [
      'trideni @NW | trideni° @NW',
      'prepazka*° @NW | prepazka*',
      'vozik_posta',
      'pytle_posta',
      'stul 0 0; zidle 0 1 2',
      'vaha',
      'nastenka @NW',
      'pytle_posta',
      'telefon'
    ],
    [
      'trideni @NW | trideni° @NW',
      'prepazka° @NW | prepazka',
      'pytle_posta',
      'pytle_posta',
      'psaci_stroj* | psaci_stroj',
      'zidle',
      'hodiny_zed @NW',
      'lavice_cekarna',
      'palma'
    ]
  ],
  'ГОРСОВЕТ posta': [
    ['plan_ulic @NW | plan_ulic° @NW', 'prepazka° @NW | prepazka', 'otisky_zed @NW', 'skrin_listky @NW', 'lavice_cekarna', 'telefon', 'palma'],
    ['plan_ulic @NW | plan_ulic° @NW', 'prepazka*° @NW | prepazka*', 'otisky_zed @NW', 'prapory @NW', 'lavice_cekarna', 'nastenka @NW', 'psaci_stroj']
  ]
};
/** Postaví kroky zapsané jako u bytů, navíc s pravidelnými řadami. */
export function kroky(z: Zar, P: string[], on = z.sv) {
  const Z = new Zarizovac(z.F, z.R, z.r, on);
  for (const s of P) {
    const q = /^# ([a-z_]+) (\d+) (\d+) (\d+) (\d+)$/.exec(s);
    if (q) z.M(q[1], +q[2], +q[3], { okraj: +q[4], n: +q[5], sance: 0.93 });
    else Z.krok(s);
  }
}
/** Postaví jednu z podob; false = tuhle místnost podoby nemá. */
function podoba(z: Zar, L: Podoba[] | undefined): boolean {
  if (!L) return false;
  // v domě, který si lidé zrovna postavili, nikdo v kanceláři ani ve třídě nenocuje
  const C = z.F.o.zije ? L.filter(P => !P.some(s => /kufry_doma|kamna_plech|palanda_voj|pytle/.test(s))) : L,
    P = z.r.pick(C.length ? C : L);
  kroky(z, P);
  // velká místnost dostane druhou várku, jinak by v ní zbyla prázdná podlaha
  if (z.R.cells.length > 40)
    kroky(
      z,
      P.filter(s => !/[#°]/.test(s) && z.r.ch(0.6))
    );
  return true;
}
export const maPodoby = (t: RT) => t in PODOBY;
export const zaridVerejnou = (z: Zar) => podoba(z, HLAVNI_MISTNOST[(z.F.b.name || '') + ' ' + z.R.type] || PODOBY[z.R.type]);
/** Až po obvyklém zařízení a z vlastní náhody, ať se kvůli tomu nepřeskládá zbytek patra. */
export const doplnVerejnou = (z: Zar) => {
  const N = NAPISY[z.F.b.name || '']?.[z.R.type];
  if (N) kroky(z, N);
  // na radnici má zasedačka plán města, další výjev by ho zakryl
  return N && z.R.type === 'zasedacka' ? true : podoba(z, NAVIC[z.R.type]);
};
/** Všechny kroky: kontroluje je zkouška. */
export const PODOBY_VSE = {
  ...PODOBY,
  ...Object.fromEntries(Object.entries(NAVIC).map(([k, v]) => [k + '+', v])),
  ...HLAVNI_MISTNOST,
  ...Object.fromEntries(Object.entries(NAPISY).flatMap(([n, m]) => Object.entries(m).map(([k, v]) => [n + ' ' + k, [v]])))
} as Record<string, Podoba[]>;
/** Je na tom patře věže obydlený byt? */
export const bytVeze = (c: number, f: number) => CTVRTI_M[c]?.p[f] === 'byt';
/** Byty ve věžích: jeden stůl, k němu místo pro hosta, a podle věcí se pozná, kdo tu bydlí. */
const BYT_VEZE: Record<string, string[]> = {
  kuchyn: ['sporak* @NW', 'linka @NW', 'lednice* @NW', 'kuch_stul°| kuch_stul', 'zidle', 'zidle', 'kvetina'],
  loznice: ['postel @NW| postel', 'skrin @NW', 'kober_zed @NW', 'lampa* @NW| lampa*'],
  detsky: ['postel @NW| postel', 'psaci_stul* @NW| psaci_stul*', 'zidle', 'hracky', 'kresby @NW', 'knihovna @NW'],
  obyvak: ['stul°| stul', 'zidle', 'zidle', 'pohovka @NW', 'kamna* @NW', 'kober_zem°', 'lampa* @NW| lampa*']
};
/** Co navíc v pokoji zůstalo po čí práci. */
const PO_KOM: Record<number, string[]> = {
  0: ['mapa_stena @NW', 'vlacky°| vlacky', 'kufr', 'hodiny_zed @NW'],
  2: ['susak', 'susak', 'latky', 'kvetina', 'zehlici'],
  4: ['siciak @NW| siciak', 'latky', 'figurina', 'obrazy @NW'],
  6: ['sedadla @NW| sedadla', 'gramofon*', 'plakaty @NW', 'knihy_hromada']
};
export function zaridBytVeze(z: Zar) {
  const { F, R } = z,
    B = BYT_VEZE[R.type];
  if (!B) return;
  kroky(z, [...B, ...(R.type === 'obyvak' ? PO_KOM[F.b.vez!] || [] : [])], true);
  F.lamps.push({ x: (R.x0 + R.x1) / 2, y: F.y + 2.2, z: (R.z0 + R.z1) / 2, color: 0xffb060, int: 7, dist: 8, room: R.id });
}
