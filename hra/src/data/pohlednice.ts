// POZOR, PROZRAZUJE: texty všech pohlednic.
// Pohlednice: jak to tam vypadalo, když se svítilo. Tři na kraj a sedm z Moskvy. Obrázky skládá hra sama z hráčova města (world/pohlednice.ts).
// Místo se pozná podle věci `na`: když ji generátor do města nedal, přidá se (dominanty), takže stojí v každém světě.
import { MESTO } from './cities';
/** Co udělá hotová dvojice: dobrá nálada doma, někdo z kraje přijede bydlet, nebo doma zní jejich písnička. */
export type PohEf = 'nalada' | 'lide' | 'pisen';
export interface Pohled {
  id: string;
  kraj: string;
  /** město nebo jeho část (moskva#2) */ m: string;
  /** co je uprostřed: druh věci na ulici, nebo '#druh' domu */ na: string;
  /** kolik metrů se vejde na šířku */ w: number;
  rok: number;
  cs: string;
  /** co někdo napsal na druhou stranu */ v: string;
  ef: PohEf;
}
const EF: PohEf[] = ['nalada', 'lide', 'pisen'];
const K = (kraj: string, ...L: [string, string, number, number, string, string][]): Pohled[] =>
  // Moskva nemá vlastní kazetu, tak se od ní střídá jen to ostatní
  L.map(([m, na, w, rok, cs, v], i) => ({ id: kraj + i, kraj, m, na, w, rok, cs, v, ef: EF[i % (kraj === 'moskva' ? 2 : 3)] }));
export const POHLEDY: Pohled[] = [
  ...K(
    'sever',
    ['vorkuta', 'tezni_vez', 38, 1968, 'Vorkuta, těžní věž', 'Slunce tu teď vůbec nezapadá. Spím s polštářem na očích.'],
    ['leningrad', '#kostel', 44, 1973, 'Leningrad, kostel u kanálu', 'Stáli jsme tu do půlnoci a pořád šly číst noviny.'],
    ['murmansk', 'jerab', 42, 1979, 'Murmansk, přístav', 'Tatínek připlul v úterý. Přivezl pomeranče.']
  ),
  ...K(
    'stred',
    ['voronez', 'tramvaj', 28, 1971, 'Voroněž, tramvaj číslo pět', 'Nasedni na pětku a vystup, až mě uvidíš.'],
    ['gorkij', 'letni_kino', 30, 1976, 'Gorkij, letní kino', 'Viděli jsme to potřetí a potřetí jsme brečeli.'],
    ['rjazan', 'zvonice', 34, 1965, 'Rjazaň, zvonice', 'Zvoník má zrovna oběd. Celé město si dalo pauzu s ním.']
  ),
  ...K(
    'povolzi',
    ['saratov', '#lod', 40, 1974, 'Saratov, parník na Volze', 'Plujeme třetí den a nikam nespěcháme.'],
    ['kujbysev', 'pomnik_raketa', 28, 1969, 'Kujbyšev, raketa na náměstí', 'Víc ti napsat nesmím, ale v neděli zvedni hlavu.'],
    ['volgograd', 'altan', 26, 1978, 'Volgograd, altán v parku', 'Tady děda požádal babičku o ruku. Dvakrát, poprvé neslyšela.']
  ),
  ...K(
    'ural',
    ['magnitogorsk', 'vysoka_pec', 44, 1961, 'Magnitogorsk, vysoká pec', 'V noci je tu světlo jako ve dne. Zvykneš si.'],
    ['perm', 'lokomotiva', 28, 1963, 'Perm, lokomotiva v parku', 'Strojvedoucí mě nechal zapískat. Slyšeli to až doma.'],
    ['sverdlovsk', '#tovarna', 48, 1966, 'Sverdlovsk, strojírny', 'Vyrábíme něco velkého. Co, to nevíme ani my.']
  ),
  ...K(
    'zsibir',
    ['tumen', 'pumpa', 28, 1972, 'Ťumeň, první vrty', 'Kývá ve dne v noci. Děti mu říkají koník.'],
    ['novosibirsk', 'kopule', 32, 1980, 'Novosibirsk, planetárium', 'Zhasli a najednou byla noc plná hvězd.'],
    ['omsk', 'sapito', 34, 1977, 'Omsk, cirkus je ve městě', 'Medvěd jel na kole líp než já.']
  ),
  ...K(
    'vsibir',
    ['irkutsk', 'dum_stary', 28, 1963, 'Irkutsk, dům s okenicemi', 'Postavil ho pradědeček. Hřebík v něm není ani jeden.'],
    ['bratsk', 'hraz', 40, 1967, 'Bratsk, přehrada', 'Stojíš nahoře a pod nohama ti hučí světlo.'],
    ['angarsk', 'chladici_vez', 48, 1982, 'Angarsk, chladicí věž', 'Vyrábějí tu mraky. Viděl jsem to na vlastní oči.']
  ),
  ...K(
    'jakut',
    ['jakutsk', 'kly', 17, 1975, 'Jakutsk, mamutí brána', 'Mamuta vykopali pod školou. Vyučování odpadlo.'],
    ['udacnyj', 'teplovod_brana', 26, 1983, 'Udačnyj, teplá roura', 'Na téhle rouře bydlí kočky z celého města.'],
    ['mirnyj', 'vrtna_vez', 38, 1970, 'Mirnyj, vrtná věž', 'Dnes bylo plus třicet. V lednu bylo minus padesát.']
  ),
  ...K(
    'dalny',
    ['vladivostok', 'ponorka', 42, 1975, 'Vladivostok, ponorka na nábřeží', 'Uvnitř je to menší než naše kuchyň. A vařili tam pro čtyřicet lidí.'],
    ['juzno-sachalinsk', 'ruske_kolo', 34, 1984, 'Južno-Sachalinsk, park', 'Shora je vidět, kde končí země.'],
    ['nachodka', 'lodka', 18, 1973, 'Nachodka, rybářské lodě', 'Táta chytil kraba většího, než jsem já.']
  ),
  ...K(
    'jih',
    ['krasnodar', 'silo', 42, 1962, 'Krasnodar, obilné silo', 'Letos je obilí tolik, že spíme na pytlích.'],
    ['soci', 'jeviste', 28, 1978, 'Soči, letní koncert', 'Zpívala celá pláž. I ti, co to neumějí.'],
    ['stavropol', 'mlyn_vetrny', 30, 1960, 'Stavropol, starý mlýn', 'Mlynář ti namele i na dluh, když mu zazpíváš.']
  ),
  ...K(
    'ukraj',
    ['kyjev', '#kostel', 44, 1969, 'Kyjev, kostel pod kaštany', 'Kvetou kaštany. Kdo tu nebyl v květnu, nebyl tu.'],
    ['charkov', 'stoh', 26, 1972, 'Charkov, žně za městem', 'Spali jsme ve stohu a ráno nás málem odvezli.'],
    ['odesa', 'majak', 32, 1981, 'Oděsa, maják', 'Blikne každých deset vteřin. Počítala jsem.']
  ),
  ...K(
    'pobalti',
    ['riga', 'vez_cihlova', 36, 1971, 'Riga, cihlová věž', 'Zdi má tak tlusté, že v ní zůstala loňská zima.'],
    ['vilnius', 'kasna', 28, 1966, 'Vilnius, kašna na rynku', 'Hodila jsem do ní minci a přála si zůstat.'],
    ['tallinn', '#mestan', 36, 1979, 'Tallinn, staré domy', 'Stojí tak blízko, že si sousedé podají sůl oknem.']
  ),
  ...K(
    'kavkaz',
    ['tbilisi', 'lanovka', 38, 1970, 'Tbilisi, lanovka', 'Nahoru lanovkou, dolů s písničkou.'],
    ['jerevan', 'stul_hostina', 18, 1977, 'Jerevan, hostina na dvoře', 'Zašli jsme se zeptat na cestu. To bylo včera.'],
    ['kutaisi', 'vez_svan', 32, 1965, 'Kutaisi, stará věž', 'Hlídá údolí osm set let a ani jednou neusnula.']
  ),
  ...K(
    'kazach',
    ['bajkonur', 'rampa', 46, 1964, 'Bajkonur, rampa', 'Zem se třásla i pod postelí. Byla to krása.'],
    ['karaganda', 'jurta', 28, 1968, 'Karaganda, jurta za městem', 'Dostal jsem kumys, koně a málem i nevěstu.'],
    ['alma-ata', 'antena_talir', 30, 1974, 'Alma-Ata, velký talíř', 'Prý slyší i hvězdy. Já slyšela jen vítr.']
  ),
  ...K(
    'asie',
    ['samarkand', '#medresa', 46, 1967, 'Samarkand, medresa', 'Tu modrou neumím popsat. Proto ti ji posílám.'],
    ['taskent', '#trznice', 42, 1976, 'Taškent, bazar', 'Meloun jsme nesli dva a jedli ho čtyři.'],
    ['buchara', 'minaret', 34, 1963, 'Buchara, minaret', 'Ve stínu je čtyřicet. Na slunci nevím, tam nikdo nebyl.']
  ),
  // sedm čtvrtí, z každé jedna
  ...K(
    'moskva',
    ['moskva', '#nadrazi', 48, 1972, 'Moskva, nádraží', 'Odtud jezdí vlaky všude. Vyber si.'],
    ['moskva#2', '#metro', 34, 1964, 'Moskva, metro', 'Dole je to hezčí než nahoře.'],
    ['moskva#3', 'barka', 40, 1967, 'Moskva, nábřeží', 'Každou neděli sedíme na břehu a závidíme kapitánům.'],
    ['moskva#4', 'raketa', 16, 1965, 'Moskva, hřiště', 'Kluk chce být kosmonaut. Já chci, aby slezl.'],
    ['moskva#5', '#trznice', 42, 1975, 'Moskva, tržnice', 'Ptali se, odkud jsem. Pak mi dali ochutnat zadarmo.'],
    ['moskva#6', '#vysotka', 64, 1961, 'Moskva, univerzita', 'Bydlím v osmnáctém patře. Píšu ti z fronty na výtah.'],
    ['moskva#7', 'kasna', 19, 1958, 'Moskva, kašna', 'Sejdeme se u kašny. Poznáš mě podle zmrzliny.']
  )
];
export const POHLED: Record<string, Pohled> = Object.fromEntries(POHLEDY.map(p => [p.id, p]));
/** Základní město pohlednice: moskva#2 → moskva. */
export const pohMesto = (p: Pohled) => MESTO[p.m.split('#')[0]];
