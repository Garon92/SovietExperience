// Kde se co povaluje, nad rámec základních tabulek v items.ts. Věci s krajem (Item.kr) jsou doma častější a jinde vzácné.
import { KAM_BYTY } from './najemnici';
type L = [string, number, number?][];
const T = (s: string): L =>
  s
    .trim()
    .split(/\s+/)
    .map(x => {
      const [i, v, n] = x.split(':');
      return [i, +v || 1, n ? +n : undefined] as [string, number, number?];
    });
export const KORIST: Record<string, L> = {
  kuchyn: T(
    'jablka:1.6:2 mouka:4 repa:3 cibule:4:2 cesnek:3 suchary:3 kompot:3 sul:3 kava:1 med:1.5 salo:1.5 ryze:2 houby:1.5 varic:0.6 bylinky:1.5 svicka:2'
  ),
  lednice: T('jablka:1.4:2 hrozny:0.8 kompot:5 maso:3 ryba:2 repa:3 salo:2.5 kaviar:0.4 vino:1 cibule:2'),
  obyvak: T(
    'kytara:0.8 deska:1.6 kazeta:1.6 vonavka:1.2 sputnik:1.4 misa:1.4 mic:0.8 dopis:2 medaile:0.9 ikona:0.5 televizor:0.9 film:1.4 kava:1 vino:0.8 mapa:0.4 dziny:0.4 petrolejka:0.7'
  ),
  satnik: T(
    'seminka:1.6 kabat:1.6 parka:1 bunda:1.4 kulich:2 kepka:1.6 satek:1.8 sala:4 rukavice:4 holinky:2 kozich:0.5 papacha:0.6 tubetejka:0.6 plast:0.6 avoska:3 kukla:1.4 dziny:0.9 chalat:0.8 lyze:0.5 mic:0.6 spacak:0.7 krosna:0.25'
  ),
  botnik: T(
    'valenky:7 bagancata:7 holinky:5 rukavice:3 kulich:2.4 kepka:1.6 satek:1.6 kukla:2 noviny:4 klice:4 baterka:2 avoska:2 mic:1.4 lyze:1 latka:3'
  ),
  postel: T('dopis:4 vonavka:1 dolary:0.5 zlato:0.12 morfium:0.3 spacak:0.8 deska:0.8'),
  knihy: T('papir:4 dopis:3 mapa:1.4 deska:2 film:1.5 razitko:0.3 sputnik:1 talony:3:8'),
  koupelna: T('vonavka:3 bylinky:2 uhlicko:2.5 morfium:0.25 svicka:1.4'),
  lekar: T('uhlicko:4 dlaha:4 bylinky:3 morfium:1 adrenalin:1'),
  dilna: T(
    'trubka:3 ocel:2.6 srot:4:2 lozisko:1.4 kabel:2 cu:2 hlinik:1 pila:2.4 kladivo:1 naradi:0.9 barva:2 kuze:1 guma:2 kyselina:0.5 civka:1.2 svarbryle:0.8 petrolejka:0.9 svarecka:0.22'
  ),
  kufr: T(
    'dopis:4 medaile:1.5 zlato:0.35 dolary:1 ikona:0.7 vonavka:1.5 spacak:1.5 kompas:1.2 dalekohled:0.7 mapa:1.2 kazeta:1.5 dziny:1 revolver:0.7 plast:0.7 kaviar:0.4 talony:2:12'
  ),
  krabice: T('sklo:3 papir:3 bakelit:2 barva:2 civka:1.4 kabel:1.4 film:1.4 mic:1 deska:1.2 lano:2 sul:2 cement:1.2 kazeta:1 petrolejka:0.8'),
  bedna: T(
    'suchary:4:2 lopatka:1.6 prach:1.6 lano:2 drevo:3:2 granat:0.5 svetlice:1.4 kompas:0.8 holinky:1.6 spacak:1 mina:0.3 sks:0.35 rukavice:1.6 sipky:1'
  ),
  trezor: T(
    'zlato:3 dolary:4:2 razitko:1.8 propustka:1.8 ikona:2 kaviar:1.2 morfium:0.8 revolver:2 medaile:1.5 cip:1 talony:4:30 titan:0.8 adrenalin:0.6'
  ),
  zbrane: T(
    'revolver:2.2 obrez:1.2 sks:1.1 ppsh:0.8 svd:0.22 kulomet:0.12 granat:1.4:2 obusek:2 lopatka:1.6 kuse:0.7 sipky:1.5:2 raketnice:0.8 savle:0.5 kladivo:0.8 pancir:0.25 dalekohled:1 dynamit:0.5'
  ),
  zasoby: T('jablka:2:3 mouka:5:2 suchary:5:2 sul:3 ryze:3 repa:3:2 cibule:3:2 kompot:4 kava:1.2 med:1 salo:2 obili:3:3 ryba:2 svicka:2:2'),
  auto: T(
    'seminka:1.4 pneu:2 aku:1.2 guma:3 mapa:1 svetlice:0.8 film:0.6 trubka:1.6 kabel:1.4 srot:4:3 ropa:1 motor:0.16 sala:1 avoska:1.6 sklo:1.4 naradi:0.4 lozisko:1'
  ),
  autobus: T('seminka:3:2 pneu:2 guma:3 avoska:2 sklo:3 dopis:1.4 srot:4:3 kabel:1.4 propustka:0.4 talony:2:6 rukavice:2 aku:0.8 mic:0.8'),
  odpad: T('srot:5:2 sklo:3 papir:3 guma:2 bakelit:1.4 bavlna:1 cibule:1.4 dopis:1 avoska:1.4 kosa:0.12 repa:2 cement:0.6 trubka:0.8'),
  kiosek: T('seminka:4:2 film:2 kava:1.4 kazeta:1.6 vonavka:1.4 mapa:2 suchary:3 talony:3:10 avoska:3 mic:1.6 deska:1.6 svicka:2'),
  garaz: T(
    'pila:3 lyze:1.6 udice:2.4 kosa:1.2 krumpac:1.4 lopatka:1.4 aku:2 pneu:2.4 motor:0.35 cement:2 cihly:3:3 naradi:1.4 varic:1.2 petrolejka:2 past:1 trubka:3 cu:1.6 barva:3 krosna:0.5 ocel:2 srot:4:3 repa:2:2 holinky:2 spacak:1.2 svarecka:0.4 kladivo:1.2'
  ),
  vojsko: T(
    'sks:1.4 svd:0.4 ppsh:0.8 kulomet:0.3 granat:3:2 svetlice:3:2 lopatka:3 suchary:4:3 mapa:2 dalekohled:1.6 vysilacka:1 oblek:1 plast:1.6 tankukla:1 spacak:2 kompas:1.6 mina:1.2 raketnice:1 morfium:1 pancir:0.25 krosna:1 prach:2 propustka:1 dynamit:0.7 titan:0.3'
  ),
  // schránky u vchodu: dopisy a drobnosti od sousedů
  schranky: T('noviny:9 dopis:7 talony:4:6 klice:1.6 cigarety:2 papir:3 propustka:0.4 dolary:0.3 film:0.6'),
  // sklep: brambory, harampádí a občas zapomenutý poklad
  sklep: T(
    'jablka:3:3 brambory:8:3 repa:5:3 kompot:5:2 okurky:5:2 cibule:4:2 uhli:6:3 lyze:1.6 svicka:3 trubka:2.4 srot:4:3 sklo:2 udice:1.4 samovar:0.7 pila:1.6 petrolejka:2 past:1.4 kosa:0.8 krumpac:1 vino:0.9 zlato:0.12 obrez:0.4 spacak:1 dynamit:0.25 lano:2.4 cement:1.6 kytara:0.4 kanystr:0.8 medaile:0.5'
  ),
  // co má obsah napsaný už na sobě: kdo otevře polici kompotů, čeká kompoty
  kompoty: T('kompot:12:3 okurky:8:3 med:2.4 cesnek:2.4:2 vino:1.6 houby:2 svicka:1.2 sklo:2:2'),
  brambory: T('brambory:14:5 repa:5:3 cibule:4:3 cesnek:2:2 avoska:0.8'),
  kotel: T('pohanka:6:2 brambory:6:3 voda:4:2 repa:3:2 cibule:3 maso:2 chleb:3:2 sul:2 caj:2 tusonka:3'),
  haky: T('maso:8:2 salo:2'),
  mrazak: T('ryba:7:2 maso:5:2 salo:2.4 sproty:3:2 kompot:2 voda:3:2 vodka:2 kaviar:0.5'),
  pracka: T('latka:6:2 mydlo:4 sala:2.4 rukavice:2.4 satek:1.6 kulich:1.8 kabat:0.8 klice:1.6 odznak:1.4 talony:2:5 dziny:0.7'),
  truhla: T(
    'latka:6:3 satek:3 sala:2 rukavice:1.6 dopis:3 svicka:2.4 matrjoska:2 ikona:0.9 medaile:0.9 hodinky:0.8 vonavka:0.8 misa:0.8 kozich:0.4 chalat:0.6 savle:0.25 zlato:0.25'
  ),
  jurta: T(
    'kumys:6 maso:4:2 caj:4 sul:3 mouka:3 latka:4:2 kuze:3 kozesina:2.4 lano:2 drevo:3:2 nuz:1.6 tubetejka:1 kozich:0.4 petrolejka:1 harmonika:0.6'
  ),
  cajovna: T('caj:12:2 cukr:6:2 chleb:4 ryze:4:2 med:2.4 drevo:3:2 cokolada:1.4 sachy:1.2 svicka:1.6 satek:0.8 samovar:0.5'),
  bazar: T(
    'cibule:3:2 repa:3:2 brambory:3:3 med:1.6 chleb:2 mydlo:2.4 cigarety:3 zapalky:2.4 baterie:2 kazeta:1.6 dziny:0.8 avoska:2.4 satek:1.2 kepka:1 deska:1 talony:3:8 nuz:0.8 budik:1.2'
  ),
  kasa: T('talony:10:14 papir:4 klice:2.4 cigarety:3 cokolada:2.4 zapalky:2.4 baterie:1.4 odznak:1.4 avoska:2 dolary:0.6 hodinky:0.5'),
  straz: T(
    'cigarety:5:3 caj:3 tusonka:3 noviny:3 zapalky:3 klice:2.4 naboje9:5:4 naboje762:4:4 propustka:1.6 baterka:1.6 baterie:2 vodka:2 rukavice:1.6 obusek:1 svetlice:0.8:2 helma:0.8 dalekohled:0.5 pistole:0.5 revolver:0.35 raketnice:0.3'
  ),
  pricna: T('dopis:5 cigarety:5 mydlo:3 chleb:2.4 noviny:3 kniha:2.4 latka:3 caj:2 drat:1.6 sachy:1.2 nuz:0.8 odznak:1 medaile:0.4 paklice:0.12'),
  pocitac: T(
    'elektronka:7:2 papir:6:2 drat:4:3 soucastky:5:2 kabel:3:2 izolepa:2.4 bakelit:2 civka:2.4 cip:0.9 caj:1.6 cigarety:1.6 kava:1.2 klice:0.8'
  ),
  zila: T('ruda:14:5 cu:2.4:2 krumpac:1.4 lano:1.6 svicka:1.6 petrolejka:1.2 helma:1 dynamit:0.4 titan:0.25'),
  spaleniste: T(
    'uhli:6:3 srot:7:3 hrebiky:6:4 sklo:4:2 cihly:4:3 drat:3:2 trubka:2 nuz:1 sekera:0.7 kompot:1.6 klice:1.6 medaile:0.6 samovar:0.5 zlato:0.12'
  ),
  sarkofag: T('zlato:3 ikona:3 medaile:2.4 savle:1 svicka:3:3 kniha:1.4 vino:1.6'),
  kombajn: T('obili:8:5 soucastky:5:2 srot:4:3 ropa:2.4:2 lozisko:2.4 guma:2 trubka:2 hasak:1.2 rukavice:1.4 cigarety:1.4'),
  truhlarna: T('prkna:12:5 drevo:7:3 hrebiky:6:5 pila:1.4 rukavice:1.8 sekera:0.8 lozisko:0.8 petrolejka:0.6'),
  site: T('lano:10:3 ryba:5:2 udice:3 holinky:2 rukavice:2 sul:1.6 sklo:1'),
  sporak: T(
    'zapalky:5 chleb:4 brambory:4:2 pohanka:3 suchary:2.4 tusonka:3 houby:2.4 cesnek:2:2 bylinky:1.6 sul:2.4 drevo:2.4:2 uhli:2:2 svicka:1.6 repa:2 caj:2.4 varic:0.4'
  ),
  // co slibují příhody: v ponožce s úsporami nemůže být brokovnice
  ryby: T('ryba:10:3 sproty:6:3 sul:3:2 kaviar:0.6'),
  boty: T('bagancata:5 valenky:4 holinky:3'),
  pradlo: T('sala:4 rukavice:3 kulich:3 latka:3:2 satek:2 vatnik:2 usanka:2 kabat:1.6 kukla:1 dziny:0.8'),
  potopeno: T('tusonka:6:2 sproty:6:2 kompot:5:2 vodka:5 okurky:4:2 sguscenka:4 voda:2:2 mydlo:1.5 hodinky:0.7'),
  uspory: T('dolary:5:3 talony:5:30 hodinky:3 zlato:2.4 medaile:1.6 ikona:0.6'),
  sbirka: T('medaile:5 sputnik:4 matrjoska:4 kompas:2 hodinky:2 deska:2 kazeta:2 misa:2 ikona:1 zlato:0.4'),
  vynalez: T('radio:3 hra:3 dozimetr:3 cip:3 varic:2 magnetofon:2 vysilacka:2 svarecka:1 m_tempo:0.6 m_uspora:0.6 m_vytezek:0.6'),
  // místa v krajích
  trida: T('kniha:9 papir:6:2 sputnik:3 mic:3 barva:3 dopis:1 mapa:2.4 harmonika:0.6 noviny:3 sklo:2 kompas:0.8 cokolada:0.8 medaile:0.4'),
  ordinace: T('obvaz:8:2 zelenka:6 jod:4 penicilin:3 prasky:5 dlaha:4 morfium:1.6 adrenalin:1.6 uhlicko:3 lekarnicka:3 mydlo:2 sklo:2'),
  kancelar: T(
    'papir:7:2 razitko:0.9 propustka:1.5 talony:7:14 noviny:3 cigarety:3 caj:3 odznak:2 klice:3 dopis:3 vodka:1.6 dolary:0.6 kava:1.4 film:1 medaile:0.8 mapa:1.4'
  ),
  pult: T(
    'cukr:3 sul:3 mouka:3 suchary:3 cigarety:3 vodka:3 mydlo:3 zapalky:3 svicka:2 kava:1 talony:5:12 avoska:2 kompot:2 sproty:3 latka:2 vonavka:1 dziny:0.6'
  ),
  stroj: T('lozisko:4 ocel:5:3 srot:6:4 civka:3 kabel:3 cu:3:2 motor:0.6 trubka:4 soucastky:6:3 guma:2 svarbryle:1.4 titan:0.5 hlinik:1.6 trafo:0.1'),
  skrinka: T(
    'rukavice:4 svarbryle:2.4 holinky:3 helma:2 cigarety:3 suchary:2 vodka:2 noviny:3 mydlo:2 klice:1.6 kladivo:0.8 hasak:1.4 obusek:0.8 dopis:1.6 petrolejka:1.4'
  ),
  oltar: T('ikona:2.4 svicka:9:3 zlato:0.5 vino:2.4 chleb:3 kniha:2 bylinky:2 medaile:0.6'),
  // plné pytle, sudy a vagony: uvnitř je to, co je na nich vidět
  uhlak: T('uhli:14:6 lopatka:0.5 rukavice:0.5'),
  nafta: T('ropa:9:4 kanystr:6:3 trubka:1 guma:1:2 lano:0.6'),
  obili: T('obili:8:6 mouka:6:4 pohanka:4:3 avoska:0.5'),
  bavlna: T('bavlna:10:6 latka:5:4 lano:1'),
  vino: T('vino:10:2 sklo:2:2 okurky:1 svicka:0.8'),
  dzbany: T('vino:5:2 voda:4:2 kompot:3:2 med:2 ryze:2:2 sul:2'),
  ovoce: T('kompot:8:3 cukr:2:2 bylinky:2 avoska:2 noviny:1 talony:2:8'),
  siti: T('latka:9:4 bavlna:3:3 kuze:1.4 sala:1.4 rukavice:1.6 dziny:0.4 usanka:0.8'),
  zverina: T('maso:7:3 kuze:3 kozesina:3'),
  kozesiny: T('kozesina:6:2 kuze:4:2 maso:4:2 ryba:3:2 lano:2 valenky:1.5 papacha:0.5 kozich:0.4'),
  stavba: T(
    'prkna:6:4 hrebiky:6:6 cihly:6:4 cement:5:3 pisek:4:4 drat:2:3 rukavice:2 lano:1.6 barva:1.4 lopatka:1 krumpac:1 helma:1 kladivo:0.8 vodka:0.8'
  ),
  trafo: T('kabel:5:2 cu:4:2 drat:4:3 izolepa:4 civka:3 soucastky:3:2 bakelit:2 rukavice:1 trafo:0.15'),
  naklad: T(
    'prkna:4:5 uhli:4:6 srot:4:5 cihly:3:5 mouka:3:4 cukr:3:3 latka:3:4 ocel:2.4:3 cement:2.4:3 sul:2:3 sklo:2:3 tusonka:2:2 pneu:0.8 kolej:0.6 televizor:0.4 motor:0.2'
  ),
  // hrob: co dali mrtvému s sebou
  hrob: T('medaile:4 hodinky:2 ikona:1.6 odznak:2.4 dopis:3 zlato:0.4 vodka:1.6 kniha:1.2 kompas:0.5'),
  paluba: T(
    'lano:6 ryba:6:3 sul:4:2 udice:3 kompas:1.6 dalekohled:1 svetlice:2.4 holinky:3 sproty:4:2 kaviar:0.8 vodka:3 petrolejka:2.4 sipky:0.6 raketnice:0.8'
  ),
  dul: T('uhli:9:4 krumpac:2 petrolejka:3 helma:2 dynamit:0.9 lano:3 ledek:2 sira:2 cu:2:2 srot:3:2 suchary:2 svicka:3:2'),
  archiv: T('kniha:6 papir:8:3 dopis:4 film:3 mapa:3 razitko:1 propustka:1.4 deska:2 noviny:4 cip:0.25'),
  laborator: T('kyselina:2 sklo:5:2 jod:4 filtr:4 cip:1 elektronka:4 dozimetr:1 oblek:0.6 gp5:2 prasky:3 civka:2 plyn:0.4 papir:3 titan:0.6')
};
/** Kam se dává, co je typické pro nájemníka nebo pro kraj. Rybu ve skříni ani knihu v troubě nikdo nemá. */
const PATRI: Record<string, string> = {
  sguscenka: 'kuchyn lednice zasoby',
  cokolada: 'kuchyn lednice obyvak postel zasoby kufr',
  hra: 'obyvak postel krabice kufr',
  matrjoska: 'obyvak knihy krabice kufr',
  okurky: 'kuchyn lednice zasoby sklep',
  prasky: 'koupelna kuchyn obyvak postel lekar',
  caj: 'kuchyn obyvak zasoby',
  samovar: 'kuchyn obyvak krabice sklep',
  valenky: 'satnik botnik',
  // opilec schovává všude
  vodka: 'kuchyn lednice obyvak knihy postel satnik botnik koupelna pracka krabice kufr zasoby',
  cigarety: 'kuchyn obyvak knihy postel satnik krabice kufr',
  elektronka: 'obyvak knihy krabice dilna garaz',
  drat: 'obyvak krabice dilna garaz',
  soucastky: 'obyvak satnik krabice dilna garaz',
  radio: 'obyvak kuchyn knihy krabice dilna',
  magnetofon: 'obyvak knihy krabice kufr',
  dozimetr: 'obyvak satnik krabice kufr dilna',
  naboje12: 'obyvak satnik botnik postel krabice kufr trezor bedna',
  naboje762: 'obyvak satnik botnik postel krabice kufr trezor bedna',
  brokovnice: 'satnik postel trezor',
  puska: 'satnik postel trezor',
  nuz: 'kuchyn satnik krabice kufr',
  obvaz: 'koupelna kuchyn obyvak postel krabice kufr lekar',
  penicilin: 'koupelna lednice obyvak kufr lekar',
  jod: 'koupelna kuchyn obyvak krabice lekar',
  lekarnicka: 'koupelna obyvak satnik kufr lekar',
  kniha: 'knihy obyvak postel krabice kufr',
  sachy: 'knihy obyvak krabice',
  hodinky: 'obyvak knihy postel satnik kufr trezor',
  fotak: 'obyvak knihy satnik kufr trezor',
  vesta: 'satnik postel trezor',
  harmonika: 'obyvak knihy satnik krabice kufr',
  // kraje
  ryba: 'lednice mrazak zasoby pult bazar',
  salo: 'lednice zasoby sklep pult bazar',
  kaviar: 'lednice mrazak zasoby pult kufr',
  ryze: 'kuchyn zasoby sklep pult bazar',
  kumys: 'lednice zasoby sklep pult bazar',
  vino: 'kuchyn zasoby sklep pult kufr bazar',
  kozich: 'satnik kufr',
  papacha: 'satnik kufr bazar',
  tubetejka: 'satnik kufr bazar',
  chalat: 'satnik kufr bazar',
  savle: 'satnik kufr bedna',
  lyze: 'satnik sklep garaz',
  kozesina: 'satnik sklep garaz bazar',
  bavlna: 'krabice sklep garaz siti',
  ledek: 'sklep garaz',
  ropa: 'sklep garaz',
  ruda: 'bedna sklep garaz',
  cu: 'krabice bedna sklep garaz dilna',
  hlinik: 'krabice bedna sklep garaz dilna',
  titan: 'bedna garaz dilna',
  cip: 'krabice kufr trezor pocitac',
  // co má jen jeden kraj: doma se na to narazí i ve skříni, jinde nikdy
  vorkut: 'uhlak dul',
  hlaven: 'dilna garaz zbrane bedna',
  podvozek: 'garaz stroj',
  plat: 'stroj vojsko',
  surova: 'nafta',
  bauxit: 'zila dul',
  diamant: 'zila dul trezor',
  lodnik: 'paluba naklad',
  lista: 'kombajn garaz',
  letmotor: 'stroj',
  krystal: 'laborator pocitac dilna',
  sazenice: 'ovoce vino',
  tryska: 'stroj laborator',
  dlbavlna: 'bavlna siti'
};
/** Co je pro kraj typické, to tam leží častěji. Jinde skoro vůbec. */
export const vKraji = (kr: string[] | undefined, kraj: string) => (kr ? (kr.includes(kraj) ? 2.4 : 0.12) : 1);
Object.assign(PATRI, KAM_BYTY);
export const patri = (i: string, t: string) => !!PATRI[i]?.split(' ').includes(t);
