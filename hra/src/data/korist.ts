// Kde se co povaluje, nad rámec základních tabulek v items.ts. Věci s krajem (Item.kr) jsou doma častější a jinde vzácné.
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
    'mouka:4 repa:3 cibule:4:2 cesnek:3 suchary:3 kompot:3 sul:3 kava:1 med:1.5 salo:1.5 ryze:2 houby:1.5 varic:0.6 bylinky:1.5 svicka:2 kanystr:0.3 udice:0.4'
  ),
  lednice: T('kompot:5 maso:3 ryba:2 repa:3 salo:2.5 kaviar:0.4 vino:1 cibule:2'),
  obyvak: T(
    'kytara:0.8 deska:1.6 kazeta:1.6 vonavka:1.2 sputnik:1.4 misa:1.4 mic:0.8 dopis:2 medaile:0.9 ikona:0.5 televizor:0.9 film:1.4 kava:1 vino:0.8 mapa:0.4 dziny:0.4 petrolejka:0.7'
  ),
  satnik: T(
    'sala:4 rukavice:4 holinky:2 kozich:0.5 papacha:0.6 tubetejka:0.6 plast:0.6 avoska:3 kukla:1.4 dziny:0.9 chalat:0.8 lyze:0.5 mic:0.6 spacak:0.7 krosna:0.4'
  ),
  postel: T('dopis:4 vonavka:1 dolary:0.5 zlato:0.12 morfium:0.3 spacak:0.8 deska:0.8'),
  knihy: T('papir:4 dopis:3 mapa:1.4 deska:2 film:1.5 razitko:0.3 sputnik:1 talony:3:8'),
  koupelna: T('vonavka:3 bylinky:2 uhlicko:2.5 dlaha:0.6 morfium:0.25 svicka:1.4'),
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
  zasoby: T('mouka:5:2 suchary:5:2 sul:3 ryze:3 repa:3:2 cibule:3:2 kompot:4 kava:1.2 med:1 salo:2 obili:3:3 ryba:2 svicka:2:2'),
  auto: T(
    'pneu:2 aku:1.2 guma:3 mapa:1 svetlice:0.8 film:0.6 trubka:1.6 kabel:1.4 srot:4:3 ropa:1 motor:0.16 sala:1 avoska:1.6 sklo:1.4 naradi:0.4 lozisko:1'
  ),
  autobus: T('pneu:2 guma:3 avoska:2 sklo:3 dopis:1.4 srot:4:3 kabel:1.4 propustka:0.4 talony:2:6 rukavice:2 aku:0.8 mic:0.8'),
  odpad: T('srot:5:2 sklo:3 papir:3 guma:2 bakelit:1.4 bavlna:1 cibule:1.4 dopis:1 avoska:1.4 kosa:0.12 repa:2 cement:0.6 trubka:0.8'),
  kiosek: T('film:2 kava:1.4 kazeta:1.6 vonavka:1.4 mapa:2 suchary:3 talony:3:10 avoska:3 mic:1.6 deska:1.6 svicka:2'),
  garaz: T(
    'pila:3 lyze:1.6 udice:2.4 kosa:1.2 krumpac:1.4 lopatka:1.4 aku:2 pneu:2.4 motor:0.35 cement:2 cihly:3:3 naradi:1.4 varic:1.2 petrolejka:2 past:1 trubka:3 cu:1.6 barva:3 krosna:0.5 ocel:2 srot:4:3 repa:2:2 holinky:2 spacak:1.2 svarecka:0.4 kladivo:1.2'
  ),
  vojsko: T(
    'sks:1.4 svd:0.4 ppsh:0.8 kulomet:0.3 granat:3:2 svetlice:3:2 lopatka:3 suchary:4:3 mapa:2 dalekohled:1.6 vysilacka:1 oblek:1 plast:1.6 tankukla:1 spacak:2 kompas:1.6 mina:1.2 raketnice:1 morfium:1 pancir:0.25 krosna:1 prach:2 propustka:1 dynamit:0.7 titan:0.3'
  ),
  // schránky u vchodu: dopisy a drobnosti od sousedů
  schranky: T('noviny:9 dopis:7 talony:4:6 klice:1.6 cigarety:2 papir:3 propustka:0.4 dolary:0.3 film:0.6 obvaz:0.8'),
  // sklep: brambory, harampádí a občas zapomenutý poklad
  sklep: T(
    'brambory:8:3 repa:5:3 kompot:5:2 okurky:5:2 cibule:4:2 uhli:6:3 lyze:1.6 svicka:3 trubka:2.4 srot:4:3 sklo:2 udice:1.4 samovar:0.7 pila:1.6 petrolejka:2 past:1.4 kosa:0.8 krumpac:1 vino:0.9 zlato:0.12 obrez:0.4 spacak:1 dynamit:0.25 lano:2.4 cement:1.6 kytara:0.4 kanystr:0.8 medaile:0.5'
  ),
  // místa v krajích
  trida: T('kniha:9 papir:6:2 sputnik:3 mic:3 barva:3 dopis:1 mapa:2.4 harmonika:0.6 noviny:3 sklo:2 kompas:0.8 cokolada:0.8 medaile:0.4'),
  ordinace: T('obvaz:8:2 zelenka:6 jod:4 penicilin:3 prasky:5 dlaha:4 morfium:1.6 adrenalin:1.6 uhlicko:3 lekarnicka:3 mydlo:2 sklo:2 kyselina:0.6'),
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
  paluba: T(
    'lano:6 ryba:6:3 sul:4:2 udice:3 kompas:1.6 dalekohled:1 svetlice:2.4 holinky:3 sproty:4:2 kaviar:0.8 vodka:3 petrolejka:2.4 sipky:0.6 raketnice:0.8'
  ),
  dul: T('uhli:9:4 krumpac:2 petrolejka:3 helma:2 dynamit:0.9 lano:3 ledek:2 sira:2 cu:2:2 srot:3:2 suchary:2 svicka:3:2'),
  archiv: T('kniha:6 papir:8:3 dopis:4 film:3 mapa:3 razitko:1 propustka:1.4 deska:2 noviny:4 cip:0.25'),
  laborator: T('kyselina:2 sklo:5:2 jod:4 filtr:4 cip:1 elektronka:4 dozimetr:1 oblek:0.6 gp5:2 prasky:3 civka:2 plyn:0.4 papir:3 titan:0.6')
};
/** Kde se hledá, co je pro kraj typické, i když to v tabulce není. */
export const KDE_MISTNI = ['krabice', 'bedna', 'garaz', 'kufr', 'sklep', 'zasoby', 'pult', 'satnik'];
