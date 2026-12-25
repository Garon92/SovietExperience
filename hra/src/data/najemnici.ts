// POZOR, PROZRAZUJE: kdo v kterém bytě bydlel a co po něm zbylo
// Nájemníci: jak se bytu řekne, když je poznat, čí byl, a co se v něm najde navíc.
type Nr = [i: string, w: number, n?: number][];
const T = (s: string): Nr =>
  s.split(' ').map(x => {
    const [i, w, n] = x.split(':');
    return n ? [i, +w, +n] : [i, +w];
  });
const N = (u: string, ic: string, add: string, lock = 0) => ({ cs: u, ic, add: add ? T(add) : [], lock, u });
/** u = co stojí v rohu obrazovky místo „Obývák“, jakmile je jasné, kde hráč je. */
export const BYDLELI: Record<string, { cs: string; ic: string; add: Nr; lock: number; u: string }> = {
  rodina: N('U rodiny', 'rodina', 'sguscenka:5 cokolada:4 hra:1.5 matrjoska:4 suchary:4 mydlo:3'),
  duchodci: N('U důchodců', 'tea', 'okurky:8:2 prasky:6 caj:6 samovar:2.5 valenky:4 noviny:4:2'),
  babicka: N('U babičky', 'heart', 'med:6 kompot:9:2 bylinky:6:2 ikona:1.4 satek:5 caj:6 svicka:6:2'),
  opilec: N('U opilce', 'vodka', 'vodka:14:2 cigarety:8 okurky:5 zapalky:4:2'),
  inzenyr: N('U inženýra', 'gears', 'elektronka:9:2 drat:8:2 soucastky:8:2 radio:4 magnetofon:3 dozimetr:2', 1),
  myslivec: N('U myslivce', 'target', 'naboje12:11:3 brokovnice:3.5 nuz:6 naboje762:6:2 puska:1.5 past:5', 2),
  doktor: N('U doktora', 'bandage', 'obvaz:10:2 penicilin:6 jod:8 lekarnicka:5 prasky:6', 1),
  ucitel: N('U učitele', 'book', 'kniha:14:2 sachy:5 caj:5 papir:8:3 kompas:1.5'),
  smelinar: N('U šmelináře', 'crate', 'cigarety:10:3 hodinky:7 cokolada:7:2 fotak:6 hra:4 magnetofon:4 vesta:1 dziny:3 talony:5:2', 3),
  hudebnik: N('U muzikanta', 'music', 'harmonika:6 magnetofon:7 vodka:6 kytara:2.4 deska:6 kazeta:6'),
  prazdny: N('Prázdný byt', 'x', ''),
  zaklad: N('Domov', 'home', ''),
  namornik: N('U námořníka', 'lod', 'kompas:6 dalekohled:4 lano:9:2 vodka:5 sproty:8:2 vysilacka:1 medaile:2', 1),
  holubar: N('U holubáře', 'dopis', 'pohanka:8:2 obili:9:3 dopis:6 hrebiky:6:4 drat:5'),
  radioamater: N('U radioamatéra', 'antena', 'elektronka:9:2 civka:7 drat:8:2 radio:5 vysilacka:2 baterie:7:2 kabel:6', 1),
  svadlena: N('U švadleny', 'sicistroj', 'latka:14:3 kabat:2.4 satek:6 dziny:2.4 sala:5 rukavice:4'),
  student: N('U studenta', 'book', 'kniha:9 cigarety:6 kazeta:6 dziny:3 kytara:1.6 suchary:6:2 vodka:4'),
  sachista: N('U šachisty', 'sachy', 'sachy:12 budik:6 kniha:7 caj:6 hodinky:2.4 prasky:3'),
  hromadic: N('U sběratele', 'krabice', 'papir:9:3 srot:9:2 drat:7 sklo:6 odznak:5 deska:4 hrebiky:7:3'),
  uprchli: N('Odjeli narychlo', 'exit', 'talony:7:2 dopis:6 vonavka:4 hodinky:4 rukavice:5 klice:3 cokolada:4'),
  zustali: N('Někdo tu zůstal', 'svicka', 'svicka:10:2 tusonka:7 suchary:8:2 filtr:4 zapalky:8:2 nuz:4 obvaz:5', 1),
  fotograf: N('U fotografa', 'foto', 'fotak:9 film:12:2 papir:6:2 zarovka:5 vodka:3', 1),
  kutil: N('U kutila', 'wrench', 'naradi:3 kladivo:5 soucastky:9:2 lozisko:4 guma:6 hasak:4 izolepa:5 motor:0.5'),
  zahradnik: N('U zahradníka', 'plant', 'brambory:9:3 cibule:8:2 cesnek:7:2 repa:7:2 bylinky:7:2 lopatka:4 okurky:5'),
  hodinar: N('U hodináře', 'hodiny', 'hodinky:9 budik:8 soucastky:11:3 lozisko:5 zlato:0.4 sklo:5', 1),
  kocky: N('U kočičí tety', 'heart2', 'sproty:9:2 sguscenka:8:2 ryba:4 sala:4 caj:5 kozesina:1.5'),
  akvarista: N('U akvaristy', 'ryby', 'sklo:10:2 filtr:7 guma:5 lekarnicka:2 zarovka:6 suchary:3'),
  astronom: N('U hvězdáře', 'hvezdy', 'dalekohled:7 sklo:7:2 mapa:6 kniha:7 sputnik:1.4 kava:5', 1),
  horolezec: N('U horolezce', 'hory', 'lano:12:2 spacak:4 varic:4 krosna:2 cokolada:6 rukavice:5 parka:1.6'),
  vcelar: N('U včelaře', 'vcely', 'med:15:2 bylinky:6 prkna:6:2 svicka:8:3 kourovka:2'),
  malir: N('U malíře', 'barva', 'barva:14:2 latka:7:2 prkna:6 vodka:6 ikona:1.2 cukr:3'),
  loutkar: N('U loutkáře', 'mask', 'matrjoska:8 latka:8:2 barva:7 drevo:7:2 drat:5 hra:1'),
  letec: N('U letce', 'plane', 'kompas:5 mapa:6 usanka:5 kuze:3 medaile:3 izolepa:6 hlinik:2', 1),
  zeleznicar: N('U výpravčího', 'train', 'baterka:7 hodinky:5 drat:7:2 soucastky:6 petrolejka:6 talony:4 uhli:6:3'),
  spisovatel: N('U spisovatele', 'dopis', 'papir:13:4 kniha:9 cigarety:7 kava:7 dopis:7 vodka:4'),
  spion: N('Nikdo ho neznal', 'eye', 'vysilacka:3 baterie:8:2 fotak:5 razitko:3 propustka:3 dolary:3 pistole:1 mapa:5', 3),
  sportovec: N('U boxera', 'fist', 'obvaz:8:2 cukr:6:2 medaile:4 rukavice:7 tusonka:5 sala:4'),
  silvestr: N('Zbylo po Silvestru', 'star', 'cokolada:9:2 vino:4 vodka:7 svicka:8:3 kaviar:1.4 hra:2 vonavka:3'),
  svatba: N('Po svatbě', 'love', 'vodka:9:2 vino:4 cukr:6:2 vonavka:4 cokolada:6 deska:5 talony:3'),
  deti: N('U pěti dětí', 'baby', 'hra:3 matrjoska:7 sguscenka:8:2 cukr:6:2 kulich:6 sala:5 mydlo:4'),
  pradlena: N('U pradleny', 'bubliny', 'mydlo:15:3 latka:9:2 satek:5 lano:6 guma:4'),
  knihovnik: N('U knihovníka', 'book', 'kniha:18:3 papir:9:2 sachy:3 petrolejka:4 caj:5 mapa:4'),
  cestovatel: N('U cestovatele', 'map', 'mapa:9 kompas:6 krosna:2 dolary:2 kava:6 vonavka:3 dalekohled:3', 1),
  kucharka: N('U kuchařky', 'pot', 'mouka:9:2 med:4 cukr:7:2 kompot:9:2 salo:3 pohanka:7:2 sul:7:2 esus:4'),
  rybar: N('U rybáře', 'ryby', 'ryba:9:2 udice:7 lano:7 holinky:5 sul:7:2 kaviar:1'),
  tkadlena: N('U tkadleny', 'latka', 'latka:12:3 bavlna:5:3 chalat:1.6 tubetejka:2 caj:6 kozesina:2'),
  cajnik: N('U hostitele', 'tea', 'caj:14:3 med:5 cukr:8:2 samovar:3 ryze:5:2 suchary:4'),
  pastevec: N('U pastevce', 'fur', 'kozesina:5:2 kumys:5 kuze:7:2 nuz:6 maso:5 salo:3'),
  vinar: N('U vinaře', 'vedro', 'vino:12:2 okurky:6 cukr:6:2 sklo:6 salo:3 med:4', 1),
  lovec: N('U lovce kožešin', 'fur', 'kozesina:6:2 past:9:2 naboje762:7:3 lyze:2 kozich:1.2 spacak:3 tusonka:6', 2),
  pecnik: N('U staré pece', 'fire', 'drevo:12:3 brambory:7:3 valenky:5 svicka:6 ikona:1.4 med:4 houby:6:2'),
  major: N('U majora', 'medaile', 'medaile:7 naboje9:9:4 pistole:2 dopis:5 tusonka:7:2 usanka:5 dalekohled:3 vodka:5', 2),
  komunalka: N('Komunálka', 'people', 'mydlo:7 zarovka:6 svicka:6:2 noviny:6:2 klice:3 caj:5 prasky:4 sachy:3'),
  kolej: N('Na ubytovně', 'bed', 'cigarety:9:2 suchary:7:2 kazeta:6 vodka:7 vatnik:4 mydlo:6 tusonka:5')
};
/** Kam si tihle lidé dávali věci, které jinde v bytech neleží. */
export const KAM_BYTY: Record<string, string> = {
  mydlo: 'koupelna pracka krabice kuchyn',
  suchary: 'kuchyn zasoby krabice kufr postel',
  noviny: 'knihy krabice botnik obyvak',
  med: 'kuchyn lednice zasoby sklep kompoty',
  kompot: 'kuchyn zasoby sklep kompoty',
  bylinky: 'kuchyn zasoby krabice',
  ikona: 'obyvak postel truhla kufr',
  satek: 'satnik kufr siti postel',
  svicka: 'kuchyn krabice obyvak postel zasoby',
  past: 'satnik botnik krabice dilna sklep',
  papir: 'knihy krabice kancelar obyvak',
  kompas: 'obyvak knihy kufr krabice',
  dziny: 'satnik kufr postel',
  talony: 'obyvak knihy kufr kancelar',
  kytara: 'satnik obyvak postel',
  deska: 'obyvak knihy krabice',
  kazeta: 'obyvak knihy postel krabice kufr',
  dalekohled: 'obyvak satnik kufr knihy',
  lano: 'satnik botnik krabice dilna garaz',
  sproty: 'kuchyn lednice zasoby',
  vysilacka: 'dilna kufr trezor obyvak',
  medaile: 'obyvak kufr trezor truhla postel',
  pohanka: 'kuchyn zasoby krabice',
  obili: 'zasoby krabice sklep',
  dopis: 'obyvak knihy postel kufr kancelar truhla',
  hrebiky: 'krabice dilna botnik',
  civka: 'dilna krabice obyvak',
  baterie: 'dilna krabice obyvak kufr',
  kabel: 'dilna krabice',
  latka: 'siti satnik krabice truhla',
  kabat: 'satnik kufr siti',
  sala: 'satnik botnik postel siti',
  rukavice: 'satnik botnik kufr',
  budik: 'obyvak postel krabice dilna',
  srot: 'krabice dilna garaz',
  sklo: 'krabice dilna kuchyn',
  odznak: 'obyvak krabice kufr',
  vonavka: 'obyvak koupelna kufr postel',
  klice: 'botnik obyvak kufr',
  tusonka: 'kuchyn zasoby krabice kufr lednice',
  filtr: 'krabice satnik kufr dilna',
  zapalky: 'kuchyn krabice obyvak sporak',
  film: 'krabice knihy obyvak lednice',
  zarovka: 'krabice obyvak dilna',
  naradi: 'dilna krabice garaz',
  kladivo: 'dilna krabice botnik',
  lozisko: 'dilna krabice garaz',
  guma: 'dilna krabice garaz koupelna',
  hasak: 'dilna krabice garaz',
  izolepa: 'dilna krabice obyvak',
  motor: 'dilna garaz',
  brambory: 'kuchyn zasoby sklep krabice',
  cibule: 'kuchyn zasoby sklep',
  cesnek: 'kuchyn zasoby sklep',
  repa: 'kuchyn zasoby sklep',
  lopatka: 'krabice botnik dilna',
  zlato: 'trezor dilna kufr',
  mapa: 'knihy obyvak kancelar kufr',
  sputnik: 'obyvak knihy krabice',
  kava: 'kuchyn obyvak kancelar',
  spacak: 'satnik krabice postel kufr',
  varic: 'krabice satnik kuchyn',
  krosna: 'satnik botnik krabice',
  parka: 'satnik kufr',
  prkna: 'krabice dilna',
  kourovka: 'krabice zasoby dilna',
  barva: 'krabice dilna botnik',
  cukr: 'kuchyn zasoby krabice',
  drevo: 'krabice sporak dilna',
  usanka: 'satnik botnik kufr',
  kuze: 'satnik krabice dilna truhla',
  baterka: 'botnik krabice obyvak dilna',
  petrolejka: 'krabice botnik obyvak kuchyn',
  uhli: 'krabice sporak uhlak',
  razitko: 'kancelar trezor kufr',
  propustka: 'kancelar trezor kufr',
  dolary: 'trezor kufr knihy kancelar',
  pistole: 'trezor kufr satnik kancelar',
  kulich: 'satnik botnik krabice',
  mouka: 'kuchyn zasoby sklep',
  sul: 'kuchyn zasoby sklep',
  esus: 'kuchyn satnik krabice',
  udice: 'satnik botnik krabice site',
  holinky: 'botnik satnik',
  maso: 'lednice mrazak zasoby',
  houby: 'kuchyn zasoby kompoty',
  naboje9: 'trezor kufr satnik bedna obyvak',
  vatnik: 'satnik botnik kufr'
};
/** Co zbude z věcí, které jinde než v bytech nejsou. */
export const ROZBIT_BYTY: Record<string, [string, number][]> = Object.fromEntries(
  `police_namornik prkna:2 lano:1
stojan prkna:1
panna latka:1 drevo:1
latky latka:3
matrace latka:2
noviny_stoh papir:3
harampadi srot:2 drat:1
stan_pokoj latka:2 lano:1
bunkr_dek latka:3
stromek drevo:1
sachy_stolek prkna:1
hodinar_stul soucastky:2 prkna:1
aparat sklo:1 soucastky:1
temna_komora sklo:2 prkna:1
platna latka:2 prkna:1
akvarium sklo:3
hvezdar sklo:2 soucastky:1
vlacky soucastky:3 prkna:2
sazenice prkna:2
uly prkna:3
loutky latka:1 drevo:2
radiostena elektronka:2 civka:1 drat:2
holubi_klece drat:2 prkna:2
kostra bakelit:1
tabule_doma prkna:2
knihy_hromada papir:2
psaci_stroj soucastky:2 prkna:1
gramofon soucastky:1 elektronka:1
violoncello drevo:2 drat:1
cinky srot:3
sedacka_auto kuze:1 srot:1
motor_noviny soucastky:3 srot:2
samovar_stolek cu:2 prkna:1
kufr_vysilac elektronka:1 baterie:1
vesak drevo:1
telefon drat:1 bakelit:1
susak lano:1 latka:2
zehlici prkna:1 srot:1
kocarek latka:1 srot:1
kybliky srot:1
stul_prostreny prkna:2 sklo:1
kufry_doma kuze:1 latka:1
prevrzena drevo:1
barikada prkna:3 hrebiky:2
lyze_kout drevo:2
ohorely drevo:1`
    .split('\n')
    .map(r => {
      const [k, ...L] = r.split(' ');
      return [k, L.map(x => [x.split(':')[0], +x.split(':')[1]] as [string, number])];
    })
);
